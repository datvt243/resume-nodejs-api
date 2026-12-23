# Ship — refactor-545-unify-pdf-print
- Node: `refactor-545-unify-pdf-print` (SEALED, `agent-hub/evidence/verifier/2026-12-23/refactor-545-unify-pdf-print-seal.md`) · Branch: `refactor/545-unify-pdf-print` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "refactor(pdf): unify the PDF print paths and share one font fallback stack

- services/createPDF.ats.ts: printHtmlToPdf is the only Puppeteer launch (classic, modern, ATS, cover letter); every page locked down (JS off, only data:/normalize.css); page.pdf forced waitForFonts; FONT_FALLBACK_STACK + TAGGED_PDF_OPTIONS exported
- services/createPDF.ts: createCV -> renderPdfBuffer(data, lang, theme) -> printHtmlToPdf; classic + modern use the shared stack; no-unused-expressions cleared in pageRender
- services/createCoverLetter.ts: shared stack + TAGGED_PDF_OPTIONS
- tests: printHtmlToPdf lock-down/options test, all four templates use the stack

npm test: Tests: 1009 passed, 1009 total
npm run build: exit 0 (tsc clean); npm run lint: 249 problems (baseline 274), 0 in touched files

Node: refactor-545-unify-pdf-print (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-23/refactor-545-unify-pdf-print-seal.md

Refs #545

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin refactor/545-unify-pdf-print`
- `gh pr create --base staging --head refactor/545-unify-pdf-print (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit = the one that adds this note (`git log -1 -- agent-hub/evidence/ship/2026-12-23/refactor-545-unify-pdf-print-ship.md`). Push/PR/merge output: printed verbatim by ship.sh at run time, not stored here.

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
