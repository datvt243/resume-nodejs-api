# Ship — fix-557-flaky-integration-tests
- Node: `fix-557-flaky-integration-tests` (SEALED, `agent-hub/evidence/verifier/2026-12-23/fix-557-flaky-integration-tests-seal.md`) · Branch: `fix/557-flaky-integration-tests` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "fix(test): stop integration tests timing out under full-suite load

- utils/bcrypt.ts: 4 bcrypt rounds only inside a Jest worker (JEST_WORKER_ID), 12 everywhere else; 12 rounds cost ~447 ms per hash+compare and pushed bcrypt-heavy integration tests past 5000 ms
- tests: startMongo() helper (__tests__/helpers/mongoMemory.ts) retries MongoMemoryServer.create() on a 'Port … already in use' clash between parallel workers; used by all 9 call sites; helpers dir ignored as a test path
- tests: bcrypt cost (12 outside Jest, 4 inside) and startMongo retry unit tests
- CLAUDE.md: stack line notes the Jest-only bcrypt cost

npm test x3: Tests: 1013 passed, 1013 total (each run, ~19-32 s, was ~47-52 s)
npm run build: exit 0 (tsc clean); npm run lint: 247 problems (baseline 274), 0 in touched files

Node: fix-557-flaky-integration-tests (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-23/fix-557-flaky-integration-tests-seal.md

Refs #557

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin fix/557-flaky-integration-tests`
- `gh pr create --base staging --head fix/557-flaky-integration-tests (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit = the one that adds this note (`git log -1 -- agent-hub/evidence/ship/2026-12-23/fix-557-flaky-integration-tests-ship.md`). Push/PR/merge output: printed verbatim by ship.sh at run time, not stored here.

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
