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
- Stats show vocabulary count, sentence count, and total review count.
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
