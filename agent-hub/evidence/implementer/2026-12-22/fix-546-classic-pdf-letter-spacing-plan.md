# 2026-12-22 - fix-546-classic-pdf-letter-spacing (plan)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-546-classic-pdf-letter-spacing` (new row, PENDING; slug absent from `dev-loop-archive.md`, no other row cites #546)
Task: #546 Classic PDF: letter-spacing on text breaks extraction ("N G U Y Ễ N"), violates PDF standard rule 1. Remove `letter-spacing` from text-bearing selectors; add a pdf-parse test asserting the name extracts unspaced.
Branch: `fix/546-classic-pdf-letter-spacing` (base `staging` @ 4f36728, via `gh issue develop 546`).

## Hub bytes before: 101928
## Feature doc: doctrine/features/cv-export.md — Behavior #6/#8 (classic PDF via Puppeteer, streamed) unchanged; styling is not specified by the doc, pdf-export-standard rule 1 is the spec. No contradiction.
## Prior fixes
- `git log --oneline -n 6 -- src/services/createPDF.ts`: 561f51b (#542 escape), 9f51a6d (#543 Barlow), 6742711 (#540 head), 9b390d7 (font timeout), d6fc112, cf0b416 — none touched the classic letter-spacing rules.
- `evidence/implementer/2026-12-21/fix-542-pdf-escape-cv-text-diff.md` (Noticed + Dead ends): pdf-parse `bad XRef entry` flake in real-Chrome tests; extra Chromium launches caused full-suite timeouts → this node adds exactly one render.

## Acceptance criteria
1. No `letter-spacing` in classic or modern generated HTML (`createPDF.test.ts` rule-1 test extended from modern to both themes).
2. Real-Chrome test (`src/__tests__/services/classicPdfText.test.ts`) renders classic via `renderPdfBuffer`, extracts with `extractPdfText` (pdf-parse), asserts `VĂN NGUYỄN` / `FRONTEND DEVELOPER` / `EXPERIENCE` present and no `N G U Y`; red against pre-fix CSS.
3. `npm test` + `npm run build` green (load-dependent 5 s auth timeouts pre-existing, shown on base), lint <= 274 and none new in changed files.

## Anchors
`src/services/createPDF.ts` classic style block in `getHTMLLayout` (`.full-name`, `.heading`, `.item .title`, `.item .sub-title`; issue cited L524/534/561/568, actual L543/553/580/587 at 4f36728). Modern block already has none.
