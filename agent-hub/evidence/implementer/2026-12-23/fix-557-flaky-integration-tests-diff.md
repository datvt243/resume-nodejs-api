# 2026-12-23 - fix-557-flaky-integration-tests (diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-557-flaky-integration-tests`
Task: #557 fix flaky integration tests timing out at 5000 ms under full-suite load (https://github.com/datvt243/resume-nodejs-api/issues/557)
Branch: `fix/557-flaky-integration-tests` (base `staging` @ 818eb94) · Plan: `evidence/implementer/2026-12-23/fix-557-flaky-integration-tests-plan.md` · Analyst: `evidence/analyst/2026-12-23/flaky-integration-tests-spec.md` (`no_feature`)

## Hub bytes before
103401

## Feature doc
none — analyst `no_feature` (test infrastructure; account-settings / job-applications / cv-snapshots behavior unchanged). Production bcrypt cost unchanged (12).

## Prior fixes
none — `git log --oneline -n 5 -- src/utils/bcrypt.ts jest.config.ts` → `6f5f8f5 docs(headers)…`, `e1ef91e refactor(comments)…`, `c931d4c fix: revert tsconfig moduleResolution…`, `7b92e15 #15 - Enhance password security requirements`, `0ac8798 format code` — none on test timeouts.

## Acceptance criteria clarified
Node fix changed during review: NODE_ENV==='test' → JEST_WORKER_ID (review finding 1-2); second root cause found while testing (MongoMemoryServer port clash) added as (1b). Node row updated in place.

## Cause (measured)
1. bcrypt cost: `12 rounds hash+compare 447 ms` vs `4 rounds hash+compare 2 ms` (node -e on this 8-CPU machine). Every integration signUp = 1 hash + 1 compare; the auth rate-limit test = 11 sequential compares. CPU-bound → under ~7 parallel workers + real-Chrome tests they pass 5000 ms.
2. Port race: run 2 after fix 1 → `Tests: 11 failed, 1001 passed, 1012 total`, every failure in `coverLetter.http.test.ts` with `Port "57247" already in use` at `MongoInstance.checkErrorInLine (node_modules/mongodb-memory-server-core/src/util/MongoInstance.ts:652:9)`. mongodb-memory-server-core 11.3.0 `getFreePort` picks a free port (`net.listen(0)` fallback) per process and mongod binds it later; `MongoMemoryServer.start` has no retry on that error (read `lib/MongoMemoryServer.js:84-134`, `lib/util/getport/index.js:37-78`). Per-worker fixed ports rejected: the per-process PORTS_CACHE (10 s) sends the next file in the same worker back to a random port.

## Diff
| file | why |
|---|---|
| `src/utils/bcrypt.ts` | `saltRounds = process.env['JEST_WORKER_ID'] ? 4 : 12` + 1 why-comment; `catch (e)`/`catch (error)` → `catch` (2 pre-existing no-unused-vars in a touched file) |
| `src/__tests__/utils/bcrypt.test.ts` | `bcrypt cost` describe: isolated module load without JEST_WORKER_ID → `genSalt(12)`, with it → `genSalt(4)` |
| `src/__tests__/helpers/mongoMemory.ts` (new) | `startMongo(attempts = 3)`: `MongoMemoryServer.create()`, retry only on an Error whose message includes `already in use` |
| `src/__tests__/utils/startMongo.test.ts` (new) | retry-then-success; non-port error rethrown after 1 call; port clash rethrown after 3 calls |
| 9 test files (`integration/{application,auth,coverLetter,cvRewrite,cvSnapshot,cvTailor,shareLink}.http.test.ts`, `candidate/visitDigest.service.test.ts`, `candidate_profile/coverLetter.service.test.ts`) | `MongoMemoryServer.create()` → `startMongo()`; value import → `import type` |
| `jest.config.ts` | `testPathIgnorePatterns` + `'/src/__tests__/helpers/'` (testRegex matches everything under `__tests__`, the helper has no tests) |
| `CLAUDE.md` | Stack line: `bcrypt (12 rounds; 4 only inside a Jest worker, utils/bcrypt.ts)` (review finding 8) |

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (doctrine/MEMORY.md): `npm test` ×3, `npm run build` (Typecheck: inside Build) + `npx tsc --noEmit | wc -l`, `npm run lint`, `npx eslint <touched files>`.

## Output
Final code, three consecutive `npm test`:
```
run 1: Test Suites: 90 passed, 90 total | Tests:       1013 passed, 1013 total | Time:        31.682 s
run 2: Test Suites: 90 passed, 90 total | Tests:       1013 passed, 1013 total | Time:        19.338 s, estimated 31 s
run 3: Test Suites: 90 passed, 90 total | Tests:       1013 passed, 1013 total | Time:        19.03 s
```
(no `✕`, no `already in use` in any of the 3 logs). Before the fix the full suite took `Time: 46.882 s` / `51.866 s` (release gate).
The 3 named tests (run 1):
```
✓ rate-limits change-password with the shared auth limiter (11th request → 429) (52 ms)
✓ overlapping sweeps mail a due row once (162 ms)
✓ rejects another candidate's snapshot with 400 at snapshotId, stores an own one, keeps it when omitted and unlinks on '' (67 ms)
```
New tests (run 1): `✓ outside Jest (any deploy) hashes with the right cost (757 ms)`, `✓ inside a Jest worker hashes with the right cost (284 ms)`, `✓ retries when another worker took the port, and returns the started server (1 ms)`, `✓ rethrows any other error at once, and a port clash after the last attempt (7 ms)`.
`npm run build` → `build exit 0`; `npx tsc --noEmit | wc -l` → `0`.
`npm run lint` → `✖ 247 problems (247 errors, 0 warnings)` (staging after #556: 249; −2 = the catch bindings).
`npx eslint src/utils/bcrypt.ts src/__tests__/utils/bcrypt.test.ts src/__tests__/utils/startMongo.test.ts src/__tests__/helpers/mongoMemory.ts src/__tests__/integration/*.ts src/__tests__/candidate/visitDigest.service.test.ts src/__tests__/candidate_profile/coverLetter.service.test.ts` → no output, `touched eslint exit 0` (`jest.config.ts` is outside the eslint config: "File ignored because no matching configuration was supplied").

## Acceptance
| Criterion | Evidence |
|---|---|
| 1 cost 12 outside Jest, 4 inside | `✓ outside Jest (any deploy) hashes with the right cost` (asserts `genSalt` got 12 with JEST_WORKER_ID deleted), `✓ inside a Jest worker hashes with the right cost` (4) |
| 1b port-clash retry | `✓ retries when another worker took the port…`, `✓ rethrows any other error at once, and a port clash after the last attempt`; all 9 call sites: `grep -rn "MongoMemoryServer.create(" src/__tests__` → `1 src/__tests__/helpers/mongoMemory.ts` (via `| cut -d: -f1 | sort | uniq -c`) |
| 2 green ×3 | the three `Tests: 1013 passed, 1013 total` lines above |
| 3 named tests well under 5000 ms | 52 ms / 162 ms / 67 ms (run 1 lines above) |
| 4 build | `build exit 0`, tsc `0` |
| 5 lint | 247 ≤ 274; touched files exit 0 |
| comments per code-comments.md | 2 why-comments (bcrypt cost gate, startMongo retry docblock), no `(#N)` refs |

## Supersedes
none — `grep -n "#557" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Still open
none

## Review
`/code-review medium` (forked), no blocking bug. Findings:
1. 4 rounds keyed on NODE_ENV — a deploy with NODE_ENV=test writes permanently weak hashes → **fixed**: keyed on `JEST_WORKER_ID` (set only by Jest).
2. ambient `NODE_ENV=development` in a shell defeats the speed-up (`jest.setup.ts` uses `??=`) → **fixed** by the same change.
3. string-matched retry vs one globalSetup mongod per run → Noticed (bigger harness change; retry removes the observed failure).
4. failed create() not cleaned before retry → MMS's own `start()` catch already calls `this.stop({ doCleanup: false })` (kills the spawned mongod; read `lib/MongoMemoryServer.js:97-108`); only the temp dbPath can remain → Noticed.
5-7. `jest.doMock('@/utils')` leak, wrong comment about config, NODE_ENV restore writing `'undefined'` → **gone**: the rewritten test no longer stubs `@/utils` or touches NODE_ENV; JEST_WORKER_ID is always set inside Jest, so the restore assignment is exact.
8. CLAUDE.md says bcrypt 12 rounds → **fixed** (Stack line).

## Noticed, not done
- One shared MongoMemoryServer in Jest `globalSetup` (per-file DB name) would remove the port race and ~9 mongod starts per run.
- `.claude/rules/api.md` auth flow still says `bcrypt(password, 12)` — true for every deploy.

## Dead ends
- Cost test via `jest.isolateModulesAsync` + dynamic `import()` → `Expected: 12 Received: 4` (shared mock still held earlier calls); switched to `jest.isolateModules` + `jest.requireActual` + `clearAllMocks`.
- Cost test with `NODE_ENV=production` load → `Invalid environment variables: - "TOKEN_SECRET" length must be at least 32 characters long`; obsolete after switching the gate to JEST_WORKER_ID.
- NODE_ENV-based gate → replaced after review finding 1-2 (see Review).

## Seal gate
none — no commit/push/external call; no production host contacted. `src/` diff shown in session.
