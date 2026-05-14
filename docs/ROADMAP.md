# Roadmap

## v0.3.9-r3（当前）：人工验收修复 — 已完成

- Reader：Term Tools 基于选区 `getClientRects()` 行盒检测，候选位（首行上 / 末行下 / 左右 / 句下）依次尝试，**不与任一行选区 rect 相交**、不与句子条带重叠；宿主 `pointer-events-none`、条内 `pointer-events-auto`
- Close Reading：`DeepReadAnalysisCard` 小节 `section-card` 层级；摘要卡 / 雅思分块 / 写作示范分卡 / 仿写占位区；结构卡支持「解释」行；`MarkdownContent` 强化 `strong` / `h3`–`h4` / 列表与引用层级
- Vocabulary：折叠 / 展开显示音标（词条字段 → 本地词典）；可选 `ipa`、`audioUrl` 字段预留
- Dashboard：`dashboard-home` 统一节奏与网格；`PageHeader` 可选操作区垂直居中；Featured / Recent 与 Stats 同 gutter

## v0.3.9-r2：人工验收修复 — 已完成

- Reader：划词条与选区间距、首行/末行锚点、与句子条防叠、`pointer-events` 优化；工具条视觉减轻阴影
- Formatter 展示：`analysisHierarchy` 讲义式一级模块（核心理解 / 细节拆解 / 雅思阅读 / 写作迁移 / 轮到你仿写）；标题同义词含容易误读、题型风险
- Vocabulary：展开态本地字段 Markdown
- Review：答案区 Markdown + 显示后滚动；本轮复盘（state only，刷新清空）

## v0.3.9：Reader 信息层级 + 工具条锚定 + Vocabulary / Review 视觉 — 已完成

- Close Reading：`analysisHierarchy` 语义分组 + `DeepReadAnalysisCard` 一级模块 / 二级小节结构；保序与 formatter 行为不变
- Reader：句子 / 划词双浮动工具条锚定与视口夹紧；划词 range 逻辑不变
- Vocabulary：折叠态纯文本摘要；学习卡布局
- Review：压缩统计条、轻筛选条、答题区与复习卡质感
- 少量全局视觉 token（`index.css` 工具类）

**已知限制**

- 超长讲义仍建议在编辑模式下用「一键排版」；展示层只做语义分组，不替代用户 Markdown 结构决策

**下一步（建议）**

- 在 Sentence Bank / Review 列表中展示 Purpose / Depth 徽章（可选）
- 继续观察长列表与超大笔记下的性能

## v0.3.8：Formatter 稳定性 + 模式维度拆分 — 已完成

- 一键排版保序 pipeline（`analysisFormatter.ts`）
- Analysis Purpose + Output Depth（Reader / Settings / AI prompt / metadata）
- 可选「按当前模式整理顺序」；默认展示不重排
- 版本单文件 `src/lib/version.ts`；Settings / Backup metadata
- 编辑区清空与「清空当前精读」

## v0.1 Alpha: Completed

- Local-first article library
- Paste-based article import
- Reader with selected-text toolbar
- Mock translation
- Multi-provider BYOK AI close reading
- Vocabulary
- Sentence Bank
- Review Center
- Backup & Export
- Basic stability pass for empty states, confirmations, and localStorage resilience

## v0.2: Choose One Focus

Pick one of the following as the next main milestone:

- TTS 听读: add text-to-speech playback for articles and selected sentences
- 词典优化: improve vocabulary definitions, examples, and lookup workflow
- PDF 导入: support importing PDF text into the local article library

## v0.3: 雅思专项

- IELTS reading practice mode
- Question types and answer review
- IELTS vocabulary and sentence patterns
- Practice history and lightweight stats

## v0.4: 桌面端封装

- Package the app for desktop use
- Local data persistence hardening
- Basic app update workflow
- Export/import polish for desktop users
