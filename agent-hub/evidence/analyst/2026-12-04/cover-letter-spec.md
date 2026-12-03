# Analyst spec — cover-letter (#513)

## Task (verbatim)
Title: feat(cv): cover letter section linked to applications
Body: New CV section `cover_letter` under `src/candidate_profile/`, built on `createCrudService`/`BaseController` like the others: localized `{ vi, en }` body (`localizedTextSchema`), optional `applicationId`, soft-delete. Export via `download-pdf?format=pdf|docx&coverLetter=<id>`.
**Done when:** CRUD + export + Swagger/api.md/models.md, tests following the existing section tests.

## Doc path
`doctrine/features/cover-letter.md` (new; no INDEX row matched — cv-section-crud covers the 6 CV list sections, this one is linked to applications and has its own export). INDEX row added, Status draft.

## Sources read
- haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}
- doctrine/domains/PROJECT.md, doctrine/MEMORY.md, doctrine/features/INDEX.md
- doctrine/features/cv-section-crud.md, cv-export.md, job-applications.md
- src/candidate_me/index.ts, src/candidate_profile/application/application.service.ts, src/models/application.model.ts, src/models/part/index.ts, src/config/joi.config.ts, src/candidate_profile/reference_information/*, src/routers/api/v1/{index.ts,reference.route.ts}, src/candidate_profile/BaseController.ts (modelObject), src/candidate/candidate.service.ts (CV_SECTION_MODELS), src/types/base.type.ts, .claude/rules/{api.md,models.md}

## Code map
- `src/candidate_profile/reference_information/` (controller/service/validate) — smallest template for a new section.
- `src/routers/api/v1/reference.route.ts` — route shape (collection injected per route).
- `src/routers/api/v1/index.ts:13-38` — section mounting behind verifyToken; `:40-130` download-pdf swagger block.
- `src/types/base.type.ts:24-33` — `Collections` enum (add cover letters).
- `src/candidate_profile/BaseController.ts:52-62` — `modelObject` lookup (add model).
- `src/models/index.ts:6-19` — model exports.
- `src/candidate/candidate.service.ts:27-37` — `CV_SECTION_MODELS` account-delete cascade.
- `src/candidate_profile/application/application.service.ts:24-41` — `checkProfileLink` ownership pattern to mirror for `applicationId`; `:94-104` create/update wrapping.
- `src/models/part/index.ts:46-52` — `localizedTextSchema`; `src/config/joi.config.ts:62-73` — `localizedTextShape` (not exported; `introduction` uses it).
- `src/candidate_me/index.ts:30-35` resolveLocalizedText; `:39-55` public projection allow-list (cover letters stay out); `:363-411` `fnExportPDF` (format/template branching, where `coverLetter` goes).
- `src/services/createPDF.ts:29`, `src/services/createDocx.ts:242` — existing renderers' entry points.
- `src/config/swagger.config.ts:269-310` — Reference/Application schemas (add CoverLetter).
- `src/locales/{vi,en}.ts:142` — `application.profileNotFound` style for the new key.
- Tests: `src/__tests__/candidate_profile/application.service.test.ts` (shape to follow), `src/__tests__/candidate_me/index.test.ts`.

## Questions + answers
1. Export = letter alone, or letter + CV in one file (and do ?profile=/?template= apply)? — unanswered
2. Fields besides body/applicationId (title, recipient, date); letter header content; body required/max length? — unanswered
3. Invalid/foreign/deleted/malformed `coverLetter` id on export: 404/400 or silent fallback to normal CV? — unanswered
4. `format=json` and `template=modern|ats` with coverLetter: supported or single layout? — unanswered
Round 1 result: needs_input.

### Round 2 — operator answers 2026-12-04 (relayed by coordinator)
1. (a) letter ALONE as its own document; CV not included.
2. Fields `title` (list label only) + localized `body` + optional `applicationId`. Header: candidate name + contact details, today's date, company/position from the linked application when there is one. `body` text in at least one language, max 5000 chars per language.
3. Unknown / soft-deleted / foreign id → 404; malformed → 400; never falls back to the CV.
4. pdf | docx | json, ONE letter layout, `template` ignored; json returns the resolved letter data.
Folded into Behavior 2, 6–10. Remaining details recorded as analyst choices in the doc (title 1–100 like profile `name` in `src/candidate_profile/profile/profile.validate.ts:16`; contact set = ATS header, `src/services/createPDF.ats.ts:279-298`; filename pattern modelled on `cvFilename`, `createPDF.ats.ts:416`). None changes a decided rule → spec_ready.

## Isolation proof
Spawned blank-context as the analyst; received only the issue text, hub/repo paths and the related-doc list from the main session. No implementer reasoning, diff or plan seen; all Behavior derives from the issue, the docs and the code above.
