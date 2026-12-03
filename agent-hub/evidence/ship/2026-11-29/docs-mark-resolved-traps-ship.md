# Ship — docs-mark-resolved-traps
- Node: `docs-mark-resolved-traps` (SEALED, `agent-hub/evidence/verifier/2026-11-29/docs-mark-resolved-traps-seal.md`) · Branch: `chore/505-mark-resolved-traps` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "docs(agent-hub): mark resolved traps in PROJECT.md

- doctrine/domains/PROJECT.md: mark 3 Traps rows Resolved with the fixing PR/file —
  prod port 3008 (#115, src/server.ts:113), relative src/public write paths
  (#115 + #432, uploadImages/uploadCV middlewares), personal files under public/
  (#432, CVs in storage/cv/, PDFs buffer-only, legacy CVs moved at boot)
- haven/diagrams + evidence: node docs-mark-resolved-traps, implementer + verifier notes

npm test: Tests: 842 passed, 842 total · npm run build: ok (tsc + copy)
Sealed node: docs-mark-resolved-traps — agent-hub/evidence/verifier/2026-11-29/docs-mark-resolved-traps-seal.md

Closes #505

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin chore/505-mark-resolved-traps`
- `gh pr create --base staging --head chore/505-mark-resolved-traps (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit: `6a2c3f8`
```
$ git commit -m docs(agent-hub): mark resolved traps in PROJECT.md

- doctrine/domains/PROJECT.md: mark 3 Traps rows Resolved with the fixing PR/file —
  prod port 3008 (#115, src/server.ts:113), relative src/public write paths
  (#115 + #432, uploadImages/uploadCV middlewares), personal files under public/
  (#432, CVs in storage/cv/, PDFs buffer-only, legacy CVs moved at boot)
- haven/diagrams + evidence: node docs-mark-resolved-traps, implementer + verifier notes

npm test: Tests: 842 passed, 842 total · npm run build: ok (tsc + copy)
Sealed node: docs-mark-resolved-traps — agent-hub/evidence/verifier/2026-11-29/docs-mark-resolved-traps-seal.md

Closes #505

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
[chore/505-mark-resolved-traps 6a2c3f8] docs(agent-hub): mark resolved traps in PROJECT.md
 6 files changed, 124 insertions(+), 4 deletions(-)
 create mode 100644 agent-hub/evidence/implementer/2026-11-29/docs-mark-resolved-traps.md
 create mode 100644 agent-hub/evidence/verifier/2026-11-29/docs-mark-resolved-traps-seal.md
$ git push -u origin chore/505-mark-resolved-traps
To https://github.com/datvt243/resume-nodejs-api.git
   469a634..6a2c3f8  chore/505-mark-resolved-traps -> chore/505-mark-resolved-traps
branch 'chore/505-mark-resolved-traps' set up to track 'origin/chore/505-mark-resolved-traps'.
PR: https://github.com/datvt243/resume-nodejs-api/pull/518
build (20.x)	pass	2m6s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46255027923/job/141321621002	
build (22.x)	pass	1m16s	https://github.com/datvt243/resume-nodejs-api/actions/runs/46255027923/job/141321620678	
$ gh pr merge 518 --merge
```

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
