# Ship — fix-546-classic-pdf-letter-spacing
- Node: `fix-546-classic-pdf-letter-spacing` (SEALED, `agent-hub/evidence/verifier/2026-12-22/fix-546-classic-pdf-letter-spacing-seal.md`) · Branch: `fix/546-classic-pdf-letter-spacing` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "fix(pdf): drop letter-spacing from classic CV text so it extracts as whole words

- src/services/createPDF.ts: remove letter-spacing from the classic
  .full-name, .heading, .item .title and .item .sub-title rules
  (pdf-export-standard rule 1); pdf-parse extracted "N G U YỄN" before
- src/__tests__/services/classicPdfText.test.ts: real-Chrome classic
  render + pdf-parse extraction asserts the name/heading/title unspaced
  (red on the old CSS), with a bounded retry for the pdf-parse flake
  after Puppeteer runs
- src/__tests__/services/createPDF.test.ts: the zero-letter-spacing HTML
  check now covers classic as well as modern

npm test: 1005/1006 passed; the 1 failure is the pre-existing 5 s
timeout in auth.http.test.ts (also fails on staging, 12/12 alone)
npm run build: exit 0; lint 259 problems = staging, none new

Node: fix-546-classic-pdf-letter-spacing
Evidence: agent-hub/evidence/verifier/2026-12-22/fix-546-classic-pdf-letter-spacing-seal.md

Closes #546

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin fix/546-classic-pdf-letter-spacing`
- `gh pr create --base staging --head fix/546-classic-pdf-letter-spacing (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit = the one that adds this note (`git log -1 -- agent-hub/evidence/ship/2026-12-22/fix-546-classic-pdf-letter-spacing-ship.md`). Push/PR/merge output: printed verbatim by ship.sh at run time, not stored here.

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
