import { readFile, writeFile, mkdir, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import {
  STAGES, HttpError, today, validateName, cell, cleanTags, enqueue,
  readLedger, writeLedgerRow, readIdeas, isDirectory,
} from './ledger.js';

/** Project state: folder → effective stage / score / pending decisions / CRs,
 *  plus the write operations (create, archive, restore, docs, bindings). */

const RESOLVED = ['✅', '已解决', '已决', '拍板', '已采纳'];
const PENDING_RE = /待(?:用户)?(?:确认|拍板|访谈|决策)[^\s，,;；/（）()|]{0,8}/;
const DOC_RE = /^(\d{2})-[^\\/:*?"<>|]*\.md$/;
const ARCHIVE = '_归档';
const BINDINGS = '.req-workbench.json';

async function readText(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

async function listMd(root, name) {
  const dir = join(root, 'projects', name);
  if (!(await isDirectory(dir))) throw new HttpError(404, 'not-found', `项目不存在：${name}`);
  return (await readdir(dir)).filter((file) => file.toLowerCase().endsWith('.md')).sort();
}

function tableRows(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cells = trimmed.split(/(?<!\\)\|/).slice(1, -1).map((part) => part.trim().replace(/\\\|/g, '|'));
    if (cells.length === 0 || /^[-: ]+$/.test(cells[0])) continue;
    rows.push(cells);
  }
  return rows;
}

const strip = (value) => String(value ?? '').replace(/\*\*/g, '').trim();

function num(value) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/* ---------- interview ---------- */

/** Completeness score from 01-访谈记录.md: `完整性评分：N/10` or a `总分 | N/10` row. */
function interviewScore(text) {
  if (text === null) return null;
  const inline = /完整性评分[^\n]*?(\d+(?:\.\d+)?)\s*\/\s*10/.exec(text);
  if (inline) return num(inline[1]);
  for (const row of tableRows(text)) {
    if (strip(row[0]) === '总分') {
      const match = /(\d+(?:\.\d+)?)\s*\/\s*10/.exec(row.slice(1).join(' '));
      if (match) return num(match[1]);
    }
  }
  return null;
}

/** Review score from 04-评审报告.md. The `总分` line may list 初评 → 复审; the last `N/10` is the final one. */
function reviewScore(text) {
  if (text === null) return null;
  const line = text.split(/\r?\n/).find((value) => /总分\**\s*[：:]/.test(value));
  if (!line) return null;
  const scores = [...line.matchAll(/(\d+(?:\.\d+)?)\s*\/\s*10/g)].map((match) => num(match[1]));
  return scores.length > 0 ? scores[scores.length - 1] : null;
}

/** Was the interview closure confirmed by the user?
 *  Evidence used (heuristic): a) an explicit sentence such as 「回溯表已确认 / 用户过目回溯表确认无误 /
 *  视为确认」; or b) every `R-nn` row of the 回溯表 carries 已确认. It is *un*confirmed when any
 *  row is still 待办 / 待回溯表确认. Undecidable → false. */
function interviewConfirmed(text, score) {
  if (text === null || score === null) return false;
  const rRows = tableRows(text).filter((row) => /^R-?\d+/.test(strip(row[0])));
  // A backtrack row that is still open beats any prose claiming confirmation.
  if (rRows.some((row) => row.slice(1).some((value) => /^待办$|待回溯表确认$|^待确认$/.test(strip(value))))) return false;
  // Prose evidence, line by line; lines that merely *ask* for confirmation ("待用户确认回溯表") do not count.
  const evidence = /回溯表[^\n|]{0,12}(已确认|确认无误|确认[:：]\s*\d{4}-\d{2}-\d{2}[^\n|]{0,10}用户)|用户[^\n|]{0,12}(回复|过目)[^\n|]{0,20}(确认|无误)|视为(整体)?确认|访谈(阶段)?(已)?(关闭|收尾|完成)/;
  const asking = /待[^。\n|]{0,10}(确认|过目)[^。\n|]{0,8}回溯表|回溯表[^。\n|]{0,12}待(确认|拍板)|确认请求/;
  const explicit = text.split(/\r?\n/).some((line) => evidence.test(line) && !asking.test(line));
  if (explicit) return true;
  return rRows.length > 0 && rRows.every((row) => /已确认/.test(row.join(' ')));
}

/* ---------- pending + CR ---------- */

/** Decisions the user still owes. Only stages before 定稿 carry interview/analysis items;
 *  from 已定稿 on, only open CRs wait for the user (they are reported separately). */
function extractPending(stage, docFile, texts, confirmed) {
  const pending = [];
  const push = (kind, id, text) => {
    const clean = String(text).replace(/\s+/g, ' ').trim();
    if (clean === '') return;
    if (pending.some((item) => item.id === id)) return;
    pending.push({ kind, id, text: clean.slice(0, 300) });
  };
  const early = stage === '访谈中' || stage === '分析中';

  // 1) Interview closure awaiting the user.
  if (early && texts['01'] !== null) {
    // Only backtrack rows (R-nn) count; the separate 「待办与假设」 table is tracked as tbd/other below.
    for (const cells of tableRows(texts['01'])) {
      if (!/^R-?\d+/.test(strip(cells[0]))) continue;
      if (cells.slice(1).some((value) => /^待办$|待回溯表确认$|^待确认$/.test(strip(value)))) push('interview-confirm', strip(cells[0]), cells.slice(1, 3).join(' — '));
    }
    if (!confirmed) push('interview-confirm', '回溯表', '访谈回溯表与完整性评分待用户确认（确认后才能进入分析）');
  }

  // 2) Open decisions (TBD-n / T-n) in 02 then 01, same "unresolved" marks as gen_board.py.
  if (early) {
    for (const prefix of ['02', '01']) {
      if (texts[prefix] === null) continue;
      for (const cells of tableRows(texts[prefix])) {
        const id = strip(cells[0]);
        if (!/^(TBD-?\d+|T-\d+)$/.test(id)) continue;
        if (RESOLVED.some((mark) => cells.join(' ').includes(mark))) continue;
        push('tbd', id, cells.slice(1).join(' — '));
      }
    }
  }

  // 3) Analysis awaiting confirmation / ledger status catch-all.
  const match = PENDING_RE.exec(texts.status ?? '');
  if (stage === '分析中' && match) push('analysis-confirm', '02', `需求分析待用户确认（台账：${texts.status.slice(0, 80)}）`);
  else if (match && stage !== '已交接') push('other', '台账', `台账状态：${match[0]}`);
  return pending;
}

function normalizeCr(id, title, body) {
  const decided = /^[ \t]*(?:[-*]\s*)?\**\s*(决定|决策|处理结果|审批|状态)\**\s*[：:][^\n]*$/m.exec(body)?.[0] ?? '';
  const basis = decided !== '' ? decided : (/待拍板|草案/.test(title) ? title : `${title} ${body}`);
  let status = '未知';
  if (/接受|采纳|✅|已落实|已完成|批准|已拍板|已执行/.test(basis)) status = '已接受';
  else if (/推迟/.test(basis)) status = '推迟';
  else if (/拒绝/.test(basis)) status = '拒绝';
  else if (/待拍板|草案/.test(basis)) status = '待拍板';
  return { id, title: title.slice(0, 80), status };
}

/** CRs from 05-变更记录.md: heading style (`## CR-1 标题` + `- 决定：…`) and table style (`| CR-001 | … |`). */
function parseCrs(text) {
  if (text === null) return [];
  const crs = [];
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^##\s*\**(CR-?\d+)\**\s*[·:：\-—（(]?\s*([^\n]*)/.exec(lines[index]);
    if (!match) continue;
    let end = index + 1;
    while (end < lines.length && !/^##\s/.test(lines[end])) end += 1;
    crs.push(normalizeCr(match[1], strip(match[2]), lines.slice(index + 1, end).join('\n')));
    index = end - 1;
  }
  for (const row of tableRows(text)) {
    const id = strip(row[0]);
    if (!/^CR-?\d+$/.test(id)) continue;
    const decision = row[5] ?? '';
    crs.push(normalizeCr(id, strip(row[3]).slice(0, 80), row.length > 5 ? `决定：${decision}` : ''));
  }
  const seen = new Set();
  return crs.filter((cr) => (seen.has(cr.id) ? false : (seen.add(cr.id), true)));
}

/* ---------- stage + project ---------- */

/** Stage implied by the documents on disk (档案即真相). */
function docStage(docFile, score, confirmed, review) {
  if (docFile('04') !== null) return review !== null && review >= 8 ? '已定稿' : '评审中';
  if (docFile('03') !== null) return 'PRD中';
  if (docFile('02') !== null) return '分析中';
  if (docFile('01') !== null && score !== null && score >= 7 && confirmed) return '分析中';
  return '访谈中';
}

export async function loadProject(root, row, sessionOf) {
  const dir = join(root, 'projects', row.name);
  const exists = await isDirectory(dir);
  const docs = exists ? (await readdir(dir)).filter((file) => file.toLowerCase().endsWith('.md')).sort() : [];
  const docFile = (prefix) => docs.find((file) => file.startsWith(`${prefix}-`)) ?? null;
  const texts = {};
  for (const prefix of ['01', '02', '04', '05']) {
    const file = docFile(prefix);
    // Iterations archive old rounds as `01-访谈记录-v1.md`; the unsuffixed file is the current one.
    texts[prefix] = file === null ? null : await readText(join(dir, file));
  }
  const score = interviewScore(texts['01']);
  const confirmed = interviewConfirmed(texts['01'], score);
  const review = reviewScore(texts['04']);
  const crs = texts['05'] === null ? [] : parseCrs(texts['05']);
  const ledgerStage = STAGES.includes(row.stage) ? row.stage : '';
  let stage = ledgerStage === '已交接' ? '已交接' : docStage(docFile, score, confirmed, review);
  if (!exists) stage = ledgerStage || '访谈中';
  const pending = extractPending(stage, docFile, { ...texts, status: row.status }, confirmed);
  const session = sessionOf ? sessionOf(row.name) : null;
  return {
    name: row.name,
    stage,
    ledgerStage: row.stage,
    stageMismatch: stage !== row.stage,
    status: row.status,
    updated: row.updated,
    tags: row.tags,
    note: row.note,
    docs,
    reviewScore: review,
    score,
    scoreConfirmed: confirmed,
    pending,
    crs,
    sessionId: session?.sessionId ?? null,
    running: session?.running ?? false,
  };
}

function inboxOf(projects, ideas) {
  const taskFor = (project, pending) => {
    if (pending.kind === 'interview-confirm') return project.stage === '访谈中' ? 'interview' : 'analyze';
    if (pending.kind === 'tbd' || pending.kind === 'analysis-confirm') return 'analyze';
    return { 访谈中: 'interview', 分析中: 'analyze', PRD中: 'prd', 评审中: 'review', 已定稿: 'handoff', 已交接: 'cr' }[project.stage] ?? 'continue';
  };
  const inbox = [];
  for (const project of projects) {
    for (const cr of project.crs.filter((item) => item.status === '待拍板')) {
      inbox.push({ kind: 'cr', project: project.name, id: cr.id, text: cr.title, task: 'cr' });
    }
    for (const pending of project.pending) {
      inbox.push({ kind: 'decision', project: project.name, id: pending.id, text: pending.text, pendingKind: pending.kind, task: taskFor(project, pending) });
    }
  }
  ideas.forEach((idea, index) => inbox.push({ kind: 'idea', project: null, id: `idea-${index}`, text: idea.text, date: idea.date, task: 'interview' }));
  return inbox;
}

export async function readBindings(root) {
  try {
    const parsed = JSON.parse(await readFile(join(root, BINDINGS), 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveBinding(root, name, sessionId) {
  return enqueue(async () => {
    const bindings = await readBindings(root);
    bindings[name] = sessionId;
    await writeFile(join(root, BINDINGS), `${JSON.stringify(bindings, null, 2)}\n`, 'utf8');
  });
}

/** Full workbench snapshot. `sessions` (optional): `{ sessionId, running, blank }[]`. */
export async function collectSummary(root, { sessions } = {}) {
  let rows;
  try {
    rows = await readLedger(root);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw new HttpError(500, 'ledger-unreadable', '台账 projects/INDEX.md 无法读取');
    rows = [];
  }
  const bindings = await readBindings(root);
  const live = new Map((sessions ?? []).map((item) => [item.sessionId, item]));
  const sessionOf = (name) => {
    const id = typeof bindings[name] === 'string' ? bindings[name] : null;
    const item = id !== null ? live.get(id) : undefined;
    return item && !item.blank ? { sessionId: id, running: Boolean(item.running) } : { sessionId: id, running: false };
  };
  const projects = [];
  for (const row of rows) projects.push(await loadProject(root, row, sessionOf));
  const stats = Object.fromEntries(STAGES.map((stage) => [stage, 0]));
  for (const project of projects) {
    if (stats[project.stage] !== undefined) stats[project.stage] += 1;
    else if (stats.访谈中 !== undefined) stats.访谈中 += 1;
  }
  const ideas = await readIdeas(root);
  let archived = [];
  try {
    archived = (await readdir(join(root, 'projects', ARCHIVE), { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {}
  return { root, projects, stats, total: projects.length, ideas, archived, inbox: inboxOf(projects, ideas) };
}

/* ---------- write operations ---------- */

export async function createProject(root, { name, originalWords, tags }) {
  const safeName = validateName(name);
  const words = String(originalWords ?? '').replace(/^立项[:：]\s*/, '').trim();
  if (words === '') throw new HttpError(400, 'bad-request', '原始想法不能为空');
  const cleanTagList = cleanTags(tags);
  return enqueue(async () => {
    const dir = join(root, 'projects', safeName);
    if (await isDirectory(dir)) return { name: safeName, exists: true, kickoff: '' };
    await mkdir(dir, { recursive: true });
    const card = [
      `# 需求卡片：${safeName}`, '',
      `- **一句话需求（原话）**：「${words}」`,
      '- **提出人**：用户',
      `- **提出日期**：${today()}`,
      '- **当前阶段**：访谈中', '',
      '## 价值初筛', '',
      '> 待访谈时问用户后填写（初筛只标风险不毙想法）。', '',
      '- 痛点真实吗：',
      '- 有没有替代：',
      '- 代价量级：',
      '- **结论**：', '',
      '> 本卡片原话永不改写。后续所有理解加工见 01-访谈记录.md 的回溯表。',
    ].join('\n');
    await writeFile(join(dir, '00-需求卡片.md'), card, 'utf8');
    await writeLedgerRow(root, { name: safeName, stage: '访谈中', status: '🆕 新建档，待访谈（初筛未做）', tags: cleanTagList, note: '由需求工作台建档' });
    const kickoff = [
      `【需求工作台】新需求「${safeName}」已建档（projects/${safeName}/），用户原话：「${words}」`,
      '请加载 req-workflow 与 req-interview：先做价值初筛三问（痛点真实吗 / 有没有替代 / 代价量级），再开始访谈，把需求问透（完整性评分 ≥7 才进入分析）。',
    ].join('\n');
    return { name: safeName, exists: false, kickoff };
  });
}

export function archiveProject(root, name) {
  const safeName = validateName(name);
  return enqueue(async () => {
    const dir = join(root, 'projects', safeName);
    if (!(await isDirectory(dir))) throw new HttpError(404, 'not-found', `项目不存在：${safeName}`);
    const target = join(root, 'projects', ARCHIVE, safeName);
    if (await isDirectory(target)) throw new HttpError(409, 'conflict', `归档区已有同名项目：${safeName}`);
    // 1) move the folder first; 2) back up the ledger row next to it; 3) only then drop the row.
    await mkdir(join(root, 'projects', ARCHIVE), { recursive: true });
    await rename(dir, target);
    const ledgerFile = join(root, 'projects', 'INDEX.md');
    const ledger = await readText(ledgerFile);
    const lines = (ledger ?? '').split(/\r?\n/);
    const index = lines.findIndex((line) => line.trim().startsWith('|') && line.split(/(?<!\\)\|/)[1]?.trim() === safeName);
    const row = index >= 0 ? lines[index] : '';
    await writeFile(join(target, '.ledger-row.md'), `# 归档前的台账行（恢复时原样放回）\n\n${row}\n`, 'utf8');
    if (index >= 0) {
      lines.splice(index, 1);
      await writeFile(ledgerFile, lines.join(ledger.includes('\r\n') ? '\r\n' : '\n'), 'utf8');
    }
    return { ok: true, name: safeName };
  });
}

export function restoreProject(root, name) {
  const safeName = validateName(name);
  return enqueue(async () => {
    const source = join(root, 'projects', ARCHIVE, safeName);
    if (!(await isDirectory(source))) throw new HttpError(404, 'not-found', `归档区没有该项目：${safeName}`);
    const target = join(root, 'projects', safeName);
    if (await isDirectory(target)) throw new HttpError(409, 'conflict', `已有同名项目：${safeName}`);
    const backup = await readText(join(source, '.ledger-row.md'));
    const row = backup === null ? '' : backup.split(/\r?\n/).find((line) => line.trim().startsWith('|') && !/\| 项目名 \|/.test(line) && !/^\|\s*-+/.test(line.trim()))?.trim() ?? '';
    await rename(source, target);
    let restored = false;
    if (row !== '') {
      const ledgerFile = join(root, 'projects', 'INDEX.md');
      let ledger = await readText(ledgerFile);
      if (ledger === null) ledger = '| 项目名 | 阶段 | 状态 | 最近更新 | 备注 |\n|---|---|---|---|---|\n';
      const exists = ledger.split(/\r?\n/).some((line) => line.trim().startsWith('|') && line.split(/(?<!\\)\|/)[1]?.trim() === safeName);
      if (!exists) {
        if (!ledger.endsWith('\n')) ledger += '\n';
        await writeFile(ledgerFile, `${ledger}${row}\n`, 'utf8');
        restored = true;
      }
    }
    await rm(join(target, '.ledger-row.md'), { force: true });
    return { ok: true, name: safeName, ledgerRestored: restored };
  });
}

/* ---------- documents ---------- */

export async function listDocs(root, name) {
  return listMd(root, validateName(name));
}

export async function readDoc(root, name, file) {
  const safeName = validateName(name);
  const match = DOC_RE.exec(String(file ?? ''));
  if (!match) throw new HttpError(400, 'bad-request', '只允许读取两位编号开头的 .md 文档');
  await listMd(root, safeName);
  const content = await readText(join(root, 'projects', safeName, file));
  if (content === null) throw new HttpError(404, 'not-found', `文档不存在：${file}`);
  return content;
}

export function saveDoc(root, name, file, content) {
  const safeName = validateName(name);
  if (!DOC_RE.test(String(file ?? ''))) throw new HttpError(400, 'bad-request', '只允许保存两位编号开头的 .md 文档');
  const text = String(content ?? '');
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes > 1024 * 1024) throw new HttpError(413, 'payload-too-large', '文档超过 1MB 上限');
  return enqueue(async () => {
    await listMd(root, safeName);
    const path = join(root, 'projects', safeName, file);
    if (await readText(path) === null) throw new HttpError(404, 'not-found', '只能保存已存在的文档（新文档请由会话按模板创建）');
    await writeFile(path, text, 'utf8');
    return { ok: true, bytes };
  });
}

export function kickoffFor(name, original) {
  return `【需求工作台】继续需求「${name}」，用户原话：「${original}」\n请加载 req-workflow，定位档案断点阶段，先向我复述当前状态与下一步，等我确认后再推进。`;
}
