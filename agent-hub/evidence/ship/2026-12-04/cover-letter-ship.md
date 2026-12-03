# Ship — cover-letter
- Node: `cover-letter` (SEALED, `agent-hub/evidence/verifier/2026-12-04/cover-letter-seal.md`) · Branch: `feature/513-cover-letter-section` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(cv): cover letter section linked to applications

- Section: new cover_letter CRUD at /api/v1/cover-letter (model, validate,
  service, controller, route) on createCrudService/createCrudController;
  localized { vi, en } body (<= 5000 each, >= 1 non-blank), title 1-100,
  optional applicationId checked against the caller's non-deleted
  applications (else 400 at applicationId); soft-delete/restore; account
  delete cascades.
- Export: GET /api/v1/download-pdf?coverLetter=<id> returns the letter
  alone (json | docx | pdf, one layout, template/profile ignored);
  malformed id 400 at coverLetter, unknown/deleted/foreign 404. Renderer
  in services/createCoverLetter.ts reuses the ATS escape/contact/print
  helpers (printHtmlToPdf extracted from createPDF.ats.ts, ATS output
  unchanged); date in Asia/Ho_Chi_Minh; i18n title/metadata.
- Registries/docs: Collections, modelObject, models index, swagger
  CoverLetter schema + coverLetter param, locales, .claude/rules api/models;
  joi.config _id typed (lint only).
- Tests: validate, service (memory Mongo), HTTP integration incl. real
  Chrome PDF text check, renderer unit tests.

npm test: Test Suites: 84 passed, 84 total / Tests: 941 passed, 941 total
npm run build: exit 0 · npm run lint: 259 problems (baseline 274), none new

Node: cover-letter (SEALED) · evidence: agent-hub/evidence/verifier/2026-12-04/cover-letter-seal.md
Refs #513

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/513-cover-letter-section`
- `gh pr create --base staging --head feature/513-cover-letter-section (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `545a563`
```
$ git commit -m feat(cv): cover letter section linked to applications

- Section: new cover_letter CRUD at /api/v1/cover-letter (model, validate,
  service, controller, route) on createCrudService/createCrudController;
  localized { vi, en } body (<= 5000 each, >= 1 non-blank), title 1-100,
  optional applicationId checked against the caller's non-deleted
  applications (else 400 at applicationId); soft-delete/restore; account
  delete cascades.
- Export: GET /api/v1/download-pdf?coverLetter=<id> returns the letter
  alone (json | docx | pdf, one layout, template/profile ignored);
  malformed id 400 at coverLetter, unknown/deleted/foreign 404. Renderer
  in services/createCoverLetter.ts reuses the ATS escape/contact/print
  helpers (printHtmlToPdf extracted from createPDF.ats.ts, ATS output
  unchanged); date in Asia/Ho_Chi_Minh; i18n title/metadata.
- Registries/docs: Collections, modelObject, models index, swagger
  CoverLetter schema + coverLetter param, locales, .claude/rules api/models;
  joi.config _id typed (lint only).
- Tests: validate, service (memory Mongo), HTTP integration incl. real
  Chrome PDF text check, renderer unit tests.

npm test: Test Suites: 84 passed, 84 total / Tests: 941 passed, 941 total
npm run build: exit 0 · npm run lint: 259 problems (baseline 274), none new

Node: cover-letter (SEALED) · evidence: agent-hub/evidence/verifier/2026-12-04/cover-letter-seal.md
Refs #513

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/513-cover-letter-section 545a563] feat(cv): cover letter section linked to applications
 33 files changed, 1409 insertions(+), 22 deletions(-)
 create mode 100644 agent-hub/doctrine/features/cover-letter.md
 create mode 100644 agent-hub/evidence/analyst/2026-12-04/cover-letter-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-04/cover-letter-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-04/cover-letter-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-04/cover-letter-seal.md
 create mode 100644 src/__tests__/candidate_profile/coverLetter.service.test.ts
 create mode 100644 src/__tests__/candidate_profile/coverLetter.validate.test.ts
 create mode 100644 src/__tests__/integration/coverLetter.http.test.ts
 create mode 100644 src/__tests__/services/createCoverLetter.test.ts
 create mode 100644 src/candidate_profile/cover_letter/coverLetter.controller.ts
 create mode 100644 src/candidate_profile/cover_letter/coverLetter.service.ts
 create mode 100644 src/candidate_profile/cover_letter/coverLetter.validate.ts
 create mode 100644 src/models/coverLetter.model.ts
 create mode 100644 src/routers/api/v1/coverLetter.route.ts
 create mode 100644 src/services/createCoverLetter.ts
$ git push -u origin feature/513-cover-letter-section
To https://github.com/datvt243/resume-nodejs-api.git
   78590e2..545a563  feature/513-cover-letter-section -> feature/513-cover-letter-section
branch 'feature/513-cover-letter-section' set up to track 'origin/feature/513-cover-letter-section'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/526
build (20.x)	pass	2m6s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47176798374/job/144504768757	
build (22.x)	pass	1m43s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47176798374/job/144504768358	
$ gh pr merge 526 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
