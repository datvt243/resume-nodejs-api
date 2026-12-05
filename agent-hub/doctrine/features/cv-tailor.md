# CV tailoring from a job description

- Status: verified — verified by evidence/verifier/2026-12-03/cv-tailor-seal.md
- Source: feature request
- Issues: #510
- Anchors: `src/routers/api/v1/cv.route.ts`, `src/routers/api/v1/index.ts`, `src/services/keywordMatcher.ts`, `src/candidate_profile/profile/profile.service.ts`, `src/candidate_profile/profile/profile.validate.ts`, `src/models/profile.model.ts`
- Last verified: 3818f2b

## Goal
A signed-in candidate pastes a job description and gets back which of their
own education / experience / project / certificate entries best match it,
and can optionally save that selection as a CV profile (`cv-profiles`) in
one call — instead of picking ids by hand.

## Behavior
1. `POST /api/v1/cv/tailor` requires a valid access token (mounted under
   `/api/v1/cv`, behind `verifyToken`). It only ever reads entries whose
   `candidateId` is `req.user._id` and that are not soft-deleted; a
   `candidateId` in the body is ignored. Only the general rate limiter
   (100 req/15 min) applies — no stricter limit.
2. Body: `jobDescription` (string, required, non-empty after trim), `save`
   (boolean, optional, default `false`), `name` (string, optional, 1–100
   chars after trim — same rule as `cv-profiles`; only used when `save` is
   true). Invalid body → 400 `VALIDATION_ERROR` with `details[].field` =
   the offending field; nothing is written.
3. JD keywords = `extractKeywords(jobDescription)` from
   `src/services/keywordMatcher.ts` (same alias-aware, whole-word,
   case-insensitive dictionary as `ats-check` rule 5).
4. Each entry's text is the concatenation of these fields, both `vi` and
   `en` for localized ones:
   - education: school, major, description
   - experience: company, position, description, skills
   - project: name, position, description, technology
   - certificate: name, organization, description
   The entry gets `matched` (JD keywords found in its text, sorted) and
   `coverage` = matched count / JD keyword count (0 when the JD has no
   known keyword).
5. Within each section, entries are ranked by `coverage` descending; ties
   by `startDate` descending (most recent first). The suggested subset of a
   section = every entry with `coverage > 0`, in that order; no top-N cap.
6. Suggest mode (`save` absent/false): response 200, nothing written,
   `data` = `{ keywords, sections: { education, experience, project,
   certificate }, suggested: { educationIds, experienceIds, projectIds,
   certificateIds } }` where each section is the ranked list of every
   entry as `{ id, matched, coverage }` and `keywords` is the sorted JD
   keyword list.
7. Save mode (`save: true`): the same ranking runs, then a `Profile` is
   created for the caller through the existing profile create path
   (`profile.service.ts` `handlerCreate`, so the ownership check of
   `cv-profiles` rule 2 still applies) with:
   - the suggested ids for the four ranked sections;
   - `awardIds` / `referenceIds` = every non-deleted award / reference of
     the caller (not ranked);
   - `name` = body `name`, else `Tailored YYYY-MM-DD` (server date).
   Response 201 with the same `data` as rule 6 plus `profile` (the created
   profile document).
8. Save mode when all four suggested id lists are empty (JD has no known
   keyword, or no entry matches) → 400 `VALIDATION_ERROR` with
   `details[0].field` = `jobDescription` ("no matching entries"); no
   profile created. Suggest mode in the same situation → 200 with empty
   `suggested` lists.
9. Success and error `message`s are localized via `req.lang` (vi + en).

## Acceptance criteria
- `npx jest src/__tests__/services/keywordMatcher.test.ts` still passes (matcher unchanged or only extended).
- A new ranking test (e.g. `npx jest src/__tests__/services/cvTailor.test.ts`) passes and asserts:
  - for a JD containing `react` and `node.js`, an entry mentioning both ranks above one mentioning only `react`, which ranks above one mentioning neither; `coverage` is exactly `1`, `0.5`, `0`;
  - the `0`-coverage entry is in `sections` but not in `suggested`;
  - two entries with equal coverage are ordered by `startDate` descending;
  - a keyword present only in an entry's `en` description (empty `vi`) is matched.
- A save-mode test passes and asserts:
  - `save: true` creates exactly one `Profile` with `candidateId` = the authenticated user, the suggested ids, and every non-deleted award / reference id;
  - no body `name` → profile name matches `/^Tailored \d{4}-\d{2}-\d{2}$/`; body `name: "Frontend"` → name `Frontend`;
  - `save` absent → zero `Profile` writes, status 200;
  - `save: true` with a JD that has no known keyword → 400, `error.code` = `VALIDATION_ERROR`, `error.details[0].field` = `jobDescription`, zero `Profile` writes.
- Ownership test: an entry belonging to another candidate, or a soft-deleted one, never appears in `sections` or `suggested`, even when it matches every JD keyword; a body `candidateId` of another user has no effect.
- Missing / empty / non-string `jobDescription` → 400, `error.code` = `VALIDATION_ERROR`, `error.details[0].field` = `jobDescription`. `name` of 101 chars → 400 at `name`.
- `npm test` and `npm run build` pass; `npm run lint` count ≤ baseline, none in changed files.

## Edge cases
- JD with no dictionary keyword → `keywords: []`, every `coverage` 0, every `suggested` list `[]`; with `save: true` → 400 (rule 8).
- Candidate with zero entries in a section → that section is `[]`, its suggested ids `[]`.
- Soft-deleted entries / awards / references → never ranked, suggested or copied.
- Entry text only in one language → still matched (rule 4 reads both).
- Entry with no `startDate` tied on coverage → sorts after dated entries (not sure what the code does with `''`; implementer pins it in a test).

## Out of scope
- Ranking awards and references (copied whole in save mode, rule 7).
- Editing the suggestion before saving — the client uses `PUT /api/v1/profile/update` afterwards.
- Changing the keyword dictionary, fuzzy/semantic matching, or rendering/ATS-checking the tailored CV (use `POST /cv/ats-check?profile=<id>` after save).
- Updating an existing profile in save mode (always creates a new one).
- A stricter rate limit for this endpoint.

## Open questions
- Q1. Which entries go into the suggested subset, and how are ties ordered? → **Answer (operator 2026-12-03):** every entry with `coverage > 0`, ranked by coverage desc, ties by most recent `startDate` desc; no top-N cap (rule 5).
- Q2. Profile name in save mode? → **Answer (operator 2026-12-03):** optional body `name` (1–100 chars); absent → `Tailored YYYY-MM-DD` (server date) (rules 2, 7).
- Q3. Which fields form an entry's text? → **Answer (operator 2026-12-03):** every free-text field in both `vi` and `en`, as listed in rule 4.
- Q4. What does `save: true` do when nothing matches? → **Answer (operator 2026-12-03):** 400 `VALIDATION_ERROR` on `jobDescription`, no profile created — never save an empty profile (rule 8).
- Q5. The saved profile's `awardIds` / `referenceIds`? → **Answer (operator 2026-12-03):** copy all of the caller's non-deleted awards and references, not ranked (rule 7).
- Q6. Rate limit? → **Answer (operator 2026-12-03):** general limiter only (rule 1).

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-03 | Spec drafted from issue #510 | analyst spec mode, see `evidence/analyst/2026-12-03/cv-tailor-spec.md` | - |
| 2026-12-03 | Q1–Q6 answered (operator accepted all recommended defaults); Behavior 1–9 + Acceptance finalized | operator answers round 2 | - |
