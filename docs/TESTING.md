# Manual Testing Checklist

Use this checklist before tagging a local MVP build.

## Dashboard

- Page loads without errors.
- Header and short product description are visible.
- **Library** entry navigates to `/library`.
- **Import article** entry navigates to `/import`.
- Stats show **real** counts: articles, vocabulary, sentence notes, review queue (learning + needs_review).
- **Continue reading** uses the most recently opened article when available; otherwise empty state + Import CTA.
- **Recent opened / Recent added** sections use real data; empty states show Import CTA where applicable.
- **View all** for articles goes to `/library`; for words goes to `/vocabulary`.

## Library (`/library`)

- List shows title, category, tags, word/sentence counts, progress, last opened, created time.
- Search matches title and body; category and tag filters work; sort options (opened / added / title / progress) behave sensibly.
- **Continue reading** and **Reader** open `/reader?doc=...` and set current article.
- **Delete** asks for confirmation and removes from storage; if deleting current Reader article from elsewhere, current id handling remains consistent when returning to Reader.

## Import

- Empty title is allowed; title is derived from the first line of the body when blank.
- Empty content shows a clear validation message.
- Very short content shows a clear warning and blocks save until the English word threshold is met.
- Preview shows title, word count, sentence count, and paragraph count.
- Category and tags persist on the saved article.
- Save and Read shows loading and disables the button while saving.
- Saved article opens in Reader and is selected via `?doc=`.
- Duplicate titles get a numeric suffix instead of overwriting.
- Markdown file type can be selected; Reader still sentence-splits raw content (Alpha limitation, documented in Import UI).
- Cancel returns to Dashboard.

## v0.4.1-r3 Manual Tests (do not pre-fill pass/fail)

- Reader article switching: open `/reader`, continuously click 5 different left-side article cards; each click should immediately switch title, body, sticky header, progress, and right-side current sentence context to the same target article.
- URL sync: after each article click, browser URL should become `/reader?doc=<clicked-id>` without a full reload; refreshing that URL should reopen the same article.
- No jump-back: after switching articles, the Reader must not return to the previous article, repeatedly scroll, or oscillate between old/new documents.
- Stable left list: clicking an article should not fail because `lastOpenedAt` resorted the list under the pointer; progress bars may update, but the selected document remains deterministic.
- Scroll restore: switching to a document with saved progress restores once; manual scroll or sentence click after restore should not auto-jump back.
- Progress debounce: scroll one article, immediately switch to another, then wait one second; the old debounce should not change the selected article or overwrite the new article UI.
- Delete current article: deleting the current Reader article should switch to another article or empty state, sync the URL, and not crash.
- Sticky header check: long titles truncate, header does not cover body text, and left sidebar collapse/expand keeps the center header aligned.
- Local lookup card: select `studies`, run local lookup, and confirm the card shows 查询 `studies`, 原形 `study`, 原形命中, phonetic/partOfSpeech/meaningCn/meaningEn prominently.
- Local lookup compactness: context sentence is clamped to 1–2 lines unless expanded; usage sections show only non-empty data; source/attribution are weak at the bottom; no raw field-name list appears.
- Empty local lookup: an unlisted term should show “本地词典未收录” with an **AI 语境解释** button, and should not call AI until that button is clicked.
- Lemma retained: `studies`, `studied`, `studying`, `changing`, `developed`, `species`, `lead to`, `in terms of`, and `under stress` should keep the r2 lookup behavior.

## v0.4.1-r2 Manual Tests (do not pre-fill pass/fail)

- Reader sticky header remains visible while scrolling the middle reading area and does not cover the first line of body text.
- Sticky header title shows the current article title or `Untitled Article`; source/category, word count, sentence count, progress percentage, and thin progress bar are readable in light and dark mode.
- Clicking sentences and scrolling update `readingProgress`; sticky header percentage and progress bar change accordingly.
- Collapsing/expanding the Reader left sidebar keeps the sticky header aligned with the center reading area.
- Local lookup: `studies`, `studied`, `studying` hit `study`; `changing` hits `change`; `developed` hits `develop`; `populations` hits `population`; `species` still hits `species`; phrase lookups such as `lead to`, `in terms of`, `under stress`, `be likely to`, `all but`, `contribute to` still hit as phrases.
- Imported dictionary entries also support lemma hits while still taking priority over built-in entries.
- Local dictionary popover shows card sections for word/lemma, phonetic, part of speech, Chinese/English meanings, examples, synonyms, IELTS replacements, source badge, and attribution without raw markdown bullets.
- Local lookup empty state says the term is not included locally and offers manual AI context explanation without auto-calling AI.
- Settings dictionary import count, clear confirmation, authorization reminder, and JSON/CSV error styles remain clear.

## Reader

- Article list loads from localStorage.
- Current article is highlighted.
- Switching articles updates the reading area.
- Refresh keeps the last selected article.
- Empty article list shows an import prompt.
- Deleting current article asks for confirmation.
- After deleting current article, Reader switches to another article or shows the empty state.
- Selecting text opens the floating toolbar.
- Mock translation still works.
- Joining vocabulary shows a success message.
- Saving to Sentence Bank after AI analysis shows a success message.
- Saving the same sentence analysis twice shows a duplicate message.

## v0.4.0（手动测试 — 结果不填）

- 主链路：导入 → Library 可见 → Reader 打开 → 点击句与滚动后刷新页面，`readingProgress` / `lastReadSentenceId` / `lastOpenedAt` 在 `deepread.articles` 中合理变化。
- 继续阅读：Dashboard「继续阅读」与 Library「继续阅读」打开同一篇最近使用的文章；Reader 是否滚到上次句附近。
- 同标题连续导入两篇：第二篇标题带 `(2)`，两篇均在 Library 与 Reader 列表中独立存在。
- 删除当前正在读的文章：确认后切换到其他文或空状态，`deepread.currentArticleId` 与 UI 一致。
- `npm run lint`、`npm run build`、`npm run v0.4:smoke` 在交付环境通过。

## v0.4.1 Dictionary（手动测试 — 结果不填）

- Reader：选中 `species`、`studies`、`changes`、`changing`、`developed`、`lead to`、`in terms of`、`under stress` 后点 **本地查词**，确认命中方式与释义合理，且 Network / 控制台没有 AI 请求。
- Reader：选中未收录词，确认 popover 提示“本地词典未收录，可使用 AI 语境解释”；再点 **AI 语境解释** 才调用 AI。
- Settings：导入示例 JSON 与 CSV，确认导入数量变化；导入词优先于内置词；清空导入词库需要 confirm。
- Vocabulary：从 Reader 加入命中的词，列表折叠态显示 word、phonetic、partOfSpeech、meaningCn 摘要、source article、status；详情页分区展示本地词典与 AI 语境解释。
- Review：生词答案优先显示 meaningCn / meaningEn / phonetic / partOfSpeech / sourceSentence；更多词典信息可折叠。
- Backup：导出 JSON 含 `importedDictionary` 且不含真实 API Key；导入旧备份不崩；导入新备份后 imported dictionary 保留。
- 工程：`npm.cmd run lint`、`npm.cmd run build`、`npm.cmd run v0.4:smoke` 在交付环境通过。

## v0.3.8（手动测试 — 结果不填）

- Reader Actions：切换 **Purpose** 五个选项与 **Depth** 下拉，确认 `localStorage` 中 `deepread.readerSettings` 写入且刷新后保持。
- 无保存精读时运行 AI 精读，确认生成内容 footer 含 Purpose / Depth / Version；`SentenceNote` 含 `analysisPurpose`、`outputDepth`、`analysisVersion`。
- 粘贴讲义体（含【原句】【1. 句子主干】…乱序），**一键排版**后顺序与原文一致、无整块丢失。
- 点击「按当前模式整理顺序」后顺序变化；**自定义讲义** Purpose 下该按钮提示无推荐顺序或不起作用（与产品一致即可）。
- **清空编辑器** 后未保存则句子库旧 analysis 不变；**清空当前精读** confirm 后右侧空状态、翻译仍保留。
- Settings About 显示 Version / Last Updated 与 `version.ts` 一致；Backup 导出 JSON 含 `appVersion`、`appLastUpdated`。

## v0.3.9 人工验收结果

### 验收结论

- 结论：未通过
- 原因：Reader 工具条、Close Reading 层级、一键排版、Vocabulary Markdown、Review Markdown 与复盘体验仍存在明显问题。
- 是否打 tag：否
- 下一步：进入 v0.3.9-r2 修复

---

### v0.3.9-r2 人工验收补充

- [ ] 跨两行划词时 Term Tools 不遮挡正文
  - 结果：未通过
  - 问题：跨两行选择词组时，Term Tools 会压住第一行文字，影响继续选择和阅读。

- [ ] Close Reading 层级足够清晰
  - 结果：未通过
  - 问题：一键排版后右侧仍然偏单层级，模块内缺少更细的层级表达；加粗文本没有明显视觉变化。

- [ ] Vocabulary 显示音标
  - 结果：未通过
  - 问题：词汇卡片中没有音标展示。

- [ ] Dashboard 首页内容对齐规范
  - 结果：未通过
  - 问题：首页顶部、统计卡片、文章卡片与最近单词区域的左右对齐不统一。

---

### v0.3.9-r3 人工验收补充

- [ ] 跨两行划词时 Term Tools 不遮挡文字
  - 结果：未通过
  - 问题：跨两行选择词组时，Term Tools 仍会压住第一行文字；鼠标上移时工具条也不会动态避让。

- [ ] Close Reading 层级自动识别
  - 结果：未通过
  - 问题：当前仍依赖“一键排版”概念，无法根据直接粘贴的精读文本自动形成稳定层级。

- [ ] Vocabulary 词条详情页
  - 结果：未通过
  - 问题：Vocabulary 只能展开卡片，不能打开独立词条详情页，不利于查看完整解释和复习。

- [ ] Dashboard 首页对齐
  - 结果：未通过
  - 问题：首页标题区域仍然突兀，顶部标题、导入按钮、统计卡片、内容卡片没有形成统一视觉容器。

---

### v0.3.9-r4 人工验收补充

- [x] Reader 合并停靠栏交互稳定
  - 结果：通过
  - 问题：交互稳定，但视觉不和谐，需要继续 polish。

- [ ] Close Reading 直接解析原始中文精读文本
  - 结果：未通过
  - 问题：进入编辑精读，直接粘贴原始中文精读文本并保存后，右侧只生成一个分层，没有正确识别【原句】【1. 句子主干】等层级。

- [ ] Vocabulary 词条详情页可打开
  - 结果：未通过
  - 问题：点击 Vocabulary 词条后没有进入 /vocabulary/:id 详情页。

- [ ] Dashboard Hero 与网格对齐自然
  - 结果：未通过
  - 问题：Hero 标题区依然突兀，首页布局仍没有统一视觉容器。

---

### v0.3.9-r5 人工验收补充

- [ ] Reader dock 视觉清晰、位置舒适
  - 结果：未通过
  - 问题：当前悬浮停靠条太不明显，视觉吃力，位置不舒服，操作感不自然。

- [ ] AI 语境查词后原文有可复用标记
  - 结果：未通过
  - 问题：AI 语境解释完成后，文章中没有对该词/词组形成持久标注。

- [ ] 再次点击已解释词/词组可直接显示旧解释
  - 结果：未通过
  - 问题：再次点击同一个词仍然像新查询，无法复用已保存内容，容易浪费 token。

- [ ] 点击空白自然取消当前划词
  - 结果：未通过
  - 问题：取消逻辑不够自然，用户需要更明确的空白点击取消。

- [ ] Close Reading 直接解析原始中文精读文本
  - 结果：未通过
  - 问题：不点击“规范化为 Markdown”，直接保存原始【原句】【1. 句子主干】文本后，右侧仍然只分一层。

---

### v0.3.9-r6 人工验收补充

- [ ] Reader 点击空白处取消选中
  - 结果：未通过
  - 问题：选中句子后，点击正文空白区域仍保持 active sentence 状态。

- [ ] AI 语境查词结果展示位置合理
  - 结果：未通过
  - 问题：AI 语境解释结果占用右侧 Close Reading 区域，干扰句子精读空间；应改为独立悬浮卡片，点击空白关闭。

- [ ] Reader action dock 视觉协调
  - 结果：未通过
  - 问题：dock 虽然可用，但视觉仍偏厚重，和正文阅读区不够融合。

- [ ] 仿写区域是真练习
  - 结果：未通过
  - 问题：“轮到你仿写”目前只是展示区，应该支持用户输入仿写句，并调用 API 批改，批改结果用悬浮窗展示。

---

### v0.3.9-r7 人工验收补充

- [ ] AI 语境解释悬浮卡位置可控
  - 结果：未通过
  - 问题：悬浮卡位置不可控，容易挡住阅读区或右侧栏；希望贴近选中词/词组，并支持拖拽移动。

- [ ] AI 语境解释显示音标
  - 结果：未通过
  - 问题：term popover 中没有 phonetic / IPA / pronunciation。

- [ ] Term popover 点击关闭逻辑一致
  - 结果：未通过
  - 问题：点击空白处时 popover 和句子选中一起消失；但点击句子框时 popover 不关闭，交互不一致。

- [ ] 仿写批改保存历史记录
  - 结果：部分通过
  - 问题：仿写批改功能可用，但缺少历史记录查看。

- [ ] 新增雅思阅读精读与写作输出教练模式
  - 结果：未完成
  - 问题：需要把用户提供的完整 prompt 加入 Close Reading Mode。

---

### v0.3.9-r8 人工验收补充

- [ ] 点击句子 dock 时关闭 AI 语境解释 popover
  - 结果：未通过
  - 问题：AI 语境解释悬浮卡片弹出后，点击句子的悬浮操作框，popover 没有关闭。

- [ ] AI 语境解释显示真实音标
  - 结果：未通过
  - 问题：term chip 附近显示“暂无音标”，需要优化查词 prompt 和保存字段，尽量让 AI 返回 IPA / phonetic。

- [x] 已标注词组复用旧解释
  - 结果：通过
  - 问题：再次点击已标注词可以直接打开旧解释。

- [ ] Close Reading 模块默认全部收起
  - 结果：未通过
  - 问题：右侧 Close Reading 默认展开过多，信息密度太高，应默认全部收起或只展开当前/第一个模块。

- [ ] 左侧 Articles 可完全收起
  - 结果：未通过
  - 问题：左侧 Articles / Local reading library 只能调整大小，不能一键收起隐藏。

- [ ] 雅思读写迁移模式 Markdown 加粗正常
  - 结果：未通过
  - 问题：右侧卡片里出现 **表达** 这类 raw Markdown，没有被渲染成加粗。

---

### v0.3.9-r9 人工验收补充

- [ ] AI 语境解释 popover 尺寸适合阅读
  - 结果：未通过
  - 问题：悬浮卡片过小，内部内容拥挤，阅读体验差，需要默认更大并支持拖拽调整大小。

- [ ] AI 语境解释 popover 拖拽位置保持
  - 结果：未通过
  - 问题：popover 拖拽后，一滚动页面就回到初始位置，手动位置没有锁定。

- [ ] Reader dock 点击目标舒适
  - 结果：未通过
  - 问题：句子 dock / 划词 dock 被压得太小，按钮点击费劲。

- [ ] Settings 全局显示设置
  - 结果：未通过
  - 问题：字体设置只影响阅读区域，用户希望能设置全局字体大小；Settings 页面视觉粗糙，缺少 icon 和规范边距。

- [ ] Save 操作语义清晰
  - 结果：未通过
  - 问题：保存按钮分布和语义不够清楚，需要区分句子保存、词条保存、设置保存、精读编辑保存和自动保存状态。

---

### v0.3.9-r10 人工验收补充

- [ ] AI 语境解释 popover：默认尺寸明显大于 tooltip，正文区可滚动，header/footer 固定不随内容滚动出视野。
- [ ] Popover：右下角拖拽缩放；缩放时不误选中文；最小约 380×320、最大宽约 `min(640px, viewport-32)`、最大高度约 `viewport-80`。
- [ ] Popover：拖拽到一侧后，滚动 Reader 正文、右侧栏、**Layout 主滚动区（`main`）**、调整窗口宽度，卡片**不回到选词附近**，仅在屏幕内夹紧。
- [ ] Popover：点击「重置位置」后回到自动锚点；**尺寸**在重置后应与重置前一致（或与会话记忆一致）。
- [ ] Popover：关闭 / 切换句子 / 切换 term 后，再次打开应恢复自动定位行为（手动位已清空）。
- [ ] Dock：句子区 **「保存到句子库」** 与 **「已在句子库」** 状态；选词 **「加入生词本」** 与 **「已在生词本」**；按钮易点且不厚成卡片。
- [ ] Settings：修改 Global Font Size / Density / Page Margin / Theme / Reader 字号等后**无需**点「保存 AI 设置」即全局/阅读区生效，刷新后保持。
- [ ] Settings：修改 API Key 等后仅点「保存 AI 设置」写入；「清除 AI 设置」有 confirm 且不误删阅读偏好。
- [ ] Close Reading：AI 精读自动入库时，底部 **已自动保存 / 已更新句子库 / 手动编辑** 与 **「保存到句子库」** 次要按钮语义符合预期（已入库则不应再突出主按钮）。
- [ ] Vocabulary 词条详情：**标为已掌握 / 标为学习中 / 标记需复习 / 删除词条** 行为与文案可读。

### v0.3.9-r10-fix 人工验收补充（AI 开场白清理）

- [ ] AI 精读生成并自动入库后，正文**不以**「好的，我们开始分析…」「Sure, here is the analysis」等寒暄开头；应以 `【原句】` / `## …` / 编号小节等正式结构开头。
- [ ] 编辑精读 →「保存修改」后，若编辑区顶部曾粘贴寒暄行，保存后句子库 / 右侧展示**不再保留**该行。
- [ ] 粘贴带寒暄的讲义后保存（或先「规范化为 Markdown」再保存），最终入库正文从正式板块起笔。
- [ ] Sentence Bank / Review 中**旧数据**若曾含开场白，打开后展示应从正式板块开始（`sanitizeAnalysisContent` 在读库 normalize 时生效）。
- [ ] 以「【原句】」开头且正文含 `Good, ...` 的句子**不被**误删正文（sanitizer 只剥离开头非正式行）。

---

### v0.4.1-dictionary 人工验收结果

- [x] Reader 本地查词不调用 AI
  - 结果：通过
  - 问题：无

- [ ] 常见词 / 短语 / lemma 命中正常
  - 结果：部分通过
  - 问题：普通词和短语可命中，但 studies → study 这类 lemma 不能命中，需要修复保守词形还原规则。

- [x] Settings 可导入 JSON / CSV 词典
  - 结果：通过
  - 问题：无

- [x] importedDictionary 优先于 built-in
  - 结果：通过
  - 问题：导入 adverse 后可优先命中 imported dictionary。

- [x] 加入生词本后 Vocabulary 自动补全词典字段
  - 结果：通过
  - 问题：无

- [x] Vocabulary 详情页显示完整词典信息
  - 结果：通过
  - 问题：无

- [x] Review 答案区复用词典字段
  - 结果：通过
  - 问题：无

- [x] Backup 导出包含 importedDictionary 且不含 API Key
  - 结果：通过
  - 问题：无

- [x] npm.cmd run v0.4:smoke 通过
  - 结果：通过
  - 问题：无

### v0.4.1-dictionary 人工验收补充

- [ ] Reader 阅读标题与进度悬浮显示
  - 结果：未通过
  - 问题：阅读过程中当前文章标题和阅读进度没有 sticky/floating 显示，滚动后上下文感弱。

- [ ] 本地查词 Popover 视觉
  - 结果：未通过
  - 问题：本地查词结果可用，但视觉像普通 bullet list，不够精致；字段层级、释义、例句、来源、按钮区需要重新排版。
