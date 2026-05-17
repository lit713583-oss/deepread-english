# Alpha Test Notes

本文件用于记录 DeepRead English 在 Alpha 阶段的真实试用反馈。

不要记录任何 API Key、账号密码或隐私数据。

---

## 离线自然朗读方案调研

- **当前方案**：Browser Web Speech API (`window.speechSynthesis`)，免费、无 API Token 消耗，但自然度受系统/浏览器语音影响，无法保证朗读质量。
- **Future option: Piper TTS**：开源、可离线运行、自然度好，但需要本地二进制/本地服务/Electron/Tauri sidecar，不适合纯前端网页直接内嵌。
- **暂不接第三方云 TTS**：避免费用和隐私问题。
- **当前阶段建议**：保持 Web Speech API 作为基础朗读方案，未来若迁移到 Electron/Tauri 客户端可接入 Piper。

## v0.4.2-r9 Dictionary UX Bugfix Closeout

- **原因**：v0.4.2-r8 人工验收未通过。popover 仍有概率遮挡选词、ECDICT phonetic 字段污染（显示 /github.com/）、answer 等常见词查不到、句子操作条缺少朗读按钮、AI 缓存恢复不稳、同一词不同句子互相覆盖、Vocabulary Detail 分类显示错误。
- **处理**：
  - `resolveFloatingPosition` 增加碰撞检测：将 selection rect 加入 unsafe rects，候选位置必须不覆盖选词。
  - 新增 `isValidPhonetic` / `sanitizePhoneticDisplay`：过滤 URL、github.com、license 等非音标内容。`buildPatchFromEntry` 和 `buildWordLocalBundle` 全部走 sanitize。
  - 引入 `WordContext` 类型：同一词不同句子的 AI 解释不互相覆盖。`addWordEntry` 匹配 `sentenceId + selectedText` 合并 context。
  - `sentenceToolbarActions` 增加"朗读句子"按钮（Web Speech API）。
  - Vocabulary Detail 全面重写分类逻辑：`hasLocal`/`hasAi` 精确判断，纯本地不显示 AI 区，纯 AI 不显示伪本地，本地+AI 左右两栏无重复字段。
  - Vocabulary Detail topbar 改为标题栏样式（`vocab-detail-topbar`），返回按钮固定在 sticky topbar 中。

## v0.4.2-r11 Reader Overlay Hard Non-overlap, Dictionary Popover Readability, Vocabulary Detail Subheader and Grid Layout

- **原因**：v0.4.2-r10 人工验收未通过。sentence dock 和 term popover 仍互相干扰并遮挡正文；本地查词 popover 中 ECDICT 字段整段塞入，视觉难读（字面量 `\n`、大段粗体）；Vocabulary Detail topbar 像巨大白色长方形卡片；本地词典和 AI 语境没有稳定左右分栏。
- **处理**：
  - Reader overlay 硬避让：`resolveDockPosition` / `resolveFloatingPosition` 使用 6px 硬 padding + `intersectsAny` 严格碰撞检测。dock 禁止与 active sentence 任一行 rect 相交；popover 禁止与 selected term 任一行 rect 相交；两者互不重叠。打开 term popover 不触发 dock 重新定位到句子上。
  - 本地词典 popover 可读性：新增 `stripLiteralSlashN` / `splitDictionaryLines` / `normalizeDefinitionLines` / `getPrimaryMeaningCn` / `getPrimaryMeaningEn` 清洗函数。主释义卡只显示 1-2 行核心释义。中文释义、英文释义、英文定义分区显示。英文定义默认 3 条可展开。source URL 只在底部来源区。
  - Vocabulary Detail compact sticky subheader：去掉旧大白色长方形卡片（`vocab-detail-topbar` / `vocab-detail-sticky-header`），改为 `.vocab-detail-subheader`。无大圆角、无大阴影、背景 frosted、只保留底部 hairline、高度 56-72px。返回按钮 ghost pill、word 24-28px、actions 小尺寸 pill button。
  - Vocabulary Detail 左右分栏：桌面端 `hasLocal && hasAi` 时使用 `vocab-detail-grid`（1fr 1fr），左栏本地词典、右栏 AI 语境。纯本地全宽无 AI 区，纯 AI 全宽无本地区。
- **保留**：v0.4.2-r10 所有能力（sentence dock positioning、ECDICT 查词、多 context、AI 缓存恢复、sentence speech 等）均保留。

## v0.4.2-r7 Dictionary UX Stabilization

- **原因**：v0.4.2-r6 人工验收核心功能通过，但 Dictionary UX 有明显问题：AI 语境解释覆盖/替代本地查词卡；Vocabulary Detail 顶部信息滚动消失、右侧 Metadata/Actions 卡片笨重；没有 AI 语境解释的词条仍然显示空 AI 区域。
- **处理**：
  - Reader `TermExplanationPopover` 重写为 tab 结构（Local / AI tabs），`LocalDictionaryContent` + `AiContextContent` 组件分离。`handleExplainTerm` 改 in-place 更新，不再替换 popover。
  - `handleAddTerm` 根据 activeTab 区分 sourceType（local_dictionary / ai_context）。
  - VocabularyDetail 新增 `vocab-detail-sticky-header`：word / phonetic / badges / actions 横向排列，sticky 悬浮。去掉右侧 Metadata / Actions 大卡片 sidebar。
  - VocabularyDetail 两栏布局：同时有本地和 AI 时 `lg:grid-cols-2`；只有本地/只有 AI/都没有时独立全宽显示，`hasAi` flag guard 确保无 AI 不显示空区域。
  - VocabularyDetail + Vocabulary 列表 source badge 统一：ECDICT / Built-in / Imported / AI 语境 / Manual，支持双 badge。
- **保留**：v0.4.2-r6 所有能力（async ECDICT lookup、auto-open local lookup、Vocabulary sourceType、normalizeTerm、空状态 debug 等）。

## v0.4.2-r6 Dictionary Lookup Reliability + One-Step Term Lookup + Vocabulary Source Split

- **原因**：v0.4.2-r5 人工验收通过，但测试发现 ECDICT 查词覆盖率严重不足：完整 ECDICT 已导入 77 万+ 词条，但 Reader 中查 `climate`、`evidence`、`significant`、`conservationists`、`butterflies` 等词均查不出来（只有 `studies`、`changing` 等碰巧命中 built-in 词典的词能查到）。根因是本地查词走 sync 路径（`lookupDictionarySync`），而 ECDICT IndexedDB 是 async provider，`lookupSync` 返回 null，导致 ECDICT 从未被查询。此外，用户选词流程太繁琐（需激活句子→选词→点按钮），Vocabulary 也没有区分本地词典生词和 AI 语境生词。
- **处理**：
  - `handleLocalLookupTerm` 改用 async `lookupLocalTermDetailedAsync` → `lookupDictionary`（包含 ECDICT async provider）。
  - Reader 中 `handleTermPointerUp` / `handleTermDoubleClick` / window mouseup 在 active sentence 内选词后自动调用 `handleLocalLookupTerm()`，不再需要手动点按钮。使用 `autoOpenLocalLookupRef` + `setTimeout(0)` 确保 state 已落定。`closeTermPopover` 重置该 flag。
  - `normalizeTerm` 增强：curly quotes (`""` `''`) → 直引号，smart apostrophe → 直撇号，en/em dash → hyphen，strip 标点更全面。
  - `WordEntry` 新增 `sourceType`（`local_dictionary` / `ai_context` / `manual` / `imported`）、`dictionaryProvider`、`aiContextMetadata` 字段。
  - `storage.addWordEntry` 改为 async，使用 `getVocabularyPatchFromLocalDictionaryAsync`（包含 ECDICT），自动设置 `sourceType` 和 `dictionaryProvider`。
  - Vocabulary 列表显示 source badge（ECDICT / Built-in / Imported / AI 语境 / Manual）；AI 语境词条显示 source sentence 摘要。
  - `formatLocalDictionaryEntry` 空状态增加 debug 信息（query / normalized / tried / provider）。
  - 新增 `lookupLocalTermDetailedAsync`、`getVocabularyPatchFromLocalDictionaryAsync`、`buildPatchFromEntry`。
- **保留**：v0.4.2-r5 ECDICT import status polish、v0.4.2-r4 BOM/KeyPath、v0.4.2-r3 导入入口隔离等所有能力。

## v0.4.2-r5 ECDICT Import Status Polish

- **原因**：v0.4.2-r4 人工验收通过核心导入功能，但指出 Settings UI 的成功/警告提示语义问题：ECDICT 导入成功显示为红色错误框；#NAME? 污染行与成功信息混在一起；skippedRows 与 corruptedRows 关系不清楚；ECDICT 成功导入后 Custom guard 残留；meta 卡片信息层级不够清晰。
- **处理**：
  - 成功/警告/错误状态分离：ECDICT 导入成功使用绿色 `message-success`，corrupted rows 使用琥珀色 `message-warning`，真正错误使用红色 `message-error`。
  - #NAME? 污染行独立警告：corrupted rows 在成功消息下方单独显示为 amber 警告，不再混入成功文本或显示为红色错误。
  - Skipped 统计包含 corrupted：UI 展示层 `Skipped = skippedRows + corruptedRows`，`Corrupted` 单独显示。
  - ECDICT 成功导入清空 Custom guard：`handleImportEcdictCsv` 成功后重置 `customDictionaryMessage`，清除 Custom 区域残留的 "检测到这像是 ECDICT CSV" 提示。
  - ECDICT meta 卡片优化：更清晰的层级（Header / Stats / Warning），amber 警告代替红色错误，底部说明大型 ECDICT 数据不随普通 Backup 导出。
  - 新增 `message-warning` CSS 类：用于 amber 风格警告消息。
- **保留**：v0.4.2-r4 的 BOM 处理、KeyPath 校验、原子导入、错误翻译等所有能力均保留。

## v0.4.2-r4 ECDICT BOM and IndexedDB KeyPath Fix

- **原因**：v0.4.2-r3 人工验收失败。导入小型 ecdict-test.csv 时报 `Failed to execute 'put' on 'IDBObjectStore': Evaluating the object store's key path did not yield a value.` 错误。
- **根因分析**：CSV header 第一列带 UTF-8 BOM (`﻿word` 而非 `word`)，导致 `row.word` 为 undefined → `normalizedWord` 为空 → 写入 IndexedDB entries store 时缺少 keyPath 字段。Alias 对象使用 `alias`/`word` 键名而非 `normalizedAlias`/`normalizedWord`，写入 aliases store 时同样缺少 keyPath。
- **处理**：
  - `ecdictParser.ts` 新增 `normalizeCsvHeaderKey` 函数，去掉 header key 开头的 BOM 字符，PapaParse 使用 `transformHeader` 选项。
  - `parseEcdictCsvRow` 增加 `normalizedWord` 非空校验，为空或 `#name?` 时返回 null。
  - `parseEcdictExchange` 增加 `isValidEcdictWord` 过滤，排除空字符串、`#NAME?` 等。
  - Alias 收集使用 `normalizedAlias` / `normalizedWord` 键名，增加非空和 `#name?` 校验。
  - `indexedDbDictionary.ts` 中 `upsertDictionaryEntriesBatch` 写入前过滤无 `normalizedWord` 条目。`upsertAliasBatch` 写入前过滤无 `normalizedAlias` / `normalizedWord` 条目，接受 `normalizedAlias`/`normalizedWord` 键名。
  - `importEcdictCsv` 开始时先 `clearIndexedDictionary()`，仅在全量成功后写 meta，失败不留下半坏状态。
  - `Settings.tsx` header 验证增加 BOM 剥离；catch 中翻译原始 IDB `put` 错误为可读中文。
- **保留**：v0.4.2-r3 导入入口隔离、v0.4.2-r2 IndexedDB storage / ECDICT import / Dictionary Provider Layer。

## v0.4.2-r3 Dictionary Import Button Wiring Fix

- **原因**：v0.4.2-r2 人工验收失败。Custom import 按钮点着没反应；ECDICT guard 提示出现在 ECDICT 区域而非 Custom 区域；两个导入入口共用 `dictionaryImportMessage` / `fileInputRef` / `handleDictionaryImport` 等状态导致串线。
- **处理**：完全隔离两个导入入口：各自的 file input ref、button handler、import handler、loading state、progress state、error state、success state。ECDICT guard 只在 Custom 区域显示。
- **保留**：v0.4.2-r2 的所有能力均保留。

## v0.4.2-r2 ECDICT Import Reliability + UX Guard

- **原因**：v0.4.2 验收发现导入 ECDICT CSV 后页面闪一下，然后显示”未导入 ECDICT 词典”，说明导入流程不可靠。
- **处理**：
  - 修复按钮 `type=”button”` 防止表单 submit 导致页面刷新。
  - 强化 `importEcdictCsv` Promise 和错误处理，确保 IndexedDB 写入完成后才 resolve。
  - 增加验证：如果导入 0 条则 reject 并显示明确错误信息。
  - 普通 Dictionary Import 检测 ECDICT headers 并阻止误导入，提示用户使用上方 ECDICT 区域。
  - UI 布局优化：ECDICT 区域上移，普通 Dictionary Import 改名为 “Custom Small Dictionary Import”。
- **保留**：v0.4.2 的所有能力（IndexedDB storage、ECDICT CSV import、Dictionary Provider Layer、Vocabulary/Review reuse、Backup strategy）均保留。
- **待观察**：实际导入大型 ECDICT CSV（77 万+ 词条）时的性能和内存占用。

## v0.4.1-r8-fix Dictionary Popover Manual Position Lock

- **原因**：r8 验收发现本地查词 popover 在用户 resize 放大后，滚动正文时会跳到页面正中间。
- **处理**：彻底冻结本地查词 popover 位置逻辑。对于 `source === 'local'` 的 popover，无论是否手动拖拽，滚动时只执行 safe-area clamp，不再重新计算位置。增加 `forceRecalc` 参数，仅在点击“重置位置”时才允许重新锚定到选词。
- **保留**：r8 的文章切换守卫、导入入口、r7 的 contentHash 去重、r6 的 safe area、r5 的 resize 记忆、r2 lemma lookup、Dictionary Provider Layer。
- **待观察**：AI 语境解释 popover 的跟随性是否受到影响（本轮未修改 AI popover 逻辑）。

## v0.4.1-r8 Freeze Local Popover + Progress Guard + Import CTA

- **原因**：r7 验收发现本地查词 popover 仍有概率左右乱跳；切换文章时进度条会回跳；Reader 页面缺少导入入口。
- **处理**：彻底冻结本地查词 popover 位置，打开后仅做 safe-area clamp。引入 `switchingArticleRef` 守卫，在切换文章及滚动恢复期间暂停进度写入。在左侧栏 Header 增加 FilePlus 导入按钮。
- **保留**：r7 的 contentHash 去重、r6 的 safe area、r5 的 resize 记忆、r2 lemma lookup、Dictionary Provider Layer。
- **待观察**：快速切换文章时进度写入的延迟是否导致用户感知到“保存慢”；Popover 冻结后在极小窗口下的可用性。

## v0.4.1-r7 Floating Layer Stability + Duplicate Article Fix

- **原因**：r6 人工验收发现句子 action dock 在锚点移出屏幕后会跳到右下角，本地查词 popover 滚动时左右乱跳；同时同标题同内容文章重复出现并共享进度。
- **处理**：优化 `resolveFloatingPosition` 引入 `lastStablePosition`，确保锚点不可见时 Dock 停在安全边界而非右下角。Popover 增加手动拖拽保护，拖拽后只做 clamp 不再追随选词。
- **去重逻辑**：为 `Document` 增加 `contentHash` 字段，导入时校验同标题同内容哈希，若存在则直接打开旧文章。所有进度与笔记严格基于 `article.id` 隔离。
- **保留**：r6 的 safe area 计算、r5 的 resize 记忆、r4 Reader chrome flatten、r2 lemma lookup、Dictionary Provider Layer。
- **待观察**：极长文章在不同缩放比例下 lastStablePosition 的跟随平滑度；contentHash 算法在处理超大文本时的性能表现。

## v0.4.1-r6 Floating Layer Safe Positioning + Article Identity by ID

- **原因**：r5 人工验收发现句子 action dock 和本地查词 popover 在滚动或选区靠近顶部时会跳到页面最顶端，遮挡顶栏和文章标题；同时同标题文章被错误识别为同一篇。
- **处理**：建立统一的浮动层定位 helper (`src/lib/floatingPosition.ts`)，使用 `position: fixed` 和 viewport 坐标，通过读取 `[data-app-topbar]`、`[data-reader-article-heading]` 等 data attributes 计算安全边界 (safe area)；所有浮动层必须避开受保护的 chrome 区域。
- **身份修复**：彻底检查并统一文章身份逻辑，确保所有操作（切换、进度、删除、URL）严格基于 `article.id`；导入同标题文章时生成不同 UUID，不再按 title 合并或覆盖。
- **保留**：r5 的 popover resize 记忆、r4 Reader chrome flatten、r3 article switching stability、r2 lemma lookup、Dictionary Provider Layer、importedDictionary 优先、本地查词不调用 AI。
- **待观察**：极窄窗口下 safeTop 的计算是否过于保守；手动拖拽后在不同屏幕分辨率下的 clamp 表现。

## v0.4.1-r5 Dictionary Popover Safe Position + Size Memory + Compact UI

- **原因**：r4 人工验收发现本地查词 popover 在 Reader 滚动时会被夹到页面顶端，遮住全局 topbar 与 Reader sticky heading；resize 后重新打开也没有记住尺寸；视觉仍偏重。
- **处理**：popover 定位继续使用 viewport fixed，并用 `getBoundingClientRect()` + 明确 chrome data attributes 计算 safe top/left/right/bottom；未拖拽时可重锚但必须 clamp，拖拽或 resize 后只夹紧当前位置。
- **尺寸**：本地查词尺寸独立写入 `deepread.dictionaryPopoverPrefs`，关闭、换词、刷新后沿用；AI 语境解释尺寸仍走独立 session 逻辑。
- **UX**：本地查词改成更紧凑的 quick lookup card：context 默认 1 行、definition 减重、usage sections 轻量化、例句默认 1 条、source / attribution 弱化。
- **保留**：r4 Reader chrome flatten、r3 article switching stability、r2 lemma lookup、Dictionary Provider Layer、importedDictionary 优先、本地查词不调用 AI、AI 手动触发、删除当前文章安全逻辑。
- **待观察**：不同字体/密度与极窄窗口下 safeTop 是否过于保守；长 attribution 在底部弱化后是否仍足够可追溯。

## v0.4.0 Alpha Stabilization（本轮）

- **目标**：主链路「导入 → 文档库 → Reader → 进度 → Dashboard」可连续使用；减少对小浮窗的无限打磨依赖。
- **风险**：`readingTimeMinutes` 为分钟级粗略累计；滚动推断「当前句」为启发式，极端版式下可能与主观阅读位置略有偏差。
- **待观察**：Markdown 正文在 Reader 中仍按纯文本分句；大文章下滚动监听与防抖写入的性能；`touchArticleLastOpened` 与列表 `setArticles` 是否带来多余重渲染感。

## v0.4.1-r4 Reader Chrome Flatten + Dictionary Popover Resize

- **原因**：r3 文章切换已稳定，但人工验收指出 Reader 固定 chrome 仍像一组浮动卡片；本地查词可移动但不可 resize，遮挡正文时不够可控。
- **处理**：左栏 Articles、中央 article heading、右栏 Reader Tools 均改为 sticky chrome header，采用极浅背景、底部 hairline 与紧凑间距；内容区域在 header 下滚动。
- **Popover**：本地查词恢复 resize handle，使用 local lookup 自己的默认尺寸与 min/max 约束；拖拽移动和 resize 都设为 manual，滚动只做 viewport clamp。
- **保留**：r3 article switching / URL guard / stale debounce guard、r2 lemma lookup、Dictionary Provider Layer、importedDictionary 优先、本地查词不调用 AI。
- **待观察**：不同全局字体/密度设置下三栏 sticky header 高度；窄窗口下 local lookup resize 后 footer 按钮换行是否仍舒适。

## v0.4.1-r3 Reader Article Switching + Dictionary Popover UX

- **原因**：r2 人工验收发现两个阻断问题：左侧 Articles 点击后会被旧 URL / lastOpenedAt / progress restore 组合拉回旧文章或出现跳动；本地查词 popover 变得过大、过重、像字段调试面板。
- **处理**：Reader 点击文章时同步 `selectedDocId` 与 `/reader?doc=<id>`，用 pending URL guard 防止旧 `doc` effect 回切；切换时清理选词、term popover、dock、note draft 与 progress debounce；progress 保存落地前校验当前 article id。
- **UX**：本地查词与 AI 语境解释拆分视觉策略。Local lookup 默认紧凑学习卡，不显示 resize handle；AI popover 继续保留大尺寸、拖拽与 resize。
- **保留**：v0.4.0 Library / Import / Reading Progress / Dashboard、v0.4.1 Dictionary Provider Layer、importedDictionary 优先、本地查词不调用 AI、AI 手动触发、r2 lemma lookup、Vocabulary / Review / Backup / Settings 兼容。
- **待观察**：极窄窗口下 local lookup 卡片的可读性；超长导入测试句的 context 展开体验；Reader session 内左侧列表不即时按 lastOpenedAt 重排是否符合用户预期。

## v0.4.1-r2 Reader Sticky Header + Lemma Fix + Dictionary Popover Polish

- **价值**：解决人工验收中影响日常阅读的 3 个小痛点：滚动时看不到当前标题/进度、常见词形如 `studies` 无法命中、查词 popover 层级不清。
- **范围**：仅做 Reader header、保守 lemma 候选、local lookup card 展示；不改变 Dictionary Provider Layer、imported 优先、本地查词不调用 AI、AI 语境解释手动触发等原则。
- **待观察**：sticky header 在极窄窗口和不同字体/行距下的高度；lemma 规则是否仍足够保守；导入词库字段质量较差时卡片展示是否需要更强清洗。

## v0.4.1 Dictionary Provider Layer + Importable Dictionary

- **价值**：把“查词 / 生词本 / Review / AI 语境解释”拆开。本地查词先用 imported / built-in provider，不烧 token；AI 成为语境补充，而不是所有词义的唯一来源。
- **范围**：仅做前端本地词典层、轻量自建词库、JSON/CSV 导入、Vocabulary / Review 展示复用；不接在线词典、不爬商业词典、不新增后端。
- **限制**：内置词库是学习骨架，不是完整商业词典；词形还原是保守规则，复杂派生词、专有名词、跨句短语仍可能未命中。
- **授权计划**：用户导入词库需要自行确认授权；`source` / `license` / `attribution` 会随 imported entry 保留。后续若接在线 provider，也必须是可授权、可配置、可关闭的来源。
- **后续扩展**：可继续做 Review SRS、TTS 听读或 IELTS Lab；词典方向可增加去重编辑、导入预览、provider enable/disable、公开授权词表适配器。

---

## Day 1

### 测试内容
- 导入英文文章
- 点击句子进行 AI 精读
- 保存句子到 Sentence Bank
- 选择句中单词/词组进行解释
- 加入生词
- 使用 Review 复习
- 测试 dark mode

### Bug
- 显示设置里的调整无法实现
- 句子翻译没有保存
- dark mode 只有阅读中文章部分生效
- 标亮时可读性较差

### 不顺手的地方
- 句子无法在文章中看到已保存的 AI 解析
- 目前只有鼠标滑动选中句子后才能 AI 解析，不够方便
- AI 解析展示没有 Markdown 渲染后的排版，不够美观
- Reader 三栏无法自由拖拽大小
- UI 审美还不够，希望接近 Apple 风格，安静、克制、清晰

### 想加的功能
- 自动断句
- 鼠标 hover 到句子时高亮
- 点击句子后，如果已经保存过 AI 解析，右侧直接显示旧解析
- 选中句中单词或词组后，可以查词、AI 解释、加入生词
- 生词解释可以引入词典，也可以选择 AI 解释该词在当前句中的意思

### 价值判断
- AI 精读是核心价值，但不能像聊天回复
- 更像《听阅》那样的结构化精读卡片会更好
- Reader 体验比新功能更重要

---

## v0.3.9-r10 测试笔记（Popover 尺寸 / 手动位 / Resize + 全局显示 + Settings 重做 + Save 语义）

- **原因**：r9 验收项：popover 偏小且滚动后位置被重算、dock 点击区过紧、Settings 缺全局字号与页面规范、各「保存」语义混淆。
- **范围**：仅前端；`deepread.readerSettings` 增加/沿用 `globalFontSize`、`interfaceDensity`、`pageMargin` 的 DOM 应用（`html[data-app-*]`）；AI 语境卡片 `sessionStorage` 记住本轮调整后的宽高；不打 tag。

### 待你验收

- **Popover**：默认宽约 420–560px clamp、高约至 `72vh` 且不超过 `viewport - 80px`；header/footer 固定、正文区滚动；右下角 resize；拖拽后滚动正文/右栏/**Layout `main`（含 `window` scroll capture）**/window resize 仅做 viewport 夹紧、不回到词侧；「重置位置」恢复自动锚点、保留尺寸；关 popover / 换句 / 换词清空手动位。
- **Dock**：按钮高度约 34–38px、分区 **本句 / 选词**；**保存到句子库 / 已在句子库**、**加入生词本 / 已在生词本** 状态与主操作区分清晰。
- **Settings**：与常规页同宽 `PageShell`；标题组合图标；分组卡片；Display 与 Reading & AI 变更立即写入本地；「保存 AI 设置」/「清除 AI 设置」仅服务 Provider；About 含 Storage 说明。
- **Close Reading 底部**：**已自动保存 / 已更新句子库 / 手动编辑**；未入库次要按钮 **「保存到句子库」**；已入库 **「已在句子库」** 状态条（去掉与已自动保存重复的「已写入句子库」chip）。
- **Vocabulary 详情**：**标为已掌握 / 标为学习中 / 标记需复习 / 删除词条** 中文操作标签。

## v0.3.9-r10-fix：AI 精读开场白清理

- **现象**：部分模型在 Close Reading 正文前输出「好的，我们开始分析这个句子。」等对话式开场，无学习价值且污染句子库。
- **处理**：`src/lib/analysisSanitizer.ts` 的 `sanitizeAnalysisContent` 仅剥离开头最多 5 行、且匹配寒暄规则的非正式行；遇 `【…】`、`##`、编号小节等正式标题即停止；若剥完为空则回退原文。Reader 保存链路、`storage.normalizeSentenceNote` 读库展示与 `analyzeSentence` / IELTS Coach prompt 约束同步收紧。

---

## v0.3.9-r9 测试笔记（Popover Close + IPA + Collapsed Reading + Sidebar + Markdown）

- **原因**：v0.3.9-r8 人工验收仍有问题（dock 点击不关 popover、音标多为「暂无」、Close Reading 默认过密、Articles 收起验收项、Coach 区 raw `**`）。
- **范围**：仅前端交互与展示；不新增后端、不打 tag；保留 term range、`deepread.termAnnotations`、仿写历史、IELTS Coach、direct parser。

### 待你验收

- popover：`pointerup` 在 dock / 句面 / 右栏 / 空白关闭；popover 内不关闭；Esc 顺序不变；dock 按钮仍有正常点击反馈。
- 音标：新解释与旧 annotation（explanation 内含 IPA）均能显示；无则「暂无音标」。
- Close Reading：默认一级全收起；手动展开本会话保持；换句收起。
- Articles：收起 / 展开与 `readerLeftSidebarCollapsed`；展开后宽度与拖拽仍可用。
- Markdown：Coach / 仿写 / 雅思分块等处无裸露 `**标签**`。

---

## v0.3.9-r8 测试笔记（Term Popover Position + Phonetics + Writing History + IELTS Coach Mode）

- **原因**：v0.3.9-r7 人工验收仍有问题（term popover 位置不可控、缺音标、仿写批改无历史、缺专业读写迁移模式）。
- **范围**：只修当前验收失败点并新增 IELTS Reading-to-Writing Coach；不新增后端、不打 tag。

### 本轮修复点

- Term Explanation Popover 默认靠近 selected term，并避开选区与 dock；header 支持拖拽，提供重置位置按钮，位置夹紧在 viewport 内。
- Popover 增加 phonetic / IPA / pronunciation 展示；保存 annotation 时一并写入音标，刷新后复用。
- 仿写批改历史按 `articleId + sentenceId + sectionTitle` 聚合；支持打开历史批改、复制、删除单条、confirm 清空当前题历史。
- 新增 `ielts_reading_writing_coach` 模式，Settings 与 Reader Purpose 均可选择“雅思读写迁移”；AI 生成使用完整 IELTS 读写迁移教练 prompt。

### 剩余观察

- Popover 自动定位在极窄窗口与很长 selected term 下是否仍需更强的居中兜底。
- AI 内容中音标解析是启发式规则，非标准格式可能只能显示“暂无音标”。
- 仿写历史目前仍是 localStorage；后续若做多端同步再考虑迁移。
- Vite build 仍有 chunk size warning，不影响本轮验收。

### 待你验收

- Term popover 是否真的贴近选区、可拖拽、可重置，且点击关闭逻辑符合预期。
- 音标来源优先级是否满足真实词条使用。
- 仿写历史是否足够轻，不挤占 Close Reading 主体。
- 雅思读写迁移模式输出是否符合教学结构，并能被 direct parser 分层。

---

## v0.3.9-r7 测试笔记（Selection Reset + Term Popover + Writing Practice Review）

- **原因**：v0.3.9-r6 人工验收仍未通过（点击正文空白不取消 active sentence、AI 查词结果占右栏、dock 偏厚、仿写区不是练习闭环）。
- **范围**：只修 Reader 状态取消、term explanation popover、dock 视觉减重、仿写批改；不新增后端、不打 tag。

### 本轮修复点

- Reader 阅读区空白点击会清 selected term、关闭 term popover / term actions、取消 active sentence 并隐藏 dock。
- Esc 改成逐层处理：term popover → selected term → active sentence。
- AI 语境解释结果改为独立 floating popover，右侧 Close Reading 保持句子级内容；缓存命中直接复用。
- Dock 保留 r6 定位逻辑，只降低高度、内边距、阴影和按钮重量。
- “轮到你仿写”加入 textarea、草稿持久化、AI 批改、独立批改 popover，结果写入 `deepread.writingPracticeReviews`。

### 剩余观察

- Term popover 在极窄窗口下是否需要进一步改成完全居中 modal。
- 仿写模板提取是启发式规则，非标准讲义可能只显示默认任务提示。
- Vite build 仍有 chunk size warning，不影响本轮验收。

### 待你验收

- 空白点击与 Esc 是否符合“逐层退出”的肌肉记忆。
- AI 查词是否确实不再污染右侧 Close Reading。
- 仿写批改结果质量与弹窗阅读体验。

---

## v0.3.9-r6 测试笔记（Reader UX + Term Annotation + Direct Parser Rescue）

- **原因**：v0.3.9-r5 人工验收仍未通过（dock 视觉弱、AI 语境查词无法形成正文持久标注与复用、Close Reading 原始中文稿保存后仍可能单层）。
- **范围**：集中修复 Reader dock、term annotation 缓存 / 标注 / 复用、Close Reading direct parser；顺带确认 Vocabulary 详情跳转与 Dashboard 顶部对齐。

### 本轮修复点

- Reader dock 改为更明确的独立 action dock，Sentence Actions / Term Actions 分区；term chip 截断；空白点击关闭 term 层；Esc 先清 term 再清句子。
- 新增 `TermAnnotation` 与 `deepread.termAnnotations`；AI 语境解释成功后按 article + sentence + range 保存；正文显示淡紫 saved annotation；再次点击直接打开旧解释。
- Close Reading 新增 direct parser pipeline，不要求先点「规范化为 Markdown」；原始【原句】【1. 句子主干】等中文精读文本保存后应直接多模块展示。
- Vocabulary 主区域 / 查看详情路由、展开 / 删除 / 状态防误跳；详情页音标优先级与“暂无音标”。
- Dashboard 顶部改为统一 overview，减少孤立 Hero 卡感。

### 剩余观察

- 多个 annotation 与重点 / 笔记重叠时，视觉层级是否足够清楚。
- 极长中文讲义标题、非标准标题或混合编号是否仍会落入「其他」。
- Vite build 仍有 chunk size warning，当前不影响构建结果。

### 待你验收

- AI 解释是否真正不重复请求，可通过网络面板或 API 消耗观察。
- 直接粘贴原始中文精读文本后的模块归类是否符合教学习惯。
- Dashboard overview 在常用窗口宽度下是否仍自然。

---

## v0.3.9-r5 测试笔记（Dock 视觉 + 直接解析 + Vocabulary 路由 + Dashboard）

- **原因**：v0.3.9-r4 人工验收仍未通过（停靠栏视觉偏厚重、原始【】讲义保存后右侧仍单分层、词条详情路由未生效、Dashboard Hero 仍像孤立标题）。
- **范围**：仅前端；不打 tag；保留 r4 合并停靠栏交互、字符 range 划词、mouseup 保留选区、Sentence Bank 与 Purpose / Depth / Version、Review / Vocabulary 数据兼容。

### 待你验收

- Reader 合并停靠栏：轻 frosted glass、分区清晰、按钮 pill 中性色；**不**挡字、不压 active sentence、不恢复贴词条或底部大浮窗。
- Close Reading：编辑区**直接粘贴**含【原句】…【9. 轮到你仿写】的原始文本，**保存且不点**「规范化为 Markdown」，右侧须多模块、顺序与内容完整。
- Vocabulary：卡片主体与「查看详情」进入 `/vocabulary/:id`；「展开」与删除/状态不误跳转；详情空态与返回列表。
- Dashboard：`dashboard-page` 统一 max-width，Hero 与 Stats / Featured / Recent 左缘与 View All 对齐一致。

---

## v0.3.9-r4 测试笔记（验收失败项继续修复）

- **原因**：v0.3.9-r3 仍未通过（划词条仍易挡字、Close Reading 仍依赖「先排版」心智、缺词条详情页、Dashboard 标题区突兀）。
- **范围**：仅前端；不打 tag；保留 r2 复盘、r3 音标与 Markdown 行为。

### 待你验收

- 句锚 **合并停靠栏** 是否稳定不挡字；原始【1.…】讲义粘贴即分层；`/vocabulary/:id`；Dashboard Hero。

---

## v0.3.9-r3 测试笔记（验收失败项继续修复）

- **原因**：v0.3.9-r2 人工验收仍未通过（多行划词条遮挡、Close Reading 模块内仍偏平、Vocabulary 缺音标、Dashboard 对齐）。
- **范围**：仅前端展示与布局；不新增后端；不打 tag；保留 r2 的 Review 复盘与 Vocabulary / Review Markdown 行为。

### 待你验收

- 多行划词工具条是否完全不压字；Close Reading 二级视觉与加粗层级；生词音标行；首页网格与 header 对齐。

---

## v0.3.9-r2 测试笔记（验收失败项修复）

- **原因**：v0.3.9 人工验收未通过（划词条遮挡选区、讲义一级模块与期望不一致、Vocabulary/Review 答案区缺 Markdown、Review 缺轻量复盘）。
- **范围**：仍仅前端；不改后端、不改句子/生词存储 schema；复盘统计仅内存 state。

### 待你验收

- 划词条间隙与翻面、与句子条分离、pointer-events 行为。
- 讲义九段标题分组是否与产品说明一致。
- Review 滚动与 Markdown、复盘按钮与统计是否正确。

---

## v0.3.9 测试笔记（为何本轮动 UI）

- **动机**：v0.3.8 后 formatter 保序正确，但右侧仍「一节一大 accordion」，层级感弱；划词条与句子条叠在一起难以区分；生词页折叠摘要像 raw markdown；复习中心统计块笨重。
- **本轮范围**：仅前端展示与布局；不改存储结构、不改 AI 请求体、不新增后端。

### 测试内容

- （模块级 Close Reading / 双浮动条 / Vocabulary 摘要 / Review 统计与答题区）

### Bug

- 

### 不顺手的地方

- 

### 想加的功能

- 

---

## v0.3.8 测试笔记（模板）

### 测试内容

- （Purpose / Depth / 一键排版 / 保序 / 清空）

### Bug

- 

### 不顺手的地方

- 

### 想加的功能

- 

---

## v0.2.1 Reader AI / 交互修复测试

### 已修复
- 翻译可以保存并复用
- 句内单词/词组可以选择
- AI 输出改为结构化 Markdown 精读卡片
- dark mode 全局生效
- hover / active / 已保存标记的可读性改善
- W 快捷键可以解释选中词/词组
- V 快捷键可以加入生词

### 仍需观察
- AI 精读质量是否稳定
- AI 是否还会输出“当然可以”“下面是分析”等聊天式语言
- 词义解释是否足够准确
- Markdown 卡片是否适合长时间阅读
- 句子自动断句是否会误切
- 快捷键是否顺手
- dark mode 下所有页面是否都舒服

### 新发现的问题
- 

### 下一步优先做
- 词典 / AI 查词卡片强化
- Reader 视觉统一
- 句子库和复习体验优化
- TTS 听读
- PDF 导入

## v0.2.2 Vocabulary / 查词 / 省 token 测试

### 已修复
- 选中词/词组不会自动调用 API
- W 快捷键不会长按重复触发
- 本地查词不消耗 token
- AI 语境解释需要用户明确点击
- AI 解释会保存到 Vocabulary
- Vocabulary 可以打开单词/短语详情
- 翻译支持 AI / Local 模式
- Local 翻译模式只做词义辅助
- Reader 高亮状态可读性改善

### 仍需观察
- 本地词典词条是否太少
- AI 词义解释质量是否稳定
- Vocabulary 详情页是否好用
- Local 翻译模式是否有价值
- 快捷键是否符合直觉
- hover / active 视觉是否还需要美化

### 新发现的问题
- 

## Day 2 / v0.2.4 Planning

### Bug
- Vocabulary 详情里的 Markdown 没有完整渲染
- Review Center 的生词复习“显示答案”部分没有 Markdown 渲染

### 新功能需求
- Reader 加入笔记功能
- 支持对句中的单词 / 词组进行主动标粗
- 交互方式：鼠标选中 + 快捷键 / 点击工具按钮

### UI / 设计需求
- 进一步优化 UI，做成更接近 Apple 风格的极简学习工作台
- 需要生成并统一以下组件风格：
  - 顶部导航栏
  - 内容卡片
  - 按钮
  - 标签页
- 技术：React TSX + Tailwind CSS
- 风格要求：
  - 遵循 iOS 设计规范
  - 16px 柔圆角 / squircle 风格
  - 磨砂毛玻璃
  - 低饱和莫兰迪配色
  - 黑白灰为主
  - 超大留白
  - 极简、无多余装饰
  - 卡片式、网格对齐、界面干净空旷

### 下一轮目标
- 修复 Markdown 渲染缺失
- Reader 增加“笔记 + 标粗”能力
- 建立统一 Apple 风格视觉组件系统

## v0.2.8 Layout / Collections / Review Filters 测试

### 已完成
- 新增统一页面布局组件
- 非 Reader 页面统一内容宽度和标题区
- Vocabulary 改为默认折叠卡片
- Sentence Bank 改为默认折叠卡片
- Review Center 增加内容类型、状态、排序筛选
- Review 兼容旧状态数据
- 状态扩展为 learning / mastered / needs_review / ignored / new

### 验收重点
- 页面边缘留白是否一致
- Vocabulary 默认折叠是否更利于扫描
- Sentence Bank 默认折叠是否更清爽
- Review 筛选是否稳定
- 旧数据是否兼容
- light / dark 下页面是否统一

### 新发现的问题
- 

## v0.2.9 Dictionary System 测试

### 已完成
- 本地词典结构升级
- 增加 30+ 学术 / 阅读高频词
- 支持简单 lemma 词形还原
- Reader Term Tools 分为本地词典、AI 语境解释、保存生词
- Vocabulary 折叠卡片显示更多学习字段
- Review 生词答案更像学习卡片

### 验收重点
- 本地查词是否准确
- lemma 命中是否自然
- 旧 vocabulary 数据是否兼容
- AI 解释是否不会自动烧 token
- Review 答案是否更有学习价值

### 新发现的问题
- 

## v0.3.0 Close Reading Engine 测试

### 已完成
- AI 精读 prompt 升级为强约束深度精读
- 增加 concise / standard / detailed / exam 详细度
- AI 精读带前一句、后一句、段落和文章标题上下文
- 增加本地预处理信息：词数、句数、关键词、本地词典命中、复杂标点
- temperature 降低到 0.2
- max_tokens 提高到 4096
- 已保存旧精读支持重新生成并确认覆盖
- Markdown 表格支持更长内容横向滚动

### 验收重点
- detailed 是否足够细
- exam 是否有考试同义替换与定位分析
- 输出是否不再像聊天回复
- 是否仍然适合右侧精读卡片阅读
- token 成本和生成速度是否可接受
- 长内容在 Sentence Bank / Review 中是否显示正常

### 新发现的问题
- 

## v0.3.1 Close Reading QA / Cost Control 测试

### 已完成
- Reader 显示当前精读模式
- Detailed 首次确认后记住
- Exam 每次生成前确认
- AI 精读生成中可取消
- 失败后可重试
- 精读 section 可单独折叠
- 支持全部展开 / 全部收起
- SentenceNote 记录 detailLevel / generatedAt / model / provider
- Sentence Bank 显示分析 metadata
- Settings 增加精读模式说明
- Reader 增加 Quality checklist

### 验收重点
- 取消生成是否稳定
- 重试是否复用上一次上下文
- exam 模式确认是否合理
- 长精读内容折叠是否好用
- 记录 metadata 后旧数据是否兼容
- 成本提示是否足够清楚

### 新发现的问题
- 

## v0.4.2-r30 Stepwise Ultra-Deep Close Reading（超深度分步精读）

- **原因**：当前 full 深度一大 prompt 一次性输出所有精读内容时，结构不稳定、意群缺失、分析层级不清。
- **处理**：
  - 新增 `stepwise` OutputDepth 选项（超深度分步精读 / token 最高）。
  - 分 4 步独立生成：①句子主干 JSON（复用现有 API）②意群+核心意思+语法拆解 ③雅思阅读+同义替换 ④写作迁移+模板+仿写。
  - 每个模块独立 prompt，失败不阻塞其他模块。
  - 意群拆分新增卡片式 UI：英文片段 / 中文意思 / 功能 / 阅读提示 / 逻辑关系。
  - 分步精读进度条显示各模块状态（绿/黄/红圆点 + 重试按钮）。
  - 其他 depth（quick/standard/deep/full）保持不变。
- **保留**：所有现有 depth 模式行为不变；所有现有 Section Hashing / 折叠 / SectionRenderer / Parsing 逻辑不变。
