# 2026-12-22 - fix-546-classic-pdf-letter-spacing (diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-546-classic-pdf-letter-spacing`
Task: #546 Classic PDF: letter-spacing on text breaks extraction ("N G U Y Ễ N"), violates PDF standard rule 1.
Branch: `fix/546-classic-pdf-letter-spacing` (base `staging` @ 4f36728). Plan: `evidence/implementer/2026-12-22/fix-546-classic-pdf-letter-spacing-plan.md`.

## Hub bytes before: 101928
## Feature doc: doctrine/features/cv-export.md — Behavior #6/#8 unchanged, doc not edited.

## Diff
`git diff --stat`: `src/__tests__/services/createPDF.test.ts | 4 ++--`, `src/services/createPDF.ts | 4 ----` + new untracked `src/__tests__/services/classicPdfText.test.ts`.
| File | Why |
|---|---|
| `src/services/createPDF.ts` | delete the 4 `letter-spacing` declarations in the classic CSS (`.full-name` .25em, `.heading` .25em, `.item .title` .18em, `.item .sub-title` .06em). No replacement spacing — uppercase/bold/size/border already carry the look; word-spacing would also violate rule 1. |
| `src/__tests__/services/createPDF.test.ts` | existing "zero letter-spacing" HTML test turned into `it.each(['classic','modern'])` — runs in CI even when `CI_NO_CHROME` skips the real render |
| `src/__tests__/services/classicPdfText.test.ts` (new) | one real-Chrome classic render (`renderPdfBuffer`, lang en, Vietnamese name) → `extractPdfText` (pdf-parse) → asserts `VĂN NGUYỄN`, `FRONTEND DEVELOPER`, `EXPERIENCE` present (case-insensitive) and no `N G U Y`. `extractWithRetry` (15 × 200 ms) works around the pdf-parse flake below; `CI_NO_CHROME` skip like the other real-Chrome suites. |

## Command
- `npm test` (repo root, verbatim from doctrine/MEMORY.md)
- `npm run build` (Typecheck row = `inside Build`)
- `npm run lint` (baseline 274)
- targeted: `npx jest src/__tests__/services/classicPdfText.test.ts`, `npx jest src/__tests__/services/createPDF.test.ts -t "letter-spacing"`, `npx jest src/__tests__/services`, `npx jest src/__tests__/integration/auth.http.test.ts`

## Output
Red — `classicPdfText.test.ts` with `src/services/createPDF.ts` stashed (pre-fix CSS):
```
    ✕ extracts the name, headings and item titles unspaced (1833 ms)
    Expected substring: "VĂN NGUYỄN"
    Received string:    "·
    VĂN   N G U YỄN
    - NGUYEN@EXAMPLE.COM
    E X P E R I E N C E
    F R O N T E N D   D E V E L O P E R
    ACME
    SHIPPED"
Tests:       1 failed, 1 total
```
Green with the fix (3 consecutive runs, then 2 more after the comment edit):
```
    ✓ extracts the name, headings and item titles unspaced (1541 ms)
    ✓ extracts the name, headings and item titles unspaced (1275 ms)
    ✓ extracts the name, headings and item titles unspaced (1290 ms)
Tests:       1 passed, 1 total   (×2 after the comment edit)
```
HTML guard `npx jest src/__tests__/services/createPDF.test.ts -t "letter-spacing"`:
- with fix: `✓ classic has zero letter-spacing …` `✓ modern has zero letter-spacing …` `Tests: 42 skipped, 2 passed, 44 total`
- fix stashed: `✕ classic has zero letter-spacing …` `✓ modern …` `Tests: 1 failed, 42 skipped, 1 passed, 44 total`

`npx jest src/__tests__/services`: `Test Suites: 17 passed, 17 total` / `Tests: 210 passed, 210 total`

Full `npm test` with the diff (run twice, before the it.each edit):
```
FAIL src/__tests__/integration/auth.http.test.ts
  ● account settings: change password / change email › change-password logs other sessions out, keeps the caller signed in, and swaps the login password
    thrown: "Exceeded timeout of 5000 ms for a test.
PASS src/__tests__/services/classicPdfText.test.ts
Test Suites: 1 failed, 88 passed, 89 total
Tests:       1 failed, 1005 passed, 1006 total
```
`npx jest src/__tests__/integration/auth.http.test.ts` alone: `Tests: 12 passed, 12 total`.
Base (`git stash push -u`, staging code, full `npm test`):
```
  ● account settings: change password / change email › rate-limits change-password with the shared auth limiter (11th request → 429)
FAIL src/__tests__/integration/auth.http.test.ts (33.311 s)
Test Suites: 1 failed, 87 passed, 88 total
Tests:       1 failed, 1004 passed, 1005 total
```
→ load-dependent 5 s timeout in the same auth suite pre-exists (also recorded in the #542 note).

Build: `npm run build` exit 0 (tsc + copy), after the final edits.
Lint: `✖ 259 problems (259 errors, 0 warnings)` with the diff; base (createPDF.ts stashed) `✖ 259 problems`. Touched files: `9 @typescript-eslint/no-unused-expressions` (createPDF.ts L272-316, untouched lines — 10 lines incl. file header on both base and diff) + `4 @typescript-eslint/unbound-method` (createPDF.test.ts, pre-existing per #542 note); `npx eslint src/__tests__/services/classicPdfText.test.ts` → clean.

## Acceptance
| Criterion | Evidence |
|---|---|
| (1) no `letter-spacing` in classic/modern HTML | `grep -n letter-spacing src/services/createPDF.ts` → only the modern JSDoc line 603 (prose); HTML guard ✓ both themes, ✕ classic on base |
| (2) pdf-parse extraction of real classic PDF, name unspaced, red pre-fix | red output above (`N G U YỄN`, `E X P E R I E N C E`) vs ✓ ×5 with fix |
| (3) test/build/lint | build exit 0; lint 259 = base, none new; `npm test` 1005/1006, the 1 ✕ is the pre-existing auth 5 s timeout (fails on base, passes alone 12/12) |
| matches `features/cv-export.md` | Behavior #6/#8 unchanged (still Puppeteer, buffer only) |
| pdf-export-standard 10 invariants | 1 letter-spacing: this fix, proven by extracted text · 2 network fonts: unchanged (Barlow `data:` embed; `classicPdfFonts.test.ts` in the 210 passed) · 3 i18n labels: unchanged (`EXPERIENCE` from lang=en) · 4 MM/YYYY: unchanged · 5 per-item lists: unchanged, experience item renders (`FRONTEND DEVELOPER`, `ACME`, `SHIPPED` extracted) · 6 sanitized free text: unchanged · 7 no DOB/gender/photo: unchanged · 8 single-column: n/a (classic, not ATS-branded) · 9 metadata: unchanged · 10 no PII paths: unchanged |
| comments per code-comments.md | new file: `/** */` header (what the suite guards + skip rule) and `/** */` WHY on `extractWithRetry` (pdf-parse trap + when to drop it); no `(#N)` refs (removed from header/describe); no comment changed in createPDF.ts |

## Supersedes: none
`grep -n "#546" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Review
`/code-review medium` done inline (diff = 4 CSS deletions + 2 test files; read the whole classic/modern style blocks and both renderers' callers `createCV`/`renderPdfBuffer`/`ats-check.ts`):
- No correctness finding: removed declarations had no dependents; modern theme untouched; `title.toUpperCase()` in `_boxContent` unaffected.
- Visual change (headings lose tracking) is the intended trade-off named by the issue; no padding/word-spacing substitute added (word-spacing is itself forbidden by rule 1).
- Retry helper: bounded (15 × 200 ms ≈ 3 s, under the 30 s test timeout), rethrows the last error → no silent pass.
Not labeled `security` → no `/security-review`.

## Noticed, not done
- **pdf-parse 1.x fails on valid PDFs right after Puppeteer activity** (narrowed this pass): identical bytes parse `OK` in a plain process, but after `require('puppeteer')` the first parses throw (`Illegal character: 41`), and after `browser.close()` they throw `bad XRef entry` for ~400 ms (`after+304ms ERR bad XRef entry` → `after+405ms OK`); xref offsets of failing files validated correct by script; same with bundled pdf.js `v2.0.550`. Production `POST /api/v1/cv/ats-check` with `template=classic` calls `renderPdfBuffer` then `extractPdfText` immediately → likely fails intermittently. Already flagged in the #542 note; no issue exists (`gh issue list --search XRef` → `[]`). Worth its own issue (fix: retry/delay inside `extractPdfText` or replace pdf-parse).
- Load-dependent 5 s timeouts in `auth.http.test.ts` under full `npm test` (pre-existing).

## Dead ends
- Parse the raw `renderPdfBuffer` output directly → `UnknownErrorException` / `bad XRef entry` 3/3 runs.
- Re-save through pdf-lib (`PDFDocument.load(...).save()`) first → `InvalidPDFException` + flate warnings; same timing flake, not an xref problem.
- `byteOffset`/pooled-ArrayBuffer hypothesis → own-ArrayBuffer copy also failed (`off=29760 … own ERR bad XRef entry`); buffer bytes unchanged (`changed=false`).
- pdf-parse `version: 'v2.0.550'` → still `bad XRef entry` 5/8.
- Scratch probes lived in `src/__tests__/zzdbg.test.ts` only for single runs and were deleted each time (`git status --short` shows only the 3 intended files).

## Seal gate: none — no commit/push/external action taken.
