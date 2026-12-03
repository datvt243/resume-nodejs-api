# 2026-12-04 - profile-share-links (plan)
Worker: implementer · Version: 0.1.0 · Node: `profile-share-links` (haven/diagrams/dev-loop.prime-mermaid.md) · Task: `/todo "fix #512"` → issue #512 "feat(profile): expiring, revocable share links"

## Hub bytes before: 102048

## Feature doc: doctrine/features/profile-share-links.md
Acceptance criteria = that doc's `## Acceptance criteria` (8 bullets), copied by pointer. Open questions: none (operator "all recommended", round 2).

## Prior fixes
n/a — feat task.

## Acceptance criteria self-check (pick_next step 5)
No ambiguity/underspecification/coverage gap found: every bullet names a test file or command (`npx jest ...`, `npm run build`, `npm run lint`) and concrete status codes/fields. Not rewritten.

## Code anchors (grep-confirmed)
- `src/routers/api/v1/profile.route.ts` — new 3 routes + swagger.
- `src/candidate_me/index.ts` `fnGetAboutMe` (private check l.78), `handlerRecordVisit` (l.267-298).
- `src/candidate_me/public-pdf.ts` `fnDownloadPublicPdf` (private check l.77).
- `src/models/visit.model.ts` (+`shareLinkId`), `src/models/index.ts` (+`ShareLink`), new `src/models/shareLink.model.ts`.
- `src/candidate/candidate.service.ts` `handlerDelete` l.153-154 (+ShareLink cleanup).
- `src/utils/querySafe.ts` (token lookup through QuerySafe).
- `src/locales/{en,vi}.ts` messages + field labels; `.claude/rules/api.md`.

## Plan
- New `src/candidate_profile/profile/shareLink.{service,controller,validate}.ts` (create/list/revoke + `findActiveShareLink`); lookup module has no dependency on `candidate_me/index` (avoids a cycle and keeps `public-pdf.test.ts`'s module mock valid).
- Public routes: `share` present → active link required + link's candidate must be the resolved one, else `profileNotFound`; link's profileId replaces `?profile=`; `isPublic` check skipped only on a valid link.
- Visit: valid link → stored with `shareLinkId` + link's profileId, then `$inc viewCount`; dedup hit stores/counts nothing.
- Tests: new `src/__tests__/integration/shareLink.http.test.ts` (mongodb-memory-server + supertest, same pattern as `application.http.test.ts`).
