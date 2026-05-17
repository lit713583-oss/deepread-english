# DeepRead English

DeepRead English is a local-first English reading and intensive reading MVP for desktop web use. **Current web version:** `0.4.2-alpha.13` (`APP_VERSION` in `src/lib/version.ts` is `0.4.2-r30-stepwise`). It helps learners import English articles, manage a local **Library**, track **reading progress**, use local dictionary lookup first (including ECDICT 770k+ entries), use AI close reading when requested, save vocabulary and sentence notes, review saved material, and back up local learning data.

> **Important**: This project uses `localStorage` and `IndexedDB` for local data storage. Data is isolated by origin — `http://localhost:5173` and `http://127.0.0.1:5173` are different origins and their data is NOT shared. For consistent testing, always use `http://localhost:5173`.

## v0.4.2-r30 Stepwise Ultra-Deep Close Reading（超深度分步精读）

- **Stepwise depth 新增**：Settings → Output Depth 增加"超深度分步精读（token 最高）"选项。
- **分步生成**：4 个独立 AI 请求顺序执行：①句子主干 JSON ②意群+核心意思+语法 ③雅思阅读+同义替换 ④写作迁移+模板+仿写。
- **意群拆分 UI**：新增 `SenseGroup` 卡片式渲染，每卡含英文片段 / 中文意思 / 功能 / 阅读提示 / 逻辑关系。
- **模块失败容错**：任一模块失败不阻塞其他模块，分步进度条显示各模块状态，支持逐模块重试。
- **兼容性**：其他 depth（quick/standard/deep/full）完整保留。
- **UI fix r30**：修复意群字段丢失（正则不支持 list marker 前缀）、HTML comment 泄漏到 UI、写仿区 Task/Template 字段错位、空"其他"section、结构卡片密度过大。

## v0.4.2-r11 Reader Overlay Hard Non-overlap, Dictionary Popover Readability, Vocabulary Detail Subheader and Grid Layout

- **Sentence dock non-overlap**: the sentence action dock now uses enhanced collision detection to never overlap the active/selected sentence. The active sentence rect is added to unsafe zones in `resolveFloatingPosition`.
- **Dictionary popover re-layout**: local dictionary lookup popover reorganized into a learning-card-style layout. Dedicated sections for phonetic, definitions, examples, and usage chips with consistent spacing and cleaner visual hierarchy.
- **Multiple contexts for same word**: Vocabulary Detail now displays multiple `contexts[]` entries when the same word appears in different sentences. Each context preserves its own source sentence, selected text, and AI explanation. `addWordEntry` merges by sentenceId+selectedText.
- **Vocabulary Detail topbar and classification fix**: topbar branding/display name refined. `hasLocal`/`hasAi` classification logic corrected so pure local entries show no AI section, pure AI entries show no pseudo-local dictionary, and two-column layout has no duplicate fields.

## v0.4.2-r9 Dictionary UX Bugfix Closeout

- **Popover never overlaps selected text**: collision detection in `resolveFloatingPosition` adds the selection rect to unsafe zones. Candidates are ordered to always avoid the anchor.
- **Phonetic field sanitization**: `isValidPhonetic` filters out URLs, github.com, license strings, and non-phonetic content. Applied across `buildPatchFromEntry` and `buildWordLocalBundle`.
- **Sentence speech button**: "朗読句子" button added to the sentence action dock using Web Speech API.
- **WordContext for multi-sentence words**: new `contexts[]` field on `WordEntry`. Same word in different sentences stores separate contexts instead of overwriting. `addWordEntry` merges by sentenceId+selectedText.
- **Vocabulary Detail classification fixes**: `hasLocal`/`hasAi` now precisely determined. Pure local entries show no AI section. Pure AI entries show no pseudo-local dictionary. Two-column layout has no duplicate fields.
- **Vocabulary Detail topbar redesigned**: title bar style replaces floating card. Back button now sticky in the topbar. Actions and metadata in a clean horizontal layout.

## v0.4.2-r8 Dictionary Popover Anchoring, AI Cache Restore, Vocabulary Detail Polish and Speech

- **Popover anchored to selected term**: popover now anchors near the selected word/phrase using `window.getSelection()` DOM rect, not the bottom-right corner. Fallback positions prefer center of viewport. Manual drag position is cleared on close so reopening always recalculates.
- **AI cache restoration**: reopening a popover for a previously-explained term restores the cached AI explanation. Closing and reopening preserves the AI context. `addWordEntry` merges AI context into existing local dictionary entries instead of duplicating.
- **Unified Vocabulary Detail sections**: local dictionary and AI context panels now share `vocab-detail-section` card styling with consistent borders, padding, titles, and background.
- **Web Speech API reading aloud**: `src/lib/speech.ts` using browser `speechSynthesis`. Popover auto-pronounces words on open (configurable in Settings). Speaker buttons on words, source sentences, and examples. No AI API calls — uses browser built-in TTS.

## v0.4.2-r7 Dictionary UX Stabilization

- **Reader popover Local / AI tabs**: the term explanation popover now has tab-based navigation (Local Dictionary / AI Context). The Local tab always preserves local dictionary results. The AI tab shows cached explanations or a generate button — AI is never called automatically. Switching tabs never covers or replaces content.
- **Vocabulary Detail sticky header**: word, phonetic, level/status/source badges, timestamps, and action buttons (master/learning/review/delete) are now in a frosted sticky header bar that stays visible while scrolling. The old right-side Metadata/Actions sidebar cards are removed.
- **Vocabulary Detail two-column layout**: when a word has both local dictionary data and AI context, they display side-by-side. Local-only words show full-width local dictionary. AI-only words show full-width AI context with source sentence. Words with no AI context no longer show an empty AI placeholder.
- **Unified source badges**: ECDICT / Built-in / Imported / AI 语境 / Manual. Words with both local dictionary and AI context show both badges.

## v0.4.2-r6 Dictionary Lookup Reliability + One-Step Term Lookup + Vocabulary Source Split

- **ECDICT lookup coverage fixed**: local dictionary lookup now uses async path (`lookupDictionary` instead of `lookupDictionarySync`) so IndexedDB-based ECDICT entries are included. Previously only sync providers (built-in + imported) were checked.
- **Auto-open local dictionary**: in an active sentence, clicking/dragging a word and releasing automatically opens the local dictionary popover — no need to click "本地查词" button. The manual button remains as fallback. Does NOT auto-call AI.
- **Vocabulary source tracking**: new `sourceType` field (`local_dictionary` | `ai_context` | `manual` | `imported`) and `dictionaryProvider` field. Local dictionary entries save provider info; AI context entries save source sentence and metadata.
- **Vocabulary UI badges**: each vocabulary card shows a source badge (ECDICT / Built-in / Imported / AI 语境 / Manual).
- **Enhanced term normalization**: handles curly quotes, smart apostrophes, en/em dashes.
- **Debug info in empty state**: local lookup popover shows query, normalized form, tried strategies, and provider when no match found.
- **v0.4.2-r5 (retained)**: ECDICT success/warning/error visual separation, corrupted row warning, Custom guard cleanup, meta card redesign.

## v0.4.2-r5 ECDICT Import Status Polish

- **ECDICT success/warning/error states are now visually separated**: success uses green (`message-success`), corrupted rows use amber (`message-warning`), and real errors use red (`message-error`).
- **#NAME? corrupted rows are displayed as a separate warning** below the success message, no longer mixed into the success text or shown as a red error.
- **Skipped rows count now includes corrupted rows** in the UI display layer: `Skipped = skippedRows + corruptedRows`, with `Corrupted` shown separately for clarity.
- **ECDICT successful import clears Custom guard residue**: after ECDICT import succeeds, `customDictionaryMessage` is reset to `null`, removing any lingering "检测到这像是 ECDICT CSV" guard message from the Custom section.
- **ECDICT meta card redesigned**: clearer header ("已导入 ECDICT"), grouped stats (Source, License, Entries, Aliases, Skipped, Corrupted, Imported), amber warning for corrupted rows instead of red error, and a note about large ECDICT data not being exported in regular backups.
- **Added `message-warning` CSS class** for amber warning messages.

## v0.4.2-r4 ECDICT BOM and IndexedDB KeyPath Fix

- **Fixed UTF-8 BOM handling**: CSV header `﻿word` (with BOM) is now correctly recognized via `normalizeCsvHeaderKey` and PapaParse `transformHeader`.
- **Fixed IndexedDB keyPath errors**: `upsertDictionaryEntriesBatch` filters entries missing `normalizedWord`; `upsertAliasBatch` filters aliases missing `normalizedAlias` or `normalizedWord`. Invalid entries are skipped with `console.error` instead of crashing the import.
- **Alias key normalization**: Alias objects now use `normalizedAlias`/`normalizedWord` keys matching the IndexedDB alias store schema.
- **Exchange parsing**: `parseEcdictExchange` rejects empty strings, `#NAME?`, and null/undefined values.
- **Atomic import**: `clearIndexedDictionary()` is called before each import; meta is only written on full success so failed imports don't leave stale data.
- **Error messages**: Raw `IDBObjectStore` keypath errors are translated to readable Chinese messages with troubleshooting hints.
- **v0.4.2-r3 (retained)**: Fully isolated import entry points, ECDICT guard only in Custom area, button wiring fix, error partitioning.

## v0.4.2-r3 Dictionary Import Button Wiring Fix

- **ECDICT and Custom Small Dictionary Import are now fully isolated** with separate file input refs, button handlers, import handlers, loading/progress states, and error/success messages.
- ECDICT guard message ("检测到这像是 ECDICT CSV...") now only appears in the Custom Small Dictionary Import section, never in the ECDICT section.
- ECDICT section validates CSV headers before importing and shows its own error for invalid files.
- Custom import button wiring fixed.
- Both sections reset file input value after each import.
- Error messages are strictly partitioned: ECDICT errors only appear in ECDICT card, Custom errors only in Custom card.

## v0.4.2 ECDICT Indexed Dictionary Engine

- Added IndexedDB-based local dictionary engine to support large-scale dictionary data without bloating the JS bundle.
- Users can import ECDICT CSV files (770k+ entries) via Settings → **ECDICT Local Dictionary Engine**.
- Reader local dictionary lookup now checks: imported dictionary → ECDICT IndexedDB → built-in dictionary.
- Vocabulary / Review pages reuse ECDICT fields (phonetic, definitions, examples, tags, etc.).
- Large ECDICT data is not exported in regular backups; users can re-import CSV if needed.
- ECDICT attribution: MIT License, source: https://github.com/skywind3000/ECDICT

## v0.4.1-r8-fix dictionary popover position lock after resize

- Local dictionary popover now maintains its position after resizing; scrolling the Reader body will only clamp it within safe boundaries without jumping to the page center.
- Added `forceRecalc` parameter to ensure re-anchoring only happens when explicitly requested via the "Reset Position" button.

## v0.4.1-r8 frozen local popover + progress switching guard + reader import entry

- Local dictionary popover is now completely stable after opening; it no longer jumps left/right or re-anchors to the selected word during scrolling.
- Article switching is guarded by a debounce mechanism that prevents reading progress from jumping forward/backward when rapidly changing documents.
- A new "Import" (FilePlus) icon has been added to the Reader's left sidebar header for quick access to the article import page.

## v0.4.1-r7 floating layer stability + article duplicate prevention

- Sentence action dock now uses a `lastStablePosition` strategy; it stays at the top/bottom safe boundary when the anchor sentence scrolls out of view instead of jumping to the bottom-right corner.
- Local dictionary popover no longer jumps left/right during scrolling; manual dragging is strictly protected by clamping without re-anchoring to the selected word.
- Importing an article with the exact same title and content will open the existing one instead of creating a duplicate; all progress and notes are isolated by `article.id`.

## v0.4.1-r6 floating layer safe positioning + article identity

- Floating layers (sentence action dock, term tools, local dictionary popover) now use a unified viewport-based positioning helper with protected chrome safe areas.
- Scrolling or selecting text near the top no longer causes the dock or popover to jump to the page top and cover the global topbar or article heading.
- Article identity is now strictly based on `article.id`; importing two articles with the same title creates two separate documents with independent progress and data.

## v0.4.1-r5 dictionary popover safe positioning

- Local dictionary lookup now clamps inside Reader safe chrome: global topbar, center article heading/progress, left Articles header, and right Reader Tools header all expose data attributes for safe positioning.
- Scrolling Reader body, sidebars, main, or window no longer pushes the local lookup card to the page top; dragged/resized cards only clamp to viewport bounds instead of jumping back to the selected word.
- Local dictionary popover width/height are remembered separately in `deepread.dictionaryPopoverPrefs`; reset position does not reset size, and AI context popover sizing stays separate.
- The local lookup card is lighter and denser: one-line context, compact definition, usage chips/lists, one example by default, subtle source/attribution, and a cleaner diagonal resize grip.

## v0.4.1-r4 Reader chrome flatten

- Reader fixed chrome is flatter: left **Articles**, center article heading/progress, and right **Reader Tools** are sticky headers with subtle backgrounds and hairlines instead of floating cards.
- The sticky article heading keeps title, source/category, word/sentence count, percentage, and a thin progress line visible while reading.
- Local dictionary lookup remains compact but is now resizable, with header/footer fixed and only the content body scrolling.
- r3 article switching stability is retained: `/reader?doc=<id>` stays synchronized without jump-back.

## v0.4.1-r3 emergency fix

- Reader left-side article switching is deterministic: clicking an article updates the active article, `/reader?doc=<id>`, sticky header, body, and right panel without jumping back to the previous document.
- Reading progress restore and debounced progress writes are guarded so stale scroll handlers cannot affect a newly selected article.
- Local dictionary lookup now uses a compact learning card, separate from the larger AI context explanation popover.
- r2 lemma lookup behavior is retained, including `studies -> study`, `changing -> change`, `developed -> develop`, `species` safety, and phrase matches such as `lead to`, `in terms of`, and `under stress`.

## Current Features

- Dashboard with **real** stats (articles, vocabulary, sentence notes, review queue), continue reading, recent opened / recent added lists, and CTAs to **Library**, **Vocabulary**, and **Import**
- **Library** at `/library`: search title and body, filter by category and tags, sort (recently opened / added / title / progress), continue reading, open in Reader, delete with confirm
- Article import at `/import`: pasted **plain text** or **Markdown**, live preview (title, word/sentence/paragraph counts), optional auto-title from first line, tags, duplicate-safe titles, then open in Reader
- Reader: article list sorted by **last opened**, per-article **progress** bars, sticky reading header in the center scroll area, **resume scroll** near the last read sentence, progress updates on sentence activation and scroll (debounced), `/reader?doc=` URL sync; unified sentence dock, term annotations, draggable term popover, mock translation, AI close reading (sanitized persistence via `src/lib/analysisSanitizer.ts`), vocabulary and sentence note saving
- Dictionary Provider Layer: imported JSON/CSV dictionary first, **ECDICT IndexedDB dictionary second**, built-in project-authored learning dictionary third, optional online provider placeholder disabled by default; phrase/exact lookup runs before conservative lemma candidates (`studies → study`, `changing → change`, `species` preserved); local lookup does not call AI or spend tokens
- Dictionary Lookup Card: local lookup popover uses compact quick-card sections for phonetic, part of speech, Chinese/English meanings, examples, synonyms, IELTS replacements, tags, source badge, and friendly empty state; the card is draggable, resizable, safe-clamped, and remembers local lookup size
- Settings → Dictionary Import: import JSON / CSV entries into `deepread.importedDictionary`, show import count, clear imported entries with confirmation, and keep source / license / attribution fields when provided
- Settings → ECDICT Local Dictionary Engine: import ECDICT CSV files into IndexedDB, display import progress, show meta information (source, license, entry count, import date), clear ECDICT data with confirmation
- Multi-provider BYOK AI settings for OpenAI-compatible Chat Completions
- IELTS Reading-to-Writing Coach close reading mode for reading analysis, synonym mining, writing transfer, templates, and guided imitation practice
- Vocabulary manager with search, sorting, filtering, delete, clear, and local status
- Sentence Bank for saved English sentences and AI analysis
- Review Center for basic vocabulary and sentence review
- Backup & Export for JSON backup, JSON import, vocabulary CSV export, and sentence Markdown export
- Settings for AI Provider, global display density, page margins, and reader typography preferences

## Local Development

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Build the project:

```bash
npm.cmd run build
```

Run lint checks:

```bash
npm.cmd run lint
```

Smoke test (v0.4 file checks):

```bash
npm.cmd run v0.4:smoke
```

Unit tests (Vitest):

```bash
npm.cmd run test
```

## Configure DeepSeek or GLM API Key

Open `Settings` in the app and choose an AI Provider.

For DeepSeek:

- Provider: `deepseek`
- Base URL: `https://api.deepseek.com/v1`
- Model: `deepseek-chat`
- API Key: paste your own DeepSeek API Key

For GLM:

- Provider: `glm`
- Base URL: `https://open.bigmodel.cn/api/paas/v4`
- Model: `glm-4-flash`
- API Key: paste your own GLM API Key

For custom OpenAI-compatible services, choose `custom` and fill in `baseUrl`, `model`, and `apiKey` manually. API Keys are stored only in the browser localStorage for this MVP. Do not commit real API Keys.

## Data Storage

This MVP stores data in browser `localStorage`.

Main keys:

- `deepread.articles`
- `deepread.vocabulary`
- `deepread.importedDictionary`
- `deepread.sentenceNotes`
- `deepread.termAnnotations`
- `deepread.writingPracticeReviews`
- `deepread.currentArticleId`
- `deepread.aiSettings`
- **IndexedDB**: `deepread-dictionary` (ECDICT entries and meta)

The app has no backend database and no cloud sync.

## Backup and Import

Open `Backup` in the app.

- `导出全部数据` downloads `deepread-backup-YYYY-MM-DD.json`
- exported `aiSettings` hide the real API Key
- `导入全部数据` imports a JSON backup and overwrites local learning data after confirmation
- imported backups do not overwrite the current API Key
- `导出 Vocabulary CSV` downloads `deepread-vocabulary.csv`
- `导出 Sentence Bank Markdown` downloads `deepread-sentence-bank.md`

## Current Limitations

- No backend
- No login or account system
- No cloud sync
- No PDF or EPUB import
- ~~No real dictionary integration~~ → **v0.4.2: ECDICT IndexedDB engine added**
- No full SRS algorithm
- No TTS
- IELTS support is focused on reading-to-writing close reading; it does not yet include full test simulation or scoring modules

## Tech Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
