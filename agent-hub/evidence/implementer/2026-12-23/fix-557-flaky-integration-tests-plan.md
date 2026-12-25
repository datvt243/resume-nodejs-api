# 2026-12-23 - fix-557-flaky-integration-tests (plan)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-557-flaky-integration-tests`
Task: #557 fix flaky integration tests timing out at 5000 ms under full-suite load (https://github.com/datvt243/resume-nodejs-api/issues/557, title + body)

## Hub bytes before
103401

## Feature doc
none — analyst `no_feature` (`evidence/analyst/2026-12-23/flaky-integration-tests-spec.md`): test infrastructure, product behavior unchanged.

## Prior fixes
`git log --oneline -n 5 -- src/utils/bcrypt.ts jest.config.ts` (output in session, no prior fix on the timeout). Lead only.

## Cause (measured)
`node -e` bcrypt timing on this machine (8 CPUs): `12 rounds hash+compare 447 ms`, `4 rounds hash+compare 2 ms`. Integration `signUp` = register (hash) + login (compare); auth rate-limit test = 11 sequential change-password compares (~2.5 s idle). Full suite runs ~7 workers + real-Chrome PDF tests on 8 CPUs → bcrypt-heavy tests exceed 5000 ms at random.

## Plan
`src/utils/bcrypt.ts`: `saltRounds = NODE_ENV === 'test' ? 4 : 12`. Not a raised `testTimeout`: that hides the slow path and keeps the suite slow. Unit test: isolated module load under `production` → `genSalt(12)`; under `test` → `genSalt(4)`.
