# Reading → Vocabulary / Sentence Bank → Review Chain Design

## Goal
Make the core product flow feel complete and coherent:

`Reader → Sentence Bank / Vocabulary → Review`

The experience should support two review modes:
- lightweight review for fast repetition
- deep review for detailed study

This work is intentionally scoped to strengthen the existing pages instead of introducing a brand-new combined review surface.

## Why this change
The current app already has the main building blocks:
- `Reader` for reading, selecting text, adding vocabulary, saving sentences, and generating AI help
- `Vocabulary` for browsing saved words
- `SentenceBank` for browsing saved sentences
- `Review` for spaced repetition-style practice

What is still missing is a polished end-to-end loop. The pages exist, but the handoff between them is not yet strong enough:
- Reader actions are available, but the collection flow is spread across several buttons and states.
- Vocabulary and Sentence Bank show saved items, but they do not feel like dedicated organization centers.
- Review already supports words and sentences, but it needs clearer separation between fast review and deep review.

This design strengthens the existing pages and makes the learning loop feel intentional.

## Product direction
Use the current page structure and improve each page’s role:

- `Reader` = collect and capture
- `Vocabulary` = organize saved words
- `SentenceBank` = organize saved sentences
- `Review` = practice and retain

The key principle is:
- quick collection in Reader
- clear organization in the archive pages
- flexible review in Review

## 1. Reader improvements
Reader should remain the place where users discover and collect learning material.

### Main responsibilities
- Select a word or phrase and add it to vocabulary
- Save a sentence to the sentence bank
- Preserve source article, source sentence, and context metadata
- Keep translation, AI explanation, and note entry points available

### Design changes
- Make collection actions more explicit and consistent.
- Clarify the difference between:
  - collecting a word
  - collecting a sentence
  - adding something into the review pipeline
- Keep current advanced reading tools, but make the save/collect actions easier to understand.

### Outcome
Users should be able to read, capture, and move on without guessing where a saved item will go.

## 2. Vocabulary improvements
Vocabulary should act as the organization center for saved words.

### Main responsibilities
- Show the word, meaning, phonetic form, source sentence, and source article
- Preserve local dictionary data and AI context data
- Allow status updates such as learning, needs review, mastered, and new
- Surface review metadata when available

### Design changes
- Make source information more visible.
- Make the word card easier to scan.
- Keep the list focused on triage and review readiness rather than only display.
- Add clear paths for:
  - opening details
  - changing status
  - moving the item into active review mentally

### Outcome
Vocabulary becomes a real working set of words rather than a passive archive.

## 3. SentenceBank improvements
SentenceBank should act as the organization center for saved sentences.

### Main responsibilities
- Show the saved sentence, translation, analysis, source article, and save time
- Support status changes for learning / mastered style tracking
- Keep the sentence’s AI analysis available without making the page feel overloaded

### Design changes
- Make the source article and save metadata easier to find.
- Keep sentence analysis expandable instead of always expanded.
- Make the page feel like a sentence archive that can be triaged quickly.
- Support the same review-status logic used by Vocabulary.

### Outcome
SentenceBank becomes a stable place to organize and revisit saved sentences before deeper review.

## 4. Review improvements
Review is the last step in the chain and should support both quick repetition and deep study.

### Main responsibilities
- Review saved vocabulary and saved sentences
- Update review status and scheduling fields
- Let users move quickly through items
- Offer both lightweight and deep information density

### Two review modes

#### Lightweight mode
This is the default mode for fast practice.

Characteristics:
- show the card prompt first
- hide the answer until the user asks for it
- keep one strong answer-reveal action
- support quick judgment actions such as known / unknown / next
- keep the screen visually simple and fast

#### Deep mode
This mode is for deliberate study.

Characteristics:
- show richer word and sentence details
- show local dictionary information, AI context, and source sentence for words
- show translation, analysis, and source article context for sentences
- support slower, more reflective study

### Shared review behavior
Both modes should continue to use the same underlying review fields:
- `status`
- `reviewCount`
- `reviewStreak`
- `lastReviewedAt`
- `nextReviewAt`

The distinction is presentation and study depth, not a separate data model.

### Outcome
Review becomes a proper practice loop instead of just a list with buttons.

## 5. Data flow and state model
The current storage model already contains most of what is needed.

### Existing data that should remain central
- vocabulary entries
- sentence notes
- review metadata on both item types
- source article and source sentence references

### Design rule
Do not introduce a new duplicated review model if the current item records can already support the workflow.

The goal is to keep the implementation simple:
- collection happens in Reader
- organization happens in the archive pages
- scheduling and repetition happen in Review

## 6. Interaction principles
- Reader should be fast and low-friction.
- Archive pages should be informative but not cluttered.
- Review should prioritize the next action.
- Default to lightweight information, with deep detail available when needed.
- Keep all three pages consistent in status handling and language.

## 7. Implementation scope

### In scope
- Improve Reader collection actions and item capture flow
- Strengthen Vocabulary as a word organization page
- Strengthen SentenceBank as a sentence organization page
- Rebalance Review into lightweight and deep modes
- Harmonize shared review-status behavior
- Improve the end-to-end flow between the four pages

### Out of scope
- No new standalone review center page
- No major navigation redesign
- No storage migration to a new schema unless absolutely required
- No unrelated UI redesign beyond what supports this chain

## 8. Risks and mitigations

### Risk: the flow becomes too complex
Mitigation:
- keep the default path lightweight
- use deep review only when the user asks for more detail

### Risk: the archive pages become too verbose
Mitigation:
- keep details collapsible
- emphasize scanning and triage first

### Risk: review feels disconnected from collection
Mitigation:
- keep the same status and scheduling fields across pages
- make the saved-item metadata visible on both archive pages and review cards

### Risk: Reader becomes cluttered
Mitigation:
- limit visible actions to the most important collection paths
- keep advanced tools available but visually secondary

## 9. Verification plan
- Check that Reader can still collect words and sentences without breaking the existing flow.
- Confirm Vocabulary and SentenceBank still render saved data clearly.
- Confirm Review can move through both words and sentences with status updates.
- Confirm lightweight and deep review states are both usable.
- Run lint and relevant tests after implementation.

## Acceptance criteria
- The path from Reader to saved vocabulary / sentences to Review feels complete.
- Reader supports quick and understandable collection.
- Vocabulary and SentenceBank feel like organization centers rather than passive archives.
- Review supports both lightweight and deep study styles.
- Shared review metadata works consistently across vocabulary and sentence items.
