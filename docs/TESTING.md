# Manual Testing Checklist

Use this checklist before tagging a local MVP build.

## v0.4.2-r7 Dictionary UX Stabilization（手动测试 — 结果不填）

### Reader Popover Local / AI Tabs
- [ ] 选中单词或词组后自动打开 popover，默认显示"本地词典"tab。
- [ ] 点击"AI 语境"tab 不会丢失本地词典内容。
- [ ] AI 未生成时，AI tab 显示"生成 AI 语境解释"按钮，不自动请求。
- [ ] 点击"生成 AI 语境解释"后，同一 popover 内显示 AI 结果。
- [ ] 生成后可在 Local / AI 两个 tab 之间自由切换。
- [ ] 已生成 AI 的 term 再次打开时可直接显示缓存结果。
- [ ] Local tab 查不到词时显示 empty state，引导用户切到 AI tab。
- [ ] "加入生词本"区分 tab：Local tab 加入为 local_dictionary，AI tab 加入为 ai_context。
- [ ] Popover drag / resize / position lock 不因 tab 切换而破坏。

### AI 不自动触发
- [ ] 选词后只打开 Local tab，不自动调用 AI。
- [ ] 切换文章、滚动、resize 等操作不触发 AI。
- [ ] 只在用户主动点击"生成 AI 语境解释"时才调用 AI。

### Vocabulary Detail Sticky Header
- [ ] Vocabulary Detail 页滚动时 word / phonetic / badges / actions 一直在顶部可见。
- [ ] Sticky header 不遮挡顶部导航栏。
- [ ] 操作按钮横向排列（标为已掌握、标为学习中、标记需复习、删除词条）。
- [ ] 桌面端横向排布；窄屏时可以换行。

### Vocabulary Detail 本地词典和 AI 语境左右两栏
- [ ] 同时有本地词典和 AI 语境的词条，详情页左右两栏显示。
- [ ] 只有本地词典的词条，全宽显示本地词典，不显示 AI 空区域。
- [ ] 只有 AI 语境的词条，全宽显示 AI 语境，并显示原文句子。
- [ ] 都没有的词条，显示基础手动词条信息。
- [ ] AI 语境区域显示原文句子、AI Markdown 解释、provider/model/generatedAt。

### Source Badge 统一
- [ ] 本地词典来源显示 ECDICT / Built-in / Imported。
- [ ] AI 语境来源显示"AI 语境"。
- [ ] 同时有本地词典和 AI 语境的词条显示两个 badge。
- [ ] 旧数据没有 sourceType 时不崩溃。

### 回归
- [ ] ECDICT 查词仍可用。
- [ ] 文章切换正常。
- [ ] 阅读进度保存正常。
- [ ] Popover drag / resize / position lock 正常。

### v0.4.2-r7 人工验收结果

- [x] Reader 查词 popover 默认打开本地词典 tab
  - 结果：通过
  - 问题：无

- [x] AI 语境 tab 不自动调用 AI
  - 结果：通过
  - 问题：只有点击生成按钮后才调用 AI。

- [x] AI 语境生成后不覆盖本地词典
  - 结果：通过
  - 问题：Local / AI 可在同一个 popover 内切换。

- [ ] 已缓存 AI 解释可复用
  - 结果：未通过
  - 问题：关闭 popover 后再次点击同一个已经 AI 解释过的词，切到 AI 语境 tab 后没有显示旧 AI 解释，需要重新请求 API；即使已加入 Vocabulary 也没有恢复旧解释。

- [x] 拖选词组后自动打开本地词典 tab
  - 结果：通过
  - 问题：无

- [x] 本地查词未命中时可手动进入 AI 语境
  - 结果：通过
  - 问题：不会自动调用 AI。

- [x] Vocabulary 列表 source badge 统一
  - 结果：通过
  - 问题：ECDICT / Built-in / Imported / AI 语境 / Manual 显示正常。

- [x] 同一词条可显示 ECDICT + AI 语境双 badge
  - 结果：基本通过
  - 问题：需要 r8 修复 AI 缓存恢复与合并后进一步确认。

- [x] Vocabulary Detail sticky header 正常
  - 结果：通过
  - 问题：顶部 word / 音标 / badge / actions 可见，但两栏美学仍需统一。

- [x] 只有本地词典的词条不显示 AI 空区域
  - 结果：通过
  - 问题：无

- [x] 同时有本地和 AI 的词条使用左右两栏展示
  - 结果：基本通过
  - 问题：本地词典和 AI 语境解释的视觉风格不统一，需 r8 polish。

- [x] AI 语境词条保留原文句子
  - 结果：通过
  - 问题：无

- [x] Popover drag / resize 回归正常
  - 结果：基本通过
  - 问题：popover 默认位置离选中词过远，常出现在右下角，需 r8 修正默认锚点。

- [x] ECDICT 查词和文章切换回归正常
  - 结果：通过
  - 问题：无

### v0.4.2-r7 验收结论

- 结论：部分通过
- 是否建议打 tag：不建议
- 下一步：v0.4.2-r8 修复 popover 锚点、AI 缓存恢复、Vocabulary Detail 美学统一，并加入 Web Speech API 朗读。
- 备注：r7 建立了 Local / AI tab 结构和 Vocabulary Detail 新布局，但缓存恢复、默认定位和朗读体验仍需收口。

## v0.4.2-r8 Dictionary Popover Anchoring, AI Cache Restore, Vocabulary Detail Polish and Speech（手动测试 — 结果不填）

### Popover 默认锚点
- [ ] 单击 word 后 popover 出现在 word 附近（上方或下方），不是右下角。
- [ ] 拖选 phrase 后 popover 出现在 phrase 附近。
- [ ] 关闭后重新点击同词，仍然回到同词附近，不复用旧的右下角位置。
- [ ] 手动拖动后滚动不乱跳。
- [ ] 重置位置按钮恢复到 selected term 附近。
- [ ] 如果 selected term 已滚出视口，popover 停留在最近安全边界，不跳到右下角。

### AI 语境缓存恢复
- [ ] 对某词生成 AI 后，关闭 popover，再点同词，AI tab 直接显示旧解释。
- [ ] 加入生词本后，再点同词，AI tab 仍直接显示旧解释。
- [ ] 不出现重复 API 请求。
- [ ] 对已有 local_dictionary 的词条，AI 加入生词本后合并到同一条（不创建重复词条）。
- [ ] Vocabulary 中同一个词可以同时有本地词典和 AI 语境 badge。

### Vocabulary Detail 两栏视觉统一
- [ ] 本地词典和 AI 语境使用统一的 vocab-detail-section 卡片样式。
- [ ] 只有本地的词条全宽显示，无 AI 空卡。
- [ ] 只有 AI 的词条全宽显示，含原文句子。
- [ ] sticky header 正常。

### Web Speech API 朗读
- [ ] 打开查词 popover 时，若开启 auto pronounce，会朗读单词。
- [ ] 点击 speaker 按钮可朗读单词。
- [ ] speechSynthesis 不支持时不崩（按钮隐藏或 disabled）。
- [ ] 不调用 AI API。
- [ ] Settings 中可开关 "查词时自动朗读单词"。

### 回归
- [ ] ECDICT 查词正常。
- [ ] 文章切换正常。
- [ ] Popover drag / resize / position lock 正常。

### v0.4.2-r8 人工验收结果

- [ ] Popover 默认贴近选中词且不遮挡选区
  - 结果：未完全通过
  - 问题：Popover 会出现在选中词附近，但有概率盖住选中的单词或词组。

- [ ] ECDICT 字段展示正确
  - 结果：未通过
  - 问题：部分词条音标显示成 /github.com/，说明 source/license/attribution 字段污染了 phonetic 展示。

- [ ] answer 等常见词可命中 ECDICT
  - 结果：未通过
  - 问题：完整 ECDICT 导入后，answer 仍显示本地词典未收录，需要修 lookup 或 parser。

- [x] Web Speech API 朗读单词可用
  - 结果：基本通过
  - 问题：朗读可用，但浏览器默认声音较生硬；离线自然语音需后续调研 Piper 等本地 TTS 方案。

- [ ] 选中句子操作条支持朗读句子
  - 结果：未通过
  - 问题：当前句子操作条没有朗读句子按钮。

- [ ] AI 语境解释缓存可恢复
  - 结果：未完全通过
  - 问题：关闭 popover 后再次点击同词，AI tab 有时仍不能显示旧解释；已加入生词本后也可能要求重新请求 API。

- [ ] Vocabulary Detail 本地词典与 AI 语境两栏视觉统一
  - 结果：未完全通过
  - 问题：两栏样式有所统一，但 AI 区和本地区仍有分类错误和重复内容。

- [ ] 纯本地词条不显示 AI 空区域
  - 结果：未通过
  - 问题：只从本地词典加入的词仍会显示 AI 语境区域。

- [ ] Vocabulary Detail sticky header 专业化
  - 结果：未通过
  - 问题：顶部像大悬浮框，不像页面标题栏；返回按钮滚动后会消失。

### v0.4.2-r8 验收结论

- 结论：未通过，需要 r9 修复。
- 是否建议打 tag：不建议。
- 下一步：v0.4.2-r9 修复 popover 遮挡、字段污染、answer 查词、句子朗读、上下文缓存与 Vocabulary Detail 分类。
- 备注：r8 完成了初步锚点、缓存和朗读功能，但仍存在字段污染、缓存恢复不稳、详情页分类错误等阻断问题。

## v0.4.2-r9 Dictionary UX Bugfix Closeout（手动测试 — 结果不填）

### Popover 不遮挡选词
- [ ] 单击页面中间单词，popover 不盖住单词。
- [ ] 拖选跨行词组，popover 不盖住任何一行选区。
- [ ] 关闭再打开，重新贴近当前词，不复用旧位置。
- [ ] reset position 恢复到 selected term 附近。

### 字段污染
- [ ] 不再出现 /github.com/ 音标。
- [ ] 不再出现 /MIT/、/ECDICT/ 假音标。
- [ ] 音标缺失时显示"暂无音标"。

### 查词覆盖
- [ ] answer 命中 ECDICT。
- [ ] equipped / affected / environment 命中合理原形。
- [ ] 未命中时 empty state 显示 debug 信息。

### 句子朗读
- [ ] 选中句子后点击"朗读句子"能读整句。
- [ ] 不调用 AI API。
- [ ] speechSynthesis 不支持时按钮 disabled。

### 同一词多句子 context
- [ ] 同一个词在不同句子中生成 AI，不互相覆盖。
- [ ] Vocabulary 详情能看到最近的上下文和原文句子。
- [ ] 不创建多个重复 word 卡片（除非不同 selectedText phrase）。

### Vocabulary Detail 显示分类
- [ ] 纯本地词条不显示 AI 区域。
- [ ] 纯 AI 词条不显示伪本地词典。
- [ ] 本地 + AI 词条不重复字段。
- [ ] AI 区域只展示 AI 内容（不混入本地词典字段）。
- [ ] 本地词典区域只展示本地内容。

### Vocabulary Detail topbar
- [ ] 滚动 Vocabulary Detail，返回按钮、word、actions 一直可见。
- [ ] 顶部看起来是标题栏，不是大浮框。

### 回归
- [ ] ECDICT 查词正常。
- [ ] 文章切换正常。
- [ ] Popover drag / resize / position lock 正常。

### v0.4.2-r9 人工验收结果

- [ ] Sentence Action Dock 不遮挡选中句子
  - 结果：未通过
  - 问题：未查词时 dock 尚可；一旦查词 popover 打开，句子操作条会挪位置并遮挡选中句子。

- [ ] Popover 不遮挡选中词
  - 结果：未完全通过
  - 问题：Popover 有时贴近选词，但仍可能配合 dock 造成遮挡，需要统一 collision 处理。

- [x] phonetic 字段不再显示 github.com / URL / MIT / ECDICT
  - 结果：基本通过
  - 问题：仍需继续观察，但本轮未再重点发现 /github.com/。

- [x] answer / equipped / affected / environment 查词覆盖
  - 结果：基本通过
  - 问题：answer 等词可继续回归测试。

- [x] 句子操作条支持朗读句子
  - 结果：通过
  - 问题：无。

- [ ] 同一词不同句子的多个 context 不互相覆盖
  - 结果：未通过
  - 问题：同词不同句子生成 AI 并加入生词本后，Vocabulary Detail 里看不到多个上下文记录。

- [ ] Vocabulary Detail 本地词典与 AI 语境分类清晰
  - 结果：未通过
  - 问题：存在重复字段、AI 区混入本地词典内容、纯本地词条仍显示 AI 区等问题。

- [ ] Vocabulary Detail sticky topbar 专业化
  - 结果：未通过
  - 问题：topbar 仍不像页面标题栏，视觉和内容不统一。

### v0.4.2-r9 验收结论

- 结论：未通过，需要 r10 修复。
- 是否建议打 tag：不建议。
- 下一步：v0.4.2-r10 修复 dock 遮挡、popover UI、contexts 显示和 Vocabulary Detail topbar / 分类。
- 备注：r9 修复了一部分查词和朗读问题，但 Reader dock 与 Vocabulary Detail 仍存在阻断级体验问题。

## v0.4.2-r10 Reader Dock Non-overlap + Dictionary Popover UX + Vocabulary Context Detail Fix（手动测试 — 结果不填）

### Reader 句子操作条不遮挡
- [ ] 查词后 sentence dock 不遮挡 active sentence
- [ ] popover 与 dock 同时存在时不遮挡选词
- [ ] 页面中间选词、跨行选词，dock 不覆盖句子
- [ ] 打开查词 popover 后 dock 不跳到句子上方或中间
- [ ] 滚动时 active sentence 仍在视口内，dock 跟随但不遮挡文字
- [ ] active sentence 移出视口，dock 停在最近安全边界，不跳右下角

### Popover 本地词典内容分区
- [ ] popover 本地词典内容分区清晰（主释义卡 → 释义 → 用法/搭配 → 例句 → 词族/标签/来源）
- [ ] 主释义卡显示 word / partOfSpeech / 中文释义 / 英文释义 / 命中方式
- [ ] 释义区不把所有 definition 堆成巨大段落
- [ ] 遇 \n、分号、多词性时拆行显示
- [ ] 例句不和释义混在一起
- [ ] source URL 只出现在来源区，不出现在音标或释义里
- [ ] 空状态不撑大（显示词条 + 提示 + 切 AI 按钮）
- [ ] 底部复制/加入生词本/生成AI按钮稳定可见，不被内容挤走
- [ ] studies / studying / agriculture / economic 显示清晰可读

### 多 context 可见
- [ ] 同词不同句子生成 AI 并加入生词本后，Vocabulary Detail 可见多个 context
- [ ] 后一个 context 不覆盖前一个
- [ ] 多条 context 用 accordion 显示，默认展开最近一个
- [ ] 每条 context 显示 sourceSentence / selectedText / AI explanation / metadata

### Vocabulary Detail 分类正确
- [ ] 纯本地词条无 AI 区
- [ ] 纯 AI 词条无伪本地区
- [ ] 本地 + AI 无重复字段
- [ ] 本地词典栏展示 dictionary data，不混入 AI context
- [ ] AI context 不出现 phonetic / partOfSpeech / meaningCn / meaningEn（除非 AI Markdown 自然生成）

### Vocabulary Detail topbar 专业化
- [ ] topbar 像页面标题栏，不像悬浮大卡
- [ ] 返回按钮 sticky 可见
- [ ] 滚动 Detail 时 word / actions 一直可见
- [ ] 视觉：背景 subtle/frosted，只保留底部 hairline，无大圆角，高度克制
- [ ] topbar 不遮挡下面本地/AI 内容

### 回归
- [ ] ECDICT 查词正常
- [ ] 文章切换正常
- [ ] Popover drag / resize / position lock 正常
- [ ] 句子朗读正常
- [ ] Vocabulary 列表正常

### v0.4.2-r10 人工验收结果

- [ ] Sentence Action Dock 不遮挡选中句子
  - 结果：未通过
  - 问题：点击整句时尚可；但再点击句子中的词打开本地查词 popover 后，句子操作条会跳动并遮挡选中句子的一部分。

- [ ] 查词 popover 不遮挡选中词
  - 结果：未通过
  - 问题：页面中间位置选词时，popover 会盖住选中的词和句子。

- [ ] Popover 本地词典内容分区清晰
  - 结果：未通过
  - 问题：commercial 等词条的中英释义和英文 definition 混成大段，视觉难读，字面量 \\n 仍影响阅读。

- [ ] 同一词不同句子的多个 context 可见
  - 结果：未通过
  - 问题：同词不同句子生成 AI 并加入生词本后，Vocabulary Detail 里看不到多个上下文记录。

- [ ] Vocabulary Detail topbar 像页面标题栏
  - 结果：未通过
  - 问题：当前 topbar 像一整块巨大白色长方形卡片，视觉突兀。

- [ ] 本地 + AI 词条左右分栏
  - 结果：未通过
  - 问题：Vocabulary Detail 中本地词典和 AI 语境解释没有稳定左右分栏，布局仍混乱。

### v0.4.2-r10 验收结论

- 结论：未通过，需要 r11 修复。
- 是否建议打 tag：不建议。
- 下一步：v0.4.2-r11 修复 Reader overlay 硬避让、本地词典 popover 可读性、Vocabulary Detail subheader 与左右分栏。
- 备注：r10 修复了一部分数据逻辑，但 Reader 遮挡和 Vocabulary Detail 视觉结构仍未达到可用标准。

## v0.4.2-r11 Reader Overlay + Vocabulary Detail UI Final Fix（手动测试 — 结果不填）

### Reader overlay 硬避让
- [ ] dock + popover 同时存在时不遮挡句子
- [ ] popover 不遮挡选词
- [ ] 打开/关闭 popover 时 dock 不跳到文字上
- [ ] 跨行词组 popover 不盖任何一行选区
- [ ] 页面中间选词 popover 和 dock 均不遮挡正文

### 本地词典 popover 可读性
- [ ] commercial 词条 UI 清晰（不显示大段粗体）
- [ ] ECDICT definition 不显示字面量 \\n
- [ ] 中文释义和英文释义分区显示
- [ ] 英文定义默认最多显示 3 条，可展开更多
- [ ] 主释义卡只显示 1-2 行核心释义
- [ ] source URL 只显示在来源区，不出现在音标或释义

### Vocabulary Detail topbar
- [ ] topbar 不像大卡片（无大圆角、无大阴影、高度克制）
- [ ] 返回按钮 sticky 可见
- [ ] word / 音标 / badges / actions 紧凑排列
- [ ] 滚动时 sticky 但视觉像 nav subheader

### Vocabulary Detail 左右分栏
- [ ] 本地 + AI 词条桌面端左右两栏
- [ ] 左栏只放本地词典，右栏只放 AI 语境
- [ ] 纯本地词条不显示 AI 区
- [ ] 纯 AI 词条不显示本地区
- [ ] 多 context 可见多条，默认展开最近一条

### 回归
- [ ] ECDICT 查词正常
- [ ] 文章切换正常
- [ ] Popover drag / resize / position lock 正常
- [ ] 句子朗读正常

## v0.4.2-r12 Overlay Architecture Reset（已回滚）

v0.4.2-r12 因破坏 Reader 三栏布局（Reader Tools 跑到主阅读区、右侧大片空白、文章正文不可读）已回滚到 r11。
r12 的格式化和布局改动拆分到 v0.4.2-r12-safe 中安全实现。

## v0.4.2-r12-safe Dictionary Display Formatting Fix（手动测试 — 结果不填）

### ECDICT literal \n 清洗
- [ ] commercial / studying 无 literal \n
- [ ] ECDICT definition 行正确拆分
- [ ] 中文释义、英文释义、英文定义、例句、来源分区清晰

### 本地词典展示可读性
- [ ] 主释义只显示核心中文和核心英文
- [ ] 英文定义默认最多显示前 3 条，可展开更多
- [ ] source URL / GitHub / MIT / ECDICT attribution 只在来源区
- [ ] 不混入音标或释义区域
- [ ] 没有大段粗体文本

### 回归 — Reader
- [ ] Reader 三栏布局未被破坏
- [ ] Reader 查词 popover 定位行为没有变化
- [ ] Reader Tools 仍留在右侧面板
- [ ] 句子操作条定位无变化

### 回归 — Vocabulary
- [ ] Vocabulary Detail 本地词典展示更清晰
- [ ] ECDICT 查词正常
- [ ] 文章切换正常

## v0.4.2-r12-reader Reader Interaction + Dictionary Display Fix（手动测试 — 结果不填）

### 首次点击只激活句子
- [ ] 首次点击单词 → 仅激活句子，不打开 popover
- [ ] 已激活句内第二次点击单词 → popover 正常打开
- [ ] 拖选词组首次激活 → 仅激活句子，不打开 popover
- [ ] 双击单词 → popover 正常打开

### 句子操作条不遮挡
- [ ] Popover 打开时 dock 不覆盖 active sentence 文字
- [ ] 视口高度变化后 dock 适应不遮挡

### Popover 点击 dock 不闪烁
- [ ] Popover 打开时点击 dock 按钮 → 无闪烁

### 本地词典可读性
- [ ] 英文释义 12px medium slate-700，清晰可读
- [ ] 中文释义 1-2 行时无重复章节
- [ ] 章节标签大小合适易扫描

### Vocabulary Detail 布局
- [ ] 本地 + AI 数据 → 两栏网格（1.2fr | 0.8fr）
- [ ] 仅本地或仅 AI → 单列布局

## v0.4.2-r12-reader-hotfix Reader Interaction + Vocabulary Detail Refinement（手动测试 — 结果不填）

### Reader 阻断修复
- [ ] 文章标题不会显示正文文字（sanitizeTitle guard）
- [ ] 首次点击未激活句子的单词 → 只激活句子，单词不高亮，popover 不打开
- [ ] 页面中间选词 → popover 不盖住选中词和句子
- [ ] popover 打开/关闭时 dock 不跳、不遮挡句子
- [ ] dock 按钮点击 → popover 无闪烁

### 本地词典 popover
- [ ] 内容分区有分割线，层级清晰（主释义 / 分项 / 来源）

### Vocabulary Detail
- [ ] 内容充实的本地+AI 词条 → 两栏
- [ ] 内容单薄的本地+AI 词条 → 单列（不硬撑两栏）
- [ ] topbar 克制（更扁、更透明）
- [ ] 卡片更轻（无阴影、更小圆角）

## v0.4.2-r13-reader-vocab-stability Reader Interaction + Vocabulary Final Fix（手动测试 — 结果不填）

### Reader 交互
- [ ] 首次点击新句子 → 只激活句子，不选中单词，不清除旧选词残留
- [ ] 第二次在 active 句内点击单词 → 正常选中并打开查词
- [ ] Popover 不盖住选中词和句子（含边缘情况）
- [ ] 标题不显示正文文字（title guard 三层校验）

### 本地词典 UI
- [ ] 词典 popover 字号统一为 3 档，英文清晰可读
- [ ] Source badge 只在底部来源区，不在头部
- [ ] 半透明层叠减少，文字对比度提升

### Vocabulary Detail
- [ ] 本地+AI → 两栏网格稳定显示
- [ ] topbar 克制（透明、无阴影、只留 hairline）
- [ ] meta 行移出 sticky，减轻 sticky 高度
- [ ] 按钮轻量化（去边框去背景）

## v0.4.2-r14-reader-stability Reader Interaction Final Fix（手动测试 — 结果不填）

### Reader 交互核心
- [ ] 标题不再显示正文文字（三层阈值收紧）
- [ ] 首次点击新句子 → 只激活句子，不选中单词
- [ ] 句子操作条仅显示句子级操作，无选词区
- [ ] 选词操作（标记重点/笔记/取消）在 popover 底部
- [ ] 切换句子自动关闭旧 popover
- [ ] Popover 不盖住选中词和句子（大 gap 最后候选）

### 词典 UI
- [ ] primaryEn 13px，视觉与 primaryCn 同级
- [ ] Section 间距合理，分区清晰

### Vocabulary Detail
- [ ] 本地+AI 双栏等宽（minmax 1fr）
- [ ] topbar bg 40% 更透明

## v0.4.2-r15-reader-stability Dock Stability + AI Highlight + Vocab Polish（手动测试 — 结果不填）

### 句子操作条
- [ ] 打开 popover 后句子操作条不跳动、不重新定位
- [ ] 句子操作条仅显示本句操作（翻译/AI精读/保存/朗读/取消）

### Popover
- [ ] 查词 popover 不遮挡选中词和句子（gap 20）

### AI 精读原文联动
- [ ] AI 精读后原文中主语/谓语/宾语等核心成分按颜色高亮
- [ ] 右侧结构卡颜色与原文高亮颜色一致
- [ ] 同义替换表格无重复信息

### 标题
- [ ] 所有 fallback 统一为 Untitled Article

## v0.4.2-r6 Dictionary Lookup Reliability + One-Step Term Lookup + Vocabulary Source Split（手动测试）

### ECDICT Lookup Coverage（Reader 本地查词）
- [ ] 导入完整 ECDICT CSV 后，Reader 中选中 `climate` → 松开后自动打开本地查词 → 命中 ECDICT。
- [ ] 选中 `evidence` → 命中 ECDICT。
- [ ] 选中 `significant` → 命中 ECDICT。
- [ ] 选中 `conservationists` → 命中 ECDICT（lemma 匹配）。
- [ ] 选中 `butterflies` → 命中 ECDICT（lemma 匹配 `butterfly`）。
- [ ] 选中 `studies` → 命中 ECDICT（lemma override → `study`）。
- [ ] 选中 `changing` → 命中 ECDICT。
- [ ] 选中 `populations` → 命中 ECDICT（lemma 匹配 `population`）。
- [ ] 选中一个 ECDICT 中没有的词 → popover 显示空状态 + debug 信息（Query / Normalized / Tried / Provider）。
- [ ] 未命中时不自动调用 AI。

### Auto-Open Local Dictionary（选词松开自动查词）
- [ ] 点击某句话 → 只激活句子，不自动打开查词。
- [ ] 激活句子后，在该句内单击一个单词 → mouseup 后自动打开本地查词 popover。
- [ ] 激活句子后，拖选多个词 → mouseup 后自动打开本地查词 popover（phrase lookup）。
- [ ] 选中同一个词两次 → 不重复打开 popover。
- [ ] 关闭 popover 后再选同一个词 → 可以再次打开。
- [ ] 拖拽/resize popover 时不因 mouseup 重新定位。
- [ ] "本地查词" 手动按钮仍可用作备用。

### Vocabulary Source Tracking
- [ ] 从本地查词 popover 点"加入生词本" → Vocabulary 列表显示来源 badge（如 ECDICT / Built-in）。
- [ ] 从 AI 语境解释 popover 点"加入生词本" → Vocabulary 列表显示"AI 语境" badge，展示源句子片段。
- [ ] Vocabulary 详情页中 AI 语境词条显示原文句子 + AI 解释。
- [ ] 旧数据（无 sourceType）不崩，正常显示但不显示 badge 或显示默认。

### No Regression
- [ ] ECDICT 导入正常（Settings → ECDICT Local Dictionary Engine）。
- [ ] Custom 小词库导入正常。
- [ ] Reader 文章切换稳定。
- [ ] 本地查词 popover drag/resize/position lock 正常。
- [ ] Backup 导出包含新字段（sourceType / dictionaryProvider / aiContextMetadata）。

### v0.4.2-r6 人工验收结果

- [x] ECDICT 完整词库仍可用
  - 结果：通过
  - 问题：Settings 显示完整 ECDICT 已导入，entries / aliases 正常。

- [x] Reader 本地查词改为 async provider 后可命中 ECDICT
  - 结果：通过
  - 问题：climate / evidence / significant / studies / changing / populations 等可命中 ECDICT 或正确 fallback。

- [x] ECDICT alias 查询正常
  - 结果：通过
  - 问题：studies / studied / studying 可命中 study，changing 可命中 change，populations 可命中 population。

- [x] 点击句子只激活，不自动查词
  - 结果：通过
  - 问题：无

- [x] active sentence 内单击 word 后自动打开本地查词
  - 结果：通过
  - 问题：无

- [x] active sentence 内拖选 phrase 后自动打开本地查词
  - 结果：通过
  - 问题：无

- [x] 本地查词不会自动调用 AI
  - 结果：通过
  - 问题：只有点击 AI 语境解释按钮后才调用 AI。

- [x] 本地词典加入生词本后显示来源 badge
  - 结果：通过
  - 问题：Vocabulary 中能区分 ECDICT / Built-in / Imported 等来源。

- [x] AI 语境解释加入生词本后显示 AI 语境来源
  - 结果：通过
  - 问题：AI 语境词条保留原文句子和 AI 解释内容。

- [x] Popover drag / resize 回归正常
  - 结果：通过
  - 问题：无

- [x] 文章切换和阅读进度回归正常
  - 结果：通过
  - 问题：无

### v0.4.2-r6 验收结论

- 结论：通过
- 是否建议打 tag：暂不打 tag
- 下一步：v0.4.2-r7 Dictionary UX Stabilization
- 备注：r6 修复了 ECDICT async provider 未被 Reader 查询的核心问题，并打通了"选词自动本地查词 → AI 语境解释 → 生词来源区分"的学习链路。

## v0.4.2-r4 ECDICT BOM and IndexedDB KeyPath（手动测试 — 结果不填）

### ECDICT CSV with UTF-8 BOM
- [ ] 准备或使用带 UTF-8 BOM 的小型 ecdict-test.csv（header 第一列为 `﻿word`）。
- [ ] 点击 ECDICT "导入 ECDICT CSV"，选择此文件。
- [ ] 导入成功，不显示 IndexedDB keyPath 错误（`Failed to execute 'put' on 'IDBObjectStore'...`）。
- [ ] 导入完成后显示 entriesCount / aliasesCount / importedAt。
- [ ] Reader 中查词能命中 ECDICT 导入的词条。

### ECDICT entries / aliases KeyPath 校验
- [ ] 在 DevTools → Application → IndexedDB → deepread-dictionary 中检查 entries store，所有记录均有 `normalizedWord` 字段。
- [ ] 在 aliases store 中，所有记录均有 `normalizedAlias` 和 `normalizedWord` 字段。
- [ ] 无 `#name?` 记录出现在 entries 或 aliases store 中。

### ECDICT 导入失败不回写成功 meta
- [ ] 导入无效文件时，错误显示后可读中文提示（非 raw `IDBObjectStore` 错误）。
- [ ] 失败后 Settings 不显示 "已导入" 状态。
- [ ] 再次导入有效 ECDICT CSV 可成功。

### Custom 区域不受影响
- [ ] Custom "导入自定义 JSON / CSV 小词库" 导入普通 JSON 小词库正常。
- [ ] ECDICT guard 提示只出现在 Custom 区域。
- [ ] ECDICT 区域不显示 Custom 的 guard 提示。

## v0.4.2-r5 ECDICT Import Status Polish（手动测试 — 结果不填）

### ECDICT 成功状态颜色
- [ ] 导入小型 ECDICT CSV（无 #NAME? 行），顶部提示为绿色/蓝色 success 风格，非红色错误框。
- [ ] 导入含 #NAME? 行的 ECDICT CSV，顶部显示两条独立提示：绿色 success + amber warning。
- [ ] 导入无效 CSV（非 ECDICT 格式），顶部显示红色错误框。
- [ ] 导入空文件或缺失 header 的 CSV，顶部显示红色错误框。

### skippedRows / corruptedRows 文案
- [ ] 导入含 #NAME? 行的 ECDICT CSV 后，成功摘要中显示：
  - Imported: N
  - Aliases: N
  - Skipped: N（= skippedRows + corruptedRows）
  - Corrupted: N（= corruptedRows）
- [ ] 导入无 #NAME? 行的 ECDICT CSV，Skipped 和 Corrupted 均为 0 或隐藏。
- [ ] 文案不出现 "跳过 0 条" 同时 "corruptedRows = 1" 的矛盾情况。

### ECDICT 成功导入后清空 Custom guard 残留
- [ ] 先在 Custom 区域导入 ECDICT CSV，触发 guard 提示："检测到这像是 ECDICT CSV..."
- [ ] 然后在上方 ECDICT 区域成功导入同一文件。
- [ ] 确认 Custom 区域的 guard 提示已自动清空。
- [ ] 确认 ECDICT 区域不显示 Custom 的 guard 提示。

### ECDICT meta 状态卡片
- [ ] 导入成功后，meta 卡片显示：
  - Header: "已导入 ECDICT"
  - Source: ECDICT
  - License: MIT
  - Stats: Entries / Aliases / Skipped / Corrupted / Imported
- [ ] corruptedRows > 0 时，meta 卡片底部显示 amber warning，非红色错误。
- [ ] corruptedRows = 0 时，meta 卡片底部无 warning。
- [ ] 底部说明文字："大型 ECDICT 数据不会随普通 Backup 导出，可重新导入 CSV。"

### Custom 区域 guard 隔离
- [ ] Custom 区域导入 ECDICT CSV 时，显示友好拦截提示："检测到这像是 ECDICT CSV。请使用上方「ECDICT Local Dictionary Engine」导入，不要用普通词库导入。"
- [ ] 此提示只出现在 Custom 区域，不污染 ECDICT 区域。
- [ ] ECDICT 区域不显示 Custom 的 guard 提示。

### 回归测试
- [ ] Custom 区域导入普通 JSON 小词库正常，不受 ECDICT 状态影响。
- [ ] Custom 区域导入普通 CSV 小词库正常。
- [ ] ECDICT 区域导入非 ECDICT CSV 显示错误，不影响 Custom 区域。
- [ ] 两边状态互不污染，操作一边不影响另一边。

## v0.4.2-r3 Dictionary Import Button Wiring（手动测试 — 结果不填）

### Settings - ECDICT Local Dictionary Engine
- [ ] 点击 "导入 ECDICT CSV" 按钮弹出文件选择器，页面不刷新。
- [ ] 选择小型 ECDICT CSV 后显示导入进度条。
- [ ] 导入完成后显示 entriesCount / aliasesCount / corruptedRows / importedAt。
- [ ] 刷新 Settings 后仍显示已导入状态。
- [ ] 选择非 ECDICT CSV 文件，显示 "这不像原始 ECDICT CSV，请检查文件字段是否包含 word / translation / definition 等。" 错误，且此错误只出现在 ECDICT 区域。
- [ ] ECDICT 区域不显示 "检测到这像是 ECDICT CSV。请使用上方..." 这条提示。

### Settings - Custom Small Dictionary Import
- [ ] 点击 "导入自定义 JSON / CSV 小词库" 按钮弹出文件选择器。
- [ ] 选择普通 JSON 小词库文件，导入成功，显示导入条数。
- [ ] 选择普通 CSV 小词库文件，导入成功，显示导入条数。
- [ ] 选择 ECDICT CSV 文件，显示 "检测到这像是 ECDICT CSV。请使用上方「ECDICT Local Dictionary Engine」导入，不要用普通词库导入。" 此提示只出现在 Custom 区域。
- [ ] 取消文件选择不报错。
- [ ] 同一个文件可选择两次（file input 已重置）。

### Settings - 错误分区
- [ ] ECDICT 区域不显示 Custom 的 guard 提示。
- [ ] Custom 区域不显示 ECDICT 的导入进度。
- [ ] 两边状态互不污染，操作一边不影响另一边。

## v0.4.2-r2 ECDICT Import Reliability

### Settings - ECDICT Local Dictionary Engine
- [ ] ECDICT section is displayed above "Custom Small Dictionary Import".
- [ ] Clicking "导入 ECDICT CSV" opens file picker without page refresh.
- [ ] Selecting a valid ECDICT CSV shows progress bar and updates in real-time.
- [ ] After import, meta info displays: entries count, aliases count, corrupted rows, imported date.
- [ ] If CSV has `#NAME?` rows, corrupted warning is shown with red background.
- [ ] Refreshing Settings page still shows imported status (meta persists in IndexedDB).
- [ ] DevTools → Application → IndexedDB → deepread-dictionary shows entries/aliases/meta stores.

### Settings - Custom Small Dictionary Import
- [ ] Attempting to import ECDICT CSV into regular Dictionary Import shows error message.
- [ ] Error message says: "检测到这像是 ECDICT CSV。请使用上方「ECDICT Local Dictionary Engine」导入，不要用普通词库导入。"
- [ ] Regular JSON/CSV small dictionary imports work normally.
- [ ] Section title is "Custom Small Dictionary Import" with clear description.

### Import Validation
- [ ] Importing invalid/non-ECDICT CSV into ECDICT section shows appropriate error.
- [ ] If 0 rows are imported, error message says: "没有成功导入任何 ECDICT 词条，请检查 CSV 文件是否为原始 ECDICT CSV。"
- [ ] All errors are displayed in UI, not just console.error.
- [ ] No page refresh during any import process.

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

## v0.4.1-r8-fix Manual Tests (do not pre-fill pass/fail)

- Local dictionary popover resize stability: open local lookup, resize the popover to a larger size, then scroll the Reader body extensively; confirm the popover stays at its current position with only safe-area clamping and does NOT jump to the page center.
- Manual drag after resize: drag the resized popover to a custom position, then scroll; it should only clamp inside the safe area and must not jump back to the selected word or center.
- Reset position: click the "Reset Position" button; confirm the popover re-anchors to the currently selected term.
- Article switching progress: confirm that the article progress fix from r8 is not regressed; switching articles should not cause progress bars to jump.

## v0.4.1-r8 Manual Tests (do not pre-fill pass/fail)

- Local dictionary popover stability: open local lookup, scroll the Reader body extensively, and confirm the popover never jumps left/right or re-anchors to the selected word.
- Article switching progress: click through 5 different articles in the left sidebar rapidly; confirm that reading progress bars do not jump forward/backward and each article retains its own independent progress.
- Reader import entry: confirm there is a "FilePlus" icon in the left sidebar header; clicking it should navigate to /import without breaking the sidebar collapse/expand logic.

## v0.4.1-r7 Manual Tests (do not pre-fill pass/fail)

- Floating layer stability: select a sentence, scroll down until the sentence disappears, and confirm the action dock stays at the top/bottom safe boundary instead of jumping to the bottom-right corner.
- Popover placement: open local dictionary lookup, scroll the Reader body, and confirm the popover does not jump left/right or re-anchor repeatedly.
- Manual drag: drag the popover to a custom position, then scroll; it should only clamp inside the safe area and must not jump back to the selected word.
- Article duplicate prevention: import an article with the exact same title and content twice; confirm it opens the existing one without creating a duplicate.
- Article identity isolation: import two articles with the same title but different content; confirm they have different IDs, independent progress, and deleting one does not affect the other.

## v0.4.1-r6 Manual Tests (do not pre-fill pass/fail)

- Floating layer safe positioning: open sentence action dock and local dictionary popover, scroll the Reader body, and confirm they never jump to the page top or cover the DeepRead English topbar.
- Article heading safety: while the popover is open, scroll enough that the center article heading/progress is sticky; confirm the popover stays below it or clamps away from it.
- Reader Tools safety: open 本地查词 near the right side, scroll the right Reader Tools panel, and confirm the popover does not cover the Reader Tools header.
- Drag semantics: drag the popover to a custom position, then scroll Reader body/right panel/left panel; it should only clamp inside the safe area and must not jump back to the selected word.
- Resize memory: resize the local dictionary card, close it, look up another word, and confirm the new card uses the last width/height while staying inside the viewport.
- Same-title articles: import two articles with the exact same title. Confirm Library shows two separate cards. Confirm Reader left list shows two items. Click each one and confirm URL `?doc=` changes to different IDs. Confirm progress is saved independently for each.
- Delete isolation: delete one of the same-title articles and confirm the other remains intact with its own progress and notes.

## v0.4.1-r5 Manual Tests (do not pre-fill pass/fail)

- Local lookup safe top: open 本地查词, scroll the Reader article body with the mouse wheel, and confirm the popover never jumps to the page top or covers DeepRead English topbar.
- Article heading safety: while the popover is open, scroll enough that the center article heading/progress is sticky; confirm the popover stays below it or clamps away from it.
- Reader Tools safety: open 本地查词 near the right side, scroll the right Reader Tools panel, and confirm the popover does not cover the Reader Tools header.
- Sidebar/window scroll safety: scroll the left Articles list and window/main container where possible; the popover should not be pushed into any fixed chrome.
- Drag semantics: drag the popover to a custom position, then scroll Reader body/right panel/left panel; it should only clamp inside the safe area and must not jump back to the selected word.
- Resize memory: resize the local dictionary card, close it, look up another word, and confirm the new card uses the last width/height while staying inside the viewport.
- Refresh persistence: after resizing local lookup, refresh the page and open 本地查词 again; if localStorage is available, the size should persist from `deepread.dictionaryPopoverPrefs`.
- Reset position: click reset position after resizing; only the position should reset, while the saved size remains.
- Compact UI: context sentence defaults to one line, examples default to one item, empty sections are hidden, source/attribution is weak, and Chinese meaning / English meaning / phonetic / part of speech are visible without reading a large panel.
- AI safety: 本地查词 still performs only local dictionary lookup; AI is called only after manually clicking AI 语境解释.

## v0.4.1-r4 Manual Tests (do not pre-fill pass/fail)

- Reader chrome flatten: left Articles header, center article heading/progress, and right Reader Tools header should look like fixed app chrome, not cards.
- Left sidebar: Articles / Local reading library stays visible while the article list scrolls; collapse/expand still works.
- Center heading: title, source/category, word/sentence count, progress percentage, and thin progress line stay sticky while reading; long titles truncate; body text is not covered.
- Right tools: Reader Tools and shortcut help remain sticky while Current Sentence / Actions / Close Reading content scrolls below.
- Local lookup resize: open 本地查词, drag the card, resize from the bottom-right handle, and confirm it clamps to viewport and keeps header/footer fixed.
- Local lookup manual state: after moving/resizing, scroll the Reader body and right panel; the popover should not jump back to the selected word or default size.
- Local lookup AI safety: local lookup must not call AI; only the AI 语境解释 button triggers AI.
- r3 regression: continuously click 5 left-side articles and confirm URL `?doc=`, title, body, sticky heading, and right panel stay on the same article without jump-back.
- Delete current article remains safe and updates URL/current article consistently.
- Lemma retained: `studies`, `studied`, `studying`, `changing`, `developed`, `species`, `lead to`, `in terms of`, and `under stress` keep the previous lookup behavior.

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

- [x] AI 语境解释 Popover 默认尺寸、拖拽、resize
  - 结果：通过

- [x] Reader Dock 文案和点击目标
  - 结果：通过

- [x] Settings 全局显示设置
  - 结果：通过

- [x] Save 语义
  - 结果：通过

- [ ] Close Reading 自动清理 AI 废话开场
  - 结果：未通过
  - 问题：编辑/保存精读时出现“好的，我们开始分析这个句子。”这类无价值开场白，应自动屏蔽。

  ---

### v0.4.0-alpha 人工验收结果

- [x] Import 支持文本 / Markdown 导入
  - 结果：通过
  - 问题：无

- [x] Import 预览字数 / 句子数 / 段落数合理
  - 结果：通过
  - 问题：无

- [x] 同标题导入不会覆盖旧文章
  - 结果：通过
  - 问题：同标题会自动追加序号，未覆盖旧文章

- [x] Library 搜索 / 筛选 / 排序正常
  - 结果：通过
  - 问题：无

- [x] Reader 能恢复上次阅读位置
  - 结果：通过
  - 问题：无

- [x] Reader 进度字段能保存
  - 结果：通过
  - 问题：readingProgress、lastReadSentenceId、lastOpenedAt 等字段可正常更新

- [x] Dashboard 显示真实数据
  - 结果：通过
  - 问题：无

- [x] 删除当前文章安全
  - 结果：通过
  - 问题：删除当前文章后可安全切换到其他文章或空状态

- [x] 旧功能回归正常
  - 结果：通过
  - 问题：Reader、AI 精读、查词、生词本、句子库、Review、Backup、Settings 基础流程正常

- [x] npm.cmd run v0.4:smoke 通过
  - 结果：通过
  - 问题：无



### v0.4.0-alpha 验收结论

- 结论：通过
- 是否建议打 tag：是
- tag 建议：v0.4.0-alpha
- 备注：本版本完成 Library、Import、Reading Progress、Dashboard Real Data 主链路稳定化，可作为 Alpha 阶段重要节点。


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


  ### v0.4.1-r2 人工验收补充

- [ ] Reader 左侧文章切换
  - 结果：未通过
  - 问题：点击左侧文章切换失败，页面不断跳动，无法稳定切换到目标文章。这是阻断级 bug。

- [x] Lemma lookup
  - 结果：通过
  - 问题：studies / changing / developed 等基础 lemma 查询可用。

- [ ] 本地查词卡片 UI
  - 结果：未通过
  - 问题：本地查词卡片过大、层级混乱、内容像调试数据堆叠，阅读体验不如上一版；需要重新收敛为紧凑、清晰、可读的 Dictionary Popover。

- [ ] Reader Sticky Header 与文章切换兼容性
  - 结果：未通过
  - 问题：怀疑 sticky header / reading progress restore / lastOpenedAt 排序与文章切换状态存在冲突，需要排查。


  ### v0.4.1-r3 人工验收补充

- [ ] Reader 左侧 Articles 区域视觉语义
  - 结果：未通过
  - 问题：“Articles / Local reading library”不应该做成卡片状，应作为 Reader 左侧固定导航栏标题区存在，并在 Reader 页面内始终可见。

- [ ] Reader 文章标题和阅读进度视觉语义
  - 结果：未通过
  - 问题：文章标题和阅读进度不应该做成玻璃卡片，应是正常阅读标题 / sticky heading，滚动时保持可见但不应像一张悬浮卡片。

- [ ] Reader Tools 快捷键说明视觉语义
  - 结果：未通过
  - 问题：“Reader Tools / T 翻译 · A 精读...”不应该是卡片状，应作为右侧工具栏固定标题和快捷键说明存在。

- [ ] 本地查词 popover resize
  - 结果：未通过
  - 问题：本地查词卡片可以移动，但无法自由调整大小，内容遮挡阅读时无法处理，严重影响阅读。

- [x] 删除当前文章安全
  - 结果：通过
  - 问题：无

  ### v0.4.1-r4 人工验收补充

- [x] Reader 三栏 chrome 去卡片化
  - 结果：通过
  - 问题：无

- [x] 三栏 header 滚动时保持可见
  - 结果：通过
  - 问题：无

- [ ] 本地查词 popover 滚动定位
  - 结果：未通过
  - 问题：选中句子后出现本地查词卡片，鼠标滚轮滚动页面时，popover 会跳到页面最顶端，并遮住文章标题和顶部状态栏。

- [ ] 本地查词 popover 尺寸记忆
  - 结果：未通过
  - 问题：手动调整好的本地查词卡片大小没有沿用到下一次打开。

- [ ] 本地查词 popover UI 可读性
  - 结果：未通过
  - 问题：卡片内容仍然太重、太大、太费劲；上下文句子过长、主释义区过高、分区边框过多，阅读时干扰正文。


  ### v0.4.1-r6 人工验收补充

- [ ] 句子 action dock 滚动稳定性
  - 结果：未通过
  - 问题：选中的句子移出屏幕后，句子操作条会突然跳到右下角。期望：句子移出可视区后，操作条停在中间阅读区的安全边界，不要跳跃。

- [ ] 本地查词 popover 滚动稳定性
  - 结果：未通过
  - 问题：滚动时 popover 有时跳左、有时跳右，跟着鼠标滚轮乱跳。期望：打开后位置稳定；手动拖拽后只做边界夹紧，不重新追随选词。

- [ ] 同标题同内容文章处理
  - 结果：未通过
  - 问题：同标题同内容文章在 Articles 里出现两个，并且共享进度条，互相影响。期望：完全重复导入应避免重复创建；若历史中已有重复项，也不能共享进度。



### v0.4.1-r7 人工验收补充

- [ ] 本地查词 popover 滚动稳定性
  - 结果：未通过
  - 问题：本地查词 popover 仍有概率在滚动时左右乱跳。期望：打开后位置稳定，滚动只做边界夹紧，不再重新追随选词或切换左右 placement。

- [ ] Reader 切换文章后的阅读进度稳定性
  - 结果：未通过
  - 问题：点击切换 Articles 时，文章进度容易往前跳 / 回跳。怀疑是切换文章、恢复阅读位置、scroll listener 保存进度、lastOpenedAt 排序或 debounce 写入之间有冲突。

- [ ] Reader 导入文章入口
  - 结果：未完成
  - 问题：Reader 页面内缺少导入文章入口，用户在阅读时想导入新文章需要离开当前上下文。


  ### v0.4.2-r5 人工验收补充

- [x] 完整 ECDICT CSV 可成功导入
  - 结果：通过
  - 问题：完整大词典导入完成，entries 约 770,611，aliases 约 184,486。

- [ ] Reader 查词覆盖率
  - 结果：未完全通过
  - 问题：完整 ECDICT 已导入，但 Reader 中部分常见词仍查不出来。需要增强 lookup normalization、alias 查询、lemma fallback 和错误诊断。

- [ ] Reader 划词查词效率
  - 结果：待优化
  - 问题：当前需要先点句子，再选词，再点“本地查词”按钮，路径太长。期望：在 active sentence 内选中词/短语并松开鼠标后，自动打开本地查词卡片；卡片内再提供 AI 语境解释按钮。

- [ ] Vocabulary 来源区分
  - 结果：待优化
  - 问题：生词本需要区分本地词典来源和 AI 语境解释来源。AI 查词结果加入生词时应保存原文句子和上下文。

## v0.4.2-r13 P0 Fixes 人工验收结果

### 已通过

- [x] 切换新句子时旧 popover 自动关闭
  - 结果：通过
  - 问题：打开某句的查词 popover 后，点击另一句，旧 popover 会关闭，旧词解释不再残留。

- [x] 快速切换句子后，旧 async lookup 不会重新打开旧 popover
  - 结果：通过
  - 问题：async race condition 修复生效，切换句子后 in-flight 查词不会重新打开。

- [x] AI 精读生成中可以切换查看其他句子
  - 结果：通过
  - 问题：移除了 generation lock，生成中可以自由切换句子、滚动、继续浏览页面。

- [x] AI 精读生成中可以继续滚动和查词
  - 结果：通过
  - 问题：生成不会被普通点击打断，查词和滚动正常。

- [x] AI 精读完成后写回原 sentenceId，不写错句子
  - 结果：待复测
  - 问题：逻辑上 generation task 绑定原 sentenceId，但需更多用例确认。

- [x] 句子操作条不因查词 popover 打开而跳动
  - 结果：通过
  - 问题：点击句子后再点击词，句子操作条不再明显跳动，也没有变成大块选词面板。

- [x] 本地查词功能回归正常
  - 结果：通过
  - 问题：Local / AI tab 基本可用。

### 未通过

- [ ] Popover 不遮挡 selected word
  - 结果：未通过
  - 问题：在正文中间区域、偏右区域的单词上查词时，popover 仍有概率盖住选中单词。接近行尾的词表现可接受。selected word 硬避让仍未完全覆盖中间/偏右场景。

- [ ] Popover 打开后滚动正文，不会重新盖住 selected word
  - 结果：待复测
  - 问题：scroll handler 已加入 nudge 逻辑，但需要更多实际滚动测试确认。

- [ ] Reader Tools 不再重复显示同一句三次
  - 结果：部分通过
  - 问题：普通 Current Sentence 重复问题改善。但 AI 精读卡片内部"原文"显示逻辑仍有问题，原文展示位置不清楚。

- [ ] Stepwells 等旧文章标题不再显示成正文首句
  - 结果：未通过
  - 问题：左侧 Articles 标题正常，但 Reader 顶部 heading 仍然可能显示成正文句子。标题污染修复只覆盖了 storage.ts 的 repairDocumentTitle，Reader heading 的实际渲染来源仍需排查。

- [ ] 新导入长首句文章不会把正文首句当标题
  - 结果：待复测
  - 问题：repairDocumentTitle 阈值已收紧，但需要新导入测试确认。

- [ ] Reader Tools 中 AI 精读原文显示逻辑
  - 结果：未通过
  - 问题：右侧顶部 Current Sentence 区域在 DeepReadAnalysisCard 可见时被隐藏，但 AI 精读卡片内部仍出现"原文"模块，原文位置逻辑混乱。

- [ ] AI 精读结构化：句子主干拆分
  - 结果：未通过
  - 问题：主语、谓语、宾语、表语等仍没有稳定拆分成独立结构。容易把"主语：xxx；谓语：xxx；宾语：xxx"整段塞进一个主语框。

- [ ] AI 精读 Markdown / 模块层级统一
  - 结果：未通过
  - 问题：同义替换、写作迁移、原文等模块层级不够统一，有的像表格、有的像段落、有的像卡片，内容有重复或层级不清。

### 验收结论

- 结论：未通过
- 是否建议打 tag：不建议
- 是否建议打包：不建议
- 下一步：需继续修复 popover selected word 硬避让、Reader 顶部标题污染、Reader Tools 原文显示逻辑、AI 精读结构化。
- 备注：本轮 P0 修复有进展（popover 自动关闭、generation lock 移除、Reader Tools 去重、title 阈值收紧、scroll nudge），但不能标记为通过。Reader 仍需继续修复核心交互与数据边界。

## v0.4.2-r16 Reader Hotfix 人工验收结果

### 已通过

- [x] 切换句子时旧 popover 自动关闭
  - 结果：通过
  - 问题：无

- [x] AI 精读可以后台生成，不锁死 UI
  - 结果：通过
  - 问题：无

- [x] 句子操作条基本稳定，不再明显跳动
  - 结果：通过
  - 问题：无

- [x] 本地查词功能正常
  - 结果：通过
  - 问题：无

### 未通过

- [ ] Popover 不遮挡 selected word
  - 结果：未通过
  - 问题：右半区放置逻辑未稳定生效，中间和偏右词的 popover 仍盖住选中词。需改为确定性规则：偏左贴近词、中间/偏右放到 Reader Tools 安全区。

- [ ] Reader 顶部标题污染修复
  - 结果：未通过
  - 问题：sanitizeTitle 阈值收紧未覆盖 Reader heading 实际取值路径，顶部仍显示正文首句。需追踪渲染来源并修复。

- [ ] Reader Tools 原文显示逻辑
  - 结果：部分通过
  - 问题：Current Sentence 区域已改为始终显示，AI 卡片内 sentence 已缩小为 Source 摘要。但 AI 精读模块内仍有重复/空白问题，雅思模式仍输出"原文"模块。

- [ ] AI 精读结构化：句子主干拆分
  - 结果：未通过
  - 问题：主语、谓语、宾语、表语仍塞进同一框，未拆成独立字段。需解析分号文本或改 prompt 要求结构化输出。

- [ ] AI 精读结果与原文联动高亮
  - 结果：未通过
  - 问题：中间 Reader 原文无任何对应高亮。需 prompt 返回 exactText，前端 text matching + color span。

- [ ] 雅思读写迁移 prompt 输出控制
  - 结果：未通过
  - 问题：雅思模式仍输出"原文"模块。需 prompt 约束禁止输出原句。

- [ ] 句子操作条按钮换行
  - 结果：未通过
  - 问题：按钮换行，"取消"出现在第二行。需 flex-nowrap + overflow-x auto 保持单行。

- [ ] 仿写 / 写作迁移 UI 笨重
  - 结果：未通过
  - 问题：模板、练习框重复显示，套娃结构。需简化层级。

### 验收结论

- 结论：未通过
- 是否建议打 tag：不建议
- 是否建议打包：不建议
- 下一步：需继续修复 popover 确定性避让、Reader 标题污染、句子操作条单行、AI 结构化+高亮联动、雅思 prompt 约束、写作 UI 简化。
- 备注：本轮 r16 修复了 floatingPosition 右半区逻辑、sanitizeTitle 阈值、Current Sentence 常显、AI card compact source，但 popover 遮挡和标题污染仍未实质改善。

## v0.4.2-r17 Reader Hotfix 人工验收结果

### 已通过

- [x] 句子操作条单行按钮
  - 结果：通过
  - 问题：翻译 / AI 精读 / 保存到句子库 / 朗读句子 / 取消 已保持单行，不再换行。

- [x] 切换句子关闭旧 popover
  - 结果：通过
  - 问题：无

- [x] AI 后台生成
  - 结果：通过
  - 问题：AI 精读生成中可以继续滚动、切换句子。

- [x] 本地查词功能
  - 结果：通过
  - 问题：无

- [x] 雅思读写迁移不输出原文/原句
  - 结果：通过
  - 问题：此项相比之前有改善。

### 未通过

- [ ] Popover 左侧词贴近显示
  - 结果：未通过
  - 问题：所有词（左侧、中间、偏右）popover 全部跑到 Reader Tools 最右端。readerBodyBounds 判断或阈值逻辑过度生效，导致左侧词也被强制 far-right。

- [ ] Popover 中间词不遮挡且合理定位
  - 结果：未通过
  - 问题：中间词未做就近避让，直接丢到最右端，离选中词太远。

- [ ] Popover 偏右词安全区定位
  - 结果：部分通过但过度偏右
  - 问题：偏右词 popover 在 Reader Tools 区域但位置在最右端，应靠近 Reader Tools 左侧边缘。

- [ ] Reader 顶部标题恢复 Stepwells
  - 结果：未通过
  - 问题：左侧 Articles 显示 Stepwells，Reader 顶部显示 Untitled Article 或长正文句子。sanitizeTitle + originalTitle fallback 未覆盖实际渲染路径。

- [ ] AI 句子主干结构化
  - 结果：未通过
  - 问题：主干字段仍未稳定准确拆分，复杂句无法形成清楚层级。

- [ ] AI 原文高亮联动
  - 结果：未通过
  - 问题：中间 Reader 原文完全没有结构高亮，analysisHighlights 未传递到原文渲染层。

- [ ] 仿写内容去重复
  - 结果：未通过
  - 问题：任务说明和 Template 内容重复，Template 包含中文指令而非纯英文模板。

- [ ] 浏览器 confirm 弹窗体验
  - 结果：未通过
  - 问题：window.confirm 遮挡整个页面，体验差。

### 验收结论

- 结论：未通过
- 是否建议打 tag：不建议
- 是否建议打包：不建议
- 下一步：需继续修复 popover 三段定位策略、Reader heading 统一 displayTitle、移除 confirm、AI strict schema + highlights 联动、template 去重。
- 备注：本轮 r17 修复了 dock 单行、IELTS 不输出原句、writing UI 外观简化、AI prompt 字段拆分，但 popover 过度右偏、标题污染、结构化+高亮联动、模板内容重复、confirm 弹窗仍未解决。

## v0.4.2-r18 Reader Hotfix 人工验收结果

### 已通过

- [x] 完整模式不再弹浏览器原生 confirm
  - 结果：通过
  - 问题：inline confirm bar 替代了 window.confirm。

- [x] Writing Practice 模板去重
  - 结果：通过
  - 问题：模板提取逻辑改进，不再把中文指令当模板。

- [x] 本地查词功能正常
  - 结果：通过
  - 问题：无

- [x] AI 后台生成可用
  - 结果：通过
  - 问题：无

- [x] 切换句子关闭旧 popover
  - 结果：通过
  - 问题：无

- [x] 句子操作条单行按钮
  - 结果：通过
  - 问题：无

### 未通过

- [ ] Popover 不遮挡 selected word
  - 结果：未通过
  - 问题：定位方向变近了，但贴得太近，刚好压住选中的词。避让 padding 不足，所有候选位置都刚好卡在 selected word 边缘。

- [ ] Reader 顶部标题恢复真实标题
  - 结果：未通过
  - 问题：左侧 Articles 显示 Stepwells，Reader 顶部仍显示正文句子。displayTitle helper 未打到实际渲染路径。

- [ ] AI 句子主干结构化准确
  - 结果：未通过
  - 问题：主语/谓语/宾语块已出现但分析不准确，复杂结构未完整拆开（如 "has no obligation to provide..."）。

- [ ] 原文结构高亮联动
  - 结果：未通过
  - 问题：中间 Reader 原文完全无结构高亮，右侧分析与原文无联动。

- [ ] Reader Tools 字体可读性
  - 结果：未通过
  - 问题：右侧 Reader Tools 字体偏小，信息密度偏高，AI 精读结果不易阅读。

### 验收结论

- 结论：未通过
- 是否建议打 tag：不建议
- 是否建议打包：不建议
- 下一步：需继续修复 popover 避让 padding、Reader heading 实际渲染路径、AI 结构化准确性、原文高亮联动、Reader Tools 可读性。
- 备注：本轮 r18 修复了 popover 三段定位（zone A/B/C）、unified displayTitle、inline cost confirm、AI strict prompt、template dedup。popover 定位方向改善但不遮挡距离不足；标题污染和 AI 结构化仍未实质解决。

## v0.4.2-r19 Reader Hotfix 人工验收结果

### 已通过

- [x] 切换句子关闭旧 popover：通过
- [x] AI 后台生成：通过
- [x] 本地查词功能：通过
- [x] 句子操作条单行按钮：通过

### 未通过

- [ ] Popover selected word 遮挡
  - 结果：未通过
  - 问题：popover 贴得太近直接压住 selected word，padding 12→20 未解决。可能 anchor 或 avoid rect 未生效。

- [ ] Reader 顶部标题污染
  - 结果：未通过
  - 问题：左侧显示 Stepwells，Reader 顶部仍显示正文句子。displayTitle helper 未打到渲染路径。

- [ ] Reader Tools 精读结果回归显示原句
  - 结果：未通过（回归）
  - 问题：AI 精读卡片又出现原句/原文。之前雅思模式不输出原句曾通过。

- [ ] AI 句子主干结构化准确性
  - 结果：未解决
  - 问题：字段已出现但分析不可靠。

- [ ] 原文结构高亮联动
  - 结果：未解决
  - 问题：中间原文完全无结构高亮。

- [ ] Reader Tools 字号偏小
  - 结果：待优化
  - 问题：字体仍偏小，调整范围不足。

### 验收结论

- 结论：未通过
- 是否建议打 tag：不建议
- 是否建议打包：不建议
- 下一步：优先修 popover 遮挡和 Reader 顶部标题污染。
- 备注：本轮 r19 增大了 popover padding (12→20)、加强了 isTitleBodyText、增大了 Reader Tools 字体 (text-[15px])。

## v0.4.2-r20 Reader Hotfix 人工验收结果

### 已通过

- [x] 精读结果不再出现"原句/原文/原段落"模块
  - 结果：通过
  - 问题：AI 精读卡片内不再出现独立原句模块，prompt ban + hierarchy demote 生效。

### 部分通过

- [~] Popover selected word 遮挡（第一、二象限）
  - 结果：通过
  - 问题：阅读区域左上、右上区域 popover 能成功避让 selected word。

- [~] Popover selected word 遮挡（第三象限）
  - 结果：部分通过
  - 问题：左下区域仍有一定概率贴得过近或遮挡。

- [~] Popover 滚动后避让
  - 结果：通过
  - 问题：滚动触发 nudge 后 popover 能重新避让。

### 未通过

- [ ] Popover selected word 遮挡（第四象限）
  - 结果：未通过
  - 问题：右下区域初次打开时仍会盖住 selected word。底部空间不足时 clamping 将 popover 推回 anchor 区域。

- [ ] AI 句子主干结构化完整性
  - 结果：未解决
  - 问题：主语/谓语字段已显示，但宾语/表语/补语区域不是完整一致的结构卡片。

- [ ] 原文结构高亮联动
  - 结果：未解决
  - 问题：中间原文仍无结构高亮。

- [ ] Reader Tools 字号/可调节性
  - 结果：未解决
  - 问题：保留为后续优化。

### 验收结论

- 结论：未通过
- 是否建议打 tag：不建议
- 是否建议打包：不建议
- 下一步：优先修 popover 第三、第四象限初次打开时的避让；AI 句子主干结构化完整性；原文高亮联动。
- 备注：本轮 r20 增加了 popover 水平偏移候选、gap 20→24、禁止原句 prompt、demote 原句 group。popover 上半区域已通过，下半区域仍需修复。

## v0.4.2-r21 Current Sentence Highlight Sync（手动测试）

### Current Sentence 高亮同步
- [x] 在 Current Sentence 中选中一个词，点击黄色高亮，Current Sentence 中该词变黄。
  - 结果：通过
  - 问题：无
- [x] 绿色 / 粉色 / 蓝色高亮同样可见。
  - 结果：通过
  - 问题：无
- [x] 再次点击同色高亮可取消高亮。
  - 结果：通过
  - 问题：无

### 正文高亮同步
- [x] Current Sentence 高亮同步到中间正文对应词。
  - 结果：通过
  - 问题：无
- [x] 非 active sentence 的高亮仍然显示在正文里。
  - 结果：通过
  - 问题：无

### 短语高亮同步
- [x] 拖选短语后高亮可同步到 Current Sentence 和正文。
  - 结果：通过
  - 问题：无

### Bold + Highlight 共存
- [x] 同一词可以同时加粗和高亮。
  - 结果：通过
  - 问题：无
- [x] 取消 Bold 不影响 Highlight。
  - 结果：通过
  - 问题：无
- [x] 取消 Highlight 不影响 Bold。
  - 结果：通过
  - 问题：无

### 高亮 toggle 删除
- [x] 再次点击同色高亮可取消，Current Sentence 和正文同步取消。
  - 结果：通过
  - 问题：无

### Debug log 清理
- [x] 生产构建无 debug console.log 残留。
  - 结果：通过
  - 问题：无

### v0.4.2-r21 验收结论
- 结论：通过
- 是否建议打 tag：建议
- 备注：Current Sentence 文内标注（Bold + 四色高亮）完整可用，渲染路径与正文同步。数据结构 noteType/styleType/highlightColor 统一。