# UI Testing

## 2026-05-18 UI polish pass

Scope:
- Dashboard top navigation alignment, nav icon/text sizing, and primary action button contrast.
- Reader three-column header alignment, article pane rounding, and sidebar icon button consistency.
- Vocabulary filter visibility, card hover rounding, and expanded-card hierarchy.
- Review Center nested panel hierarchy and button contrast.
- Settings About version metadata.

Manual visual checks:
- Open `http://127.0.0.1:5173/` and compare the top navigation width with the page content.
- Open `/reader` and verify the left header icons share one button style, the center article header aligns with side headers, and the article pane has rounded corners.
- Open `/vocabulary`, hover a word card, and verify the hover surface keeps the card radius.
- Expand a word card in `/vocabulary` and verify nested panels use a consistent hierarchy.
- Open `/review` and verify stats, filters, prompt area, and action buttons read as one coherent level system.
- Open `/settings` and verify Version and Last Updated show the current release metadata.

Commands:

```bash
npm run build
npm test
```

Known note:
- If `npm run build` fails on an unrelated pre-existing unused symbol, run:

```bash
npx tsc --noEmit --noUnusedLocals false --noUnusedParameters false
```

Rendered QA fallback:
- Browser plugin is preferred when available.
- If Browser plugin is unavailable in the current Codex runtime, use Edge/Chromium headless screenshots against the local Vite server for desktop viewport checks.
