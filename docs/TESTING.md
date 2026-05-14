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

## v0.3.9-r3（手动测试 — 结果不填）

- [ ] Reader：单行划词 — Term Tools 与正文间距约 12px，不遮挡选区高亮；点击工具条按钮后选区仍保留。
- [ ] Reader：跨两行 / 多行划词 — Term Tools 不与任一行的选区矩形重叠；窗口压矮时条翻到下方或侧向仍不压字。
- [ ] Reader：Term Tools 与 Sentence Tools 同时出现时互不遮挡或可接受避让。
- [ ] Close Reading：一级模块仍清晰；小节为卡片标题 + 正文；「句子主干」类为结构卡；「核心意思 / 大意」为摘要卡样式；细节区 `**短标题**` 行呈现为局部小标题；雅思小节含「定位词 / 同义替换…」标签行时可分块；写作迁移含「示范 1…」时可分卡；仿写区有虚线框与底部占位提示。
- [ ] Close Reading：一键排版与「按当前模式整理顺序」后内容不丢、不乱序。
- [ ] Vocabulary：有 `phonetic` / `ipa` / `pronunciation` 或本地词典音标时折叠 / 展开均可见；无音标时显示「暂无音标」且不报错；展开态 Markdown 仍正常。
- [ ] Dashboard：标题区与「导入文章」垂直居中；统计栅格与 Featured / Recent 左右边界与 gutter 一致；两处 View All 靠右对齐。

（本轮修复说明见 `docs/QUICK_START.md`、`docs/COMPLETE_DELIVERY.md`、`docs/ALPHA_NOTES.md`。）