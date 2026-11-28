# 2026-11-28 - project-default-sort-company (verdict)
Worker: verifier · Node: `project-default-sort-company` (#502) · New PM status: SEALED · Verdict: SEAL

## Isolation proof
Spawned fresh via the Agent tool, description "verify project-default-sort-company" (hub-verifier task string, no implementer context); only the note was read, not the diff.

## Reasoning
- Command matches `doctrine/MEMORY.md`: `npx jest <file>`, `npm test`, `npm run build` (Typecheck = inside Build, `build exit 0`), `npm run lint` as `npx eslint .`.
- Output verbatim, not cut: `Tests: 21 passed, 21 total`; `Tests: 830 passed, 830 total`; `build exit 0`.
- Lint baseline 274: `✖ 273 problems` ≤ 274; the 2 errors in touched `src/services/index.ts` shown identical on base via stash (300/327 vs 306/333, then 309/336), outside `byManualOrder`; 0 in the test file.
- Feature doc cited (`cv-section-crud.md`, #502): every criterion has evidence: frontend fixture case; ordered personal before unordered company; education cases unchanged; npm test + build; HTTP paths covered by `grep -rn "byManualOrder" src` (3 call sites, one comparator) with the output cited; explicit sort wins (`an explicit sort still wins`); edges (no startDate, equal order tie, all ordered, `?profile=` subset by pure-comparator argument).
- Operator choice A recorded verbatim; doc unchanged. Slug check and Supersedes (none) cited. `## Review` present: 0 correctness findings, 4 cleanups each fixed or justified. Comments row present.
- Forbidden states: none hit. Seal gate: no outward-facing action. Proportionality: 2 files, +36/-4, matches the node.

## Re-run
none — audit-only; no outward-facing action, not a release gate, PROJECT.md lists no re-run requirement.
