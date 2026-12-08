# dsh-yuanmu-req-workbench

DeepSeek Harness（DSH）需求工作台插件：把「访谈 → 分析 → PRD → 评审 → 定稿交接」五阶段需求流程装进 DSH 侧栏，档案即真相（`projects/` 目录 + `INDEX.md` 台账是唯一事实源），AI 会话只按档案推进需求，不写代码。

## 功能

- **侧栏面板**（需求工作台）：
  - 收件箱：待拍板决策、待登记变更（CR）、灵感池，一键「处理 →」创建 `需求·<项目名>` 会话并自动带入项目状态；
  - 项目看板：五阶段泳道卡片，阶段标签 / 评分 / 待办数 / 会话进行中指示，一键推进（访谈 / 分析 / 写 PRD / 评审 / 交接）；
  - 项目工作区：在线查看编辑需求文档（Markdown 渲染）、事实卡（访谈评分 / 评审得分 / CR 台账）、登记变更；
  - 需求助手：对话式入口，自动识别「新需求 / 继续 XX / 记灵感 / 提变更」；
  - 归档 / 恢复（`_归档/` 目录，带台账行备份）。
- **硬性闸门**（插件侧强制，会话侧复述）：
  - 访谈完整性评分 ≥ 7/10 才允许进入分析；
  - 分析待确认事项未拍板，不允许写 PRD；
  - PRD 评审 ≥ 8/10 才允许定稿交接；
  - 用户原话永远原样保留（卡片「原话」段 + 提示词携带）。
- **技能挂载**：通过 `dsh-skill-filesystem` 把 `req-workbench` 技能暴露给所有会话；每次「处理 / 推进」生成的提示词以【需求工作台】开头，内嵌项目当前状态 + 工作台纪律，会话按 SKILL.md 接收任务。
- **防误改**：所有档案写入走队列与 `.ledger-row.md` 备份；路径校验拒绝 `..`、表格破坏字符与保留名。

## 安装

需要 DSH ≥ 0.3（路由 `auth: 'required'`、`sessionController.prompt/list` 需 AbortSignal 的版本）。

```bash
# 在 DSH 插件目录（profile 的 plugins 目录）里
git clone https://github.com/yuanmu8/dsh-yuanmu-req-workbench.git
```

然后在插件的加载方式中登记该 bundle（或在 `dsh web` 中通过插件管理安装本地目录 `req-workbench/`）。

### 配置

`cordis.patch.yml` 中：

```yaml
- insert:
    - id: req-workbench-skills
      name: '@deepseek-ai/dsh-skill-filesystem'
      config:
        providerName: req-workbench
        includeDefaultRoots: false
        watch: true
        customSkillDirs:
          - '<你的工作台根目录>/.zcode/skills'
          - '<本插件目录>/skills'
    - id: req-workbench-ui
      name: '@local/req-workbench'
      config:
        workbenchRoot: '<你的工作台根目录>'   # 默认示例：F:/python/需求
```

工作台根目录结构（插件按此读写，首次使用让 AI 会话按 `req-workbench` 技能初始化即可）：

```
<workbenchRoot>/
  projects/INDEX.md      # 需求台账（一行一项目）
  projects/<项目名>/      # 00-需求卡片 01-访谈记录 02-需求分析 03-PRD 04-评审 …
  ideas.md               # 灵感池
  _归档/                 # 归档项目（含台账行备份 .ledger-row.md）
```

## 已知限制

- `workbenchRoot` 需在配置中显式指定（无设置界面）；
- 状态看板 iframe 走 CSP `sandbox allow-scripts`，依赖宿主 WebServer 的 CSP 头；
- 会话评分识别是启发式（读评审文档「总分」行），异常档案以文档为准。

## License

MIT
