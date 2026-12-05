# Ship — cv-snapshots
- Node: `cv-snapshots` (SEALED, `agent-hub/evidence/verifier/2026-12-04/cv-snapshots-seal.md`) · Branch: `feature/514-cv-snapshot-history` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(cv): snapshot history of exported CVs

Record which CV version went to which company (#514).

- models: new CvSnapshot (frozen format=json data, template, format, lang,
  profileId); Application gains optional snapshotId
- candidate_me: every successful PDF/DOCX owner export records a snapshot
  after rendering (json/coverLetter never); identical-to-newest skipped;
  retention 50 per candidate, snapshots linked from a live application
  exempt; a save failure is logged and never changes the export
- cv routes: GET /api/v1/cv/versions (paged, metadata only) and
  GET /api/v1/cv/versions/:id (malformed/unknown/foreign -> 404)
- application: snapshotId must be an own snapshot (400 at snapshotId),
  '' unlinks, omitted keeps it
- candidate: account delete removes snapshots
- swagger, locales (vi/en), .claude/rules api.md + models.md
- tests: integration/cvSnapshot.http.test.ts (16 cases, in-memory Mongo)

npm test: Test Suites: 85 passed, 85 total / Tests: 957 passed, 957 total
npm run build: exit 0 · npm run lint: 259 problems (<= baseline 274, none new)

Node: cv-snapshots (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-04/cv-snapshots-seal.md

Closes #514

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/514-cv-snapshot-history`
- `gh pr create --base staging --head feature/514-cv-snapshot-history (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `80ceef2`
```
$ git commit -m feat(cv): snapshot history of exported CVs

Record which CV version went to which company (#514).

- models: new CvSnapshot (frozen format=json data, template, format, lang,
  profileId); Application gains optional snapshotId
- candidate_me: every successful PDF/DOCX owner export records a snapshot
  after rendering (json/coverLetter never); identical-to-newest skipped;
  retention 50 per candidate, snapshots linked from a live application
  exempt; a save failure is logged and never changes the export
- cv routes: GET /api/v1/cv/versions (paged, metadata only) and
  GET /api/v1/cv/versions/:id (malformed/unknown/foreign -> 404)
- application: snapshotId must be an own snapshot (400 at snapshotId),
  '' unlinks, omitted keeps it
- candidate: account delete removes snapshots
- swagger, locales (vi/en), .claude/rules api.md + models.md
- tests: integration/cvSnapshot.http.test.ts (16 cases, in-memory Mongo)

npm test: Test Suites: 85 passed, 85 total / Tests: 957 passed, 957 total
npm run build: exit 0 · npm run lint: 259 problems (<= baseline 274, none new)

Node: cv-snapshots (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-04/cv-snapshots-seal.md

Closes #514

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/514-cv-snapshot-history 80ceef2] feat(cv): snapshot history of exported CVs
 26 files changed, 985 insertions(+), 23 deletions(-)
 create mode 100644 agent-hub/doctrine/features/cv-snapshots.md
 create mode 100644 agent-hub/evidence/analyst/2026-12-04/cv-snapshots-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-04/cv-snapshots-diff.md
 create mode 100644 agent-hub/evidence/implementer/2026-12-04/cv-snapshots-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-12-04/cv-snapshots-seal.md
 create mode 100644 src/__tests__/integration/cvSnapshot.http.test.ts
 create mode 100644 src/candidate_me/cv-versions.ts
 create mode 100644 src/models/cvSnapshot.model.ts
$ git push -u origin feature/514-cv-snapshot-history
To https://github.com/datvt243/resume-nodejs-api.git
   de4e92f..80ceef2  feature/514-cv-snapshot-history -> feature/514-cv-snapshot-history
branch 'feature/514-cv-snapshot-history' set up to track 'origin/feature/514-cv-snapshot-history'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/527
build (20.x)	pass	2m2s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47181509722/job/144521757054	
build (22.x)	pass	1m36s	https://github.com/datvt243/resume-nodejs-api/actions/runs/47181509722/job/144521757728	
$ gh pr merge 527 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
