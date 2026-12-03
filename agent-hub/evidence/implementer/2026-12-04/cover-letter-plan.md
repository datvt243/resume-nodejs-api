# 2026-12-04 - cover-letter (plan)
Worker: implementer · Version: 0.1.0 · Node: `cover-letter` (haven/diagrams/dev-loop.prime-mermaid.md) · Task: `/todo "fix #513"` → issue #513 "feat(cv): cover letter section linked to applications" (label `enhancement`; argument read as issue mode for #513)

## Hub bytes before: 102002

## Feature doc: doctrine/features/cover-letter.md
Acceptance criteria = that doc's `## Acceptance criteria` (10 bullets), copied by pointer. Open questions: 4, all answered by the operator (round 2, 2026-12-04); analyst choices listed in the doc, none contradicting an answer.

## Prior fixes
n/a — feat task.

## Acceptance criteria self-check (pick_next step 5)
No ambiguity/underspecification/coverage gap: every bullet names a test location or command (`npm test`, `npx jest <files>`, `npm run build`, `npm run lint`, `/api-docs` JSON) and concrete status codes/fields. Not rewritten.

## Code anchors (grep-confirmed)
- Section: new `src/candidate_profile/cover_letter/coverLetter.{controller,service,validate}.ts`, `src/models/coverLetter.model.ts`, `src/routers/api/v1/coverLetter.route.ts`.
- Registries: `src/types/base.type.ts` `Collections`, `src/candidate_profile/BaseController.ts` `modelObject`, `src/models/index.ts`, `src/candidate/candidate.service.ts` `CV_SECTION_MODELS`, `src/routers/api/v1/index.ts` mount + download-pdf swagger.
- Export: `src/candidate_me/index.ts` `fnExportPDF`; new `src/services/createCoverLetter.ts`; `src/services/createPDF.ats.ts` (escape/contact/slug/print helpers shared).
- Docs: `src/config/swagger.config.ts`, `.claude/rules/api.md`, `.claude/rules/models.md`; i18n `src/locales/{vi,en}.ts`.

## Plan
- Section on `createCrudService`/`createCrudController` like `reference_information`; `applicationId` ownership check mirrors `checkProfileLink` (application.service.ts) but throws `ValidationError` with `details[].field = "applicationId"` (spec rule 3).
- Export branch in `fnExportPDF` before the CV aggregation: `coverLetter` present → `handlerGetExport` (400 malformed / 404 unknown-deleted-foreign) → json envelope | docx | PDF; `template`/`profile` never read on that branch.
- PDF reuses the ATS renderer's Puppeteer print (extracted to `printHtmlToPdf`, ATS output unchanged) + `applyPdfMetadata`; buffer only, never on disk.
- Tests: `src/__tests__/candidate_profile/coverLetter.{validate,service}.test.ts` + `src/__tests__/integration/coverLetter.http.test.ts` (mongodb-memory-server + supertest; PDF case skipped under `CI_NO_CHROME`).
