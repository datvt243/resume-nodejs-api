# analyst spec — cv-tailor (#510)

## Task (verbatim)
Title: feat(ats): build a tailored CV profile from a job description
Body: "Connect the ATS keyword matcher to CV profiles: `POST /api/v1/cv/tailor` with `{ jobDescription }` ranks the candidate's own education/experience/project/certificate entries by keyword coverage (`keywordMatcher.ts`) and returns a suggested id subset; optional `save: true` creates a `Profile` from it.

**Done when:** stateless suggest mode + save mode, ownership enforced via `req.user._id`, tests for ranking and save."

## Doc
`doctrine/features/cv-tailor.md` (new, Status: draft) + INDEX row.
New doc, not an extension: `ats-check` (scores a rendered PDF) and `cv-profiles` (CRUD) are each a distinct feature; tailoring is a new endpoint with its own contract that reuses both. Cross-referenced, neither doc edited.

## Sources read
- haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}
- doctrine/domains/PROJECT.md, doctrine/MEMORY.md, doctrine/features/{INDEX.md,ats-check.md,cv-profiles.md}
- src/services/keywordMatcher.ts, src/routers/api/v1/cv.route.ts, src/routers/api/v1/index.ts
- src/candidate_profile/profile/{profile.service.ts,profile.controller.ts,profile.validate.ts}
- src/candidate_profile/BaseController.ts, BaseService.ts (create path), src/utils/response.ts (`created`)
- src/candidate_me/ats-check.ts, src/models/{profile,education,experience,project,certificate}.model.ts

## Code map
- `src/services/keywordMatcher.ts:36-45` — `extractKeywords(text)`: canonical JD/entry keywords (reuse; per-entry coverage computed off it)
- `src/services/keywordMatcher.ts:47-61` — `matchKeywords`: matched/missing/coverage shape to mirror
- `src/routers/api/v1/cv.route.ts:88` — add `router.post('/tailor', ...)` next to ats-check (+ swagger block like :15-87)
- `src/routers/api/v1/index.ts:37` — `/cv` already behind `verifyToken`; no mount change
- `src/candidate_me/ats-check.ts:25-38` — handler pattern: `req.user._id`, `idQuerySafe`, `handleError`, `t(..., req.lang)`
- `src/candidate_profile/profile/profile.service.ts:22-29` — `SECTION_ID_FIELDS` section→model map
- `src/candidate_profile/profile/profile.service.ts:36-57` — `checkSectionIds` + `handlerCreate` (save mode goes through this)
- `src/candidate_profile/profile/profile.service.ts:81` — `idsOf` query shape (`{ candidateId, deletedAt: null }`)
- `src/candidate_profile/profile/profile.validate.ts:12-24` — profile name rule (1-100, trim)
- `src/candidate_profile/BaseController.ts:242-253` — create returns 201 via `created`
- `src/models/{education:14-18,experience:29-38,project:16-19,certificate:14-16}.model.ts` — text fields (localized = `{vi,en}`)
- Tests: `src/__tests__/services/keywordMatcher.test.ts`, `src/__tests__/candidate_profile/profile.service.test.ts` (mock patterns)

## Questions + answers
Round 1: Q1-Q6 open, each with a recommended default → status `needs_input`.
Round 2 (operator, relayed by coordinator 2026-12-03): accept the recommended default for ALL six, exactly as stated.
- Q1 subset/ties → every entry with coverage > 0, coverage desc, ties startDate desc, no cap (Behavior 5)
- Q2 name → optional `name` 1-100, else `Tailored YYYY-MM-DD` (Behavior 2, 7)
- Q3 entry text → listed free-text fields, vi + en (Behavior 4)
- Q4 empty match + save → 400 VALIDATION_ERROR on jobDescription, no write (Behavior 8)
- Q5 awards/references → copy all non-deleted, unranked (Behavior 7)
- Q6 rate limit → general limiter only (Behavior 1)
Acceptance criteria finalized to assert each answer. Status → `spec_ready`; doc stays `draft` (a feat spec is verified only by its node's SEAL).

## Isolation proof
Spawned blank: got only the issue #510 text, hub/repo paths and branch name from the parent; no implementer reasoning, no prior conversation. Everything else read from files listed above.
