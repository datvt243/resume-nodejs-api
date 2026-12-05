# Ship — cv-tailor
- Node: `cv-tailor` (SEALED, `agent-hub/evidence/verifier/2026-12-03/cv-tailor-seal.md`) · Branch: `feature/510-cv-tailor-profile` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(cv): tailor CV entries to a job description

POST /api/v1/cv/tailor ranks the caller's own non-deleted education,
experience, project and certificate entries by job-description keyword
coverage (ats-check's matcher), ties by startDate desc; save: true creates
a Profile from the suggested ids plus every non-deleted award/reference.

- src/services/cvTailor.ts: pure rankSections (vi + en text, coverage, suggested ids)
- src/candidate_me/cv-tailor.ts: Joi body, owner-scoped reads, suggest 200 / save 201,
  nothing matched + save -> 400 VALIDATION_ERROR at jobDescription
- src/routers/api/v1/cv.route.ts: route + swagger; locales vi/en; .claude/rules/api.md row
- tests: services/cvTailor.test.ts (ranking), integration/cvTailor.http.test.ts
  (save, ownership, validation)

npm test: Test Suites: 78 passed, 78 total / Tests: 880 passed, 880 total
npm run build: exit 0 · lint 272 (base 272, baseline 274), none in touched files

Node: cv-tailor (SEALED) · evidence: agent-hub/evidence/verifier/2026-12-03/cv-tailor-seal.md

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/510-cv-tailor-profile`
- `gh pr create --base staging --head feature/510-cv-tailor-profile (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `0c567f7`
```
$ git commit -m feat(cv): tailor CV entries to a job description

POST /api/v1/cv/tailor ranks the caller's own non-deleted education,
experience, project and certificate entries by job-description keyword
coverage (ats-check's matcher), ties by startDate desc; save: true creates
a Profile from the suggested ids plus every non-deleted award/reference.

- src/services/cvTailor.ts: pure rankSections (vi + en text, coverage, suggested ids)
- src/candidate_me/cv-tailor.ts: Joi body, owner-scoped reads, suggest 200 / save 201,
  nothing matched + save -> 400 VALIDATION_ERROR at jobDescription
- src/routers/api/v1/cv.route.ts: route + swagger; locales vi/en; .claude/rules/api.md row
- tests: services/cvTailor.test.ts (ranking), integration/cvTailor.http.test.ts
  (save, ownership, validation)

npm test: Test Suites: 78 passed, 78 total / Tests: 880 passed, 880 total
npm run build: exit 0 · lint 272 (base 272, baseline 274), none in touched files

Node: cv-tailor (SEALED) · evidence: agent-hub/evidence/verifier/2026-12-03/cv-tailor-seal.md

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/510-cv-tailor-profile 0c567f7] feat(cv): tailor CV entries to a job description
 17 files changed, 740 insertions(+), 3 deletions(-)
 create mode 100644 agent-hub/doctrine/features/cv-tailor.md
 create mode 100644 agent-hub/evidence/analyst/2026-12-03/cv-tailor-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-03/cv-tailor-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-03/cv-tailor-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-03/cv-tailor-seal.md
 create mode 100644 src/__tests__/integration/cvTailor.http.test.ts
 create mode 100644 src/__tests__/services/cvTailor.test.ts
 create mode 100644 src/candidate_me/cv-tailor.ts
 create mode 100644 src/services/cvTailor.ts
$ git push -u origin feature/510-cv-tailor-profile
To https://github.com/datvt243/resume-nodejs-api.git
   3818f2b..0c567f7  feature/510-cv-tailor-profile -> feature/510-cv-tailor-profile
branch 'feature/510-cv-tailor-profile' set up to track 'origin/feature/510-cv-tailor-profile'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/523
build (20.x)	pass	2m13s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47103061878/job/144241535145	
build (22.x)	pass	1m24s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47103061878/job/144241534794	
$ gh pr merge 523 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
