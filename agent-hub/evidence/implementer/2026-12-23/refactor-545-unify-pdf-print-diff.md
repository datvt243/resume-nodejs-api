# 2026-12-23 - refactor-545-unify-pdf-print (diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `refactor-545-unify-pdf-print`
Task: #545 Refactor: unify the three PDF print paths and share one font fallback stack (https://github.com/datvt243/resume-nodejs-api/issues/545)
Branch: `refactor/545-unify-pdf-print` (base `staging` @ b130150) · Plan: `evidence/implementer/2026-12-23/refactor-545-unify-pdf-print-plan.md`

## Hub bytes before
103420

## Feature doc
`doctrine/features/cv-export.md` — no behavior change; Behavior #8 (stream only) and #9 (Chromium closed on failure) kept, see Acceptance.

## Diff
| file | why |
|---|---|
| `src/services/createPDF.ats.ts` | + `FONT_FALLBACK_STACK`, `NORMALIZE_CSS_URL` (moved), `lockDownPage` (moved from createPDF.ts — reverse import would be circular), `TAGGED_PDF_OPTIONS`; `printHtmlToPdf(html, pdfOptions)` = the only `puppeteer.launch`: lock down → setContent → `page.pdf({...pdfOptions, waitForFonts: true})` → close in finally. Explicit `page.evaluate(() => document.fonts.ready)` removed (page.pdf does the same wait, now forced on). ATS body font uses the constant. |
| `src/services/createPDF.ts` | `renderPdfBuffer(data, lang, theme='classic')` → `printHtmlToPdf(pageRender(...).html, {A4, 5mm})`; `createCV` = `renderPdfBuffer` + headers/send. puppeteer import + own launch/lock-down removed. Classic + modern `font-family: 'Barlow', ${FONT_FALLBACK_STACK}` (modern was `'Barlow', Arial, sans-serif`). |
| `src/services/createCoverLetter.ts` | body font = constant; `printHtmlToPdf(html, TAGGED_PDF_OPTIONS)` (same options as before: A4, 15mm, tagged, outline; printBackground false is puppeteer's default). |
| `src/__tests__/services/createPDF.ats.test.ts` | fake page gets lock-down methods (no more `evaluate`); new describe `one print path, one font stack (#545)`: printHtmlToPdf disables JS + intercepts before setContent, passes options + `waitForFonts: true`, closes browser; classic/modern/ATS/cover letter each have `font-family: [Barlow, ]FONT_FALLBACK_STACK`. |

Behavior changes (intended, issue scope): modern theme gains `Helvetica, "Liberation Sans"` before generic sans; ATS CV + cover letter pages are now locked down too (JS off, only data:/normalize.css requests) — previously only classic/modern were.

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (doctrine/MEMORY.md):
- `npm test`
- `npm run build` (Typecheck: inside Build)
- `npm run lint` (baseline ≤ 274)
- `npx eslint src/services/createPDF.ts src/services/createPDF.ats.ts src/services/createCoverLetter.ts src/__tests__/services/createPDF.ats.test.ts` on branch and on `git stash` base
- greps: `grep -n "puppeteer.launch" src/services/*.ts`, `grep -n "Arial" src/services/createPDF.ts src/services/createPDF.ats.ts src/services/createCoverLetter.ts`

## Output
Final `npm test` (after review fixes):
```
Test Suites: 89 passed, 89 total
Tests:       1009 passed, 1009 total
```
Real-Chrome suites in that run (also seen in `npx jest src/__tests__/services src/__tests__/candidate_me` → `Tests: 299 passed, 299 total`): `PASS src/__tests__/services/classicPdfFonts.test.ts` (createCV classic, createCV modern, renderPdfBuffer: Barlow, no Arial, requests nothing), `ATS PDF integration (real Puppeteer + pdf-parse)` 4/4 — i.e. ATS through the locked-down path in real Chromium.

`npm run build` → `build exit 0`; `npx tsc --noEmit 2>&1 | wc -l` → `0`.

`npm run lint` → `✖ 259 problems (259 errors, 0 warnings)` on branch; base (`git stash -u`) → `✖ 259 problems (259 errors, 0 warnings)`.
Touched files: branch `✖ 10 problems (10 errors, 0 warnings)`, base `✖ 10 problems (10 errors, 0 warnings)` — all pre-existing: 9× `no-unused-expressions` in `createPDF.ts` pageRender (lines 196-263, untouched code) + 1× `unbound-method` at `createPDF.ats.test.ts:244` (pre-existing `#225` launch-args test).

Greps:
```
src/services/createPDF.ats.ts:482:  const browser = await puppeteer.launch({
src/services/createPDF.ats.ts:41:export const FONT_FALLBACK_STACK = 'Arial, Helvetica, "Liberation Sans", sans-serif';
```

Flaky runs (not this diff): earlier full `npm test` runs on this branch had 1–4 integration tests time out at 5000 ms, a different set each run (`auth.http` rate-limit, visit digest, snapshot tests), e.g. `Tests: 4 failed, 1005 passed, 1009 total`; `npx jest src/__tests__/integration/auth.http.test.ts` alone → `Tests: 12 passed, 12 total`; `npx jest src/__tests__/integration` → `Tests: 92 passed, 92 total`; then two consecutive full runs → `1 failed` (the auth rate-limit timeout) and `Tests: 1009 passed, 1009 total`, and the final run above green. No failing test touches PDF code.

## Acceptance
| Criterion | Evidence |
|---|---|
| 1 one print path | grep → single hit `src/services/createPDF.ats.ts:482: puppeteer.launch`; createCV → renderPdfBuffer → printHtmlToPdf; ATS + cover letter → printHtmlToPdf |
| one font-wait rule | explicit evaluate removed; `page.pdf({ ...pdfOptions, waitForFonts: true })`; test asserts `pdf` called with `{ ...TAGGED_PDF_OPTIONS, waitForFonts: true }` |
| 2 one font stack | `Arial` grep → only `createPDF.ats.ts:41` (the constant); test "classic, modern, ATS and cover letter all use FONT_FALLBACK_STACK" passes in the 1009 |
| 3 tests green | `Tests: 1009 passed, 1009 total` (flakiness documented above) |
| 4 build | `build exit 0`, tsc 0 lines |
| 5 lint | 259 ≤ 274, branch = base; touched-file errors 10 = 10 base, all pre-existing lines |
| 6 cv-export Behavior #8/#9 | `Buffer.from(await page.pdf(...))`, no path; `browser.close()` in finally; existing tests "createCV never writes the PDF to disk (#383)", "createCV failure handling (#225)", "renderPdfBuffer failure handling", "ATS PDF failure handling" pass in the 1009 |
| comments per code-comments.md | added comments are one-line why's: font-wait forced (rule 2), Chromium pin, /dev/shm flag, buffer-only, close-in-finally; moved docblock for lockDownPage kept verbatim |

## Supersedes
none — `grep -n "#545" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Still open
none

## Review
`/code-review medium` (forked): no correctness bugs. Findings:
1. normalize.css fetched from cdnjs, domcontentloaded doesn't wait → pre-existing, moved to Noticed.
2. shared print code lives in the ATS module → Noticed (a `services/printPdf.ts` would be a larger move; issue allows printHtmlToPdf as the shared path).
3. `TAGGED_PDF_OPTIONS` mutable shared object → Noticed (only spread, never mutated).
4. font wait relies on puppeteer default → **fixed**: `waitForFonts: true` forced after spreading caller options + test.
5. one Chromium per render → Noticed (perf, out of scope).
6. createCV runs buildAtsContent for the filename → pre-existing, Noticed.
7. lock-down allow-list includes normalize.css for ATS/cover pages → Noticed (pages never request it; previously had no interception at all).
8. test didn't order-check setJavaScriptEnabled → **fixed**: both lock steps asserted before setContent.
9. font test matched stack anywhere → **fixed**: asserts the `font-family:` rule.
10. `features/ats-check.md:59` says renderPdfBuffer takes no options → stale already before this diff (it took `lang`); Noticed — doc edit needs operator confirmation.
Reviewer didn't run real Chrome (`CI_NO_CHROME=1`); my runs did (see Output).

## Noticed, not done
- Inline normalize.css (like Barlow) so the allow-list is data:-only and no CDN dependency at render.
- Move print helpers to their own module (`services/printPdf.ts`).
- Reuse one Chromium across renders.
- createCV filename: avoid a full buildAtsContent pass.
- `doctrine/features/ats-check.md:59` stale wording about renderPdfBuffer options.
- `doctrine/domains/PROJECT.md` resolved Traps rows cite `src/services/createPDF.ts:55` (buffer-only) and "both PDF renderers" — now one renderer in `createPDF.ats.ts`; rows have no Anchor sha, statements still true in substance.
- Integration tests time out intermittently at 5000 ms under full-suite load.

## Dead ends
- `FONT_FALLBACK_STACK` with single-quoted `'Liberation Sans'` → `createPDF.ats.test.ts:151 expect(html).toContain('Arial, Helvetica, "Liberation Sans", sans-serif')` failed; switched constant to double quotes (the ATS/cover-letter/standard spelling).

## Seal gate
none — no commit/push/external call; no production host contacted. `src/` diff shown in session.

---
## REOPEN round 1 — addressed (2026-12-23)
Reason (verbatim, `evidence/verifier/2026-12-23/refactor-545-unify-pdf-print-reopen.md`):
1. "Node criterion 5 says "none in touched files"; recipe step 4 says an error in a touched file -> REOPEN. The note records `✖ 10 problems (10 errors, 0 warnings)` in the touched files (9x no-unused-expressions in createPDF.ts pageRender, 1x unbound-method at createPDF.ats.test.ts:244), dismissed as "pre-existing". Not an accepted outcome."
2. "Project extension (PDF export diff): the note has no per-rule outcome (holds with cited evidence / n/a with why / recorded exception) for the 10 pdf-export-standard.md rules across the touched createPDF*.ts files. "pre-existing"/"unchanged" is not an outcome. No extracted rendered text is cited for classic/modern output (rules 1-5 are invisible to tsc/visual checks); only ATS real-Chromium integration is mentioned, without quoted output."

### Diff (round 1 additions)
| file | why |
|---|---|
| `src/services/createPDF.ts` | 9× `x && (_result += …)` / `skills.length && (str += …)` → `if (x) _result += …;` (getInfo, getWebsite, renderCareer, getProfessionalSkills) — same output, clears `no-unused-expressions` |
| `src/__tests__/services/createPDF.ats.test.ts:244` | `expect(puppeteer.launch).toHaveBeenCalledWith(…)` → `expect((puppeteer.launch as jest.Mock).mock.calls[0]?.[0]).toEqual(…)` — clears `unbound-method` (repo pattern: assert on mock data, not the method ref) |

### Command + Output (round 1)
- `npx eslint src/services/createPDF.ts src/services/createPDF.ats.ts src/services/createCoverLetter.ts src/__tests__/services/createPDF.ats.test.ts` → no output, `touched eslint exit 0` (was `✖ 10 problems`).
- `npm run lint` → `✖ 249 problems (249 errors, 0 warnings)` (≤ 274; base 259, −10 = exactly the touched-file errors fixed).
- `npm run build` → `build exit 0`.
- `npm test` → `Test Suites: 89 passed, 89 total` / `Tests:       1009 passed, 1009 total` (second run; first run after the edit: `Tests: 1 failed, 1008 passed, 1009 total`, `✕ rate-limits change-password with the shared auth limiter (11th request → 429) (5002 ms)`).
- Flake is on base too: `git stash -u` then `npm test` ×3 on staging → `Tests: 1007 passed, 1007 total`; `✕ rate-limits change-password with the shared auth limiter (11th request → 429) (5002 ms)` + `Tests: 1 failed, 1006 passed, 1007 total`; `Tests: 1007 passed, 1007 total`.

### Rendered text — real Chromium through `printHtmlToPdf` (round 1)
Script `/private/tmp/claude-501/-Users--david-Workspace-Project-resume-resume-nodejs-api/a38e95ed-b7f0-4c38-b6a6-82ee29bf4128/scratchpad/extract545.ts` (copied temporarily to `src/__extract545.ts`, run with `npx ts-node -r tsconfig-paths/register --transpile-only src/__extract545.ts`, then deleted). Fixture: Văn Nguyễn, career "Frontend Developer", skills React/TypeScript, one experience 09/2023–12/2024 at Acme with description `<p>Shipped</p><img src="http://169.254.169.254/x"><script>alert(1)</script>` and skills Vue/Vite. Text via `extractPdfText` (pdf-parse), metadata via pdf-lib. Verbatim:
```
=== classic vi | pages=1 | Title=Văn Nguyễn CV | Author=-
| VĂN NGUYỄN | - nguyen@example.com | ĐỊNH HƯỚNG NGHỀ NGHIỆP | Nghề nghiệp: Frontend Developer | KỸ NĂNG | Kỹ năng chuyên môn: React, TypeScript | KINH NGHIỆM LÀM VIỆC | FRONTEND DEVELOPER | 09/2023 - 12/2024 | Acme | Shipped | Vue, Vite
=== classic en | pages=1 | Title=Văn Nguyễn CV | Author=-
| VĂN NGUYỄN | - nguyen@example.com | CAREER ORIENTATION | Career: Frontend Developer | SKILLS | Professional skills: React, TypeScript | EXPERIENCE | FRONTEND DEVELOPER | 09/2023 - 12/2024 | Acme | Shipped | Vue, Vite
=== modern en | pages=1 | Title=Văn Nguyễn CV | Author=-
| Văn Nguyễn | - nguyen@example.com | CAREER ORIENTATION | Career: Frontend Developer | SKILLS | Professional skills: React, TypeScript | EXPERIENCE | Frontend Developer | 09/2023 - 12/2024 | Acme | Shipped | Vue, Vite
=== ats en | pages=1 | Title=Văn Nguyễn - Frontend Developer CV | Author=Văn Nguyễn
| Văn Nguyễn | Frontend Developer | nguyen@example.com | SKILLS | Other: React, TypeScript | EXPERIENCE | Frontend Developer — Acme | 09/2023 – 12/2024 | Shipped | Stack: Vue, Vite
=== cover letter (print path only) en | pages=1 | Title=Văn Nguyễn - Cover Letter | Author=-
| Văn Nguyễn | n@example.com | September 4, 2026 | Backend – Acme | Hello <script>x</script>
```
(Cover letter run calls `printHtmlToPdf` directly, so no pdf-lib metadata — the real export applies it via `applyPdfMetadata`, untouched.)

### pdf-export-standard.md — per-rule outcome (touched: createPDF.ts, createPDF.ats.ts, createCoverLetter.ts)
| # | Rule | Outcome |
|---|---|---|
| 1 | no letter-spacing | holds — extracted text has whole words `VĂN NGUYỄN`, `KINH NGHIỆM LÀM VIỆC`, `FRONTEND DEVELOPER`, `CAREER ORIENTATION` (no `N G U Y Ễ N`); `grep -n letter-spacing` in the 3 files → only `letter-spacing: normal` (`createPDF.ats.ts:381`, `createCoverLetter.ts:65`) + comments; `classicPdfText.test.ts` passes in the 1009 |
| 2 | fonts: no network, or wait | holds — Barlow embedded as data: (unchanged); system stack = `FONT_FALLBACK_STACK` = the rule's exact stack `Arial, Helvetica, "Liberation Sans", sans-serif` for all four templates; `page.pdf({ ...pdfOptions, waitForFonts: true })` forced; `classicPdfFonts.test.ts` (classic, modern, renderPdfBuffer: Barlow regular+bold, no Arial, requests nothing) passes |
| 3 | labels / `<html lang>` / `<title>` follow lang | holds — classic vi vs en extracted text: `ĐỊNH HƯỚNG NGHỀ NGHIỆP`/`KINH NGHIỆM LÀM VIỆC` vs `CAREER ORIENTATION`/`EXPERIENCE`; `<html lang="${lang}">` `createPDF.ts:428`; `renderPdfBuffer(data, lang, theme)` passes lang to `pageRender` |
| 4 | dates `MM/YYYY` zero-padded | holds — September renders `09/2023` in classic, modern and ATS text above |
| 5 | per-item lists render when present | holds — experience skills `Vue, Vite` (classic/modern) and `Stack: Vue, Vite` (ATS); professional skills `React, TypeScript` in all; round-1 `if (skills.length)` keeps the same truthiness as the old `skills.length &&` |
| 6 | free text sanitized | holds — description with `<img src="http://169.254.169.254/x"><script>` extracts as just `Shipped` (classic/modern/ATS); cover letter shows `Hello <script>x</script>` as literal text (escaped); every page also locked down (JS off, only data:/normalize.css) — `printHtmlToPdf` test asserts it |
| 7 | no DOB/gender/marital/photo | holds — `grep -n -i "birth\|gender\|marital\|avatar\|photo" src/services/createPDF.ts src/services/createPDF.ats.ts` → no output; none in extracted text |
| 8 | single-column semantic structure for ATS-claiming template | holds for ATS — template unchanged by this diff, `atsPdfIntegration.test.ts` "renders a real PDF whose extracted text passes the full ATS check suite" passes in the 1009; n/a for classic/modern — the rule itself exempts the visual templates |
| 9 | deliberate PDF metadata | holds for ATS (`Title=Văn Nguyễn - Frontend Developer CV`, `Author=Văn Nguyễn`) and cover letter (`applyPdfMetadata` call unchanged, `createCoverLetter.ts:111`); classic/modern have only `Title` from `<title>` → **recorded exception on the node**: operator-confirmed `features/cv-export.md` Behavior #6 scopes metadata to ATS |
| 10 | no PII on-disk / no silent persistence under public/ | holds for classic/modern/cover letter (buffer only, `Buffer.from(await page.pdf(...))`, no path; test "createCV never writes the PDF to disk (#383)" passes); ATS opt-in `PERSIST_EXPORTED_PDF` writes `public/pdf/<slugified email>-ats.pdf` (`createPDF.ats.ts:516-521`) → **recorded exception on the node**: operator-confirmed `features/cv-export.md` Behavior #8 documents exactly this. Not changed by #545; flagged to the operator in Noticed |

### Noticed, not done (round 1)
- Rule 10 exception: ATS `PERSIST_EXPORTED_PDF` still persists under `public/` with an email-derived name — contradicts the standard but matches the operator-confirmed feature doc; changing it needs an operator decision (separate issue).
- Rule 9 exception: classic/modern have no pdf-lib metadata — same, needs an operator decision.

### Dead ends (round 1)
- `expect(puppeteer.launch as jest.Mock).toHaveBeenCalledWith(…)` → still `244:12 error … @typescript-eslint/unbound-method`; switched to asserting on `.mock.calls[0]?.[0]`.
