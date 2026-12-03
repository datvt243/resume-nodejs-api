# Profile visits and stats

- Status: verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/profile-visits-spec.md`; #511 additions (Behavior 6–10) verified by evidence/verifier/2026-12-03/visit-digest-seal.md
- Last verified: e86f6ec
- Source: backfill from code
- Issues: #395, #396, #398, #399, #511
- Anchors: `src/routers/index.ts`, `src/routers/api/v1/candidate.route.ts`, `src/candidate_me/index.ts`, `src/candidate/candidate.controller.ts`, `src/candidate/candidate.service.ts`, `src/candidate/visitStats.service.ts`, `src/models/visit.model.ts`, `src/models/candidate.model.ts`, `src/candidate/candidate.validate.ts`, `src/services/mail.ts`

## Goal
The frontend records each view of a public profile; the candidate sees
who visited, from where, through which link, and trends over time, and
can wipe it.

## Behavior
1. `POST /api/me/:identifier/visit` (no auth): identifier = slug then
   email; unknown or private (`isPublic: false`) → 404 with the same
   message as the public profile, nothing stored. Body optional:
   `referrer` (stored as hostname only, `www.`/`m.` stripped; non-http(s),
   invalid or > 2048 chars → `null`), `profile` (stored only if it's a
   non-deleted profile of that candidate, else `null`). IP = the leftmost
   `X-Forwarded-For` entry if it is a valid IP, else `req.ip` / socket
   address; `location` = "city, region,
   country" from a local geoip lookup (empty if unknown). 200, `data: null`.
   At most one visit per visitor IP per candidate per 24h: a repeat inside
   the window answers the same 200 and stores nothing (profile is not part
   of the key; an empty/unknown IP is never deduped).
2. `GET /api/v1/candidate/visits?page=&limit=` (auth, self only) → 200,
   one page of the caller's visits newest first (with ip, location,
   referrer, profileId, timestamps) + list `meta` (`total` = all visits).
   `page` default 1, `limit` default 20, capped at 100; missing/invalid →
   default.
3. `DELETE /api/v1/candidate/visits` (auth, self only) → hard-deletes
   all the caller's visits, 200 `data: { deletedCount }`.
4. `GET /api/v1/candidate/visits/stats?interval=&from=&to=&tz=` (auth,
   self only): `interval` `day` (default) | `week` (ISO `YYYY-Www`) |
   `month`; `tz` IANA zone, default `Asia/Ho_Chi_Minh`; `from`/`to`
   `YYYY-MM-DD` real dates, default = last 30 days ending today in `tz`.
   Invalid interval/tz/date, `from > to`, or more than 400 buckets → 400.
5. Stats response: `{ interval, tz, from, to, total, series[{ bucket,
   count }] (zero-filled, every bucket in range), countries[{ country |
   null, count }] (last part of location), sources[{ source | null,
   count }], profiles[{ profileId | null, name, deleted, count }] }`,
   breakdowns sorted by count desc.
6. (#511) **Digest opt-in.** Candidate gets `visitDigestEmail`: boolean,
   default `false` (existing accounts read as `false`). Set via
   `PATCH /api/v1/candidate/update` (`schemaCandidatePatch`); non-boolean
   → 400 with `details[].field = "visitDigestEmail"`. Returned with the
   candidate's own data like `isPublic`. Candidate also gets a
   server-owned `visitDigestSentWeek` (string ISO week like `2026-W48`,
   default `null`), never accepted from a request.
7. (#511) **Digest run.** A standalone script
   `src/scripts/send-visit-digest.ts`, exposed as an npm script and run by
   a Render cron job (scheduled Monday morning), connects to Mongo, sends,
   logs how many digests it sent, disconnects and exits. "This week" = the
   previous complete ISO week (Mon–Sun) in `Asia/Ho_Chi_Minh`
   (`VISIT_STATS_DEFAULT_TZ`) before the run; "last week" = the ISO week
   before that. It emails every candidate with `visitDigestEmail: true` and
   `deletedAt: null` whose this-week total is > 0, whether or not
   `emailVerified`. Opted-out, soft-deleted, or this-week-zero candidates
   (even if last week had visits) get no email. At most one digest per
   candidate per week: the candidate is claimed by setting
   `visitDigestSentWeek` to this week's label right before the send (only
   if it isn't already that label); a failed send restores the previous
   value, logs the error, and the run continues with the next candidate.
8. (#511) **Digest content.** Built from `handlerGetVisitStats`
   (`src/candidate/visitStats.service.ts`) — no second aggregation. It
   contains: this week's total, last week's total, the top 3 referrer
   sources and top 3 countries for this week (`null` shown as
   "direct"/"unknown"), and the count for every CV profile with visits this
   week (name, deleted ones marked). Language = `DEFAULT_LANG` only. Link =
   `<APP_URL>/` (frontend root).
9. (#511) **Mail transport.** Sent through `src/services/mail.ts`
   (new mail kind + `mail.visitDigest.subject/body` in `src/locales/en.ts`
   and `vi.ts`), plain text. Without `SMTP_HOST`/`APP_URL` the same
   fallback as today applies: dev logs, prod warns and sends nothing — the
   run still completes.
10. (#511) Swagger (`Candidate` schema in `src/config/swagger.config.ts`:
   `visitDigestEmail`) and `.claude/rules/api.md` (candidate update row)
   document 6; `CLAUDE.md` documents the new npm script (the Render cron
   command).

## Acceptance criteria
- `npx jest src/__tests__/candidate/visitStats.service.test.ts src/__tests__/candidate_me/index.test.ts src/__tests__/candidate/candidate.service.test.ts` passes.
- `GET /candidate/visits/stats?interval=year` → HTTP 400.
- `POST /api/me/<slug>/visit` with `referrer: "https://www.linkedin.com/feed/"` → stored `referrer = "linkedin.com"`.
- (#511) `PATCH /api/v1/candidate/update` with `visitDigestEmail: "yes"` → HTTP 400, `details` has field `visitDigestEmail`; with `true` → 200 and stored `true`; a newly registered candidate has `visitDigestEmail: false`.
- (#511) A new digest test under `src/__tests__/candidate/` (mocked mail + fixed clock), run with `npx jest <that file>`, passes and asserts: an opted-in candidate with visits in the previous ISO week (Asia/Ho_Chi_Minh) gets exactly one mail whose body contains this week's total, last week's total, at most 3 sources and 3 countries (the top ones), each profile's name + count, and `<APP_URL>/`; an opted-in candidate with `emailVerified: false` is mailed; no mail for `visitDigestEmail: false`, for `deletedAt` set, or for 0 visits this week (even with visits last week); a second run in the same week sends nothing; a failing send for one candidate is logged, its `visitDigestSentWeek` is restored, and the next candidate is still mailed.
- (#511) `package.json` has the digest npm script; it runs `src/scripts/send-visit-digest.ts` in dev and the compiled `dist/scripts/send-visit-digest.js` in prod (after `npm run build`).
- (#511) `npm run build` exits 0; `npm run lint` count ≤ baseline with none in changed files; `/api-docs` JSON `Candidate.properties` contains `visitDigestEmail`.

## Edge cases
- Visits recorded before `referrer`/`profileId` existed → counted under `null`.
- `from=2026-02-30` → 400.
- (#511) Private profile (`isPublic: false`) → records no visits (Behavior 1), so it falls under the zero-visit skip.
- (#511) Visits on a since-deleted CV profile → listed under its name marked deleted, same as stats (`deleted: true`).
- (#511) SMTP unset → nothing sent, run completes with no error (Behavior 9).
- (#511) The run is started twice for the same week → second run sends nothing (marker already = this week).
- (#511) Cron runs late (e.g. Tuesday) → same window (previous complete ISO week), same numbers.
- (#511) A visit at Monday 00:30 Asia/Ho_Chi_Minh (Sunday 17:30 UTC) → counted in that Monday's week.

## Out of scope
- Visitor identity beyond IP; bot filtering.
- (#511) HTML email/charts; an unsubscribe link or token (opt-out is the PATCH toggle); per-candidate time zone or language for the digest; daily/monthly digests; frontend toggle UI (follow-up issue on datvt243/resume-vuejs-website); creating the Render cron service itself (ops).

## Open questions
- Visits are recorded for private profiles too (no `isPublic` check), although the profile itself 404s. Intended? → **Answer (operator 2026-11-07):** Change: don't record, 404 like the profile — #398
- No dedup or throttle per visitor beyond the global rate limit, so counts can be inflated. Intended? → **Answer (operator 2026-11-07):** Change: dedup, at most one visit per visitor per candidate per 24h — #399
- The candidate sees raw visitor IP addresses via `GET /candidate/visits`. Is exposing them intended (privacy)? → **Answer (operator 2026-11-07):** Intended (owner's own analytics)
- `GET /candidate/visits` returns every visit with no pagination. Should it page like other lists? → **Answer (operator 2026-11-07):** Change: paginate — #396
- Account delete doesn't remove visits (see `candidate-account`). → **Answer (operator 2026-11-07):** covered by #395
- Behavior 1 says "first valid `X-Forwarded-For` entry"; code uses only the leftmost entry if it is a valid IP, else `req.ip`/socket (`src/candidate_me/index.ts:274-279`, test `src/__tests__/candidate_me/index.test.ts:125-127`). Correct Behavior 1 to the code's rule? → **Answer (operator 2026-11-07):** fix the wording to match the code

### #511 — weekly digest (answered by operator 2026-12-03, round 2: all recommended)
1. How is the weekly run triggered? (a) standalone script `src/scripts/send-visit-digest.ts` + npm script, run by a Render cron job (connects Mongo, sends, exits); (b) HTTP endpoint guarded by a new `CRON_SECRET` header, curled by a Render cron job; (c) in-process weekly timer like #509's sweep. **Recommended: (a)** — no new public endpoint or secret; the cron service needs the same Mongo/SMTP env vars. → **Answer:** (a). → Behavior 7.
2. What are "this week" and "last week"? (a) the previous complete ISO week (Mon–Sun) in `Asia/Ho_Chi_Minh` vs the ISO week before it, cron scheduled Monday morning; (b) rolling 7 days ending at run time vs the 7 days before. **Recommended: (a)** — matches the stats `interval=week` buckets, and a late or repeated run reports the same numbers. → **Answer:** (a). → Behavior 7.
3. What if the run is started twice for the same week (retry, manual run)? (a) store a per-candidate marker (e.g. `visitDigestSentWeek: "2026-W48"`), claimed before send and released on failure like #509 — at most one digest per candidate per week; (b) no marker, a re-run sends again. **Recommended: (a).** → **Answer:** (a). → Behavior 6–7.
4. Which candidates count as "zero-visit" and are skipped? (a) this week's total = 0, even if last week had visits; (b) skipped only when both weeks are 0 (so "0 this week vs 5 last week" is still sent). **Recommended: (a)** — the literal reading of the issue. → **Answer:** (a). → Behavior 7.
5. Send to an opted-in candidate whose email is not verified (`emailVerified: false`)? (a) yes, like #509 reminders; (b) skip. **Recommended: (a)** — opt-in is explicit consent, and #509 set this precedent. → **Answer:** (a). → Behavior 7.
6. Content details: (a) top 3 sources and top 3 countries, per-profile counts for all profiles with visits this week, `DEFAULT_LANG` only, link = `<APP_URL>/` (frontend root); (b) same but the link goes to a specific frontend stats page — operator names the path. **Recommended: (a)** unless the frontend has a stats route to link to. → **Answer:** (a). → Behavior 8.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-11-06 | Backfilled from code | /spec-backfill | - |
| 2026-11-07 | Operator answers recorded; Issues set; stays draft — Behavior 1 misstates the X-Forwarded-For rule, see `evidence/analyst/2026-11-07/profile-visits-spec.md` | analyst backfill re-check | - |
| 2026-11-07 | Behavior 1 IP wording corrected to the code; Status → verified | operator answer round 2, see `evidence/analyst/2026-11-07/profile-visits-spec.md` | - |
| 2026-11-08 | Behavior 1: private profile → 404, no visit stored | operator answer #398 | visit-skip-private |
| 2026-11-09 | Behavior 2: list is paginated (`page`/`limit`, default 20, max 100) | operator answer #396 | paginate-visits |
| 2026-11-09 | Behavior 1: one visit per visitor IP per candidate per 24h, repeats answer 200 and store nothing | operator answer #399 | dedup-visits |
| 2026-12-03 | #511 spec: Behavior 6–10 (digest opt-in, weekly digest run, content, mail, docs), acceptance criteria, edge cases, out of scope; 6 open questions | issue #511, see `evidence/analyst/2026-12-03/visit-digest-spec.md` | - |
| 2026-12-03 | #511 round 2: all 6 open questions answered (all recommended); Behavior 6–8 and 10 finalized (script + Render cron, previous ISO week in Asia/Ho_Chi_Minh, `visitDigestSentWeek` marker, skip this-week-zero, unverified still mailed, top 3, `DEFAULT_LANG`, link `<APP_URL>/`); stays draft until SEAL | operator answers, see `evidence/analyst/2026-12-03/visit-digest-spec.md` | - |
