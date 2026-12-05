# Ship — cv-ai-rewrite
- Node: `cv-ai-rewrite` (SEALED, `agent-hub/evidence/verifier/2026-12-04/cv-ai-rewrite-seal.md`) · Branch: `feature/515-ai-assisted-rewrite` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(ai): AI rewrite suggestions for experience/project descriptions

- POST /api/v1/cv/rewrite (src/candidate_me/cv-rewrite.ts, cv.route.ts): up to 3
  rewrite suggestions for an own non-deleted experience/project description,
  suggestions only, nothing saved; one 404 for unknown/foreign/deleted/malformed id
- src/services/aiRewrite.ts: off unless AI_REWRITE_API_KEY is set (503);
  Anthropic Messages API via built-in fetch, AI_REWRITE_MODEL override
  (default claude-opus-5-5); only description/position/company|technology sent,
  emails/phones/URLs redacted; any provider failure -> 503, logs carry no key/text
- rateLimit.middleware.ts: perUser option + aiRewriteLimiter (20 req / 24 h per
  candidate); Redis failure now falls back to the in-memory store, and a blocked
  key with a lost TTL gets its expiry re-set
- locales (vi/en), CLAUDE.md env vars, .claude/rules/api.md endpoint row
- tests: cvRewrite.http (client mocked), aiRewrite service (fetch mocked),
  rateLimit perUser + Redis fallback

npm test: Test Suites: 87 passed, 87 total; Tests: 991 passed, 991 total
npm run build: exit 0 · npm run lint: 259 <= baseline 274, none in changed files

Node: cv-ai-rewrite (SEALED) — agent-hub/evidence/verifier/2026-12-04/cv-ai-rewrite-seal.md
Refs #515

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/515-ai-assisted-rewrite`
- `gh pr create --base staging --head feature/515-ai-assisted-rewrite (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `7654235`
```
$ git commit -m feat(ai): AI rewrite suggestions for experience/project descriptions

- POST /api/v1/cv/rewrite (src/candidate_me/cv-rewrite.ts, cv.route.ts): up to 3
  rewrite suggestions for an own non-deleted experience/project description,
  suggestions only, nothing saved; one 404 for unknown/foreign/deleted/malformed id
- src/services/aiRewrite.ts: off unless AI_REWRITE_API_KEY is set (503);
  Anthropic Messages API via built-in fetch, AI_REWRITE_MODEL override
  (default claude-opus-5-5); only description/position/company|technology sent,
  emails/phones/URLs redacted; any provider failure -> 503, logs carry no key/text
- rateLimit.middleware.ts: perUser option + aiRewriteLimiter (20 req / 24 h per
  candidate); Redis failure now falls back to the in-memory store, and a blocked
  key with a lost TTL gets its expiry re-set
- locales (vi/en), CLAUDE.md env vars, .claude/rules/api.md endpoint row
- tests: cvRewrite.http (client mocked), aiRewrite service (fetch mocked),
  rateLimit perUser + Redis fallback

npm test: Test Suites: 87 passed, 87 total; Tests: 991 passed, 991 total
npm run build: exit 0 · npm run lint: 259 <= baseline 274, none in changed files

Node: cv-ai-rewrite (SEALED) — agent-hub/evidence/verifier/2026-12-04/cv-ai-rewrite-seal.md
Refs #515

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/515-ai-assisted-rewrite 7654235] feat(ai): AI rewrite suggestions for experience/project descriptions
 22 files changed, 1137 insertions(+), 13 deletions(-)
 create mode 100644 agent-hub/doctrine/features/cv-ai-rewrite.md
 create mode 100644 agent-hub/evidence/analyst/2026-12-04/cv-ai-rewrite-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-04/cv-ai-rewrite-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-04/cv-ai-rewrite-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-04/cv-ai-rewrite-reopen-r2.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-04/cv-ai-rewrite-reopen.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-04/cv-ai-rewrite-seal.md
 create mode 100644 src/__tests__/integration/cvRewrite.http.test.ts
 create mode 100644 src/__tests__/services/aiRewrite.test.ts
 create mode 100644 src/candidate_me/cv-rewrite.ts
 create mode 100644 src/services/aiRewrite.ts
$ git push -u origin feature/515-ai-assisted-rewrite
To https://github.com/datvt243/resume-nodejs-api.git
   7d8d11b..7654235  feature/515-ai-assisted-rewrite -> feature/515-ai-assisted-rewrite
branch 'feature/515-ai-assisted-rewrite' set up to track 'origin/feature/515-ai-assisted-rewrite'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/530
build (20.x)	pass	2m4s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47231301956/job/144698796940	
build (22.x)	pass	1m57s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47231301956/job/144698797647	
$ gh pr merge 530 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
