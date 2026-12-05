# Analyst spec — #512 expiring, revocable share links

- Date: 2026-12-04 · HEAD c6d70f1 · branch feature/512-expiring-revocable-share
- Result: round 1 needs_input (8 open questions) → round 2 spec_ready
- Doc: `doctrine/features/profile-share-links.md` (new, Status: draft); INDEX row added

## Task (verbatim)
Title: feat(profile): expiring, revocable share links
"The slug link is permanent and all-or-nothing (`isPublic`). Add per-recruiter share links: `POST /profile/:id/share` → random token with `expiresAt` and a view counter; `DELETE` revokes. `/api/me/...?share=<token>` serves that profile even when the candidate is private; expired/revoked → same 404 as unknown.

**Done when:** create/list/revoke endpoints, public route honours the token, visits record which share link was used, tests incl. expiry + private profile."

## Sources read
haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}; doctrine/domains/PROJECT.md; doctrine/MEMORY.md; doctrine/features/{INDEX,public-profile,profile-visits,cv-profiles}.md; src/routers/api/v1/profile.route.ts; src/routers/api/v1/index.ts (grep); src/routers/index.ts (grep); src/candidate_me/index.ts; src/candidate_me/public-pdf.ts; src/models/{visit,profile,index}.model/ts; src/candidate_profile/profile/profile.controller.ts; src/candidate/candidate.service.ts (grep); src/utils/passwordReset.ts:30-50; .claude/rules/api.md (grep).

## Code map
- `src/routers/api/v1/index.ts:36` — `/profile` mounted behind `verifyToken`; new share routes go in profile.route.ts.
- `src/routers/api/v1/profile.route.ts:1-176` — profile CRUD routes (pattern: swagger block + asyncHandler).
- `src/routers/index.ts:76-233` — public `/api/me` routes (search, `:email`, `:identifier/visit`, `:identifier/download-pdf`).
- `src/candidate_me/index.ts:56-84` — `fnGetAboutMe`, `isPublic === false` → `profileNotFound` (line 78); share bypass goes here.
- `src/candidate_me/index.ts:101-146` — `handlerGetAboutMe`, identifier resolution + `profileId` filter (reuse: pass the link's profileId).
- `src/candidate_me/index.ts:267-298` — `handlerRecordVisit`, private check line 276, dedup 284, `Visit.create` 295.
- `src/candidate_me/index.ts:322-329` — `resolveVisitProfileId` (ownership-check pattern to copy).
- `src/candidate_me/public-pdf.ts:61-86` — public PDF, private check line 77.
- `src/models/visit.model.ts:28-40` — Visit schema (add `shareLinkId`).
- `src/models/profile.model.ts:10-28` — Profile schema; `src/models/index.ts:6-18` model exports.
- `src/candidate/candidate.service.ts:153-154` — account delete cleanup (add share links).
- `src/utils/passwordReset.ts:36-37` — `crypto.randomBytes(32).toString('hex')`, stored raw (precedent for Q4).

## Questions + answers
Round 1: Q1–Q8 asked with options + recommended default (originals: Q1 routes, Q2 expiry input, Q3 label, Q4 token storage, Q5 revoke soft/hard, Q6 view counter meaning, Q7 invalid token on public candidate, Q8 stats breakdown).
Round 2 (2026-12-04): operator replied verbatim "all recommended" → 1a 2a 3a 4a 5a 6a 7a 8a. Recorded in the doc's `## Open questions`; Behavior 2, 5 and Acceptance criteria (validation + public PDF via share) finalized. Doc stays `draft` until the node is SEALED.

## Isolation proof
Fresh analyst subagent: received only the issue text, hub path and doc pointers from /todo; no implementer reasoning, no prior session context. Read-only on src/ (no edits outside doctrine/features/ and evidence/analyst/).
