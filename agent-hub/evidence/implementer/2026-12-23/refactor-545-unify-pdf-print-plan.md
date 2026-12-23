# 2026-12-23 - refactor-545-unify-pdf-print (plan)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `refactor-545-unify-pdf-print`
Task: #545 Refactor: unify the three PDF print paths and share one font fallback stack (issue title + body, https://github.com/datvt243/resume-nodejs-api/issues/545)

## Hub bytes before
103420

## Feature doc
`doctrine/features/cv-export.md` — refactor, no behavior change; node criterion 6 = Behavior #8, #9.

## Acceptance criteria clarified
Issue's "one print path" / "export one constant" → measurable greps on the node (criteria 1-2). Issue line refs (createCV L66/78 font wait, ats L466) predate #543: the bounded font wait is gone; classic/modern now rely on page.pdf's default `waitForFonts: true` (puppeteer 22.15.0, `common/util.js:329`), ATS still adds an explicit `page.evaluate(() => document.fonts.ready)` — that's the remaining "different font rule".

## Plan
- `createPDF.ats.ts`: export `FONT_FALLBACK_STACK`; move `lockDownPage` + `NORMALIZE_CSS_URL` here (createPDF.ts already imports from ats; reverse import would be circular); `printHtmlToPdf(html, pdfOptions)` = launch → lock down → setContent → page.pdf (built-in font wait) → close in finally. ATS passes `{format, margin 15mm, tagged, outline}`, cover letter same as before.
- `createPDF.ts`: `renderPdfBuffer(data, lang, theme='classic')` → `printHtmlToPdf(html, {format:'A4', margin 5mm})`; `createCV` calls `renderPdfBuffer` and only sets headers/sends. Classic + modern stacks use the constant.
- `createCoverLetter.ts`: body font uses the constant.
- Tests: ATS fake page gets lock-down methods; new tests: stack in all four templates, ATS/cover-letter print path locks down.

## Prior fixes
n/a — refactor.
