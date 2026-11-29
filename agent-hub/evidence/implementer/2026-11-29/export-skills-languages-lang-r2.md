# 2026-11-29 - export-skills-languages-lang (round 2, after REOPEN)
Worker: implementer · Node: `export-skills-languages-lang` · Issue: #503 · Status: sealed_pending_verifier
Round 1 note: `evidence/implementer/2026-11-29/export-skills-languages-lang.md` (unchanged). REOPEN: `evidence/verifier/2026-11-29/export-skills-languages-lang-reopen.md`.

## REOPEN reasons addressed
1. "grep reported only as 'no non-comment hit'" → verbatim output below, every hit.
2. "lang=en DOCX has no test/extract proof for career, experience incl. career break, projects, certificates, awards, references" → two new tests fill EVERY section and assert no Vietnamese-diacritic character (`/[À-ỹ]/`, U+00C0–U+1EF9, covers every Vietnamese label in vi.ts) in the whole lang=en output:
   - `src/__tests__/services/createDocx.test.ts` `buildDocxContent lang=en with every section filled › has no Vietnamese label anywhere`: headings exactly `['', 'Career orientation', 'Skills', 'Experience', 'Projects', 'Education', 'Awards', 'Certifications', 'Languages', 'References']`, contains `Career break — Travel` and `Present`, `not.toMatch(/[À-ỹ]/)`.
   - `src/__tests__/services/createPDF.test.ts` `pageRender lang=en with every section filled › has no Vietnamese label anywhere`: all 9 uppercased headings present, `Career break`, `Company: Acme`, `not.toMatch(/[À-ỹ]/)` on the full HTML.

## Diff (round 2 — tests only, src/services unchanged since round 1)
```
 src/__tests__/services/createDocx.test.ts    | 70 ++++++++++++++++++++
 src/__tests__/services/createPDF.ats.test.ts | 29 ++++++++-
 src/__tests__/services/createPDF.test.ts     | 97 ++++++++++++++++++++++++++++
 src/candidate_me/ats-check.ts                |  9 ++-
 src/locales/en.ts                            | 20 ++++++
 src/locales/vi.ts                            | 20 ++++++
 src/services/createDocx.ts                   | 70 ++++++++++----------
 src/services/createPDF.ats.ts                | 27 ++++++--
 src/services/createPDF.ts                    | 84 ++++++++++++------------
 9 files changed, 343 insertions(+), 83 deletions(-)
```
Added: the two describe blocks above (appended at end of each test file, no cast, no other edit).

## Command
From repo root, copied from `doctrine/MEMORY.md`: `npx jest src/__tests__/services/createPDF.test.ts src/__tests__/services/createDocx.test.ts`, `npm test`, `npm run build` (Typecheck = inside Build), `npx eslint .` + touched test files.

## Output
```
Tests:       53 passed, 53 total          (the 2 test files)
Test Suites: 76 passed, 76 total
Tests:       842 passed, 842 total
build exit 0
✖ 273 problems (273 errors, 0 warnings)   (npx eslint . ; baseline 274, base 273)
✖ 4 problems (4 errors, 0 warnings)       (createPDF.test.ts + createDocx.test.ts: 4 pre-existing unbound-method at createPDF.test.ts 193/202/214/224, 0 in createDocx.test.ts — same as base)
```
## Dead ends
- First round-2 lint: `✖ 275 problems` — my new tests used `as Parameters<typeof …>[0]` casts → 2× `no-unnecessary-type-assertion` (createDocx.test.ts:213, createPDF.test.ts:445). Removed the casts → 273.

Verbatim grep (reason 1):
```
$ grep -n "[À-ỹ]" src/services/createPDF.ts src/services/createDocx.ts
src/services/createDocx.ts:13: * @author Đạt Võ <votan.it@gmail.com>
src/services/createPDF.ts:2: * @author Đạt Võ <votan.it@gmail.com>
grep exit 0
```
Only the two `@author` JSDoc lines; no label literal left in either file.

## Acceptance (delta)
3. lang=en no Vietnamese label, classic + DOCX, every section: the 2 new tests + grep above. ✅
All other criteria/evidence unchanged from round 1.
## Review: no new production code this round (tests only) — round 1 review stands.
## Supersedes: none · Still open: none
## Seal gate: no outward-facing action.
