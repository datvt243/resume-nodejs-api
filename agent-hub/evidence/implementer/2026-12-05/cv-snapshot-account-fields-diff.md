# 2026-12-05 - cv-snapshot-account-fields (implementer diff)
Issue #528 · branch `feature/528-snapshot-account-fields` (base `staging` @ ab96309) · node `cv-snapshot-account-fields` · plan: evidence/implementer/2026-12-05/cv-snapshot-account-fields-plan.md
Status: sealed_pending_verifier

## Hub bytes before: 101848
## Feature doc: doctrine/features/cv-snapshots.md rules 15-18 + `## Acceptance criteria` #528 bullets (analyst spec, operator answered Q1 strip+ignore, Q2 only 7 named, Q3 no migration). Not edited by this diff.

## Diff
- `src/candidate_me/cv-versions.ts`: exported `ACCOUNT_FIELDS` Set (the 7 named fields) + `withoutAccountFields(data)` (shallow, top-level keys; non-object passes through). `handlerRecordSnapshot` strips `input.data` once → used for the duplicate compare (against `withoutAccountFields(newest.data)`, both sides, Q3) and for `create({ ...input, data })`. `format=json` path in `index.ts` untouched (rule 17).
- `src/__tests__/integration/cvSnapshot.http.test.ts`: 2 existing #514 cases now expect `snapshotData` (= format=json data minus `ACCOUNT_FIELDS`, imported from source). New: "leaves account-only fields out of the stored data; format=json still returns them"; `it.each` visitDigestSentWeek/isPublic/emailVerified "stores no new snapshot when only X changed; a printed-field change still stores one"; "treats an older newest snapshot that still holds account fields as identical".
- `src/config/swagger.config.ts` CvSnapshot.data description; `.claude/rules/api.md` cv/versions rows; `.claude/rules/models.md` CvSnapshot row — wording synced to the new stored shape.

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (doctrine/MEMORY.md rows):
- `npx jest src/__tests__/integration/cvSnapshot.http.test.ts`
- `npm test`
- `npm run build` (Typecheck row = inside Build)
- `npm run lint` + `npx eslint <changed files>`

## Output (verbatim, final post-review run)
```
npx jest src/__tests__/integration/cvSnapshot.http.test.ts
Tests:       21 passed, 21 total
npm test exit 0
Test Suites: 87 passed, 87 total
Tests:       996 passed, 996 total
npm run build exit 0
npm run lint exit 1
✖ 259 problems (259 errors, 0 warnings)
(lines in lint output naming cv-versions|cvSnapshot.http|swagger.config: 0)
npx eslint src/candidate_me/cv-versions.ts src/__tests__/integration/cvSnapshot.http.test.ts → exit 0
```
Last edit after that run removed `(#528)` from 2 comments + 1 test name (code-comments.md); re-ran: cvSnapshot.http `Tests: 21 passed, 21 total`, `npm run build` exit 0, changed-file eslint exit 0.

Mutation checks (fix reverted temporarily, restored after; `git diff --stat` confirmed):
```
--- mutation A (withoutAccountFields made a no-op)
    ✕ stores one snapshot per PDF export, holding the format=json data minus account fields, frozen against later edits
    ✕ records DOCX with template=ats as classic, with lang and the applied own profile
    ✕ leaves account-only fields out of the stored data; format=json still returns them
    ✕ stores no new snapshot when only visitDigestSentWeek changed; a printed-field change still stores one
    ✕ stores no new snapshot when only isPublic changed; a printed-field change still stores one
    ✕ stores no new snapshot when only emailVerified changed; a printed-field change still stores one
Tests:       6 failed, 15 passed, 21 total
--- mutation B (strip input only, not newest.data)
    ✕ treats a pre-#528 newest snapshot that still holds account fields as identical
Tests:       1 failed, 20 passed, 21 total
```

## Acceptance
| Criterion (cv-snapshots.md #528) | Evidence |
|---|---|
| change only visitDigestSentWeek / isPublic / emailVerified → no new snapshot | it.each 3 cases ✓; fail under mutation A |
| stored data has none of the 7 keys | "leaves account-only fields out…" ✓ (loops `ACCOUNT_FIELDS`, `not.toHaveProperty`) |
| format=json still contains isPublic, slug, emailVerified | same test, `objectContaining({ isPublic: true, slug: 'dat-vo', emailVerified: false })` ✓ |
| printed-field change (firstName) still stores | it.each second half → `['Dat','Changed']` ✓ |
| pre-#528 newest snapshot, CV unchanged → count unchanged | "treats an older newest snapshot…" ✓; fails under mutation B |
| field absent vs null treated same | both stripped by key before compare (code); covered by default `visitDigestSentWeek: null` → `'2026-W49'` case |
| npm test / build pass, lint ≤ 274 none in changed files | 996/996, build 0, 259 ≤ 274, 0 in changed files |
| comments per code-comments.md | 2 `//` WHY comments, no issue refs (removed) |

Note: the dedupe cases call `handlerRecordSnapshot` directly with the real `format=json` payload (awaited) instead of a second HTTP export — the export writes after the response is sent, so a skip can't be awaited over HTTP (review finding #2/#3). The HTTP export → snapshot wiring is covered by the "leaves account-only fields out…" and existing #514 cases.

## Supersedes: none
## Still open: none

## Review
`/code-review medium` (forked) on the working-tree diff — 7 findings:
1. Use an allow-list instead (cvFileName, future fields) — false positive: contradicts operator Q2(a) "only the 7 named"; `cvFileName` is used as the download filename and kept by rule 15.
2. Legacy test raced two fire-after-send exports — fixed: direct awaited `handlerRecordSnapshot`.
3. it.each raced exports 2/3 — fixed: same.
4. `.claude/rules/models.md` CvSnapshot row stale — fixed.
5. Strip at source in `handlerGetAboutMe` — false positive: would change `format=json` output, violating rule 17.
6. ACCOUNT_FIELDS duplicated in test — fixed: exported + imported.
7. Re-strip newest.data per export / migrate — not done: Q3(a) no migration; one shallow copy per export, negligible.

## Dead ends
- First mutation-A attempt (removed strip calls via sed) → `Tests: 0 total`: noUnusedLocals compile error on the left-over helper, not a test result. Replaced with a no-op mutation (above).

## Noticed, not done
- none
