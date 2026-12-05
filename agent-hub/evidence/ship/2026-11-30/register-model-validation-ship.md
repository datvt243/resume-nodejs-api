# Ship — register-model-validation
- Node: `register-model-validation` (SEALED, `agent-hub/evidence/verifier/2026-11-30/register-model-validation-seal.md`) · Branch: `fix/506-model-validation-register` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "fix(auth): run model-level validation before saving a new candidate on register

- src/auth/auth.service.ts: handlerRegister awaits CandidateModel.validate({ email, password }) as its first step, before the email lookup, bcrypt hash and slug lookup; a Mongoose ValidationError becomes 400 VALIDATION_ERROR with per-field details via toAppError. Removes the TODO.
- src/__tests__/auth/auth.service.test.ts: model-invalid input -> 400 VALIDATION_ERROR with details[].field=email; no findOne, no hash, no create.
- agent-hub: node, evidence notes, PROJECT.md trap marked resolved.

npm test: Tests: 843 passed, 843 total
npm run build: exit 0

Node: register-model-validation (SEALED)
Evidence: agent-hub/evidence/verifier/2026-11-30/register-model-validation-seal.md

Closes #506

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin fix/506-model-validation-register`
- `gh pr create --base staging --head fix/506-model-validation-register (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `7fc195c`
```
$ git commit -m fix(auth): run model-level validation before saving a new candidate on register

- src/auth/auth.service.ts: handlerRegister awaits CandidateModel.validate({ email, password }) as its first step, before the email lookup, bcrypt hash and slug lookup; a Mongoose ValidationError becomes 400 VALIDATION_ERROR with per-field details via toAppError. Removes the TODO.
- src/__tests__/auth/auth.service.test.ts: model-invalid input -> 400 VALIDATION_ERROR with details[].field=email; no findOne, no hash, no create.
- agent-hub: node, evidence notes, PROJECT.md trap marked resolved.

npm test: Tests: 843 passed, 843 total
npm run build: exit 0

Node: register-model-validation (SEALED)
Evidence: agent-hub/evidence/verifier/2026-11-30/register-model-validation-seal.md

Closes #506

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[fix/506-model-validation-register 7fc195c] fix(auth): run model-level validation before saving a new candidate on register
 9 files changed, 162 insertions(+), 6 deletions(-)
 create mode 100644 agent-hub/evidence/implementer/2026-11-30/register-model-validation-diff.md
 create mode 100644 agent-hub/evidence/verifier/2026-11-30/register-model-validation-seal.md
$ git push -u origin fix/506-model-validation-register
To https://github.com/datvt243/resume-nodejs-api.git
   c2e21bc..7fc195c  fix/506-model-validation-register -> fix/506-model-validation-register
branch 'fix/506-model-validation-register' set up to track 'origin/fix/506-model-validation-register'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/519
build (20.x)	pass	1m39s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46426793686/job/141875709263	
build (22.x)	pass	2m3s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46426793686/job/141875708833	
$ gh pr merge 519 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
