window.__ModuleLoader__.load({
  id: '@local/req-workbench',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'reqWorkbench';
    const PANEL_ID = 'req-workbench';
    const API_TIMEOUT_MS = 90 * 1000;
    const REFRESH_MS = 8000;

    /* ---------- dictionaries (zh / en key sets must stay identical) ---------- */
    const ZH = {
      panel: '需求工作台', titleLead: '需求', titleRest: '工作台',
      kicker: 'GUIZANG × REQ WORKBENCH — REQUIREMENTS LEDGER',
      refresh: '刷新', refreshDone: '已刷新', refreshedAt: '上次刷新', assistant: '需求助手',
      notePlaceholder: '一句话记下灵感，回车存入灵感池…', noteSave: '记下', propose: '提需求 →',
      rootLabel: '工作台目录', total: '在册需求', pendingTotal: '等我处理',
      tabInbox: '收件箱', tabProjects: '项目', tabArchive: '归档',
      flowLabel: '流程', flowA: 'A 访谈', flowB: 'B 分析', flowC: 'C PRD', flowD: 'D 评审', flowE: 'E 定稿', flowF: 'F 交接',
      clearFilter: '× 取消筛选',
      inboxEmpty: '没有等你处理的事。', inboxDecisions: '待你拍板', inboxCrs: '变更待拍板', inboxIdeas: '灵感待立项',
      inboxIdea: '灵感', inboxCr: '变更', noProject: '未关联项目',
      handle: '处理 →', promote: '立项 →', drop: '作废',
      dropConfirm: '作废这条灵感？将从灵感池删除。',
      colInterview: 'A · 访谈中', colAnalysis: 'B · 分析中', colPrd: 'C · PRD中', colReview: 'D · 评审中', colDone: 'E/F · 已完成',
      emptyColumn: '暂无项目',
      mismatch: '台账阶段与文档不符，按文档显示为{stage}', pendingBadge: '{n} 项待办', running: '● 会话进行中',
      taskInterview: '开始/继续访谈', taskAnalyze: '推进分析', taskPrd: '写 PRD', taskReview: '评审', taskHandoff: '交接',
      view: '查看', archive: '归档',
      archiveConfirm: '归档「{name}」？将移出工作台，可在归档页恢复，台账行会备份。',
      restore: '恢复', restoreConfirm: '恢复「{name}」到工作台？将移回 projects/ 并还原台账行。',
      archiveNote: '归档＝移出工作台（暂停或放弃的项目），与流程里的「定稿归档」不是一回事。',
      empty: '台账空白或不可读（projects/INDEX.md）', loadError: '调阅失败：{message}', loadFailed: '调阅失败：{message}',
      workspaceKicker: 'PROJECT WORKSPACE', closeWorkspace: '✕ 关闭',
      docsEmpty: '此项目暂无 Markdown 文档。', docLoadFailed: '读取文档失败：{message}',
      edit: '编辑', save: '保存', cancel: '取消', saved: '已保存（{bytes} 字节）', saveFailed: '保存失败：{message}',
      factsStage: '有效阶段', factsLedgerStage: '台账阶段', factsScore: '访谈评分', scoreValue: '{score}/10',
      scoreNone: '无评分', scoreUnconfirmed: '未确认', scoreConfirmed: '已确认',
      factsPending: '待决项', noPending: '无待决项', factsCrs: '变更记录', noCrs: '暂无变更记录',
      factsSession: '绑定会话', sessionNone: '未绑定会话',
      advance: '推进本阶段', registerCr: '登记变更', continueBreak: '继续（复述断点）',
      blockedTitle: '暂时无法推进', blockedMissing: '缺少：',
      busyHint: '正在处理上一条请求，请稍候…',
      jumpManual: '任务已发出，请在左侧会话列表打开「需求·{name}」', runFailed: '推进失败：{message}',
      panelInput: '想提什么，直接说', chipNew: '我想做个新需求…', chipList: '现在有哪些需求？', chipAsk: '需求都做到哪了？',
      send: '发送', thinking: '思考中…', heroTitle: '提个需求，剩下的我来补全。', heroSub: '新需求、灵感速记、进度问询，都可以直接说。',
      assistantFailed: '助手出错：{message}', archiveFailed: '归档失败：{message}', restoreFailed: '恢复失败：{message}',
      noteFailed: '记录失败：{message}', dropFailed: '作废失败：{message}',
    };
    const EN = {
      panel: 'Requirements workbench', titleLead: 'Requirements ', titleRest: 'workbench',
      kicker: 'GUIZANG × REQ WORKBENCH — REQUIREMENTS LEDGER',
      refresh: 'Refresh', refreshDone: 'Refreshed', refreshedAt: 'Last refresh', assistant: 'Assistant',
      notePlaceholder: 'Jot an idea; Enter saves it to the pool…', noteSave: 'Note it', propose: 'New requirement →',
      rootLabel: 'Workbench root', total: 'On record', pendingTotal: 'Waiting on me',
      tabInbox: 'Inbox', tabProjects: 'Projects', tabArchive: 'Archived',
      flowLabel: 'Flow', flowA: 'A Interview', flowB: 'B Analysis', flowC: 'C PRD', flowD: 'D Review', flowE: 'E Final', flowF: 'F Handoff',
      clearFilter: '× Clear filter',
      inboxEmpty: 'Nothing is waiting for you.', inboxDecisions: 'Your decisions', inboxCrs: 'Changes to rule on', inboxIdeas: 'Ideas to promote',
      inboxIdea: 'Idea', inboxCr: 'Change', noProject: 'No project',
      handle: 'Handle →', promote: 'Promote →', drop: 'Drop',
      dropConfirm: 'Drop this idea? It is removed from the pool.',
      colInterview: 'A · Interview', colAnalysis: 'B · Analysis', colPrd: 'C · PRD', colReview: 'D · Review', colDone: 'E/F · Done',
      emptyColumn: 'No projects',
      mismatch: 'Ledger stage disagrees with the documents; shown as {stage}', pendingBadge: '{n} open items', running: '● Session running',
      taskInterview: 'Start / continue interview', taskAnalyze: 'Advance analysis', taskPrd: 'Write PRD', taskReview: 'Review', taskHandoff: 'Hand off',
      view: 'Open', archive: 'Archive',
      archiveConfirm: 'Archive "{name}"? It leaves the workbench, can be restored from the Archived tab, and its ledger row is backed up.',
      restore: 'Restore', restoreConfirm: 'Restore "{name}"? It moves back to projects/ and its ledger row is restored.',
      archiveNote: 'Archiving = removing from the workbench (paused or dropped projects). It is not the "final archive" step of the flow.',
      empty: 'Ledger is empty or unreadable (projects/INDEX.md)',loadError: 'Failed to load: {message}', loadFailed: 'Failed to load: {message}',
      workspaceKicker: 'PROJECT WORKSPACE', closeWorkspace: '✕ Close',
      docsEmpty: 'This project has no Markdown documents yet.', docLoadFailed: 'Cannot read document: {message}',
      edit: 'Edit', save: 'Save', cancel: 'Cancel', saved: 'Saved ({bytes} bytes)', saveFailed: 'Save failed: {message}',
      factsStage: 'Effective stage', factsLedgerStage: 'Ledger stage', factsScore: 'Interview score', scoreValue: '{score}/10',
      scoreNone: 'No score', scoreUnconfirmed: 'Unconfirmed', scoreConfirmed: 'Confirmed',
      factsPending: 'Open decisions', noPending: 'No open decisions', factsCrs: 'Change requests', noCrs: 'No change requests',
      factsSession: 'Bound session', sessionNone: 'No session bound',
      advance: 'Advance this stage', registerCr: 'Register change', continueBreak: 'Continue (recap breakpoint)',
      blockedTitle: 'Cannot advance yet', blockedMissing: 'Missing: ',
      busyHint: 'Still working on the previous request…',
      jumpManual: 'Task sent. Open "需求·{name}" in the session list on the left.', runFailed: 'Advance failed: {message}',
      panelInput: 'Type here', chipNew: 'I want to build something…', chipList: 'What requirements do we have?', chipAsk: 'Where is everything?',
      send: 'Send', thinking: 'Thinking…', heroTitle: 'State a need, I will do the rest.', heroSub: 'New requirements, quick ideas, progress queries — just say it.',
      assistantFailed: 'Assistant error: {message}', archiveFailed: 'Archive failed: {message}', restoreFailed: 'Restore failed: {message}',
      noteFailed: 'Could not save: {message}', dropFailed: 'Drop failed: {message}',
    };
    const DICTIONARIES = { zh: ZH, en: EN };

    /* ---------- GZ tokens ---------- */
    const PAPER = '#fafaf8';
    const PAPER2 = '#f0f0ee';
    const INK = '#0a0a0a';
    const BODY = '#252524';
    const MUTED = '#737373';
    const LINE = '#d4d4d2';
    const LINE_STRONG = '#a3a3a3';
    const IKB = '#002FA7';
    const IKB_SOFT = '#d5deef';
    const LEMON_INK = '#7a5f00';
    const LEMON_SOFT = '#fbf6e1';
    const GREEN_INK = '#4a6400';
    const GREEN_SOFT = '#f2f8e1';
    const ORANGE = '#FF6B35';
    const ORANGE_SOFT = '#fee8de';
    const DEEP = '#001d6b';
    const WHITE = '#fff';
    const SANS = "'Inter','Noto Sans SC','PingFang SC','Hiragino Sans GB','Microsoft YaHei',system-ui,sans-serif";
    const MONO = "'JetBrains Mono','Noto Sans SC',ui-monospace,'SF Mono',Menlo,monospace";

    const STAGE_INK = {
      '访谈中': { ink: ORANGE, soft: ORANGE_SOFT, label: 'A', task: 'interview' },
      '分析中': { ink: IKB, soft: IKB_SOFT, label: 'B', task: 'analyze' },
      'PRD中': { ink: LEMON_INK, soft: LEMON_SOFT, label: 'C', task: 'prd' },
      '评审中': { ink: DEEP, soft: IKB_SOFT, label: 'D', task: 'review' },
      '已定稿': { ink: GREEN_INK, soft: GREEN_SOFT, label: 'E', task: 'handoff' },
      '已交接': { ink: MUTED, soft: PAPER2, label: 'F', task: null },
    };
    const STAGES = Object.keys(STAGE_INK);
    const ACTIVE_STAGES = ['访谈中', '分析中', 'PRD中', '评审中'];
    const DONE_STAGES = ['已定稿', '已交接'];
    const COLUMNS = [
      { key: '访谈中', label: 'colInterview', stages: ['访谈中'] },
      { key: '分析中', label: 'colAnalysis', stages: ['分析中'] },
      { key: 'PRD中', label: 'colPrd', stages: ['PRD中'] },
      { key: '评审中', label: 'colReview', stages: ['评审中'] },
      { key: 'done', label: 'colDone', stages: DONE_STAGES },
    ];
    const FLOW = [['flowA', '访谈中'], ['flowB', '分析中'], ['flowC', 'PRD中'], ['flowD', '评审中'], ['flowE', '已定稿'], ['flowF', '已交接']];
    const TASK_LABEL = { interview: 'taskInterview', analyze: 'taskAnalyze', prd: 'taskPrd', review: 'taskReview', handoff: 'taskHandoff' };
    const INBOX_GROUPS = [
      { kind: 'decision', label: 'inboxDecisions' },
      { kind: 'cr', label: 'inboxCrs' },
      { kind: 'idea', label: 'inboxIdeas' },
    ];

    function stageMark(stage) {
      return STAGE_INK[stage] ?? { ink: MUTED, soft: PAPER2, label: '·', task: null };
    }
    function fill(text, values) {
      return String(text).replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
    }
    function errText(reason) {
      if (reason?.name === 'AbortError') return `timeout ${API_TIMEOUT_MS / 1000}s`;
      return String(reason?.message ?? reason);
    }

    /* ---------- API ---------- */
    function api(path, body) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
      const options = {
        method: body === undefined ? 'GET' : 'POST',
        credentials: 'same-origin',
        signal: controller.signal,
      };
      if (body !== undefined) {
        options.headers = { 'content-type': 'application/json' };
        options.body = JSON.stringify(body);
      }
      return fetch(`req-workbench/${path}`, options)
        .then(async (response) => {
          const text = await response.text();
          let payload = null;
          try { payload = text === '' ? null : JSON.parse(text); } catch { payload = null; }
          if (!response.ok) {
            const error = new Error(payload?.message ?? `HTTP ${response.status}`);
            error.status = response.status;
            throw error;
          }
          return payload;
        })
        .finally(() => clearTimeout(timer));
    }

    /* ---------- lightweight Markdown renderer (React elements only) ---------- */
    const MD = {
      h2: { fontSize: 22, fontWeight: 500, letterSpacing: '-0.01em', margin: '22px 0 10px', color: INK },
      h3: { fontSize: 18, fontWeight: 500, margin: '18px 0 8px', color: INK },
      h4: { fontSize: 15, fontWeight: 600, margin: '14px 0 6px', color: INK },
      h5: { fontSize: 13.5, fontWeight: 600, margin: '12px 0 6px', color: IKB },
      p: { margin: '0 0 10px' },
      ul: { margin: '0 0 10px', paddingLeft: 22 },
      ol: { margin: '0 0 10px', paddingLeft: 22 },
      li: { marginBottom: 4 },
      quote: { margin: '0 0 12px', padding: '8px 14px', borderLeft: `3px solid ${IKB}`, background: IKB_SOFT, color: BODY },
      code: { margin: '0 0 12px', padding: '12px 14px', background: PAPER2, border: `1px solid ${LINE}`, borderRadius: 4, overflow: 'auto', fontFamily: MONO, fontSize: 12, lineHeight: 1.6 },
      inlineCode: { fontFamily: MONO, fontSize: 12.5, background: PAPER2, padding: '1px 5px', borderRadius: 3 },
      hr: { border: 'none', borderTop: `1px solid ${LINE}`, margin: '16px 0' },
      table: { borderCollapse: 'collapse', margin: '0 0 12px', fontSize: 12.5, width: '100%' },
      cell: { border: `1px solid ${LINE}`, padding: '6px 10px', textAlign: 'left', verticalAlign: 'top' },
      th: { background: PAPER2, fontWeight: 600, color: INK },
      link: { color: IKB },
    };

    function inline(text, keyBase) {
      const out = [];
      const pattern = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\n]+\))/g;
      let last = 0;
      let match = pattern.exec(text);
      let index = 0;
      while (match !== null) {
        if (match.index > last) out.push(text.slice(last, match.index));
        const token = match[0];
        const key = `${keyBase}-${index}`;
        if (token.startsWith('**')) out.push(h('strong', { key }, token.slice(2, -2)));
        else if (token.startsWith('`')) out.push(h('code', { key, style: MD.inlineCode }, token.slice(1, -1)));
        else if (token.startsWith('[')) {
          const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
          const href = link?.[2] ?? '';
          const label = link?.[1] ?? token;
          if (/^(https?:|mailto:|#)/.test(href)) {
            out.push(h('a', { key, style: MD.link, href, target: '_blank', rel: 'noopener noreferrer' }, label));
          } else {
            out.push(h('span', { key, style: MD.link }, label));
          }
        } else out.push(h('em', { key }, token.slice(1, -1)));
        index += 1;
        last = match.index + token.length;
        match = pattern.exec(text);
      }
      if (last < text.length) out.push(text.slice(last));
      return out;
    }

    function splitCells(line) {
      return line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').split('|').map((cell) => cell.trim());
    }

    function Markdown(props) {
      const lines = String(props.text ?? '').replace(/\r\n/g, '\n').split('\n');
      const out = [];
      let i = 0;
      let n = 0;
      const isList = (line) => /^\s*([-*+]|\d+[.)])\s+/.test(line);
      const isBlockStart = (line) => /^(#{1,6}\s|```|\s*>\s?|\s*([-*+]|\d+[.)])\s+)/.test(line) || /^\s*(-{3,}|\*{3,})\s*$/.test(line);
      while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();
        if (trimmed === '') { i += 1; continue; }
        const fence = /^```(\S*)\s*$/.exec(trimmed);
        if (fence) {
          const buf = [];
          i += 1;
          while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) { buf.push(lines[i]); i += 1; }
          i += 1;
          out.push(h('pre', { key: n, style: MD.code }, h('code', null, buf.join('\n'))));
          n += 1;
          continue;
        }
        if (/^(-{3,}|\*{3,})\s*$/.test(trimmed)) { out.push(h('hr', { key: n, style: MD.hr })); n += 1; i += 1; continue; }
        const head = /^(#{1,6})\s+(.*)$/.exec(line);
        if (head) {
          const level = Math.min(5, head[1].length + 1);
          out.push(h(`h${level}`, { key: n, style: MD[`h${level}`] }, ...inline(head[2], n)));
          n += 1; i += 1; continue;
        }
        if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1]) && lines[i + 1].includes('-')) {
          const header = splitCells(line);
          const rows = [];
          i += 2;
          while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') { rows.push(splitCells(lines[i])); i += 1; }
          out.push(h('table', { key: n, style: MD.table },
            h('thead', null, h('tr', null, header.map((cell, c) => h('th', { key: c, style: { ...MD.cell, ...MD.th } }, ...inline(cell, `${n}h${c}`))))),
            h('tbody', null, rows.map((row, r) => h('tr', { key: r }, row.map((cell, c) => h('td', { key: c, style: MD.cell }, ...inline(cell, `${n}r${r}c${c}`))))))));
          n += 1;
          continue;
        }
        if (/^\s*>\s?/.test(line)) {
          const buf = [];
          while (i < lines.length && /^\s*>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i += 1; }
          out.push(h('blockquote', { key: n, style: MD.quote }, h('p', { style: { margin: 0 } }, ...inline(buf.join(' '), n))));
          n += 1;
          continue;
        }
        if (isList(line)) {
          const ordered = /^\s*\d+[.)]\s+/.test(line);
          const items = [];
          while (i < lines.length && isList(lines[i])) {
            const item = [lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, '')];
            i += 1;
            while (i < lines.length && lines[i].trim() !== '' && !isBlockStart(lines[i])) { item.push(lines[i].trim()); i += 1; }
            items.push(item.join(' '));
          }
          out.push(h(ordered ? 'ol' : 'ul', { key: n, style: ordered ? MD.ol : MD.ul },
            items.map((item, r) => h('li', { key: r, style: MD.li }, ...inline(item, `${n}i${r}`)))));
          n += 1;
          continue;
        }
        const buf = [trimmed];
        i += 1;
        while (i < lines.length && lines[i].trim() !== '' && !isBlockStart(lines[i])) { buf.push(lines[i].trim()); i += 1; }
        out.push(h('p', { key: n, style: MD.p }, ...inline(buf.join(' '), n)));
        n += 1;
      }
      return h('div', null, out);
    }

    function PanelIcon(props) {
      const size = props?.size ?? 20;
      return h('svg', { viewBox: '0 0 64 64', width: size, height: size, 'aria-hidden': true, style: { display: 'block' } },
        h('rect', { x: 8, y: 10, width: 40, height: 44, rx: 1, fill: 'none', stroke: 'currentColor', 'stroke-width': 4 }),
        h('line', { x1: 8, y1: 22, x2: 48, y2: 22, stroke: 'currentColor', 'stroke-width': 3 }),
        h('line', { x1: 18, y1: 32, x2: 38, y2: 32, stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round' }),
        h('line', { x1: 18, y1: 40, x2: 34, y2: 40, stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'round' }),
        h('rect', { x: 36, y: 36, width: 18, height: 18, fill: 'currentColor', opacity: 0.9 }));
    }

    /* ---------- page ---------- */
    function Page(props) {
      const t = props.t;
      const layout = props.layout;
      const uiWorkspace = props.uiWorkspace;
      const [data, setData] = React.useState(null);
      const [error, setError] = React.useState(null);
      const [tab, setTab] = React.useState('inbox');
      const [stageFilter, setStageFilter] = React.useState(null);
      const [draft, setDraft] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [busyRun, setBusyRun] = React.useState(false);
      const [chat, setChat] = React.useState([]);
      const [toast, setToast] = React.useState(null);
      const [assistantOpen, setAssistantOpen] = React.useState(false);
      const [panelDraft, setPanelDraft] = React.useState('');
      const [workspace, setWorkspace] = React.useState(null);
      const [refreshedAt, setRefreshedAt] = React.useState(null);
      const [spinning, setSpinning] = React.useState(false);
      const scrollRef = React.useRef(null);
      const toastTimer = React.useRef(null);
      const wsSeq = React.useRef(0);
      const wsRef = React.useRef(null);
      wsRef.current = workspace;

      function showToast(message) {
        setToast(message);
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 3500);
      }

      function patchWorkspace(name, seq, patch) {
        setWorkspace((current) => {
          if (current === null || current.name !== name || wsSeq.current !== seq) return current;
          return { ...current, ...(typeof patch === 'function' ? patch(current) : patch) };
        });
      }

      const load = React.useCallback(() => api('summary')
        .then((payload) => {
          setData(payload);
          setError(null);
          setRefreshedAt(new Date());
          const open = wsRef.current;
          if (open !== null && open.name !== undefined) {
            return api('projects/docs', { name: open.name })
              .then((docs) => patchWorkspace(open.name, wsSeq.current, { docs: docs?.docs ?? [] }))
              .catch(() => {});
          }
          return undefined;
        })
        .catch((reason) => setError(errText(reason))), []);

      React.useEffect(() => { load(); }, [load]);
      React.useEffect(() => {
        const timer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'visible') load();
        }, REFRESH_MS);
        return () => clearInterval(timer);
      }, [load]);
      React.useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, [chat, busy, assistantOpen]);
      React.useEffect(() => {
        if (workspace === null) return undefined;
        const onKey = (event) => { if (event.key === 'Escape') closeWorkspace(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [workspace === null]);

      function jumpToSession(sessionId, name) {
        try {
          layout?.selectPanel('conversation');
          if (uiWorkspace && typeof uiWorkspace.openSession === 'function') {
            uiWorkspace.openSession(sessionId);
          } else {
            showToast(fill(t('jumpManual'), { name }));
          }
        } catch {
          showToast(fill(t('jumpManual'), { name }));
        }
      }

      async function run(name, task, extra) {
        if (busyRun) { showToast(t('busyHint')); return null; }
        setBusyRun(true);
        try {
          const payload = await api('run', { name, task, ...(extra?.crText ? { crText: extra.crText } : {}) });
          if (payload?.ok) {
            setWorkspace(null);
            load();
            jumpToSession(payload.sessionId, name);
          } else if (payload && wsRef.current?.name !== name) {
            // Started from the inbox or a card: a blocked task must still be explained, so open the
            // project workspace and show what is missing instead of failing silently.
            const result = payload;
            await openWorkspace(name, {});
            patchWorkspace(name, wsSeq.current, { blocked: String(result.blocked ?? ''), missing: Array.isArray(result.missing) ? result.missing : [] });
          }
          return payload;
        } catch (reason) {
          showToast(fill(t('runFailed'), { message: errText(reason) }));
          return null;
        } finally {
          setBusyRun(false);
        }
      }

      async function runInWorkspace(project, task) {
        const result = await run(project.name, task);
        if (result && !result.ok) {
          patchWorkspace(project.name, wsSeq.current, { blocked: String(result.blocked ?? ''), missing: Array.isArray(result.missing) ? result.missing : [] });
        }
      }

      async function send(text, options) {
        const open = options?.open === true;
        const message = String(text ?? '').trim();
        if (message === '') return;
        if (busy) { showToast(t('busyHint')); return; }
        if (open) setAssistantOpen(true);
        setBusy(true);
        const history = chat.slice(-6).map((row) => ({ role: row.role, text: row.text }));
        setChat((rows) => [...rows, { role: 'user', text: message }]);
        setPanelDraft('');
        let payload = null;
        try {
          payload = await api('assistant', { message, history });
          setChat((rows) => [...rows, { role: 'assistant', text: payload?.reply ?? '', payload }]);
        } catch (reason) {
          setChat((rows) => [...rows, { role: 'assistant', text: fill(t('assistantFailed'), { message: errText(reason) }), payload: null }]);
        } finally {
          setBusy(false);
        }
        if (payload === null) return;
        load();
        const name = payload.projectName;
        if (payload.action === 'open-interview' && name) await run(name, 'interview');
        else if (payload.action === 'run' && name) await run(name, payload.task ?? 'continue', { crText: payload.crText });
        else if (payload.action === 'open-project' && name) openWorkspace(name, { crFocus: true });
      }

      async function recordIdea(text) {
        const value = String(text ?? '').trim();
        if (value === '') return;
        if (busy) { showToast(t('busyHint')); return; }
        setDraft('');
        try {
          const payload = await api('ideas/add', { text: value });
          setData((current) => (current === null ? current : { ...current, ideas: payload?.ideas ?? [] }));
        } catch (reason) {
          setDraft(value);
          showToast(fill(t('noteFailed'), { message: errText(reason) }));
        }
      }

      function carryToAssistant() {
        setPanelDraft(draft.trim());
        setAssistantOpen(true);
      }

      async function removeIdea(text) {
        if (!window.confirm(t('dropConfirm'))) return;
        try {
          const payload = await api('ideas/remove', { text });
          setData((current) => (current === null ? current : { ...current, ideas: payload?.ideas ?? [], inbox: (current.inbox ?? []).filter((item) => !(item.kind === 'idea' && item.text === text)) }));
          load();
        } catch (reason) {
          showToast(fill(t('dropFailed'), { message: errText(reason) }));
        }
      }

      async function archiveProject(name) {
        if (!window.confirm(fill(t('archiveConfirm'), { name }))) return;
        try {
          await api('projects/archive', { name });
          load();
        } catch (reason) {
          showToast(fill(t('archiveFailed'), { message: errText(reason) }));
        }
      }

      async function restoreProject(name) {
        if (!window.confirm(fill(t('restoreConfirm'), { name }))) return;
        try {
          await api('projects/restore', { name });
          load();
        } catch (reason) {
          showToast(fill(t('restoreFailed'), { message: errText(reason) }));
        }
      }

      async function loadDoc(name, file, seq) {
        patchWorkspace(name, seq, { file, content: null, editing: false });
        try {
          const payload = await api('projects/doc', { name, file });
          patchWorkspace(name, seq, { content: payload?.content ?? '' });
        } catch (reason) {
          patchWorkspace(name, seq, { content: '' });
          showToast(fill(t('docLoadFailed'), { message: errText(reason) }));
        }
      }

      async function openWorkspace(name, options) {
        const seq = wsSeq.current + 1;
        wsSeq.current = seq;
        setWorkspace({
          name, docs: null, file: null, content: null, editing: false, draft: '',
          blocked: typeof options?.blocked === 'string' ? options.blocked : null,
          missing: Array.isArray(options?.missing) ? options.missing : [], crFocus: options?.crFocus === true,
        });
        try {
          const payload = await api('projects/docs', { name });
          const docs = payload?.docs ?? [];
          patchWorkspace(name, seq, { docs });
          if (docs.length > 0) await loadDoc(name, docs[0], seq);
        } catch (reason) {
          patchWorkspace(name, seq, { docs: [] });
          showToast(fill(t('docLoadFailed'), { message: errText(reason) }));
        }
      }

      function closeWorkspace() {
        wsSeq.current += 1;
        setWorkspace(null);
      }

      async function saveDoc() {
        if (workspace === null || workspace.file === null) return;
        const { name, file, draft: content } = workspace;
        try {
          const payload = await api('projects/doc/save', { name, file, content });
          const saved = await api('projects/doc', { name, file });
          patchWorkspace(name, wsSeq.current, { content: saved?.content ?? content, editing: false });
          showToast(fill(t('saved'), { bytes: payload?.bytes ?? content.length }));
          load();
        } catch (reason) {
          showToast(fill(t('saveFailed'), { message: errText(reason) }));
        }
      }

      const project = workspace !== null && data !== null ? ((data.projects ?? []).find((row) => row.name === workspace.name) ?? null) : null;
      const projects = data?.projects ?? [];
      const inbox = data?.inbox ?? [];
      const ideas = data?.ideas ?? [];
      const archived = data?.archived ?? [];
      const pendingCrCount = (row) => (row.crs ?? []).filter((cr) => /待/.test(cr.status ?? '')).length;

      const s = {
        sheet: {
          minHeight: '100%', boxSizing: 'border-box', padding: '28px 40px 120px', color: INK, fontFamily: SANS, position: 'relative',
          overflow: 'auto', background: PAPER, backgroundImage: 'radial-gradient(rgba(10,10,10,0.05) 1px, transparent 1px)', backgroundSize: '24px 24px',
        },
        topbar: { display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' },
        title: { fontSize: 26, fontWeight: 200, letterSpacing: '-0.03em', margin: 0, color: INK, lineHeight: 1.1 },
        titleAccent: { color: IKB },
        flow: { display: 'flex', alignItems: 'center', gap: 4, fontFamily: MONO, fontSize: 11, flexWrap: 'wrap' },
        flowBtn: (active, ink) => ({
          padding: '4px 10px', border: `1px solid ${ink}`, color: ink, background: active ? ink : 'transparent',
          cursor: 'pointer', borderRadius: 2, font: `11px ${MONO}`,
        }),
        flowArrow: { color: LINE_STRONG, margin: '0 2px' },
        toolbar: { display: 'flex', gap: 8, marginLeft: 'auto' },
        toolBtn: { font: `12px ${SANS}`, fontWeight: 500, padding: '6px 14px', border: `1px solid ${LINE}`, background: 'transparent', color: BODY, cursor: 'pointer', borderRadius: 4, whiteSpace: 'nowrap' },
        toolBtnBlue: { font: `12px ${SANS}`, fontWeight: 500, padding: '6px 14px', border: `1px solid ${IKB}`, background: 'transparent', color: IKB, cursor: 'pointer', borderRadius: 4, whiteSpace: 'nowrap' },
        kicker: { fontFamily: MONO, fontSize: 11, letterSpacing: '0.2em', color: MUTED, marginBottom: 6 },
        hero: { display: 'flex', marginTop: 18, border: `1px solid ${LINE_STRONG}`, background: WHITE, borderRadius: 4, overflow: 'hidden' },
        heroInput: { flex: 1, minWidth: 0, font: `14px ${SANS}`, padding: '11px 16px', border: 'none', background: 'transparent', color: INK, outline: 'none' },
        heroBtn: { font: `13px ${SANS}`, fontWeight: 500, padding: '0 18px', border: 'none', borderLeft: `1px solid ${LINE}`, background: PAPER2, color: INK, cursor: 'pointer', whiteSpace: 'nowrap' },
        heroBtnBlue: { font: `13px ${SANS}`, fontWeight: 500, padding: '0 18px', border: 'none', borderLeft: `1px solid ${LINE}`, background: IKB, color: WHITE, cursor: 'pointer', whiteSpace: 'nowrap' },
        stats: { display: 'flex', gap: 36, flexWrap: 'wrap', marginTop: 22 },
        stat: { borderTop: `1px solid ${LINE_STRONG}`, paddingTop: 10, minWidth: 110, display: 'flex', flexDirection: 'column', gap: 4 },
        statLabel: { fontFamily: MONO, fontSize: 11, letterSpacing: '0.12em', color: MUTED },
        statValue: { fontSize: 30, fontWeight: 200, lineHeight: 1, fontVariantNumeric: 'tabular-nums lining-nums', color: INK },
        tabs: { display: 'flex', gap: 4, marginTop: 30, borderBottom: `1px solid ${LINE_STRONG}` },
        tab: (active) => ({
          font: `13px ${SANS}`, fontWeight: active ? 600 : 400, padding: '9px 16px', border: 'none', borderBottom: active ? `2px solid ${IKB}` : '2px solid transparent',
          background: 'transparent', color: active ? INK : MUTED, cursor: 'pointer', marginBottom: -1,
        }),
        badge: (ink) => ({ fontFamily: MONO, fontSize: 10.5, color: WHITE, background: ink, borderRadius: 9, padding: '1px 7px', marginLeft: 6 }),
        groupHead: { fontFamily: MONO, fontSize: 11, letterSpacing: '0.16em', color: MUTED, margin: '22px 0 8px' },
        inboxRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', border: `1px solid ${LINE}`, borderLeft: `3px solid ${IKB}`, background: WHITE, borderRadius: 4, marginBottom: 8, flexWrap: 'wrap' },
        inboxKind: { fontFamily: MONO, fontSize: 10, color: MUTED, letterSpacing: '0.1em', minWidth: 44 },
        inboxProject: { font: `13px ${SANS}`, fontWeight: 600, color: INK, background: 'none', border: 'none', cursor: 'pointer', padding: 0 },
        inboxText: { flex: 1, minWidth: 200, fontSize: 13.5, lineHeight: 1.6, color: BODY },
        empty: { padding: 40, color: MUTED, fontSize: 13, textAlign: 'center', border: `1px dashed ${LINE_STRONG}`, borderRadius: 4, marginTop: 12 },
        error: { padding: 24, color: IKB, fontSize: 13, border: `1px solid ${IKB}`, borderRadius: 4, marginTop: 12, fontFamily: MONO },
        cols: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20, marginTop: 16, alignItems: 'start' },
        col: (dim) => ({ minWidth: 0, opacity: dim ? 0.35 : 1 }),
        colHead: { fontSize: 13, fontWeight: 600, paddingBottom: 8, borderBottom: `2px solid ${INK}`, marginBottom: 12, display: 'flex', justifyContent: 'space-between', fontFamily: MONO },
        card: (ink) => ({ borderTop: `2px solid ${ink}`, paddingTop: 12, paddingBottom: 10, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0, marginBottom: 4 }),
        cardTop: { display: 'flex', alignItems: 'baseline', gap: 8 },
        cardIndex: { fontFamily: MONO, fontSize: 10, color: MUTED },
        nameBtn: { fontSize: 15.5, fontWeight: 500, lineHeight: 1.35, flex: 1, color: INK, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0, fontFamily: SANS, minWidth: 0, overflowWrap: 'anywhere' },
        stageTag: (stage) => { const m = stageMark(stage); return { fontFamily: MONO, fontSize: 10.5, whiteSpace: 'nowrap', padding: '2px 8px', borderRadius: 2, color: m.ink, background: m.soft, alignSelf: 'flex-start' }; },
        cardNote: { fontSize: 12.5, lineHeight: 1.7, color: BODY, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
        cardTags: { display: 'flex', gap: 6, flexWrap: 'wrap' },
        cardTag: { fontFamily: MONO, fontSize: 11, color: IKB },
        tagWarn: { fontFamily: MONO, fontSize: 10, color: ORANGE, border: `1px solid ${ORANGE}`, borderRadius: 2, padding: '1px 6px', alignSelf: 'flex-start' },
        tagBlue: { fontFamily: MONO, fontSize: 10, color: IKB, border: `1px solid ${IKB}`, borderRadius: 2, padding: '1px 6px', alignSelf: 'flex-start' },
        statusLine: { fontFamily: MONO, fontSize: 10.5, color: MUTED, borderTop: `1px solid ${LINE}`, paddingTop: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
        cardActions: { display: 'flex', gap: 6, flexWrap: 'wrap' },
        btn: { font: `12px ${SANS}`, fontWeight: 500, padding: '6px 14px', cursor: 'pointer', borderRadius: 3, border: 'none', whiteSpace: 'nowrap' },
        btnBlue: { background: IKB, color: WHITE },
        btnInk: { border: `1px solid ${LINE}`, background: 'transparent', color: BODY },
        btnOrange: { background: ORANGE, color: WHITE },
        archiveRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderBottom: `1px solid ${LINE}` },
        board: { width: '100%', height: 'calc(100vh - 220px)', minHeight: 480, marginTop: 20, border: `1px solid ${LINE_STRONG}`, borderRadius: 4, background: WHITE },
        toast: { position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)', padding: '8px 18px', fontSize: 13, fontFamily: SANS, background: INK, color: PAPER, borderRadius: 4, zIndex: 90, maxWidth: '70vw' },
        fab: { position: 'fixed', right: 32, bottom: 32, padding: '12px 22px', borderRadius: 4, border: 'none', background: IKB, color: WHITE, font: `600 14px ${SANS}`, cursor: 'pointer', boxShadow: '0 8px 32px rgba(0,47,167,0.35)', zIndex: workspace ? 80 : 30 },
        overlay: { position: 'fixed', inset: 0, background: 'rgba(10,10,10,0.4)', zIndex: 49 },
        panel: { position: 'fixed', top: 16, right: 16, bottom: 16, width: 400, maxWidth: 'calc(100vw - 32px)', display: 'flex', flexDirection: 'column', color: INK, background: PAPER, border: `1px solid ${LINE_STRONG}`, borderRadius: 8, boxShadow: '0 24px 64px rgba(10,10,10,0.35)', zIndex: 85, overflow: 'hidden' },
        panelHeader: { display: 'flex', alignItems: 'center', gap: 8, padding: '14px 18px', borderBottom: `1px solid ${LINE}` },
        panelTitle: { fontSize: 15, fontWeight: 600 },
        panelNo: { fontFamily: MONO, fontSize: 10, letterSpacing: '0.18em', color: IKB, textTransform: 'uppercase' },
        panelClose: { marginLeft: 'auto', background: 'none', border: `1px solid ${LINE}`, color: BODY, fontFamily: MONO, fontSize: 12, width: 24, height: 24, cursor: 'pointer', borderRadius: 3 },
        panelBody: { flex: 1, overflow: 'auto', padding: '12px 18px', display: 'flex', flexDirection: 'column', gap: 10 },
        heroTitle: { fontSize: 24, fontWeight: 200, lineHeight: 1.4, marginTop: 32 },
        heroSub: { fontSize: 13, color: MUTED, marginTop: 8, lineHeight: 1.8 },
        bubble: (role) => ({ maxWidth: '90%', padding: '10px 14px', fontSize: 13, whiteSpace: 'pre-wrap', lineHeight: 1.7, alignSelf: role === 'user' ? 'flex-end' : 'flex-start', borderRadius: role === 'user' ? '10px 10px 2px 10px' : '2px 10px 10px 10px', background: role === 'user' ? IKB : PAPER2, color: role === 'user' ? WHITE : BODY }),
        chips: { padding: '6px 16px', display: 'flex', flexDirection: 'column', gap: 6 },
        chip: { textAlign: 'left', font: `13px ${SANS}`, padding: '8px 13px', border: `1px solid ${LINE}`, borderRadius: 4, background: 'transparent', color: BODY, cursor: 'pointer' },
        panelInputRow: { display: 'flex', gap: 8, padding: '12px 14px 16px' },
        panelInput: { flex: 1, minWidth: 0, font: `13px ${SANS}`, padding: '10px 14px', borderRadius: 4, border: `1px solid ${LINE_STRONG}`, background: WHITE, color: INK, outline: 'none' },
        // Not flush with the viewport top: the app's native menu strip overlays the first pixels and
        // would eat clicks on the workspace header buttons.
        ws: { position: 'fixed', left: 0, right: 0, top: 42, bottom: 0, zIndex: 70, background: PAPER, display: 'flex', flexDirection: 'column', color: INK, fontFamily: SANS },
        wsHead: { display: 'flex', alignItems: 'center', gap: 14, padding: '14px 28px', borderBottom: `1px solid ${LINE_STRONG}`, background: WHITE, flexWrap: 'wrap' },
        wsName: { fontSize: 20, fontWeight: 500, letterSpacing: '-0.01em' },
        wsBody: { flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 0 },
        wsDocs: { display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, borderRight: `1px solid ${LINE}` },
        wsTabs: { display: 'flex', gap: 6, flexWrap: 'wrap', padding: '12px 22px', borderBottom: `1px solid ${LINE}` },
        wsTab: (active) => ({ font: `12px ${SANS}`, fontWeight: active ? 600 : 400, padding: '5px 11px', borderRadius: 3, border: `1px solid ${active ? IKB : LINE}`, background: active ? IKB_SOFT : 'transparent', color: INK, cursor: 'pointer' }),
        wsDocBody: { flex: 1, overflow: 'auto', padding: '20px 28px 48px', fontSize: 14, lineHeight: 1.85, color: BODY, minWidth: 0 },
        wsEditor: { flex: 1, margin: '16px 22px 24px', padding: 14, font: `12.5px ${MONO}`, lineHeight: 1.7, border: `1px solid ${LINE_STRONG}`, borderRadius: 4, background: WHITE, color: INK, outline: 'none', resize: 'none' },
        wsFacts: { padding: '18px 22px 40px', overflow: 'auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 },
        factTitle: { fontFamily: MONO, fontSize: 10.5, letterSpacing: '0.16em', color: MUTED, marginBottom: 6 },
        factValue: { fontSize: 14, color: INK, lineHeight: 1.6 },
        factList: { margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.7, color: BODY },
        blocked: { border: `1px solid ${ORANGE}`, background: ORANGE_SOFT, borderRadius: 4, padding: '12px 14px', fontSize: 13, lineHeight: 1.7, color: BODY },
        factsCard: { border: `1px solid ${LINE}`, borderRadius: 4, background: WHITE, padding: 14 },
      };

      /* ---- top bar + stats + quick note (rendered once) ---- */
      const activeStages = STAGES.filter((key) => (data?.stats?.[key] ?? 0) > 0);
      const frame = h('div', null,
        h('div', { style: s.kicker }, t('kicker')),
        h('div', { style: s.topbar },
          h('h1', { style: s.title }, t('titleLead'), h('span', { style: s.titleAccent }, t('titleRest'))),
          h('div', { style: s.flow },
            h('span', { style: { color: MUTED, marginRight: 6 } }, t('flowLabel')),
            FLOW.map(([key, stage], index) => h(React.Fragment, { key: stage },
              index > 0 ? h('span', { style: s.flowArrow }, '→') : null,
              h('button', { style: s.flowBtn(stageFilter === stage, stageMark(stage).ink), onClick: () => { setStageFilter(stageFilter === stage ? null : stage); setTab('projects'); } }, t(key)))),
            stageFilter !== null ? h('button', { style: { ...s.flowBtn(false, MUTED), border: 'none', textDecoration: 'underline' }, onClick: () => setStageFilter(null) }, t('clearFilter')) : null),
          h('div', { style: s.toolbar },
            h('button', {
              style: s.toolBtn,
              title: refreshedAt === null ? t('refresh') : `${t('refreshedAt')} ${refreshedAt.toLocaleTimeString('zh-CN', { hour12: false })}`,
              onClick: () => {
                if (spinning) return;
                setSpinning(true);
                setTimeout(() => setSpinning(false), 600);
                Promise.resolve(load()).then(() => showToast(`${t('refreshDone')} ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`));
              },
            }, h('span', { style: { display: 'inline-block', transform: spinning ? 'rotate(360deg)' : 'none', transition: spinning ? 'transform 0.6s linear' : 'none' } }, '↻'), ` ${t('refresh')}`, refreshedAt === null ? '' : ` · ${refreshedAt.toLocaleTimeString('zh-CN', { hour12: false })}`),
            h('button', { style: s.toolBtnBlue, onClick: () => setAssistantOpen(true) }, `＋ ${t('assistant')}`))),
        h('div', { style: s.hero },
          h('input', { style: s.heroInput, placeholder: t('notePlaceholder'), value: draft, onChange: (event) => setDraft(event.target.value), onKeyDown: (event) => { if (event.key === 'Enter') recordIdea(draft); } }),
          h('button', { style: s.heroBtnBlue, onClick: carryToAssistant }, t('propose')),
          h('button', { style: s.heroBtn, onClick: () => recordIdea(draft) }, t('noteSave'))),
        h('div', { style: s.stats },
          h('div', { style: s.stat }, h('span', { style: s.statLabel }, t('total')), h('div', { style: s.statValue }, data !== null ? String(data.total ?? projects.length) : '—')),
          h('div', { style: s.stat }, h('span', { style: s.statLabel }, t('pendingTotal')), h('div', { style: { ...s.statValue, color: inbox.length > 0 ? ORANGE : INK } }, data !== null ? String(inbox.length) : '—')),
          activeStages.map((key) => h('div', { style: s.stat, key },
            h('span', { style: { ...s.statLabel, color: stageMark(key).ink } }, `${stageMark(key).label} · ${key}`),
            h('div', { style: { ...s.statValue, color: stageMark(key).ink } }, String(data.stats[key])))),
          data !== null ? h('div', { style: s.stat, key: 'root' },
            h('span', { style: s.statLabel }, t('rootLabel')),
            h('div', { style: { fontFamily: MONO, fontSize: 12, color: BODY, lineHeight: 1.6, overflowWrap: 'anywhere' } }, data.root)) : null),
        h('div', { style: s.tabs },
          [['inbox', 'tabInbox', inbox.length], ['projects', 'tabProjects', projects.length], ['archive', 'tabArchive', archived.length]]
            .map(([key, label, count]) => h('button', { key, style: s.tab(tab === key), onClick: () => setTab(key) },
              t(label), h('span', { style: s.badge(tab === key ? IKB : MUTED) }, String(count))))));

      /* ---- tab bodies ---- */
      let body;
      if (error !== null && data === null) {
        body = h('div', { style: s.error }, fill(t('loadError'), { message: error }));
      } else if (data === null) {
        body = h('div', { style: s.empty }, '…');
      } else if (error !== null) {
        body = h('div', { style: s.error }, fill(t('loadFailed'), { message: error }));
      } else if (tab === 'inbox') {
        body = inbox.length === 0
          ? h('div', { style: s.empty }, t('inboxEmpty'))
          : INBOX_GROUPS.map((group) => {
            const rows = inbox.filter((item) => item.kind === group.kind);
            if (rows.length === 0) return null;
            return h('div', { key: group.kind },
              h('div', { style: s.groupHead }, `${t(group.label)} · ${rows.length}`),
              rows.map((item, index) => {
                const stage = item.project ? (projects.find((row) => row.name === item.project)?.stage ?? '') : '';
                return h('div', { key: `${index}-${item.id ?? ''}`, style: { ...s.inboxRow, borderLeftColor: group.kind === 'decision' ? IKB : group.kind === 'cr' ? ORANGE : LEMON_INK } },
                h('span', { style: s.inboxKind }, t(group.kind === 'decision' ? 'inboxDecisions' : group.kind === 'cr' ? 'inboxCr' : 'inboxIdea')),
                item.project
                  ? h('button', { style: s.inboxProject, onClick: () => openWorkspace(item.project) }, item.project)
                  : h('span', { style: { font: `13px ${SANS}`, color: MUTED } }, t('noProject')),
                stage !== '' ? h('span', { style: s.stageTag(stage) }, stage) : null,
                h('span', { style: s.inboxText }, item.id && !/^idea-\d+$/.test(item.id) ? `${item.id} ` : '', item.text),
                group.kind === 'idea'
                  ? h('button', { style: { ...s.btn, ...s.btnBlue }, disabled: busy, onClick: () => send(item.text, { open: true }) }, t('promote'))
                  : h('button', { style: { ...s.btn, ...s.btnBlue }, disabled: busyRun, onClick: () => run(item.project, item.task) }, t('handle')),
                group.kind === 'idea' ? h('button', { style: { ...s.btn, ...s.btnInk }, onClick: () => removeIdea(item.text) }, t('drop')) : null);
              }));
            });
      } else if (tab === 'projects') {
        body = projects.length === 0
          ? h('div', { style: s.empty }, t('empty'))
          : h('div', { style: s.cols }, COLUMNS.map((column) => {
            const rows = projects
              .map((row, index) => ({ row, index }))
              .filter(({ row }) => column.stages.includes(row.stage) && (stageFilter === null || row.stage === stageFilter));
            if (stageFilter !== null && rows.length === 0) return null;
            const dim = stageFilter !== null && !column.stages.includes(stageFilter);
            return h('div', { key: column.key, style: s.col(dim) },
              h('div', { style: { ...s.colHead, borderBottomColor: stageMark(column.stages[0]).ink } }, h('span', null, t(column.label)), h('span', null, String(rows.length))),
              rows.length === 0 ? h('div', { style: { color: MUTED, fontSize: 12.5 } }, t('emptyColumn')) : rows.map(({ row, index }, position) => {
                const mark = stageMark(row.stage);
                const openCount = (row.pending ?? []).length + pendingCrCount(row);
                const primary = mark.task !== null;
                return h('div', { key: `${index}-${row.name}`, style: s.card(mark.ink) },
                  h('div', { style: s.cardTop },
                    h('span', { style: s.cardIndex }, `${mark.label}${String(position + 1).padStart(2, '0')}`),
                    h('button', { style: s.nameBtn, onClick: () => openWorkspace(row.name) }, row.name)),
                  h('div', { style: s.cardTop },
                    h('span', { style: s.stageTag(row.stage) }, `${mark.label} · ${row.stage}`),
                    openCount > 0 ? h('span', { style: s.tagBlue }, fill(t('pendingBadge'), { n: openCount })) : null,
                    row.running ? h('span', { style: { fontFamily: MONO, fontSize: 10.5, color: GREEN_INK } }, t('running')) : null),
                  row.stageMismatch ? h('span', { style: s.tagWarn, title: `${t('factsLedgerStage')}: ${row.ledgerStage ?? ''}` }, fill(t('mismatch'), { stage: row.stage })) : null,
                  (row.tags ?? []).length > 0 ? h('div', { style: s.cardTags }, row.tags.map((tag, i) => h('span', { key: `${i}-${tag}`, style: s.cardTag }, tag))) : null,
                  row.note ? h('div', { style: s.cardNote }, row.note) : null,
                  h('div', { style: s.statusLine }, `${row.updated ?? ''} · ${row.status ?? ''}`),
                  h('div', { style: s.cardActions },
                    primary
                      ? h('button', { style: { ...s.btn, ...s.btnBlue }, disabled: busyRun, onClick: () => run(row.name, mark.task) }, t(TASK_LABEL[mark.task]))
                      : h('button', { style: { ...s.btn, ...s.btnInk }, onClick: () => openWorkspace(row.name) }, t('view')),
                    primary ? h('button', { style: { ...s.btn, ...s.btnInk }, onClick: () => openWorkspace(row.name) }, t('view')) : null,
                    h('button', { style: { ...s.btn, ...s.btnInk }, onClick: () => archiveProject(row.name) }, t('archive'))));
              }));
          }));
      } else {
        body = h('div', null,
          h('div', { style: { ...s.groupHead, marginTop: 8, textTransform: 'none', letterSpacing: 0, fontFamily: SANS, fontSize: 13, color: BODY } }, t('archiveNote')),
          archived.length === 0
            ? h('div', { style: s.empty }, t('emptyColumn'))
            : archived.map((name, index) => h('div', { key: `${index}-${name}`, style: s.archiveRow },
              h('span', { style: { fontSize: 14, color: BODY, flex: 1 } }, name),
              h('button', { style: { ...s.btn, ...s.btnInk }, onClick: () => restoreProject(name) }, `↩ ${t('restore')}`))));
      }

      /* ---- assistant panel ---- */
      const chatRows = chat.map((row, index) => h('div', { key: index, style: { display: 'flex', flexDirection: 'column', alignItems: row.role === 'user' ? 'flex-end' : 'flex-start', width: '100%' } },
        h('div', { style: s.bubble(row.role) }, row.text)));
      const assistant = assistantOpen ? h('div', null,
        h('div', { style: s.overlay, onClick: () => setAssistantOpen(false) }),
        h('div', { style: s.panel },
          h('div', { style: s.panelHeader },
            h('span', { style: s.panelTitle }, t('assistant')),
            h('span', { style: s.panelNo }, 'REQ-WB-01'),
            h('button', { style: s.panelClose, onClick: () => setAssistantOpen(false) }, '✕')),
          h('div', { style: s.panelBody, ref: scrollRef },
            chat.length === 0 && !busy ? h('div', { key: 'hero', style: { display: 'flex', flexDirection: 'column' } },
              h('div', { style: s.heroTitle }, t('heroTitle')),
              h('div', { style: s.heroSub }, t('heroSub'))) : null,
            chatRows,
            busy ? h('div', { key: 'thinking', style: { ...s.bubble('assistant'), opacity: 0.6 } }, t('thinking')) : null),
          h('div', { style: s.chips },
            h('button', { style: s.chip, onClick: () => setPanelDraft(t('chipNew')) }, t('chipNew')),
            h('button', { style: s.chip, disabled: busy, onClick: () => send(t('chipList'), { open: true }) }, t('chipList')),
            h('button', { style: s.chip, disabled: busy, onClick: () => send(t('chipAsk'), { open: true }) }, t('chipAsk'))),
          h('div', { style: s.panelInputRow },
            h('input', { style: s.panelInput, placeholder: t('panelInput'), value: panelDraft, onChange: (event) => setPanelDraft(event.target.value), onKeyDown: (event) => { if (event.key === 'Enter') send(panelDraft, { open: true }); } }),
            h('button', { style: { ...s.btn, ...s.btnBlue }, disabled: busy, onClick: () => send(panelDraft, { open: true }) }, busy ? '…' : t('send'))))) : null;

      /* ---- project workspace (full page overlay) ---- */
      let ws = null;
      if (workspace !== null) {
        const effMark = stageMark(project?.stage ?? '');
        const crWaiting = (project?.crs ?? []).filter((cr) => /待/.test(cr.status ?? '')).length;
        ws = h('div', { style: s.ws },
          h('div', { style: s.wsHead },
            h('span', { style: s.panelNo }, t('workspaceKicker')),
            h('span', { style: s.wsName }, workspace.name),
            project !== null ? h('span', { style: s.stageTag(project.stage) }, `${effMark.label} · ${project.stage}`) : null,
            workspace.file !== null ? h('span', { style: { display: 'flex', gap: 6 } },
              workspace.editing
                ? [h('button', { key: 'save', style: { ...s.btn, ...s.btnBlue }, onClick: saveDoc }, t('save')),
                  h('button', { key: 'cancel', style: { ...s.btn, ...s.btnInk }, onClick: () => patchWorkspace(workspace.name, wsSeq.current, { editing: false }) }, t('cancel'))]
                : h('button', { key: 'edit', style: { ...s.btn, ...s.btnInk }, onClick: () => patchWorkspace(workspace.name, wsSeq.current, { editing: true, draft: workspace.content ?? '' }) }, t('edit'))) : null,
            h('button', { key: 'close', style: { ...s.btn, ...s.btnInk }, onClick: closeWorkspace }, t('closeWorkspace'))),
          h('div', { style: s.wsBody },
            h('div', { style: s.wsDocs },
              h('div', { style: s.wsTabs },
                workspace.docs === null ? h('span', { style: { fontFamily: MONO, fontSize: 12, color: MUTED } }, '…') : null,
                workspace.docs !== null && workspace.docs.length === 0 ? h('span', { style: { fontFamily: MONO, fontSize: 12, color: MUTED } }, t('docsEmpty')) : null,
                (workspace.docs ?? []).map((file, index) => h('button', { key: `${index}-${file}`, style: s.wsTab(workspace.file === file), onClick: () => loadDoc(workspace.name, file, wsSeq.current) }, file))),
              workspace.editing
                ? h('textarea', { style: s.wsEditor, value: workspace.draft, onChange: (event) => patchWorkspace(workspace.name, wsSeq.current, { draft: event.target.value }) })
                : h('div', { style: s.wsDocBody }, workspace.file === null ? null : h(Markdown, { text: workspace.content ?? '' }))),
            h('div', { style: s.wsFacts },
              workspace.blocked !== null ? h('div', { style: s.blocked },
                h('strong', null, t('blockedTitle')),
                h('div', null, String(workspace.blocked)),
                workspace.missing.length > 0 ? h('ul', { style: s.factList }, workspace.missing.map((item, index) => h('li', { key: index }, `${t('blockedMissing')}${item}`))) : null) : null,
              project === null ? h('div', { style: { color: MUTED, fontSize: 13 } }, t('empty')) : h('div', { style: s.factsCard },
                h('div', { style: s.factTitle }, t('factsStage')),
                h('div', { style: s.factValue }, h('span', { style: s.stageTag(project.stage) }, `${effMark.label} · ${project.stage}`),
                  project.stageMismatch ? h('span', { style: { ...s.tagWarn, marginLeft: 8 } }, `${t('factsLedgerStage')}: ${project.ledgerStage ?? ''}`) : null),
                h('div', { style: { ...s.factTitle, marginTop: 12 } }, t('factsScore')),
                h('div', { style: s.factValue },
                  project.score === null || project.score === undefined ? t('scoreNone') : fill(t('scoreValue'), { score: project.score }),
                  project.score !== null && project.score !== undefined ? h('span', { style: { ...s.tagWarn, marginLeft: 8, color: project.scoreConfirmed ? GREEN_INK : ORANGE, borderColor: project.scoreConfirmed ? GREEN_INK : ORANGE } }, t(project.scoreConfirmed ? 'scoreConfirmed' : 'scoreUnconfirmed')) : null),
                h('div', { style: { ...s.factTitle, marginTop: 12 } }, t('factsPending')),
                (project.pending ?? []).length === 0 ? h('div', { style: { color: MUTED, fontSize: 13 } }, t('noPending'))
                  : h('ul', { style: s.factList }, project.pending.map((item, index) => h('li', { key: index }, item.id ? `${item.id} ` : '', item.text))),
                h('div', { style: { ...s.factTitle, marginTop: 12 } }, t('factsCrs')),
                (project.crs ?? []).length === 0 ? h('div', { style: { color: MUTED, fontSize: 13 } }, t('noCrs'))
                  : h('ul', { style: s.factList }, project.crs.map((cr, index) => h('li', { key: index, style: /待/.test(cr.status ?? '') ? { color: ORANGE, fontWeight: 600 } : null }, `${cr.id} ${cr.title} — ${cr.status ?? ''}`))),
                h('div', { style: { ...s.factTitle, marginTop: 12 } }, t('factsSession')),
                h('div', { style: s.factValue }, project.sessionId ? (project.running ? t('running') : project.sessionId) : t('sessionNone'))),
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
                effMark.task !== null ? h('button', { style: { ...s.btn, ...s.btnBlue }, disabled: busyRun, onClick: () => runInWorkspace(project, effMark.task) }, `▸ ${t('advance')} · ${t(TASK_LABEL[effMark.task])}`) : null,
                h('button', { key: 'cr', style: { ...s.btn, ...(workspace.crFocus ? s.btnOrange : s.btnInk) }, disabled: busyRun || project === null, onClick: () => { patchWorkspace(workspace.name, wsSeq.current, { crFocus: false }); if (project !== null) runInWorkspace(project, 'cr'); } }, `＋ ${t('registerCr')}`),
                h('button', { style: { ...s.btn, ...s.btnInk }, disabled: busyRun || project === null, onClick: () => { if (project !== null) runInWorkspace(project, 'continue'); } }, t('continueBreak')),
                crWaiting > 0 ? h('div', { style: { fontFamily: MONO, fontSize: 11, color: ORANGE } }, fill(t('pendingBadge'), { n: crWaiting })) : null))));
      }
      return h('div', { style: s.sheet },
        toast !== null ? h('div', { style: s.toast }, toast) : null,
        frame,
        body,
        error !== null && data !== null ? h('div', { style: { ...s.error, position: 'fixed', bottom: 16, left: 16, zIndex: 60, maxWidth: 480 } }, fill(t('loadFailed'), { message: error })) : null,
        !assistantOpen && workspace === null ? h('button', { style: s.fab, onClick: () => setAssistantOpen(true) }, `＋ ${t('assistant')}`) : null,
        assistant,
        ws);
    }

    return {
      inject: ['slots', 'locale', 'layout', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'req-workbench: dictionaries');
        const t = ctx.locale.bind(NS);
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ t, layout: ctx.layout, uiWorkspace: ctx.uiWorkspace }),
        }, Page));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 90,
          label: () => t('panel'),
          locale: NS,
        }, PanelIcon));
      },
    };
  },
});
