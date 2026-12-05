# 2026-11-28 - project-default-sort-company (plan + diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `project-default-sort-company` (new PENDING row, added on this branch) · Task: `/todo #502` — "feat(project): default sort company → personal before startDate for entries without order" · Branch: `feature/502-default-sort-company` (cut from `staging` @ 2005465)

## Hub bytes before: 101741

## Feature doc: doctrine/features/cv-section-crud.md
Rules 15b–15c + the #502 acceptance criteria / edge cases, written by analyst pass 0 (`evidence/analyst/2026-11-28/project-default-sort-company-spec.md`, `spec_ready`). The analyst flagged one choice (the type step also breaks ties between equal `order` values, frontend parity, replacing #413's "equal order → startDate" for projects). Operator asked in the main session: A (match frontend) or B (literal issue). Operator answer verbatim: "A". Doc already says A → no doc change.

## Prior fixes
n/a — feat, not fix/hotfix.

## Slug check
`grep -n "502\|project-default-sort" haven/diagrams/dev-loop-archive.md` → no output. No other active row cites #502.

## Acceptance criteria self-check (step 5)
Every #502 criterion maps to `npx jest src/__tests__/services/manualOrder.test.ts`, `npm test`, `npm run build`. The HTTP criteria (owner list, `api/me`, `download-pdf?format=json`, explicit `?sort` wins) are all served by the one comparator. See the coverage row below. No rewrite needed.

## Diff
| File | Why |
|---|---|
| `src/services/index.ts` (`byManualOrder`) | Adds a company-first step (`companyFirst`, module-level) between `order` and `startDate`: `type === 'company'` → 0, anything else (personal, missing, unknown) → 1. JSDoc updated. Education has no `type` path (`grep -n "type" src/models/education.model.ts` → only `type:` schema declarations, no `type` field) → every education entry gets rank 1 → the step never changes education order (rule 15c). |
| `src/__tests__/services/manualOrder.test.ts` | 4 new `byManualOrder` cases: the frontend fixture (+ company with no startDate), ordered personal before unordered company, tie on `order` broken by type, everything ordered → exact `order` sequence. The existing education-shaped cases are left as they were. |

```diff
+const companyFirst = (e: { type?: unknown }): number => (e.type === 'company' ? 0 : 1);  // module level, above the JSDoc (post-review fix 1)
-export const byManualOrder = (a: { order?: unknown; startDate?: unknown }, b: { order?: unknown; startDate?: unknown }): number => {
+export const byManualOrder = (
+  a: { order?: unknown; type?: unknown; startDate?: unknown },
+  b: { order?: unknown; type?: unknown; startDate?: unknown },
+): number => {
   const orderA = typeof a.order === 'number' ? a.order : Infinity;
   const orderB = typeof b.order === 'number' ? b.order : Infinity;
   if (orderA !== orderB) return orderA - orderB;
+  const typeA = companyFirst(a);
+  const typeB = companyFirst(b);
+  if (typeA !== typeB) return typeA - typeB;
   return (Number(b.startDate) || 0) - (Number(a.startDate) || 0);
 };
```
`git diff --stat -- src` → `src/__tests__/services/manualOrder.test.ts | 26 +++`, `src/services/index.ts | 14 ++++++----`, `2 files changed, 36 insertions(+), 4 deletions(-)`.

## Command
From `doctrine/MEMORY.md`, run from the repo root:
- `npx jest src/__tests__/services/manualOrder.test.ts`
- `npm test`
- `npm run build` (Typecheck = inside Build)
- `npm run lint` (run as `npx eslint .` = the script body), plus `npx eslint src/services/index.ts src/__tests__/services/manualOrder.test.ts`

## Output
`npx jest src/__tests__/services/manualOrder.test.ts` (tail):
```
    ✓ treats a null order (never reordered) like a missing one
    ✓ puts unordered company projects before personal or untyped ones, each by startDate newest first
    ✓ keeps an ordered personal project before an unordered company one (1 ms)
    ✓ breaks a tie on order by type before startDate
    ✓ uses the exact order sequence when every project is ordered
  baseFindDocument with manualOrder
    ✓ without limit, returns every entry in display order (1 ms)
    ✓ with limit, pages over the display order and counts every entry
    ✓ an explicit sort still wins (1 ms)
...
Test Suites: 1 passed, 1 total
Tests:       21 passed, 21 total
```
`npm test` (tail):
```
Test Suites: 76 passed, 76 total
Tests:       830 passed, 830 total
Snapshots:   0 total
Time:        30.747 s, estimated 37 s
Ran all test suites.
```
`npm run build > /dev/null 2>&1; echo "build exit $?"` → `build exit 0`

`npx eslint .` (tail): `✖ 273 problems (273 errors, 0 warnings)`.
`npx eslint` on the 2 touched files:
```
  306:95  error  'unknown' overrides all other types in this union type   @typescript-eslint/no-redundant-type-constituents
  333:5   error  Promises must be awaited, ...                            @typescript-eslint/no-floating-promises
✖ 2 problems (2 errors, 0 warnings)
```
The same file on base (`git stash push -- src`, then lint, then pop):
```
  300:95  error  'unknown' overrides all other types in this union type
  327:5   error  Promises must be awaited, ...
```
These are the same 2 errors. Each moved +6 lines because of the diff's 6 added lines above them. Neither is in the changed `byManualOrder` range. 0 errors in the test file.

## Acceptance
| Criterion (`cv-section-crud.md` #502) | Evidence |
|---|---|
| `manualOrder.test.ts` passes, with frontend fixture `[personal 2024, company 2020, (no type) 2025, company 2023]` → `company 2023, company 2020, (no type) 2025, personal 2024` | New case `puts unordered company projects before…` ✓. Expected list `['company2023','company2020','companyNoDate','untyped2025','personal2024']`: the same fixture plus the no-startDate edge case. `Tests: 21 passed, 21 total` |
| Ordered personal still before unordered company | `keeps an ordered personal project before an unordered company one` ✓ |
| Existing education cases keep their expected output | The first 3 `byManualOrder` cases + the `baseFindDocument` cases are unchanged and pass (output above) |
| `npm test` passes, `npm run build` succeeds | `Tests: 830 passed, 830 total`, `build exit 0` |
| HTTP: owner list without `?sort`, `api/me` `projects`, `download-pdf?format=json` `projects` → C1, P1 | All of them use the one comparator. `grep -rn "byManualOrder" src` → `src/services/index.ts:159` (`find.sort(byManualOrder)`, paged), `:169` (unpaged), `src/candidate_me/index.ts:229` (`handlerGetAboutMe`, which feeds `api/me` + public PDF + owner export + ATS check, per the analyst code map). Ordering covered by the unit case above |
| Explicit `?sort=-startDate` → P1, C1 | Unchanged path: `an explicit sort still wins` ✓ (`useManualOrder = manualOrder && !sort`) |
| Edge: company with no startDate → after dated companies, before personal | `companyNoDate` sits 3rd in the fixture case ✓ |
| Edge: equal `order`, personal + company → company first | `breaks a tie on order by type before startDate` ✓ (operator choice A) |
| Edge: everything ordered → exact `order` sequence | `uses the exact order sequence when every project is ordered` ✓ |
| Edge: `?profile=` subset → same relative order | The comparator is a pure pairwise function, so a subset keeps its relative order. Same call site `candidate_me/index.ts:229`. No new test |
| Lint: ≤ 274, none new in changed files | 273 total. 2 in `index.ts`, both pre-existing (base 300/327 → 306/333) |
| Comments per code-comments.md | One JSDoc on an exported function, updated to give the WHY (education no-op, frontend parity). No issue refs, no history narration |

## Supersedes: none
`grep -n "502" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Review
`/code-review medium` was run (built-in skill, forked). It reported 0 correctness/security findings and 4 cleanup findings:
1. `typeRank` closure was re-created on every compare and called 4× → **fixed**: hoisted to the module-level `companyFirst` (`src/services/index.ts`, above the `byManualOrder` JSDoc), with each side ranked once. Re-run below.
2. Hardcoded `'company'` instead of `PROJECT_TYPES` → **not done, by choice**. `'company'` is the enum value itself. A new type would need a ranking decision anyway, which an import can't make. Importing a model constant into `services/index.ts` would only add a dependency. Listed under Noticed.
3. Project-only rule sits in a comparator shared with education → **not done, by choice** (SmallestDiff). Education has no `type`, so it is a no-op there. The JSDoc says so. A per-collection comparator map is a refactor no criterion asks for. Listed under Noticed.
4. No endpoint-level test → **false positive for the stated scenario**. If `type` is missing (lean, or no projection), `companyFirst` returns 1 = personal, which is exactly spec rule 15b ("missing = personal"), so the order stays correct. Every endpoint goes through the same comparator (grep in Acceptance).

Re-run after fix 1:
```
npx jest src/__tests__/services/manualOrder.test.ts → Tests:       21 passed, 21 total
npm test → Test Suites: 76 passed, 76 total / Tests:       830 passed, 830 total
npm run build → build exit 0
npx eslint . → ✖ 273 problems (273 errors, 0 warnings)
npx eslint <2 touched files> → 309:95 no-redundant-type-constituents, 336:5 no-floating-promises, ✖ 2 problems (same 2 pre-existing, now +9 lines vs base 300/327)
```

## Noticed, not done
- The 2 pre-existing lint errors in `src/services/index.ts` (now 309, 336), part of the 273 baseline.
- Review cleanup 2 (`PROJECT_TYPES` coupling) and 3 (per-collection comparator): see above.

## Dead ends: none

## Seal gate
none — no outward-facing action (no commit/push). Code was shown in the session.
