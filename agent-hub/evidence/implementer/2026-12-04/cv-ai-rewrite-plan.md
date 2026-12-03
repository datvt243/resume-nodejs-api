# 2026-12-04 - cv-ai-rewrite (implementer plan)
Node: `cv-ai-rewrite` (#515) · Branch: `feature/515-ai-assisted-rewrite` · Type: feat

## Hub bytes before: 101892

## Feature doc: doctrine/features/cv-ai-rewrite.md
Acceptance = the doc's `## Acceptance criteria` (pointer + copy). Open questions Q1–Q7 all answered by the operator 2026-12-04 (all recommended defaults). Pick_next step 5 self-check: criteria are concrete (named test file, status codes, counts) — no rewrite needed.

## Plan
- `src/services/aiRewrite.ts` — flag (`AI_REWRITE_API_KEY`, trimmed), `redact()` (email/URL/phone ≥ 9 digits), fixed rubric, `requestSuggestions()` = raw `fetch` to Anthropic Messages API (operator Q2 a: no SDK dependency), timeout via `withTimeout` + AbortController, every failure → 503 `SERVICE_UNAVAILABLE`, logs carry only status/error name.
  - Model default `claude-opus-5-5` (claude-api skill: current default model; `AI_REWRITE_MODEL` overrides). `anthropic-version: 2026-10-21` (current; no sampling params sent). Refusal fallback on by default (`fallbacks: "default"` + beta header) per the skill; `stop_reason: "refusal"` → 503.
- `src/candidate_me/cv-rewrite.ts` — controller in the `cv-tailor.ts` idiom (Joi schema with `candidateId` stripped, owner + deletedAt filter via `idQuerySafe`, 404 for every not-found case, empty description → 400 at `description`, slice to 3, 0 → 503).
- `src/middlewares/rateLimit.middleware.ts` — `perUser` option (key `prefix:userId`), `aiRewriteLimiter` 20 / 24 h.
- `src/routers/api/v1/cv.route.ts` — `POST /rewrite` + swagger.
- `src/locales/{en,vi}.ts` — `cvRewrite.*` messages.
- Docs: `.env.example`, `CLAUDE.md` env list, `.claude/rules/api.md` endpoint list.
- Tests: `src/__tests__/integration/cvRewrite.http.test.ts` (client mocked), `src/__tests__/services/aiRewrite.test.ts` (fetch mocked), limiter per-user test in `src/__tests__/middlewares`.

## Code anchors (grep-confirmed by the analyst's code map, re-read here)
`src/candidate_me/cv-tailor.ts`, `src/candidate_me/cv-versions.ts:95` (one-404 pattern), `src/middlewares/rateLimit.middleware.ts:54-146`, `src/utils/timeout.ts:17`, `src/routers/api/v1/cv.route.ts:153`, `src/__tests__/integration/cvTailor.http.test.ts` (test idiom).
