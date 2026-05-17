# Roadmap

## v0.4.2-r30 Stepwise Ultra-Deep Close Reading（当前）

- **Stepwise depth 新增**：Settings Output Depth 增加"超深度分步精读（token 最高）"选项。
- **分步生成**：4 个独立 AI 请求顺序执行：①句子主干 JSON ②意群+核心意思+语法 ③雅思阅读+同义替换 ④写作迁移+模板+仿写。
- **意群拆分 UI**：新增 `SenseGroup` 卡片式渲染，每卡含英文片段 / 中文意思 / 功能 / 阅读提示 / 逻辑关系。
- **模块失败容错**：任一模块失败不阻塞其他模块，分步进度条显示各模块状态，提供重试按钮。
- **兼容性**：其他 depth（quick/standard/deep/full）完整保留，无破坏性变更。
- **工程**：`APP_VERSION` = `0.4.2-r15-reader-stability`；`package.json` = `0.4.2-alpha.13`。

## v0.4.2-r11 Reader Overlay Hard Non-overlap, Dictionary Popover Readability, Vocabulary Detail Subheader and Grid Layout（已完成）

- **Reader overlay hard non-overlap**：`resolveDockPosition` / `resolveFloatingPosition` 使用 6px 硬 padding + `intersectsAny` 严格碰撞检测。dock 和 popover 互不遮挡正文，打开 popover 不触发 dock 跳动。
- **Dictionary popover readability**：新增文本清洗函数 `stripLiteralSlashN` / `splitDictionaryLines` / `normalizeDefinitionLines` / `getPrimaryMeaningCn` / `getPrimaryMeaningEn`。主释义卡只显示 1-2 行核心释义，中英释义/定义分区显示，英文定义可折叠。
- **Vocabulary Detail compact subheader**：去掉旧白色大卡片，改为 `.vocab-detail-subheader` — 无大圆角/大阴影、背景 frosted、只保留底部 hairline、高度克制。返回 ghost pill、小尺寸 action button。
- **Vocabulary Detail grid layout**：桌面端 `hasLocal && hasAi` 时 `vocab-detail-grid` (1fr 1fr)，左栏本地词典、右栏 AI 语境。纯本地/纯 AI 单列全宽。
- **工程**：`APP_VERSION` = `0.4.2-r11`；`package.json` = `0.4.2-alpha.10`。

## v0.4.2-r9 Dictionary UX Bugfix Closeout

## v0.4.2-r8 Dictionary Popover Anchoring, AI Cache Restore, Vocabulary Detail Polish and Speech（已验收未通过）

- **Popover 锚点修复**：默认锚定到 selected term DOM rect，不再跑到右下角。优先使用 `window.getSelection()` 获取精确选区 rect，回退到 data-start/data-end span。`resolveFloatingPosition` 候选顺序改为锚点附近优先，无效时居中而非右下角。关闭 popover 时清 manual position 状态。
- **AI 缓存恢复**：`handleLocalLookupTerm` 打开 popover 时检查 `findExistingTermExplanation`，命中则填充 `aiExplanation` / `aiAnnotation` / `aiProvider` 等。AI tab 切换时恢复缓存。`addWordEntry` 合并本地词典 + AI 语境到同一条。
- **Vocabulary Detail 美学统一**：本地词典和 AI 语境栏共用 `vocab-detail-section` 卡片样式，标题、间距、边框、背景统一。
- **Web Speech API 朗读**：新增 `src/lib/speech.ts`。查词 popover 打开时自动朗读（可关），speaker 按钮朗读单词/句子/例句。Settings 增加 auto pronounce 开关。不消耗 AI Token。
- **工程**：`APP_VERSION` = `0.4.2-r8`；`package.json` = `0.4.2-alpha.7`。

## v0.4.2-r7 Dictionary UX Stabilization（已验收部分通过）

- **Reader 查词 Popover Local / AI tabs**：popover 内做 tab 切换（本地词典 / AI 语境），不再覆盖/替代本地查词卡。默认自动查词打开 Local tab，不自动调用 AI。AI tab 有缓存直接显示，无缓存显示生成按钮。生成后同一 popover 内可自由切换。
- **Vocabulary Detail sticky header**：word / phonetic / badges / actions 横向排列，悬浮在页面顶部，滚动时一直可见。去掉右侧 Metadata / Actions 大卡片。
- **Vocabulary Detail 本地词典 + AI 语境左右两栏**：同时有本地词典和 AI 语境时左右两栏显示；只有本地时全宽只显示本地；只有 AI 时全宽只显示 AI（含原文句子）；没有 AI 不显示空 AI 区域。
- **Source badge 统一**：ECDICT / Built-in / Imported / AI 语境 / Manual。同时有本地词典和 AI 语境的词条显示两个 badge。旧数据无 sourceType 不崩溃。
- **工程**：`APP_VERSION` = `0.4.2-r7`；`package.json` = `0.4.2-alpha.6`。

## v0.4.2-r6 Dictionary Lookup Reliability + One-Step Term Lookup + Vocabulary Source Split（已验收通过）

- **ECDICT 查词覆盖率修复**：本地查词改用 async `lookupDictionary`（含 IndexedDB ECDICT），之前 sync 路径只查 built-in + imported。
- **选词松开自动打开本地查词**：active sentence 内选词/拖词 mouseup 后自动打开 local dictionary popover，无需再点"本地查词"。不自动调用 AI。
- **Vocabulary sourceType 区分**：`local_dictionary` / `ai_context` / `manual` / `imported`；AI 语境生词保存原文句子和上下文元数据。
- **Vocabulary UI 来源 badge**：ECDICT / Built-in / Imported / AI 语境 / Manual。
- **normalizeTerm 增强**：处理 curly quotes、smart apostrophe、en/em dash。
- **空状态 debug 信息**：未命中时显示 query / normalized / tried / provider。
- **工程**：`APP_VERSION` = `0.4.2-r6`；`package.json` = `0.4.2-alpha.5`。

## v0.4.2-r5 ECDICT Import Status Polish（已验收通过）

- **成功/警告/错误状态分离**：ECDICT 导入成功使用绿色 `message-success`，corrupted rows 使用琥珀色 `message-warning`，真正错误使用红色 `message-error`。
- **#NAME? 污染行独立警告**：corrupted rows 在成功消息下方单独显示为 amber 警告，不再混入成功文本或显示为红色错误。
- **Skipped 统计包含 corrupted**：UI 展示层 `Skipped = skippedRows + corruptedRows`，`Corrupted` 单独显示。
- **ECDICT 成功导入清空 Custom guard**：`handleImportEcdictCsv` 成功后重置 `customDictionaryMessage`，清除 Custom 区域残留的 "检测到这像是 ECDICT CSV" 提示。
- **ECDICT meta 卡片优化**：更清晰的层级（Header / Stats / Warning），amber 警告代替红色错误，底部说明大型 ECDICT 数据不随普通 Backup 导出。
- **新增 `message-warning` CSS 类**：用于 amber 风格警告消息。
- **工程**：`APP_VERSION` = `0.4.2-r5`；`package.json` = `0.4.2-alpha.4`。

## v0.4.2-r4 ECDICT BOM and IndexedDB KeyPath Fix — 已完成

- **BOM 处理**：CSV header `﻿word` (UTF-8 BOM) 正确识别；PapaParse `transformHeader` 使用 `normalizeCsvHeaderKey`。
- **KeyPath 校验**：entries 写入前过滤无 `normalizedWord` 条目；aliases 写入前过滤无 `normalizedAlias` / `normalizedWord` 条目。
- **Alias 键名规范化**：Alias 对象键名统一为 `normalizedAlias` / `normalizedWord`，匹配 IndexedDB schema。
- **Exchange 过滤**：`parseEcdictExchange` 过滤空字符串、`#NAME?`、null/undefined。
- **原子导入**：`clearIndexedDictionary()` 先清后导，全量成功后写 meta。
- **错误提示**：原始 IDB keyPath 错误转译为可读中文。
- **工程**：`APP_VERSION` = `0.4.2-r4`；`package.json` = `0.4.2-alpha.3`。

## v0.4.2-r3 Dictionary Import Button Wiring Fix（已验收未通过）

- **导入入口隔离**、**ECDICT guard 修复**、**按钮 wiring 修复** 等。

## v0.4.2-r2 ECDICT Import Reliability + UX Guard（已验收未通过）

- **Import reliability**：修复导入时页面刷新问题，强化错误处理与验证。
- **UX guard**：防止误导入到普通 Dictionary Import；ECDICT 区域上移并明确说明用途。
- **Progress tracking**：实时显示导入进度、词条数、别名数、corrupted rows。
- **Validation**：如果导入 0 条则报错，提示用户检查 CSV 文件格式。
- **工程**：`APP_VERSION` = `0.4.2-r2`；`package.json` = `0.4.2-alpha.1`。

## v0.4.1-r8-fix Dictionary Popover Manual Position Lock — 已完成

- **Resize stability**：本地查词 popover resize 放大后，滚动正文不再跳到页面中心。对于 `source === 'local'` 的 popover，无论是否手动拖拽，滚动时只执行 safe-area clamp。
- **Force recalc**：增加 `forceRecalc` 参数，仅在点击“重置位置”按钮时才允许重新锚定到选词。
- **保留**：v0.4.1-r8/r7/r6 的所有能力（文章切换守卫、导入入口、contentHash 去重、safe area、resize 记忆、lemma lookup、Dictionary Provider Layer 等）均保留。
- **工程**：`APP_VERSION` = `0.4.1-r8-fix`；`package.json` = `0.4.1-alpha.8`。

## v0.4.1-r6 Floating Layer Safe Positioning + Article Identity by ID — 已完成

- **Safe positioning**：统一使用 `src/lib/floatingPosition.ts` 进行定位。句子 dock 和本地查词 popover 均使用 `position: fixed`，并通过 `getSafeArea` 避开顶栏、文章标题 heading 和 Reader Tools header。
- **No Jump to Top**：滚动 Reader 正文、左栏或右栏时，浮动层不再跳到页面顶部或遮挡标题栏。
- **Manual Drag Clamp**：拖拽或 resize 后，滚动只做 safe area clamp，不回跳到选词旁或默认位置。
- **Article identity by ID**：彻底修复同标题文章被识别为同一篇的问题。所有逻辑（切换、进度、删除、URL）现在严格基于 `article.id`。
- **Same-title articles**：导入两篇同标题文章会生成不同 ID，在 Library 和 Reader 中显示为两个独立卡片，进度与笔记互不干扰。
- **保留**：v0.4.1-r5/r4/r3/r2 的所有能力（resize 记忆、chrome 去卡片化、lemma lookup、Dictionary Provider Layer 等）均保留。
- **工程**：`APP_VERSION` = `0.4.1-r6`；`package.json` = `0.4.1-alpha.5`。

## v0.4.1-r5 Dictionary Popover Safe Position + Size Memory + Compact UI — 已完成

- **Safe positioning**：本地查词 popover 使用 viewport fixed 定位与 `getBoundingClientRect()`，通过明确 data attributes 计算 safe area，滚动时不遮住全局 topbar、article heading、Articles header 或 Reader Tools header。
- **Scroll / manual semantics**：未拖拽时可以跟随锚点重算但必须 clamp；拖拽或 resize 后滚动只做边界夹紧，不回跳到初始位置。
- **Size memory**：本地查词 width / height 保存到 `deepread.dictionaryPopoverPrefs`；关闭、换词、刷新后沿用；“重置位置”只重置位置，不重置尺寸。
- **Compact UI**：上下文默认一行、释义区更轻、usage section 不再是大卡片、例句默认一条、source / attribution 弱化到底部。
- **保留**：v0.4.1-r4 Reader 三栏 chrome 去卡片化、r3 文章切换稳定性、r2 lemma lookup、Dictionary Provider Layer、importedDictionary 优先、本地查词不调用 AI。
- **工程**：`APP_VERSION` = `0.4.1-r5`；`package.json` = `0.4.1-alpha.4`；不做后端、TTS、IELTS Lab、PDF/EPUB、登录、支付、tag。

## v0.4.1-r4 Reader Chrome Flatten + Dictionary Popover Resize — 待人工验收

- **Reader Chrome Flatten**：左侧 Articles、中央 article heading、右侧 Reader Tools 都是 sticky chrome header，不再是浮卡 / 玻璃卡片。
- **Article Heading**：标题与进度继续常驻；使用 subtle background + hairline + thin progress line，控制高度，长标题省略。
- **Reader Tools Header**：快捷键说明固定在右栏顶部，不随 Current Sentence / Actions / Close Reading 内容滚走。
- **Local Dictionary Resize**：本地查词 popover 支持右下角拖拽调整大小；移动与尺寸在当前打开期间保持，滚动不回跳。
- **保留**：v0.4.1-r3 文章切换稳定性、URL doc 同步、删除当前文章安全、lemma lookup、本地查词不调用 AI。
- **工程**：`APP_VERSION` = `0.4.1-r4`；`package.json` = `0.4.1-alpha.3`；不做后端、TTS、IELTS Lab、PDF/EPUB、登录、支付、tag。

## v0.4.1-r3 Reader Article Switching + Dictionary Popover UX — 待人工验收

- **Reader Article Switching**：左侧 Articles 连续点击应稳定切换，URL `?doc=` 同步变化，标题、正文、sticky header、右侧 current sentence 不再错篇。
- **Loop / debounce 防护**：切换时清理选词、popover、dock、note draft、pending restore 和 progress timer；旧 scroll debounce 不允许写回旧 article 并触发回跳。
- **Reader 列表稳定**：保留 `touchArticleLastOpened` 写入，但 Reader session 内不因 lastOpenedAt 立即重排导致点击错位。
- **Dictionary Popover UX**：本地查词改为紧凑学习卡，与 AI 语境解释大卡片/resize 分离；context 仅短展示，source/attribution 弱化到底部。
- **Lemma Fix 保留**：继续覆盖 `studies/studied/studying`、`changing`、`developed`、`species` 例外与常见短语命中。
- **工程**：`APP_VERSION` = `0.4.1-r3`；`package.json` = `0.4.1-alpha.2`；不做后端、TTS、IELTS Lab、PDF/EPUB、登录、支付、tag。

## v0.4.1-r2 Reader Sticky Header + Lemma Fix + Popover Polish — 待人工验收

- **Reader Sticky Header**：中间阅读区 sticky header 展示标题、source/category、进度百分比、细进度条与 word/sentence 统计；随滚动容器保持可见。
- **Lemma Fix**：保守词形还原覆盖 studies/studied/studying、changes/changed/changing、developed/developing、populations、processes、causes/caused/causing；species 不误还原。
- **Popover Polish**：本地查词卡片化展示释义、音标、词性、例句、同义词、雅思替换、来源 badge 与空状态。
- **工程**：`APP_VERSION` = `0.4.1-r2`；`package.json` = `0.4.1-alpha.1`；不做后端、TTS、IELTS Lab、PDF/EPUB、登录、支付、tag。

## v0.4.1 Dictionary Provider Layer + Importable Dictionary — 待人工验收

- **词典层**：统一 `DictionaryProvider`，按 imported → built-in → optional online placeholder 查询；AI 不自动兜底。
- **导入词库**：Settings 支持 JSON / CSV 导入、校验、normalize、计数、清空确认；数据保存到 `deepread.importedDictionary`。
- **Reader**：本地查词不烧 token，显示 provider source / attribution；未命中时提示可手动使用 AI 语境解释。
- **Vocabulary / Review**：复用词典字段，详情页分区展示本地词典与 AI 语境解释；Review 折叠更多词典信息。
- **Backup**：导出 / 导入 `importedDictionary`，不导出 API Key。
- **工程**：`APP_VERSION` = `0.4.1-dictionary`；`package.json` = `0.4.1-alpha.0`；不做后端、TTS、IELTS Lab、PDF/EPUB、登录、支付、tag。

## v0.4.0 Alpha Stabilization：文档库 + 导入 + 阅读进度 + Dashboard 真实数据 — 待人工验收

- **文档库**：`/library`；搜索、分类、标签、排序；继续阅读 / Reader / 删除确认；导航栏 Library 入口
- **导入稳定**：纯文本 + Markdown；预览统计；分类与标签；短正文提示；同标题去重后缀；保存跳转 Reader
- **阅读进度**：`lastOpenedAt`、`lastReadSentenceId`、`readingProgress`、滚动恢复、左侧进度与排序、删除当前文后安全切换
- **Dashboard**：真实统计与列表；CTA 指向 `/library`、`/vocabulary`、`/import`
- **工程**：`scripts/v0_4_smoke_test.js` + `npm run v0.4:smoke`；历史 `APP_VERSION` = `0.4.0-alpha`
- **明确不做（本轮）**：PDF / EPUB / TTS / 登录 / 支付 / 云同步 / 后端 / 重建项目 / 打 tag

## 下一阶段（建议三选一）

- **Review SRS**：间隔重复、到期队列与统计加强
- **TTS 听读**：句子级朗读与播放控制
- **IELTS Lab**：题型与计时练习壳（仍本地优先）

## v0.4+（远期）：桌面端封装（未排期）

- 将 Web 应用封装为桌面端、数据持久化加固、更新流程、导入导出打磨（与 v0.4.0 Alpha  stabilization 不同里程碑）

## v0.3.9-r10-fix：AI 精读开场白清理 — 已完成

- `sanitizeAnalysisContent`：入库与读库 normalize 时剥离开头寒暄；`analyzeSentence` / IELTS Coach prompt 禁止开场白
- **保留** r10：Popover sizing / resize / manualPosition、Global Display Settings、Reader Dock save 语义、direct parser、IELTS Coach、Writing Practice Review、Vocabulary / Review / Backup / Settings 行为

## v0.3.9-r10：Popover Size + Manual Position + Resize + Global Display + Settings UI + Save Semantics — 已完成

- Reader：AI 语境解释 popover **更大默认尺寸**（宽度 clamp 420–560px、高度至 `72vh` 且受 viewport 上限）；**flex 布局**固定 header/footer、内容区滚动；**右下角 resize**（`pointerCapture` + `user-select: none`）；**手动拖拽后** `manualPosition` 为真时：监听 **Reader 纸面、右栏、`main` 与 `window`（scroll `capture`）** 与 `resize`，**仅 clamp**、不重算到选词侧；尺寸 **sessionStorage** 会话内保持；**重置位置** 只恢复自动锚点、保留当前宽高
- Dock：按钮约 **36–38px**、分区 **本句 / 选词**；句子 **「保存到句子库」** / **「已在句子库」**（状态）；选词 **「加入生词本」** / **「已在生词本」**（状态）；dock 最大宽约 **480px** 仍克制
- Settings：**PageShell** 与常规页同宽；标题 **Settings + Sliders** 组合图标；**分组 setting-card**；**Global Font Size / Interface Density / Page Margin** 与 Reader 正文字号分离；**Display + Reading & AI** 通过 `persistReaderDisplayPreferences` **立即持久化**；**保存 AI 设置** 仅写 `deepread.aiSettings`；**清除 AI 设置** 独立危险样式
- Close Reading：底部 chip **已自动保存 / 已更新句子库 / 手动编辑**；未入库时次要按钮 **「保存到句子库」**；已入库 **「已在句子库」** 状态条
- 全局样式：`index.css` 中 `html[data-app-font-scale|app-density|app-page-margin]` 控制 rem、卡片 padding、非 Reader 与 `reader-paper` 左右留白

## v0.3.9-r9：Popover Close + IPA Prompt + Collapsed Close Reading + Sidebar + Markdown Emphasis — 已完成

- Reader：AI 语境解释 popover 用 **`pointerup` 文档监听** 关闭，避免 action dock `preventDefault` 导致「点了 dock 不关 / 按钮无反馈」；点击 popover 内不关闭；关闭时同步清空 popover 布局状态
- Term：`createTermPrompt` 强化六段 Markdown 与音标节；`parsePhoneticFromAiContent` 解析 `## 音标` 与 `/.../`、`[...]`、「无稳定 IPA」；popover 头 `termPopoverPhoneticDisplay` 支持从 explanation **lazy** 解析
- Close Reading：`DeepReadAnalysisCard` 一级模块默认收起、换句 `key` 重置；模块 header 边框对比略增强；雅思 / 仿写 / 同义表等补 **MarkdownContent**
- Reader UI：dock **max-width** 收敛（约 360px）、内层更薄；左侧 Articles **collapse** 状态 `deepread.readerLeftSidebarCollapsed` 与拖拽宽度并存（r8 起已具备，r9 对齐验收）

## v0.3.9-r8：Term Popover Position + Phonetics + Writing History + IELTS Coach Mode — 已完成

- Reader：Term Explanation Popover 默认贴近 selected term，自动避开选区与 dock；header 可拖拽，支持重置位置，并夹紧 viewport
- Term Phonetics：popover term chip 显示 phonetic / IPA / pronunciation；优先从 annotation、Vocabulary、本地词典、AI 内容解析获取，缺失显示“暂无音标”
- Writing Practice：`deepread.writingPracticeReviews` 保留同一练习题多条批改历史；Practice 区可打开历史、复制、删除单条、confirm 清空当前题历史
- IELTS Coach：新增 **雅思读写迁移 / IELTS Reading-to-Writing Coach** 模式，Settings 与 Reader Purpose 可选；AI prompt 使用完整读写迁移教练模板，保持 direct parser 可解析的【1】到【9】结构

## v0.3.9-r7：Selection Reset + Term Popover + Writing Practice Review — 已完成

- Reader：阅读区空白点击完整取消 active sentence / selected term / dock / term popover；Esc 按 popover → selected term → active sentence 逐层处理；点击另一个句子清 term 与 popover
- Term Explanation：AI 语境解释改为独立 floating popover，不占右侧 Close Reading；缓存命中直接复用；支持复制、加入生词、重新生成
- Dock：保留 r6 定位逻辑，视觉减重为更轻的阅读工具条
- Writing Practice：Practice section 变成可输入仿写练习；草稿本地保存；AI 批改结果用独立 popover 展示并保存到 `deepread.writingPracticeReviews`

## v0.3.9-r6：Reader UX + Term Annotation + Direct Parser Rescue — 已完成

- Reader：单一 action dock 作为更明确的独立 UI 层；Sentence Actions / Term Actions 分区；active sentence 上下翻面与约 16px 安全距离；空白点击与 Esc 语义调整
- Term Annotation：新增持久缓存 `deepread.termAnnotations`；AI 语境解释按 article + sentence + range 保存；正文 saved term 视觉标注；再次点击已标注词组直接打开旧解释，不重复请求
- Close Reading：新增直接解析管线 `normalizeRawAnalysisInput` → `detectOutlineBlocks` → `buildHierarchicalAnalysisTree` → `mapTreeToViewSections`；原始中文精读文本保存后立即多模块 / 多 section 展示，不依赖「规范化为 Markdown」
- Vocabulary：确认主区域 / 查看详情进入 `/vocabulary/:id`，展开 / 删除 / 状态切换不误跳转；详情页展示音标、词典、AI、来源、时间
- Dashboard：去掉孤立 Hero 卡感，改为统一 overview 区，标题、导入、Stats、Featured、Recent 同一内容宽度与间距

## v0.3.9-r5：人工验收修复 — 已完成

- Reader：合并停靠栏 **仅视觉 polish**（轻玻璃、细边框阴影、统一 gap/按钮高度、Sentence / Term 两行轻分区、中性 pill）；**不改**句锚定位与交互逻辑
- Close Reading：**独占行 `【…】` 大纲优先** `parseBracketOutlineSections`，辅以 `normalizeRawAnalysisForParsing`；`mapTitleToCanonical` 前剥离 `【】` 与 `1.` 类编号，使【1. 句子主干】等正确映射；`groupAnalysisViewSections` 分组前同步剥离；保存仍为原始文本，展示即分层
- Vocabulary：列表 **卡片主体**（键盘可聚焦）与「查看详情」导航；展开 / 删除 / 状态 `stopPropagation`；`Layout` 在 `/vocabulary/:id` 高亮 Vocabulary
- Dashboard：根容器 **`dashboard-page`**（max-width 与 `page-content` 对齐）；Hero panel 与 Stats / section header / 卡片栅格同一内容宽

## v0.3.9-r4：人工验收修复 — 已完成

- Reader：句子 + 划词 **合并停靠栏**，锚定在激活句下方（不足则上方），与句身保持间距；划词区展示选中文本 chip；Esc 先清选词再取消句；不与选区 rect 重叠的兜底翻转
- Close Reading：展示层 **`parseRawAnalysisToViewSections`** 直接解析原始 `analysis`（`detectBlocks` + `createSections`）；编辑按钮「一键排版」更名为「规范化为 Markdown」
- Vocabulary：新增路由 **`/vocabulary/:id`** 词条详情页；列表与详情初版
- Dashboard：Hero **玻璃卡片** + stack 与 Stats / Featured / Recent 统一节奏

## v0.3.9-r3：人工验收修复 — 已完成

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

- 超长讲义可在编辑模式下用「**规范化为 Markdown**」整理格式；右侧默认已按 `parseBracketOutlineSections`（多段【】大纲）或 `parseRawAnalysisToViewSections` 对原始文本分层展示。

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



### v0.4.2-r4 人工验收结果

- [x] ECDICT CSV header BOM 可正确处理
  - 结果：通过
  - 问题：无

- [x] ECDICT 小型测试 CSV 可成功导入
  - 结果：通过
  - 问题：导入成功，但顶部成功信息与 #NAME? 警告混在红色提示框中，容易误认为失败，建议后续 UI polish。

- [x] IndexedDB entries 不再出现 keyPath 缺失错误
  - 结果：通过
  - 问题：无

- [x] IndexedDB aliases 不再出现 keyPath 缺失错误
  - 结果：通过
  - 问题：aliases store 已生成 7 条，包含 studies / studied / studying 等别名。

- [x] #NAME? 污染行会跳过并计入 corruptedRows
  - 结果：通过
  - 问题：corruptedRows 正常统计为 1，但 UI 中“跳过 0 条”和 corruptedRows 的关系不够清楚，建议后续改为 Skipped: 1 / Corrupted: 1。

- [x] Settings 中 ECDICT 与 Custom 导入错误状态不串线
  - 结果：基本通过
  - 问题：Custom 区域 guard 只显示在 Custom 区，但 ECDICT 成功导入后 Custom guard 残留，建议后续在 ECDICT 成功导入时清空 custom message。

- [x] npm.cmd run lint / build / v0.4:smoke 已通过
  - 结果：通过
  - 问题：仅有 Vite chunk size warning，不影响通过

### v0.4.2-r4 验收结论

- 结论：小型 ECDICT CSV 核心导入通过
- 是否建议打 tag：暂不打 tag
- 下一步：验证 Reader 查词命中 ECDICT；随后测试 ecdict.mini.csv 和完整 ecdict.csv 导入性能
- 备注：r4 修复 BOM 与 IndexedDB keyPath 问题；Settings UI 的成功/警告提示语义需要后续 polish。