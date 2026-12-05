# cv-snapshot-account-fields — plan (implementer, pick_next)

Issue #528 · branch `feature/528-snapshot-account-fields` · node `cv-snapshot-account-fields` (PENDING, added on this branch).

## Hub bytes before: 101848
## Feature doc: doctrine/features/cv-snapshots.md (rules 15-18, #528 draft; open questions answered by operator 2026-12-05)

## Acceptance (pointer + copy of cv-snapshots.md #528 bullets)
- `npx jest src/__tests__/integration/cvSnapshot.http.test.ts` passes with new cases:
  - export PDF → change only `visitDigestSentWeek` / only `isPublic` / only `emailVerified` → export again → count unchanged;
  - stored snapshot `data` has none of `visitDigestSentWeek, visitDigestEmail, emailVerified, isPublic, slug, cvFile, deletedAt`;
  - `?format=json` `data` still contains `isPublic`, `slug`, `emailVerified`;
  - a change to `firstName` still stores a new snapshot;
  - newest snapshot seeded in pre-#528 shape (with account fields), CV unchanged → export → count unchanged.
- `npm test`, `npm run build` exit 0; `npm run lint` ≤ 274 baseline, none in changed files.

## Plan
`src/candidate_me/cv-versions.ts` `handlerRecordSnapshot`: strip the 7 top-level keys from `input.data` once (shallow copy), use the stripped data for both the duplicate compare (stripping `newest.data` too, Q3) and `create`. `format=json` path in `index.ts` untouched. Tests in `cvSnapshot.http.test.ts` "recording on export".
