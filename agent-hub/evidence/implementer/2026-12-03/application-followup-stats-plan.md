# 2026-12-03 - application-followup-stats (plan)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `application-followup-stats`
Task: "#509 feat(application): follow-up reminders, status history and funnel stats" (invoked as `/todo "fix #509"`; issue is label `enhancement` → branch type `feature`)
Branch: `feature/509-application-tracker-stats` (base `staging` @ 1767dc3)

## Hub bytes before: 102142

## Feature doc: `doctrine/features/job-applications.md`
Behavior 6–10 + #509 acceptance criteria are this node's criteria. #509 open questions 1–6 all answered (operator 2026-12-03 "all recommended", analyst Round 2 in `evidence/analyst/2026-12-03/job-applications-509-spec.md`). Pass 0 = analyst spec mode (feature).

## Prior fixes
n/a — feature, not fix/hotfix.

## Plan
- Model: `statusHistory [{status, at}]` (`_id: false`), `followUpAt` (Number|null), `followUpEmail` (Boolean, false), `followUpReminderSentAt` (Number|null, server-owned).
- Validate: `followUpAt: number|null`, `followUpEmail: boolean`; `statusHistory` + `followUpReminderSentAt` `Joi.any().strip()` (same idiom as `order` on education).
- Service: create seeds history + marker; update reuses the existing stored-row read (now `status statusHistory followUpAt`) to append one entry on a real change and reset/mark the reminder marker only when `followUpAt` actually changes (PUT re-sends the full doc). Stats computed in JS over the caller's non-deleted rows (`find` casts the id). Sweep `runFollowUpSweep(now)` + `startFollowUpReminders()` (`setInterval(...).unref()`), conditional marker write keyed on the `followUpAt` it mailed.
- Mail: new kind `applicationFollowUp` + `mail.applicationFollowUp` vi/en keys via `sendAuthLinkEmail` (same SMTP/APP_URL fallback).
- Router `GET /stats` + swagger; swagger `Application` schema; `.claude/rules/api.md` + `models.md`; `server.ts` starts the sweep.
- Tests: extend `application.service.test.ts` (history/follow-up, mocked), new `src/__tests__/integration/application.http.test.ts` (mongodb-memory-server: stats fixture, zero case, 401, sweep with mocked mail).
