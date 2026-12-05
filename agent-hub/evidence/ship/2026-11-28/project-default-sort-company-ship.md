# Ship — project-default-sort-company
- Node: `project-default-sort-company` (SEALED, `agent-hub/evidence/verifier/2026-11-28/project-default-sort-company-seal.md`) · Branch: `feature/502-default-sort-company` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "feat(project): default sort company before personal before startDate

- src/services/index.ts: byManualOrder adds a company-first step between
  order and startDate (missing/unknown type = personal); education has no
  type, so its order is unchanged. Matches the frontend's compareProjects.
- src/__tests__/services/manualOrder.test.ts: 4 new cases (frontend
  fixture, ordered personal before unordered company, tie on order broken
  by type, fully ordered list keeps order sequence).
- agent-hub: analyst spec, implementer + verifier evidence, diagram, feature doc.

npm test: Test Suites: 76 passed, 76 total / Tests: 830 passed, 830 total
npm run build: exit 0

Node: project-default-sort-company (SEALED)
Evidence: agent-hub/evidence/verifier/2026-11-28/project-default-sort-company-seal.md

Closes #502

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin feature/502-default-sort-company`
- `gh pr create --base staging --head feature/502-default-sort-company (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `7720e4f`
```
$ git commit -m feat(project): default sort company before personal before startDate

- src/services/index.ts: byManualOrder adds a company-first step between
  order and startDate (missing/unknown type = personal); education has no
  type, so its order is unchanged. Matches the frontend's compareProjects.
- src/__tests__/services/manualOrder.test.ts: 4 new cases (frontend
  fixture, ordered personal before unordered company, tie on order broken
  by type, fully ordered list keeps order sequence).
- agent-hub: analyst spec, implementer + verifier evidence, diagram, feature doc.

npm test: Test Suites: 76 passed, 76 total / Tests: 830 passed, 830 total
npm run build: exit 0

Node: project-default-sort-company (SEALED)
Evidence: agent-hub/evidence/verifier/2026-11-28/project-default-sort-company-seal.md

Closes #502

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[feature/502-default-sort-company 7720e4f] feat(project): default sort company before personal before startDate
 10 files changed, 260 insertions(+), 7 deletions(-)
 create mode 100644 agent-hub/evidence/analyst/2026-11-28/project-default-sort-company-spec.md
 create mode 100644 agent-hub/evidence/implementer/2026-11-28/project-default-sort-company-plan.md
 create mode 100644 agent-hub/evidence/verifier/2026-11-28/project-default-sort-company-seal.md
$ git push -u origin feature/502-default-sort-company
To https://github.com/datvt243/resume-nodejs-api.git
   2005465..7720e4f  feature/502-default-sort-company -> feature/502-default-sort-company
branch 'feature/502-default-sort-company' set up to track 'origin/feature/502-default-sort-company'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/516
build (20.x)	pass	2m13s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46155970766/job/141012588437	
build (22.x)	pass	1m32s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46155970766/job/141012588272	
$ gh pr merge 516 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
