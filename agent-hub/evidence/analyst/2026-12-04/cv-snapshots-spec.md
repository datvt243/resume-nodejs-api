# Analyst spec — cv-snapshots (#514), round 1

## Task (verbatim)
Title: feat(cv): snapshot history of exported CVs
Body: Record which CV version went to which company: on export (and optionally when an Application is created) store a snapshot of the resolved CV JSON (same data as `format=json`) with template/lang/profileId. `GET /cv/versions` (paged), `GET /cv/versions/:id`, optional diff between two.
**Done when:** snapshots stored per candidate with a retention cap, list/get endpoints, `Application` can reference a snapshot, tests.

## Doc path
`doctrine/features/cv-snapshots.md` (new; Status: draft) + INDEX row.

## Sources read
- haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}
- doctrine/domains/PROJECT.md, doctrine/MEMORY.md, doctrine/features/INDEX.md
- doctrine/features/cv-export.md, cover-letter.md, job-applications.md (rules 1-10)
- src/candidate_me/index.ts, src/models/application.model.ts, src/models/shareLink.model.ts,
  src/candidate_profile/application/application.{service,validate}.ts,
  src/candidate_profile/profile/shareLink.{controller,service}.ts, src/services/index.ts,
  src/candidate/candidate.service.ts, src/routers/api/v1/{index,cv.route}.ts (grep), src/models/index.ts (grep)

## Code map
- `src/candidate_me/index.ts:365-426` — `fnExportPDF`: coverLetter branch 380-389, json 394-398, theme 407, docx 411-414, ats 417-420, classic/modern 422; snapshot hook goes after a successful render.
- `src/candidate_me/index.ts:109-260` — `handlerGetAboutMe`: produces the `data` a snapshot stores (lang + profileId resolved).
- `src/routers/api/v1/index.ts:38` — `/cv` mounted behind verifyToken; `:142` download-pdf (verifyTokenByQuery).
- `src/routers/api/v1/cv.route.ts:89,153` — existing cv routes; add `/versions`, `/versions/:id`.
- `src/models/application.model.ts:12-36` — add `snapshotId` (like `profileId` line 21).
- `src/candidate_profile/application/application.service.ts:31-41` — `checkProfileLink`: copy pattern for `snapshotId`; 94-104 create/update call sites.
- `src/candidate_profile/application/application.validate.ts:21-23` — `profileId` Joi rule to mirror.
- `src/candidate_profile/profile/shareLink.service.ts:33-41` — paged list pattern (sort createdAt/_id desc, listMeta).
- `src/candidate_profile/profile/shareLink.controller.ts:39-48` — page/limit parsing (`parsePositiveInt`, `MAX_PAGE_LIMIT`).
- `src/services/index.ts:98-112` — `MAX_PAGE_LIMIT`, `parsePositiveInt`, `listMeta`.
- `src/candidate/candidate.service.ts:154-156` — account delete cleanup (add snapshot deleteMany).
- `src/models/index.ts:20` — model exports.
- `src/config/swagger.config.ts:300,349` — `Application`/`ShareLink` schemas (add `CvSnapshot`).

## Questions + answers
Round 1, 7 open (Q1 formats, Q2 dedupe, Q3 retention/eviction, Q4 application link mode, Q5 diff, Q6 save-failure behavior, Q7 delete endpoint). No answers yet → needs_input.

## Isolation proof
Spawned blank by the main session with only the issue text, hub/repo paths and branch name; no implementer reasoning or prior analyst output for #514 was provided. All doctrine and code context above was loaded by this spawn itself.

## Round 2 (2026-12-04)
Operator (relayed by coordinator) chose every recommended default: 1(b) PDF+DOCX only; 2(a) skip duplicate of newest; 3(a) N=50, oldest first, live-application-linked snapshots exempt + uncounted; 4(a) client-set `snapshotId`, ownership checked like `profileId`; 5(a) no diff; 6(a) export succeeds, error logged; 7(a) no delete endpoint. Doc rules 1, 4, 5, 6, 10, 11, 13, acceptance, edge cases, out of scope updated; no open questions remain → spec_ready (Status stays draft until SEAL).
