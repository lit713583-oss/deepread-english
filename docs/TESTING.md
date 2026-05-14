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

## v0.3.9（手动测试 — 结果不填）

- Reader：激活一句后，确认**句子**工具条出现在该句附近；划选词组后确认**划词**工具条靠近选区且尽量在选区上方，窗口变窄 / 贴底时位置自动修正、不溢出屏幕外不可点区域。
- 划词后依次点「本地查词」「AI 语境解释」「加入生词」「标记重点」「添加笔记」，确认选区高亮在操作后仍存在；仅点「取消」或触发清除逻辑时消失（与既有设计一致）。
- Close Reading：含多节 `##` 的精读，确认按**一级模块**分组展示；模块内小节标题可读；「全部展开 / 全部收起」作用于模块级；切换文章或重新生成后折叠状态合理（可接受重置）。
- 一键排版后再次查看右侧，确认**无丢段、无乱序**；长中文讲义粘贴后排版仍可读。
- Vocabulary：折叠态仅见词条、状态、难度、来源一行、**无 Markdown 符号**的摘要、`展开`；展开后见本地词典、AI Markdown、来源句子/文章、时间与状态按钮。
- Review：顶部统计为紧凑横条；筛选区为轻量样式；生词卡「显示答案」区域为虚线答题区；「认识 / 不认识 / 下一个」与句子侧三按钮样式统一；筛选与排序切换后索引与空状态正常。

## AI 精读

- With no API Key, AI 精读 shows a Settings/API Key guidance error.
- While AI 精读 is loading, the button is disabled.
- API success shows returned analysis in the right panel.
- API failure shows a readable error message.
- Translation and vocabulary flows still work after an AI error.

## Vocabulary

- Page title and description are visible.
- Empty state guides user back to Reader.
- Search filters words.
- Sort and difficulty filters work.
- Delete asks for confirmation and refreshes the list.
- Clear All asks for confirmation and clears the list.
- Status text displays consistently as `new`, `learning`, or `mastered`.

## Sentence Bank

- Page title and description are visible.
- Empty state explains how to save sentences.
- Saved sentence cards show sentence, AI analysis, source article, and saved time.
- Delete asks for confirmation and refreshes immediately.
- Bad or missing dates do not crash the page.

## Review

- Page title and description are visible.
- Stats strip shows vocabulary, sentences, learning-ish count, mastered count, and total entries (labels may be localized).
- Switching between vocabulary and sentence review works.
- Empty vocabulary state does not crash and links to Reader.
- Empty sentence state does not crash and links to Reader.
- Show Answer reveals definition, status, source article, and source sentence.
- `认识` updates vocabulary status to `mastered`.
- `不认识` updates vocabulary status to `learning`.
- Show Analysis reveals sentence AI analysis.
- `已掌握` updates sentence status to `mastered`.
- `继续学习` updates sentence status to `learning`.
- Status persists after refresh.

## Backup

- Page title and description are visible.
- Export All downloads a JSON file named `deepread-backup-YYYY-MM-DD.json`.
- Exported JSON does not contain the real API Key.
- Invalid JSON import shows an error.
- Invalid backup structure shows an error.
- Valid backup import asks for confirmation.
- Import success suggests refreshing the page.
- Vocabulary CSV export downloads `deepread-vocabulary.csv`.
- Sentence Bank Markdown export downloads `deepread-sentence-bank.md`.
- Clear local learning data requires two confirmations.
- Clear local learning data does not remove `deepread.aiSettings`.

## Settings

- Page title and description are visible.
- Provider dropdown supports OpenAI, DeepSeek, GLM, and Custom.
- Switching provider fills default base URL and model.
- API Key input is controlled and saves to localStorage.
- Clear asks for confirmation before removing AI settings/API Key.
- Saved settings persist after refresh.
