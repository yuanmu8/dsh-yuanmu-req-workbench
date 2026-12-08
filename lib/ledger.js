import { readFile, writeFile, appendFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

/** Ledger + idea-pool access for the requirements workbench.
 *  Every mutation goes through `enqueue()` (one process-wide chain) and re-reads
 *  the file inside the queue, so a concurrent Agent writing INDEX.md cannot be
 *  silently overwritten by a stale read-modify-write. */

export const STAGES = ['访谈中', '分析中', 'PRD中', '评审中', '已定稿', '已交接'];

const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
const ILLEGAL = /[\u0000-\u001f<>:"/\\|?*]/;
const TAG = /^#[^\s#|]{1,20}$/;
const IDEAS_HEADER = '# 需求灵感池\n\n> 未立项的想法先记在这里；立项后由助手移出。格式：- [日期] 想法\n\n';
const LEDGER_HEADER = [
  '# 需求项目台账', '',
  '> 每次建档、阶段切换、定稿、交接时更新本表。阶段：访谈中 / 分析中 / PRD中 / 评审中 / 已定稿 / 已交接。',
  '> 备注列以 #标签 开头（1~3 个领域标签，供看板筛选），标签后写备注正文。', '',
  '| 项目名 | 阶段 | 状态 | 最近更新 | 备注 |',
  '|---|---|---|---|---|',
].join('\n');

export function today() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Error carrying an HTTP status; `message` is already safe to show (no absolute paths). */
export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Validate a project folder name. Returns the trimmed name or throws HttpError(400). */
export function validateName(input) {
  const name = String(input ?? '').trim();
  if (name === '') throw new HttpError(400, 'invalid-name', '项目名不能为空');
  if (name.length > 80) throw new HttpError(400, 'invalid-name', '项目名过长（最多 80 个字符）');
  if (name === '.' || name === '..') throw new HttpError(400, 'invalid-name', '项目名非法');
  // `_示例-*` is the documented sample folder; every other `_<x>` is an internal folder (e.g. _归档).
  if (name.startsWith('_') && !name.startsWith('_示例')) throw new HttpError(400, 'invalid-name', '项目名不能以 _ 开头');
  if (ILLEGAL.test(name)) throw new HttpError(400, 'invalid-name', '项目名含有非法字符');
  if (name !== name.replace(/[. ]+$/, '')) throw new HttpError(400, 'invalid-name', '项目名不能以点或空格结尾');
  if (RESERVED.test(name)) throw new HttpError(400, 'invalid-name', '项目名是系统保留名');
  return name;
}

export function cell(text) {
  return String(text ?? '').replace(/\|/g, '／').replace(/\r?\n+/g, ' ').trim();
}

/** Keep only well-formed tags (`#词`, ≤20 chars); returns at most `limit`. */
export function cleanTags(tags, limit = 3) {
  if (!Array.isArray(tags)) return [];
  const out = [];
  for (const raw of tags) {
    const tag = String(raw).trim();
    if (!TAG.test(tag) || out.includes(tag)) continue;
    out.push(tag);
    if (out.length === limit) break;
  }
  return out;
}

/* ---------- write queue ---------- */

let chain = Promise.resolve();

/** Run `task` after every previously queued write. Rejects with the task's own error. */
export function enqueue(task) {
  const run = chain.then(task, task);
  chain = run.then(() => undefined, () => undefined);
  return run;
}

/* ---------- ledger (projects/INDEX.md) ---------- */

function splitCells(line) {
  const cells = line.split(/(?<!\\)\|/).map((part) => part.trim().replace(/\\\|/g, '|'));
  return cells.slice(1, -1);
}

/** Parse `| 项目名 | 阶段 | 状态 | 最近更新 | 备注 |` rows. */
export function parseLedger(text) {
  const projects = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trimStart().startsWith('|')) continue;
    const cells = splitCells(line.trim());
    if (cells.length < 5) continue;
    const name = cells[0];
    if (!name || name === '项目名' || /^[-: ]+$/.test(name)) continue;
    const note = cells[4];
    const tags = [...note.matchAll(/#[^\s#|]+/g)].map((match) => match[0]);
    projects.push({ name, stage: cells[1], status: cells[2], updated: cells[3], tags, note: note.replace(/#[^\s#|]+\s*/g, '').trim() });
  }
  return projects;
}

async function readText(path, fallback = null) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return fallback;
    throw error;
  }
}

/** Read the ledger; ENOENT yields []. Any other failure throws (caller decides). */
export async function readLedger(root) {
  const text = await readText(join(root, 'projects', 'INDEX.md'));
  return text === null ? [] : parseLedger(text);
}

/** Append a ledger row (queued). */
/** Append a ledger row (queued). */
export function appendLedgerRow(root, fields) {
  return enqueue(() => writeLedgerRow(root, fields));
}

/** Append a ledger row WITHOUT taking the queue — callers must already be inside `enqueue()`. */
export async function writeLedgerRow(root, { name, stage, status, tags = [], note = '', updated = today() }) {
  const file = join(root, 'projects', 'INDEX.md');
  let ledger = await readText(file);
  if (ledger === null) ledger = LEDGER_HEADER;
  if (!ledger.endsWith('\n')) ledger += '\n';
  const tagPrefix = tags.length > 0 ? `${tags.join(' ')} ` : '';
  const row = `| ${cell(name)} | ${cell(stage)} | ${cell(status)} | ${cell(updated)} | ${tagPrefix}${cell(note)} |`;
  await writeFile(file, `${ledger}${row}\n`, 'utf8');
  return row;
}

/* ---------- idea pool (ideas.md) ---------- */

/** Parse lines shaped `- [2026-11-06] text`. */
export function parseIdeas(text) {
  const ideas = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^-\s+\[([^\]]+)\]\s+(.+)$/.exec(line.trim());
    if (match) ideas.push({ date: match[1], text: match[2].trim() });
  }
  return ideas;
}

export async function readIdeas(root) {
  const text = await readText(join(root, 'ideas.md'));
  return text === null ? [] : parseIdeas(text);
}

/** Append one idea (queued). */
export function addIdea(root, text) {
  return enqueue(async () => {
    const file = join(root, 'ideas.md');
    let content = await readText(file);
    if (content === null) content = IDEAS_HEADER;
    else if (!content.endsWith('\n')) content += '\n';
    await appendFile(file, `- [${today()}] ${cell(text)}\n`, 'utf8');
  });
}

/** Remove exactly one idea whose text equals `text` (queued). Resolves to the removed idea or null. */
export function removeIdeaExact(root, text) {
  return enqueue(async () => {
    const file = join(root, 'ideas.md');
    const content = await readText(file);
    if (content === null) return null;
    const eol = content.includes('\r\n') ? '\r\n' : '\n';
    const lines = content.split(/\r?\n/);
    const index = lines.findIndex((line) => {
      const match = /^-\s+\[([^\]]+)\]\s+(.+)$/.exec(line.trim());
      return match !== null && match[2].trim() === text;
    });
    if (index < 0) return null;
    const [removed] = lines.splice(index, 1);
    await writeFile(file, lines.join(eol), 'utf8');
    const match = /^-\s+\[([^\]]+)\]\s+(.+)$/.exec(removed.trim());
    return { date: match[1], text: match[2].trim() };
  });
}

/* ---------- misc ---------- */

export async function isDirectory(path) {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}
