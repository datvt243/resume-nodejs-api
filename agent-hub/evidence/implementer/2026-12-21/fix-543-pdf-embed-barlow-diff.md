# 2026-12-21 - fix-543-pdf-embed-barlow (diff)
Worker: implementer · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-543-pdf-embed-barlow`
Task: datvt243/resume-nodejs-api#543. Branch: `fix/543-pdf-embed-barlow` (off `staging` @ `c9daf32`).
Status: sealed_pending_verifier

## Hub bytes before: 102489

## Feature doc: doctrine/features/cv-export.md
Behavior #8 unchanged. Doc unchanged.

## Prior fixes
See plan note: `9b390d7` (bounded wait, removed here), `6742711` (head repair).

## Diff
| File | Why |
|---|---|
| `src/public/fonts/barlow/barlow-{400,700}-{latin,latin-ext,vietnamese}.woff2` (new, 6 files, 59.7 KB) | Barlow v13 subsets fetched from the URLs in `fonts.googleapis.com/css2?family=Barlow:wght@400;700` (Chrome UA) |
| `src/public/fonts/barlow/barlow.css` (new) | Google's six `@font-face` blocks, `unicode-range` verbatim, `src` → local filename, `font-display` dropped (irrelevant for print) |
| `src/public/fonts/barlow/OFL.txt` (new) | SIL OFL 1.1 from `google/fonts/ofl/barlow` — required when redistributing the font |
| `src/services/createPDF.ts` | `BARLOW_FONT_FACES` built once at module load (css read, each `url(x.woff2)` → `data:font/woff2;base64,…`) and inlined as `<style>` in place of the 2 preconnects + the Google Fonts stylesheet; deleted `FONT_WAIT_MS`, `waitForFonts()`, both `await waitForFonts(page)`, both `waitForFonts: false`, unused `Page` import |
| `src/__tests__/services/classicPdfFontStall.test.ts` (deleted) | The network stall it simulated no longer exists (issue: 5.5–8.8 s on every run) |
| `src/__tests__/services/classicPdfFonts.test.ts` (new) | Real Chrome (skipped under `CI_NO_CHROME`): `createCV` classic, `createCV` modern, `renderPdfBuffer` with name `Ễ Nguyễn` → `/BaseFont` contains `+Barlow-Regular` and `+Barlow-Bold`, no `Arial` |
| `src/__tests__/services/createPDF.test.ts` | Mocked "font wait" block → `pageRender` classic/modern: no `fonts.googleapis.com`, exactly 6 Barlow `@font-face` with base64 woff2; dropped the now-unused `waitForFunction` mock |

Callers: `FONT_WAIT_MS`/`waitForFonts` were file-local (`grep -rn "FONT_WAIT_MS\|waitForFonts" src` outside createPDF.ts → only the two tests changed here). `dist/` resolution: `__dirname/../public/fonts/barlow` = `dist/public/fonts/barlow` after build (`ls dist/public/fonts/barlow | wc -l` → `8`).

## Command
- `npx jest src/__tests__/services/classicPdfFonts.test.ts` (fix, then with `createPDF.ts` = `staging`, then fix restored)
- `npx jest --coverage src/__tests__/services/classicPdfFonts.test.ts` (issue point 4)
- `npm test`
- `npm run build` (Typecheck row: inside Build)
- `npm run lint` + `npx eslint <touched .ts>` vs staging copies via `--stdin`

## Output
New real-Chrome test, with fix:
```
PASS src/__tests__/services/classicPdfFonts.test.ts
  PDF export embeds Barlow (#543)
    ✓ createCV classic prints Barlow regular + bold, no Arial (1008 ms)
    ✓ createCV modern prints Barlow regular + bold, no Arial (500 ms)
    ✓ renderPdfBuffer prints Barlow regular + bold, no Arial (493 ms)
Tests:       3 passed, 3 total
```
Same test, `src/services/createPDF.ts` = `git show staging:…` (reproduces issue point 1):
```
    ✕ createCV classic prints Barlow regular + bold, no Arial (527 ms)
    ✕ createCV modern prints Barlow regular + bold, no Arial (514 ms)
    ✕ renderPdfBuffer prints Barlow regular + bold, no Arial (546 ms)
    Received: ["/BaseFont /AAAAAA+Arial-BoldMT", "/BaseFont /BAAAAA+ArialMT"]
```
Under coverage (no injected predicate left):
```
    ✓ createCV classic prints Barlow regular + bold, no Arial (887 ms)
    ✓ createCV modern prints Barlow regular + bold, no Arial (546 ms)
    ✓ renderPdfBuffer prints Barlow regular + bold, no Arial (485 ms)
Tests:       3 passed, 3 total
```
`npm test`:
```
Test Suites: 88 passed, 88 total
Tests:       1002 passed, 1002 total
Snapshots:   0 total
Time:        37.593 s, estimated 40 s
```
(also printed `A worker process has failed to exit gracefully…` — no suite failed.)
`npm run build`: `> cp -R ./src/public ./dist/` / `BUILD_EXIT=0`.
`npm run lint`: `✖ 259 problems (259 errors, 0 warnings)` (baseline 274).
`npx eslint src/services/createPDF.ts src/__tests__/services/createPDF.test.ts src/__tests__/services/classicPdfFonts.test.ts`: `✖ 13 problems` — createPDF.ts L245-312 `no-unused-expressions` ×9, createPDF.test.ts L201-232 `unbound-method` ×4; staging copies: `✖ 9 problems` + `✖ 4 problems`. 0 new, 0 in the new test file.

## pdf-export-standard.md
| Rule | Status |
|---|---|
| 2 network fonts | Fixed — "embed the font directly (base64 `@font-face`)"; Barlow now embedded (test above), no Google Fonts request |
| 1, 3–10 | Unchanged: only `<head>` font tags and the print wait changed; markup/text untouched |

## Acceptance
| Criterion | Evidence |
|---|---|
| Barlow regular + bold embedded, no Arial, Vietnamese name, `createCV` (both themes) + `renderPdfBuffer` | `classicPdfFonts.test.ts` 3/3 ✓; same test ✕ on staging code with `ArialMT` |
| Issue 2 (mixed Vietnamese glyphs) | Vietnamese subset is local data, all subsets load from memory before `page.pdf`; test name `Ễ Nguyễn` prints with no Arial face at all |
| Issue 3/5 (silent catch, name clash) | `waitForFonts` helper and both `waitForFonts:false` deleted (diff) |
| Issue 4 (coverage) | `jest --coverage` run above, 3 passed in ~0.5–0.9 s each |
| Stall test removed | `git status`: `D src/__tests__/services/classicPdfFontStall.test.ts` |
| `npm test` green | `Tests: 1002 passed, 1002 total` |
| `npm run build` green | `BUILD_EXIT=0` |
| comments per code-comments.md | One doc comment on `BARLOW_FONT_FACES` (why: no network wait, issue refs); test file header states what/why; css header states source + licence |

## Supersedes: none
`grep -n "#543" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row (84).

## Review
Inline review (touched files in full + callers):
- Module-load `readFileSync`: missing font files → import throws at boot, loudly. `npm run build` copies them (verified `dist/public/fonts/barlow` = 8 files); `dist/` is never deployed without `build` (CLAUDE.md). Accepted.
- Fonts are now also served statically at `/fonts/barlow/*` (under `public/`) — OFL font, public by nature; no PII. Accepted.
- HTML grows ~80 KB per render (base64) — one-off per export, in-process. Accepted.
- Italic (`<em>`) is synthesized from the regular face — same as before (Google CSS only declared normal style).
No correctness/security finding.

## Noticed, not done
- `normalize.css` is still fetched from cdnjs (`createPDF.ts` `<head>`); `page.pdf` doesn't wait for stylesheets, so on a slow network it can still print un-normalized. Same class as this issue, not in its scope.
- #545 (one print path, shared font stack) — separate issue, next.

## Dead ends
- Probe with `npx ts-node` from scratchpad → `TS5109 moduleResolution` (scratchpad outside tsconfig). Switched to the real jest test instead.

## Seal gate: none (no outward-facing action)
