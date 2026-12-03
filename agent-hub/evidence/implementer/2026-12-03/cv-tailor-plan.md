# 2026-12-03 - cv-tailor (plan)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `cv-tailor`
Task: "#510 feat(ats): build a tailored CV profile from a job description" (invoked as `/todo "fix #510"`; issue label `enhancement` → branch type `feature`)
Branch: `feature/510-cv-tailor-profile` (base `staging` @ 3818f2b)

## Hub bytes before: 102114

## Feature doc: `doctrine/features/cv-tailor.md`
Behavior 1–9 + Acceptance criteria are this node's criteria. Open questions Q1–Q6 all answered (operator 2026-12-03 "default", analyst round 2 in `evidence/analyst/2026-12-03/cv-tailor-spec.md`). Pass 0 = analyst spec mode (feature). Node `cv-tailor` added PENDING on this branch (slug not in archive: grep count 0).

## Prior fixes
n/a — feature, not fix/hotfix.

## Plan
- `src/services/cvTailor.ts` (new, pure): `entryText(section, entry)` (rule 4 fields, vi + en), `rankSections(jobDescription, sections)` → `{ keywords, sections, suggested }` via `extractKeywords` (rules 3–5). Missing/non-number `startDate` sorts last on a tie.
- `src/candidate_me/cv-tailor.ts` (new): `fnCvTailor` — Joi schema (`jobDescription` required trimmed non-empty, `save` boolean default false, `name` 1–100 trim); loads the four sections with `{ candidateId: req.user._id, deletedAt: null }` via `idQuerySafe`; suggest → 200; save → empty suggested → `ValidationError` on `jobDescription`, else award/reference ids + `profileService.handlerCreate` (keeps the ownership check) → 201 with `profile`.
- `src/routers/api/v1/cv.route.ts`: `router.post('/tailor', ...)` + swagger block.
- Locales vi/en: `cvTailor.completed`, `cvTailor.saved`, `cvTailor.noMatchingEntries`.
- `.claude/rules/api.md` endpoint row.
- Tests: `src/__tests__/services/cvTailor.test.ts` (ranking), `src/__tests__/integration/cvTailor.http.test.ts` (mongodb-memory-server: save, ownership, validation).
