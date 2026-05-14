# Manual Testing Checklist

Use this checklist before tagging a local MVP build.

## Dashboard

- Page loads without errors.
- Header and short product description are visible.
- Import article entry navigates to `/import`.
- Featured article links open Reader.
- Stats render even when localStorage is empty.

## Import

- Empty title shows a clear validation message.
- Empty content shows a clear validation message.
- Very short content shows a clear warning.
- Save and Read is disabled while saving.
- Saved article appears in Reader and is selected.
- Paragraph splitting does not create empty paragraphs.
- Cancel returns to Dashboard.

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

## v0.3.9-r2（手动测试 — 结果不填）

- Reader：单词与跨行词组划选后，Term Tools 是否在选区**上方或下方**且与选区有可见间隙（约 8–12px）、**完全不遮挡**高亮文字；空间不足时是否自动翻面。
- Reader：Term Tools 与 Sentence Tools **不重叠**；点击条外正文阅读时，空白处不因透明层误挡（宿主 `pointer-events-none`）。
- Reader：依次点本地查词 / AI 解释 / 加入生词 / 标记重点 / 添加笔记后，**划词高亮仍保留**。
- Close Reading：粘贴标准【1.…】【9.…】讲义，`一键排版` 后右侧模块是否为 **原句 / 核心理解 / 细节拆解 / 雅思阅读 / 写作迁移 / 轮到你仿写** 分组，且小节顺序与原文一致、无丢段。
- Vocabulary：折叠摘要无 raw Markdown；展开后中英释义、例句等含 `**`、列表时是否正确渲染。
- Review：点「显示答案 / 显示分析」后，答案区是否**自动滚入视口**；中英释义、翻译、AI 是否支持 Markdown。
- Review：点「认识 / 不认识」或句子侧「已掌握 / 继续学习」后，本轮统计是否变化；「不认识」的词/句是否出现在复盘列表；「只复习不认识」「重置本轮」是否符合预期（刷新后复盘清零属预期）。

---

### 1. Reader 句子工具条 / 划词工具条

- [x] 点击句子后能显示句子工具条
  - 结果：通过
  - 问题：位置基本可用

- [ ] 选中词/词组后 Term Tools 贴近选中内容且不遮挡
  - 结果：未通过
  - 问题：Term Tools 虽然贴近 selected term，但覆盖了选中的文字，容易误选 / 多选。

- [ ] mouseup 后 selected term 高亮保留
  - 结果：待复测
  - 问题：

- [ ] 点击本地查词 / AI 语境解释 / 加入生词后 selected term 不消失
  - 结果：待复测
  - 问题：

---

### 2. Close Reading 层级

- [ ] 一键排版后能识别中文精读讲义结构
  - 结果：未通过
  - 问题：仍然不能很好识别【原句】【1. 句子主干】【2. 句子核心意思】【雅思阅读重点】【同义替换】【写作迁移】【句式模板】【仿写示范】【轮到你仿写】这类层级。

- [ ] Close Reading 右侧展示有清晰一级模块 / 二级小节
  - 结果：未通过
  - 问题：层级划分仍然不好用，模块与小节关系不清楚。

- [ ] 一键排版不丢内容、不乱序
  - 结果：待复测
  - 问题：

---

### 3. Vocabulary 页面

- [ ] Vocabulary 折叠态摘要不显示 raw Markdown
  - 结果：待复测
  - 问题：

- [ ] Vocabulary 展开态本地词典支持 Markdown 渲染
  - 结果：未通过
  - 问题：本地词典信息仍以普通文本显示，Markdown 层级没有被渲染。

- [ ] Vocabulary 展开态 AI 语境解释显示正常
  - 结果：待复测
  - 问题：

---

### 4. Review Center

- [ ] Review 生词答案区中文释义支持 Markdown 渲染
  - 结果：未通过
  - 问题：中文释义没有 Markdown 渲染。

- [ ] Review 生词答案区英文释义支持 Markdown 渲染
  - 结果：未通过
  - 问题：英文释义没有 Markdown 渲染。

- [ ] 点击“显示答案”后答案区域自动进入视野
  - 结果：未通过
  - 问题：点击显示答案后仍需要往下滑动，用户体验差。

- [ ] Review 有基础复盘工具
  - 结果：未通过
  - 问题：缺少复盘总结，例如本轮认识/不认识数量、错词列表、重新复习错词等。

---

### 5. Settings / Backup / Version

- [ ] Settings 显示 Version / Last Updated
  - 结果：待复测
  - 问题：

- [ ] Backup 导出包含 appVersion / appLastUpdated / exportedAt
  - 结果：待复测
  - 问题：

---

### v0.3.9-r2 修复重点

- Term Tools 改为浮在 selected term 上方并留出 8-12px 间距，不覆盖文字。
- Close Reading / 一键排版必须专门识别中文讲义层级结构。
- Vocabulary 本地词典内容用 MarkdownContent 渲染。
- Review 答案区中文释义 / 英文释义 / AI 解释统一用 MarkdownContent 渲染。
- Review 点击显示答案后自动滚动到答案区。
- Review 增加基础复盘工具。
