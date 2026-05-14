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

## v0.3.9-r4（手动测试 — 结果不填）

- [ ] Reader：激活句后，句子与划词操作合并为 **停靠栏**，出现在句下方或上方；位置稳定、不随鼠标移动；划词区可见 **选中文本 chip**。
- [ ] Reader：跨行划词时停靠栏不遮挡选区任一行；不与激活句正文重叠。
- [ ] Reader：点击查词 / AI 解释 / 生词 / 重点 / 笔记后选词高亮仍保留；**Esc** 先清除选词（若右侧为划词面板则回到句面板）；句工具条「取消」仍取消整句激活。
- [ ] Close Reading：粘贴含【原句】【1. 句子主干】…【9. 轮到你仿写】的**原始**文本并保存，**不点**「规范化为 Markdown」，右侧仍能一级模块 + 小节分层；点「规范化为 Markdown」后格式更规整且不丢序。
- [ ] Close Reading：`strong` / 小标题在正文中与正文区分明显。
- [ ] Vocabulary：从列表进入 **`/vocabulary/:id`** 详情页；音标与 Markdown 正常；状态切换与删除后列表一致。
- [ ] Dashboard：Hero 卡片与下方 Stats / Featured / Recent 左缘与 gutter 统一；导入按钮与标题区对齐自然。

（本轮说明见 `docs/QUICK_START.md`、`docs/COMPLETE_DELIVERY.md`。）