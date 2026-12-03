# Ship — export-skills-languages-lang
- Node: `export-skills-languages-lang` (SEALED, `agent-hub/evidence/verifier/2026-11-29/export-skills-languages-lang-seal.md`) · Branch: `fix/503-pdf-docx-export` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "fix(export): main/familiar skills, translated language levels, lang-driven labels in PDF/DOCX

- services/createPDF.ats.ts: shared languageLine + splitSkills; ATS prints main/familiar skills first (picked ones dropped from professional rows), translated language level, Personal skills label
- services/createPDF.ts: classic PDF takes lang; every label + <html lang> from src/locales; skills with an unlisted group fall under Other
- services/createDocx.ts: DOCX takes lang; every label from src/locales; main/familiar/professional/personal rows
- locales/vi.ts, locales/en.ts: new cv.* keys (skill rows, labels, languageLevels)
- candidate_me/ats-check.ts: classic render gets lang; comment corrected
- filename headline fallback built with the request lang
- tests: skills order, language levels, full-section lang=en has no Vietnamese (classic + DOCX)

npm test: Test Suites: 76 passed, 76 total / Tests: 842 passed, 842 total
npm run build: exit 0

Node: export-skills-languages-lang (SEALED)
Evidence: agent-hub/evidence/verifier/2026-11-29/export-skills-languages-lang-seal.md

Closes #503

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin fix/503-pdf-docx-export`
- `gh pr create --base staging --head fix/503-pdf-docx-export (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `d6fc112`
```
$ git commit -m fix(export): main/familiar skills, translated language levels, lang-driven labels in PDF/DOCX

- services/createPDF.ats.ts: shared languageLine + splitSkills; ATS prints main/familiar skills first (picked ones dropped from professional rows), translated language level, Personal skills label
- services/createPDF.ts: classic PDF takes lang; every label + <html lang> from src/locales; skills with an unlisted group fall under Other
- services/createDocx.ts: DOCX takes lang; every label from src/locales; main/familiar/professional/personal rows
- locales/vi.ts, locales/en.ts: new cv.* keys (skill rows, labels, languageLevels)
- candidate_me/ats-check.ts: classic render gets lang; comment corrected
- filename headline fallback built with the request lang
- tests: skills order, language levels, full-section lang=en has no Vietnamese (classic + DOCX)

npm test: Test Suites: 76 passed, 76 total / Tests: 842 passed, 842 total
npm run build: exit 0

Node: export-skills-languages-lang (SEALED)
Evidence: agent-hub/evidence/verifier/2026-11-29/export-skills-languages-lang-seal.md

Closes #503

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[fix/503-pdf-docx-export d6fc112] fix(export): main/familiar skills, translated language levels, lang-driven labels in PDF/DOCX
 17 files changed, 1239 insertions(+), 84 deletions(-)
 create mode 100644 agent-hub/evidence/implementer/2026-11-29/export-skills-languages-lang-r2.md
 create mode 100644 agent-hub/evidence/implementer/2026-11-29/export-skills-languages-lang.md
 create mode 100644 agent-hub/evidence/verifier/2026-11-29/export-skills-languages-lang-reopen.md
 create mode 100644 agent-hub/evidence/verifier/2026-11-29/export-skills-languages-lang-seal.md
$ git push -u origin fix/503-pdf-docx-export
To https://github.com/datvt243/resume-nodejs-api.git
   f35ad06..d6fc112  fix/503-pdf-docx-export -> fix/503-pdf-docx-export
branch 'fix/503-pdf-docx-export' set up to track 'origin/fix/503-pdf-docx-export'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/517
build (20.x)	pass	2m7s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46242878863/job/141283441225	
build (22.x)	pass	1m17s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46242878863/job/141283441408	
$ gh pr merge 517 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
