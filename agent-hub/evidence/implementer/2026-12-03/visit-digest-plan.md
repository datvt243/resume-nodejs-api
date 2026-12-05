# 2026-12-03 - visit-digest (plan)
Worker: implementer · Node: `visit-digest` (#511) · Branch `feature/511-weekly-visit-digest` @ `e86f6ec`

## Hub bytes before: 102080

## Feature doc: agent-hub/doctrine/features/profile-visits.md
Behavior 6–10 + the (#511) acceptance rows are the node's criteria (pointer, not copied). Open questions #511 1–6 all answered (operator 2026-12-03, all recommended). No criterion rewritten.

## Prior fixes: n/a — feat task

## Plan
- `src/models/candidate.model.ts`: `visitDigestEmail` (Boolean, default false), `visitDigestSentWeek` (String, default null).
- `src/candidate/candidate.validate.ts`: `visitDigestEmail: _boolean` on `schemaCandidatePatch` only (marker never accepted from a request).
- `src/candidate/visitStats.service.ts`: export `lastCompleteIsoWeeks(nowMs, tz)` → `{ label, thisWeek, lastWeek }` built from the file's private date helpers.
- `src/candidate/visitDigest.service.ts` (new): `runVisitDigest(now)` — find opted-in, non-deleted, not-yet-sent-this-week; `handlerGetVisitStats` for both weeks; skip this-week 0; claim marker (`$ne: label`), send, restore previous value on failure; returns sent count.
- `src/services/mail.ts` + `src/locales/{en,vi}.ts`: `visitDigest` mail kind.
- `src/scripts/send-visit-digest.ts` (new) + `package.json` `digest:visits` (ts-node) / `digest:visits:prod` (dist).
- Docs: swagger `Candidate.visitDigestEmail`, `.claude/rules/api.md` PATCH row, `CLAUDE.md` command.
- Test: `src/__tests__/candidate/visitDigest.service.test.ts` on mongodb-memory-server (real aggregation), nodemailer mocked to read the rendered body.
