---
paths:
  - "src/models/**"
  - "src/services/**"
  - "src/candidate_profile/**"
---

# Models & service layer

Moved verbatim from root `CLAUDE.md`.

## Models

All models use Mongoose with `timestamps: true` and `candidateId` foreign key (except Candidate). Every CV-section model plus `Application`, `Profile` and `CoverLetter` carries a nullable `deletedAt: Number` for soft-delete/restore (`Visit`, `ShareLink` and `CvSnapshot` do not).

| Model | Key Fields |
|---|---|
| Candidate | email, password, firstName, lastName, gender, marital, birthday, address, phone, introduction, socialMedia, slug (vanity public-profile URL), cvFile ({ originalName, uploadedAt } metadata for the uploaded PDF résumé), cvFileName (download filename for classic/ATS/public PDF + DOCX via `cvFilename()` in `createPDF.ats.ts`; empty → `<fullName>_<headline>_CV`; always suffixed `_VI`/`_EN` per `?lang=` unless it already ends in one), isPublic (default true — gates whether `GET /api/me/:slug-or-email` returns anything), emailVerified (default false, informational only, doesn't gate login), visitDigestEmail (default false, weekly visit digest opt-in), visitDigestSentWeek (server-owned ISO week already mailed) |
| GeneralInformation | candidateId, position/career, professionalSkills[], personalSkills[], foreignLanguages[], workLocation, workForm, salaryDesiredFrom/salaryDesiredTo (Number or null, `To >= From`; a legacy single `salaryDesired` is read as From = To on hydrate and still accepted as input) |
| Experience | candidateId, company, position, startDate, endDate, isCurrent, description, skills[] |
| Education | candidateId, school, major, startDate, endDate, isCurrent, description, order (manual CV position, set only by `PUT /reorder`) |
| Project | candidateId, name, position, description, technology[], startDate, endDate, isWorking, images[], link, type (`company`\|`personal`, default `personal`), experienceId (ref experience; required iff `company`, ownership checked in `project.service.ts`), order (manual CV position, set only by `PUT /reorder`) |
| Certificate | candidateId, name, organization, startDate, endDate, isNoExpiration, link, images[], description |
| Award | candidateId, name, organization, issueDate, link, images[], description |
| Reference | candidateId, fullName, phone, company, position |
| Application | candidateId, company, position, appliedDate, status (`applied`\|`interview`\|`offer`\|`accepted`\|`rejected`; update may only move forward — `accepted` only from `offer`, `accepted`/`rejected` final, else 400), note, jobLink, profileId (CV profile sent; must be the candidate's own non-deleted profile on create/update, else 400; `null`/`''` unlinks; kept if the profile is deleted later), statusHistory (`[{ status, at }]`, server-owned), followUpAt (epoch ms or null), followUpEmail (default false), followUpReminderSentAt (server-owned reminder marker), snapshotId (own CV snapshot sent; nullable, `''` unlinks; protects that snapshot from retention while the application is live) |
| CoverLetter | candidateId, title (list label only), body (`localizedTextSchema`), applicationId (ref application; own non-deleted on create/update, else 400; `null`/`''` unlinks; kept if the application is deleted later), deletedAt |
| Profile | candidateId, name, educationIds[], experienceIds[], projectIds[], certificateIds[], awardIds[], referenceIds[] |
| ShareLink | candidateId, profileId, token (64 hex, unique, stored raw), label (nullable), expiresAt, viewCount, revokedAt (nullable; revoke never deletes) |
| CvSnapshot | candidateId, data (frozen `download-pdf?format=json` payload minus the account-only `ACCOUNT_FIELDS` of `cv-versions.ts` — pre-#528 snapshots still hold them; Mixed, `minimize: false`), template (`classic`\|`modern`\|`ats`, as rendered), format (`pdf`\|`docx`), lang, profileId (applied profile, nullable) — no `deletedAt`, hard-deleted by retention (50) and account delete |
| Visit | candidateId, ip, location, referrer (hostname only, nullable), profileId (owned profile, nullable), shareLinkId (share link used, nullable) (no `_id` override — see comment in `visit.model.ts` on why) |

Free-text fields on several models (e.g. Award/Certificate `description`, GeneralInformation `career`/`careerGoal`, Candidate `introduction`) use `localizedTextSchema` (`{ vi, en }`) resolved per-request by `?lang=`.

**Reusable sub-schemas** (`models/part/index.ts`): `foreignLanguageSchema`, `professionalSkillsSchema`, `personalSkills`, `socialMediaSchema`, `localizedTextSchema`

## Service layer pattern

`services/index.ts` exposes base DB operations used by all feature services:

- `baseFindDocument(props)` — query with NoSQL injection guard; optional `page`/`limit`/`sort`
- `baseCreateDocument(props)` — create with Mongoose validation + optional `hookAfterSave`/`hookHasErrors`
- `baseUpdateDocument(props)` — update with validation
- `basePatchDocument(props)` — partial update
- `baseDeleteDocument(props)` — soft-delete (`deletedAt`) with ownership check
- `baseRestoreDocument(props)` — clears `deletedAt`, same ownership check

`candidate_profile/BaseService.ts` (`createCrudService()`) wraps these into a
`{ handlerGet, handlerCreate, handlerUpdate, handlerDelete, ... }` factory used
by every CV-section service. `BaseController.ts` wraps `baseGetAll()`,
`baseDelete()`, `baseRestore()`, and `baseUploadImages()` (ownership-checked
image attachment) shared across all CV section controllers.
