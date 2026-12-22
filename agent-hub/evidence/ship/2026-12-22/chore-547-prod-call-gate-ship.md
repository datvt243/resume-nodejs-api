# Ship — chore-547-prod-call-gate
- Node: `chore-547-prod-call-gate` (SEALED, `agent-hub/evidence/verifier/2026-12-22/chore-547-prod-call-gate-seal.md`) · Branch: `chore/547-prod-call-gate` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "docs(agent-hub): gate prod calls during diagnosis, reject 'pre-existing' PDF rule outcomes

- implement.md: never call a production host/account while diagnosing or
  testing without recorded operator approval; reproduce locally or on
  staging. Seal gate covers the whole pass, not only the diff.
- verify_seal.md: step 8 checks the seal gate against every action the
  notes record; PDF rule outcome must be holds / n/a with reason /
  recorded exception, never pre-existing/out of scope/unchanged.
- CLAUDE.md, pdf-export-standard.md, evidence/README.md: same rules at
  their source.

No src/ change. npm test: flaky integration failures (3, then 1, different
tests), failing files pass alone (33/33); npm run build: exit 0.

Node: chore-547-prod-call-gate (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-22/chore-547-prod-call-gate-seal.md

Closes #547

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin chore/547-prod-call-gate`
- `gh pr create --base staging --head chore/547-prod-call-gate (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit = the one that adds this note (`git log -1 -- agent-hub/evidence/ship/2026-12-22/chore-547-prod-call-gate-ship.md`). Push/PR/merge output: printed verbatim by ship.sh at run time, not stored here.

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
