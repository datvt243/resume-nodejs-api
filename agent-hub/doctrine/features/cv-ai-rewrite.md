# AI-assisted rewrite of experience / project descriptions

- Status: verified — verified by evidence/verifier/2026-12-04/cv-ai-rewrite-seal.md
- Source: feature request
- Issues: #515
- Anchors: `src/routers/api/v1/cv.route.ts`, `src/routers/api/v1/index.ts`, `src/candidate_me/cv-tailor.ts`, `src/middlewares/rateLimit.middleware.ts`, `src/models/experience.model.ts`, `src/models/project.model.ts`, `src/utils/timeout.ts`, `src/services/atsChecks.ts`
- Last verified: 7d8d11b

## Goal
A signed-in candidate picks one of their own experience or project entries
and gets up to 3 rewrite suggestions for its description (stronger action
verbs, quantified results, tighter length) from an external LLM. Suggestions
are read-only: the candidate copies what they like into the entry through
the normal section update. Optional feature: it costs money per call, so it
is off unless an API key is configured.

## Behavior
1. `POST /api/v1/cv/rewrite` requires a valid access token (mounted under
   `/api/v1/cv`, behind `verifyToken`). It only reads an entry whose
   `candidateId` is `req.user._id` and that is not soft-deleted; a body
   `candidateId` is stripped and ignored (like `cv-tailor`).
2. Feature flag: env `AI_REWRITE_API_KEY`. Unset, empty or whitespace-only
   → every request answers 503 `SERVICE_UNAVAILABLE` with a localized
   "AI rewrite is not enabled" message and no outbound call is made. Set →
   on. Optional env `AI_REWRITE_MODEL` picks the model; unset → a default
   model id constant in code.
3. Provider: Anthropic Messages API, called with Node's built-in `fetch`
   (no new npm dependency), API key from `AI_REWRITE_API_KEY`.
4. Body: `section` (`"experience"` | `"project"`, required), `id`
   (string, required), `lang` (`"vi"` | `"en"`, optional, default
   `req.lang`) choosing which language of the localized `description` is
   rewritten. Invalid body → 400 `VALIDATION_ERROR` with
   `details[].field` = the offending field; no outbound call. Only
   `description` is rewritten.
5. Unknown, malformed, another candidate's, or soft-deleted id in the given
   section → 404 `NOT_FOUND` (one answer for all); no outbound call.
6. Entry whose `description[lang]` is empty after trim → 400
   `VALIDATION_ERROR` with `details[0].field` = `description`; no outbound
   call.
7. Data sent to the LLM is exactly: `description[lang]`, `position`, and
   `company` (experience) or `technology` (project). Before sending, every
   email address, phone number and URL found in those strings is replaced
   with `[redacted]`. Never sent: the candidate's name, email, phone,
   address, the project `link`, `candidateId`, or any other field.
8. The prompt rubric is a fixed constant in code (not configurable per
   request, not shared with `ats-check`): start each bullet with a strong
   action verb; include a quantified result where the original implies one,
   never inventing numbers; at most ~25 words per bullet; keep the
   original facts and technologies; write in `lang`.
9. Success → 200, `data: { section, id, lang, original, suggestions }`
   where `original` = the unredacted `description[lang]` and `suggestions`
   = 1–3 alternative full rewrites (strings). If the LLM returns more than
   3, the first 3 are kept; if it returns 0 usable suggestions → 503
   `SERVICE_UNAVAILABLE`. Nothing is written to MongoDB.
10. Rate limit: a dedicated limiter on this route, 20 requests / 24 h keyed
    on candidate id only (not IP), on top of the general limiter. Needs a
    small key option on `createRateLimiter`; existing limiters keep their
    `userId:ip` key. Request 21 → 429 `RATE_LIMITED` with `Retry-After`,
    no outbound call. Disabled-feature (rule 2) requests do not need to be
    exempt from the count.
11. LLM call failure (timeout, non-2xx, unparseable reply) → 503
    `SERVICE_UNAVAILABLE`; logs never contain the API key or the
    description text.
12. Success and error `message`s are localized via `req.lang` (vi + en).

## Acceptance criteria
- A new test file (e.g. `npx jest src/__tests__/candidate_me/cvRewrite.test.ts`) passes with the LLM client / `fetch` mocked (no real network call in any test) and asserts:
  - `AI_REWRITE_API_KEY` unset, and set to `"   "` → 503, `error.code` = `SERVICE_UNAVAILABLE`, client called 0 times;
  - key set, own experience entry → 200, `data` has exactly keys `section, id, lang, original, suggestions`, `suggestions` is a string array of length 1–3, client called exactly once;
  - same for a project entry;
  - mocked reply with 5 suggestions → `suggestions.length` = 3; with 0 → 503;
  - the serialized payload passed to the client contains the description text and the `position`, and does NOT contain the candidate's email, name, the project's `link`, or the `candidateId`;
  - a description containing `a@b.com`, `+84 912 345 678` and `https://x.io` → the payload contains `[redacted]` in their place and none of the three strings; the response `original` still contains them;
  - another candidate's entry, a soft-deleted entry, and a malformed id → 404 `NOT_FOUND`, client called 0 times;
  - `section: "education"` → 400 at `section`; missing `id` → 400 at `id`; empty `description[lang]` → 400 at `description`; client called 0 times in each;
  - mocked client rejects / times out → 503 `SERVICE_UNAVAILABLE`;
  - after a successful call the entry's `description` and `updatedAt` are unchanged;
  - with the limiter: the 21st request from one candidate within 24 h → 429 `RATE_LIMITED`, client not called for it; the same candidate from a different IP shares the bucket; another candidate is unaffected.
- `npx jest src/__tests__/middlewares` still passes (existing limiters keep `userId:ip` keying).
- `npm test` and `npm run build` pass; `npm run lint` count ≤ baseline (274), none in changed files.
- `CLAUDE.md`'s env list documents `AI_REWRITE_API_KEY` and `AI_REWRITE_MODEL` as optional.

## Edge cases
- Key whitespace-only → disabled (rule 2).
- Description only in the other language → 400 (rule 6), no silent language switch.
- Inline email / phone / URL in description, position or company → redacted before sending (rule 7), unchanged in `original`.
- LLM returns > 3 suggestions → first 3; 0 → 503 (rule 9).
- Same candidate behind several IPs → one bucket (rule 10).
- Redis down → limiter falls back to in-memory, same 20 / 24 h rule.

## Out of scope
- Auto-saving or applying a suggestion (client uses `PUT /api/v1/experience/update` / `PUT /api/v1/project/update`).
- Rewriting other sections or fields (education, award, certificate, reference, general information, cover letters, titles).
- Adding action-verb / metric / length rules to the ATS check (`ats-check` stays unchanged).
- Storing suggestions, prompt history, or per-candidate usage/cost accounting.
- Streaming responses; choosing the model or provider per request; other LLM providers.

## Open questions
- Q1. Rubric source (ATS checks have no action-verb / metric / length rules)? → **Answer (operator 2026-12-04):** (a) fixed prompt-only rubric in the rewrite service (rule 8).
- Q2. LLM provider and env vars? → **Answer (operator 2026-12-04):** (a) Anthropic Messages API via built-in `fetch`; `AI_REWRITE_API_KEY` flag + optional `AI_REWRITE_MODEL` with in-code default (rules 2, 3).
- Q3. Response when the key is unset? → **Answer (operator 2026-12-04):** (a) 503 `SERVICE_UNAVAILABLE`, localized "AI rewrite is not enabled" (rule 2).
- Q4. Request shape / rewritten field? → **Answer (operator 2026-12-04):** (a) body `{ section: "experience" | "project", id, lang? }`, description only (rule 4).
- Q5. Response shape? → **Answer (operator 2026-12-04):** (a) `data: { section, id, lang, original, suggestions: string[] }`, up to 3, zero → 503 (rule 9).
- Q6. Per-candidate rate limit? → **Answer (operator 2026-12-04):** (a) 20 req / 24 h keyed on candidate id only, via a small key option on `createRateLimiter` (rule 10).
- Q7. Fields sent / in-text scrubbing? → **Answer (operator 2026-12-04):** (a) `description[lang]` + `position` + `company` | `technology`; email / phone / URL scrubbed to `[redacted]` (rule 7).

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-04 | Spec drafted from issue #515 | analyst spec mode, see `evidence/analyst/2026-12-04/cv-ai-rewrite-spec.md` | - |
| 2026-12-04 | Q1–Q7 answered (operator accepted all recommended defaults); Behavior 1–12 + Acceptance finalized | operator answers round 2 | - |
| 2026-12-04 | Acceptance: dropped `.env.example` from the env-docs criterion (CLAUDE.md only) | operator: "drop the .env.example criterion" — `.env.example` is outside every worker's permissions | `cv-ai-rewrite` |
