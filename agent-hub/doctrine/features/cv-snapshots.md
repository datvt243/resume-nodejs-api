# CV snapshot history (which CV went where)

- Status: verified — verified by evidence/verifier/2026-12-04/cv-snapshots-seal.md; #528 additions (rules 15–18) verified by evidence/verifier/2026-12-05/cv-snapshot-account-fields-seal.md
- Source: feature request
- Issues: #514, #528
- Anchors: `src/candidate_me/index.ts`, `src/candidate_me/cv-versions.ts`, `src/models/cvSnapshot.model.ts`, `src/routers/api/v1/index.ts`, `src/routers/api/v1/cv.route.ts`, `src/models/application.model.ts`, `src/models/index.ts`, `src/candidate_profile/application/application.service.ts`, `src/candidate_profile/application/application.validate.ts`, `src/candidate_profile/profile/shareLink.service.ts`, `src/candidate_profile/profile/shareLink.controller.ts`, `src/services/index.ts`, `src/candidate/candidate.service.ts`, `src/config/swagger.config.ts`, `.claude/rules/api.md`, `.claude/rules/models.md`
- Last verified: ab96309

## Goal
A candidate sends different CV versions to different companies. Each
time they export their CV the server keeps a frozen copy of exactly what
went out, so later they can list those versions, open one, and see which
one an application was sent with — even after the live CV has changed.

## Behavior
### Recording a snapshot
1. A successful owner CV export via `GET /api/v1/download-pdf` (no
   `coverLetter` param) stores one snapshot for the caller only when
   the response is a PDF or DOCX file; `?format=json` never stores one. Cover-letter exports, the public PDF (`/api/me/...`),
   share-link views, ATS check and CV tailor never store a snapshot.
2. A snapshot holds: `candidateId` (always `req.user._id`), `data` = the
   exact object `?format=json` would return as `data` for the same
   `lang`/`profile` (resolved to one language, `profile` filter applied),
   `template` (the resolved value actually used: `classic` | `modern` |
   `ats`; for DOCX `ats` resolves to `classic`, `cv-export` rule 5),
   `format` (`pdf` | `docx`), `lang` (`vi` | `en`), `profileId`
   (the profile actually applied — `null` when `?profile=` was missing or
   fell back to unfiltered per `cv-export` rule 2), `createdAt`.
3. Snapshot data is frozen: later edits/deletes of CV sections or the
   profile never change a stored snapshot.
4. Saving the snapshot never changes the export response (same status,
   headers, body as today). If saving fails, the export still succeeds
   and the failure is logged.
5. Duplicates: when the new snapshot's `data`, `template`, `lang` and
   `profileId` equal the caller's newest snapshot, no new one is stored.
6. Retention: at most N = 50 snapshots per candidate (not counting
   exempt ones, below); when a
   new one would exceed N, the oldest are hard-deleted until N remain.
   Snapshots referenced by a non-deleted application are never evicted
   and don't count toward N. An application
   soft-deleted later makes its snapshot evictable again.

### Reading snapshots (`/api/v1/cv/versions`, behind `verifyToken`)
7. `GET /api/v1/cv/versions` → the caller's snapshots, newest first
   (`createdAt` desc, `_id` desc tie-break), paged with `?page=`/`?limit=`
   like share links (`limit` default and cap `MAX_PAGE_LIMIT` = 100,
   invalid → defaults). Response `{ success, message, data: [], meta:
   { page, limit, total, totalPages } }`. List items carry metadata only
   — `_id, template, format, lang, profileId, createdAt`; `data` is
   omitted from list items.
8. `GET /api/v1/cv/versions/:id` → 200 with the full snapshot (metadata
   + `data`). A malformed id, an unknown id, or another candidate's
   snapshot → 404, one message for all (a foreign id can't be told from
   a missing one).
9. Only the owner ever sees a snapshot; candidate id always comes from
   the token, never from query/body/params. Lookups go through
   `QuerySafe`.
10. No diff endpoint.

### Linking an application
11. `Application` gets an optional `snapshotId`, set by the client on
    create/update (never auto-created by the server), following the
    `profileId` rule (`job-applications` rule 3): absent → unchanged on
    update; `null`/`''` → stored `null`; a 24-hex id must be a snapshot
    of the caller, else 400 with `details[].field = "snapshotId"` (new
    i18n key, vi + en). Several applications may point at one snapshot.
12. The application list/get returns `snapshotId` as stored (not
    populated).

### Lifecycle
13. Account self-delete hard-deletes the caller's snapshots (like
    `ShareLink`/`Visit` in `candidate.service.ts`). No candidate-facing
    delete endpoint.

### Docs
14. Swagger: a `CvSnapshot` schema (+ `snapshotId` on `Application`) in
    `src/config/swagger.config.ts`, path blocks for both endpoints in
    `cv.route.ts`, and a note on `/api/v1/download-pdf` that an export
    records a snapshot. `.claude/rules/api.md` lists the endpoints;
    `.claude/rules/models.md` gets a `CvSnapshot` row and `snapshotId` on
    `Application`.

### Account-only fields (#528, draft — operator answers 2026-12-05)
15. Account-only fields are never part of a snapshot: `visitDigestSentWeek`,
    `visitDigestEmail`, `emailVerified`, `isPublic`, `slug`, `cvFile`,
    `deletedAt` (top-level keys of `data`). Everything else in `data`
    stays as `?format=json` returns it — notably name, contact,
    `introduction`, `socialMedia`, `cvFileName`, `generalInformation` and
    every section array (also `birthday`, `gender`, `marital`, `_id` —
    only the 7 named fields are excluded, Q2). They are removed from the
    stored `data` and ignored by the duplicate check (Q1).
16. Duplicate check (rule 5) compares `data` with those fields left out
    on both sides (new and newest stored), so a change only to one of them followed by an export of an
    otherwise unchanged CV stores no new snapshot.
17. `GET /api/v1/download-pdf?format=json` output is unchanged — it still
    returns those fields; the exclusion applies only to the snapshot.
18. A newly stored snapshot's `data` has none of those keys, so
    `GET /api/v1/cv/versions/:id` returns none for it. Snapshots stored
    before this change are left as-is (no migration) and still return
    them (Q3).

## Acceptance criteria
- `npm test` passes and includes new tests under `src/__tests__/`
  (snapshot service + export hook) covering:
  - PDF and DOCX export each store exactly one snapshot
    whose `data` deep-equals the `?format=json` `data` for the same
    `lang`/`profile`, with the resolved `template`, `lang`, `profileId`;
  - `?profile=<foreign or malformed id>` → snapshot `profileId` `null`;
  - `?format=docx&template=ats` → snapshot `template` `classic`;
  - `?coverLetter=<id>` export → no snapshot stored;
  - `?format=json` export → no snapshot stored;
  - identical consecutive export → still one snapshot; changing only
    `lang` → a second one;
  - with N+1 exports of differing data → N snapshots remain, the oldest
    gone; a snapshot linked from a live application survives eviction
    and is not counted toward N;
  - snapshot save throws → export still 200 with the same body/headers.
- `GET /api/v1/cv/versions?limit=2&page=2` → 200, `data.length ≤ 2`,
  `meta` = `{ page: 2, limit: 2, total, totalPages }`, items have no
  `data` field, newest first.
- `GET /api/v1/cv/versions/<own id>` → 200 with `data` present;
  `/<other candidate's id>`, `/<unknown 24-hex>`, `/abc` → 404 each.
- `GET /api/v1/cv/versions` without auth → 401.
- `POST /api/v1/application/create` with another candidate's
  `snapshotId` → 400, `details[0].field = "snapshotId"`; with own id →
  stored; `PUT /update` without `snapshotId` → unchanged; `''` → `null`.
- Account self-delete → the candidate's snapshots count is 0.
- `npx jest src/__tests__/candidate_me/index.test.ts src/__tests__/candidate_profile/application.service.test.ts`
  passes: existing export and application behavior unchanged.
- `npm run build` exits 0; `npm run lint` count ≤ baseline with none in
  changed files.
- #528: `npx jest src/__tests__/integration/cvSnapshot.http.test.ts`
  passes and includes new cases:
  - export PDF → set only `visitDigestSentWeek` (then separately only
    `isPublic`, only `emailVerified`) on the candidate → export again
    with same `lang`/`template`/`profile` → snapshot count unchanged;
  - after a PDF export, the stored snapshot's `data` has none of the
    keys `visitDigestSentWeek`, `visitDigestEmail`, `emailVerified`,
    `isPublic`, `slug`, `cvFile`, `deletedAt`;
  - `?format=json` response `data` still contains `isPublic`, `slug`,
    `emailVerified` (output unchanged);
  - a change to a printed field (e.g. `firstName`) still stores a new
    snapshot;
  - newest snapshot seeded with the account fields in `data` (pre-#528
    shape), CV unchanged → export → snapshot count unchanged.
- `/api-docs` JSON contains paths `/api/v1/cv/versions` and
  `/api/v1/cv/versions/{id}` and `components.schemas.CvSnapshot`.

## Edge cases
- CV edited after export → `GET /versions/:id` still returns the old
  content.
- Profile used in a snapshot later soft-deleted → snapshot keeps
  `profileId` and its data.
- Application linked to a snapshot, application then soft-deleted →
  snapshot becomes evictable again.
- Export where Puppeteer rendering fails → no snapshot stored (only a
  successful export records one).
- `?lang=fr` → stored `lang` `vi` (same fallback as `cv-export` rule 3).
- #528: newest snapshot stored before this change (still holds the
  account fields), CV unchanged, next export → the check strips both
  sides, so no new snapshot; the old snapshot keeps its fields.
- #528: candidate never had `visitDigestSentWeek` set (field absent vs
  `null`) → treated the same; neither stores a new snapshot.

## Out of scope
- Re-rendering a stored snapshot as PDF/DOCX (only JSON is returned).
- Snapshots of cover letters; snapshots from public/share-link views.
- Snapshots of `?format=json` exports.
- Auto-snapshot on application create (issue's "optionally").
- Diff, naming/labelling snapshots, a delete endpoint.
- Frontend.

## Open questions
All 7 answered by operator 2026-12-04 (round 2) — every recommended default:
1. Which exports record a snapshot? → **Answer:** (b) PDF + DOCX only. → rule 1.
2. Identical consecutive exports? → **Answer:** (a) skip when data + template + lang + profileId equal the newest snapshot. → rule 5.
3. Retention cap / eviction? → **Answer:** (a) N = 50, oldest first; snapshots linked from a non-deleted application exempt and not counted. → rule 6.
4. How does an Application reference a snapshot? → **Answer:** (a) client sets optional `snapshotId` on create/update, ownership checked like `profileId`. → rule 11.
5. Diff? → **Answer:** (a) not in this issue. → rule 10, Out of scope.
6. Snapshot save fails during export? → **Answer:** (a) export still succeeds, error logged. → rule 4.
7. Delete endpoint? → **Answer:** (a) none; only account self-delete removes snapshots. → rule 13.

Analyst choices (not operator decisions; change on review): list items
omit `data`; 404 for malformed/unknown/foreign id; `template` stored as
the resolved value; `profileId` stored as the profile actually applied;
route under `/api/v1/cv/versions` (existing `cv.route.ts`); `snapshotId`
not populated on application reads.

### #528 — all 3 answered by operator 2026-12-05 (round 2), every recommended default
1. Strip the account-only fields from the stored `data` too, or only
   ignore them in the duplicate check? (a) strip from stored data and
   ignore in the check — issue's recommendation; (b) ignore in the check
   only, stored `data` keeps them. → **Answer:** (a) "Strip + ignore". → rules 15, 16, 18.
2. Exactly the 7 fields the issue names, or every top-level field the
   renderers don't print? `birthday`, `gender`, `marital`, `_id` are in
   `data` today, not printed by `createPDF.ts`/`createPDF.ats.ts`/
   `createDocx.ts`, and not named in the issue. (a) only the 7 named
   (recommended: the others only change when the owner edits their
   profile, so they don't cause spurious versions); (b) allow-list of
   printed fields. → **Answer:** (a) "Only the 7 named". → rule 15.
3. Snapshots already stored with those fields: (a) leave them as-is, no
   migration; the duplicate check strips both sides so the first export
   after deploy doesn't add a version (recommended); (b) one-off
   migration removing the fields from existing snapshots. →
   **Answer:** (a) "Leave as-is". → rules 16, 18, edge case.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-04 | Draft spec, 7 open questions | issue #514, see `evidence/analyst/2026-12-04/cv-snapshots-spec.md` | - |
| 2026-12-04 | Round 2: operator chose every default (Q1–Q7); spec finalized | operator answers, same evidence note | - |
| 2026-12-05 | #528 draft: rules 15–18, 3 open questions | issue #528, see `evidence/analyst/2026-12-05/cv-snapshots-account-fields-spec.md` | - |
| 2026-12-05 | #528 round 2: operator chose (a) for Q1–Q3; spec finalized | operator answers, same evidence note | - |
