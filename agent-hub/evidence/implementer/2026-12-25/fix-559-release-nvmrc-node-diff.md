# 2026-12-25 - fix-559-release-nvmrc-node (diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-559-release-nvmrc-node`
Task: #559 fix(release): release.sh switches to the .nvmrc Node before the engines check
Plan: `evidence/implementer/2026-12-25/fix-559-release-nvmrc-node-plan.md`

## Hub bytes before
103387

## Feature doc
none — see plan note.

## Prior fixes
none relevant — see plan note.

## Diff
| File | Why |
|---|---|
| `.claude/skills/release/release.sh` (+5 lines, step 4 before `range=`) | source nvm + `nvm use` from `.nvmrc` so the engines check sees the pinned Node |

```diff
 # Node outside package.json engines.node → the gate result means nothing
+# Non-interactive shells never run `nvm use`, so honour .nvmrc here (nvm.sh is not set -u safe)
+if [ -f .nvmrc ] && [ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]; then
+  set +u; . "${NVM_DIR:-$HOME/.nvm}/nvm.sh"; nvm use --silent >/dev/null || true; set -u
+  echo "node: $(node -v) (.nvmrc: $(cat .nvmrc))"
+fi
 range=$(node -p "(require('./package.json').engines || {}).node || ''")
```

## Command
1. Engines block extracted verbatim from the real file and run under `set -euo pipefail`:
   `sed -n '/^# 4. Local gate/,/^# Full gate output/p' .claude/skills/release/release.sh` (+ `die()` header) → `bash $S`, then `NVM_DIR=/nonexistent bash $S`
2. `bash -n .claude/skills/release/release.sh`
3. Under Node 22 (`nvm use`): `npm test` · `npm run build` (Typecheck row = inside Build)

## Output
```
--- A: default shell node v24.19.0, nvm present
node: v22.23.2 (.nvmrc: 22)
engines check passed: v22.23.2
exit=0
--- B: no nvm (NVM_DIR=/nonexistent)
release: node v24.19.0 is outside engines.node ">=20.19.0 <23.0.0" — switch first (nvm use / .nvmrc), nothing pushed
exit=1
```
```
v22.23.2
bash -n: ok
Test Suites: 90 passed, 90 total
Tests:       1013 passed, 1013 total
BUILD_EXIT=0
```

## Acceptance
| Criterion | Evidence |
|---|---|
| (1) switches to `.nvmrc` Node before engines check | run A: shell `v24.19.0` → `node: v22.23.2 (.nvmrc: 22)`, `engines check passed`, `exit=0` |
| (2) without nvm the engines check still stops | run B: `release: node v24.19.0 is outside engines.node …`, `exit=1` |
| (3) `bash -n` clean, `npm test` + `npm run build` green | `bash -n: ok`; `Tests: 1013 passed, 1013 total`; `BUILD_EXIT=0` |
| comments per code-comments.md | one added comment, states the why (non-interactive shell + nvm.sh not `set -u` safe), not the what |

## Supersedes
none — `grep -n '559' haven/diagrams/dev-loop.prime-mermaid.md` → only this node.

## Still open
none

## Review
Inline (touched block + its callers in `release.sh`): (a) `.nvmrc` version not installed → `nvm use` fails, `|| true`, engines check then dies with its own message — intended, echo prints the actual `node -v` plus the `.nvmrc` value so the mismatch is visible; (b) sourcing nvm.sh under `set -e`/`pipefail` — run A proves it doesn't abort; (c) PATH change carries into gate `bash -c` commands and `npm root -g` (semver lookup) — wanted, gate runs on the pinned Node. No findings. lint n/a (shell file, not in `eslint .`); `shellcheck` not installed.

## Noticed, not done
- `release.sh` is a kit-synced file (`ffc7a79`/`fb3bb09` "sync kit"): a future kit sync can overwrite this fix — port it upstream to the agent-hub kit.
- Full `/release` not run end-to-end: it merges into `main` and deploys (outward-facing).

## Dead ends
none

## Seal gate
none — no outward-facing action in this pass (issue + branch created by `/todo` Step 0, which `/todo` defines as covered by the operator's invocation).
