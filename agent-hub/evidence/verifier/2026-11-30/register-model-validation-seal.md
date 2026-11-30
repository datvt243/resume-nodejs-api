# 2026-11-30 - register-model-validation — SEAL
- Worker: verifier · Version: 0.1.0
- Node: `register-model-validation` (`haven/diagrams/dev-loop.prime-mermaid.md`) · Issue #506 · Branch `fix/506-model-validation-register`
- Evidence audited: `evidence/implementer/2026-11-30/register-model-validation-diff.md`
- New PM status: SEALED

## Isolation proof
Fresh Agent-tool spawn from the main session with task string "You are the agent-hub VERIFIER worker ... run `verify_seal` on: Node: `register-model-validation` ... Write your verdict note into agent-hub/evidence/verifier/2026-11-30/" — no implementer reasoning in this context; this context wrote no part of the diff (`NeverVerifyOwnWork` holds).

## Reasoning
- Command vs `doctrine/MEMORY.md`: `npx jest <file>`, `npm test`, `npm run build` (Typecheck = inside Build), `npm run lint` — all match, run from repo root.
- Typecheck: `npm run build` → `build exit=0` cited on the final diff.
- Lint baseline 274: `✖ 273 problems (273 errors, 0 warnings)`; touched files `10` with diff vs `10` on base (all pre-existing `unbound-method` in the test file), `src/auth/auth.service.ts` 0 → no new problems in changed files (same reading as prior seals, e.g. `2026-11-09/search-in-profile-only-seal.md`).
- Output not cut/hidden: no `...`/"truncated" markers; Jest summary lines verbatim.
- Criterion (1) model-invalid → `VALIDATION_ERROR`/400 + `details[].field=email`, bcrypt/`create` not called: new test `#506 — fails model validation ...` asserts these + `findOne` not called; red without fix `Tests: 1 failed, 31 skipped, 32 total`, green `Tests: 32 passed, 32 total`.
- Criterion (2) feature doc `auth-register-login.md` Behavior #1 ("Invalid → 400 with per-field `details`"): same test, mapped through the real `toAppError` → `ValidationError` 400 with per-field errors; envelope covered by existing `helper.test.ts`/`errors.test.ts` (cited).
- Criterion (3) `npm test` + build: `Test Suites: 76 passed, 76 total` / `Tests: 843 passed, 843 total`; `build exit=0`.
- Comments per code-comments.md: one WHY line comment; no project opt-ins ON — cited.
- Coverage claim "only caller": `grep -rn "handlerRegister(" src ...` → `src/auth/auth.controller.ts:49` only — command + output cited.
- Issue "Done when" (payload passes Joi but fails model): note records with cited greps that Joi `email` is strictly tighter than the model regex, so no such HTTP payload exists; the service-level test is the defense-in-depth path. Node criteria were written to that reality; feature doc unchanged — accepted.
- `## Feature doc` present (unchanged, no operator answer needed). `## Review` present: 7 findings, each fixed / false positive with reason / moved to `## Noticed, not done`. Not `security`-labeled.
- `## Supersedes`/`## Still open`: none, `grep -n "506"` on the active diagram → only this row (re-confirmed).
- Doctrine proposal: none.
- Forbidden states: `ADHOC_WORK` no (node on diagram); `NO_EVIDENCE` no; `EDIT_UNVERIFIED` no (test/build/lint outputs cited); `CODE_IN_HAVEN` no (diff stat: only `.md` under `agent-hub/`); `DIAGRAM_DRIFT` no (row updated here).
- Seal gate: no outward-facing action (no commit/push).
- Proportionality: `git diff --stat` → `auth.service.ts` 7 lines (+3/-4), test +16, PROJECT.md trap row 1, diagram row 1 — matches the node, nothing extra.
- PROJECT.md trap row → "Resolved (#506)" with anchor `src/auth/auth.service.ts:46` — consistent with the note's Diff table.

## Applied on SEAL
- Row appended (SEALED) to `haven/diagrams/dev-loop-archive.md`; active row → archived pointer; pointer count 21 → oldest dropped, 20 remain.
- `doctrine/features/auth-register-login.md`: `Last verified: c2e21bc` added (fix SEAL — Status line unchanged).

## Re-run
none — audit-only; note outputs verbatim, commands match doctrine, no re-run trigger applies (not outward-facing, no PROJECT.md re-run class).
