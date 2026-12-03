# Ship — remove-v2-router
- Node: `remove-v2-router` (SEALED, `agent-hub/evidence/verifier/2026-12-03/remove-v2-router-seal.md`) · Branch: `refactor/508-remove-v2-router` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "refactor(api): remove the WIP v2 router

- src/routers: delete api/v2 (POST /register + /login aliases of v1) and its
  /api/v2 mount; /api/v2/* now hits the normal 404 ROUTE_NOT_FOUND. No frontend
  caller, no Swagger entries existed.
- tests: drop v2AuthRoute.test.ts and the v2 limiter cases in v1AuthRoute.test.ts
- rateLimit.middleware: comment drops v2; explicit withRetry<number> instead of
  an unnecessary 'as number' cast (lint)
- docs: CLAUDE.md, .claude/rules/api.md, feature doc auth-register-login (Behavior 8)

npm test: Test Suites: 75 passed, 75 total / Tests: 840 passed, 840 total
npm run build: exit 0
Node: remove-v2-router — agent-hub/evidence/verifier/2026-12-03/remove-v2-router-seal.md

Closes #508

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin refactor/508-remove-v2-router`
- `gh pr create --base staging --head refactor/508-remove-v2-router (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `4f885fc`
```
$ git commit -m refactor(api): remove the WIP v2 router

- src/routers: delete api/v2 (POST /register + /login aliases of v1) and its
  /api/v2 mount; /api/v2/* now hits the normal 404 ROUTE_NOT_FOUND. No frontend
  caller, no Swagger entries existed.
- tests: drop v2AuthRoute.test.ts and the v2 limiter cases in v1AuthRoute.test.ts
- rateLimit.middleware: comment drops v2; explicit withRetry<number> instead of
  an unnecessary 'as number' cast (lint)
- docs: CLAUDE.md, .claude/rules/api.md, feature doc auth-register-login (Behavior 8)

npm test: Test Suites: 75 passed, 75 total / Tests: 840 passed, 840 total
npm run build: exit 0
Node: remove-v2-router — agent-hub/evidence/verifier/2026-12-03/remove-v2-router-seal.md

Closes #508

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[refactor/508-remove-v2-router 4f885fc] refactor(api): remove the WIP v2 router
 17 files changed, 212 insertions(+), 89 deletions(-)
 create mode 100644 agent-hub/evidence/implementer/2026-12-03/remove-v2-router-r2.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-03/remove-v2-router.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-03/remove-v2-router-reopen.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-03/remove-v2-router-seal.md
 delete mode 100644 src/__tests__/auth/v2AuthRoute.test.ts
 delete mode 100644 src/routers/api/v2/auth.route.ts
 delete mode 100644 src/routers/api/v2/index.ts
$ git push -u origin refactor/508-remove-v2-router
To https://github.com/datvt243/resume-nodejs-api.git
   45bb480..4f885fc  refactor/508-remove-v2-router -> refactor/508-remove-v2-router
branch 'refactor/508-remove-v2-router' set up to track 'origin/refactor/508-remove-v2-router'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/521
build (20.x)	pass	1m51s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47097427335/job/144222005339	
build (22.x)	pass	1m58s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47097427335/job/144222005845	
$ gh pr merge 521 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
