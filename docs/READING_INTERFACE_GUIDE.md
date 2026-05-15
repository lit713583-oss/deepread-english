# 高质感精读界面 - 完整集成指南

## 📁 生成的文件结构

```
src/components/
├── PageShell.tsx              ✨ 基础页面框架
├── SentenceAnalysisCard.tsx   📊 精读分析卡片
├── SentenceToolbar.tsx        🎯 底部操作栏
└── ReadingInterface.tsx       🎨 完整交互示例

src/pages/
├── SentenceBankNew.tsx        📖 简洁演示
└── ComponentShowcase.tsx      🎭 完整功能展示
```

---

## v0.4.2-r11 Reader Overlay Hard Non-overlap, Dictionary Popover Readability, Vocabulary Detail Subheader and Grid Layout

- **Reader overlay hard non-overlap**: `resolveDockPosition` and `resolveFloatingPosition` now use 6px hard padding with `intersectsAny` strict collision detection. The sentence dock must NEVER overlap any active sentence line rect. The term popover must NEVER overlap any selected term line rect. The dock and popover must NEVER overlap each other. If no clean position exists nearby, the popover is placed farther away rather than covering text. Opening the term popover does not trigger the dock to jump onto the sentence.
- **Dictionary popover readability**: new text cleaning functions `stripLiteralSlashN`, `splitDictionaryLines`, `normalizeDefinitionLines`, `getPrimaryMeaningCn`, `getPrimaryMeaningEn`. The hero card shows only 1-2 lines of core meaning (not a large bold paragraph). Chinese meanings, English meanings, and English definitions are displayed in separate labeled sections. English definitions default to 3 items with an expand toggle. Source URL is only shown in the source/attribution section at the bottom.
- **Vocabulary Detail compact sticky subheader**: the old large white rectangular card topbar is replaced with `.vocab-detail-subheader` — no large border-radius, no large shadow, frosted/semi-transparent background, only a bottom hairline separator, height kept to ~56-72px. Back button is a ghost pill, word at 24-28px, actions are small pill buttons. Sticky on scroll.
- **Vocabulary Detail deterministic grid layout**: desktop view with both local dictionary and AI contexts uses `.vocab-detail-grid` (grid-template-columns: 1fr 1fr). Left column = local dictionary only. Right column = AI contexts/context records only. Pure local entries show no AI section; pure AI entries show no local dictionary section.

## v0.4.2-r7 Dictionary UX Stabilization

- **Reader 查词 Popover Local / AI tabs**：`TermExplanationPopover` 重写为 tab 结构，`LocalDictionaryContent` 和 `AiContextContent` 组件分离。默认 Local tab，AI tab 有缓存直接显示，无缓存显示生成按钮。AI 生成后同一 popover 内可自由切换，不再覆盖本地查词卡。
- **Vocabulary Detail sticky header**：新增 `vocab-detail-sticky-header` CSS 类，word / phonetic / badges / actions 横向排列，sticky 悬浮在页面顶部（top: 64px），滚动时一直可见。去掉右侧 Metadata / Actions 大卡片 sidebar。
- **Vocabulary Detail 两栏布局**：同时有本地词典和 AI 语境时 `lg:grid-cols-2` 左右两栏；只有本地时全宽只显示本地；只有 AI 时全宽只显示 AI（含原文句子 + provider/model/generatedAt）；`hasAi` flag guard 确保无 AI 不显示空区域。
- **Source badge 统一**：ECDICT / Built-in / Imported / AI 语境 / Manual。同时有本地和 AI 时显示双 badge。
- **handleAddTerm**：根据 activeTab 区分 sourceType（local_dictionary / ai_context），`handleGenerateAiForPopover` 替代 `handleRegenerateTermExplanation`。

## v0.4.2-r6 Dictionary Lookup Reliability + One-Step Term Lookup + Vocabulary Source Split

- **ECDICT 查词覆盖率修复**：本地查词改用 async `lookupLocalTermDetailedAsync` → `lookupDictionary`（含 IndexedDB ECDICT provider），修复 sync 路径不查 ECDICT 的 bug。
- **选词松开自动打开本地查词**：`handleTermPointerUp` / `handleTermDoubleClick` / window mouseup 在 active sentence 内选词后调用 `handleLocalLookupTerm()`，使用 `autoOpenLocalLookupRef` 防重复。不自动调用 AI。
- **normalizeTerm 增强**：curly quotes (`""` `''`) → 直引号，smart apostrophe → 直撇号，en/em dash → hyphen。
- **Vocabulary sourceType / dictionaryProvider**：`WordEntry` 新增 `sourceType`、`dictionaryProvider`、`aiContextMetadata` 字段。
- **Vocabulary UI source badge**：`renderSourceBadge()` 显示 ECDICT / Built-in / Imported / AI 语境 / Manual。
- **空状态 debug**：`formatLocalDictionaryEntry` 未命中时显示 query / normalized / tried / provider。

## v0.4.2-r5 ECDICT Import Status Polish

- **成功/警告/错误状态分离**、**#NAME? 独立警告**、**Custom guard 清理**、**meta 卡片优化**。
- **ECDICT meta 卡片优化**：更清晰的层级（Header / Stats / Warning），amber 警告代替红色错误，底部说明大型 ECDICT 数据不随普通 Backup 导出。
- **新增 `message-warning` CSS 类**：用于 amber 风格警告消息。

## v0.4.2-r4 ECDICT BOM and IndexedDB KeyPath Fix

- **BOM 处理**：`normalizeCsvHeaderKey` 去掉 CSV header key 开头 `﻿`（UTF-8 BOM），PapaParse 使用 `transformHeader` 选项。`﻿word` 现在被正确识别为 `word`。
- **entries KeyPath 校验**：`parseEcdictCsvRow` 返回 `normalizedWord` 为空的 entry 时返回 null；`upsertDictionaryEntriesBatch` 写入前二次过滤无 `normalizedWord` 条目，无效条目 `console.error` 后跳过。
- **aliases KeyPath 校验**：Alias 对象统一使用 `normalizedAlias`/`normalizedWord` 键名；`upsertAliasBatch` 写入前过滤缺少 `normalizedAlias` 或 `normalizedWord` 的条目。
- **Exchange 解析安全**：`isValidEcdictWord` 过滤空字符串、`#NAME?`、null/undefined。
- **原子导入**：`importEcdictCsv` 开始时 `clearIndexedDictionary()`，仅全量成功后写 meta；失败不留下 `importedAt` 成功状态。
- **错误翻译**：Settings.tsx catch 中检测 IDB keyPath 错误并翻译为可读中文。

## v0.4.2-r3 Dictionary Import Button Wiring Fix

- **导入入口完全隔离**：ECDICT 和 Custom 使用完全独立的状态、refs、handlers。
- **ECDICT guard 显示修复**：提示只出现在 Custom 区域。
- **错误分区**：互不串线。

## v0.4.1-r8-fix：Dictionary Popover Manual Position Lock

- **Resize stability**：本地查词 popover resize 放大后，滚动正文不再跳到页面中心。对于 `source === 'local'` 的 popover，无论是否手动拖拽，滚动时只执行 safe-area clamp，不再重新计算位置。
- **Force recalc**：增加 `forceRecalc` 参数，仅在点击“重置位置”按钮时才允许重新锚定到选词。

## v0.4.1-r6：Floating Layer Safe Positioning + Article Identity by ID

- **Safe positioning**：统一使用 `src/lib/floatingPosition.ts` 中的 `resolveFloatingPosition` 和 `clampFloatingLayout`。所有浮动层（dock, popover）均基于 viewport 坐标，并严格避开 `[data-app-topbar]`, `[data-reader-article-heading]`, `[data-reader-tools-header]`。
- **Article identity**：Reader、Library、Dashboard 及 Storage 逻辑全面收敛到 `article.id`。同标题文章现在拥有独立 ID，进度与笔记互不干扰。

## v0.4.1-r5：Dictionary Popover Safe Position + Size Memory + Compact UI

- 本地查词 popover 继续挂到 `document.body` portal，并明确用 viewport `fixed` 坐标；定位来源使用 `getBoundingClientRect()`，不依赖 document scroll 坐标。
- Safe area 由 `data-app-topbar`、`data-reader-article-heading`、`data-reader-sidebar-header`、`data-reader-tools-header` 计算，`clampTermPopoverLayout` 会统一限制 top/left/right/bottom，避免滚动后压住全局顶栏、文章 heading 或 Reader Tools header。
- 未手动拖拽时，Reader 正文、左栏、右栏、`main` 与 window 滚动可触发轻量重锚，但每次都先经过 safe clamp；拖拽或 resize 后只对当前位置做 viewport clamp，不再回到词侧。
- 本地查词尺寸单独使用 `deepread.dictionaryPopoverPrefs` 记忆 width / height，关闭、换词、换句、刷新后继续沿用；AI 语境解释仍使用原独立 session size。
- UI 收敛为 quick lookup card：header 更矮，上下文默认 1 行，释义区取消重卡片，usage sections 只展示有内容的轻量列表/chips，例句默认 1 条，source / attribution 弱化到底部。

## v0.4.1-r4：Reader Chrome Flatten + Local Lookup Resize

- 左侧 Articles 顶部改为 sidebar header：sticky top、透明/极浅底、hairline bottom、collapse 按钮，文章列表在其下方滚动。
- 中间 `reader-sticky-header` 保留 sticky 功能，但语义改为 article heading：无大圆角、无厚阴影、无玻璃卡片边框；标题、source/category、word/sentence count、progress percent 与细进度条常驻。
- 右侧 Reader Tools 改为 right toolbar header：标题与快捷键说明 sticky top，Current Sentence / Actions / Close Reading 等内容在 header 下滚动。
- 本地查词 popover 与 AI popover 共用 draggable/resizable 外壳，但 local lookup 使用 440px 左右默认尺寸、`360x260` 最小尺寸、`min(640px, viewport - 32px)` 最大宽度与 `viewport - 80px` 最大高度。Header/footer 固定，中间内容滚动。
- r3 的 article selection / URL guard / stale progress debounce 逻辑不变，避免布局调整回退文章切换稳定性。

## v0.4.1-r3：Reader Article Switching + Compact Local Lookup

- Reader article selection 的 source of truth 收敛为 `selectedDocId/currentArticleIdRef`，`/reader?doc=<id>` 只在进入或外部 URL 改变时驱动选择；用户点击左侧文章卡片时立即选择目标文章，并用 `navigate(..., { replace: true })` 同步 URL。
- 切换文章会清空 active sentence、selected term、term popover、action dock、note draft 与 pending progress debounce；`scrollRestoredForArticleRef` 重置后只对新文章执行一次恢复。
- 进度写入会捕获调度时的 article id，并在 debounce 落地前校验 `currentArticleIdRef` 与 sentence id 前缀，避免旧文章的滚动保存影响当前文章。
- Reader 左侧 Articles 在当前 session 内保持稳定顺序，`touchArticleLastOpened` 仍写入 storage 供 Dashboard / Library 使用，但不会让点击中的列表即时跳动。
- 本地查词 popover 改为 compact learning card：默认轻量尺寸、短 context sentence、核心释义卡、按需展示 usage sections、底部弱化 source/attribution。AI 语境解释仍保留大卡片、拖拽与 resize。

## v0.4.1-r2：Reader Sticky Header + Local Dictionary Polish

- Reader 中间阅读区顶部新增 sticky / floating reading header，属于 `readerPaperRef` 滚动容器内部，不是全局导航；左侧栏收起/展开时随中间栏自然对齐。
- Header 显示当前文章标题（空标题显示 Untitled Article）、source/category、readingProgress 百分比、细进度条、wordCount 与 sentenceCount；滚动和点击句子后与现有 `readingProgress` 字段同步。
- 本地查词 popover 改为 Dictionary Lookup Card：header 保留查询词/音标/source badge，正文使用卡片化释义、例句、同义词、雅思替换等分组，未命中时显示“本地词典未收录”并提供手动 AI 语境解释入口。
- 本地查词仍不自动调用 AI；AI 语境解释仍必须由用户点击触发。

## v0.4.0 Alpha：阅读进度与文档库（与 Reader 主链路）

### 文章字段（`Document` / `storage.normalizeDocument`）

- 读取 `deepread.articles` 时自动 **归一化** 旧数据：补齐 `sourceType`、`fileType`、`category`（含旧 `IELTS` → `ielts`）、`tags`、`sentenceCount` / `paragraphCount` / `wordCount`（由正文统计）、`readingProgress`、`lastReadSentenceId`、`lastOpenedAt`、`readingTimeMinutes` 等，避免缺字段崩溃。
- 新导入文由 `ImportArticle` 写入 `sourceType: 'pasted'` 与统计字段。

## v0.4.1：Dictionary Provider Layer / 本地查词流程

- **Provider 优先级**：`importedDictionary` → `localBuiltInDictionary` → `optionalOnlineProvider`（placeholder，默认禁用）。AI 不在 provider 链里，仍由用户手动触发。
- **Lookup 结构**：`lookupDictionary(term)` 返回 `query`、`normalizedQuery`、`displayWord`、`provider`、`matchType`（exact / lemma / phrase / fuzzy / none）、`confidence`、`entry`、`attribution`。
- **词形规则**：大小写不敏感；保守处理 `studies → study`、`changes/changing → change`、`developed → develop`、复数、过去式、ing、比较级/最高级；`species` 等特殊词不会乱改。
- **短语查词**：内置覆盖 `under stress`、`lead to`、`contribute to`、`be likely to`、`all but`、`in terms of`。
- **Reader UI**：选词后点 **本地查词** 打开 term popover，显示 word / lemma、phonetic / ipa、partOfSpeech、meaningCn、meaningEn、collocations、examples、synonyms、ieltsReplacements、source / attribution。未命中时提示“本地词典未收录，可使用 AI 语境解释”。
- **不烧 token**：本地查词只读本机数据；只有继续点 **AI 语境解释** 才调用 AI，并沿用 term annotation 缓存。
- **加入生词本**：保存词条时自动写入词典字段；同时保留 sourceArticleId / sourceArticleTitle / sourceSentence / selectedText / contextualMeaning 等旧字段。

### Reader 行为

- **打开文章**：`touchArticleLastOpened` 更新 `lastOpenedAt`（不写 `updatedAt`，避免干扰「最近添加」）；左侧列表即时刷新排序。
- **恢复位置**：若存在 `lastReadSentenceId`，在切换到该文后 `scrollIntoView` 滚到对应句附近（按 `data-sentence-id` 查找）；**仅每篇文章首次进入时**尝试一次，避免阅读过程中反复跳动。
- **进度估算**：`readingProgress` = 当前句在全文扁平句列表中的序号 / 总句数 ×100，取整并限制 0–100；与 `lastReadParagraphIndex` 一并防抖写入 `storage.updateArticleById`。
- **滚动**：阅读纸面 `scroll` 时用视口约 **22%** 高度处作为「当前句」参考，更新进度（与点击句子互补）。
- **阅读时长**：前台可见时每分钟 `readingTimeMinutes + 1`（粗略累计，可后续再精化）。
- **URL**：`/reader?doc=<id>` 与本地 `currentArticleId` 同步；从文档库进入带 `doc` 参数可切换当前文。

## v0.3.8 精读排版与模式（Formatter / Purpose / Depth）

### Formatter pipeline（保序）

实现位于 `src/lib/analysisFormatter.ts`，主入口为 `formatAnalysisMarkdown`：

1. `normalizeInput`：统一换行、去掉首尾多余空白，保留段落间空行与列表/表格/加粗等结构。
2. `detectBlocks`：将正文切成 heading / paragraph / list / table / code 块；**讲义式 `1. 句子主干` 行优先识别为标题**，避免被误判为列表。
3. `detectHeading`：支持 `【原句】`、`【1. 句子主干】`、`#` / `##` / `###`、`**标题**`、`1. xxx`、`三、xxx`、`（一）xxx`、`xxx：` 等形式。
4. `createSections`：遇标题新开 section，标题间内容归入当前 section；记录 `originalIndex`，**绝不按 canonicalKey 重排**。
5. `outputFormattedMarkdown`：按 `originalIndex` 输出 `##` 标题与正文；用户原有编号保留；无标题时输出 `## 精读笔记`。

### 展示层保序

- 右侧卡片按 Markdown 中 `##` 出现的**文档顺序**拆 section（`splitMarkdownSectionsInDocumentOrder`），默认**不再**按旧版 mode 自动重排。
- 「按当前模式整理顺序」才调用 `reorderAnalysisMarkdownByPurpose`。

### 编辑器清空

- **清空编辑器**：仅 `draftAnalysis` 清空，不写句子库。
- **清空当前精读**：`Reader` 中 `confirm` 后 `upsertSentenceNote` 将 `analysis` 置空，并更新 `analysisEditedAt` / `analysisEditedManually`。

### Analysis Purpose / Output Depth（数据结构）

- Type：`AnalysisPurpose`、`OutputDepth`（见 `src/types/index.ts`）。
- `Settings` 同时保留 `analysisPurpose` / `outputDepth` 与兼容字段 `closeReadingMode` / `closeReadingDetailLevel`（由 `storage.normalizeReaderSettings` 与 `readingModeCompat` 同步）。
- `SentenceNote` 可选：`analysisPurpose`、`outputDepth`、`analysisVersion`；旧字段 `analysisMode`、`analysisDetailLevel` 仍可读。

---

## v0.3.9 精读展示层级与 Reader 工具条

### v0.3.9-r10 Popover 尺寸 / 手动位 / Resize + 全局显示 + Settings + Save 语义

- **尺寸**：`getTermPopoverDefaultDimensions` 宽度在 **420–560px**（随视口 clamp）、高度 **≤72vh** 且 **≤viewport−80px**；`reader-term-popover-body` 去掉固定 `max-h`，由外层 `flex` + `style` 宽高撑满，保证「学习卡」体量。
- **手动位**：`isTermPopoverManual` + ref；拖拽与 resize 均置 `manualPosition`；`useEffect` 监听 `readerPaper`、`readerRightPanel`、`paper.closest('main')` 的 scroll，以及 **`window` `scroll`（`capture: true`）** 与 `resize`：手动时仅 `clampTermPopoverLayout`。
- **Resize**：右下角 handle；`pointer` 移动过程 `body.userSelect=none`；`setPointerCapture`；`writeTermPopoverSessionSize` 在 `pointerup` 写入 `sessionStorage`。
- **Dock 文案**：句子 **保存到句子库 / 已在句子库**；选词 **加入生词本 / 已在生词本**（popover 同步）。
- **Settings**：`PageShell` 与常规页同宽；`persistReaderDisplayPreferences` → `html[data-app-font-scale|data-app-density|data-app-page-margin]`；`Layout` 顶栏标题改为 `text-2xl` 以随根字号缩放。
- **Close Reading**：底部 chip 去掉与「已自动保存」重复的「已写入句子库」行；次要按钮文案 **保存到句子库**。

### v0.3.9-r9 Popover 关闭、音标解析、默认收起、Markdown 强调

- **Popover 关闭**：在 `termPopover` 打开期间，`document` 监听 **`pointerup`（冒泡）**：若 `event.target` 不在 `[data-term-popover="true"]` 内则 `closeTermPopover()`。这样句 dock / 划词 dock 的 `mousedown preventDefault` 不再抢先于「关闭」逻辑，按钮的 **click** 仍能触发。popover 根节点仍 `stopPropagation` mousedown/click 以免误触底层。
- **音标**：`explainTermInSentence` 的 user prompt 强制 `## 音标` 等六段结构；`parsePhoneticFromAiContent` 优先截取 `## 音标` 段，再匹配 `/.../`、`[...]` 或「无稳定 IPA」类说明；popover 标题行 `termPopoverPhoneticDisplay` 在字段为空时从 `explanation` **lazy** 解析。
- **Close Reading 默认收起**：一级模块 `collapsedKeys` 初始含全部 `moduleKeys`；`sectionStateKey` / `moduleKeys` 变化时用 `requestAnimationFrame` 重置折叠，避免 lint 对 effect 同步 setState 的告警；Reader 内卡片 **`key={activeSentence?.id}`** 保证换句重置 UI 状态。
- **Articles 收起**：`deepread.readerLeftSidebarCollapsed` + `PanelLeftClose` / `PanelLeftOpen`（与拖拽 `layout.leftWidth` 并存）。
- **Markdown 强调**：`parseIeltsLabeledBlocks` 识别 `**表达**：` 等；标签行用 `MarkdownContent`；写作示范 `splitWritingDemonstrationChunks` 扩展 Coach 相关标题；仿写区 prompt/模板改 `MarkdownContent`。

### v0.3.9-r8 Term Popover / Writing History / IELTS Coach

- **Popover 定位**（仍有效）：贴近 selected term，避开 dock；可拖拽与重置。
- **点击关闭（r9 修订）**：r8 曾用 `window` `pointerdown` capture，易与 dock 的 `mousedown preventDefault` 冲突；**r9 起**改为 `document` **`pointerup`** 冒泡关闭，dock 按钮可正常触发 onClick。
- **音标（r9 修订）**：r8 起字段优先级已存在；r9 强化 prompt、`## 音标` 段解析与 popover **lazy** 解析。
- **Writing Practice History**、**IELTS Coach**：行为同 r8。

### 模块分组（保序）

- **展示解析（v0.3.9-r5+）**：`DeepReadAnalysisCard` 的 `toViewSections` 若检测到 **至少两段** 独占行 `【…】` 大纲，优先 `parseBracketOutlineSections`；否则 `normalizeRawAnalysisForParsing` + `parseRawAnalysisToViewSections`（`detectBlocks` + `createSections`）；仍不足则 `splitMarkdownSectionsInDocumentOrder`（`##`）。**无需先**点「规范化为 Markdown」即可多模块展示。
- **兼容**：纯 `##` 讲义仍走文档序切分；极端空内容回退与 r4 一致。
- `groupAnalysisViewSections`（`src/lib/analysisHierarchy.ts`）在**不改变各小节相对顺序**的前提下，将小节归入一级模块：**原句 / 核心理解 / 细节拆解 / 雅思阅读 / 写作迁移 / 轮到你仿写 / 其他**；一级 accordion，模块内为 `subsection` 卡片。
- 小节内容仍走 `beautifySubheadingsInContent` + `SectionContent`：结构类、同义替换表、写作列表、练习区等差异化渲染。

### Reader 句子 + 划词停靠栏（v0.3.9-r4+，r5 视觉）

- 单一 `reader-action-dock`：`InlineSentenceToolbar` 与（有选词时）`InlineTermToolbar` 同列停靠在**激活句**下/上方，与句身保持约 **12px** 间距；划词区顶部 **`reader-dock-term-chip`** 展示当前选文；**Esc** 优先清除选词（若右栏为划词面板则 `activateSentence` 恢复句面板）。
- **v0.3.9-r5**：dock 外层 `reader-action-dock-inner` 轻 frosted、`reader-dock-zone-label` 轻量分区；按钮为中性 pill，避免厚重色块。
- `createPortal` + `pointer-events-none` / 内层 `pointer-events-auto` 不变。

### 历史：句子工具条 vs 划词工具条（v0.3.9–r3）

- ~~词组级工具条贴近选区 union / 行盒避让~~（r4 起改为句锚停靠栏，见上节）。

### v0.3.9-r2 标题映射补充

- `analysisFormatter` 增补 **容易误读**、**题型风险** 等同义标题，归入「雅思阅读」模块展示。

### v0.3.9-r5 直接解析（【】大纲）与停靠栏视觉

- **精读**：`parseBracketOutlineSections` 按独占行 `【标题】` 切段（≥2 段才启用）；`normalizeRawAnalysisForParsing` 处理「标题与正文同一行」；`analysisHierarchy` 分组前标题与 formatter 同样剥离 `【】` 与 `1.` 前缀，避免整段落入「其他」。
- **Reader**：dock 仅视觉 polish，类名见 `index.css`（`reader-action-dock-inner`、`reader-dock-zone-label` 等）。

### v0.3.9-r6 Direct Parser + Term Annotation Cache

- **Direct parser pipeline**：`parseRawAnalysisToViewSections` 现在直接调用 `normalizeRawAnalysisInput` → `detectOutlineBlocks` → `buildHierarchicalAnalysisTree` → `mapTreeToViewSections`。支持 `【原句】`、`【1. 句子主干】`、`【一、...】`、`1. xxx`、`三、xxx`、`**句子结构**`、`xxx：` 等标题；保存编辑区原始中文精读文本后，右侧立即按模块 / section 展示。
- **Analysis sanitizer（v0.3.9-r10-fix）**：`sanitizeAnalysisContent` 在写入句子库与读库 `normalizeSentenceNote` 时移除正文最前几行中的 AI 寒暄/对话开场（不碰 `【…】`、`##`、编号小节等正式标题行，不误删正文中的 “Good,” 等）。解析仍对 sanitizer **之后**的字符串做 direct parser，层级识别不变。
- **Markdown 规范化定位**：「规范化为 Markdown」仍保留，但只是辅助整理按钮；展示层不依赖用户先点击它。
- **Term annotation storage**：AI 语境解释成功后写入 `deepread.termAnnotations`。优先匹配 `sourceArticleId + sentenceId + startOffset + endOffset`，旧数据可用 `selectedText` / Vocabulary AI 内容 fallback。
- **Reader 状态层级**：`reader-inline-selected-term` 表示临时选中；`reader-inline-term-annotation` 表示已保存 AI annotation；`reader-inline-note` / `reader-inline-user-note` 保留重点和笔记态。点击已保存 annotation 直接打开旧 AI 内容，不重新请求。
- **Dock 交互**：统一 dock 分为 Sentence Actions 与 Term Actions；空白点击关闭 term 层，Esc 先清 term 再清句子。

### v0.3.9-r7 Selection Reset / Popover / Practice Review

- **Selection reset**：阅读区空白点击触发完整 reset：清 selected term、关闭 term popover、取消 active sentence、隐藏 dock。句子文本、dock、term popover、右侧 Close Reading 面板和输入控件带交互保护，不会误取消。
- **Esc 分级**：若 term popover 打开先关闭 popover；若 selected term 存在则只清 term；若 active sentence 存在再取消句子。
- **Term Explanation Popover**：AI 语境解释不再写入右侧 `panelState.term`；结果通过 portal floating card 展示。缓存匹配优先 range，fallback selectedText；按钮支持复制、加入生词、重新生成。
- **Practice Review**：`轮到你仿写 / 仿写练习 / Practice` section 现在由 `WritingPracticeBlock` 渲染，包含任务提示、模板提取、textarea 草稿、AI 批改与 `WritingPracticeReviewPopover`。草稿 key 使用 `articleId + sentenceId + sectionTitle`，批改结果存储在 `deepread.writingPracticeReviews`。

### v0.3.9-r4 直接解析与停靠栏

- **精读**：`DeepReadAnalysisCard` 的 `toViewSections` 引入直接解析路径；编辑区按钮「**规范化为 Markdown**」= 原 `formatAnalysisMarkdown`，可选。
- **Reader**：合并停靠栏样式类 `reader-action-dock`、`reader-dock-term-chip`（`index.css`）。

---

## 🚀 快速开始

### 方式1：完整集成（推荐）

在 `src/App.tsx` 中添加路由：

```tsx
import { ComponentShowcase } from './pages/ComponentShowcase';
import { ReadingInterface } from './components/ReadingInterface';

// 在路由配置中添加
<Route path="/reading-showcase" element={<ComponentShowcase />} />
<Route path="/deep-reading" element={<ReadingInterface />} />
```

### 方式2：单独使用某个组件

```tsx
import { PageShell, PageHeader, PageSection } from './components/PageShell';
import { SentenceAnalysisCard, AnalysisData } from './components/SentenceAnalysisCard';
import { SentenceToolbar } from './components/SentenceToolbar';

// 在你的页面中使用
<PageShell>
  <PageHeader title="My Page" />
  <PageSection>
    <SentenceAnalysisCard data={analysisData} />
  </PageSection>
</PageShell>
```

---

## 🎨 组件详解

### 1. **PageShell** - 页面容器框架

```tsx
<PageShell className="custom-class">
  {/* 页面内容 */}
</PageShell>
```

**特性：**
- 渐变背景（从 slate-50 到 slate-100）
- 响应式设计
- 完整暗黑模式支持

---

### 2. **PageHeader** - 页面标题头

```tsx
<PageHeader 
  title="Close Reading"
  subtitle="Deep analysis of sentences"
>
  {/* 可选：额外内容如筛选栏 */}
</PageHeader>
```

**特性：**
- 毛玻璃背景效果
- 可选副标题
- 插槽支持

---

### 3. **PageSection** - 内容区域

```tsx
<PageSection className="pb-32">
  {/* 主要内容，自动 1120px 居中 */}
</PageSection>
```

**特性：**
- 1120px 最大宽度
- 自动横向居中
- 响应式内边距

---

### 4. **SentenceAnalysisCard** - 精读卡片

#### 数据结构 (`AnalysisData`)

```tsx
interface AnalysisData {
  // 必需
  sentence: string;           // 英文句子
  source: string;             // 来源
  status: StatusType;         // new | learning | mastered | needs_review | ignored

  // 可选
  translation?: string;       // 中文翻译
  structure?: {
    subject?: string;
    verb?: string;
    object?: string;
    modifiers?: string[];
    analysis?: string;
  };
  logicalRelation?: {
    type?: string;            // 'Cause-Effect' | 'Contrast' 等
    connectors?: string[];    // 连接词
    analysis?: string;
  };
  keyVocabulary?: Array<{
    word: string;
    meaning: string;
    type?: 'noun' | 'verb' | 'adjective' | 'adverb';
    importance?: 'high' | 'medium' | 'low';
  }>;
  generatedAt?: string;
  metadata?: {
    articleId?: string;
    articleTitle?: string;
    paragraphIndex?: number;
  };
}
```

#### 使用示例

```tsx
const analysisData: AnalysisData = {
  sentence: 'The advancement has altered the trajectory.',
  source: 'AI Report - Chapter 2',
  status: 'learning',
  translation: '这个进步改变了...的轨迹。',
  structure: {
    subject: 'The advancement',
    verb: 'has altered',
    object: 'the trajectory',
  },
  keyVocabulary: [
    {
      word: 'advancement',
      meaning: 'progress',
      type: 'noun',
      importance: 'high',
    },
  ],
  generatedAt: new Date().toISOString(),
};

<SentenceAnalysisCard
  data={analysisData}
  onCopy={() => console.log('copied')}
  onShare={() => console.log('share')}
/>
```

**特性：**
- ✨ 平滑的展开/折叠动画
- 🎨 圆角、阴影、渐变背景
- 📊 多层级内容展示
- 🌈 颜色编码（蓝-主题、紫-动词、粉-宾语、琥珀-修饰）
- 📋 复制和分享按钮
- 🌙 完整暗黑模式

**状态颜色：**
- `new` - 蓝色
- `learning` - 琥珀色
- `mastered` - 绿色
- `needs_review` - 红色
- `ignored` - 灰色

---

### 5. **SentenceToolbar** - 底部操作栏

#### 工厂函数

```tsx
const actions = createDefaultActions(
  onTranslate,      // 翻译按钮回调
  onStructure,      // 结构分析回调
  onLogical,        // 逻辑关系回调
  onLearn,          // 学习回调
  onShare           // 分享回调
);
```

#### 完整使用

```tsx
<SentenceToolbar
  isVisible={isToolbarVisible}
  selectedText="The advancement has altered..."
  actions={actions}
  onClose={() => setIsToolbarVisible(false)}
/>
```

**特性：**
- 🎯 半透明毛玻璃背景
- ⬆️ 底部弹出动画
- 📱 响应式按钮排列
- 🌈 彩色按钮（蓝/紫/琥珀/绿/粉）
- ⌫ 自动关闭按钮

---

## 🎯 交互流程

### 典型的精读工作流

```
1. 用户点击句子
   ↓
2. 句子高亮显示，工具栏弹出
   ↓
3. 用户点击工具栏按钮（如"翻译"）
   ↓
4. 卡片展开并显示对应内容
   ↓
5. 用户可查看：
   - 翻译解析
   - 句子结构
   - 逻辑关系
   - 核心词汇
   ↓
6. 用户点击"学习"将其添加到复习列表
```

---

## 💡 高级自定义

### 自定义按钮

```tsx
const customActions: ToolbarAction[] = [
  {
    id: 'custom-1',
    label: 'Custom Action',
    icon: <YourIcon size={18} />,
    onClick: () => console.log('Custom action triggered'),
    color: 'blue', // 'blue' | 'purple' | 'amber' | 'green' | 'rose'
  },
];

<SentenceToolbar
  isVisible={true}
  actions={customActions}
/>
```

### 自定义样式

所有组件都接受 `className` 属性进行额外自定义：

```tsx
<SentenceAnalysisCard
  data={data}
  className="ring-2 ring-purple-500"
/>

<SentenceToolbar
  isVisible={true}
  actions={actions}
  className="left-10 right-10"  // 自定义宽度
/>
```

---

## 🌙 暗黑模式

所有组件都自动支持暗黑模式，通过以下方式启用：

```tsx
// 在 html 标签上添加 dark 类
document.documentElement.classList.add('dark');
```

颜色会自动调整，无需额外配置。

---

## 📏 响应式设计

| 屏幕尺寸 | 特征 |
|---------|------|
| 手机 (< 640px) | 单列布局、按钮图标仅显示 |
| 平板 (640px - 1024px) | 两列适配、工具栏调整 |
| 桌面 (> 1024px) | 完整三栏布局、1120px 内容宽度 |

---

## ⚙️ 性能优化

1. **内存优化**：卡片状态由组件内部管理
2. **渲染优化**：使用 Tailwind CSS 避免额外 CSS 文件
3. **动画性能**：使用 `transition-all` 和 `duration-300`，GPU加速

---

## 🐛 常见问题

### Q: 卡片不展开怎么办？
A: 检查 `AnalysisData` 是否包含 `translation`、`structure` 等内容数据

### Q: 工具栏不显示？
A: 确保 `isVisible={true}`，并设置 `actions` 数组不为空

### Q: 如何修改颜色？
A: 在组件源码中搜索 `colorClasses` 对象，修改 Tailwind 类名

### Q: 暗黑模式颜色不对？
A: 检查 HTML 上是否有 `dark` 类名

---

## 📚 导入速查

```tsx
// 页面框架
import { PageShell, PageHeader, PageSection } from '@/components/PageShell';

// 分析卡片
import { SentenceAnalysisCard, type AnalysisData } from '@/components/SentenceAnalysisCard';

// 操作栏
import { SentenceToolbar, createDefaultActions, type ToolbarAction } from '@/components/SentenceToolbar';

// 完整示例
import { ReadingInterface } from '@/components/ReadingInterface';
```

---

## 🎬 演示查看

1. **简洁演示**：`npm run dev` → `/sentence-bank-new`
2. **完整展示**：`npm run dev` → `/component-showcase`

---

生成时间：2024年
技术栈：React 18 + TypeScript + Tailwind CSS 3 + Vite
