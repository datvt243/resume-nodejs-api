# 2026-12-22 - fix-542-pdf-escape-cv-text (verdict)
Worker: verifier · Node: `fix-542-pdf-escape-cv-text` · New PM status: SEALED · Verdict: SEAL

## Isolation proof
fresh Agent-tool subagent spawned by /todo pass 2, no access to the implementer conversation

## Reasoning
- Command: `npm test`, `npm run build` (Typecheck = inside Build), `npm run lint` match doctrine/MEMORY.md. Output verbatim, none cut.
- Typecheck: `BUILD_EXIT=0`. Lint: 259 <= baseline 274; touched files' per-rule counts identical to HEAD, classicPdfFonts.test.ts clean.
- (1) escapeHtml/sanitizeDescription: diff table + "escapes plain fields and strips tags outside the allow-list" in `Tests: 208 passed, 208 total`; extracted PDF text shows escaped `<SCRIPT>` as text.
- (2) JS off + interception: `lockDownPage` in createCV + renderPdfBuffer; unit test before setContent; lock-down-only control 3 passed with escaping stubbed.
- (3) real Chrome, local listener: classicPdfFonts `Tests: 3 passed, 3 total`; same test on HEAD `3 failed` (30000 ms hang) = negative control.
- (4) build green; `npm test` 1003/1005, the 2 failures are 5 s timeouts reproduced on HEAD baseline runs and passing in isolation (`33 passed`); accepted as pre-existing load flake, cited.
- Feature doc cv-export.md Behavior #8/#9 unchanged; pdf-export-standard 10 invariants each addressed (rule 6 is the fix; PDF text extracted).
- Comments per code-comments.md: row present, WHY-only, no (#N).
- Review: /code-review medium + /security-review present; findings fixed or listed under Noticed not done with reasons. Supersedes: none. Seal gate: none (no outward action). Proportionality: diff table matches node scope.
- Forbidden states: none hit.
- Doctrine proposal: none.

## Re-run
none (audit-only; not outward-facing, note complete)
