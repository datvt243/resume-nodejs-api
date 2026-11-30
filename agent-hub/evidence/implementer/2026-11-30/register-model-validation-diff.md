# 2026-11-30 - register-model-validation
- Worker: implementer · Version: 0.1.0
- Node: `register-model-validation` (`haven/diagrams/dev-loop.prime-mermaid.md`, IN_PROGRESS)
- Task (verbatim): "fix #506" → issue #506 "auth: run model-level validation before saving a new candidate on register" — body: `src/auth/auth.service.ts:49` has `TODO: validate data với mongo model.valid` — register persists after Joi only, skipping Mongoose model validation (also listed in PROJECT.md Traps). **Fix:** call `validateModel()` (`src/utils/valid.ts`) before persisting, throw `AppError` (VALIDATION) with `details` on failure, remove the TODO. **Done when:** a test posts a payload that passes Joi but fails the model and gets 400, nothing stored.
- Issue: https://github.com/datvt243/resume-nodejs-api/issues/506 · Branch: `fix/506-model-validation-register` (from `staging` @ `c2e21bc`)
- Status: sealed_pending_verifier

## Hub bytes before
101117

## Feature doc
`doctrine/features/auth-register-login.md` — Behavior #1 ("Invalid → 400 with per-field `details`") is the spec; this fix restores it for the model layer. Doc unchanged.

## Prior fixes
- `20af792` refactor(auth): throw AppError from auth service instead of returning { success: false } — established that the service throws AppError (followed here).
- `41df4ae` refactor(candidate): hide password at schema level with select: false — not related to validation.
- Notes: `evidence/implementer/2026-11-19/email-auth-links-plan.md`, `2026-11-20/account-settings-{plan,diff}.md` cite `auth.service.ts`; none touch register validation.
Commands: `git log --oneline -n 10 -- src/auth/auth.service.ts`, `grep -rlF -- 'auth.service.ts' evidence/implementer | sort | tail -5`; `grep -c register-model-validation haven/diagrams/dev-loop-archive.md` → `0`.

## Issue text vs reality (recorded, not a contradiction of the feature doc)
1. `validateModel()` does not exist: `grep -rn -E "validateModel|validateSync|\.validate\(\)|ValidationError" src | grep -v __tests__` → no `validateModel` anywhere; `src/utils/valid.ts` only has Joi `validateSchema`/`formatValidateError`. Used Mongoose's own static `CandidateModel.validate(obj)` as a plain `await` (house pattern: `src/candidate/candidate.service.ts:81-82`, `src/services/index.ts:290/317/359`); the thrown error reaches the existing `toAppError` (`src/utils/helper.ts:43`) through the controller's `handleError` (`src/auth/auth.controller.ts:57-58` → `helper.ts:142`), which already maps `mongoose.Error.ValidationError` → `ValidationError` (VALIDATION_ERROR, 400) with per-field `details` (`helper.ts:62-72`).
2. Before this fix `CandidateModel.create()` already ran schema validation before insert, so nothing invalid was ever stored — the real gap was that validation ran only AFTER the bcrypt hash + slug uniqueness lookup, and the service leaked a raw Mongoose error instead of throwing an AppError.
3. "A payload that passes Joi but fails the model" does not exist today: Joi `email` (`src/config/joi.config.ts:41-44`, `minDomainSegments: 2`, TLD allow-list com/net/vn, no whitespace) is strictly tighter than the model's `match: /^\S+@\S+\.\S+$/` (`src/models/candidate.model.ts:19`); password has no model validator. So the test drives `handlerRegister` (the service, below Joi) with the REAL model's `validate` and an input the model rejects — this is the defense-in-depth path the issue asks for.

## Diff
| File | Why |
|---|---|
| `src/auth/auth.service.ts` | remove the TODO; `await CandidateModel.validate({ email, password });` as the first step of `handlerRegister` (line 46), before `isEmailAlreadyExists`, bcrypt and slug lookup |
| `src/__tests__/auth/auth.service.test.ts` | new test `#506 — fails model validation with 400 VALIDATION_ERROR + details and stores nothing` (real model `validate` via `jest.requireActual` + `mockImplementationOnce`; maps the thrown error through the real `toAppError` from `@/utils/helper`) |
| `haven/diagrams/dev-loop.prime-mermaid.md` | node row `register-model-validation` appended |
| `doctrine/domains/PROJECT.md` | Trap row `auth.service.ts:40 skips Mongoose model-level validation` → "Resolved (#506)" with anchor `src/auth/auth.service.ts:46` |

The test file automocks the model, so in the other 31 tests `CandidateModel.validate` returns `undefined` — `await undefined` is a no-op, existing tests unchanged.

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (verbatim from `doctrine/MEMORY.md`):
- `npx jest src/__tests__/auth/auth.service.test.ts`
- `npm test`
- `npm run build` (Typecheck row = `inside Build`)
- `npm run lint`

## Output
Red-before (fix stashed: `git stash push -q src/auth/auth.service.ts && npx jest src/__tests__/auth/auth.service.test.ts -t "#506"`):
```
      ✕ #506 — fails model validation with 400 VALIDATION_ERROR + details and stores nothing (11 ms)
Tests:       1 failed, 31 skipped, 32 total
```
(re-run on the FINAL diff, after review fixes — same result:)
```
      ✕ #506 — fails model validation with 400 VALIDATION_ERROR + details and stores nothing (9 ms)
Tests:       1 failed, 31 skipped, 32 total
```
Green, one file (final diff):
```
Tests:       32 passed, 32 total
```
`npm test` (final diff):
```
Test Suites: 76 passed, 76 total
Tests:       843 passed, 843 total
```
`npm run build`: `build exit=0` (final diff; earlier run tail: `> resume-nodejs-api@2.11.0 copy` / `> cp -R ./src/public ./dist/`).
`npm run lint`: `✖ 273 problems (273 errors, 0 warnings)` — ≤ baseline 274.
Touched files only: `npx eslint src/__tests__/auth/auth.service.test.ts src/auth/auth.service.ts | grep -c -E "^\s+[0-9]+:"` → `10` with the diff, `10` on the base (`git stash`). All 10 are pre-existing `unbound-method` hits in the test file (e.g. `71:14`); `src/auth/auth.service.ts` has 0. (First version of the test used `expect(CandidateModel.create).not.toHaveBeenCalled()` → added an 11th `unbound-method` at `167:14`; rewritten as `expect((CandidateModel.create as jest.Mock).mock.calls).toHaveLength(0)` → back to 10.)

## Acceptance
| Criterion | Evidence |
|---|---|
| (1) model-invalid input → rejects `VALIDATION_ERROR`/400 + `details[].field=email`; bcrypt + `create` not called | new test: `toAppError(err)` matches `errorCode: VALIDATION_ERROR, statusCode: 400, errors: [objectContaining({ field: 'email' })]`; `findOne.mock.calls` length 0, `bcryptGenerateSalt` not called, `create.mock.calls` length 0 → `Tests: 32 passed, 32 total`; red without fix `1 failed` |
| (2) matches `features/auth-register-login.md` Behavior #1 (invalid → 400 + per-field `details`) | same test; `toAppError` → `ValidationError` → `sendError` envelope `error.details` (`helper.ts:62-72`, existing coverage `src/__tests__/utils/helper.test.ts:56`, `src/__tests__/middlewares/errors.test.ts:40`) |
| (3) `npm test` + `npm run build` green | `Tests: 843 passed, 843 total`; `build exit=0` |
| TODO removed | diff removes `TODO: validate data với mongo model.valid` |
| Only caller unaffected | `grep -rn "handlerRegister(" src --include='*.ts' \| grep -v __tests__` → `src/auth/auth.controller.ts:49` only; its errors already go to `sendError` |
| comments per code-comments.md | one added line comment stating the why (ordering before the costly hash/slug + failure mapping); no project opt-ins are ON (`## Project opt-ins (OFF unless marked ON here)`) |

## Supersedes
none — `grep -n "506" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Still open
none

## Review
`/code-review medium` (forked) on the first version (try/catch + `toAppError`, validate after the email lookup). 7 findings:
1. Check can't fail on real traffic (Joi stricter than model; model `required: [false]`) — true, already recorded under "Issue text vs reality" #3; defense-in-depth is what #506 asks for. No code change.
2. Validates `{ email, password }`, not the saved doc (hashed password, slug) — false positive for this scope: validating the final doc is exactly what `CandidateModel.create()` already does on insert; the point of #506 is a check BEFORE the costly work, and slug comes from `generateUniqueCandidateSlug` (`src/utils/slug.ts`, already slugified). No change.
3. Validate ran after `isEmailAlreadyExists` (DB round-trip, 409 before 400) — FIXED: moved to the first step; test asserts `findOne.mock.calls` length 0.
4. try/catch + `toAppError` redundant with controller `handleError` and unlike the house pattern — FIXED: plain `await` (see Diff); test maps through the real `toAppError` to prove the 400 envelope.
5. `toAppError` translates only `kind === 'required'`; the email `match` message stays hard-coded Vietnamese — pre-existing in `helper.ts:62-72`, moved to `## Noticed, not done`.
6. Permanent `mockImplementation` leaks real validation into later tests — FIXED: `mockImplementationOnce`.
7. Altitude: make schema `required: true` instead — changes every candidate write path (change-email, reset, updates); out of scope, moved to `## Noticed, not done`.
Re-verified after fixes: red/green, `npm test`, `npm run build`, lint (outputs above are from the final diff).

## Noticed, not done
- `toAppError` (`src/utils/helper.ts:62-72`) only translates Mongoose `required` errors; `match` errors (e.g. candidate email `'Email không đúng định dạng'`) ignore `?lang=` (review #5).
- Candidate schema `email`/`password` are `required: [false, ...]` — making them required would enforce at every write path (review #7); own node if wanted.
- Issue/PROJECT.md named a non-existent `validateModel()` helper — not created (Mongoose `Model.validate` + `toAppError` cover it).
- The `_id: null` / re-fetch quirk in `handlerRegister` (tracked as `fix-create-response-null-id`) untouched.

## Dead ends
- `.catch()` chain on `CandidateModel.validate(...)` — dropped before running: automocked model returns `undefined`, `.catch` would TypeError in the other 31 tests.
- `try { await validate } catch { throw toAppError(err, lang) }` after the email lookup — replaced per review #3/#4 (redundant with controller `handleError`; ran after a DB round-trip).

## Seal gate
none — no outward-facing action (no commit/push).
