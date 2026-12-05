# Expiring, revocable share links

- Status: verified — verified by evidence/verifier/2026-12-04/profile-share-links-seal.md
- Source: feature request
- Issues: #512
- Anchors: `src/routers/api/v1/profile.route.ts`, `src/routers/index.ts`, `src/candidate_me/index.ts`, `src/candidate_me/public-pdf.ts`, `src/models/visit.model.ts`, `src/models/profile.model.ts`, `src/models/index.ts`, `src/candidate/candidate.service.ts`
- Last verified: c6d70f1
- Related: `public-profile` (rules 3–5, 7 change: private → 404 *unless* a valid share token), `profile-visits` (rule 1: private → 404 *unless* a valid share token; visit stores the share link), `cv-profiles` (a share link belongs to one CV profile)

## Goal
The vanity-slug link is permanent and all-or-nothing (`isPublic`). A
candidate needs to give one recruiter a link to one CV profile that
works even while the candidate is private, stops working at a set date,
can be revoked at any time, and shows how often it was used.

## Behavior
1. **Model.** A new `ShareLink` collection, one document per link:
   `candidateId`, `profileId` (the CV profile it shows), `token` (random,
   `crypto.randomBytes(32)` hex, unique index), `label` (optional
   free text, ≤ 100 chars, e.g. recruiter name), `expiresAt`
   (Date), `viewCount` (number, default 0), `revokedAt` (Date | null, set on
   revoke; the document is never deleted by revoke), timestamps.
2. **Create.** `POST /api/v1/profile/:id/share` (auth, `verifyToken`):
   `:id` must be a 24-hex id of a non-deleted CV profile of the caller,
   else 404 (unknown, foreign, deleted, malformed — same response).
   Body `{ expiresAt?, label? }` validated by Joi: `expiresAt` ISO
   date-time, optional, default now + 30 days, must be in the future and
   ≤ 365 days ahead, else 400 `VALIDATION_ERROR` with `details[].field =
   "expiresAt"`; `label` optional string, trimmed, ≤ 100 chars, else 400 at
   `label`. Token stored raw (same as password-reset/email-verify tokens),
   so the list can show it again. 201 with
   `{ _id, token, label, expiresAt, viewCount: 0, revokedAt: null,
   createdAt }`. `candidateId` always comes from `req.user`, never the body.
3. **List.** `GET /api/v1/profile/:id/share` (auth) → 200, `data: []` of
   that profile's links (same fields as 2), newest first, + list `meta`
   (`page`/`limit` like other lists). Same 404 rule for `:id` as 2.
   Includes expired and revoked links.
4. **Revoke.** `DELETE /api/v1/profile/:id/share/:shareId` (auth) → 200;
   the link stops working immediately. A `:shareId` that isn't a
   link of that profile of the caller → 404. Revoking an already revoked
   link → 200, no change.
5. **Public access.** `GET /api/me/:identifier?share=<token>`: when the
   token matches a link that is not revoked, not expired
   (`expiresAt > now`), whose CV profile is non-deleted, and whose
   candidate is the one `:identifier` resolves to → 200 with exactly the
   payload of `public-profile` rule 3 filtered to that link's CV profile,
   **even if the candidate has `isPublic: false`**. `?profile=` is ignored
   when `share` is given. The same applies to
   `GET /api/me/:identifier/download-pdf?share=<token>` (ATS PDF of that
   filtered data, same template/lang rules as `public-profile` rule 7).
6. **Invalid token.** `share` present but unknown, revoked, expired,
   malformed, belonging to another candidate, or pointing at a deleted CV
   profile → the same 404 `publicProfile.notFound` as an unknown
   identifier — also when the candidate is public (no fallback to the
   normal public view).
7. **Visits.** `POST /api/me/:identifier/visit` accepts the token
   (body `share`); with a valid token (rule 5 conditions) the
   visit is recorded even for a private candidate, with `profileId` = the
   link's CV profile and a new Visit field `shareLinkId` = the link's
   `_id`; without a token `shareLinkId` is `null` and today's behavior is
   unchanged. An invalid token → 404 as rule 6, nothing stored.
   `GET /api/v1/candidate/visits` returns `shareLinkId` on each visit.
8. **View counter.** `viewCount` is incremented by 1 (atomic `$inc`)
   each time a visit is actually stored through that link (a 24h IP dedup
   hit stores nothing and doesn't count).
9. **Cleanup.** Account delete (`candidate.service.ts` handlerDelete)
   also deletes the candidate's share links.
10. Swagger (`/api-docs`) and `.claude/rules/api.md` document the three
    new endpoints and the `share` parameter.

## Acceptance criteria
- A new test file `src/__tests__/candidate_profile/shareLink.test.ts`
  (or as the implementer names it under `src/__tests__/`), run with
  `npx jest <that file>`, passes and asserts:
  - create on own profile → 201 with a 64-hex `token`; on a foreign,
    deleted or malformed profile id → 404, nothing stored;
  - list returns only that profile's links with list `meta`;
  - revoke → the token then gives the same 404 body as
    `GET /api/me/does-not-exist`;
  - a candidate with `isPublic: false`: `GET /api/me/<slug>` → 404, and
    `GET /api/me/<slug>?share=<valid token>` → 200 with only the link's
    CV-profile entries;
  - expiry: with a fixed clock, a link whose `expiresAt` is in the past
    → 404 identical to unknown; one second before → 200;
  - token of candidate A used on candidate B's slug → 404;
  - visit with a valid token on a private candidate → stored with
    `shareLinkId` and `profileId` of the link, `viewCount` = 1; a repeat
    from the same IP within 24h → 200, `viewCount` still 1.
- `npx jest src/__tests__/candidate_me/index.test.ts src/__tests__/candidate_me/public-pdf.test.ts src/__tests__/candidate_profile/profile.service.test.ts` passes (existing behavior without `share` unchanged).
- `npm run build` exits 0; `npm run lint` count ≤ baseline with none in changed files.
- Validation (same test file): create with `expiresAt` in the past or
  more than 365 days ahead → 400 with `details[].field = "expiresAt"`; `label` of
  101 chars → 400 at `label`; no body → 201 with `expiresAt` ≈ now + 30
  days.
- `GET /api/me/<private slug>/download-pdf?share=<valid token>` → 200
  `application/pdf`; with an expired token → 404 identical to unknown.
- `/api-docs` JSON lists `POST`/`GET /api/v1/profile/{id}/share` and `DELETE /api/v1/profile/{id}/share/{shareId}`.

## Edge cases
- `share` with `$`/`javascript:` content → goes through `QuerySafe`,
  treated as unknown → 404, never an unfiltered query.
- CV profile soft-deleted → its links 404; restored → links work again
  if not expired/revoked.
- Candidate turns private after the link is created → link still works
  (that is the point of the feature).
- `expiresAt` exactly now → expired (strict `>`).
- Share token + identifier given as email instead of slug → same rules
  (identifier resolution unchanged).

## Out of scope
- Visit stats breakdown by share link (`/candidate/visits/stats`) — the
  visit list carries `shareLinkId` and each link has `viewCount`.
- Editing a link (label/expiry) after creation; per-link PDF caching changes.
- Email-sending the link to the recruiter; frontend UI.
- Search (`/api/me/search`) — private candidates stay excluded.

## Open questions
None open. Round 1 questions answered by the operator 2026-12-04, round 2: "all recommended".
1. Which routes honour the token? → **(a)** profile GET, public PDF, visit POST (body `share`). → Behavior 5, 7.
2. How is expiry set? → **(a)** optional `expiresAt`, default +30 days, future and ≤ 365 days, else 400 at `expiresAt`. → Behavior 2.
3. Per-recruiter label? → **(a)** optional `label`, trimmed, ≤ 100 chars. → Behavior 1–2.
4. Token storage? → **(a)** raw, list shows it again. → Behavior 1–2.
5. Revoke? → **(a)** soft, `revokedAt`, kept in list. → Behavior 1, 3, 4.
6. View counter counts? → **(a)** stored visits through the link (24h IP dedup applies). → Behavior 8.
7. Invalid token on a public candidate? → **(a)** same 404 as unknown. → Behavior 6.
8. Stats breakdown by link now? → **(a)** no, out of scope. → Out of scope.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-04 | Spec draft from issue #512; 8 open questions | issue #512, see `evidence/analyst/2026-12-04/profile-share-links-spec.md` | - |
| 2026-12-04 | Round 2: all 8 answers = recommended; Behavior + Acceptance finalized; stays draft until SEAL | operator answers, see `evidence/analyst/2026-12-04/profile-share-links-spec.md` | - |
