# 2026-12-03 - remove-v2-router (round 2, after REOPEN)
- Worker: implementer · Version: 0.1.0
- Node: `remove-v2-router` (`haven/diagrams/dev-loop.prime-mermaid.md`)
- Task: same as `evidence/implementer/2026-12-03/remove-v2-router.md` (#508)
- Prior round: `evidence/implementer/2026-12-03/remove-v2-router.md`; REOPEN: `evidence/verifier/2026-12-03/remove-v2-router-reopen.md`

## REOPEN reason (verbatim)
> touched file `src/middlewares/rateLimit.middleware.ts` still has a lint error (line 93, no-unnecessary-type-assertion) against the "none in touched files" criterion; fix it (or get an explicit operator waiver recorded in the note) and reconcile the "= 0 hits" grep criterion with the intended asyncErrors.test.ts hit (amend the diagram criterion/note).

## Hub bytes before: 102180 (unchanged from round 1 measure)

## Feature doc: doctrine/features/auth-register-login.md (unchanged since round 1; change recorded there)

## Diff (this round)
| file | why |
|---|---|
| `src/middlewares/rateLimit.middleware.ts:93` | `(await withRetry(() => client.incr(key))) as number` → `await withRetry<number>(() => client.incr(key))` — explicit type argument per the rule's own message, same runtime behavior (`withRetry<T>` declared at line 78) |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | node criterion "grep … = 0 hits" → "= only `src/__tests__/middlewares/asyncErrors.test.ts:66` (the 404 acceptance test itself)" |

Full cumulative diff = round 1 diff + the above.

## Command
- `npx eslint src/routers/index.ts src/__tests__/auth/v1AuthRoute.test.ts src/middlewares/rateLimit.middleware.ts`
- `npm run lint`
- `npm test`
- `npm run build` (Typecheck = inside Build)
- `grep -rnE "api/v2|routers/api/v2|v1 \+ v2" src CLAUDE.md .claude | grep -v "src/__tests__/middlewares/asyncErrors.test.ts:66"`

## Output
```
eslint touched exit=0
✖ 272 problems (272 errors, 0 warnings)
Test Suites: 75 passed, 75 total
Tests:       840 passed, 840 total
build exit=0
grep-excl exit=1
```
(eslint on touched files printed nothing → 0 problems; grep with the asyncErrors line excluded printed nothing, exit 1 = no match.)

## Acceptance
| Criterion | Evidence |
|---|---|
| v2 router removed, frontend doesn't call it, Swagger entries, docs | unchanged from round 1 note (cited there) |
| grep criterion (amended) | `grep-excl exit=1` — no hit besides `asyncErrors.test.ts:66` |
| `/api/v2/*` → 404 ROUTE_NOT_FOUND | asyncErrors.test.ts:66 within "Tests: 840 passed, 840 total" |
| `npm test` passes | "Test Suites: 75 passed, 75 total" / "Tests: 840 passed, 840 total" |
| build/typecheck | `build exit=0` |
| lint ≤ 274, none in touched files | 272 total (base 273); touched files `eslint touched exit=0` |
| comments per code-comments.md | no comment added/changed this round |

## Supersedes: none

## Review
Inline: one-line type-level change; `withRetry<T>` generic returns `Promise<T>`, `client.incr` returns `Promise<number>` → identical runtime, cast removed. No findings.

## Noticed, not done: none

## Dead ends: none

## Seal gate: none
