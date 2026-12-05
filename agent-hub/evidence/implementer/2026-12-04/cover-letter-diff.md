# 2026-12-04 - cover-letter (diff)
Worker: implementer · Version: 0.1.0 · Node: `cover-letter` (haven/diagrams/dev-loop.prime-mermaid.md) · Task: `/todo "fix #513"` → issue #513 "feat(cv): cover letter section linked to applications"
Status: sealed_pending_verifier · Plan: `evidence/implementer/2026-12-04/cover-letter-plan.md` · Branch: `feature/513-cover-letter-section`

## Hub bytes before: 102002

## Feature doc: doctrine/features/cover-letter.md
Not edited. One refinement within rule 8 ("today's date (server clock)"): the clock is still the server's, but the day is taken in `Asia/Ho_Chi_Minh` (`VISIT_STATS_DEFAULT_TZ`, the app's default zone) because the host runs on UTC — see `## Review` finding 1. Not a contradiction of the doc; flagged to the operator in the report.

## Prior fixes
n/a — feat task.

## Diff
| File | Why |
|---|---|
| `src/models/coverLetter.model.ts` (new) | `title`, `body` (`localizedTextSchema`), `applicationId` (ref application, default null), `candidateId`, `deletedAt`; `{candidateId, deletedAt}` index like siblings — rule 2/3 |
| `src/candidate_profile/cover_letter/coverLetter.validate.ts` (new) | title 1–100 trimmed required; body `{vi,en}` ≤ 5000 each, ≥ 1 non-blank via custom → `any.required` at `body`; applicationId 24-hex/null/'' — rule 2 |
| `src/candidate_profile/cover_letter/coverLetter.service.ts` (new) | `createCrudService` + `checkApplicationLink` (mirror of `checkProfileLink`, throws `ValidationError` at `applicationId`) — rule 3; `handlerGetExport` (400 malformed at `coverLetter`, one 404 for unknown/deleted/foreign, resolves name/contact/date/company/position/body with lang fallback; application lookup via `idQuerySafe`) — rules 7–9 |
| `src/candidate_profile/cover_letter/coverLetter.controller.ts` (new) | `createCrudController` — rule 1 |
| `src/routers/api/v1/coverLetter.route.ts` (new) | GET / , POST /create, PUT /update, DELETE /delete/:id, POST /restore/:id + swagger blocks — rules 1, 12 |
| `src/routers/api/v1/index.ts` | mount `/cover-letter` behind `verifyToken`; `coverLetter` query param in the download-pdf swagger — rules 1, 12 |
| `src/types/base.type.ts`, `src/candidate_profile/BaseController.ts`, `src/models/index.ts` | `COVER_LETTER = 'coverLetters'` + `modelObject` entry + export, so base list/delete/restore work — rule 1 |
| `src/candidate/candidate.service.ts` | `CoverLetter` in `CV_SECTION_MODELS` (account delete cascade) — rule 5 |
| `src/candidate_me/index.ts` | `fnExportPDF`: `coverLetter` present → letter-only branch (json envelope / docx / pdf) before any CV aggregation; `template`/`profile` never read there — rule 6 |
| `src/services/createCoverLetter.ts` (new) | one letter layout: HTML (escaped body, `<br>`/`<p>` breaks, i18n `<title>`, `<html lang>`), DOCX, filename `<fullName>_Cover_Letter_<VI|EN>`, PDF via shared print + `applyPdfMetadata`, buffer only — rules 8–11 |
| `src/services/createPDF.ats.ts` | export `escapeHtml`/`buildContactLine`/`slugifyFilename`; extract Puppeteer print into `printHtmlToPdf` (ATS render path unchanged, same args/finally-close) — reuse for rule 11 |
| `src/config/joi.config.ts` | `_id` annotated `Joi.StringSchema` (was `any` from `Joi.extend`) — removes the `no-unsafe-assignment` the new validate file (and every sibling validate file) got from `_id`; runtime unchanged |
| `src/config/swagger.config.ts` | `CoverLetter` schema — rule 12 |
| `src/locales/{vi,en}.ts` | `coverLetter.{applicationNotFound,invalidId,notFound,exportSuccess,documentTitle}`, field labels `title/body/applicationId` |
| `.claude/rules/api.md`, `.claude/rules/models.md` | section row/paragraph + export param; `CoverLetter` model row — rule 12 |
| `src/__tests__/candidate/candidate.service.test.ts` | models mock + cascade key list gain `CoverLetter` (cascade now covers it) |
| tests (new) | `src/__tests__/candidate_profile/coverLetter.validate.test.ts`, `coverLetter.service.test.ts` (mongodb-memory-server), `src/__tests__/integration/coverLetter.http.test.ts` (supertest + memory Mongo, real-Chrome PDF case skipped under `CI_NO_CHROME`), `src/__tests__/services/createCoverLetter.test.ts` |

## Command
- Test: `npm test` (doctrine/MEMORY.md, verbatim)
- Typecheck: inside Build — `npm run build` (doctrine/MEMORY.md)
- Lint: `npm run lint` (baseline ≤ 274, none in changed files)
- Focused: `npx jest src/__tests__/candidate_me/index.test.ts src/__tests__/services/createPDF.test.ts src/__tests__/services/createDocx.test.ts src/__tests__/services/createPDF.ats.test.ts src/__tests__/services/atsPdfIntegration.test.ts`
- Focused: `npx jest src/__tests__/integration/coverLetter.http.test.ts` (verbose)
- OpenAPI: one-off supertest GET `/api-docs.json` (scratch test file, deleted after)

## Output
Final run (after every review fix):
```
Test Suites: 84 passed, 84 total
Tests:       941 passed, 941 total
```
```
> resume-nodejs-api@2.11.0 copy
> cp -R ./src/public ./dist/

build exit: 0
```
```
✖ 259 problems (259 errors, 0 warnings)
```
Lint per changed file, staging (`git stash`) vs this diff — identical; every new file 0:
```
BEFORE
5 .../src/__tests__/candidate/candidate.service.test.ts
28 .../src/candidate_me/index.ts
31 .../src/candidate_profile/BaseController.ts
6 .../src/config/joi.config.ts
AFTER
5 .../src/__tests__/candidate/candidate.service.test.ts
28 .../src/candidate_me/index.ts
31 .../src/candidate_profile/BaseController.ts
6 .../src/config/joi.config.ts
```
(changed files not listed = 0 before and after: candidate.service.ts, swagger.config.ts, locales, models/index.ts, v1/index.ts, createPDF.ats.ts, base.type.ts). `npx eslint src/candidate_profile/cover_letter` after last fix → `LINT-OK`; new test/service files → `LINT-OK`.

Export regressions:
```
PASS src/__tests__/services/createPDF.test.ts
PASS src/__tests__/services/createPDF.ats.test.ts
PASS src/__tests__/services/createDocx.test.ts
PASS src/__tests__/candidate_me/index.test.ts
PASS src/__tests__/services/atsPdfIntegration.test.ts (5.165 s)
Test Suites: 5 passed, 5 total
Tests:       137 passed, 137 total
```
Integration (real Chrome ran; `CI_NO_CHROME` unset):
```
  /api/v1/cover-letter CRUD
    ✓ answers 401 without auth (162 ms)
    ✓ rejects another candidate's application with 400 at applicationId (1044 ms)
    ✓ creates, lists both languages, soft-deletes and restores (485 ms)
    ✓ answers 403 when updating another candidate's letter (924 ms)
    ✓ never shows cover letters on the public profile (470 ms)
  GET /api/v1/download-pdf?coverLetter=
    ✓ answers 400 at coverLetter for a malformed id (464 ms)
    ✓ answers 404 for an unknown, soft-deleted own, or another candidate's letter (929 ms)
    ✓ returns the resolved letter as json; template/profile change nothing (467 ms)
    ✓ falls back to vi when body.en is empty; no link → null company/position (462 ms)
    ✓ exports a .docx attachment named *_Cover_Letter_VI.docx (498 ms)
    ✓ exports the letter alone as a PDF (name, English body, linked company — no CV headings) (1188 ms)
```
Validate + service + renderer (after review fixes): `Tests:       29 passed, 29 total`; after the `applicationId` typing fix: `npx jest src/__tests__/candidate_profile/coverLetter src/__tests__/integration/coverLetter.http.test.ts` → `Tests:       36 passed, 36 total`.

OpenAPI JSON:
```
{"path":["/api/v1/cover-letter","/api/v1/cover-letter/create","/api/v1/cover-letter/update","/api/v1/cover-letter/delete/{id}","/api/v1/cover-letter/restore/{id}"],"schema":true,"param":["token","lang","format","template","profile","coverLetter"]}
```

## Acceptance
| Criterion (doctrine/features/cover-letter.md) | Evidence |
|---|---|
| `npm test` passes + validate/service tests under `src/__tests__/candidate_profile/` (title ""/101 → 400 at title; body `{vi:"",en:"  "}` → 400 at body; en 5001 → body.en, 5000 OK; `{vi:"x",en:""}` OK; foreign/soft-deleted applicationId → error; '' → null; absent on update → unchanged) | `Tests: 941 passed, 941 total`; `coverLetter.validate.test.ts` (title `''`/`'   '`/101, 100 OK; body cases incl. `{vi:'',en:'  '}`, 5000/5001 both languages; one-language OK) and `coverLetter.service.test.ts` (another candidate / soft-deleted / unknown → `ValidationError` with `field: 'applicationId'`, nothing stored; `''` → null; update without applicationId keeps link, null unlinks) |
| Export test: `coverLetter=abc` → 400 at coverLetter; unknown/soft-deleted/foreign → 404; json linked company/position + lang body; en empty → vi; no link → nulls; template=ats & profile change nothing | integration ✓ lines "answers 400 at coverLetter…", "answers 404 for an unknown, soft-deleted own, or another candidate's letter", "returns the resolved letter as json; template/profile change nothing", "falls back to vi when body.en is empty; no link → null company/position" |
| docx: content-type + `*_Cover_Letter_VI.docx` | ✓ "exports a .docx attachment named *_Cover_Letter_VI.docx" (asserts `attachment; filename="Dat_Vo_Cover_Letter_VI.docx"`, also with `template=ats`) |
| pdf `lang=en`: 200 application/pdf, `*_Cover_Letter_EN.pdf`, pdf-parse text has name + English body + company, no CV headings | ✓ "exports the letter alone as a PDF…" (extracted text contains `Dat Vo`, `Dear hiring team`, `Acme Corp`, literal `<script>x</script>`; not `/EXPERIENCE|EDUCATION|SKILLS/`; PDF Title `Dat Vo - Cover Letter`) |
| create without auth → 401; foreign applicationId → 400 `details[0].field = "applicationId"` | ✓ "answers 401 without auth", ✓ "rejects another candidate's application with 400 at applicationId" |
| delete → 200 & gone from list; restore → 200 & listed; update foreign `_id` → 403 | ✓ "creates, lists both languages, soft-deletes and restores", ✓ "answers 403 when updating another candidate's letter" |
| `GET /api/me/<slug>` has no cover-letter data | ✓ "never shows cover letters on the public profile" (200, body has no letter text / `coverLetter`) |
| `npx jest candidate_me/index + createPDF + createDocx` passes (exports without coverLetter unchanged) | `Tests: 137 passed, 137 total` (also ran createPDF.ats + atsPdfIntegration because `printHtmlToPdf` was extracted) |
| `npm run build` exit 0; lint ≤ baseline, none in changed files | `build exit: 0`; `✖ 259 problems` (≤ 274); per-file BEFORE/AFTER identical, new files 0 |
| `/api-docs` JSON: `/api/v1/cover-letter/create`, `components.schemas.CoverLetter`, `coverLetter` param on download-pdf | OpenAPI JSON line above |
| Account delete cascades letters (rule 5) | `candidate.service.test.ts` cascade test now iterates `CoverLetter` too (suite green in the 941) |
| pdf-export-standard.md 10 invariants (hub CLAUDE.md project extension) | 1 no letter-spacing: renderer test asserts the only `letter-spacing` is `normal`; 2 fonts: system stack, `printHtmlToPdf` awaits `document.fonts.ready`; 3 i18n: `<html lang>`, `<title>` and PDF Title from `coverLetter.documentTitle` (vi `Thư xin việc` / en `Cover Letter`, renderer test), date via `toLocaleDateString` per lang, no other labels; 4 `MM/YYYY`: **n/a** — the letter date is a full day date (spec rule 11), no date ranges; 5 per-item lists: **n/a** — no list fields; 6 sanitized free text: body escaped (`escapeHtml`) not injected as HTML — unit test + extracted PDF text shows literal `<script>x</script>`; 7 no DOB/gender/photo: only name/email/phone/address/social links read (`handlerGetExport`); 8 single column: one-column layout; 9 metadata: `applyPdfMetadata` Title/Author/Subject/Creator/Language, Title asserted in the PDF test; 10 no PII on disk: buffer only, no `PERSIST_EXPORTED_PDF` path, filename built from name never email (`coverLetterFilename` test) |
| comments per code-comments.md | Added comments are WHY-only, no `(#N)` refs: model (`List label only…`, `Kept (not nulled)…`), validate (`At least one language…`, `null or '' unlinks…`), service JSDoc on `checkApplicationLink`/`handlerGetExport`/`today` (UTC-host reason), `// Whitespace-only counts as empty…` (`coverLetter.service.ts:107`), `// A deleted (or since-unlinked) application just drops the company/position line.` (`:84`, above `appQuery`); `createCoverLetter.ts` file overview JSDoc + JSDoc on exported helpers; `candidate_me/index.ts` `// ?coverLetter=<id> exports that letter alone…`; `createPDF.ats.ts` JSDoc on `printHtmlToPdf`. `//` single sentences, `/** */` for multi-sentence/exports. Opt-ins: none enabled |

## Supersedes: none
`grep -n "#513" haven/diagrams/dev-loop.prime-mermaid.md` → only the `cover-letter` row.

## Still open: none

## Review
`/code-review medium` (forked skill) on the working-tree diff — 9 findings:
1. Letter date uses host local day (UTC on Render) → a VN morning export is dated the previous day — **fixed**: `today()` formats in `VISIT_STATS_DEFAULT_TZ`; test "dates the letter in Asia/Ho_Chi_Minh, not the host's UTC day" (23:30Z → `2026-12-05`).
2. Application lookup in export skipped QuerySafe (CLAUDE.md NoSQL invariant) — **fixed**: built through `idQuerySafe`; stored id typed `Types.ObjectId | null` (cleared a `no-base-to-string` lint the fix introduced).
3. `buildContactLine` puts social URLs in `<a href>` without a scheme check (`javascript:`) — pre-existing in the ATS CV, reused here → **Noticed, not done**.
4. `handlerUpdate` runs the applicationId check before base ownership → foreign letter + bad link gives 400 not 403 — same order as `application.service`/`project.service` (existing pattern; the 403 contract holds for a valid/absent link, tested) → **Noticed, not done**.
5. Letter branch sits after the candidate `email` check — false positive: `email` is required on every Candidate (register path), same guard the CV export has.
6. `checkApplicationLink` duplicates `checkProfileLink` — cleanup, out of scope → **Noticed, not done**.
7. Regex + `'_id' in safeQuery` double check — false positive: `candidateId` isn't regex-checked, and the key check is the codebase's fail-closed QuerySafe idiom.
8. Relative `./` imports in the new controller — false positive: matches every sibling section controller (`award.controller.ts`, `reference.controller.ts`).
9. Empty name → filename `CV_Cover_Letter_…` — **fixed**: `Cover_Letter_<LANG>` when the name is empty; renderer test asserts it.
Also caught by the pdf-export-standard pass (not the review): `<title>`/PDF Title hardcoded English → **fixed** via `coverLetter.documentTitle` (invariant 3).

## Noticed, not done
- `javascript:`/non-http(s) social URLs become clickable links in both ATS CV and cover letter PDFs (`buildContactLine`, `src/services/createPDF.ats.ts`) — needs a scheme allow-list; separate issue.
- Update with a foreign `_id` and a non-owned `applicationId` answers 400 (link) before 403 (ownership) — shared order in application/project/cover-letter services.
- `checkApplicationLink` / `checkProfileLink` / `checkExperienceLink` could share one `assertOwnedLink` helper.
- Frontend for cover letters (resume-vuejs-website) — out of scope per spec.

## Dead ends
- Typing the body custom validator inline (`.custom((value: LocalizedBody, helpers) => …)`) and as a typed `Joi.CustomValidator` const both left `no-unsafe-assignment` at the schema — root cause was the shared `_id` (`Joi.extend` → `any`), shown by the same error on `reference.validate.ts:11`/`application.validate.ts:10`; fixed at `joi.config.ts` instead.
- First letter-spacing assertion `/letter-spacing:\s*(?!normal)/` matched `letter-spacing: normal` by backtracking `\s*` — test bug, replaced by an exact match list.

## Seal gate
none — no commit/push/delete/external call (left to `/ship`).
