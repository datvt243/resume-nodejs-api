# 2026-12-25 - fix-559-release-nvmrc-node (seal)
Worker: verifier · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-559-release-nvmrc-node` · New PM status: SEALED

## Isolation proof
Fresh Agent-tool spawn whose task string opens "You are the agent-hub VERIFIER worker ... You did NOT write this change — grade it independently" and carries machine context (default shell Node v24.19.0, `.nvmrc` 22, nvm at ~/.nvm) the implementer pass derived itself; this context holds no implementer reasoning, only the two notes on disk.

## Reasoning
- Command vs `doctrine/MEMORY.md`: `npm test`, `npm run build` (Typecheck row = inside Build) — match; lint n/a (shell file, outside `eslint .`), stated in `## Review`. Output not cut.
- (1) switches to `.nvmrc` Node before the engines check — note run A: `node: v22.23.2 (.nvmrc: 22)` / `engines check passed: v22.23.2` / `exit=0`. Independently reproduced (see Re-run): shell `v24.19.0` → same three lines, `exit=0`.
- (2) without nvm the engines check still stops — note run B: `release: node v24.19.0 is outside engines.node ">=20.19.0 <23.0.0" — switch first (nvm use / .nvmrc), nothing pushed` / `exit=1`. Reproduced verbatim, `exit=1`.
- (3) `bash -n` clean, tests + build green — `bash -n: ok` (reproduced); `Tests: 1013 passed, 1013 total`, `Test Suites: 90 passed, 90 total`, `BUILD_EXIT=0` (note, under v22.23.2).
- `set +u` … `set -u` restore is correct: `release.sh:6` is `set -euo pipefail`.
- Comments per code-comments.md: one added `#` comment, states WHY (non-interactive shell; nvm.sh not `set -u` safe), no issue ref — holds.
- Feature doc: `none` with cited `grep -niE 'release|tooling|skill' doctrine/features/INDEX.md` → no output — acceptable for dev tooling.
- Review present (inline, 3 cases considered, no findings). Supersedes/Still open: none, cited grep of `559`.
- Forbidden states: ADHOC_WORK no (node row present); NO_EVIDENCE no; EDIT_UNVERIFIED no; CODE_IN_HAVEN no (only `.md` touched in haven); DIAGRAM_DRIFT resolved by this SEAL.
- Seal gate: no outward-facing action recorded in plan/diff notes; `/release` deliberately not run end-to-end — `none` is truthful.
- Proportionality: `git diff --stat` → `release.sh | 5 +++++`, diagram `| 1 +` — minimal.
- Doctrine proposal: none.

## Re-run
partial — `bash -n .claude/skills/release/release.sh` and the step-4 engines block extracted from the real file run under `set -euo pipefail` (default shell, then `NVM_DIR=/nonexistent`). Reason: the node changes the `/release` gate script (Re-run scope exception: a `/release` gate). npm test/build not re-run.
