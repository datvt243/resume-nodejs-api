# Ship — application-followup-stats
- Node: `application-followup-stats` (SEALED, `agent-hub/evidence/verifier/2026-12-03/application-followup-stats-seal.md`) · Branch: `feature/509-application-tracker-stats` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(application): follow-up reminders, status history and funnel stats

- model/validate: statusHistory [{status, at}] (server-owned, stripped from bodies),
  followUpAt (integer epoch ms | null), followUpEmail (opt-in), followUpReminderSentAt
  marker; index {followUpEmail, followUpAt} for the sweep
- service: create seeds history; a real status change appends one entry; marker resets
  only when followUpAt changes (already-past value = marked sent); 15-min in-process
  sweep claims each due row atomically before mailing, releases the claim on failure
- GET /api/v1/application/stats: byStatus + reached-stage funnel (rate, rateFromApplied)
- mail: applicationFollowUp kind + vi/en texts; server starts the sweep
- swagger, .claude/rules/api.md + models.md
- tests: history/follow-up unit tests + mongodb-memory-server integration (stats, 401, sweep)

npm test: Test Suites: 76 passed, 76 total / Tests: 867 passed, 867 total
npm run build: exit 0 · lint 272 (baseline 274)

Node: application-followup-stats (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-03/application-followup-stats-seal.md
Refs #509

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/509-application-tracker-stats`
- `gh pr create --base staging --head feature/509-application-tracker-stats (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `6f287cd`
```
$ git commit -m feat(application): follow-up reminders, status history and funnel stats

- model/validate: statusHistory [{status, at}] (server-owned, stripped from bodies),
  followUpAt (integer epoch ms | null), followUpEmail (opt-in), followUpReminderSentAt
  marker; index {followUpEmail, followUpAt} for the sweep
- service: create seeds history; a real status change appends one entry; marker resets
  only when followUpAt changes (already-past value = marked sent); 15-min in-process
  sweep claims each due row atomically before mailing, releases the claim on failure
- GET /api/v1/application/stats: byStatus + reached-stage funnel (rate, rateFromApplied)
- mail: applicationFollowUp kind + vi/en texts; server starts the sweep
- swagger, .claude/rules/api.md + models.md
- tests: history/follow-up unit tests + mongodb-memory-server integration (stats, 401, sweep)

npm test: Test Suites: 76 passed, 76 total / Tests: 867 passed, 867 total
npm run build: exit 0 · lint 272 (baseline 274)

Node: application-followup-stats (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-03/application-followup-stats-seal.md
Refs #509

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/509-application-tracker-stats 6f287cd] feat(application): follow-up reminders, status history and funnel stats
 23 files changed, 815 insertions(+), 26 deletions(-)
 create mode 100644 agent-hub/evidence/analyst/2026-12-03/job-applications-509-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-03/application-followup-stats-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-03/application-followup-stats-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-03/application-followup-stats-seal.md
 create mode 100644 src/__tests__/integration/application.http.test.ts
$ git push -u origin feature/509-application-tracker-stats
To https://github.com/datvt243/resume-nodejs-api.git
   1767dc3..6f287cd  feature/509-application-tracker-stats -> feature/509-application-tracker-stats
branch 'feature/509-application-tracker-stats' set up to track 'origin/feature/509-application-tracker-stats'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/522
build (20.x)	pass	1m54s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47100542130/job/144232813551	
build (22.x)	pass	1m43s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47100542130/job/144232814144	
$ gh pr merge 522 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
