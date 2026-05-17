# Dashboard Visual Rebalance Design

## Goal
Rebalance the UI across `Dashboard`, `Library`, `Review`, `Settings`, and `Backup` so the product feels denser, clearer, and more cohesive. The redesign should reduce excessive whitespace, clarify page hierarchy, remove repeated actions, and establish `Dashboard` as both a visual and structural reference for the rest of the app.

## Why this change
The current UI suffers from several related issues:
- Large vertical whitespace makes the app feel sparse and low-density.
- Cards use a very similar visual treatment, so hierarchy is weak.
- Dark primary buttons appear too often, diluting their importance.
- Several pages repeat the same action in multiple places.
- Settings forms are too wide for the type of data they collect.
- Dangerous actions do not feel distinct enough from normal actions.
- Page titles and labels are not consistent enough to feel like one system.

This redesign addresses those issues as one coordinated visual language update instead of isolated page fixes.

## Design direction
Use `Dashboard` as a double sample:
1. a visual sample for cards, buttons, headings, and spacing
2. an information-structure sample for how priority, status, and secondary content should be organized

The rest of the pages should follow the rules established there, while still adapting to their own purpose.

---

## 1. Global visual principles

### Density
- Reduce unnecessary vertical padding between sections.
- Tighten outer page margins and module spacing.
- Keep content readable, but avoid large empty areas that make the app feel underused.

### Hierarchy
- Not every card should look equally important.
- Introduce visible layers such as:
  - primary action panels
  - standard content cards
  - utility cards
  - dangerous action panels
- Use shadow, border weight, surface tone, and spacing to separate these layers.

### Button semantics
- Reserve dark primary buttons for the single most important action in a page or section.
- Use softer or ghost-style buttons for secondary actions.
- Avoid placing multiple visually strong buttons side by side unless they are truly equal in importance.

### Title system
- Standardize page titles and section headings.
- Use one consistent hierarchy for:
  - page title
  - optional short label or category tag
  - supporting description
- Avoid mixing unrelated title styles across pages.

### Dangerous actions
- Group dangerous actions in a clearly separated area.
- Use stronger contextual warning text, not just a red button.
- Make the destructive area feel intentionally different from normal configuration sections.

---

## 2. Dashboard as the primary sample

`Dashboard` should become the clearest expression of the new system.

### Structure
- Top area: one dominant action, such as `继续阅读`.
- Middle area: recent reading state and meaningful status information.
- Lower area: lightweight stats and secondary shortcuts.

### Rules established by Dashboard
- One page should have one obvious primary action.
- Repeated entry points should be collapsed into one action plus one history/status region.
- Secondary content should feel supportive, not equally urgent.
- Card hierarchy should be visible without needing labels to explain it.

### Repeated information cleanup
- `继续阅读` and `最近阅读` should no longer communicate the same thing.
- `继续阅读` becomes the direct action.
- `最近阅读` becomes history or context.

---

## 3. Page-specific redesigns

### Library
The main problem is repeated entry points and overly similar cards.

#### Changes
- Keep only one primary action on each content card, usually `继续阅读`.
- Remove `Reader` as a peer button.
- If `Reader` remains, it should become a secondary link or a clearer utility action such as `在 Reader 中打开`.
- Make the article card itself feel like the content container, while the bottom row becomes clearly secondary.
- Reduce the visual weight of footer controls so the card does not read like a mini toolbar.

#### Outcome
- The primary action is obvious.
- The card hierarchy becomes easier to scan.
- The page feels less repetitive.

### Review
The main problem is that statistics, filters, review state, and card content all compete equally.

#### Changes
- Compress top statistics into a lightweight status strip.
- Keep filters in a compact tool bar rather than a wide, flat control cluster.
- Make `显示答案` the strongest action on the page.
- Separate review content cards from vocabulary cards more clearly.
- Put the current review task ahead of informational context.

#### Outcome
- The user sees the next action first.
- The page feels like an action center rather than a stack of equally weighted modules.

### Settings
The main problem is that the AI settings area is too wide and the action hierarchy is too soft.

#### Changes
- Narrow the form width so API Key, Base URL, and Model fields are easier to read.
- Keep the configuration block visually compact and aligned with actual input lengths.
- Make `保存 AI 设置` the primary action.
- Separate `清除 AI 设置` into a more clearly dangerous action zone.
- Pull secondary settings into lighter cards or grouped sections.

#### Outcome
- The form becomes easier to scan.
- Save and clear no longer look like equal actions.
- The page feels more intentional and less empty.

### Backup
The main problem is that dangerous actions are not clearly differentiated enough from ordinary backup actions.

#### Changes
- Keep import/export/backup actions in the normal settings flow.
- Move delete/clear operations into a separate danger section.
- Add stronger explanatory text around destructive actions.
- Give the danger area a stronger boundary and more explicit warning tone.
- Prevent destructive actions from sharing the same visual weight as safe actions.

#### Outcome
- Safe and destructive actions are easier to distinguish.
- The user has a clearer risk model before clicking.

---

## 4. Button system rules

### Primary buttons
Use only for the strongest action in a page or section.
Examples may include:
- `继续阅读`
- `显示答案`
- `保存 AI 设置`

### Secondary buttons
Use softer, lighter treatments for actions that support the main flow.
Examples may include:
- utility links
- card-level secondary actions
- low-emphasis configuration actions

### Dangerous buttons
Use distinct danger styling only inside a clearly labeled destructive context.
- The danger area must contain supporting warning text.
- The destructive action should be visually separated from normal confirmation or save actions.

### Avoid button inflation
- Do not create multiple visually heavy buttons in one card unless they truly represent equal priority.
- Prefer one strong action and one or more lighter actions.

---

## 5. Title and label system

### Page headers
Use a consistent structure:
- small optional category label
- page title
- short supporting description if needed

### Rules
- Keep wording consistent across pages.
- Avoid mixing Chinese and English labels in a way that feels accidental.
- Use small uppercase labels only when they add real orientation value.
- Do not add labels just for decoration.

### Outcome
The app should feel like one product system rather than several disconnected pages.

---

## 6. Implementation scope

### In scope
- Layout tightening for all five pages
- Card hierarchy updates
- Button semantic updates
- Dashboard restructuring
- Library repeated-action cleanup
- Review priority and filter rebalancing
- Settings width reduction and danger grouping
- Backup danger-area clarification
- Title system normalization
- Minor interaction refinements that support hierarchy

### Out of scope
- No new feature work
- No large navigation redesign
- No data model changes
- No major behavior changes unrelated to hierarchy or visual clarity

---

## 7. Risks and mitigations

### Risk: the UI becomes too dense
Mitigation:
- Preserve enough padding inside cards and major sections.
- Use hierarchy to reduce clutter, not just compression.

### Risk: buttons become too subtle
Mitigation:
- Keep primary actions clearly strong.
- Test that secondary actions remain discoverable.

### Risk: page-specific structure drifts too far apart
Mitigation:
- Use Dashboard as the reference pattern.
- Reuse the same spacing, heading, and button rules across pages.

### Risk: dangerous actions are still not obvious enough
Mitigation:
- Separate destructive actions into their own section.
- Use warning text and visual boundaries together.

---

## 8. Verification plan
- Review the updated `Dashboard`, `Library`, `Review`, `Settings`, and `Backup` screens for consistent hierarchy.
- Confirm the page titles and section labels feel like a single system.
- Check that only truly primary actions use dark button styling.
- Confirm that repeated actions have been removed or demoted.
- Confirm that dangerous actions are visually separated from normal actions.
- Run lint and any relevant UI checks after implementation.

## Acceptance criteria
- The app feels denser without becoming cramped.
- `Dashboard` clearly establishes the visual and information hierarchy for the rest of the app.
- Repeated actions on `Library` and `Dashboard` are removed or demoted.
- `Settings` forms are narrower and easier to read.
- Dangerous actions on `Settings` and `Backup` are clearly separated and easier to recognize.
- Page titles and labels feel consistent across the product.
- Primary buttons are used more sparingly and feel more important.
