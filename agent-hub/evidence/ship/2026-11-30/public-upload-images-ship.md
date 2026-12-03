# Ship — public-upload-images
- Node: `public-upload-images` (SEALED, `agent-hub/evidence/verifier/2026-11-30/public-upload-images-seal.md`) · Branch: `fix/507-public-upload-images` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "fix(uploads): make section image filenames unguessable, record public-images decision

- src/middlewares/uploadImages.middleware.ts: stored name = 128-bit random hex + allow-listed extension (drops recordId + timestamp); comments state images are public by design and the URL is the only access control
- src/__tests__/candidate_profile/imageUploadRoutes.test.ts: per-test snapshot of the upload dir instead of the recordId prefix; URL asserted as /uploads/images/<32 hex>.png
- agent-hub: PROJECT.md Decisions row (option a: public static serving, unguessable names, legacy names kept), node + implementer/verifier evidence

npm test: Test Suites: 76 passed, 76 total / Tests: 843 passed, 843 total
npm run build: exit 0
npm run lint: 273 problems (baseline 274), none in touched files

Node: public-upload-images (SEALED)
Evidence: agent-hub/evidence/verifier/2026-11-30/public-upload-images-seal.md

Closes #507

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin fix/507-public-upload-images`
- `gh pr create --base staging --head fix/507-public-upload-images (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `2a2fc8e`
```
$ git commit -m fix(uploads): make section image filenames unguessable, record public-images decision

- src/middlewares/uploadImages.middleware.ts: stored name = 128-bit random hex + allow-listed extension (drops recordId + timestamp); comments state images are public by design and the URL is the only access control
- src/__tests__/candidate_profile/imageUploadRoutes.test.ts: per-test snapshot of the upload dir instead of the recordId prefix; URL asserted as /uploads/images/<32 hex>.png
- agent-hub: PROJECT.md Decisions row (option a: public static serving, unguessable names, legacy names kept), node + implementer/verifier evidence

npm test: Test Suites: 76 passed, 76 total / Tests: 843 passed, 843 total
npm run build: exit 0
npm run lint: 273 problems (baseline 274), none in touched files

Node: public-upload-images (SEALED)
Evidence: agent-hub/evidence/verifier/2026-11-30/public-upload-images-seal.md

Closes #507

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[fix/507-public-upload-images 2a2fc8e] fix(uploads): make section image filenames unguessable, record public-images decision
 10 files changed, 185 insertions(+), 15 deletions(-)
 create mode 100644 agent-hub/evidence/implementer/2026-11-30/public-upload-images-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-11-30/public-upload-images-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-11-30/public-upload-images-reopen.md
 create mode 100644 agent-hub/evidence/verifier/2026-11-30/public-upload-images-seal.md
$ git push -u origin fix/507-public-upload-images
To https://github.com/datvt243/resume-nodejs-api.git
   50b9b49..2a2fc8e  fix/507-public-upload-images -> fix/507-public-upload-images
branch 'fix/507-public-upload-images' set up to track 'origin/fix/507-public-upload-images'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/520
build (20.x)	pass	1m46s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46431742889/job/141893015264	
build (22.x)	pass	1m54s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46431742889/job/141893014562	
$ gh pr merge 520 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
