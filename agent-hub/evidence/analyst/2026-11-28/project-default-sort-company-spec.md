# Analyst spec — #502 project default sort: company before personal

- Date: 2026-11-28 · HEAD `2005465` · branch `feature/502-default-sort-company`
- Status: spec_ready
- Doc: `agent-hub/doctrine/features/cv-section-crud.md` (rules 15b–15c, #502 acceptance + edge cases, changelog row); INDEX row updated

## Task (verbatim)
Title: feat(project): default sort company → personal before startDate for entries without order
Body:
## Problem
The default project sort (list without `?sort`, `api/me`, Download CV, ATS check) is: entries with `order` ascending first, then entries without `order` by `startDate` desc. It has no type step.
The frontend (datvt243/resume-vuejs-website#406, #442) sorts projects as: `order` ascending (missing last) → `type` company before personal (missing `type` = personal) → `startDate` desc. So for projects that were never dragged, Preview / public page differ from Download CV / ATS.
## Expected
For entries without `order`: `type` company first, personal (or missing) after, then `startDate` desc within each group.
Follow-up from datvt243/resume-vuejs-website#406 (operator decision Q17, 2026-11-24).

## Sources read
- `agent-hub/haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}`
- `agent-hub/doctrine/domains/PROJECT.md` (grep sort/order: nothing relevant), `agent-hub/doctrine/MEMORY.md` (test commands), `agent-hub/doctrine/features/INDEX.md`, `agent-hub/doctrine/features/cv-section-crud.md`
- `src/services/index.ts`, `src/candidate_me/index.ts`, `src/candidate_profile/BaseController.ts`, `src/models/project.model.ts`, `src/services/createPDF.ats.ts`, `src/__tests__/services/manualOrder.test.ts`
- Frontend reference (read-only, sibling repo at `41ea24e`): `resume-vuejs-website/src/utilities/sectionOrder.ts`, `sectionOrder.spec.ts`

## Code map
- `src/services/index.ts:70-85` — `MANUALLY_ORDERED_COLLECTIONS` + `byManualOrder` comparator (order asc → startDate desc); the single place the type step lands. Shared by education and project, so the type step must not change education (education has no `type`).
- `src/services/index.ts:155-172` — `baseFindDocument`: `useManualOrder = manualOrder && !sort`, sorts with `byManualOrder` (paged and unpaged branches).
- `src/candidate_profile/BaseController.ts:86` — passes `manualOrder` for `MANUALLY_ORDERED_COLLECTIONS` (owner list).
- `src/candidate_me/index.ts:228-229` — `handlerGetAboutMe` sorts each manually-ordered section with `byManualOrder`; feeds `api/me`, public PDF (`public-pdf.ts:74`), owner export (`index.ts:368`) and ATS check (`ats-check.ts:42`).
- `src/models/project.model.ts:11,21` — `PROJECT_TYPES = ['company','personal']`, default `personal`.
- `src/services/createPDF.ats.ts:150` — startDate sort is experience only; not touched.
- `src/__tests__/services/manualOrder.test.ts:34-57` — existing `byManualOrder` cases; new #502 cases go here.

## Questions + answers
None open. Decisions taken from the issue and its cited reference, not invented:
- Ties between equal `order` values also get the `type` step, because the issue's stated goal is parity with the frontend's `compareProjects` (`byOrder || typeRank || byDate`), which applies it there too. This overrides the #413 analyst choice ("equal order → startDate") for projects only. Rare case (only after a restore). Flag for operator if they want the literal "only entries without order" reading instead.
- Unknown `type` values count as personal (frontend `typeRank`: anything not `company` → 1; enum blocks other values anyway).
- Education keeps rule 15 unchanged (issue scope is projects).

## Isolation proof
Spawned as a fresh analyst subagent with only the issue text, hub path, branch and the hint naming `cv-section-crud.md`. No implementer reasoning, diff or plan was received; the branch was clean at `2005465`. Everything else came from files read above.
