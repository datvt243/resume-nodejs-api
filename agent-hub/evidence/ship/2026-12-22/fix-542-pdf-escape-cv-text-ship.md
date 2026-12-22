# Ship — fix-542-pdf-escape-cv-text
- Node: `fix-542-pdf-escape-cv-text` (SEALED, `agent-hub/evidence/verifier/2026-12-22/fix-542-pdf-escape-cv-text-seal.md`) · Branch: `fix/542-escape-pdf-cv-text` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "fix(pdf): escape candidate text and lock down Chrome in classic/modern export

Candidate-written CV fields were interpolated raw into the classic/modern
HTML loaded into a --no-sandbox, JS-enabled Chromium: <img src> reached
internal addresses (SSRF) and <script>while(true){}</script> hung the render.

- src/services/createPDF.ts: escapeHtml on titles, subtitles, skills, skill
  groups, name/contact/links, language lines and references;
  sanitizeDescription (ATS allow-list) on description, introduction, career,
  careerGoal. New lockDownPage(): JS disabled + request interception that
  only continues data: URLs and normalize.css, used by createCV and
  renderPdfBuffer before setContent.
- src/services/createPDF.ats.ts: export sanitizeDescription; escapeHtml
  accepts undefined/null so entries missing a field print nothing instead
  of throwing.
- tests: createPDF.test.ts covers escaping/sanitizing, missing-field
  no-throw and lock-down order; classicPdfFonts.test.ts real-Chrome renders
  now carry an injection payload and assert no request reaches a local
  listener (fails on HEAD: render hangs 30s).

npm test: Tests: 2 failed, 1003 passed, 1005 total — the 2 are 5s timeouts
(auth rate-limit, cvSnapshot) that also fail on staging and pass alone (33/33).
npm run build: BUILD_EXIT=0. Lint 259 (baseline 274), none new in touched files.

Node: fix-542-pdf-escape-cv-text (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-22/fix-542-pdf-escape-cv-text-seal.md

Closes #542

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin fix/542-escape-pdf-cv-text`
- `gh pr create --base staging --head fix/542-escape-pdf-cv-text (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit = the one that adds this note (`git log -1 -- agent-hub/evidence/ship/2026-12-22/fix-542-pdf-escape-cv-text-ship.md`). Push/PR/merge output: printed verbatim by ship.sh at run time, not stored here.

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
