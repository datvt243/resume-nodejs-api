# 2026-12-03 - cv-tailor (diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `cv-tailor`
Task: "#510 feat(ats): build a tailored CV profile from a job description"
Branch: `feature/510-cv-tailor-profile` (base `staging` @ 3818f2b) · Plan: `evidence/implementer/2026-12-03/cv-tailor-plan.md`
Status: sealed_pending_verifier

## Hub bytes before: 102114

## Feature doc: `doctrine/features/cv-tailor.md`
Behavior 1–9 + Acceptance criteria = this node's criteria; Q1–Q6 answered (operator 2026-12-03). Doc not changed by this pass.

## Diff
- `src/services/cvTailor.ts` (new) — `TAILOR_SECTIONS` (rule 4 fields), `fieldText` (string / array / `{vi,en}` both langs, newline-joined so a phrase alias can't span fields), `rankSections(jd, entries)` → `{ keywords, sections, suggested }`; sort coverage desc, then `startDate` desc, non-number `startDate` → `Number.MIN_SAFE_INTEGER` (undated last, NaN-free).
- `src/candidate_me/cv-tailor.ts` (new) — `schemaCvTailor` (`jobDescription` trim min 1 required, `save` bool default false, `name` trim 1–100, body `candidateId` stripped); `fnCvTailor`: owner filter from `req.user._id` via `idQuerySafe` + `deletedAt: null` for the 4 sections; suggest → `ok` 200; save → all suggested empty → `ValidationError` at `jobDescription`; else award/reference ids + `profile.service` `handlerCreate` (keeps `checkSectionIds` ownership check) → `created` 201 with `profile`.
- `src/routers/api/v1/cv.route.ts` — `router.post('/tailor', asyncHandler(fnCvTailor))` + `@swagger` block; header overview updated.
- `src/locales/{en,vi}.ts` — `cvTailor.{completed,saved,noMatchingEntries}`, `fieldLabels.jobDescription`.
- `.claude/rules/api.md` — `POST /api/v1/cv/tailor` row (Other table).
- Tests: `src/__tests__/services/cvTailor.test.ts` (4, ranking), `src/__tests__/integration/cvTailor.http.test.ts` (9, mongodb-memory-server).
- Hub: diagram row `cv-tailor` PENDING added (this branch).

## Commands (verbatim from doctrine/MEMORY.md)
`npm test`:
```
Test Suites: 78 passed, 78 total
Tests:       880 passed, 880 total
Snapshots:   0 total
Time:        22.51 s
Ran all test suites.
```
Typecheck = inside Build — `npm run build`:
```
build exit=0
> resume-nodejs-api@2.11.0 copy
> cp -R ./src/public ./dist/
```
`npm run lint`: `✖ 272 problems (272 errors, 0 warnings)` — base (git stash) `✖ 272 problems (272 errors, 0 warnings)`; ≤ baseline 274. Touched files `npx eslint src/services/cvTailor.ts src/candidate_me/cv-tailor.ts src/routers/api/v1/cv.route.ts src/locales/en.ts src/locales/vi.ts src/__tests__/services/cvTailor.test.ts src/__tests__/integration/cvTailor.http.test.ts` → `touched-files eslint exit=0` (no output). First run had 2 then 1 `no-unsafe-assignment` in `cv-tailor.ts` (any from `validateSchema().value` / `req.body`) → fixed with typed casts, re-run clean.

Targeted: `npx jest src/__tests__/services/cvTailor.test.ts`:
```
    ✓ ranks by coverage and suggests only entries with coverage > 0 (49 ms)
    ✓ breaks coverage ties by startDate descending, undated entries last (1 ms)
    ✓ matches a keyword present only in the en side of a localized field (1 ms)
    ✓ gives every entry coverage 0 and suggests nothing when the JD has no known keyword
Tests:       4 passed, 4 total
```
`npx jest src/__tests__/integration/cvTailor.http.test.ts`:
```
    ✓ answers 401 without auth (159 ms)
    ✓ suggest mode ranks only own non-deleted entries and writes nothing (1060 ms)
    ✓ save mode creates one profile with the suggested ids and every non-deleted award/reference (476 ms)
    ✓ save mode uses the body name when given (465 ms)
    ✓ save mode with no known keyword answers 400 at jobDescription and writes nothing; suggest mode answers 200 (468 ms)
    ✓ rejects a missing body field with 400 VALIDATION_ERROR (460 ms)
    ✓ rejects a empty body field with 400 VALIDATION_ERROR (459 ms)
    ✓ rejects a non-string body field with 400 VALIDATION_ERROR (460 ms)
    ✓ rejects a name too long body field with 400 VALIDATION_ERROR (460 ms)
Tests:       9 passed, 9 total
```
After the lint fix: `npx jest` of both new files + `keywordMatcher.test.ts` → `Test Suites: 3 passed, 3 total` / `Tests: 23 passed, 23 total`; then the full `npm test` above (880).

## Acceptance
| Criterion (cv-tailor.md) | Evidence |
|---|---|
| keywordMatcher.test.ts still passes | 3-file run incl. `keywordMatcher.test.ts`: 23/23; matcher file untouched (`git diff --stat` has no `keywordMatcher.ts`) |
| Ranking: both > react-only > neither, coverage 1 / 0.5 / 0 | unit test 1 (`toEqual` with exact coverages); JD `react` + `node.js` |
| 0-coverage entry in `sections`, not in `suggested` | unit test 1 (`suggested.experienceIds` = `['both','react']`) |
| Equal coverage → `startDate` desc | unit test 2 (`new`, `old`); undated (`null` / `''`) pinned last — resolves the doc's edge-case "not sure" |
| Keyword only in `en` description matched | unit test 3 |
| Save: one Profile, `candidateId` = caller, suggested ids, every non-deleted award/reference | integration "save mode creates one profile…" (deleted award excluded, `toHaveLength(1)`) |
| No `name` → `/^Tailored \d{4}-\d{2}-\d{2}$/`; `name: "Frontend"` → `Frontend` | integration save test (regex) + "uses the body name" (`'  Frontend  '` → `Frontend`) |
| `save` absent → zero Profile writes, 200 | integration suggest test (`countDocuments` 0) + no-keyword test suggest half |
| `save: true`, no known keyword → 400 VALIDATION_ERROR at `jobDescription`, zero writes | integration no-keyword test |
| Ownership: foreign / soft-deleted entry never in sections/suggested; body `candidateId` of another user no effect | integration suggest test: foreign experience + foreign project + deleted experience all matching every keyword absent from `JSON.stringify(data)`; body `candidateId` = other user's id sent |
| Missing / empty / non-string `jobDescription` → 400 at `jobDescription`; `name` 101 → 400 at `name` | integration `it.each` (4 cases) |
| `npm test`, `npm run build` pass; lint ≤ baseline, none in changed files | Commands above: 880/880, build exit 0, lint 272 = base 272, touched-files exit 0 |
| Behavior 1 (verifyToken, general limiter only) | `/cv` router already behind `verifyToken` (`src/routers/api/v1/index.ts`); 401 test; no limiter added |
| Behavior 9 (localized messages) | `t('cvTailor.*', req.lang)` keys in both `en.ts` / `vi.ts` |
| comments per code-comments.md | Added: file-overview JSDoc on both new src files (author/see tags match neighbouring files' existing style), `fieldText` JSDoc (WHY: both langs), `//` newline-join reason, `//` undated-entry floor reason, `//` candidateId strip reason, test-file overview (WHY real Mongo) + copied `withTimeout` mock reason. No `(#N)` refs, no WHAT-only comments. |

## Review
`/code-review medium` on the working-tree diff (new files `git add -N`'d so they're included). 7 findings:
1. Save mode doesn't call `ensureDefaultProfile` → **false positive vs spec**: `POST /profile/create` doesn't either; `cv-profiles.md` Behavior 3 synthesizes the default only on `GET /` when the caller has *no* profile, so a tailored profile behaves exactly like a manually created one. Changing it would contradict the existing feature doc.
2. No max length on `jobDescription` (CPU) → noted, not done: JD is scanned once per alias (not per entry; per-entry work is on the short entry text); same unbounded input as `ats-check`'s `jobDescription`; body capped at 1mb by `REQUEST_BODY_LIMIT`. Spec sets no limit → would be a contract change; listed under Noticed.
3. `checkSectionIds` re-queries ids just loaded → **intended**: spec Behavior 7 requires save to go through `handlerCreate` so the cv-profiles ownership check applies. Race (entry deleted between reads) → 400, acceptable.
4. Full-document read instead of projection → cleanup, Noticed.
5. `idsOf` duplicates `ensureDefaultProfile`'s local helper → cleanup, Noticed (that helper is a closure, not exported; extracting it = refactor outside SmallestDiff).
6. `idsOf` typed `TailorEntry[]` + String() ids → cleanup, Noticed (`checkSectionIds` expects strings — it calls `id.toLowerCase()`).
7. DB access inline in handler, not a service → cleanup, Noticed (matches the sibling `candidate_me/ats-check.ts` handler shape).
No `security` label on #510 → no `/security-review`.

## Supersedes: none
## Still open: none
(grep of the active diagram for `#510` / `tailor`: only the `cv-tailor` row.)

## Noticed, not done
- Optional `.max()` on `jobDescription` for both `cv/tailor` and `cv/ats-check` (review #2) — needs an operator decision on the limit.
- Projection for the ranking read (review #4), shared ids helper with `ensureDefaultProfile` (#5/#6), service extraction (#7).

## Dead ends
- Test helper typed `mongoose.Model<never>` → TS2769 on `deleteMany({})`/`find({})`; switched to `Model<Record<string, unknown>>`.
