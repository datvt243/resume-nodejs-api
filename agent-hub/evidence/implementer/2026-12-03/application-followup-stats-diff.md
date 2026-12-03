# 2026-12-03 - application-followup-stats (diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `application-followup-stats`
Task: "#509 feat(application): follow-up reminders, status history and funnel stats"
Branch: `feature/509-application-tracker-stats` (base `staging` @ 1767dc3) · Plan: `evidence/implementer/2026-12-03/application-followup-stats-plan.md`

## Hub bytes before
102142

## Feature doc
`doctrine/features/job-applications.md` — Behavior 6–10 + the (#509) acceptance criteria. Spec + operator answers: `evidence/analyst/2026-12-03/job-applications-509-spec.md` (Round 2, "all recommended").

## Acceptance criteria clarified
Behavior 7 "`followUpAt`: epoch ms number" → validated as `Joi.number().integer().min(0).allow(null)` (review finding 10: negative/fractional values were silently marked sent). Epoch ms is a non-negative integer by definition; doc text not changed.

## Diff
| File | Why |
|---|---|
| `src/models/application.model.ts` | `statusHistory [{status, at}]` (`_id:false`, default `[]`), `followUpAt` (null), `followUpEmail` (false), `followUpReminderSentAt` (null, server-owned); index `{ followUpEmail: 1, followUpAt: 1 }` for the sweep |
| `src/candidate_profile/application/application.validate.ts` | `followUpAt` int ≥0 \| null, `followUpEmail` boolean; `statusHistory` + `followUpReminderSentAt` `Joi.any().strip()` (same idiom as education `order`) |
| `src/candidate_profile/application/application.service.ts` | `checkStatusTransition` → `applyStoredState`: same stored-row read (now `status statusHistory followUpAt`), same 400 rule; appends one entry only when status really changes; resets/marks reminder marker only when `followUpAt` changes (PUT re-sends full doc). `handlerCreate` seeds history + marker (`followUpMarker`: ≤ now → marked sent). `handlerGetStats` (QuerySafe'd candidateId, JS reached-rank funnel, `ratio` 4 dp / null). `runFollowUpSweep(now)`: find due → owner email → atomic claim (`updateOne` under the full due filter + same `followUpAt`) → send → on failure release the claim. `startFollowUpReminders()` 15-min `setInterval(...).unref()` |
| `src/candidate_profile/application/application.controller.ts` | `fnGetStats` — self only (`req.user._id`), `formatReturn` with `data` object, like `fnGetVisitStats` |
| `src/routers/api/v1/application.route.ts` | `GET /stats` + `@swagger` block (registered before `/create`; mounted behind `verifyToken` in `routers/api/v1/index.ts:35`) |
| `src/config/swagger.config.ts` | `Application.statusHistory` (readOnly), `followUpAt` (integer ≥0, nullable), `followUpEmail` |
| `src/services/mail.ts` | `AuthMailKind` += `applicationFollowUp` (reuses link + SMTP/APP_URL fallback, per spec) |
| `src/locales/en.ts`, `src/locales/vi.ts` | `mail.applicationFollowUp.{subject,body}`, `application.getStatsSuccess` |
| `src/server.ts` | `startFollowUpReminders()` before `app.listen` (not in `createApp`, so tests don't start a timer) |
| `src/__tests__/candidate_profile/application.service.test.ts` | one assertion loosened to `objectContaining` (create now adds history/marker); new: history (seed, ordered append, legacy `[]`, same-status / no-status no-op, 400 writes nothing, body strip), follow-up schema (400 + `details.field` for `"tomorrow"`, `-1`, `1.5`, `"yes"`), marker rules |
| `src/__tests__/integration/application.http.test.ts` (new) | mongodb-memory-server: 401, stats fixture A–E + deleted + other-candidate, zero case, history over HTTP, sweep (once / skips / past-at-save / reschedule / failed-send retry / closed-before-claim / overlapping sweeps) |
| `.claude/rules/api.md`, `.claude/rules/models.md` | application `/stats` + fields (Behavior 10) |

Callers of the changed function: `checkStatusTransition` was module-private, only `handlerUpdate` (grep `checkStatusTransition` in `src` → no hits after the change). `sendAuthLinkEmail` callers unchanged (union widened only). `isStatusTransitionAllowed` unchanged.

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (copied from `doctrine/MEMORY.md`):
- `npm test`
- `npm run build` (Typecheck row: `inside Build`)
- `npm run lint` (baseline 274) + `npx eslint <touched files>`
- `npx jest src/__tests__/candidate_profile/application.service.test.ts`, `npx jest src/__tests__/integration/application.http.test.ts`

## Output
Final run (after review fixes):
```
Test Suites: 76 passed, 76 total
Tests:       867 passed, 867 total
Snapshots:   0 total
Time:        19.99 s, estimated 20 s
Ran all test suites.
build exit=0
✖ 272 problems (272 errors, 0 warnings)
```
Targeted: `application.service.test.ts` + `application.http.test.ts` → `Tests:       82 passed, 82 total`; integration file alone → 9 ✓ (`answers 401 without auth`, `counts current status and the reached-stage funnel over own non-deleted rows only`, `zero applications → zero rows and null rates`, `create seeds it, a change appends, a body statusHistory is ignored`, `mails a due opted-in open application once, and skips everything else`, `an application saved with a past followUpAt is never mailed; moving it to the future mails once more when due`, `a failed send leaves the marker unset so the next sweep retries`, `a row closed after the find but before its claim is not mailed`, `overlapping sweeps mail a due row once`), `Tests:       9 passed, 9 total`.
Build re-run after the last swagger edit: `build exit=0`.
Lint on touched files: only `application.validate.ts 11:3 no-unsafe-assignment` (the `_id` import line). Pre-existing: same files linted with `src` stashed (base) → `11:3`, `route.ts 44:14`, `server.ts 7:1, 8:1, 146:5 ×2` = `✖ 6 problems`; with the diff the same 6 (server lines shifted +2). Total 272 ≤ baseline 274.
`/api-docs.json` (temporary supertest probe, file removed after): `{"path":true,"props":["statusHistory","followUpAt","followUpEmail"]}`.
Earlier run (before review fixes): `Tests: 863 passed, 863 total`, `build exit=0`, lint 272.

## Acceptance
| Criterion | Evidence |
|---|---|
| application.service.test.ts passes, covers history (create at `interview` → 1 entry; applied→interview→offer appends 2 in order, non-decreasing `at`; same-status + no-status append nothing; 400 leaves status/history unchanged; body `statusHistory` not stored) | `describe('application.service status history')` 6 tests + integration `create seeds it, a change appends, a body statusHistory is ignored` → 82/82 |
| `followUpAt: "tomorrow"` / `followUpEmail: "yes"` → 400 with field; `followUpAt: null` → 200 stored null | `schemaApplication follow-up fields` (`fnCreate` → `res.status(400)`, `details[].field`); integration PUT with `followUpAt: null` → `200`, stored `null` |
| Stats fixture A–E (+deleted, +other candidate): total 5, byStatus 1/0/1/1/2, funnel 5/3/2/1, rate 1/0.6/0.6667/0.5, rateFromApplied 1/0.6/0.4/0.2; zero case nulls | integration `counts current status…` (`toEqual` full object, `meta` undefined) + `zero applications…` |
| `GET /api/v1/application/stats` without auth → 401 | integration `answers 401 without auth` |
| Reminder sweep: due opted-in mailed once, 2nd sweep nothing; not mailed for `followUpEmail` false / accepted / rejected / deleted / future; past-at-save never; reschedule mails once more | integration sweep tests (7-row fixture, `toHaveBeenCalledTimes(1)`, marker = NOW; reschedule test 0/0/1/0) |
| Edge: SMTP failure → marker not set, retried | `a failed send leaves the marker unset so the next sweep retries` (0 then 1) |
| `npm run build` 0; lint ≤ baseline, none new in changed files; `/api-docs` has path + 3 props | see Output |
| comments per code-comments.md | New comments are WHY-only: model `// Server-owned…` ×2 (1 sentence each), index `//` (why the index), `followUpMarker` `/** */` (1 sentence: past-at-save rule), `applyStoredState` `/** */` (why only on real change / PUT re-sends), `handlerGetStats` `/** */` (reached-stage semantics), `runFollowUpSweep` `/** */` (claim/release + why no QuerySafe) + `shortcut:` line, controller `// Self only…`, mail `//` (why a non-auth kind is in the union), validate `// Server-owned; stripped…`, tests `/** */` header + 2 `//`. No issue refs, no history |

## Supersedes: none
`grep -n "#509" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row (line 84).

## Still open
none

## Review
`/code-review medium` (forked skill) — 10 findings:
1. Overlapping 15-min sweeps double-send (marker written after send) → **fixed**: atomic claim before send (`updateOne` under the due filter, `modifiedCount !== 1` → skip); test `overlapping sweeps mail a due row once`.
2. No SMTP_HOST/APP_URL → marked sent, never delivered → not changed: spec Behavior 8 says "same SMTP fallback as today"; noted below.
3. Reminder always `DEFAULT_LANG` → false positive: operator answer Q2(v).
4. No index for sweep query → **fixed**: `{ followUpEmail: 1, followUpAt: 1 }`.
5. N+1 owner lookup → noted (per-sweep volume is small).
6. Row closed/opted-out/deleted after the find still mailed → **fixed** by the same claim (full due filter re-checked atomically); test `a row closed after the find but before its claim is not mailed`.
7. QuerySafe invariant → **fixed** for `handlerGetStats` (`idQuerySafe.safeQuery`); sweep filters are server-built (no request input) and need `$` operators QuerySafe blocks — rationale in the sweep's JSDoc (same as `visitStats.service.ts` aggregate).
8. Reminder reuses `sendAuthLinkEmail` / `AuthMailKind` → kept per spec code map ("new kind + locale keys"); rename noted below.
9. Stats loads rows into Node → noted (one candidate's own applications).
10. `followUpAt` accepts negative/fractional → **fixed**: `.integer().min(0)`; tests `-1`, `1.5` → 400.
Re-ran `npm test` / build / lint after the fixes (Output above). No `security` label → no `/security-review`.

## Noticed, not done
- Prod with SMTP/APP_URL unset marks due reminders sent without delivering (finding 2) — product call: skip the sweep when mail is unconfigured?
- Rename `AuthMailKind`/`sendAuthLinkEmail` to a generic mail helper (finding 8).
- Sweep N+1 `Candidate.findById` (finding 5); stats via `$group` aggregate (finding 9) if volumes grow.
- `withTimeout` (`src/utils/timeout.ts:17`) never clears its timer — the new integration test mocks `withDBTimeout` to avoid Jest's open-handle warning, same as `application.service.test.ts:21`.
- Frontend follow-up (datvt243/resume-vuejs-website) for the new fields + stats, per the doc's Out of scope.
