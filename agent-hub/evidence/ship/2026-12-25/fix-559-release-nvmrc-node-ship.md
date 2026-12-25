# Ship — fix-559-release-nvmrc-node
- Node: `fix-559-release-nvmrc-node` (SEALED, `agent-hub/evidence/verifier/2026-12-25/fix-559-release-nvmrc-node-seal.md`) · Branch: `fix/559-release-nvmrc-node` · Remote: `https://github.com/datvt243/resume-nodejs-api.git`

## Commands
- `git commit -m "fix(release): switch to the .nvmrc Node before the engines check

- .claude/skills/release/release.sh: before the engines check, when .nvmrc and nvm.sh exist, source nvm (set +u, nvm.sh is not set -u safe) and nvm use; the non-interactive shell never ran nvm use, so /release stopped 4x on 'node v24.19.0 is outside engines.node'. Without nvm the engines check still stops the release.
- agent-hub: node, implementer + verifier evidence

engines block from release.sh: nvm present v24.19.0 -> v22.23.2, exit 0; NVM_DIR=/nonexistent -> 'outside engines.node', exit 1
npm test: Tests: 1013 passed, 1013 total; npm run build: exit 0

Node: fix-559-release-nvmrc-node (SEALED)
Evidence: agent-hub/evidence/verifier/2026-12-25/fix-559-release-nvmrc-node-seal.md

Refs #559

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"`
- `git push -u origin fix/559-release-nvmrc-node`
- `gh pr create --base staging --head fix/559-release-nvmrc-node (reuse an open one)`
- `gh pr checks <pr> --watch --required`
- `gh pr merge <pr> --merge`
- `git checkout staging`
- `git pull --ff-only origin staging`

## Output
Commit = the one that adds this note (`git log -1 -- agent-hub/evidence/ship/2026-12-25/fix-559-release-nvmrc-node-ship.md`). Push/PR/merge output: printed verbatim by ship.sh at run time, not stored here.

## Seal gate
Approved by the operator invoking /ship (AutoCommitNoGate), covering the whole chain above.
