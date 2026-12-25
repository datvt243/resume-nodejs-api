# 2026-12-25 - fix-559-release-nvmrc-node (plan)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-559-release-nvmrc-node`
Task: #559 fix(release): release.sh switches to the .nvmrc Node before the engines check (https://github.com/datvt243/resume-nodejs-api/issues/559, title + body)

## Hub bytes before
103387

## Feature doc
none — dev tooling (`.claude/skills/release/release.sh`), no product feature; analyst pass 0 skipped by `/todo` for that reason (`doctrine/features/INDEX.md` has no release/tooling row: `grep -niE 'release|tooling|skill' doctrine/features/INDEX.md` → no output).

## Prior fixes
`git log --oneline -n 5 -- .claude/skills/release/release.sh` → `fb3bb09`, `5f2942f`, `ffc7a79` — all `chore(agent-hub): sync kit …`; none touched the Node switch. Lead only.

## Cause (measured)
Past `/release` transcripts (2026-12-05, 12-23, 12-25 ×2) show `release: node v24.19.0 is outside engines.node ">=20.19.0 <23.0.0" — switch first (nvm use / .nvmrc), nothing pushed`. `node -v` in the tool shell → `v24.19.0`; `.nvmrc` → `22`; `~/.nvm/versions/node` has v22.23.2. The non-interactive shell running `release.sh` never runs `nvm use`.

## Plan
`release.sh` step 4, before the engines check: `.nvmrc` present and `${NVM_DIR:-$HOME/.nvm}/nvm.sh` present → source nvm under `set +u` and `nvm use`. No nvm → unchanged (engines check still dies). Not `nvm alias default 22`: machine-wide, outside the repo, doesn't help another operator.
