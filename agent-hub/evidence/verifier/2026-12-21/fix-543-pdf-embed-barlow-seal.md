# 2026-12-21 - fix-543-pdf-embed-barlow (verdict)
Worker: verifier · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-543-pdf-embed-barlow` · New PM status: SEALED
Issue: datvt243/resume-nodejs-api#543 · Branch: `fix/543-pdf-embed-barlow` (uncommitted, staged vs `staging` @ `c9daf32`)
Notes audited: `evidence/implementer/2026-12-21/fix-543-pdf-embed-barlow-plan.md`, `evidence/implementer/2026-12-21/fix-543-pdf-embed-barlow-diff.md`

## Isolation proof
Fresh Agent-tool spawn whose task string opens "You are the agent-hub VERIFIER for the Resume API repo ... You are an independent pass: you never saw the implementer's reasoning — judge only from disk." and asks to "Re-run the commands yourself" — a dispatch prompt the implementer pass never had. No implementer reasoning in this context.

## Reasoning
Commands match `doctrine/MEMORY.md` (Test, Test one file, Build = Typecheck `inside Build`, Lint with baseline). All outputs below are my own runs, read back from this session.

| Criterion | Evidence (my run) |
|---|---|
| Real-Chrome test: Barlow regular + bold embedded, no Arial, Vietnamese name, `createCV` classic + modern + `renderPdfBuffer` | `npx jest src/__tests__/services/classicPdfFonts.test.ts` (`CI_NO_CHROME=unset`): `✓ createCV classic … (1198 ms)`, `✓ createCV modern … (921 ms)`, `✓ renderPdfBuffer … (636 ms)`, `Tests: 3 passed, 3 total`. Test reads `/BaseFont` from the real PDF bytes. Implementer's note shows the same test failing on `staging`'s `createPDF.ts` with `["/BaseFont /AAAAAA+Arial-BoldMT", "/BaseFont /BAAAAA+ArialMT"]` (red-before-green). |
| `npm test` green | Run 3: `Test Suites: 88 passed, 88 total` / `Tests: 1002 passed, 1002 total` / `TEST_EXIT=0`. Runs 1 and 2 each had a different, unrelated flake: run 1 `coverLetter.service.test.ts` `Port "53236" already in use` (mongodb-memory-server), run 2 `auth.http.test.ts` rate-limit test `Exceeded timeout of 5000 ms`. Neither file is touched by the diff; each passed alone (`Tests: 15 passed, 15 total`, `Tests: 12 passed, 12 total`). |
| `npm run build` green (Typecheck inside Build) | `BUILD_EXIT=0`, last line `cp -R ./src/public ./dist/`; `ls dist/public/fonts/barlow \| wc -l` → `8` (so the module-load `readFileSync` resolves in `dist/`). |
| Lint ≤ baseline, nothing new in touched files | `npm run lint`: `✖ 259 problems (259 errors, 0 warnings)` (baseline 274). Touched: `createPDF.ts` + `createPDF.test.ts` → `✖ 13 problems`; `staging` copies via `--stdin` → `✖ 9` + `✖ 4` = 13, so 0 new. `classicPdfFonts.test.ts` → 0 problems. |
| Issue pts 3/5 (silent catch, name clash) — `FONT_WAIT_MS`/`waitForFonts` gone | `grep -rn "FONT_WAIT_MS\|waitForFonts\|fonts.googleapis" src \| grep -v __tests__` → no output. |
| Stall test removed | `git status`: `D  src/__tests__/services/classicPdfFontStall.test.ts`. |
| Feature doc `cv-export.md` Behavior #8 (classic/modern via Puppeteer, buffer streamed, not written to disk) | `createCV` path exercised by the real-Chrome test via a mock `res.send` buffer; doc unchanged, no `## Feature doc changed` needed. |
| pdf-export-standard / CLAUDE.md PDF extension (rules 1–5 need real extracted text) | Independent extraction (scratchpad script, `dist/` build + `pdf-parse`, `renderPdfBuffer` with name `Ễ Nguyễn`): text `"Ễ  NGUYỄN\n- nguyen@example.com"`, `has name: true has Ễ: true` — embedded Barlow keeps a usable ToUnicode map, Vietnamese round-trips. Rule 2 fixed by embedding (standard's own option). Rules 1, 3–10: note states markup/text untouched (only `<head>` font tags + print wait changed) — consistent with the diff stat (createPDF.ts 29 lines). |
| comments per code-comments.md | Note's Acceptance row present: doc comment on `BARLOW_FONT_FACES` (why), test header (what/why), css header (source + licence). No violation cited. |
| Supersedes / Still open | `## Supersedes: none` with `grep -n "#543"` → only row 84. Consistent with the diagram. |
| Review | `## Review` present (inline): module-load read, static `/fonts/barlow/*` exposure (OFL, no PII — fits PROJECT.md `src/public` trap), +80 KB HTML; no correctness/security finding. Not `security`-labeled (label `bug`). |

Forbidden states: `ADHOC_WORK` no (node row 84 exists) · `NO_EVIDENCE` no (plan + diff notes) · `EDIT_UNVERIFIED` no (all re-run here) · `CODE_IN_HAVEN` no (only `.md` touched under `haven/`) · `DIAGRAM_DRIFT` no (PM status updated by this verdict).
Seal gate: none needed — nothing committed/pushed.
Proportionality: diff = the issue's proposed fix exactly (vendor 400/700 × 3 subsets + OFL, inline base64, delete wait + stall test, new real-Chrome test). No extras.
Doctrine proposal: none in note.

## Re-run
full — `npm test` (×3), `npm run build`, `npm run lint` (+ touched files vs `staging` via `--stdin`), `npx jest src/__tests__/services/classicPdfFonts.test.ts`, plus a text-extraction probe. Reason: the dispatcher explicitly asked for these to be re-run, and CLAUDE.md's PDF-export extension requires real extracted PDF text for rules 1–5, which the note did not show.
