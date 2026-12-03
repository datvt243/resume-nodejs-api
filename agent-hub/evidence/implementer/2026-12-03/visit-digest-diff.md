# 2026-12-03 - visit-digest (diff)
Worker: implementer · Node: `visit-digest` (#511) · Branch `feature/511-weekly-visit-digest` @ `e86f6ec` (uncommitted) · status: sealed_pending_verifier
Plan: `evidence/implementer/2026-12-03/visit-digest-plan.md`

## Hub bytes before: 102080

## Feature doc: agent-hub/doctrine/features/profile-visits.md
Behavior 6–10 + (#511) acceptance rows = node criteria. Open questions #511 1–6 answered (operator 2026-12-03). Doc not edited by the implementer.

## Prior fixes: n/a — feat task

## Diff
| File | Why |
|---|---|
| `src/models/candidate.model.ts` | `visitDigestEmail` (Boolean, default false) + server-owned `visitDigestSentWeek` (String, default null) — Behavior 6 |
| `src/candidate/candidate.validate.ts` | `visitDigestEmail: _boolean` on `schemaCandidatePatch` only; marker not in any schema (Joi object rejects unknown keys) — Behavior 6 |
| `src/candidate/visitStats.service.ts` | export `lastCompleteIsoWeeks(nowMs, tz)` → `{ label, thisWeek, lastWeek }` weekly queries from the file's own date helpers — Behavior 7 window |
| `src/candidate/visitDigest.service.ts` (new) | `runVisitDigest(now)`: find opted-in/non-deleted/not-yet-this-week; `handlerGetVisitStats` ×2 (wrapped in `withDBTimeout`); skip this-week 0; claim marker → send → release on throw or on not-delivered; per-candidate error log; returns sent count — Behavior 7–8 |
| `src/services/mail.ts` | `visitDigest` kind; `sendAuthLinkEmail` now resolves `true` sent / `false` SMTP/APP_URL fallback (callers that ignore it unchanged) — Behavior 9 + review finding 1 |
| `src/locales/en.ts`, `src/locales/vi.ts` | `mail.visitDigest.{subject,body,direct,unknown,defaultProfile,deleted}` — Behavior 8–9 |
| `src/scripts/send-visit-digest.ts` (new) | standalone script: alias register, dotenv, `connectMongo`, run, log count, disconnect, exit code 1 on connect failure — Behavior 7 |
| `package.json` | `digest:visits` (ts-node, dev) + `digest:visits:prod` (`node dist/scripts/send-visit-digest.js`) |
| `src/config/swagger.config.ts` | `Candidate.visitDigestEmail` — Behavior 10 |
| `.claude/rules/api.md`, `.claude/rules/models.md`, `CLAUDE.md` | PATCH row, Candidate model row, npm command — Behavior 10 |
| `src/__tests__/candidate/visitDigest.service.test.ts` (new) | mongodb-memory-server + mocked nodemailer, 6 tests |

## Command
From `doctrine/MEMORY.md`: `npm test` · Typecheck `inside Build` → `npm run build` · `npm run lint` · plus `npx jest src/__tests__/candidate/visitDigest.service.test.ts src/__tests__/services/mail.test.ts`, touched-file `npx eslint <10 files>`, and a prod smoke run of the compiled script.

## Output
Targeted (after review fixes + comment cleanup):
```
    ✓ sends a plain-text email with the APP_URL link in the requested language (4 ms)
    ✓ fills body placeholders from params, e.g. the new address in the email-changed notice
    ✓ rejects when the SMTP send fails, so the caller decides how to handle it (5 ms)
    ✓ in production with SMTP_HOST missing: warns without the token and sends nothing
    ✓ in production with APP_URL missing: warns without the token and sends nothing
    ✓ outside production with no SMTP configured: logs the full link instead of sending
    ✓ Monday 00:30 local already closes the previous week; Sunday 23:00 local does not (124 ms)
    ✓ returns Mon–Sun of that week and of the week before (15 ms)
    ✓ defaults to false, rejects a non-boolean, stores true, never accepts the marker (521 ms)
    ✓ mails only opted-in, non-deleted candidates with visits last week, once per week, with the expected content (1854 ms)
    ✓ a failed send is logged, restores the marker, and the next candidate is still mailed (959 ms)
    ✓ without SMTP_HOST nothing is sent and the week stays unclaimed for a run after the env is fixed (470 ms)
Tests:       12 passed, 12 total
```
After the comment-only cleanup: `npx jest src/__tests__/candidate/visitDigest.service.test.ts` → `Tests:       6 passed, 6 total`; `npm run build` → exit 0.

`npm test`:
```
Test Suites: 79 passed, 79 total
Tests:       886 passed, 886 total
Snapshots:   0 total
Time:        21.305 s, estimated 22 s
Ran all test suites.
```
`npm run build`:
```
> cp -R ./src/public ./dist/

build exit 0
```
`npm run lint`: `✖ 272 problems (272 errors, 0 warnings)` (baseline 274; last SEAL `cv-tailor` recorded 272).
Touched files `npx eslint ...` (10 files):
```
  11:3  error  Unsafe assignment of an `any` value  @typescript-eslint/no-unsafe-assignment
  26:3  error  Unsafe assignment of an `any` value  @typescript-eslint/no-unsafe-assignment
✖ 2 problems (2 errors, 0 warnings)
```
Both in `src/candidate/candidate.validate.ts`, pre-existing `_id: _id` lines — on the stashed base the same file gave:
```
  11:3  error  Unsafe assignment of an `any` value  @typescript-eslint/no-unsafe-assignment
  25:3  error  Unsafe assignment of an `any` value  @typescript-eslint/no-unsafe-assignment
✖ 2 problems (2 errors, 0 warnings)
```
(25 → 26 = the one inserted `visitDigestEmail` line above it). None introduced by the diff.

Prod smoke, compiled script, unreachable Mongo (`NODE_ENV=production TOKEN_SECRET=<40 chars> TOKEN_REFRESH=<40 chars> MONGO_URI=mongodb://127.0.0.1:1/x node dist/scripts/send-visit-digest.js`):
```
{"level":"error","message":"[MongoDB] Connect failed !!! MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:1",...}
{"level":"error","message":"[visitDigest] Failed to connect to MongoDB — aborting.",...}
exit 1
```
→ `@/` aliases resolve under `dist/` (reached `dist/database/mongo.db.js`), script exits non-zero for the cron.

## Acceptance
| Criterion (`profile-visits.md`) | Evidence |
|---|---|
| PATCH `visitDigestEmail: "yes"` → 400, details field `visitDigestEmail`; `true` → 200 stored; new candidate false | test "defaults to false, rejects a non-boolean, stores true, never accepts the marker" ✓ (also asserts `visitDigestSentWeek` in body → 400 at that field) |
| Opted-in with visits in previous ISO week (Asia/Ho_Chi_Minh) gets exactly one mail with this/last week totals, top-3 sources + countries, each profile name + count, `<APP_URL>/` | test "mails only opted-in … with the expected content" ✓: `2026-W48: 8`, `(tuần trước: 2)`, 3-line source/country blocks, `google.com|JP|SG` absent, `Backend CV: 3`, `Old CV (đã xoá): 1`, `liên kết mặc định: 4`, `https://app.test/` |
| `emailVerified: false` is mailed | same test asserts the mailed candidate's `emailVerified` is `false` |
| No mail for opted-out / `deletedAt` / 0 this week (visits last week) | same test: 4 candidates, `runVisitDigest` → 1, exactly 1 digest mail |
| Second run same week sends nothing; late run same window | same test: run at NOW+1 day → 0, still 1 digest |
| Monday 00:30 local counted in that week | test visit at 2026-11-22T17:30Z counted (total 8); `lastCompleteIsoWeeks` test Monday 00:30 → W48, Sunday 23:00 → W47 ✓ |
| Failing send logged, marker restored, next candidate mailed | test "a failed send is logged, restores the marker…" ✓ |
| SMTP unset → nothing sent, run completes | test "without SMTP_HOST nothing is sent and the week stays unclaimed…" ✓ (returns 0, marker null, later run with env sends 1) |
| npm script dev ts / prod dist | `package.json` `digest:visits` + `digest:visits:prod`; `dist/scripts/send-visit-digest.js` exists after build; smoke run above |
| `npm run build` 0; lint ≤ baseline, none in changed files | build exit 0; 272 ≤ 274; touched-file errors pre-existing (base output above) |
| `/api-docs` `Candidate.properties.visitDigestEmail` | `src/config/swagger.config.ts` Candidate schema entry added next to `isPublic` (static spec object) |
| Stats reused, no second aggregation | `visitDigest.service.ts` only calls `handlerGetVisitStats`; no `aggregate(` in the file |
| comments per code-comments.md | `grep -rn "#511" src` → exit 1 (no issue refs); new comments are WHY-only (`//` one sentence, `/** */` JSDoc on exports); file headers match existing files |

## Supersedes: none
`grep -n "#511" agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` → only line 84 (`visit-digest`).
## Still open: none

## Review
`/code-review medium` (10 findings):
1. SMTP/APP_URL unset → week claimed though nothing sent — **fixed** (`sendAuthLinkEmail` returns boolean; digest releases claim; new test).
2. Unverified emails mailed — **false positive**: operator answer 5a (send to unverified opted-in, #509 precedent).
3. Stats aggregations without `withDBTimeout` — **fixed**.
4. Ambiguous SMTP failure → release → possible duplicate next run — **false positive by design**: operator answer 3a (claim + release on failure, like #509).
5. Link `/` instead of stats page — **false positive**: operator answer 6a.
6. Always `DEFAULT_LANG` — **false positive**: operator answer 6a.
7. `$ne` filter without QuerySafe — **false positive**: server-built filter, same documented exception as `runFollowUpSweep`, stated in the JSDoc.
8. Claim/send/release duplicated with `runFollowUpSweep` — moved to Noticed.
9. Sequential aggregations — moved to Noticed (this-week-zero skip saves the 2nd query; fine at current scale).
10. `thisWeek`/`lastWeek` naming — kept: matches the spec's wording.

## Noticed, not done
- `runFollowUpSweep` (#509) has the same flaw as finding 1: with SMTP unset it marks reminders sent. Now fixable with the boolean return; separate issue.
- Shared claim/send/release helper for the two sweeps (finding 8).
- Bounded concurrency across candidates if opt-ins grow (finding 9).
- Creating the Render cron service (ops, out of scope per feature doc): command `npm run build && npm run digest:visits:prod`, schedule Monday morning ICT (e.g. `0 1 * * 1` UTC = 08:00 ICT), same Mongo/SMTP/APP_URL/TOKEN_* env as the web service.

## Dead ends
- PATCH test first sent no `_id` → 400 `_id` required (existing PATCH contract: `schemaCandidatePatch._id` required, controller overwrites it). Test fixed to send `_id`; no code change.
- `require('module-alias/register')` in the script → 2 new `no-require-imports` lint errors; switched to side-effect `import`s (lint back to 272).

## Seal gate: none — no commit/push/external action in this pass.

## Round 2 — REOPEN response (`evidence/verifier/2026-12-03/visit-digest-reopen.md`)
REOPEN reasons (verbatim summary): (1) "stats reused, no second aggregation" coverage claim had no search command + output; (2) prod smoke output elided (`,...}`) and build block showed only the `cp` line. No code change; evidence re-captured in full, same tree.

Coverage claim — no second aggregation:
```
$ grep -n "aggregate(" src/candidate/visitDigest.service.ts
exit 1
```
(no match; the only stats source is `handlerGetVisitStats`, called twice.)

`npm run build`, full output:
```
$ npm run build

> resume-nodejs-api@2.11.0 build
> tsc && npm run copy


> resume-nodejs-api@2.11.0 copy
> cp -R ./src/public ./dist/

exit 0
```

Prod smoke run, full output:
```
$ NODE_ENV=production TOKEN_SECRET=<40 x> TOKEN_REFRESH=<40 x> MONGO_URI=mongodb://127.0.0.1:1/x node dist/scripts/send-visit-digest.js
{"level":"error","message":"[MongoDB] Connect failed !!! MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:1","service":"resume-api-backend","timestamp":"2026-12-03 19:30:40"}
{"level":"error","message":"[visitDigest] Failed to connect to MongoDB — aborting.","service":"resume-api-backend","timestamp":"2026-12-03 19:30:41"}
exit 1
```
(`<40 x>` = a 40-char placeholder secret passed via a shell variable, only to satisfy `checkEnv`'s 32-char minimum.)

Acceptance row "Stats reused, no second aggregation" → evidence is the grep above. Earlier `npm test` (886/886) and lint (272) results unchanged — no source edit since.
