# Job application tracker

- Status: verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/job-applications-spec.md`; #509 additions (Behavior 6–10) verified by evidence/verifier/2026-12-03/application-followup-stats-seal.md
- Source: backfill from code
- Issues: #409, #410, #509
- Anchors: `src/routers/api/v1/application.route.ts`, `src/candidate_profile/application/application.controller.ts`, `src/candidate_profile/application/application.service.ts`, `src/candidate_profile/application/application.validate.ts`, `src/models/application.model.ts`, `src/services/mail.ts`, `src/candidate/visitStats.service.ts` (shape reference for stats)
- Last verified: 1767dc3

## Goal
A candidate tracks the jobs they applied to, their status, and which CV
profile they sent.

## Behavior
1. Same CRUD contract as `cv-section-crud` rules 1–6, at
   `/api/v1/application`.
2. Fields: `company`, `position` (required, ≤ 100, `min(0)` so `""` passes), `appliedDate` (number, required),
   `status` (one of `applied`, `interview`, `offer`, `accepted`, `rejected`,
   required), `note` (≤ 1000), `jobLink` (≤ 500; `''` or an `http`/`https` URL, else 400 with `details[].field = "jobLink"`), `profileId`.
3. `profileId`: absent → left unchanged; `null` or `''` → stored as
   `null` (unlinked); a 24-hex id must be a non-deleted profile of the
   caller, else 400 `application.profileNotFound`.
4. Applications are never shown on the public profile.
5. Status transitions (update only; create takes any status): same status → OK; forward by rank `applied`=0 < `interview`=1 < `offer`=2, skips allowed; `accepted` only from `offer`; `applied`/`interview`/`offer` → `rejected` OK; `accepted`/`rejected` final; anything else → 400 `application.statusTransitionInvalid` (vi + en).

_#509 additions — verified (SEALED 2026-12-03). Operator answers 2026-12-03 folded in (see Open questions → #509)._

6. **Status history.** Every application has `statusHistory: [{ status, at }]` (`at` = epoch ms, server clock), oldest first. Server-owned: a `statusHistory` in a create/update body is ignored (never 400, never stored), like `order` on CV sections. Create stores `[{ status: <created status>, at: <now> }]`. An update whose `status` differs from the stored one and passes `isStatusTransitionAllowed` appends exactly one `{ status: <new>, at: <now> }`. A same-status save, an update without `status`, and a rejected transition (400) append nothing. Applications created before #509 keep `statusHistory: []` — no migration.
7. **Follow-up fields.** `followUpAt`: epoch ms number (same unit as `appliedDate`) or `null` (= none); omitted on update → unchanged; anything else → 400 with `details[].field = "followUpAt"`. A past value is accepted. `followUpEmail`: boolean, default `false` (opt-in per application); non-boolean → 400 with `details[].field = "followUpEmail"`.
8. **Follow-up reminder email.** An in-process sweep runs every 15 minutes (`setInterval(...).unref()`, same pattern as `src/utils/tokenBlacklist.ts:18`). Each run emails, via `src/services/mail.ts`, every application that is non-deleted, has `followUpEmail: true`, a `followUpAt` ≤ now, status not `accepted`/`rejected`, and no reminder sent yet for its current `followUpAt`; then records a sent marker on it (e.g. `followUpReminderSentAt`). Recipient = the owner's account email, whether or not `emailVerified`; language = `DEFAULT_LANG` only. Setting/changing `followUpAt` clears the marker, except when the saved `followUpAt` is already ≤ now at save time — then it is marked sent and no reminder ever goes for that value. Same SMTP fallback as today: without `SMTP_HOST`/`APP_URL`, dev logs, prod warns and sends nothing. A reminder that came due while the instance was asleep is sent on the first sweep after it wakes (late, still once).
9. **Stats endpoint.** `GET /api/v1/application/stats` (Bearer/cookie auth, self only — the candidate is always `req.user._id`, never a query/body value). All-time; query params are ignored. Counts only the caller's non-deleted applications. Response `{ success: true, message, data }`, `data` an object (no `meta`), like `/candidate/visits/stats`:
   - `total` = number of counted applications.
   - `byStatus` = one row per status in `APPLICATION_STATUSES` order, zero-filled, `[{ status, count }]` by **current** status; counts sum to `total`.
   - `funnel` = exactly 4 rows in order `applied`, `interview`, `offer`, `accepted`, each `{ stage, count, rate, rateFromApplied }`. `count` = applications that **reached** the stage: an application's reached rank is the highest rank (`applied`=0, `interview`=1, `offer`=2, `accepted`=3) among the non-`rejected` statuses in its `statusHistory` plus its current status; if none (e.g. legacy `rejected` row with empty history) it is 0. It counts in every stage up to its reached rank (skipped stages count as reached). So `funnel[applied].count = total`.
   - `rate` = `count` ÷ previous stage's `count`; `rateFromApplied` = `count` ÷ `applied` count. For the `applied` row both are ÷ its own count. Ratio 0–1 rounded to 4 decimals (`Math.round(x * 1e4) / 1e4`); a zero denominator → `null`.
10. Swagger (`Application` schema in `src/config/swagger.config.ts`: `statusHistory` read-only, `followUpAt`, `followUpEmail`; plus a `/api/v1/application/stats` path block in `application.route.ts`) and `.claude/rules/api.md` (application row) document 6–9.

## Acceptance criteria
- `npx jest src/__tests__/candidate_profile/application.service.test.ts` passes.
- Create with `status: "hired"` → HTTP 400.
- Create with another candidate's profile id → HTTP 400.
- Create with `jobLink: "ftp://…"` → HTTP 400, `details` has field `jobLink`.
- Update `offer` → `applied`, `applied` → `accepted`, or `rejected` → anything → HTTP 400; `applied` → `offer`, `offer` → `accepted`, `interview` → `rejected` → OK.
- (#509) `npx jest src/__tests__/candidate_profile/application.service.test.ts` passes and covers: create at `interview` → `statusHistory` = 1 entry `interview`; `applied` → `interview` → `offer` appends exactly 2 entries in order with non-decreasing `at`; same-status save and an update without `status` append nothing; a 400 transition leaves `status` and `statusHistory` unchanged; a body `statusHistory: [{ status: "accepted", at: 0 }]` is not stored.
- (#509) Create/update with `followUpAt: "tomorrow"` → HTTP 400, `details` has field `followUpAt`; `followUpEmail: "yes"` → HTTP 400, field `followUpEmail`; `followUpAt: null` → 200, stored `null`.
- (#509) A stats test file (e.g. `src/__tests__/candidate_profile/application.stats.test.ts`, `npx jest <path>`) passes and asserts, for a fixture of: A `applied` (history `[applied]`), B history `[applied, interview, rejected]`, C history `[applied, offer]` (skip), D history `[applied, interview, offer, accepted]`, E legacy `rejected` with `[]`, plus one soft-deleted and one other-candidate application: `total` 5; `byStatus` = applied 1, interview 0, offer 1, accepted 1, rejected 2; `funnel` counts 5 / 3 / 2 / 1; `rate` 1 / 0.6 / 0.6667 / 0.5; `rateFromApplied` 1 / 0.6 / 0.4 / 0.2. Zero applications → `total` 0, 5 zero rows, funnel counts 0 with every `rate`/`rateFromApplied` `null`.
- (#509) `GET /api/v1/application/stats` without auth → HTTP 401.
- (#509) A reminder-sweep test (mocked mail + clock) passes and asserts: a due opted-in `applied` application is mailed once and a second sweep sends nothing; not mailed when `followUpEmail` false, status `accepted`/`rejected`, soft-deleted, or `followUpAt` > now; an application saved with `followUpAt` already ≤ now is never mailed; changing `followUpAt` to a future value then passing it mails once more.
- (#509) `npm run build` exits 0; `npm run lint` count ≤ baseline with none in changed files; `/api-docs` JSON contains path `/api/v1/application/stats` and `Application.properties` `statusHistory`, `followUpAt`, `followUpEmail`.

## Edge cases
- Linked profile later soft-deleted → application keeps the id; no cascade.
- (#509) Candidate with zero applications → `/stats` returns `total: 0`, 5 zero `byStatus` rows, 4 funnel stages with `count: 0` and `rate`/`rateFromApplied` `null`.
- (#509) SMTP send fails for one reminder → error logged, sent marker NOT set (retried next sweep), other due reminders in the same sweep still go.
- (#509) More than one app instance running → each runs its own sweep and a reminder could be sent twice. Known limit of the in-process sweep (operator choice Q1); prod runs one instance.
- (#509) Owner account deleted/missing → no email, no crash.
- (#509) Soft-deleted then restored application → reappears in stats with its history intact (restore doesn't touch `statusHistory`).
- (#509) Two concurrent updates on one application → existing read-then-write shortcut in `checkStatusTransition` (service.ts:63) still applies; history may get both entries. Accepted as-is, same reasoning as that shortcut.
- (#509) Update sends only `followUpAt` (no `status`) → no history entry.

## Out of scope
- (#509) In-app/push notifications; recurring reminders; external scheduler/cron; per-candidate language for reminders; backfilling history for old rows; editing or deleting history entries; stats date-range/tz filters or time series; frontend (follow-up issue on datvt243/resume-vuejs-website, like #423).

## Open questions
- `jobLink` isn't validated as a URL. Intended? → **Answer (operator 2026-11-07):** Change: validate http(s) URL when present — #409
- No status-transition rules (e.g. `rejected` → `applied` is allowed). Intended? → **Answer (operator 2026-11-07, revised after research):** Change — add status `accepted`; create at any status; same status re-saved OK; forward to a higher rank allowed incl. skips (`applied → interview → offer → accepted`, `accepted` only from `offer`); backward → 400; `applied`/`interview`/`offer` → `rejected` allowed (rejected = process ended without a hire, incl. declined offer/withdrawn); `accepted` and `rejected` final — #410. Frontend follow-up: datvt243/resume-vuejs-website#423.

### #509 (all answered by operator 2026-12-03: "all recommended")
1. How is the follow-up reminder triggered? → **Answer:** (a) in-process sweep every 15 min with a sent marker; late delivery after sleep accepted. → Behavior 8.
2. Reminder rules (opt-in, final statuses, unverified email, past `followUpAt`, language)? → **Answer:** per-application `followUpEmail`, default false; skip `accepted`/`rejected`; don't skip unverified; past `followUpAt` allowed but no reminder if already past at save; `DEFAULT_LANG` only. → Behavior 7–8.
3. Existing applications without history? → **Answer:** no migration, `[]`; stats infer from current status. → Behavior 6, 9.
4. History entry on create / same-status save? → **Answer:** create seeds one entry; only a real change appends. → Behavior 6.
5. Funnel stage count semantics? → **Answer:** (a) "reached" (history or current status; skips count as reached; rejected rows count stages reached before rejection). → Behavior 9.
6. Funnel rate shape and filters? → **Answer:** both `rate` (÷ previous stage) and `rateFromApplied`; ratio 0–1, 4 decimals; `null` on zero denominator; all-time only. → Behavior 9.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-11-06 | Backfilled from code | /spec-backfill | - |
| 2026-11-07 | Operator confirmed Behavior + answered all open questions; Status → verified | analyst backfill re-check, see `evidence/analyst/2026-11-07/job-applications-spec.md` | - |
| 2026-11-07 | Q2 answer revised: #410 rules after research | operator revised after research, see `evidence/analyst/2026-11-07/job-applications-spec.md` (Round 2) | - |
| 2026-11-14 | Behavior #2: `jobLink` must be `''` or an http(s) URL; acceptance criterion added | operator answer to open question 1 (2026-11-07), #409 | `job-applications-validate` |
| 2026-11-15 | Behavior #2 adds `accepted`; Behavior #5 status transitions; acceptance criterion added | operator answer to open question 2 (2026-11-07, revised), #410 | `job-applications-status-transitions` |
| 2026-12-03 | #509 spec: Behavior 6–10 (status history, follow-up date + reminder, `/application/stats`), acceptance criteria, edge cases; 6 open questions | issue #509, see `evidence/analyst/2026-12-03/job-applications-509-spec.md` | - |
| 2026-12-03 | #509 open questions 1–6 answered (all recommended); folded into Behavior 6–10, acceptance criteria with concrete fixture, edge cases | operator answers, see `evidence/analyst/2026-12-03/job-applications-509-spec.md` (Round 2) | - |
