# Ship — cv-snapshot-account-fields
- Node: `cv-snapshot-account-fields` (SEALED, `agent-hub/evidence/verifier/2026-12-05/cv-snapshot-account-fields-seal.md`) · Branch: `feature/528-snapshot-account-fields` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(cv): CV snapshots ignore account-only fields

Snapshots no longer store or compare owner/account fields that are not CV
content (visitDigestSentWeek, visitDigestEmail, emailVerified, isPublic,
slug, cvFile, deletedAt), so the Monday visit-digest cron or a settings
change no longer turns an unchanged CV export into a new version.

- src/candidate_me/cv-versions.ts: ACCOUNT_FIELDS + withoutAccountFields;
  handlerRecordSnapshot strips them from the stored data and from both
  sides of the duplicate check (older snapshots kept as-is, no migration).
  format=json export output unchanged.
- src/__tests__/integration/cvSnapshot.http.test.ts: stored-shape, per-field
  no-new-snapshot, printed-field-still-stores and older-snapshot cases.
- swagger CvSnapshot.data, .claude/rules api.md/models.md wording synced.
- agent-hub: cv-snapshots.md rules 15-18, diagram, evidence.

npm test: 87 suites, 996 passed. npm run build: exit 0. Lint 259 <= 274
baseline, none in changed files.
Node: cv-snapshot-account-fields (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-05/cv-snapshot-account-fields-seal.md

Closes #528

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/528-snapshot-account-fields`
- `gh pr create --base staging --head feature/528-snapshot-account-fields (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `50acea7`
```
$ git commit -m feat(cv): CV snapshots ignore account-only fields

Snapshots no longer store or compare owner/account fields that are not CV
content (visitDigestSentWeek, visitDigestEmail, emailVerified, isPublic,
slug, cvFile, deletedAt), so the Monday visit-digest cron or a settings
change no longer turns an unchanged CV export into a new version.

- src/candidate_me/cv-versions.ts: ACCOUNT_FIELDS + withoutAccountFields;
  handlerRecordSnapshot strips them from the stored data and from both
  sides of the duplicate check (older snapshots kept as-is, no migration).
  format=json export output unchanged.
- src/__tests__/integration/cvSnapshot.http.test.ts: stored-shape, per-field
  no-new-snapshot, printed-field-still-stores and older-snapshot cases.
- swagger CvSnapshot.data, .claude/rules api.md/models.md wording synced.
- agent-hub: cv-snapshots.md rules 15-18, diagram, evidence.

npm test: 87 suites, 996 passed. npm run build: exit 0. Lint 259 <= 274
baseline, none in changed files.
Node: cv-snapshot-account-fields (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-05/cv-snapshot-account-fields-seal.md

Closes #528

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/528-snapshot-account-fields 50acea7] feat(cv): CV snapshots ignore account-only fields
 14 files changed, 300 insertions(+), 16 deletions(-)
 create mode 100644 agent-hub/evidence/analyst/2026-12-05/cv-snapshots-account-fields-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-05/cv-snapshot-account-fields-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-05/cv-snapshot-account-fields-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-05/cv-snapshot-account-fields-seal.md
$ git push -u origin feature/528-snapshot-account-fields
To https://github.com/datvt243/resume-nodejs-api.git
   ab96309..50acea7  feature/528-snapshot-account-fields -> feature/528-snapshot-account-fields
branch 'feature/528-snapshot-account-fields' set up to track 'origin/feature/528-snapshot-account-fields'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/534
build (20.x)	pass	1m42s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47504793639/job/145626522689	
build (22.x)	pass	1m54s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47504793639/job/145626522908	
$ gh pr merge 534 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
