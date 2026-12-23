# 2026-12-21 - fix-542-pdf-escape-cv-text (diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-542-pdf-escape-cv-text`
Task: #542 Security: unescaped CV text in classic/modern PDF export allows SSRF and JS execution in server Chrome. Fix: escape/sanitize like ATS template (sanitizeDescription/escapeHtml); defense in depth: page.setJavaScriptEnabled(false) + request interception blocking external requests; add test that <img src>/<script> in description renders as text and triggers no network request.
Branch: `fix/542-escape-pdf-cv-text` (base `staging` @ 8d4d70a). Plan: `evidence/implementer/2026-12-21/fix-542-pdf-escape-cv-text-plan.md`.

## Hub bytes before: 101928
## Feature doc: doctrine/features/cv-export.md — Behavior #8/#9 unchanged (still Puppeteer, streamed only, browser closed in `finally`). No contradiction, doc not edited.
## Prior fixes
- 9f51a6d (#543) — Barlow embedded as `data:` @font-face → interception only has to allow `data:` + normalize.css.
- 6742711 (#540) — `<title>` already `escapeHtml`'d; no body field was.
- Commands: `git log --oneline -n 8 -- src/services/createPDF.ts`, `grep -rlF 'createPDF.ts' evidence/implementer | sort | tail -3`.

## Diff
| File | Why |
|---|---|
| `src/services/createPDF.ats.ts` | export the existing `sanitizeDescription`; `escapeHtml` accepts `undefined/null` → `''` (review finding: new escape sites would otherwise throw on lean docs missing a field) |
| `src/services/createPDF.ts` | `lockDownPage(page)` (JS off, request interception: only `data:` + `NORMALIZE_CSS_URL` continue, rest abort, `.catch` on the handler) called in `createCV` + `renderPdfBuffer` before `setContent`; `escapeHtml` on title/subTitle/skills/skill groups/name/phone/email/address/github/linkedin/website/languageLine/reference fields; `sanitizeDescription` on description/introduction/career/careerGoal (mirrors ATS: summary + descriptions sanitized, rest escaped); normalize href now uses the constant |
| `src/__tests__/services/createPDF.test.ts` | fake page gets `setJavaScriptEnabled`/`setRequestInterception`/`on`; new describe: escape/sanitize on HTML, missing-field no-throw, lock-down called before `setContent` for both renderers |
| `src/__tests__/services/classicPdfFonts.test.ts` | the existing real-Chrome renders (createCV classic/modern, renderPdfBuffer) now carry an injection payload pointing at a local http listener and assert `hits == []` — merged here instead of a new file (see Dead ends: extra Chromium launches caused suite timeouts) |

## Command
- `npm test` (from repo root, verbatim from doctrine/MEMORY.md)
- `npm run build` (Typecheck row = `inside Build`)
- `npm run lint` (baseline 274)
- targeted: `npx jest src/__tests__/services`, `npx jest src/__tests__/services/classicPdfFonts.test.ts`

## Output
Final `npm test` (HEAD 8d4d70a + diff):
```
    ✕ rate-limits change-password with the shared auth limiter (11th request → 429) (5002 ms)
    ✕ rejects another candidate's snapshot with 400 at snapshotId, stores an own one, keeps it when omitted and unlinks on '' (5010 ms)
Test Suites: 2 failed, 86 passed, 88 total
Tests:       2 failed, 1003 passed, 1005 total
```
Same two suites in isolation (`npx jest src/__tests__/integration/auth.http.test.ts src/__tests__/integration/cvSnapshot.http.test.ts`):
```
Test Suites: 2 passed, 2 total
Tests:       33 passed, 33 total
```
Pre-existing flake baseline — full `npm test` on HEAD code (src/services + the two test files checked out from HEAD):
```
== HEAD run 1
    ✕ rate-limits change-password with the shared auth limiter (11th request → 429) (5003 ms)
    ✕ rejects another candidate's snapshot with 400 at snapshotId, stores an own one, keeps it when omitted and unlinks on '' (5016 ms)
Tests:       2 failed, 1000 passed, 1002 total
== HEAD run 2
    ✕ rate-limits change-password with the shared auth limiter (11th request → 429) (5002 ms)
Tests:       1 failed, 1001 passed, 1002 total
```
(an earlier HEAD run passed 1002/1002 — the 5 s timeouts are load-dependent, same as noted in the #540 commit message.)

Targeted `npx jest src/__tests__/services`:
```
Test Suites: 16 passed, 16 total
Tests:       208 passed, 208 total
```
`npx jest src/__tests__/services/classicPdfFonts.test.ts` (after the last comment edit): `Tests:       3 passed, 3 total`

Build: `BUILD_EXIT=0`
Lint: `✖ 259 problems (259 errors, 0 warnings)` (≤ 274 baseline). Touched files, per file+rule, diff vs HEAD = identical: `4 __tests__/services/createPDF.test.ts @typescript-eslint/unbound-method`, `9 services/createPDF.ts @typescript-eslint/no-unused-expressions` (all pre-existing); `npx eslint src/__tests__/services/classicPdfFonts.test.ts` → clean.

Negative controls (real Chrome):
- merged `classicPdfFonts.test.ts` against HEAD `createPDF.ts`/`createPDF.ats.ts`:
```
    ✕ createCV classic prints Barlow regular + bold, no Arial, and requests nothing (30000 ms)
    ✕ createCV modern prints Barlow regular + bold, no Arial, and requests nothing (30000 ms)
    ✕ renderPdfBuffer prints Barlow regular + bold, no Arial, and requests nothing (30000 ms)
Tests:       3 failed, 3 total
```
  (the injected `while(true){}` hangs the HEAD render — the issue's DoS, reproduced; earlier separate-file variant also showed `expect(hits).toEqual([])` failing)
- escaping disabled (`escapeHtml`/`sanitizeDescription` stubbed to identity), lock-down kept:
```
    ✓ createCV classic makes no request to the listener (729 ms)
    ✓ createCV modern makes no request to the listener (707 ms)
    ✓ renderPdfBuffer makes no request to the listener (663 ms)
```
  → the lock-down alone blocks the SSRF + hang (defense in depth proven independently).
- missing-field test against HEAD services: `✕ renders entries with missing text fields instead of throwing` / `Error name: "TypeError"`; passes with the diff.

Extracted PDF text of a fixed classic render (pdf-parse, probe): `"\n\nE V E   D O E\n- a@b.com\nK I N H   N G H IỆM   L À M   V IỆC\n< S C R I P T > X\nAcme\nShipped"` — escaped title prints as text, description HTML renders.

## Acceptance
| Criterion | Evidence |
|---|---|
| (1) plain fields `escapeHtml`, free-text `sanitizeDescription` (pdf-export-standard rule 6) | diff table; `createPDF.test.ts` "escapes plain fields and strips tags outside the allow-list" in `Tests: 208 passed, 208 total`; extracted text above shows `< S C R I P T > X` as text |
| (2) JS disabled + only `data:`/normalize.css requests continue | `lockDownPage`; unit test "disable JS and intercept requests before setting content" (208 passed); lock-down-only control: 3 ✓ no request |
| (3) real-Chrome: `<img src>`/`<script>` make no request to a local listener | `classicPdfFonts.test.ts` `Tests: 3 passed, 3 total`; fails on HEAD (3 ✕, 30000 ms) |
| (4) `npm test` + `npm run build` green, lint ≤ 274, none new in changed files | build `BUILD_EXIT=0`; lint 259, touched-file diff identical; `npm test` 1003/1005 — the 2 ✕ are 5 s timeouts that also fail on HEAD (run 1: same two tests) and pass in isolation (33/33) |
| matches `features/cv-export.md` Behavior #8/#9 | still Puppeteer + buffer only; `finally` close untouched; "createCV failure handling" tests in the 208 passed |
| pdf-export-standard 10 invariants | 1 letter-spacing: no CSS change ("zero letter-spacing" test passes) · 2 network fonts: unchanged, Barlow `data:` (allowed by lock-down; Barlow regular+bold assertions pass in real Chrome) · 3 i18n labels: unchanged · 4 MM/YYYY: unchanged ("zero-pads September" passes) · 5 per-item lists: skills still render ("getSkills rendering regression" passes; now escaped) · 6 sanitized free text: this fix · 7 no DOB/gender/photo: unchanged · 8 single-column ATS: n/a (classic/modern) · 9 metadata: `<title>` unchanged · 10 no PII paths: unchanged (buffer only) |
| comments per code-comments.md | WHY-only comments: `lockDownPage` JSDoc (SSRF reason), `.catch` line (unhandledRejection), `escapeHtml` line (lean docs), test comments (pdf-parse trap). Issue refs removed from the test header; no `(#N)` in comments |

## Supersedes: none
`grep -n "#542" haven/diagrams/dev-loop.prime-mermaid.md` → only line 84 (this node).

## Review
`/code-review medium` (8 findings):
1. `_layoutItem` escapes crash on undefined title/subTitle → **fixed** (`escapeHtml` tolerates `undefined/null`; regression test, fails on HEAD with TypeError).
2. references crash on missing fields → **fixed** (same root cause; `e.fullName?.toLocaleUpperCase()`).
3. social-link hrefs keep `javascript:`/`file:` schemes → Noticed, not done (pre-existing, same in ATS `buildContactLine`; JS off on the server).
4. `void req.continue()/abort()` unhandled rejection → **fixed** (`.catch(() => undefined)`).
5. sanitized career/careerGoal may nest `<p>` in `<p>` → Noticed, not done (pre-existing layout: raw HTML was nested the same way before).
6. normalize.css still fetched from cdnjs → Noticed, not done (out of scope; the lock-down allows exactly that URL).
7. escaping at ~20 sites instead of the template boundary → Noticed, not done (refactor beyond SmallestDiff).
8. renderInfo 8-element array + `as const` → **fixed** (plain `const x = escapeHtml(props.x)` lines).
`/security-review` (subagent, every `${…}` in pageRender/_helper/getHTMLLayout traced): **No findings at confidence ≥ 8**. Sub-threshold: `javascript:` social hrefs (2, = review #3), ATS `printHtmlToPdf` has no lock-down (3, hardening — Noticed), `escapeHtml` on non-string (2, fixed by #1).

## Noticed, not done
- `pdf-parse` 1.x (`extractPdfText`, `src/services/atsExtract.ts`) fails intermittently with `bad XRef entry` on a valid PDF after earlier parses in the same process — the identical 8094-byte classic PDF parsed `ok` then `bad XRef entry`; reproduced on HEAD code too (`plain ok / intro-plain bad XRef entry / plain bad XRef entry`). Production `POST /cv/ats-check {template:'classic'}` uses it → worth its own issue.
- ATS/cover-letter `printHtmlToPdf` has no `lockDownPage` (content already escaped; hardening only).
- Social-link hrefs: no URL-scheme allow-list (classic + ATS).
- `renderExperience`/`renderProject` build ``subTitle: `${subTitle}` `` → a missing company prints "undefined" (pre-existing text, no crash).
- career/careerGoal `<p>` nesting; normalize.css still remote; escape-by-default `html` tagged template.

## Dead ends
- New separate real-Chrome file `classicPdfInjection.test.ts` with pdf-parse text assertions → `bad XRef entry` on 2nd/3rd parse (pdf-parse global state; `jest.resetModules()` + `requireActual` did not help: `✕ renderPdfBuffer …` 4/4 runs).
- Same file with text extraction only once → stable alone (`Tests: 4 passed` ×3), but full `npm test` then timed out 3 bcrypt/HTTP tests every run (4 extra Chromium launches); without the file `Test Suites: 88 passed, 88 total / Tests: 1004 passed`. → folded the network assertions into the existing `classicPdfFonts.test.ts` renders (no extra launches), dropped in-PDF text extraction (flaked once in full suite inside a reused jest worker); HTML-level escaping stays asserted in `createPDF.test.ts`.
- Process slip (no code impact): a `git stash push -- $F` failed (zsh no word-split) and the following `git stash pop` applied the untracked files of an unrelated older stash (`stash@{0}: On 408-general-information-confirm`). The 3 files were verified byte-identical to `stash@{0}^3` and removed; the stash entry is intact (`git stash list` = 4 entries, unchanged). Later baselines used copy + `git checkout HEAD -- <files>` + copy back instead of stash.

## Seal gate: none — no commit/push/external action taken (scratch backups only in the session scratchpad).
