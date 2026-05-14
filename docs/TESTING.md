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

## v0.3.9-r8 手动测试项（结果不填）

- [ ] 在 Reader 选中单词 / 词组后点击“AI 语境解释”，popover 默认贴近选区且不遮挡 selected term。
- [ ] 当右侧空间不足时，term popover 能自动换到左侧 / 下方 / 居中兜底，并且不压住 action dock。
- [ ] 拖拽 term popover header 后，卡片随鼠标移动且不会拖出 viewport；拖拽时正文不被选中。
- [ ] 点击“重置位置”后，term popover 回到自动定位位置。
- [ ] 点击 popover 外部会关闭 popover；点击 active sentence 只关闭 popover，不取消 active sentence；点击真正正文空白按 r7 规则取消句子与 dock。
- [ ] Term popover 中显示 phonetic / IPA / pronunciation；没有来源时显示“暂无音标”。
- [ ] Vocabulary 中已有音标的词，打开已保存 term annotation 时能复用音标；刷新后音标仍在。
- [ ] AI 语境解释命中已有 annotation 时直接打开旧 popover，不重新调用 API。
- [ ] “轮到你仿写 / Practice”区批改一次后，历史记录入口出现，并显示用户仿写、批改摘要、时间、provider / model。
- [ ] 刷新页面后，当前题历史记录仍存在；点击历史项能重新打开批改结果 popover。
- [ ] 历史记录支持复制批改结果、删除单条、confirm 后清空当前题历史。
- [ ] Settings 中可选择“雅思读写迁移”；Reader 右侧 Purpose 中也能快速切换该模式。
- [ ] 使用“雅思读写迁移”生成精读后，结果包含主干、核心意思、语法、雅思阅读重点、同义替换、写作表达、句式模板、仿写任务。
- [ ] 该模式输出保存后，Close Reading direct parser 仍能多模块、多 section 展示。
