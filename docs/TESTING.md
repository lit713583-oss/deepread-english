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

### v0.3.9-r6 手动测试项（结果不填）

- [ ] Reader：点击句子后 unified action dock 固定在 active sentence 下方；空间不足时上翻；与正文保持明显安全距离，不遮挡文字。
- [ ] Reader：dock 视觉为独立 UI 层，Sentence Actions 与 Term Actions 分区清楚，按钮高度 / 圆角 / 边框 / 阴影统一。
- [ ] Reader：选择 active sentence 中的单词或词组后，Term Actions 显示 term chip；长词组截断且 hover title 可见。
- [ ] Reader：点击“AI 语境解释”后生成解释，并在正文对应 term 上出现持久 saved annotation 标记。
- [ ] Reader：刷新页面后，已保存 term annotation 仍恢复显示。
- [ ] Reader：再次点击已标注词 / 词组时直接显示旧 AI 解释，不重新发起 AI 请求。
- [ ] Reader：同一句里保存多个 term annotation 后，每个都能单独点击查看对应解释。
- [ ] Reader：selected term、saved term annotation、重点 / 笔记三种视觉状态不互相覆盖到不可辨认。
- [ ] Reader：点击阅读区空白处关闭 term panel / term actions，但保留 active sentence 与已保存 annotation。
- [ ] Reader：Esc 第一次清除 selected term 与 term panel，第二次再取消 active sentence。
- [ ] Close Reading：编辑精读中直接粘贴原始中文精读文本（含【原句】【1. 句子主干】…【9. 轮到你仿写】），不点“规范化为 Markdown”，保存后右侧立即多模块 / 多 section。
- [ ] Close Reading：`【一、...】`、`【（一）...】`、`1. xxx`、`2、xxx`、`三、xxx`、`**句子结构**`、`xxx：` 等标题可被直接识别。
- [ ] Close Reading：行首 `**xxx**` 有明显视觉变化，结构类内容能形成结构卡片或子标题。
- [ ] Close Reading：同义替换能表格 / 成组展示；写作迁移 / 句式模板 / 仿写示范与普通段落有区别。
- [ ] Close Reading：“轮到你仿写”显示为单独练习区，不混在普通正文里。
- [ ] Vocabulary：点击词条主区域进入 `/vocabulary/:id`。
- [ ] Vocabulary：点击“查看详情”进入详情页；点击“展开 / 收起”只展开或收起，不跳转。
- [ ] Vocabulary：删除 / 状态切换不会触发详情页跳转；详情页无音标时显示“暂无音标”。
- [ ] Dashboard：首页顶部标题区、导入按钮、Stats、Featured Articles、Recently Added Words 左右边界与间距统一。
