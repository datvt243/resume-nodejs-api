# 2026-12-22 - chore-547-prod-call-gate (seal)
Worker: verifier · Version: 0.1.0 · Node: `chore-547-prod-call-gate` (haven/diagrams/dev-loop.prime-mermaid.md) · New PM status: SEALED

## Isolation proof
Fresh Agent-tool spawn, description "agent-hub verifier: verify_seal chore-547" — not the implementer's task string ("fix #547"); this context holds none of the implement pass's reasoning.

## Reasoning
Inputs: `evidence/implementer/2026-12-22/chore-547-prod-call-gate-plan.md` + `-diff.md`, node row line 84 of the active diagram, cited lines read in place.

| Criterion | Evidence | Result |
|---|---|---|
| (1) implementer forbids prod host/account calls during diagnosis without recorded approval; local/staging instead | `implement.md:9-14` NEVER rule ("while diagnosing or testing, without the operator's recorded approval … Reproduce locally (`npm run dev`) or on staging"); step 4 `:33-35` "Covers the whole pass, diagnosis included" | holds |
| (2) verifier step 8 checks seal gate against every recorded action, not only the diff | `verify_seal.md` step 8 (`:150-155`): "plan note, diagnosis, `## Dead ends`, `## Output` — not only the diff … `## Seal gate: none` while the notes show such an action → REOPEN" | holds |
| (3) "pre-existing"/"out of scope"/"unchanged" rejected as PDF rule outcome, at all 3 homes | `verify_seal.md:245` Project extensions; `CLAUDE.md:69-71`; `pdf-export-standard.md:134-137` § Enforcement | holds |
| (4) `evidence/README.md` `## Seal gate` format covers diagnosis | `evidence/README.md:52` "in the whole pass, diagnosis included (a production host call counts)" | holds |
| No `src/` change | note: `git diff --name-only -- src \| wc -l` → `0`; `git status --short` shows only the 6 hub files of the Diff table + the 2 notes | holds |
| comments per code-comments.md | n/a — only `.md` files changed, no code comment | holds |

- Step 4 commands: `npm test`, `npm run build` (Typecheck `inside Build`), `npx jest <file>` match `doctrine/MEMORY.md`. Lint n/a with reason (no `.ts`/`.js` touched) — acceptable, baseline rule targets diffs touching `src/`.
- Step 5 output: verbatim Jest summary blocks. Two full runs fail different flaky integration tests (3 then 1); both files pass alone (`Tests: 33 passed, 33 total`). With 0 lines changed under `src/` (tests live in `src/__tests__/`), the diff cannot cause them; same auth flake already recorded in `fix-546` seal. Accepted.
- Step 6: `## Supersedes: none` backed by `grep -n "#547"` → only this row.
- Step 6b: `## Feature doc: none` — process docs, no product feature. OK.
- Step 6b2: `## Review: skipped — docs` on a docs task, no `security` label claimed. OK.
- Step 6c: no `## Doctrine proposal`.
- Step 7 forbidden states: none hit — node exists on diagram (not ADHOC), no code in `haven/`, evidence present, verifier ≠ implementer, PM status moves IN_PROGRESS → SEALED only.
- Step 8 seal gate: notes record no commit/push/prod call; only `gh issue view`/`gh issue develop` for branch setup, which is `/todo` SKILL.md step 5 (`gh issue develop <n> --checkout --base staging`) run under the operator's `/todo` invocation. `## Dead ends: none`. Consistent.
- Step 9 proportionality: 6 files, each mapped to one issue suggestion or the node row; the deliberately skipped transcript read is explained (Re-run scope forbids whole-transcript reads). Not over-scoped.
- PDF Project extension: n/a — no `createPDF*`/`createDocx` touched.

## Re-run: none
Audit-only per "Re-run scope": output verbatim, commands match doctrine, node is docs with no outward-facing action. Cited line ranges were read to confirm content, no command re-run.

## Collapse (step 11)
- (a) row appended (SEALED) to `haven/diagrams/dev-loop-archive.md`; (b) active row replaced by pointer; (c) pointers 21 → 20, dropped oldest `confirm-general-info-unique-index` (full row already in archive); (d) Supersedes none; (e) no feature doc; (f) no doctrine proposal.
