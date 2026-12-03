# Cover letters linked to applications

- Status: verified — verified by evidence/verifier/2026-12-04/cover-letter-seal.md
- Source: feature request
- Issues: #513
- Anchors: `src/candidate_profile/BaseController.ts`, `src/candidate_profile/BaseService.ts`, `src/candidate_profile/application/application.service.ts`, `src/candidate_profile/profile/profile.validate.ts`, `src/models/part/index.ts`, `src/config/joi.config.ts`, `src/types/base.type.ts`, `src/models/index.ts`, `src/candidate/candidate.service.ts`, `src/routers/api/v1/index.ts`, `src/routers/api/v1/reference.route.ts`, `src/candidate_me/index.ts`, `src/services/createPDF.ts`, `src/services/createPDF.ats.ts`, `src/services/createDocx.ts`, `src/config/swagger.config.ts`, `.claude/rules/api.md`, `.claude/rules/models.md`
- Last verified: 78590e2

## Goal
A candidate writes cover letters (in Vietnamese and/or English), can tie
each one to a job application they track, and downloads a letter on its
own as PDF, Word or JSON from the CV export route.

## Behavior
### CRUD
1. New section `cover_letter` (`src/candidate_profile/cover_letter/`
   controller + service + validate, on `createCrudController` /
   `createCrudService`), mounted at `/api/v1/cover-letter` behind
   `verifyToken` (multi-word path in kebab-case, like
   `/general-information`). Same CRUD contract as `cv-section-crud`
   rules 1–6: `GET /`, `POST /create`, `PUT /update`,
   `DELETE /delete/:id` (soft delete), `POST /restore/:id`;
   `candidateId` always the caller's. The owner's CRUD responses return
   `body` with both languages.
2. Fields:
   - `title`: label shown in the list only (never rendered in the
     exported letter). Required string, trimmed, 1–100 chars, else 400
     with `details[].field = "title"`.
   - `body`: `{ vi, en }` stored with `localizedTextSchema`. Each
     language ≤ 5000 chars, else 400 at `body.vi` / `body.en`. At least
     one language must have text after trimming; both empty / missing /
     whitespace-only → 400 at `body`.
   - `applicationId`: optional, see rule 3.
3. `applicationId` follows the `profileId` rule on applications
   (`job-applications` rule 3): absent → unchanged on update; `null` or
   `''` → stored `null` (unlinked); a 24-hex id must be a non-deleted
   application of the caller, else 400 with
   `details[].field = "applicationId"` (new i18n key, vi + en, like
   `application.profileNotFound`). An application soft-deleted later →
   the letter keeps the id, no cascade. Several letters may point at the
   same application.
4. Cover letters never appear on the public profile, public PDF, share
   links, ATS check or CV tailor (the public aggregation in
   `candidate_me/index.ts` lists sections explicitly; cover letters are
   not added to it).
5. Account self-delete hard-deletes the caller's cover letters with the
   other CV sections (`CV_SECTION_MODELS`).

### Export (`GET /api/v1/download-pdf?coverLetter=<id>`)
6. With `coverLetter` present, the response is the letter alone; the CV
   is never included and `?profile=` and `?template=` are ignored.
   Without `coverLetter`, export is exactly as today (`cv-export`).
7. Id checks, in this order:
   - not a single 24-hex string (incl. `?coverLetter=` empty, repeated,
     or containing `$`) → 400 with `details[].field = "coverLetter"`;
   - unknown, soft-deleted, or another candidate's letter → 404 (one
     message for all three, so a foreign id can't be told from a missing
     one).
   It never falls back to exporting the CV.
8. Letter content, one layout for every format:
   - header: the candidate's name and contact details (the same contact
     set the ATS header shows: email, phone, address, and the
     GitHub/LinkedIn/website links when set; empty ones left out),
     today's date (server clock), and — when the letter has an
     `applicationId` pointing at a non-deleted application of the caller
     — that application's `company` and `position`; otherwise no
     company/position line;
   - then `body` resolved to `?lang=` (`en` → English, anything else →
     Vietnamese), falling back to the other language when the chosen one
     is empty (`cv-export` rule 3). Line breaks in `body` are kept as
     paragraph/line breaks.
   - `title` is not shown.
9. `?format=json` → 200 envelope `{ success, message, data }`, `data` =
   the resolved letter: `{ fullName, contact: { email, phone, address,
   github, linkedin, website }, date, company, position, body }` with
   `company`/`position` `null` when there is no live linked application,
   and `body` a plain string in the resolved language.
   `?format=docx` → `.docx` attachment. Any other `format` (incl.
   missing) → PDF, rendered with Puppeteer and only streamed, never
   written to disk; the browser is closed even on failure (`cv-export`
   rules 8–9).
10. Attachment filename (pdf/docx): slugified
    `<fullName>_Cover_Letter_<VI|EN>.<ext>`; never contains the email.
11. The letter renderer holds the 10 invariants of
    `doctrine/standards/pdf-export-standard.md` (hub `CLAUDE.md` project
    extension) where they apply: no `letter-spacing` on text, no
    un-awaited network fonts, i18n-driven labels, `body` free text
    HTML-escaped/sanitized, no DOB/gender/photo, single column, real
    PDF Title/Author metadata, no PII in on-disk paths. The evidence note
    names any invariant that doesn't apply (e.g. `MM/YYYY` dates: the
    letter date is a full day date).

### Docs
12. Swagger: a `CoverLetter` schema in `src/config/swagger.config.ts`,
    path blocks in the new route file, and the `coverLetter` query
    parameter on `/api/v1/download-pdf` (noting `template`/`profile` are
    ignored with it). `.claude/rules/api.md` lists `cover-letter` with
    the CRUD sections and the export parameter; `.claude/rules/models.md`
    gets a `CoverLetter` row (`candidateId, title, body, applicationId,
    deletedAt`).

## Acceptance criteria
- `npm test` passes and includes new tests under
  `src/__tests__/candidate_profile/` for cover-letter validate + service
  (shape like `application.service.test.ts`), covering: `title` `""` →
  400 at `title`, 101 chars → 400; `body` `{ vi: "", en: "  " }` → 400
  at `body`; `body.en` 5001 chars → 400 at `body.en`, 5000 → OK;
  `{ vi: "x", en: "" }` → OK; `applicationId` of another candidate or
  soft-deleted → `BadRequestError`; `''` → stored `null`; absent on
  update → unchanged.
- An export test (in `src/__tests__/candidate_me/index.test.ts` or a new
  file under `src/__tests__/`) passes and covers: `coverLetter=abc` →
  400 at `coverLetter`; unknown 24-hex id, soft-deleted own letter, and
  another candidate's letter → 404 each; `format=json` with a letter
  linked to an application → `data.company`/`data.position` equal that
  application's, `data.body` = the `?lang=` text; with `lang=en` and
  `body.en` empty → `data.body` = `body.vi`; letter without
  `applicationId` → `company`/`position` `null`; `template=ats` and
  `profile=<id>` change nothing in the json.
- `GET /api/v1/download-pdf?format=docx&coverLetter=<own id>` →
  `Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document`,
  `Content-Disposition` filename matches `*_Cover_Letter_VI.docx`.
- `GET /api/v1/download-pdf?coverLetter=<own id>&lang=en` → 200
  `application/pdf`, filename `*_Cover_Letter_EN.pdf`; the PDF's
  extracted text (`pdf-parse`) contains the candidate's name, the body's
  English text, and the linked application's company — and not the CV's
  section headings.
- `POST /api/v1/cover-letter/create` without auth → HTTP 401; with
  another candidate's application id → HTTP 400,
  `details[0].field = "applicationId"`.
- `DELETE /api/v1/cover-letter/delete/<id>` → 200, then
  `GET /api/v1/cover-letter` no longer lists it; `POST /restore/<id>` →
  200 and it is listed again. `PUT /update` with another candidate's
  letter `_id` → HTTP 403.
- `GET /api/me/<slug>` response has no cover-letter data.
- `npx jest src/__tests__/candidate_me/index.test.ts src/__tests__/services/createPDF.test.ts src/__tests__/services/createDocx.test.ts`
  passes: exports without `coverLetter` unchanged.
- `npm run build` exits 0; `npm run lint` count ≤ baseline with none in
  changed files.
- `/api-docs` JSON contains path `/api/v1/cover-letter/create`,
  `components.schemas.CoverLetter`, and a `coverLetter` parameter on
  `/api/v1/download-pdf`.

## Edge cases
- Letter with `body.en` empty, exported with `?lang=en` → Vietnamese
  text.
- Linked application soft-deleted (or link to it nulled) → letter still
  listed and exportable; export has no company/position line;
  `applicationId` stays stored.
- Update body without `applicationId` → link unchanged.
- `?coverLetter=<id>&format=docx&template=ats` → the one letter layout as
  DOCX.
- Body containing `<script>` → rendered as literal text in PDF/DOCX,
  never executed.
- Candidate with no phone/address/links → header shows only what is set.

## Out of scope
- CV + letter in one file; per-template letter styles.
- Adding cover letters to CV profiles (`profile.*Ids`) or to
  public/share-link views.
- Generating or tailoring letter text from a job description.
- Bulk create, reorder, image upload, a custom `cvFileName` for letters.
- Frontend (follow-up issue on datvt243/resume-vuejs-website).

## Open questions
All 4 answered by operator 2026-12-04 (round 2):
1. Letter alone or letter + CV? → **Answer:** (a) letter alone; CV not included. → rule 6.
2. Fields, export header, body rules? → **Answer:** `title` (list label only) + localized `body` + optional `applicationId`; header = name + contact details, today's date, company/position from the linked application when there is one; `body` text in at least one language, max 5000 chars per language. → rules 2, 8.
3. Bad `coverLetter` id? → **Answer:** unknown / soft-deleted / foreign → 404; malformed → 400; never falls back to the CV. → rule 7.
4. Formats/templates? → **Answer:** pdf | docx | json, one letter layout, `template` ignored; json returns the resolved letter data. → rule 9.

Analyst choices filling details the answers left open (not operator
decisions; change on review): `title` 1–100 trimmed and required (same
as profile `name`); "contact details" = the ATS header's contact set;
a soft-deleted linked application gives no company/position line;
whitespace-only counts as empty for the at-least-one-language rule;
the json `data` shape in rule 9; the filename in rule 10; `?profile=`
also ignored with `coverLetter`.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-04 | Draft spec, 4 open questions | issue #513, see `evidence/analyst/2026-12-04/cover-letter-spec.md` | - |
| 2026-12-04 | Round 2: operator answered Q1–Q4; export, fields and id rules finished | operator answers, same evidence note | - |
