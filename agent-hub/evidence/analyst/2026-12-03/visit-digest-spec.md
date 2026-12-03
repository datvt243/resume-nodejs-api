# Analyst spec — #511 weekly profile-visit digest

- Date: 2026-12-03 · HEAD `e86f6ec` · branch `feature/511-weekly-visit-digest`
- Status: round 1 **needs_input** → round 2 **spec_ready**

## Task (verbatim)
feat(visits): weekly profile-visit digest email

Visit analytics exist (`/candidate/visits/stats`) but nothing brings the candidate back. Send an opt-in weekly email: views this week vs last, top referrer sources, top countries, per-profile counts.

- Opt-in flag on Candidate (default off).
- Script/endpoint runnable by a Render cron job; reuse `services/mail.ts` (no-op when SMTP is unset, as today).

**Done when:** opt-in toggle, digest builder reusing the stats service, test for the content and for skipping opted-out / zero-visit candidates.

## Doc path
`agent-hub/doctrine/features/profile-visits.md` — updated (Behavior 6–10, criteria, edge cases, out of scope, open questions, changelog row); INDEX row updated. No new doc: the feature is already indexed.

## Sources read
- `agent-hub/haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}`
- `agent-hub/doctrine/domains/PROJECT.md`, `agent-hub/doctrine/MEMORY.md`, `agent-hub/doctrine/features/INDEX.md`, `profile-visits.md`, `job-applications.md` (#509 precedent)
- `src/services/mail.ts`, `src/candidate/visitStats.service.ts`, `src/models/candidate.model.ts`, `src/candidate/candidate.validate.ts`, `src/candidate/candidate.service.ts`, `src/candidate_profile/application/application.service.ts`, `src/server.ts`, `src/scripts/migrate-localize-text-fields.ts`, `src/locales/en.ts`, `package.json`

## Code map
- `src/services/mail.ts:14-58` — `AuthMailKind` union + `sendAuthLinkEmail` (SMTP/APP_URL fallback, `{param}` substitution); add the digest kind here.
- `src/locales/en.ts:58-61` (and `vi.ts`) — `mail.applicationFollowUp` subject/body; add `mail.visitDigest` alongside.
- `src/candidate/visitStats.service.ts:17-53` — `VisitStatsQuery`/`VisitStats` types, defaults (`VISIT_STATS_DEFAULT_TZ`).
- `src/candidate/visitStats.service.ts:145-169` — `resolveVisitStatsQuery` (build the week query from raw strings).
- `src/candidate/visitStats.service.ts:195-252` — `handlerGetVisitStats(candidateId, query)`: the builder to reuse (total, sources, countries, profiles).
- `src/models/candidate.model.ts:50-66` — `isPublic`/`emailVerified`/`deletedAt`; add `visitDigestEmail` (+ marker if Q3=a) here.
- `src/candidate/candidate.validate.ts:10-22` — `schemaCandidatePatch`; add `visitDigestEmail: _boolean`.
- `src/candidate/candidate.service.ts:72-89` — `handlerUpdate` (PATCH persists through here).
- `src/routers/api/v1/candidate.route.ts:419-444` — PATCH `/update` swagger block + route.
- `src/config/swagger.config.ts:156` — `Candidate.isPublic` property; add `visitDigestEmail` next to it.
- `src/candidate_profile/application/application.service.ts:137-188` — #509 `runFollowUpSweep`: claim-before-send / release-on-failure / per-row error logging pattern to copy.
- `src/server.ts:25,132` — where #509's in-process sweep is started (only relevant if Q1=c).
- `src/scripts/migrate-localize-text-fields.ts:20-26` + `package.json:23` — existing standalone-script pattern (dotenv, `connectMongo`, npm script) for Q1=a.
- Tests: `src/__tests__/candidate/visitStats.service.test.ts`, `src/__tests__/services/mail.test.ts`, `src/__tests__/candidate/candidate.validate.test.ts`.

## Questions + answers
All unanswered (round 1); full text with options in `profile-visits.md` → Open questions → #511.
1. Trigger: script+Render cron / secret-guarded endpoint / in-process timer — rec. script.
2. Week window: previous ISO week in Asia/Ho_Chi_Minh / rolling 7 days — rec. ISO week.
3. Duplicate protection on re-run: per-week marker / none — rec. marker.
4. Zero-visit skip: this week = 0 / both weeks = 0 — rec. this week = 0.
5. Unverified email: send / skip — rec. send (#509 precedent).
6. Content: top 3 + DEFAULT_LANG + link to APP_URL root / operator-named stats path — rec. top 3 + root.

## Round 2 — operator answers (2026-12-03, relayed by coordinator)
All recommended: 1a standalone script `src/scripts/send-visit-digest.ts` + npm script, Render cron · 2a previous complete ISO week Mon–Sun in Asia/Ho_Chi_Minh vs the week before · 3a per-candidate `visitDigestSentWeek` marker, claim before send, release on failure · 4a skip anyone with 0 visits this week · 5a unverified opted-in candidates still get it · 6a top 3 sources/countries, all profiles with visits this week, `DEFAULT_LANG` only, link `<APP_URL>/`.
Applied to `profile-visits.md`: Behavior 6–8 and 10 rewritten with the answers; acceptance criteria extended (unverified mailed, same-week re-run sends nothing, marker restored on failure, top-3 cap, link, npm script); edge cases (re-run, late cron, Monday 00:30 local); each open question marked answered; changelog row. Doc stays `draft` (a `feat` spec is verified only by its node's SEAL). No open questions remain → `spec_ready`.

## Isolation proof
Spawned as a separate subagent with only: the issue title/body, the hub path, the bundle file paths, the pointers to `profile-visits.md`, `mail.ts`, `visitStats.service.ts`, and "round 1, no answers". No implementer plan, diff, or main-session reasoning was given; no code under `src/` was edited.
