import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { HttpError, readIdeas, addIdea, removeIdeaExact } from './lib/ledger.js';
import {
  collectSummary, createProject, archiveProject, restoreProject,
  listDocs, readDoc, saveDoc, readBindings, saveBinding,
} from './lib/project.js';
import { assistantPrompts, validatePlan, extractJson, callModel, gateFor, taskPrompt, TASK_NAMES } from './lib/prompts.js';

/** Host half of the requirements workbench plugin.
 *  It owns the workbench state (derived from the archive on disk) and executes the user's
 *  actions: ledger/idea writes, document reads/saves, and "run" = open/resume a Harness
 *  session in the workbench root and send it a fully-described stage task. */

const DEFAULT_ROOT = 'F:/python/需求';
const MAX_BODY_BYTES = 64 * 1024;

/* ---------- HTTP plumbing ---------- */

/** Strip absolute paths (and the configured root) from anything sent to the browser. */
function safeMessage(error, root) {
  if (error instanceof HttpError) return error.message;
  let text = typeof error === 'string' ? error : (error?.message ?? String(error));
  text = text.replace(/[A-Za-z]:[\\/][^\s'"`)]*/g, '…').replace(/(?<![\w])\/[^\s'"`)]{3,}/g, '…');
  if (root) text = text.split(root).join('…');
  return text.slice(0, 300);
}

function sendJson(res, statusCode, payload) {
  if (res.headersSent) return;
  res.statusCode = statusCode;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req, limit = MAX_BODY_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.byteLength;
    if (size > limit) {
      req.resume();
      throw new HttpError(413, 'payload-too-large', `请求体过大（上限 ${Math.round(limit / 1024)}KB）`);
    }
    chunks.push(chunk);
  }
  let parsed;
  try {
    parsed = JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
  } catch {
    throw new HttpError(400, 'bad-request', '请求体必须是 JSON');
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) throw new HttpError(400, 'bad-request', '请求体必须是 JSON 对象');
  return parsed;
}

const field = (body, key) => (typeof body[key] === 'string' ? body[key].trim() : '');

/** Build a `webServer.register` entry: auth-enforced (fenced by the WebServer itself) → method → content-type → body → handler. Never leaves a request unanswered. */
function route(root, { path, method = 'POST', json = method === 'POST', bodyLimit = MAX_BODY_BYTES, handler }) {
  return {
    kind: 'exact',
    path: `/${path}`,
    // DSH ≥0.3: the WebServer enforces per-route auth and only calls the handler with an admitted peer.
    auth: 'required',
    handler: async (req, res) => {
      try {
        if (req.method !== method) {
          res.statusCode = 405;
          res.setHeader('allow', method);
          res.end();
          return;
        }
        if (json) {
          const type = String(req.headers['content-type']).split(';', 1)[0]?.trim().toLowerCase();
          if (type !== 'application/json') throw new HttpError(415, 'unsupported-media-type', 'content-type 必须是 application/json');
        }
        await handler(req, res, bodyLimit);
      } catch (error) {
        if (res.headersSent) {
          res.end();
          return;
        }
        if (!(error instanceof HttpError)) console.error(`[req-workbench] ${method} /${path} failed:`, error);
        sendJson(res, error instanceof HttpError ? error.status : 500, {
          code: error instanceof HttpError ? error.code : 'internal-error',
          message: safeMessage(error, root),
        });
      }
    },
  };
}

/* ---------- session orchestration ---------- */

const sessionControllerOf = (ctx) => ctx.get('sessionController') ?? ctx.sessionController;

async function listSessions(ctx) {
  const controller = sessionControllerOf(ctx);
  if (!controller?.list) return null;
  const result = await controller.list({}, neverAborted().signal);
  return Array.isArray(result?.items) ? result.items : [];
}

/** DSH ≥0.3 RPC services require a caller signal (prompt calls signal.throwIfAborted()). */
function neverAborted() {
  return new AbortController();
}

/** Send `prompt` to the project's bound session, or create one in the workbench root first. */
async function dispatch(ctx, root, name, prompt) {
  const controller = sessionControllerOf(ctx);
  if (!controller?.create || !controller.prompt) {
    throw new HttpError(503, 'sessions-unavailable', '当前 Harness 未提供会话控制服务，无法自动开会话');
  }
  let items = [];
  try {
    items = (await listSessions(ctx)) ?? [];
  } catch {}
  const signal = neverAborted().signal;
  const live = new Map(items.map((item) => [item.sessionId ?? item.id, item]));
  const bindings = await readBindings(root);
  const bound = typeof bindings[name] === 'string' ? bindings[name] : null;
  let sessionId = null;
  let created = false;
  const existing = bound !== null ? live.get(bound) : undefined;
  if (existing && !existing.blank) {
    sessionId = bound;
  } else {
    ({ sessionId } = await controller.create({ cwd: root }));
    created = true;
    if (typeof controller.rename === 'function') {
      try {
        await controller.rename({ sessionId, title: `需求·${name}` });
      } catch {}
    }
    try {
      await saveBinding(root, name, sessionId);
    } catch (error) {
      console.warn(`[req-workbench] cannot persist session binding for ${name}:`, error?.message ?? error);
    }
  }
  await controller.prompt({
    sessionId,
    requestId: `reqwb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mode: 'queue',
    content: [{ type: 'text', text: prompt }],
  }, signal);
  return { sessionId, created };
}

async function originalWordsOf(root, name, docs) {
  const file = docs.find((value) => value.startsWith('00-'));
  if (!file) return name;
  try {
    const card = await readDoc(root, name, file);
    // Cards written by the workbench: `- **一句话需求（原话）**：「…」`; cards written by
    // req-workflow: a `## 原始想法（用户原话）` heading followed by the words on the next lines.
    const inline = /原话）\*{0,2}\s*[：:]\s*[「"]([^」"\n]+)/.exec(card);
    if (inline) return inline[1].trim();
    const section = /##\s*原始想法[^\n]*\n+([\s\S]*?)(?=\n##\s|$)/.exec(card);
    const words = (section?.[1] ?? '').split(/\r?\n/).map((line) => line.trim()).filter((line) => line !== '' && !line.startsWith('>') && !line.startsWith('<!--')).join('\n');
    return words.slice(0, 1000) || name;
  } catch {
    return name;
  }
}

/* ---------- apply ---------- */

export function apply(ctx, config) {
  const root = typeof config?.workbenchRoot === 'string' && config.workbenchRoot.trim() !== ''
    ? config.workbenchRoot.trim()
    : DEFAULT_ROOT;

  const routes = [
    route(root, {
      path: 'req-workbench/summary',
      method: 'GET',
      handler: async (req, res) => {
        let sessions;
        try {
          sessions = await listSessions(ctx);
        } catch {
          sessions = undefined; // session listing must never break the summary
        }
        sendJson(res, 200, await collectSummary(root, { sessions }));
      },
    }),
    route(root, {
      path: 'req-workbench/board',
      method: 'GET',
      handler: async (req, res) => {
        let html;
        try {
          html = await readFile(join(root, '看板.html'));
        } catch {
          throw new HttpError(404, 'board-not-found', '看板.html 不存在（请运行 scripts/gen_board.py 生成）');
        }
        // The board file lives in a git repo that Agent sessions can write to. A sandbox CSP gives the
        // document an opaque origin, so its scripts cannot call this plugin's same-origin write routes.
        res.statusCode = 200;
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.setHeader('cache-control', 'no-store');
        res.setHeader('content-security-policy', 'sandbox allow-scripts');
        res.setHeader('x-content-type-options', 'nosniff');
        res.end(html);
      },
    }),
    route(root, {
      path: 'req-workbench/ideas/add',
      handler: async (req, res) => {
        const text = field(await readJsonBody(req), 'text').slice(0, 2000);
        if (text === '') throw new HttpError(400, 'bad-request', 'text 不能为空');
        await addIdea(root, text);
        sendJson(res, 200, { ideas: await readIdeas(root) });
      },
    }),
    route(root, {
      path: 'req-workbench/ideas/remove',
      handler: async (req, res) => {
        const text = field(await readJsonBody(req), 'text');
        if (text === '') throw new HttpError(400, 'bad-request', 'text 不能为空');
        const removed = await removeIdeaExact(root, text);
        if (removed === null) throw new HttpError(404, 'not-found', '灵感池里没有这条灵感');
        sendJson(res, 200, { ideas: await readIdeas(root), removed });
      },
    }),
    route(root, {
      path: 'req-workbench/projects/create',
      handler: async (req, res) => {
        const body = await readJsonBody(req);
        sendJson(res, 200, await createProject(root, {
          name: field(body, 'name'),
          originalWords: field(body, 'originalWords').slice(0, 4000),
          tags: body.tags,
        }));
      },
    }),
    route(root, {
      path: 'req-workbench/projects/archive',
      handler: async (req, res) => sendJson(res, 200, await archiveProject(root, field(await readJsonBody(req), 'name'))),
    }),
    route(root, {
      path: 'req-workbench/projects/restore',
      handler: async (req, res) => sendJson(res, 200, await restoreProject(root, field(await readJsonBody(req), 'name'))),
    }),
    route(root, {
      path: 'req-workbench/projects/docs',
      handler: async (req, res) => sendJson(res, 200, { docs: await listDocs(root, field(await readJsonBody(req), 'name')) }),
    }),
    route(root, {
      path: 'req-workbench/projects/doc',
      handler: async (req, res) => {
        const body = await readJsonBody(req);
        sendJson(res, 200, { content: await readDoc(root, field(body, 'name'), field(body, 'file')) });
      },
    }),
    route(root, {
      path: 'req-workbench/projects/doc/save',
      // 1MB document + JSON escaping headroom.
      bodyLimit: 3 * 1024 * 1024,
      handler: async (req, res, limit) => {
        const body = await readJsonBody(req, limit);
        sendJson(res, 200, await saveDoc(root, field(body, 'name'), field(body, 'file'), typeof body.content === 'string' ? body.content : ''));
      },
    }),
    route(root, {
      path: 'req-workbench/assistant',
      handler: async (req, res) => {
        const body = await readJsonBody(req);
        const message = field(body, 'message').slice(0, 4000);
        if (message === '') throw new HttpError(400, 'bad-request', 'message 不能为空');
        const history = Array.isArray(body.history)
          ? body.history.slice(-6)
            .filter((row) => row && typeof row.text === 'string')
            .map((row) => ({ role: row.role === 'user' ? 'user' : 'assistant', text: String(row.text).slice(0, 500) }))
          : [];
        const abort = new AbortController();
        // Stop the model call when the browser goes away.
        res.on?.('close', () => { if (!res.writableEnded) abort.abort(); });
        req.on?.('aborted', () => abort.abort());
        const summary = await collectSummary(root);
        const prompts = assistantPrompts(summary, message, history);
        let plan;
        try {
          plan = validatePlan(extractJson(await callModel(ctx, { ...prompts, signal: abort.signal })), summary);
        } catch (error) {
          // No silent fallback: without the model only a read-only statistics answer is allowed.
          if (error instanceof HttpError && error.status === 499) throw error;
          if (/做到哪|进展|进度|有哪些|状态|多少|卡在/.test(message)) {
            sendJson(res, 200, {
              reply: `模型不可用，以下是台账统计：共 ${summary.total} 个需求，${Object.entries(summary.stats).filter(([, count]) => count > 0).map(([stage, count]) => `${stage} ${count}`).join('、')}；等你处理的事项 ${summary.inbox.length} 条（见收件箱）。`,
              action: 'none',
              degraded: true,
              degradedReason: safeMessage(error, root),
            });
            return;
          }
          throw new HttpError(503, 'model-unavailable', `助手暂时不可用（${safeMessage(error, root)}）。新需求请用「新建需求」，灵感可直接在速记栏记录。`);
        }
        if (plan.intent === 'idea') {
          await addIdea(root, plan.ideaText);
          sendJson(res, 200, { reply: plan.reply || '已记入灵感池。', action: 'idea-added', ideas: await readIdeas(root) });
          return;
        }
        if (plan.intent === 'new-requirement') {
          const created = await createProject(root, { name: plan.projectName, originalWords: message, tags: plan.tags });
          if (created.exists) {
            sendJson(res, 200, { reply: `「${created.name}」已有同名需求档案，未重复建档。要继续它，请说「继续${created.name}」。`, action: 'open-project', projectName: created.name, focus: 'interview' });
            return;
          }
          sendJson(res, 200, { reply: plan.reply || `已建档「${created.name}」并登记台账，待访谈。`, action: 'run', projectName: created.name, task: 'interview' });
          return;
        }
        if (plan.intent === 'change-request') {
          sendJson(res, 200, { reply: plan.reply || `收到。变更会登记到「${plan.projectName}」的 05-变更记录，并先给影响分析等你拍板。`, action: 'run', projectName: plan.projectName, task: 'cr', crText: plan.crText ?? '' });
          return;
        }
        if (plan.intent === 'continue') {
          sendJson(res, 200, { reply: plan.reply || `好的，继续「${plan.projectName}」。`, action: 'run', projectName: plan.projectName, task: 'continue' });
          return;
        }
        sendJson(res, 200, { reply: plan.reply || '好的。', action: 'none' });
      },
    }),
    route(root, {
      path: 'req-workbench/run',
      handler: async (req, res) => {
        const body = await readJsonBody(req);
        const name = field(body, 'name');
        const task = field(body, 'task');
        if (!TASK_NAMES.includes(task)) throw new HttpError(400, 'bad-request', `task 必须是：${TASK_NAMES.join(' / ')}`);
        const summary = await collectSummary(root);
        const project = summary.projects.find((item) => item.name === name);
        if (!project) throw new HttpError(404, 'not-found', `台账里没有该项目：${name.slice(0, 40)}`);
        const original = await originalWordsOf(root, project.name, project.docs);
        const prompt = taskPrompt(root, project, task, original, field(body, 'crText').slice(0, 1000));
        const blocked = gateFor(project, task);
        if (blocked) {
          sendJson(res, 200, { ok: false, blocked: blocked.blocked, missing: blocked.missing, prompt });
          return;
        }
        const { sessionId, created } = await dispatch(ctx, root, project.name, prompt);
        sendJson(res, 200, { ok: true, sessionId, created, prompt });
      },
    }),
  ];

  for (const entry of routes) {
    const label = `req-workbench: /${entry.path}`;
    ctx.effect(() => ctx.webServer.register(entry), label);
  }
}

// `sessionController` is resolved lazily (ctx.get) so its absence degrades `run` to a 503
// instead of blocking the whole plugin.
export const inject = ['webServer'];
