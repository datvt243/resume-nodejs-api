# 2026-12-21 - fix-543-pdf-embed-barlow (plan)
Worker: implementer · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-543-pdf-embed-barlow` (PENDING, added this pass on branch `fix/543-pdf-embed-barlow`)
Task: datvt243/resume-nodejs-api#543 — PDF fonts: bounded wait is ineffective and splits Vietnamese glyphs; embed Barlow instead of fetching Google Fonts.

## Hub bytes before: 102489

## Feature doc: doctrine/features/cv-export.md
Behavior #8 (classic/modern via Puppeteer, buffer + `res.send`) unchanged. The doc says nothing about fonts (`grep -n -i "font\|barlow" doctrine/features/cv-export.md` → no lines). Doc unchanged.

## Prior fixes
`git log --oneline -n 5 -- src/services/createPDF.ts`:
- `9b390d7` (#540, node `fix-pdf-font-timeout`) — added `FONT_WAIT_MS`/`waitForFonts()` + `waitForFonts:false`; this node removes them (the issue's point 1–5).
- `6742711` (#540 follow-up) — repaired `<head>`; the Google Fonts `<link>`s it left are replaced here.

## Plan
Follow the issue's proposed fix (pdf-export-standard rule 2, "embed the font directly (base64 `@font-face`)"):
1. Vendor Barlow v13 400/700 × latin/latin-ext/vietnamese woff2 + `barlow.css` (Google's own `@font-face` blocks, unicode-ranges verbatim, urls local) + `OFL.txt` under `src/public/fonts/barlow/` — `npm run copy` already ships `src/public` to `dist/`.
2. Build the data-URI CSS once at module load; inline it as `<style>` in place of the 3 Google Fonts tags.
3. Delete `FONT_WAIT_MS`, `waitForFonts()`, both `waitForFonts:false` (page.pdf's default `document.fonts.ready` wait is now local and fast).
4. Delete `classicPdfFontStall.test.ts` + the mocked "font wait" block; add a real-Chrome test asserting `/BaseFont …+Barlow-Regular` and `+Barlow-Bold` with no Arial, for `createCV` classic + modern and `renderPdfBuffer`, Vietnamese name.

Weights: the CSS only uses 700/`bold` + the default 400 (`grep -n "font-weight" src/services/createPDF.ts` → `3 : 700;`, `3 : bold;`), so 300/500/600 are not vendored.
