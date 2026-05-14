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

### v0.3.9-r9（手动测试 — 结果不填）

- [ ] AI 语境解释 popover：打开后依次在 **句 dock、划词 dock、当前句文本、其他句、右侧 Close Reading、正文空白** 松开鼠标，确认关闭语义符合预期（空白仍清 active/选词；他句切换 active；popover 内操作不误关）。
- [ ] Esc 顺序：popover → 选词 → 取消句；dock 上按钮点击仍有正常反馈。
- [ ] 音标：新查词常见词是否出现 `/.../`；旧缓存 explanation 含 IPA 是否自动显示；「无稳定 IPA」类说明是否展示。
- [ ] Close Reading：一级模块默认收起；「全部展开 / 收起」；换句后回到默认收起。
- [ ] Articles：收起 / 展开、刷新保持、展开后拖拽宽度仍可用。
- [ ] IELTS Coach / 写作迁移 / 仿写区：不再出现裸露 `**表达**`、`**功能**` 等。