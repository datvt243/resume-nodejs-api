# Ship — fix-543-pdf-embed-barlow
- Node: `fix-543-pdf-embed-barlow` (SEALED, `agent-hub/evidence/verifier/2026-12-21/fix-543-pdf-embed-barlow-seal.md`) · Branch: `fix/543-pdf-embed-barlow` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "fix(pdf): embed Barlow as base64 @font-face instead of fetching Google Fonts

- src/public/fonts/barlow/: vendored Barlow v13 400/700 latin, latin-ext and
  vietnamese woff2 + barlow.css (Google's unicode-ranges, local urls) + OFL.txt
- src/services/createPDF.ts: build the data-URI @font-face CSS once at module
  load and inline it in place of the Google Fonts links; remove FONT_WAIT_MS,
  waitForFonts() and both waitForFonts:false (page.pdf's default wait is now local)
- tests: delete classicPdfFontStall.test.ts; new real-Chrome classicPdfFonts.test.ts
  asserts Barlow regular+bold embedded, no Arial, for createCV classic/modern and
  renderPdfBuffer with a Vietnamese name; createPDF.test.ts checks the embedded faces

npm test: Test Suites: 88 passed, 88 total / Tests: 1002 passed, 1002 total
npm run build: BUILD_EXIT=0

Node: fix-543-pdf-embed-barlow (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-21/fix-543-pdf-embed-barlow-seal.md

Closes #543

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin fix/543-pdf-embed-barlow`
- `gh pr create --base staging --head fix/543-pdf-embed-barlow (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit = the one that adds this note (`git log -1 -- agent-hub/evidence/ship/2026-12-21/fix-543-pdf-embed-barlow-ship.md`). Push/PR/merge output: printed verbatim by ship.sh at run time, not stored here.

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
