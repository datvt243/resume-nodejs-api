# Ship — profile-share-links
- Node: `profile-share-links` (SEALED, `agent-hub/evidence/verifier/2026-12-04/profile-share-links-seal.md`) · Branch: `feature/512-expiring-revocable-share` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(profile): expiring, revocable share links

- models: new ShareLink (candidateId, profileId, unique raw token, label,
  expiresAt, viewCount, revokedAt); Visit.shareLinkId
- profile routes: POST/GET /api/v1/profile/:id/share, DELETE
  /api/v1/profile/:id/share/:shareId (own non-deleted profile only;
  expiresAt future and <= 365 days, default +30 days; label <= 100 chars;
  revoke is soft and idempotent) + swagger
- public routes: ?share=<token> on /api/me/:identifier and its
  download-pdf serves the link's CV profile even when private; body share
  on the visit POST stores shareLinkId and increments viewCount per stored
  visit; unknown/revoked/expired/foreign token -> same 404 as unknown
- account delete removes the candidate's share links
- logs: share= and token= query values redacted in the request log and
  error middleware (utils/redactUrl.ts)
- locales, .claude/rules/api.md + models.md, integration tests

npm test: 80 passed suites, 901 passed tests; npm run build exit 0
Node profile-share-links SEALED:
agent-hub/evidence/verifier/2026-12-04/profile-share-links-seal.md

Refs #512

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/512-expiring-revocable-share`
- `gh pr create --base staging --head feature/512-expiring-revocable-share (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `98ff011`
```
$ git commit -m feat(profile): expiring, revocable share links

- models: new ShareLink (candidateId, profileId, unique raw token, label,
  expiresAt, viewCount, revokedAt); Visit.shareLinkId
- profile routes: POST/GET /api/v1/profile/:id/share, DELETE
  /api/v1/profile/:id/share/:shareId (own non-deleted profile only;
  expiresAt future and <= 365 days, default +30 days; label <= 100 chars;
  revoke is soft and idempotent) + swagger
- public routes: ?share=<token> on /api/me/:identifier and its
  download-pdf serves the link's CV profile even when private; body share
  on the visit POST stores shareLinkId and increments viewCount per stored
  visit; unknown/revoked/expired/foreign token -> same 404 as unknown
- account delete removes the candidate's share links
- logs: share= and token= query values redacted in the request log and
  error middleware (utils/redactUrl.ts)
- locales, .claude/rules/api.md + models.md, integration tests

npm test: 80 passed suites, 901 passed tests; npm run build exit 0
Node profile-share-links SEALED:
agent-hub/evidence/verifier/2026-12-04/profile-share-links-seal.md

Refs #512

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/512-expiring-revocable-share 98ff011] feat(profile): expiring, revocable share links
 31 files changed, 1064 insertions(+), 26 deletions(-)
 create mode 100644 agent-hub/doctrine/features/profile-share-links.md
 create mode 100644 agent-hub/evidence/analyst/2026-12-04/profile-share-links-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-04/profile-share-links-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-04/profile-share-links-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-04/profile-share-links-seal.md
 create mode 100644 src/__tests__/integration/shareLink.http.test.ts
 create mode 100644 src/candidate_profile/profile/shareLink.controller.ts
 create mode 100644 src/candidate_profile/profile/shareLink.service.ts
 create mode 100644 src/candidate_profile/profile/shareLink.validate.ts
 create mode 100644 src/models/shareLink.model.ts
 create mode 100644 src/utils/redactUrl.ts
$ git push -u origin feature/512-expiring-revocable-share
To https://github.com/datvt243/resume-nodejs-api.git
   c6d70f1..98ff011  feature/512-expiring-revocable-share -> feature/512-expiring-revocable-share
branch 'feature/512-expiring-revocable-share' set up to track 'origin/feature/512-expiring-revocable-share'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/525
build (20.x)	pass	2m12s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47172606295/job/144489767191	
build (22.x)	pass	1m35s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47172606295/job/144489766761	
$ gh pr merge 525 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
