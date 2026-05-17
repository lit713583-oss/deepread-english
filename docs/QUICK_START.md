# 🎨 高质感精读界面 - 快速使用指南

> **数据隔离提示**：本项目使用 `localStorage` 和 `IndexedDB` 存储本地数据。数据按浏览器 origin 隔离 —— `http://localhost:5173` 和 `http://127.0.0.1:5173` 是不同的 origin，数据不共享。测试时必须固定使用 `http://localhost:5173`，避免文章、词典、AI 设置和测试结果不一致。

## v0.4.2-r30 Stepwise Ultra-Deep Close Reading（超深度分步精读）

- **版本**：`APP_VERSION` = `0.4.2-r30-stepwise`；`package.json` = `0.4.2-alpha.13`；`APP_LAST_UPDATED` = `2026-05-17`。
- **Stepwise depth 新增**：Settings → Output Depth 选择"超深度分步精读（token 最高）"后，Close Reading 分 4 步独立生成。
- **意群拆分**：每句按自然意群切开，卡片展示英文片段 / 中文意思 / 功能 / 阅读提示 / 逻辑关系。
- **模块容错**：任一模块失败不影响其他模块，进度条显示各模块状态（绿/黄/红），支持单独重试。
- **其他 depth**（quick/standard/deep/full）行为不变。

## v0.4.2-r11 Reader Overlay Hard Non-overlap, Dictionary Popover Readability, Vocabulary Detail Subheader and Grid Layout

- **版本**：`APP_VERSION` = `0.4.2-r11`；`package.json` = `0.4.2-alpha.10`；`APP_LAST_UPDATED` = `2026-05-16`。
- **Reader overlay 硬避让**：sentence dock 和 term popover 使用 6px 硬 padding + `intersectsAny` 严格碰撞检测，禁止与 active sentence / selected term 任一行 rect 相交。dock 和 popover 互相避免，宁可不贴脸也不遮挡正文。打开 term popover 不会触发 dock 跳到句子上。
- **本地词典 popover 可读性**：新增 `stripLiteralSlashN`、`splitDictionaryLines`、`normalizeDefinitionLines`、`getPrimaryMeaningCn` 等清洗函数。主释义卡只显示 1-2 行核心释义（非大段粗体）。中文释义、英文释义、英文定义分区显示。英文定义默认 3 条，可展开更多。source URL 只在来源区。
- **Vocabulary Detail compact sticky subheader**：去掉大白色长方形卡片。改为 `.vocab-detail-subheader`：无大圆角、无大阴影、背景 frosted、只保留底部 hairline、高度克制 (min-height 56px)。返回按钮 ghost pill、word 24-28px、音标/badges 紧凑排列、actions 小尺寸 pill button。滚动时 sticky。
- **Vocabulary Detail 左右分栏**：桌面端 `hasLocal && hasAi` 时使用 `vocab-detail-grid`（grid-template-columns: 1fr 1fr）。左栏只放本地词典，右栏只放 AI 语境。纯本地全宽无 AI 区，纯 AI 全宽无本地区。

## v0.4.2-r7 Dictionary UX Stabilization

- **版本**：`APP_VERSION` = `0.4.2-r7`；`package.json` = `0.4.2-alpha.6`；`APP_LAST_UPDATED` = `2026-05-14`。
- **Reader 查词 Popover Local / AI tabs**：popover 内做 tab 切换（本地词典 / AI 语境），不再覆盖/替代本地查词卡。默认自动查词打开 Local tab，不自动调用 AI。AI tab 有缓存直接显示，无缓存显示生成按钮。生成后同一 popover 内可自由切换。
- **Vocabulary Detail sticky header**：word / phonetic / badges / actions 横向排列，悬浮在页面顶部，滚动时一直可见。去掉右侧 Metadata / Actions 大卡片。
- **Vocabulary Detail 本地词典 + AI 语境左右两栏**：同时有本地词典和 AI 语境时左右两栏显示；只有本地时全宽只显示本地；只有 AI 时全宽只显示 AI（含原文句子）；没有 AI 不显示空 AI 区域。
- **Source badge 统一**：ECDICT / Built-in / Imported / AI 语境 / Manual。同时有本地词典和 AI 语境的词条显示两个 badge。旧数据无 sourceType 不崩溃。

## v0.4.2-r6 Dictionary Lookup Reliability + One-Step Term Lookup + Vocabulary Source Split

- **版本**：`APP_VERSION` = `0.4.2-r6`；`package.json` = `0.4.2-alpha.5`；`APP_LAST_UPDATED` = `2026-05-14`。
- **ECDICT 查词覆盖率修复**：本地查词改用 async `lookupDictionary`（含 IndexedDB ECDICT），之前 sync 路径只查 built-in + imported，导致 ECDICT 已导入但查不出。
- **选词松开自动打开本地查词**：active sentence 内选词/拖词 mouseup 后自动打开 local dictionary popover，无需再点"本地查词"按钮。手动按钮保留。不自动调用 AI。
- **Vocabulary sourceType 区分**：新增 `sourceType`（`local_dictionary` / `ai_context` / `manual` / `imported`）和 `dictionaryProvider` 字段。AI 语境生词保存原文句子 + `aiContextMetadata`。
- **Vocabulary UI source badge**：每个词条卡片显示来源标签（ECDICT / Built-in / Imported / AI 语境 / Manual）。
- **normalizeTerm 增强**：处理 curly quotes（`""` `''`）、smart apostrophe、en/em dash，strip 标点更全面。
- **空状态 debug 信息**：本地查词未命中时显示 query、normalized、tried strategies、provider，方便定位问题。
- **如果选词后没有自动弹窗**：检查是否在 active sentence 内、`autoOpenLocalLookupRef` 是否被其他逻辑清除、termPopover 是否已打开相同词条。

## v0.4.2-r5 ECDICT Import Status Polish

- **版本**：历史 `APP_VERSION` = `0.4.2-r5`；`package.json` = `0.4.2-alpha.4`。
- **成功/警告/错误状态分离**：ECDICT 导入成功使用绿色 `message-success`，corrupted rows 使用琥珀色 `message-warning`，真正错误使用红色 `message-error`。
- **#NAME? 污染行独立警告**：corrupted rows 在成功消息下方单独显示为 amber 警告，不再混入成功文本或显示为红色错误。
- **Skipped 统计包含 corrupted**：UI 展示层 `Skipped = skippedRows + corruptedRows`，`Corrupted` 单独显示。
- **ECDICT 成功导入清空 Custom guard**：`handleImportEcdictCsv` 成功后重置 `customDictionaryMessage`，清除 Custom 区域残留的 "检测到这像是 ECDICT CSV" 提示。
- **ECDICT meta 卡片优化**：更清晰的层级（Header / Stats / Warning），amber 警告代替红色错误，底部说明大型 ECDICT 数据不随普通 Backup 导出。
- **新增 `message-warning` CSS 类**：用于 amber 风格警告消息。

## v0.4.2-r4 ECDICT BOM and IndexedDB KeyPath Fix

- **版本**：`APP_VERSION` = `0.4.2-r4`；`package.json` = `0.4.2-alpha.3`；`APP_LAST_UPDATED` = `2026-05-14`。
- **BOM 处理**：CSV header `﻿word` (UTF-8 BOM) 现在通过 `normalizeCsvHeaderKey` 和 PapaParse `transformHeader` 正确识别。
- **KeyPath 校验**：`upsertDictionaryEntriesBatch` 写入前过滤缺少 `normalizedWord` 的条目；`upsertAliasBatch` 写入前过滤缺少 `normalizedAlias` 或 `normalizedWord` 的别名。无效条目跳过并 `console.error`，不引发崩溃。
- **Alias 键名规范化**：Alias 对象统一使用 `normalizedAlias` / `normalizedWord` 键名，匹配 IndexedDB alias store 的 schema。
- **Exchange 解析**：`parseEcdictExchange` 过滤空字符串、`#NAME?`、null/undefined。
- **原子导入**：每次导入前先 `clearIndexedDictionary()`，仅在全量成功后写入 meta，失败不留下半坏状态。
- **错误提示**：原始 `IDBObjectStore` keyPath 错误被转译为可读中文提示。
- **保留 v0.4.2-r3**：导入入口完全隔离、ECDICT guard 只在 Custom 区域、按钮 wiring 修复、错误分区。

## v0.4.2-r3 Dictionary Import Button Wiring Fix

- **版本**：历史 `APP_VERSION` = `0.4.2-r3`；`package.json` = `0.4.2-alpha.2`。
- **导入入口完全隔离**：ECDICT Local Dictionary Engine 和 Custom Small Dictionary Import 使用完全独立的 file input ref、button handler、import handler、loading state、progress state、error state、success state。
- **ECDICT guard 显示修复**："检测到这像是 ECDICT CSV" 提示只出现在 Custom Small Dictionary Import 区域，ECDICT 区域永远不会显示此提示。
- **按钮 wiring 修复**：Custom 导入按钮 `type="button"`，点击触发 `customDictionaryFileInputRef.current?.click()`，隐藏 input 存在且 onChange 调用 `handleImportCustomDictionary`。
- **ECDICT 字段验证**：ECDICT 导入时先验证 CSV header 是否包含 word / translation / definition，不匹配时显示 "这不像原始 ECDICT CSV" 错误。
- **文件输入重置**：每次导入后 `event.currentTarget.value = ''` 确保同一文件可重复选择。
- **错误分区**：ECDICT 错误只显示在 ECDICT card，Custom 错误只显示在 Custom card，互不污染。
- **如果点击按钮无反应**：检查 file input ref 是否绑定、handler 是否挂载到 onChange。

## v0.4.2 ECDICT Indexed Dictionary Engine

- **版本**：历史 `APP_VERSION` = `0.4.2-r2`；`package.json` = `0.4.2-alpha.1`。
- **IndexedDB 词典引擎**：新增 `src/lib/dictionary/indexedDbDictionary.ts`，基于 IndexedDB 存储大型词典数据，不阻塞主线程，支持分批导入。
- **ECDICT CSV 导入**：Settings → **ECDICT Local Dictionary Engine** 可导入 ECDICT CSV（77 万+ 词条），显示导入进度、元信息（来源、许可证、词条数、别名数、corrupted rows、导入日期）。
- **查词优先级**：Reader 本地查词顺序为 imported dictionary → ECDICT IndexedDB → built-in dictionary；不调用 AI。
- **Vocabulary / Review 复用**：加入生词本时自动写入 ECDICT 字段（音标、释义、例句、标签等）；Vocabulary 列表与详情页、Review 答案区优先展示这些字段。
- **备份策略**：普通备份不导出 ECDICT entries，只导出 meta 信息；用户可重新导入 CSV。
- **许可证说明**：ECDICT 为 MIT License，来源 https://github.com/skywind3000/ECDICT；请保留原始 LICENSE 与 attribution。

## v0.4.1-r8-fix Dictionary Popover Manual Position Lock

- **版本**：`APP_VERSION` = `0.4.1-r8-fix`；`package.json` = `0.4.1-alpha.8`；`APP_LAST_UPDATED` = `2026-05-15`。
- **Resize stability**：本地查词 popover resize 放大后，滚动正文不再跳到页面中心。无论是否手动拖拽，滚动时只执行 safe-area clamp，不再重新计算位置。
- **Force recalc**：增加 `forceRecalc` 参数，仅在点击“重置位置”按钮时才允许重新锚定到选词。
- **保留 r8/r7/r6**：文章切换守卫、导入入口、contentHash 去重、safe area、resize 记忆、lemma lookup、Dictionary Provider Layer 均保留。

## v0.4.1-r6 Floating Layer Safe Positioning + Article Identity by ID

- **版本**：`APP_VERSION` = `0.4.1-r6`；`package.json` = `0.4.1-alpha.5`；`APP_LAST_UPDATED` = `2026-05-15`。
- **Safe positioning**：统一使用 `src/lib/floatingPosition.ts` 进行定位。句子 dock 和本地查词 popover 均使用 `position: fixed`，并通过 `getSafeArea` 避开顶栏、文章标题 heading 和 Reader Tools header。滚动时不再跳到页面顶部或遮挡标题。
- **Article identity**：彻底修复同标题文章被识别为同一篇的问题。所有逻辑（切换、进度、删除、URL）现在严格基于 `article.id`。导入同标题文章会生成不同 ID 并作为独立文档处理。
- **保留 r5/r4/r3/r2**：本地查词 popover resize 尺寸记忆、Reader 三栏 chrome 去卡片化、文章切换稳定性、lemma lookup、Dictionary Provider Layer、importedDictionary 优先、本地查词不调用 AI、AI 语境解释手动触发、删除当前文章安全逻辑均保留。

## v0.4.1-r5 Dictionary Popover Safe Position + Size Memory + Compact UI

- **版本**：`APP_VERSION` = `0.4.1-r5`；`package.json` = `0.4.1-alpha.4`；`APP_LAST_UPDATED` = `2026-05-14`。
- **Safe positioning**：本地查词 popover 继续使用 viewport `fixed` 定位，并通过 `data-app-topbar`、`data-reader-article-heading`、`data-reader-sidebar-header`、`data-reader-tools-header` 计算 safe area；滚动 Reader 正文、左栏、右栏或 window 时不会被夹到页面最顶部，也不会遮住顶栏、文章标题/进度 heading 或 Reader Tools header。
- **Manual position semantics**：未拖拽时可轻微跟随选词锚点重算，但每次都经过 safe area clamp；拖拽或 resize 后只做边界夹紧，不回跳到初始锚点；“重置位置”只恢复自动定位，不重置尺寸。
- **Size memory**：本地查词尺寸单独保存到 `deepread.dictionaryPopoverPrefs`，关闭、换词、刷新后继续沿用上次手动 resize 的 width / height，并始终按当前 viewport 夹紧；AI 语境解释仍使用独立的 session 尺寸，不混用。
- **Compact lookup card**：上下文默认 1 行截断，例句默认 1 条，usage sections 改为轻量列表/chips；核心区优先显示 word、音标、查询/原形/命中方式/词性、中文释义与英文释义；source / attribution 弱化到底部一行。
- **保留 r4/r3/r2**：Reader 三栏 chrome 去卡片化、文章切换稳定性、lemma lookup、Dictionary Provider Layer、importedDictionary 优先、本地查词不调用 AI、AI 语境解释手动触发、删除当前文章安全逻辑均保留。

## v0.4.1-r4 Reader Chrome Flatten + Dictionary Popover Resize

- **版本**：历史 `APP_VERSION` = `0.4.1-r4`；当前请以 v0.4.1-r5 为准。
- **Reader chrome flatten**：左侧 Articles、中央文章标题/进度、右侧 Reader Tools 都改成 Reader 布局里的 sticky chrome header，不再使用大圆角、玻璃浮卡、厚阴影或外层卡片边框。
- **Article heading**：中间标题栏仍 sticky，标题、source/category、word/sentence count、进度百分比和细进度条一直可见；视觉是正常阅读标题栏，仅保留极轻背景与底部 hairline。
- **Reader Tools header**：快捷键说明固定在右栏顶部，Current Sentence / Actions / Close Reading 在下方滚动。
- **Local dictionary resize**：本地查词 popover 保持紧凑学习卡，但右下角支持 resize；拖拽移动或 resize 后滚动 Reader 不会回到默认位置/尺寸，“重置位置”只重置位置不重置尺寸。
- **保留 r3**：文章切换稳定性、URL `?doc=` 同步、删除当前文章安全逻辑、lemma lookup 与本地查词不调用 AI 均保留。

## v0.4.1-r3 Reader Article Switching + Compact Dictionary Lookup Card

- **版本**：历史 `APP_VERSION` = `0.4.1-r3`；当前请以 v0.4.1-r5 为准。
- **Reader 文章切换修复**：点击左侧 Articles 卡片会立即切到目标文章，并用 `replace` 同步 `/reader?doc=<id>`；旧 URL effect、lastOpenedAt 排序刷新、reading progress 防抖写入都不会再把 Reader 拉回旧文章。
- **进度恢复保护**：切换文章会清空 active sentence、selected term、term popover、dock、笔记编辑浮层与 pending progress timer；每篇文章只执行一次滚动恢复，stale debounce 只允许写当前文章。
- **Compact Dictionary Lookup Card**：本地查词 popover 与 AI 语境解释 popover 分离。Local lookup 默认 420–480px 轻卡片、内部滚动、header/footer 固定；核心释义区优先显示中文释义、英文释义、音标、词性、查询词/原形/matchType，来源与 attribution 放到底部弱化。
- **lemma lookup 保留**：继续支持 `studies/studied/studying → study`、`changing → change`、`developed → develop`、`species` 不误还原，以及 `lead to` / `in terms of` / `under stress` 等短语命中。
- **AI 仍手动触发**：本地查词不调用 AI；未收录时只提示可使用 **AI 语境解释**，点击按钮后才请求模型。

## v0.4.1-r2 Reader Sticky Header + Lemma Fix + Popover Polish

- r2 引入 Reader sticky header、保守 lemma lookup 与第一版本地查词卡片；r3 保留这些能力并修复文章切换与本地查词 UX 阻断问题。

## v0.4.1 Dictionary Provider Layer + Importable Dictionary

- **版本**：历史 `APP_VERSION` = `0.4.1-dictionary`；当前请以 v0.4.1-r5 为准。
- **本地查词优先**：Reader 中选中词/短语后点 **本地查词**，走 `lookupDictionary()`，优先查询 `deepread.importedDictionary`，再查项目自建内置学习词库；不会调用 AI，也不会消耗 token。
- **AI 语境解释作为补充**：只有用户明确点击 **AI 语境解释** 或本地 popover 中的 AI 按钮时才请求模型；term annotation 缓存仍保留。
- **可导入词库**：Settings → **Dictionary Import** 支持 JSON 数组与 CSV。CSV 字段支持 `word, lemma, phonetic, ipa, partOfSpeech, meaningCn, meaningEn, examples, synonyms, ieltsReplacements, level, tags` 等；导入词库不覆盖内置词库。
- **授权提醒**：内置词库为项目自建学习词库；用户导入词库需自行确认授权。请仅导入你有权使用的词典数据。
- **Vocabulary / Review 复用**：加入生词本时会自动补齐 lemma、音标、词性、中英释义、搭配、例句、同义词、雅思替换、level、source / attribution；Vocabulary 列表、详情与 Review 答案区优先显示这些字段。
- **Backup 兼容**：全量 JSON 导出包含 `importedDictionary`，不包含 API Key；旧备份没有 imported dictionary 也可导入。

## v0.4.0 Alpha 主链路（文档库 / 导入 / 进度 / Dashboard）

- **文档库**：顶部导航 **Library** → `/library`；搜索标题与正文、按分类与标签筛选、排序（最近打开 / 最近添加 / 标题 / 进度）；卡片展示进度、词数、句数、时间；**继续阅读** / **Reader** / **删除（确认）**。
- **导入**：`/import` 支持 **纯文本** 与 **Markdown**（`fileType`）；标题可空，自动取正文首行；导入前 **预览** 标题、词数、句数、段落数；正文过短有明确提示；分类 IELTS / Article / Novel / Academic / Custom；标签逗号分隔；**同标题自动追加 (2)** 避免覆盖；保存后跳转 `/reader?doc=...`。
- **阅读进度**：`storage` 归一化文章字段（`readingProgress`、`lastReadSentenceId`、`lastOpenedAt`、`readingTimeMinutes` 等）；Reader 打开更新 `lastOpenedAt`；点击句子与滚动纸面会 **防抖写入** 进度；左侧列表显示进度条，当前 Reader session 内保持稳定顺序以避免点击跳动；正文标题下显示当前文进度；支持从 `lastReadSentenceId` **恢复滚动位置**（切换文章时重置）。
- **Dashboard**：统计为 **真实** 文章数、生词数、句子笔记数、复习队列（learning + needs_review）；继续阅读、最近阅读、最近添加、最近生词均来自本地数据；文章「查看全部」→ `/library`，生词 → `/vocabulary`。
- **版本**：历史版本 `APP_VERSION` = `0.4.0-alpha`；当前请以 v0.4.1 为准。

## v0.3.9-r10-fix 快速入口

- **AI 精读开场白**：模型偶发「好的，我们开始分析…」等寒暄时，保存与读库展示会经 `sanitizeAnalysisContent` 剥离开头非正式行；仍保留 r10 全部 UI 与交互。
- **AI 语境解释 popover**：默认宽度在 **420–560px** 间随视口 clamp、高度至 **min(480px, 72vh, viewport−80px)**；**header / footer 固定**，正文 `Markdown` 在卡片内滚动；**右下角 resize**（`sessionStorage` 记本轮宽高）；**手动拖拽**后 `manualPosition` 为真：滚动 **Reader 纸面、右侧栏、Layout 的 main 容器** 以及 **`window` 捕获阶段滚动** 时**只做 viewport 夹紧**，不重算到选词附近；**「重置位置」** 仅恢复自动锚点、**保留当前尺寸**；关闭 / 换句 / 换词清空手动位。
- **Dock**：本句 / 选词分区；按钮约 **36–38px** 高、横向 `gap` 加大；**「保存到句子库」** / **「已在句子库」**（状态）；**「加入生词本」** / **「已在生词本」**（状态）；底部快捷键提示已对齐文案。
- **Settings**：与 Dashboard 等一致的 **`PageShell` 宽度**；标题区 **Settings + Sliders** 组合图标；Display / Reading & AI **即时持久化**；**「保存 AI 设置」** 仅写 AI Provider；**「清除 AI 设置」** 独立危险按钮。
- **Close Reading**：底部状态 **已自动保存 / 已更新句子库 / 手动编辑**；未入库时次要按钮 **「保存到句子库」**；已入库为 **「已在句子库」** 状态条。
- **r9 能力保留**：popover `pointerup` 关闭规则、音标、Close Reading 默认收起、Articles 收起、Coach Markdown 等不变。

## v0.3.9-r9 快速入口（历史）

- **AI 语境解释 popover**：在句 dock、划词 dock、右侧 Close Reading、正文其他句子等处 **松开鼠标（pointerup）** 会关闭 popover；点 popover 内不关闭；Esc 仍为先 popover → 再清选词 → 再取消句。
- **音标**：`explainTermInSentence` 强制 `## 音标` 等结构；保存与展示时解析 `/.../`、`[...]` 或「无稳定 IPA」；popover 头也会在 explanation 内 lazy 解析。
- **Close Reading**：一级模块默认收起；换句后卡片 `key` 重置；仍支持「全部展开 / 全部收起」。
- **Articles**：标题栏 **PanelLeftClose** 收起左侧栏，`deepread.readerLeftSidebarCollapsed` 持久化；窄 rail **PanelLeftOpen** 恢复，拖拽宽度仍有效。
- **Coach / 写作区 Markdown**：仿写区 prompt/模板、雅思分块标签、同义表单元格等走 `MarkdownContent`，避免 `**表达**` 原样输出。

## v0.3.9-r8 快速入口（历史）

- Reader：选中词/词组后点 **AI 语境解释**，结果会在靠近选区的独立悬浮卡显示；卡片顶部可拖拽，点重置位置可回到自动定位。
- Term popover：标题区显示音标，优先使用 annotation / Vocabulary / 本地词典 / AI 内容解析；没有音标时显示「暂无音标」。
- Close Reading：在 Settings 或 Reader 右侧 Purpose 中选择 **雅思读写迁移**，会使用 IELTS Reading-to-Writing Coach prompt。
- 仿写练习：在「轮到你仿写 / Practice」区输入句子并批改；历史记录写入 `deepread.writingPracticeReviews`。

## ✨ 已生成的完整组件

### 核心组件

| 组件 | 文件 | 功能 |
|------|------|------|
| **PageShell** | `src/components/PageShell.tsx` | 页面基础框架、渐变背景、响应式容器 |
| **PageHeader** | `src/components/PageShell.tsx` | 标题、副标题、毛玻璃效果 |
| **PageSection** | `src/components/PageShell.tsx` | 内容区域、1120px 宽度、自动居中 |
| **SentenceAnalysisCard** | `src/components/SentenceAnalysisCard.tsx` | 精读卡片、可折叠、多层级内容 |
| **SentenceToolbar** | `src/components/SentenceToolbar.tsx` | 底部操作栏、平滑动画、按钮操作 |
| **ReadingInterface** | `src/components/ReadingInterface.tsx` | 完整交互示例、句子选择、状态管理 |

### 演示页面

| 页面 | 路由 | 说明 |
|------|------|------|
| ComponentShowcase | `/reading-showcase` | 完整功能展示（详细演示） |
| SentenceBankDemo | `/deep-reading` | 简洁交互示例（工作版本） |

---

## 🚀 立即体验

### 启动开发服务器

```bash
cd c:\Users\yuchendu\Desktop\deepread-english
npm run dev
```

然后访问：
- **完整展示**：http://localhost:5173/reading-showcase
- **交互演示**：http://localhost:5173/deep-reading

---

## 📖 核心使用示例

### 基础页面结构

```tsx
import { PageShell, PageHeader, PageSection } from './components/PageShell';

export function MyPage() {
  return (
    <PageShell>
      <PageHeader 
        title="我的页面" 
        subtitle="页面描述"
      />
      <PageSection>
        {/* 内容放在这里 */}
      </PageSection>
    </PageShell>
  );
}
```

### 精读卡片示例

```tsx
import { SentenceAnalysisCard, type AnalysisData } from './components/SentenceAnalysisCard';

const data: AnalysisData = {
  sentence: 'Unprecedented advancement has altered the trajectory.',
  source: 'Article Title',
  status: 'learning',
  translation: '前所未有的进步改变了...的轨迹。',
  structure: {
    subject: 'Unprecedented advancement',
    verb: 'has altered',
    object: 'the trajectory',
  },
  keyVocabulary: [
    {
      word: 'unprecedented',
      meaning: '从未有过的',
      type: 'adjective',
      importance: 'high',
    },
  ],
};

<SentenceAnalysisCard data={data} />
```

### 底部操作栏示例

```tsx
import { SentenceToolbar, createDefaultActions } from './components/SentenceToolbar';

const actions = createDefaultActions(
  () => console.log('翻译'),
  () => console.log('结构分析'),
  () => console.log('逻辑关系'),
  () => console.log('学习'),
  () => console.log('分享')
);

<SentenceToolbar
  isVisible={true}
  selectedText="选中的文本..."
  actions={actions}
  onClose={() => {}}
/>
```

---

## 🎯 关键特性

### ✅ 已实现

- [x] 高质感设计（圆角、阴影、渐变）
- [x] 平滑动画（展开/收起、弹出/隐藏）
- [x] 完整暗黑模式支持
- [x] 响应式布局
- [x] 多层级内容展示
- [x] 颜色编码标签
- [x] 状态管理（新/学习/精通/复习/忽略）
- [x] 键盘交互支持
- [x] 可复制/分享功能

### 🎨 视觉特色

**颜色方案：**
- 主题色：蓝色（翻译）
- 语法色：紫色（动词）、粉色（宾语）、琥珀色（修饰）
- 状态色：绿色（精通）、琥珀（学习）、蓝色（新）、红色（复习）

**效果：**
- 毛玻璃效果（`backdrop-blur`）
- 渐变背景
- 阴影深度效果
- 悬停交互反馈

---

## 🔧 集成到现有项目

### 1. 导入组件

```tsx
import { PageShell, PageHeader, PageSection } from '@/components/PageShell';
import { SentenceAnalysisCard, type AnalysisData } from '@/components/SentenceAnalysisCard';
import { SentenceToolbar, createDefaultActions } from '@/components/SentenceToolbar';
```

### 2. 添加路由

在 `src/App.tsx` 中：

```tsx
import ComponentShowcase from './pages/ComponentShowcase';

<Route path="/reading-showcase" element={<ComponentShowcase />} />
```

### 3. 在页面中使用

```tsx
export function MyReadingPage() {
  const [selectedSentence, setSelectedSentence] = useState<string | null>(null);

  return (
    <>
      <PageShell>
        <PageHeader title="精读分析" />
        <PageSection>
          {/* 你的内容 */}
        </PageSection>
      </PageShell>

      <SentenceToolbar
        isVisible={selectedSentence !== null}
        selectedText={selectedSentence}
        actions={actions}
        onClose={() => setSelectedSentence(null)}
      />
    </>
  );
}
```

---

## 📊 组件 API 参考

### SentenceAnalysisCard Props

```typescript
interface SentenceAnalysisCardProps {
  data: AnalysisData;           // 分析数据
  onCopy?: () => void;           // 复制回调
  onShare?: () => void;          // 分享回调
  className?: string;            // 自定义类名
}
```

### SentenceToolbar Props

```typescript
interface SentenceToolbarProps {
  isVisible: boolean;            // 是否显示
  selectedText?: string;         // 选中文本预览
  actions: ToolbarAction[];      // 按钮配置
  onClose?: () => void;          // 关闭回调
  className?: string;            // 自定义类名
}
```

### AnalysisData 结构

```typescript
interface AnalysisData {
  sentence: string;              // 必需：英文句子
  source: string;                // 必需：来源
  status: StatusType;            // 必需：状态
  translation?: string;          // 翻译
  structure?: SentenceStructure;  // 句子结构
  logicalRelation?: LogicalInfo;  // 逻辑关系
  keyVocabulary?: Vocabulary[];   // 关键词汇
  generatedAt?: string;          // 生成时间
  metadata?: MetadataInfo;       // 元数据
}
```

---

## 🎬 演示效果

### 页面布局
- 顶部毛玻璃导航栏
- 渐变背景页面
- 1120px 内容宽度自动居中
- 响应式设计

### 精读卡片
- 默认显示：句子、来源、状态
- 展开后显示：翻译、结构、逻辑、词汇
- 平滑折叠动画
- 内容过长可水平滚动

### 操作栏
- 底部弹出动画
- 彩色按钮组
- 选中文本预览
- 关闭按钮

---

## 💡 自定义建议

### 修改颜色

编辑 `SentenceAnalysisCard.tsx` 中的 `statusColors`：

```tsx
const statusColors = {
  new: 'bg-blue-100/50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  // ... 修改你想要的颜色
};
```

### 修改动画速度

在各组件中搜索 `duration-300`，改为你喜欢的值：
- `duration-150` 更快
- `duration-500` 更慢

### 修改宽度限制

在 `PageShell.tsx` 中修改 `max-w-[1120px]` 为其他值。

---

## 📝 生成文件列表

```
src/components/
├── PageShell.tsx                # 页面框架
├── SentenceAnalysisCard.tsx     # 分析卡片
├── SentenceToolbar.tsx          # 操作栏
└── ReadingInterface.tsx         # 完整示例

src/pages/
├── ComponentShowcase.tsx        # 完整展示页面
└── SentenceBankNew.tsx          # 简洁演示页面

docs/
└── READING_INTERFACE_GUIDE.md   # 详细文档

src/App.tsx                      # 已更新：添加新路由
```

---

## ✅ 验证清单

- [x] 所有 TypeScript 编译通过
- [x] 构建成功（`npm run build`）
- [x] 组件代码完整可用
- [x] 动画平滑自然
- [x] 暗黑模式完全支持
- [x] 响应式设计完善
- [x] 演示页面可运行

---

## 🎯 下一步

1. **集成到现有页面**
   ```tsx
   import { ReadingInterface } from '@/components/ReadingInterface';
   // 直接在你的页面中使用
   ```

2. **连接后端数据**
   - 替换 `mockAnalysisData` 中的数据
   - 实现 API 调用获取分析结果

3. **添加持久化**
   - 保存用户的学习状态
   - 记录用户交互

4. **功能扩展**
   - 添加笔记功能
   - 实现复习计划
   - 集成语音朗读

---

**所有代码已生成完毕，可直接在项目中使用！** 🚀

---

## v0.3.8 Reader / 精读（简要）

- **版本信息**：统一在 `src/lib/version.ts`（`APP_VERSION`、`APP_LAST_UPDATED`）；Settings → About 同步显示。
- **分析目的（Purpose）与输出深度（Depth）**：Reader 右侧 Actions 中可选；Settings 中可设全局默认。二者决定下一次 **AI 精读** 的提示词重点与详略；已保存条目的 metadata 单独显示当时使用的 Purpose / Depth。
- **一键排版**：编辑精读时使用；保序、识别【原句】及【1. 句子主干】等讲义式标题，不按内置 canonical 顺序重排（详见 `docs/READING_INTERFACE_GUIDE.md`）。
- **按当前模式整理顺序**：可选按钮，仅在点击后按当前分析目的推荐顺序重排 Markdown。
- **清空**：「清空编辑器」仅清空 textarea；「清空当前精读」需确认，仅清空 `analysis` 字段，保留翻译与笔记等。

## v0.3.9 Reader / 精读 / 复习（简要）

- **Close Reading 展示**：右侧精读仍按 formatter 文档序保序；`DeepReadAnalysisCard` 改为「一级学习模块 accordion + 模块内小节卡片」，避免每个 `##` 都是同级大 accordion；练习/写作类小节有独立视觉（练习虚线框、迁移表达卡片栅格等）。
- **浮动工具条**：句子工具条（翻译 / AI 精读 / 取消激活等）与划词工具条（查词 / AI 解释 / 生词 / 重点 / 笔记等）通过 `createPortal` 固定定位，分别锚定在激活句与选词 union 矩形附近，并做视口边缘夹紧；划词高亮在完成划词操作后仍保留（不因标重点等误清）。
- **Vocabulary / Review**：生词页折叠态使用清洗后的纯文本摘要（不展示 `##`、`**` 等 Markdown 符号）；复习中心统计条与筛选条、答题区与操作按钮视觉收敛，逻辑与筛选不变。
- **版本**：`APP_VERSION` = `0.3.9`，`APP_LAST_UPDATED` = `2026-05-14`（`src/lib/version.ts`）。

## v0.3.9-r2 验收修复（简要）

- **划词条位置**：以选区首行 `top` / 末行 `bottom` 为锚，与选区保持约 **10px**（8–12px）间距；优先在上方，不足则翻下方；与句子条垂直带检测避免重叠；宿主 `pointer-events-none`、条内 `pointer-events-auto`，减轻挡读感。
- **讲义层级**：`analysisHierarchy` 按「原句 / 核心理解 / 细节拆解 / 雅思阅读 / 写作迁移 / 轮到你仿写 / 其他」归类常见【1. 句子主干】…【9. 轮到你仿写】标题；一级仍为 accordion，顺序取文中**首次出现**。
- **Vocabulary**：展开态本地释义、例句、搭配等可走 `MarkdownContent`；折叠态仍为纯文本摘要。
- **Review**：答案区中英、翻译、AI、本地搭配等均支持 Markdown；显示答案后 `scrollIntoView`；新增仅 state 的**本轮复盘**（已看 / 认识 / 不认识 / 跳过、错词列表、只复习不认识、重置本轮、正确率提示）。
- **版本**：`APP_VERSION` = `0.3.9-r2`（`src/lib/version.ts`）。

## v0.3.9-r3 验收修复（简要）

- **Term Tools（多行）**：对选区 DOM 片段收集 `getClientRects()`，用首行顶 / 末行底锚定上下候选位；工具条矩形与**每一行**选区 rect 做相交检测；不足时尝试选区右侧、左侧，再到激活句下方；仍避免与句子工具条垂直带重叠；portal 外层 `pointer-events-none`、条内 `pointer-events-auto`。
- **Close Reading**：一级模块不变；模块内小节为 `close-read-subsection-card`；按小节标题分流为摘要卡、雅思标签分块、写作示范分卡、结构卡（可含「解释：」附注）、细节区行首 `**加粗**` 提升为 `h4` 级展示；仿写区虚线框 + 底部占位提示（无输入存储）。
- **Vocabulary 音标**：优先 `phonetic` → `ipa` → `pronunciation` → 本地词典 `phonetic`；折叠 / 展开均展示；无则「暂无音标」；可选 `audioUrl` 预留扬声器位（无 TTS）。
- **Dashboard**：`PageShell` 增加 `dashboard-home`；`PageHeader` 支持 `alignAction="center"`；统计与文章卡片统一 `gap-5` 栅格；区块标题与 View All 对齐。
- **版本**：`APP_VERSION` = `0.3.9-r3`，`APP_LAST_UPDATED` = `2026-05-14`（`package.json` 同步 `0.3.9-r3`）。

## v0.3.9-r4 验收修复（简要）

- **Reader 停靠栏**：句子 + 划词合并为单一 dock，锚定激活句 **下/上** 方，与句身留白；划词区 **chip** 展示选文；与选区 rect 冲突时尝试另一垂直侧；**Esc** 先清选词并必要时恢复句右栏。
- **Close Reading 直接分层**：`parseRawAnalysisToViewSections` 复用 `detectBlocks` + `createSections`，粘贴【原句】…【9. 轮到你仿写】不经「规范化为 Markdown」即可展示；编辑按钮更名为「规范化为 Markdown」。
- **Vocabulary 详情页**：路由 `/vocabulary/:id`，学习卡式主从栏；状态变更写 `updatedAt`。
- **Dashboard Hero**：`dashboard-hero` 玻璃卡片 + `dashboard-stack-inner` 垂直节奏。
- **Markdown**：`strong` 增加浅色底与字重强调。
- **版本**：`APP_VERSION` = `0.3.9-r4`，`APP_LAST_UPDATED` = `2026-05-14`（`package.json` 同步）。

## v0.3.9-r5 验收修复（简要）

- **Reader 停靠栏**：仅 CSS 与轻分区标签；更薄玻璃、轻边框阴影、统一圆角与按钮高度；Sentence / Term 两行轻 section；chip 更克制；**不改动**句锚定位与 portal 逻辑。
- **Close Reading 直接解析**：独占行 `【标题】` 优先切分为多 section；`【1. 句子主干】` 等经装饰剥离与编号前缀后与 canonical 映射；仍保留 `parseRawAnalysisToViewSections` 与 `##` 回退路径。
- **Vocabulary**：卡片可点击区域进入 `/vocabulary/:id`；「查看详情」Link；展开与次要操作 `stopPropagation`；侧栏 Vocabulary 在详情页保持激活。
- **Dashboard**：统一 `dashboard-page` 容器宽度；Hero 与 Stats、Featured、Recent 同左缘与 View All 对齐。
- **版本**：`APP_VERSION` = `0.3.9-r5`，`APP_LAST_UPDATED` = `2026-05-14`（`package.json` 同步 `0.3.9-r5`）。

## v0.3.9-r6 Reader UX + Term Annotation + Direct Parser Rescue（简要）

- **Reader dock**：保留单一 `reader-action-dock`，锚定 active sentence 下方（空间不足上翻），间距提升到约 16px；白底 / 玻璃 / 边框 / 阴影更明确；Sentence Actions 与 Term Actions 分区，term chip 截断并带 title。
- **AI 语境查词缓存**：新增 `TermAnnotation` 与 `deepread.termAnnotations`；AI 解释成功后按 `sourceArticleId + sentenceId + startOffset + endOffset` 持久保存，正文以淡紫底 + 小点标注；再次点击已标注 term 直接复用旧解释，旧 vocabulary AI 内容可 fallback。
- **点击与 Esc**：点击空白关闭 term 层但保留 active sentence 与已保存 annotation；Esc 先清 selected term，再取消 active sentence。
- **Close Reading direct parser**：新增 `normalizeRawAnalysisInput` → `detectOutlineBlocks` → `buildHierarchicalAnalysisTree` → `mapTreeToViewSections`；保存原始中文精读稿后直接分层展示，「规范化为 Markdown」仅为可选整理工具。
- **Vocabulary / Dashboard**：Vocabulary 主卡与「查看详情」进入 `/vocabulary/:id`，展开 / 删除 / 状态不跳转；Dashboard 顶部改为统一 overview 区，Hero、导入按钮、Stats、Featured、Recent 共用同一宽度节奏。
- **版本**：`APP_VERSION` = `0.3.9-r6`，`APP_LAST_UPDATED` = `2026-05-14`（`package.json` 同步 `0.3.9-r6`）。

## v0.3.9-r7 Selection Reset + Term Popover + Writing Practice Review（简要）

- **点击空白取消**：Reader 阅读区空白点击会清 selected term、关闭 term popover / term actions、取消 active sentence 并隐藏 dock；点击句子、dock、popover、右侧面板与输入控件不误取消。
- **Term Explanation Popover**：AI 语境解释结果从右侧 Close Reading 剥离，改为独立 floating card；缓存命中时直接打开旧解释，不重复请求；可复制、加入生词、重新生成、关闭。
- **Dock 视觉收敛**：保留 r6 定位逻辑，仅降低高度、内边距和阴影，弱化分区标题，使 dock 更像轻量阅读工具条。
- **仿写批改**：“轮到你仿写 / Practice” section 增加 textarea、本地草稿、AI 批改按钮与独立批改 popover；结果写入 `deepread.writingPracticeReviews`。
- **版本**：`APP_VERSION` = `0.3.9-r7`，`APP_LAST_UPDATED` = `2026-05-14`（`package.json` 同步 `0.3.9-r7`）。

## v0.3.9-r9 Popover Close + IPA + Collapsed Reading + Sidebar + Markdown（简要）

- **Popover 关闭**：`document` 上 `pointerup` 关闭（避免 dock `mousedown preventDefault` 抢在捕获阶段关 popover 导致按钮「没反应」）；popover 内 `mousedown/click` 仍 `stopPropagation`；关闭时清除 `termPopoverPos`。
- **音标**：`createTermPrompt` 强化 `## 音标` 与「无稳定 IPA」说明；`parsePhoneticFromAiContent` 解析 `## 音标` 段与 `/.../`、`[...]`；`termPopoverPhoneticDisplay` 在字段为空时从 explanation lazy 解析；`resolveTermPhonetic` 合并 ipa。
- **Close Reading 默认收起**：`DeepReadAnalysisCard` 对 `moduleKeys` 变化用 `rAF` 重置折叠；Reader 侧 `key={activeSentence?.id}` 换句重挂；模块 header 视觉加强。
- **左侧 Articles**：`PanelLeftClose` / `PanelLeftOpen` + `deepread.readerLeftSidebarCollapsed`（r8 已接，r9 文档对齐验收项）。
- **Markdown**：雅思分块 `parseIeltsLabeledBlocks` 支持 `**表达**：` 等；未命中分块时回退 `promoteBoldHeadingsInMarkdown`；仿写 prompt/模板与同义表单元格补 `MarkdownContent`；dock `max-w` 收敛。
- **版本**：`APP_VERSION` = `0.3.9-r9`，`APP_LAST_UPDATED` = `2026-05-14`（`package.json` / `package-lock.json` 同步）。

## v0.3.9-r10 Popover sizing / resize / manualPosition + Global Display + Dock save 语义（简要）

- **Popover / Dock / Settings / Close Reading 底部状态**：见上文「v0.3.9-r10-fix 快速入口」中除「AI 精读开场白」外的条目（r10 主体能力）。
- **版本**：`APP_VERSION` = `0.3.9-r10`，`APP_LAST_UPDATED` = `2026-05-14`（`package.json` / `package-lock.json` 同步）。

## v0.3.9-r10-fix AI Preamble Cleanup（简要）

- **sanitizeAnalysisContent**：写入与读库 normalize 时剥离开头寒暄；`analyzeSentence` / IELTS Coach prompt 同步禁止开场白。
- **版本**：`APP_VERSION` = `0.3.9-r10-fix`，`APP_LAST_UPDATED` = `2026-05-14`（`package.json` / `package-lock.json` 同步）。

## v0.3.9-r8 Term Popover Position + Phonetics + Writing History + IELTS Coach Mode（简要）
