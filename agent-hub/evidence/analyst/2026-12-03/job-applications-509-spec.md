# Analyst spec — job-applications #509

## Task (verbatim)
GitHub issue #509, label `enhancement`, branch `feature/509-application-tracker-stats`.

Title: feat(application): follow-up reminders, status history and funnel stats

Body:
The `Application` model is a flat record today. Make the tracker worth opening daily:
- `followUpAt` date + optional email reminder (reuse `services/mail.ts`).
- `statusHistory: [{ status, at }]` appended on each allowed transition (`isStatusTransitionAllowed`).
- `GET /application/stats` → counts per status + funnel conversion (applied → interview → offer → accepted), shaped like `/visits/stats`.
**Done when:** endpoints + Swagger + api.md updated, tests for transitions/history/stats.

## Result
`needs_input` — 6 open questions (doc `## Open questions` → `### #509`).

## Doc
`doctrine/features/job-applications.md` — UPDATED (no 2nd doc): Behavior 6–10, acceptance criteria, edge cases, out of scope, open questions, changelog row. Existing verified Behavior 1–5 untouched. INDEX row: anchors + `#509 additions draft`.

## Sources read
- `agent-hub/haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}`
- `doctrine/domains/PROJECT.md` (Invariants, Decisions), `doctrine/MEMORY.md`, `doctrine/features/INDEX.md`, `doctrine/features/job-applications.md`
- Code (read-only): files in the code map, `.claude/rules/api.md`, `src/locales/{en,vi}.ts`, `src/models/candidate.model.ts` (no language field; `emailVerified` exists)

## Code map (HEAD 1767dc3)
- `src/models/application.model.ts:10-31` — `APPLICATION_STATUSES`, schema (add `statusHistory`, `followUpAt`, reminder-sent marker), index.
- `src/candidate_profile/application/application.validate.ts:10-25` — Joi schema; add `followUpAt` (number|null); `statusHistory` must be stripped, not validated.
- `src/candidate_profile/application/application.service.ts:40-78` — `isStatusTransitionAllowed`, `checkStatusTransition` (already reads current status → reuse to decide the append), `handlerCreate`/`handlerUpdate`.
- `src/candidate_profile/BaseService.ts:32-42` + `src/services/index.ts:254-301` — `baseUpdateDocument` does `updateOne({_id}, plainDoc)`; an append needs `$push` (or the service writes it), so history can't ride the plain body.
- `src/routers/api/v1/application.route.ts:41-48,108` — router; add `GET /stats` with swagger block (no `/:id` GET exists, so no route collision).
- `src/candidate/candidate.controller.ts:210-227` — `fnGetVisitStats` controller pattern (self-only, `formatReturn` with `data` object).
- `src/candidate/visitStats.service.ts:189-260` — `aggregate` + explicit `new Types.ObjectId(candidateId)` cast (aggregate doesn't cast); `$facet`.
- `src/routers/api/v1/candidate.route.ts:274-354` — `/visits/stats` swagger block to mirror.
- `src/config/swagger.config.ts:279-302` — `Application` schema.
- `src/services/mail.ts:14-57` — `sendAuthLinkEmail` is auth-kind-only (`AuthMailKind`, always appends an APP_URL link); a reminder needs a new kind + `mail.<kind>` locale keys.
- `src/locales/en.ts:129-132`, `src/locales/vi.ts:129-132` — `application` messages.
- `src/utils/tokenBlacklist.ts:18-26` — only existing timer pattern (`setInterval(...).unref()`); no scheduler dependency in `package.json`.
- `.claude/rules/api.md:53-66` — CV Sections + Application table (add the stats/fields line).
- `src/__tests__/candidate_profile/application.service.test.ts` (238 lines) — existing transition tests to extend.

## Questions + answers
1–6 as written in the doc's `### #509` block, each with a recommended default. No answers yet.

## Isolation proof
Blank-context spawn: received only the issue text, the hub path, the instruction "don't edit src/, don't answer own questions" and a pointer to the existing doc. No implementer reasoning, plan, or diff was provided; branch had no #509 code changes in `src/` (HEAD 1767dc3, untracked files only under `agent-hub/evidence/ship/`).

## Round 2 — operator answers (2026-12-03, relayed by coordinator)
Operator: "all recommended" for Q1–Q6. Folded into `job-applications.md` Behavior 6–10 as confirmed rules; open questions closed with answers; acceptance criteria rewritten with a concrete stats fixture (counts 5/3/2/1, rate 1/0.6/0.6667/0.5, rateFromApplied 1/0.6/0.4/0.2) and a reminder-sweep test.

Derived (not new product choices, consequences of the answers — flag to operator if wrong):
- `applied` funnel row: `rate` and `rateFromApplied` divide by its own count → 1, or `null` when 0.
- "Sent marker" is set only after a successful send → an SMTP failure retries on the next sweep.
- In-process sweep on >1 instance can double-send — recorded as a known limit (edge case), prod runs one instance.
- `followUpEmail` named as the opt-in field (Q2(i) recommendation wording).

## Result (Round 2)
`spec_ready`. #509 additions stay `draft` until the node is SEALED (feat spec rule).
