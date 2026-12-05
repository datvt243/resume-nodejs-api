# Analyst spec — cv-ai-rewrite (#515)

- Date: 2026-12-04 · Branch: feature/515-ai-assisted-rewrite · HEAD: 7d8d11b
- Status returned: round 1 needs_input (Q1–Q7); round 2 spec_ready

## Task (verbatim)
Title: feat(ai): AI-assisted rewrite of experience bullets (optional)

Suggest rewrites of experience/project descriptions using the ATS checks' rules (action verbs, metrics, length) as the prompt rubric. `POST /cv/rewrite` with an entry id → suggestions only, never auto-saved.

Lowest priority: adds an external LLM dependency, cost and an API-key env var. Must be off when the key is unset, rate-limited per candidate, and must not send email/contact fields.

**Done when:** feature-flagged by env, suggestions-only endpoint, tests with the client mocked.

## Doc path
`doctrine/features/cv-ai-rewrite.md` (new, Status: draft) + INDEX row.

## Sources read
- `haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}`
- `doctrine/domains/PROJECT.md`, `doctrine/MEMORY.md`, `doctrine/features/INDEX.md`, `cv-tailor.md`, `ats-check.md`
- `src/routers/api/v1/cv.route.ts`, `src/routers/api/v1/index.ts` (grep), `src/candidate_me/cv-tailor.ts:1-60`, `src/middlewares/rateLimit.middleware.ts`, `src/models/experience.model.ts`, `src/models/project.model.ts` (grep), `src/services/atsChecks.ts` (check ids), `src/errors/AppError.ts` (ERROR_STATUS), `src/utils/timeout.ts` (grep), `src/services/mail.ts` (env-off pattern), `package.json` (no LLM dependency present)

## Code map
- `src/routers/api/v1/cv.route.ts:1-226` — `/cv` router; add `router.post('/rewrite', …)` + swagger block like `/tailor` (~line 145).
- `src/routers/api/v1/index.ts:38` — `/cv` mounted behind `verifyToken` (req.user set before a route-level limiter).
- `src/candidate_me/cv-tailor.ts:1-78` — closest controller pattern: owner filter via `idQuerySafe`, Joi schema with `candidateId: Joi.any().strip()`, `validateSchema`, `ok()`, i18n `t()`.
- `src/middlewares/rateLimit.middleware.ts:54-146` — `createRateLimiter({ windowMs, max, keyPrefix })`; key is `${prefix}:${userId}:${ip}` (lines 72, 117) — per-candidate-only keying needs an option (Q6). `authLimiter` at 144 is the precedent for a named limiter.
- `src/models/experience.model.ts:27-42` — fields: company, position, description (localized), skills, candidateId, deletedAt.
- `src/models/project.model.ts:16-24` — name, description (localized), position, technology, link (a URL — must not be sent).
- `src/services/atsChecks.ts:88-218` — the 10 check ids; none covers action verbs / metrics / length (Q1).
- `src/utils/timeout.ts:17` — `withTimeout` → 503 `SERVICE_UNAVAILABLE`, usable around the LLM call.
- `src/services/mail.ts:20-32` — precedent for "env unset → feature off".
- `src/locales/{en,vi}.ts` — i18n messages (`cvTailor.*` precedent).
- `src/__tests__/services/cvTailor.test.ts` — test precedent.

## Questions + answers
Round 1: Q1–Q7 asked (verbatim in the doc's `## Open questions`, each with options + recommended default).
Round 2 (operator 2026-12-04, via coordinator): "all recommended" — Q1 (a) prompt-only fixed rubric; Q2 (a) Anthropic Messages API via built-in fetch, `AI_REWRITE_API_KEY` + optional `AI_REWRITE_MODEL`; Q3 (a) 503 `SERVICE_UNAVAILABLE` localized "not enabled"; Q4 (a) `{ section, id, lang? }`, description only; Q5 (a) `{ section, id, lang, original, suggestions[] }` up to 3, zero → 503; Q6 (a) 20 req / 24 h keyed on candidate id only; Q7 (a) description[lang] + position + company|technology, email/phone/URL → `[redacted]`. Recorded in the doc; Behavior 1–12 + Acceptance finalized; Status stays draft (feat — only the node's SEAL verifies it).

Key finding: the issue's premise "ATS checks' rules (action verbs, metrics, length)" does not match the code — `atsChecks.ts` has only layout/format checks (Q1).

## Isolation proof
Fresh spawn, blank context: received only the issue text, branch name, hub/repo paths and a hint list of likely files; no implementer reasoning, no prior analyst round. All anchors above were grep/read-confirmed in this spawn.
