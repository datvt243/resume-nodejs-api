# 2026-12-03 - remove-v2-router
- Worker: implementer · Version: 0.1.0
- Node: `remove-v2-router` (`haven/diagrams/dev-loop.prime-mermaid.md`, PENDING)
- Task: "#508 api/v2: define scope or remove the WIP v2 router — src/routers/api/v2 only mirrors POST /register and /login (WIP). Done when: either v2's goal is written down with a plan, or the v2 router is removed (check the frontend doesn't call it) along with its Swagger entries and docs."
- Branch: `refactor/508-remove-v2-router` (from `staging` @ 45bb480)

## Hub bytes before: 102180

## Feature doc: doctrine/features/auth-register-login.md
## Feature doc changed: Behavior 8 "`/api/v2/auth/register` + `/login` are aliases of v1" → "no `/api/v2`; `/api/v2/*` → 404 ROUTE_NOT_FOUND (#508)"; Behavior 9 drops "v1 and v2"; criterion `v2AuthRoute.test.ts passes` → `asyncErrors.test.ts passes (/api/v2/* → 404)`; Issues += #508; Anchors drop v2 route; Changelog row added. INDEX.md row: anchor dropped, #508 added — operator: AskUserQuestion 2026-12-03, "Remove v2 (Recommended)" chosen.

## Prior fixes: n/a (refactor, not fix/hotfix)

## Operator decision
Issue offered "define scope" or "remove". Asked operator (removal contradicts feature-doc Behavior 8, pick_next 5b) → answer: **Remove v2**.

## Frontend / Swagger check (coverage claims)
- `cd /Users/_david/Workspace/Project/resume && grep -rEn "api/v2|/v2/" resume-vuejs-website datvt243.github.io --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.git` → no output (0 hits). Frontend never calls v2.
- Swagger: `src/config/swagger.config.ts:357-358` `apis: [path.join(__dirname, '../routers/**/*.${ext}')]` — JSDoc-driven; the deleted v2 files (shown in full in the diff) contained no `@swagger` block → no Swagger entries existed to remove.
- After diff: `grep -rnE "api/v2|routers/api/v2|v1 \+ v2" src CLAUDE.md .claude` → only `src/__tests__/middlewares/asyncErrors.test.ts:66` (`'/api/v2/nope'` asserted → 404, i.e. the acceptance test itself). No importer of `routers/api/v2` remains.

## Diff
| file | why |
|---|---|
| `src/routers/api/v2/index.ts` (deleted) | WIP v2 router |
| `src/routers/api/v2/auth.route.ts` (deleted) | v2 POST /register, /login aliases |
| `src/routers/index.ts` | drop v2 import + `router.use('/api/v2', …)` mount |
| `src/__tests__/auth/v2AuthRoute.test.ts` (deleted) | tested only the removed v2 wiring (register handler itself stays covered by `auth.service.test.ts` / `auth.controller.test.ts`) |
| `src/__tests__/auth/v1AuthRoute.test.ts` | drop v2 import + v2 limiter `it.each` |
| `src/middlewares/rateLimit.middleware.ts` | comment: "v1 + v2 share one bucket" → "one shared bucket" |
| `CLAUDE.md` | Rate limit invariant drops "(v1 + v2)" |
| `.claude/rules/api.md` | auth header drops "v1 + v2 shared"; removed "`api/v2/auth` mirrors … still WIP" line |
| `agent-hub/doctrine/features/auth-register-login.md`, `INDEX.md` | see Feature doc changed |

## Command
- `npm test` (repo root)
- `npm run build` (Typecheck row = inside Build)
- `npm run lint` (baseline ≤ 274) + `npx eslint src/routers/index.ts src/__tests__/auth/v1AuthRoute.test.ts src/middlewares/rateLimit.middleware.ts`

## Output
npm test (tail):
```
Test Suites: 75 passed, 75 total
Tests:       840 passed, 840 total
Snapshots:   0 total
Time:        24.092 s
Ran all test suites.
```
npm run build (tail):
```
> resume-nodejs-api@2.11.0 copy
> cp -R ./src/public ./dist/

build exit=0
```
npm run lint (after diff):
```
✖ 273 problems (273 errors, 0 warnings)
  20 errors and 0 warnings potentially fixable with the `--fix` option.
```
touched files, after diff:
```
/Users/_david/Workspace/Project/resume/resume-nodejs-api/src/middlewares/rateLimit.middleware.ts
  93:25  error  The type arguments for this generic call may be inferred from the assertion. Specify them explicitly instead  @typescript-eslint/no-unnecessary-type-assertion
✖ 1 problem (1 error, 0 warnings)
```
same files on base (`git stash`, incl. the deleted v2 files):
```
/Users/_david/Workspace/Project/resume/resume-nodejs-api/src/middlewares/rateLimit.middleware.ts
  93:25  error  The type arguments for this generic call may be inferred from the assertion. Specify them explicitly instead  @typescript-eslint/no-unnecessary-type-assertion
✖ 1 problem (1 error, 0 warnings)
✖ 273 problems (273 errors, 0 warnings)
```

## Acceptance
| Criterion | Evidence |
|---|---|
| v2 router removed | diff: `src/routers/api/v2/*` deleted, mount removed in `src/routers/index.ts` |
| frontend doesn't call v2 | frontend grep above → 0 hits |
| Swagger entries removed | none existed (swagger glob + deleted files had no `@swagger`), see check above |
| docs updated | CLAUDE.md, `.claude/rules/api.md`, feature doc + INDEX; post-diff grep → only asyncErrors test hit |
| `/api/v2/*` → 404 ROUTE_NOT_FOUND | `src/__tests__/middlewares/asyncErrors.test.ts:66` iterates `/api/v2/nope` ×4 methods, part of "Tests: 840 passed, 840 total" |
| `npm test` passes | "Test Suites: 75 passed, 75 total" / "Tests: 840 passed, 840 total" |
| build/typecheck passes | `build exit=0` |
| lint ≤ 274, none new in touched files | 273 after (= 273 base); the 1 touched-file error (rateLimit.middleware.ts:93) identical on base, not on a changed line |
| comments per code-comments.md | only change: one existing one-line why-comment reworded (rateLimit.middleware.ts:143), still a why-comment, no new comments |

## Supersedes: none
`grep -n "#508" agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Review
`/code-review` not run as a separate skill; done inline (touched files + callers): diff is pure removal + comment/doc rewording. Callers of `routers/api/v2` — grep above, none remain. authLimiter still applied to every v1 credential route (v1AuthRoute test passes). No findings.

## Noticed, not done
- `rateLimit.middleware.ts:93` pre-existing `no-unnecessary-type-assertion` lint error (in baseline).

## Dead ends: none

## Seal gate: none (no commit/push; `/ship` is the outward gate)
