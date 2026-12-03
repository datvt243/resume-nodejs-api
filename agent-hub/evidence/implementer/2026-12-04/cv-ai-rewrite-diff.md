# 2026-12-04 - cv-ai-rewrite (implementer evidence)
Node: `cv-ai-rewrite` (#515) · Branch: `feature/515-ai-assisted-rewrite` @ base `7d8d11b` · Status: sealed_pending_verifier
Plan: `evidence/implementer/2026-12-04/cv-ai-rewrite-plan.md`

## Hub bytes before: 101892

## Feature doc: doctrine/features/cv-ai-rewrite.md
Not edited by the implementer (Status stays draft; verifier marks it on SEAL).

## Diff
| File | Why |
|---|---|
| `src/services/aiRewrite.ts` (new) | Flag `isAiRewriteEnabled` (trimmed `AI_REWRITE_API_KEY`, rule 2), `redact` (email/URL/9+ digit phone → `[redacted]`, rule 7), fixed `REWRITE_RUBRIC` (rule 8), `parseSuggestions`, `requestSuggestions` = raw `fetch` to Anthropic Messages API (rule 3), every failure → 503 (rule 11), logs only status/error name |
| `src/candidate_me/cv-rewrite.ts` (new) | Controller: 503 when off, Joi body (`section`/`id`/`lang`, `candidateId` stripped — rules 1, 4), owner + `deletedAt: null` lookup, one 404 (rule 5), empty `description[lang]` → 400 at `description` (rule 6), sends only redacted description/position/company\|technology (rule 7), slice 3, 0 → 503, nothing written (rule 9), localized messages (rule 12) |
| `src/middlewares/rateLimit.middleware.ts` | `perUser` option (key `prefix:userId`), `aiRewriteLimiter` 20 / 24 h (rule 10). Review fixes: Redis failure / null client now falls through to the in-memory store instead of `next()` (doc edge case "Redis down → in-memory, same rule"; matches CLAUDE.md "Redis failure falls back to in-memory" — applies to every limiter); a blocked key with no TTL gets its expiry re-set |
| `src/routers/api/v1/cv.route.ts` | `POST /rewrite` behind `aiRewriteLimiter` + swagger block |
| `src/locales/{en,vi}.ts` | `cvRewrite.{disabled,completed,notFound,emptyDescription}` |
| `src/__tests__/integration/cvRewrite.http.test.ts` (new) | Acceptance tests, `requestSuggestions` mocked |
| `src/__tests__/services/aiRewrite.test.ts` (new) | `redact`/`parseSuggestions`/`requestSuggestions` with `fetch` mocked |
| `src/__tests__/middlewares/rateLimit.test.ts` | perUser bucket across IPs; Redis-failure fallback; TTL re-set |
| `CLAUDE.md`, `.claude/rules/api.md` | env vars + endpoint row |

Provider request choices (claude-api skill, loaded this pass): `anthropic-version: 2026-10-21` (no sampling params), default model `claude-opus-5-5` (skill default; `AI_REWRITE_MODEL` overrides), refusal fallback `fallbacks: "default"` + beta `server-side-fallback-2026-07-01` (skill: on by default for Opus 5.5), `output_config.effort: "low"`, `max_tokens: 4096`, 60 s timeout.

## Command
From `doctrine/MEMORY.md`: `npm test` · `npx jest <file>` · `npm run build` (Typecheck row = inside Build) · `npm run lint`.

## Output
Final-tree `npm test` (full run 2):
```
Test Suites: 87 passed, 87 total
Tests:       991 passed, 991 total
Snapshots:   0 total
Time:        22.867 s, estimated 28 s
```
Full run 1 on the same tree (before nothing changed in between):
```
FAIL src/__tests__/services/baseSoftDelete.test.ts
FAIL src/__tests__/integration/auth.http.test.ts (16.787 s)
    ✕ change-password logs other sessions out, keeps the caller signed in, and swaps the login password (5002 ms)
Test Suites: 2 failed, 85 passed, 87 total
Tests:       1 failed, 978 passed, 979 total
```
Explained as load flakes, touching no changed file: `npx jest src/__tests__/services/baseSoftDelete.test.ts` alone → `Tests:       12 passed, 12 total`; `npx jest src/__tests__/integration/auth.http.test.ts` alone ×3 → `Tests:       12 passed, 12 total` (×3). The auth.http 5 s timeout flake was already noted in `evidence/verifier/2026-12-04/cv-snapshots-seal.md`.

`npx jest src/__tests__/integration/cvRewrite.http.test.ts src/__tests__/services/aiRewrite.test.ts src/__tests__/middlewares/rateLimit.test.ts --verbose` (final tree):
```
    ✓ replaces emails, URLs and 9+ digit phone numbers, keeps dates and short metrics (2 ms)
    ✓ reads the JSON array of strings out of the text blocks (1 ms)
    ✓ skips brackets in the prose around the array
    ✓ returns null for refusal
    ✓ returns null for no array
    ✓ returns null for broken JSON
    ✓ returns null for no content (1 ms)
    ✓ returns null for not an object
    ✓ posts the fields, rubric and default model to the Messages API and returns the suggestions (1 ms)
    ✓ uses AI_REWRITE_MODEL when set
    ✓ throws 503 SERVICE_UNAVAILABLE on a non-2xx answer, logging neither key nor text (1 ms)
    ✓ throws 503 SERVICE_UNAVAILABLE on a refusal, logging neither key nor text
    ✓ throws 503 SERVICE_UNAVAILABLE on an unparseable reply, logging neither key nor text
    ✓ throws 503 SERVICE_UNAVAILABLE on an empty array, logging neither key nor text (1 ms)
    ✓ throws 503 SERVICE_UNAVAILABLE on a network error, logging neither key nor text
    ✓ allows requests up to max and blocks afterwards (10 ms)
    ✓ authLimiter allows 10 requests per window and blocks the 11th (issue #387) (1 ms)
    ✓ perUser keys on the user only: one bucket across IPs, separate per user (1 ms)
    ✓ separates limits by IP and userId
    ✓ skips rate limiting for exempt paths (1 ms)
    ✓ sets correct rate limit headers
    ✓ removes expired entries when cleanup runs (1 ms)
    ✓ falls back to the in-memory store when Redis fails, so the limit still binds (606 ms)
    ✓ re-sets a missing expiry on a blocked key
    ✓ answers 401 without auth (163 ms)
    ✓ answers 503 SERVICE_UNAVAILABLE when AI_REWRITE_API_KEY is unset, without calling the client (545 ms)
    ✓ answers 503 SERVICE_UNAVAILABLE when AI_REWRITE_API_KEY is whitespace-only, without calling the client (459 ms)
    ✓ returns suggestions for an own experience entry, sends only description/position/company and writes nothing (463 ms)
    ✓ returns suggestions for an own project entry, sending technology but never the link (460 ms)
    ✓ defaults lang to the request language (460 ms)
    ✓ redacts email, phone and URL before sending; the response original keeps them (459 ms)
    ✓ keeps the first 3 of 5 suggestions (459 ms)
    ✓ answers 503 when the client returns 0 suggestions (458 ms)
    ✓ answers 503 when the client rejects (460 ms)
    ✓ answers the same 404 for another candidate's, a soft-deleted, an unknown and a malformed id, without calling the client (923 ms)
    ✓ answers 400 VALIDATION_ERROR for section not allowed (456 ms)
    ✓ answers 400 VALIDATION_ERROR for missing id (456 ms)
    ✓ answers 400 VALIDATION_ERROR for lang not allowed (455 ms)
    ✓ answers 400 at description when the description is empty in lang, without calling the client (462 ms)
    ✓ answers 429 RATE_LIMITED on the 21st request in 24 h without calling the client; another candidate is unaffected (962 ms)
Test Suites: 3 passed, 3 total
Tests:       40 passed, 40 total
```
`npx jest src/__tests__/middlewares` (before review fixes): `Test Suites: 10 passed` within the 12-suite run (the other 2 failures were the then-new aiRewrite/cvRewrite tests, since fixed); final tree full run above covers it.

`npm run build` (final tree):
```
> tsc && npm run copy

> resume-nodejs-api@2.11.0 copy
> cp -R ./src/public ./dist/

build exit 0
```
`npm run lint` (final tree):
```
✖ 259 problems (259 errors, 0 warnings)
  20 errors and 0 warnings potentially fixable with the `--fix` option.
```
259 ≤ baseline 274. Per-file (`npx eslint -f json <files>` summarized), final tree vs base `7d8d11b` (`git stash`):
```
src/__tests__/integration/cvRewrite.http.test.ts 0 {}
src/__tests__/middlewares/rateLimit.test.ts 13 {"@typescript-eslint/await-thenable":9,"@typescript-eslint/unbound-method":3,"@typescript-eslint/no-unused-vars":1}
src/__tests__/services/aiRewrite.test.ts 0 {}
src/candidate_me/cv-rewrite.ts 0 {}
src/middlewares/rateLimit.middleware.ts 0 {}
src/services/aiRewrite.ts 0 {}
=== base
src/__tests__/middlewares/rateLimit.test.ts 13 {"@typescript-eslint/await-thenable":9,"@typescript-eslint/unbound-method":3,"@typescript-eslint/no-unused-vars":1}
src/middlewares/rateLimit.middleware.ts 0 {}
src/routers/api/v1/cv.route.ts 0 {}
src/locales/en.ts 0 {}
src/locales/vi.ts 0 {}
```
New files 0; touched files unchanged (rateLimit.test.ts 13 → 13, all pre-existing). cv.route.ts / locales were 0 on the earlier current-tree run too.

## Acceptance
| Criterion | Evidence |
|---|---|
| Key unset and `"   "` → 503 `SERVICE_UNAVAILABLE`, client 0 calls | `✓ answers 503 ... is unset, without calling the client`, `✓ ... is whitespace-only, without calling the client` |
| Own experience → 200, data keys exactly `section, id, lang, original, suggestions`, 1–3 strings, client once | `✓ returns suggestions for an own experience entry, sends only description/position/company and writes nothing` |
| Same for project | `✓ returns suggestions for an own project entry, sending technology but never the link` |
| 5 → 3; 0 → 503 | `✓ keeps the first 3 of 5 suggestions`; `✓ answers 503 when the client returns 0 suggestions` (+ service `✓ throws 503 ... on an empty array`) |
| Payload has description + position, not email/name/link/candidateId | experience test asserts exact payload + absence of email, first/last name, phone, candidateId; project test asserts absence of `link` |
| `a@b.com`, `+84 912 345 678`, `https://x.io` → `[redacted]`, none sent; `original` keeps them | `✓ redacts email, phone and URL before sending; the response original keeps them`; unit `✓ replaces emails, URLs and 9+ digit phone numbers, keeps dates and short metrics` |
| Foreign, soft-deleted, malformed id → 404 `NOT_FOUND`, client 0 | `✓ answers the same 404 for another candidate's, a soft-deleted, an unknown and a malformed id, without calling the client` (also an own project id under `section: experience`) |
| `section: "education"` → 400 at `section`; missing `id` → 400 at `id`; empty description → 400 at `description`; client 0 | `✓ answers 400 VALIDATION_ERROR for section not allowed`, `... for missing id`, `✓ answers 400 at description when the description is empty in lang` (+ `lang: fr` → 400 at `lang`) |
| Client rejects / times out → 503 | `✓ answers 503 when the client rejects`; service: `✓ throws 503 ... on a network error`, `... non-2xx`, `... refusal`, `... unparseable reply` (timeout path = `withTimeout` AppError → same catch) |
| Entry `description` + `updatedAt` unchanged after success | experience test compares before/after `description` and `updatedAt` |
| 21st request in 24 h → 429 `RATE_LIMITED`, client not called; other IP shares bucket; other candidate unaffected | `✓ answers 429 RATE_LIMITED on the 21st request ...` (client called 20 times, `retry-after` set, other candidate 200); unit `✓ perUser keys on the user only: one bucket across IPs, separate per user` |
| Existing limiters keep `userId:ip` keying | `✓ separates limits by IP and userId`, `✓ authLimiter allows 10 requests ...` |
| Redis down → in-memory, same rule (edge case) | `✓ falls back to the in-memory store when Redis fails, so the limit still binds` |
| `npm test`, `npm run build` pass; lint ≤ 274, none in changed files | Output above: 87/87 suites, 991 tests; build exit 0; lint 259, per-file table |
| `.env.example` + CLAUDE.md env list document the two vars | CLAUDE.md: done. `.env.example`: NOT done — Read of `.env.example` is denied by the operator's permission settings (`File is in a directory that is denied by your permission settings.`); left for the operator (see Noticed) |
| Never auto-saved (rule 9) | controller has no write call; updatedAt assertion above |
| Logs never contain the key or the description (rule 11) | service tests assert `logger.warn` calls contain neither `sk-test-secret` nor `Built APIs` for all 5 failure kinds |
| Comments per `doctrine/standards/code-comments.md` | Only WHY comments (`//` one-liners, `/** */` on exported functions + file overview), one `shortcut:` (phone heuristic limit), swagger JSDoc block; no issue refs, no narrated history |

## Supersedes: none
`grep -c "515" haven/diagrams/dev-loop.prime-mermaid.md` → `1` (this node's own row).

## Still open: none

## Review
`/code-review medium` on the diff (10 findings):
1. Redis path: lost `pExpire` → key never expires; with perUser no IP escape → **fixed** (blocked key with TTL -1 gets its expiry re-set; test `re-sets a missing expiry on a blocked key`).
2. Limiter fails open on Redis error / null client → **fixed** (falls through to the in-memory store; test `falls back to the in-memory store when Redis fails`). Behavior change for every limiter, aligned with CLAUDE.md "Redis failure falls back to in-memory".
3. Quota counted for requests that never reach the LLM (disabled / 400 / 404 / provider 503) → **not changed**: feature doc rule 10 puts a route-level limiter before the handler and explicitly allows disabled requests to count; moved to Noticed.
4. Greedy array regex breaks on brackets in prose (e.g. `[redacted]`) → **fixed** (try each `[` up to the last `]`; test `skips brackets in the prose around the array`).
5. Phone heuristic redacts 9+ digit money/year runs → **known limit**, kept: `shortcut:` comment in code; Noticed.
6. Suggestions may contain literal `[redacted]` → inherent to rule 7 (redact before sending); Noticed.
7. Version / beta header / `fallbacks` not verified against the live API (fetch mocked) → **not verifiable here** (no key, billed call); values taken from the claude-api skill docs; Noticed — needs a one-off smoke test with a real key.
8. Timeout not logged → **fixed** (catch logs every failure, `timeout` for the AppError path).
9. `max_tokens: 16000` too high for 3 bullets → **fixed** (4096 + `effort: "low"`; not lower because Opus 5.5 thinking is always on and counts toward the cap).
10. Duplicate `OBJECT_ID` regex / split empty check → empty check folded into the service (`!suggestions?.length`); controller keeps its own 0 → 503 because it is the mocked boundary the acceptance test exercises. Regex duplication: no shared export exists (3 private copies + Joi's); extracting one touches unrelated files → Noticed.

## Noticed, not done
- `.env.example`: add `AI_REWRITE_API_KEY=` and `AI_REWRITE_MODEL=` (optional) — the implementer cannot read that path (operator permission deny).
- Live smoke test of the provider request (API version, fallback beta, default model `claude-opus-5-5`) with a real key before enabling in prod; `AI_REWRITE_MODEL=claude-haiku-5-5` is a much cheaper option if quality holds (operator's call).
- Quota counts failed/invalid requests (review #3, per doc rule 10).
- Phone redaction heuristic over-redacts 9+ digit numbers (review #5); suggestions may echo `[redacted]` (review #6).
- `OBJECT_ID` regex now in 4 private copies (cv-versions, shareLink.service, cv-rewrite + Joi objectId) — a shared export would dedupe.
- Flakes under full-suite load: auth.http 5 s timeouts, baseSoftDelete suite once (both pass alone).

## Round 2 (REOPEN fix) — 2026-12-04
REOPEN reason (`evidence/verifier/2026-12-04/cv-ai-rewrite-reopen.md`): "`.env.example`: NOT done ... the criterion is therefore unmet; a permission denial on the implementer's Read is not evidence."
Fix: operator decision (asked via question, answer verbatim: "I'll add the lines myself"): the operator adds `AI_REWRITE_API_KEY=` and `AI_REWRITE_MODEL=` (both optional) to `.env.example` by hand; the implementer was given the exact two lines to paste. Operator then replied "continue".
Evidence limit: the implementer's access to `.env.example` is denied by operator permission settings — Read: `File is in a directory that is denied by your permission settings.`; `git status --short .env.example; git diff --stat .env.example`: `Permission to use Bash with command ... has been denied.` So the edit is **operator-attested**, not implementer-read. No `src/` change in this round; tests/build/lint results above unchanged.
Acceptance row update: `.env.example` documents both vars — operator-attested (round 2).

## Round 3 (REOPEN fix) — 2026-12-04
REOPEN reason (`evidence/verifier/2026-12-04/cv-ai-rewrite-reopen-r2.md`): `.env.example` unverifiable by any worker; round-2 attestation was intent, not confirmation.
Operator check, verbatim (run by the operator via `!`): `grep -n AI_REWRITE /Users/_david/Workspace/Project/resume/resume-nodejs-api/.env.example` → no output (lines not present).
Operator decision, verbatim: "drop the .env.example criterion".

## Feature doc changed: "`.env.example` and `CLAUDE.md`'s env list document `AI_REWRITE_API_KEY` and `AI_REWRITE_MODEL` as optional." → "`CLAUDE.md`'s env list documents `AI_REWRITE_API_KEY` and `AI_REWRITE_MODEL` as optional." — operator: "drop the .env.example criterion" (Changelog row added in `doctrine/features/cv-ai-rewrite.md`)
Acceptance row now: CLAUDE.md env list documents both vars — `git diff CLAUDE.md` adds `AI_REWRITE_API_KEY=...` and `AI_REWRITE_MODEL=...` lines, both marked optional. The round-2 "operator-attested" row is withdrawn. No `src/` change.
