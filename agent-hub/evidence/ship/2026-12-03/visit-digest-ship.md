# Ship — visit-digest
- Node: `visit-digest` (SEALED, `agent-hub/evidence/verifier/2026-12-03/visit-digest-seal.md`) · Branch: `feature/511-weekly-visit-digest` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(visits): weekly profile-visit digest email

- models/validate: Candidate.visitDigestEmail opt-in (default false, PATCH /candidate/update) + server-owned visitDigestSentWeek marker
- candidate/visitDigest.service.ts: runVisitDigest — last complete ISO week (Asia/Ho_Chi_Minh) vs the week before via handlerGetVisitStats; skips opted-out, deleted and zero-visit candidates; claim-before-send, released on failure or when SMTP/APP_URL is unset
- visitStats.service.ts: lastCompleteIsoWeeks helper
- services/mail.ts + locales: visitDigest mail kind; sendAuthLinkEmail resolves true/false (sent / SMTP fallback)
- scripts/send-visit-digest.ts + npm digest:visits / digest:visits:prod for a Render cron job
- docs: swagger Candidate.visitDigestEmail, .claude/rules api/models, CLAUDE.md command
- tests: visitDigest.service.test.ts (in-memory Mongo, 6 tests)

npm test: 886/886 passed · npm run build: exit 0 · npm run lint: 272 (<= 274 baseline)
Node: visit-digest (SEALED) · evidence: agent-hub/evidence/verifier/2026-12-03/visit-digest-seal.md

Refs #511

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/511-weekly-visit-digest`
- `gh pr create --base staging --head feature/511-weekly-visit-digest (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `ee25f6e`
```
$ git commit -m feat(visits): weekly profile-visit digest email

- models/validate: Candidate.visitDigestEmail opt-in (default false, PATCH /candidate/update) + server-owned visitDigestSentWeek marker
- candidate/visitDigest.service.ts: runVisitDigest — last complete ISO week (Asia/Ho_Chi_Minh) vs the week before via handlerGetVisitStats; skips opted-out, deleted and zero-visit candidates; claim-before-send, released on failure or when SMTP/APP_URL is unset
- visitStats.service.ts: lastCompleteIsoWeeks helper
- services/mail.ts + locales: visitDigest mail kind; sendAuthLinkEmail resolves true/false (sent / SMTP fallback)
- scripts/send-visit-digest.ts + npm digest:visits / digest:visits:prod for a Render cron job
- docs: swagger Candidate.visitDigestEmail, .claude/rules api/models, CLAUDE.md command
- tests: visitDigest.service.test.ts (in-memory Mongo, 6 tests)

npm test: 886/886 passed · npm run build: exit 0 · npm run lint: 272 (<= 274 baseline)
Node: visit-digest (SEALED) · evidence: agent-hub/evidence/verifier/2026-12-03/visit-digest-seal.md

Refs #511

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/511-weekly-visit-digest ee25f6e] feat(visits): weekly profile-visit digest email
 24 files changed, 710 insertions(+), 15 deletions(-)
 create mode 100644 agent-hub/evidence/analyst/2026-12-03/visit-digest-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-03/visit-digest-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-03/visit-digest-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-03/visit-digest-reopen.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-03/visit-digest-seal.md
 create mode 100644 src/__tests__/candidate/visitDigest.service.test.ts
 create mode 100644 src/candidate/visitDigest.service.ts
 create mode 100644 src/scripts/send-visit-digest.ts
$ git push -u origin feature/511-weekly-visit-digest
To https://github.com/datvt243/resume-nodejs-api.git
   e86f6ec..ee25f6e  feature/511-weekly-visit-digest -> feature/511-weekly-visit-digest
branch 'feature/511-weekly-visit-digest' set up to track 'origin/feature/511-weekly-visit-digest'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/524
build (20.x)	pass	1m50s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47106522493/job/144253686129	
build (22.x)	pass	1m48s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47106522493/job/144253686717	
$ gh pr merge 524 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
