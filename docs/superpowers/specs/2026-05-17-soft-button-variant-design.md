# Soft Button Variant Design

## Goal
Introduce a new `variant="soft"` to the shared `Button` component so the app can present secondary actions with a lightly elevated, neumorphic feel. Then migrate a broad set of existing secondary buttons across the app to this new variant to create a more consistent visual system.

## Why this change
The codebase currently uses several ad hoc button classes such as `btn-secondary`, `btn-accent`, `btn-success`, and `btn-danger` directly in feature components. That makes it hard to tune the look and feel of secondary actions in one place. A shared `Button` component with a `soft` variant centralizes styling, makes the visual language more consistent, and gives us a single place to refine hover, active, disabled, and dark-mode states.

## Design summary

### 1. Shared button foundation
Create or formalize a common `Button` component that accepts at least:
- `variant` (`primary`, `secondary`, `soft`, `ghost`, `danger`, `accent`, `success`)
- `size` (`sm`, `md`, `lg`)
- `disabled`
- optional `loading`
- standard React button props

The component should own all base layout, typography, spacing, and interaction states. Call sites should not need to compose button CSS directly for normal use.

### 2. `soft` visual treatment
The `soft` variant should feel gently raised rather than flat. It should use:
- a soft surface tone close to the surrounding cards
- a subtle border or highlight edge
- a light outer shadow and a small inset highlight
- a slightly stronger shadow and small upward translation on hover
- a soft pressed state on active
- a reduced shadow and muted colors when disabled

It should remain readable in dark mode and preserve the button’s semantic purpose without competing with primary actions.

### 3. Migration strategy
Replace a broad set of secondary action buttons with `soft`, especially:
- copy / share / save / cancel actions
- card-level utility buttons
- editor helper actions
- settings-page secondary actions
- other low-emphasis actions that currently use `btn-secondary`, `btn-accent`, or `btn-success`

Keep true primary actions and destructive actions visually stronger where needed. The goal is broad adoption, not a blanket replacement of every button.

### 4. Implementation approach
Use the shared component as the source of truth for visual styling. If the project already depends on a button wrapper, extend it there; otherwise add one and migrate call sites incrementally. Keep utility classes for exceptional one-off cases only.

## Non-goals
- Do not redesign every interactive element in the app.
- Do not remove semantic button variants that still communicate meaning, such as destructive actions.
- Do not change layout or interaction behavior beyond the button presentation.

## Risks and mitigations
- **Risk:** soft buttons may become too visually weak.  
  **Mitigation:** keep enough contrast in both themes and preserve border/shadow cues.
- **Risk:** a broad migration could create inconsistent spacing or size regressions.  
  **Mitigation:** keep button sizing centralized and verify high-use screens after migration.
- **Risk:** codebase may still contain legacy button classes for special cases.  
  **Mitigation:** leave them only where the semantic weight requires it and prefer the shared component elsewhere.

## Verification plan
- Run lint on edited files.
- Run the project test suite, especially any button or UI-related tests.
- Run a build or smoke test to confirm the new variant compiles and the migrated call sites still render.

## Acceptance criteria
- `Button` supports `variant="soft"`.
- `soft` has a lightly elevated, neumorphic appearance in light and dark mode.
- A meaningful set of secondary buttons across the app uses `soft`.
- Build, lint, and relevant tests pass after migration.
