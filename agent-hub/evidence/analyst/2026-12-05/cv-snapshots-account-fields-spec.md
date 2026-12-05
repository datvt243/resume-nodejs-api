# Analyst spec — #528 CV snapshots ignore account-only fields

## Task (verbatim)
feat(cv): CV snapshots ignore account-only fields — GitHub issue #528 (label: enhancement).
Follow-up to #514 (CV snapshot history, PR #527). Problem: a snapshot stores exactly the `data`
`GET /api/v1/download-pdf?format=json` returns; duplicate skip compares that `data`, which carries
owner/account fields (`visitDigestSentWeek`, `visitDigestEmail`, `emailVerified`, `isPublic`, `slug`,
`cvFile`, `deletedAt`), so changing any makes an unchanged CV look new and pushes real versions toward
the 50 cap. Proposal: leave these out of the snapshot (stored `data` and duplicate check); keep what
renderers print. Done when: change only to `visitDigestSentWeek`/`isPublic`/`emailVerified` + export of
unchanged CV stores no new snapshot; stored `data` lacks those fields; `format=json` output unchanged;
tests. Open question: strip from stored `data` too (recommended), or only ignore in the duplicate check?

## Doc
`agent-hub/doctrine/features/cv-snapshots.md` (updated, not duplicated): rules 15–18, #528 acceptance
criteria, 2 edge cases, open questions round 1, changelog row. INDEX row updated.

## Sources read
- agent-hub/haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}
- agent-hub/doctrine/domains/PROJECT.md (Invariants, Decisions), doctrine/MEMORY.md, doctrine/features/INDEX.md, doctrine/features/cv-snapshots.md
- src/candidate_me/cv-versions.ts, src/candidate_me/index.ts, src/models/candidate.model.ts, src/models/cvSnapshot.model.ts
- src/services/createPDF.ts, createPDF.ats.ts, createDocx.ts (grep: which candidate fields are printed)
- src/candidate/visitDigest.service.ts (writer of visitDigestSentWeek)
- src/__tests__/integration/cvSnapshot.http.test.ts (describe/it list)

## Code map
- `src/candidate_me/cv-versions.ts:29-38` — `StoredSnapshot` / `SnapshotInput` types (`data: unknown`).
- `src/candidate_me/cv-versions.ts:47-72` — `handlerRecordSnapshot`: newest lookup, duplicate check (`isDeepStrictEqual(newest.data, input.data)` at :56), `create(input)` at :62, eviction. The strip/compare change lands here.
- `src/candidate_me/cv-versions.ts:75-81` — `recordSnapshotSafely` (only caller path).
- `src/candidate_me/index.ts:367-426` — `fnExportPDF`; `data` from `handlerGetAboutMe` (:394), `format=json` returns it at :399 (must stay unchanged), snapshot hook at :423.
- `src/candidate_me/index.ts:110-131,179-180` — `handlerGetAboutMe`: candidate doc minus `__v/createdAt/updatedAt/candidateId`, `password` deleted → all other candidate fields (incl. the 7 account fields, birthday/gender/marital/_id) land in `data`.
- `src/candidate_me/index.ts:41-57` — `PUBLIC_PROFILE_FIELDS` (existing allow-list for the public view; reference only).
- `src/models/candidate.model.ts:44-69` — `cvFile`, `cvFileName`, `isPublic`, `slug`, `emailVerified`, `visitDigestEmail`, `visitDigestSentWeek`, `deletedAt`.
- `src/models/cvSnapshot.model.ts:16-17` — `data: Mixed`.
- `src/candidate/visitDigest.service.ts:47-64` — Monday cron sets `visitDigestSentWeek`.
- `src/__tests__/integration/cvSnapshot.http.test.ts:81-159` — "recording on export" describe; add #528 cases here.
- Renderers: only `cvFileName` (createPDF.ts:66, createDocx.ts:247, createPDF.ats.ts:508) is used among candidate account-ish fields; `slug` hits in createPDF.ats.ts are `slugifyFilename`, not the field. None of the 7 fields nor birthday/gender/marital is printed.

## Questions + answers
Round 1 returned `needs_input` (non-objection to /todo is not a recorded answer).
Round 2 — operator answers relayed verbatim by the coordinator, 2026-12-05:
1. Strip from stored `data` too, or only ignore in the duplicate check? → (a) "Strip + ignore". → rules 15, 16, 18.
2. Exactly the 7 named fields, or every non-printed top-level field (also birthday/gender/marital/_id)? → (a) "Only the 7 named". → rule 15.
3. Existing snapshots holding those fields: leave as-is (compare strips both sides) or migrate? → (a) "Leave as-is". → rules 16, 18, edge case + acceptance case.
Result: `spec_ready`; doc Status stays draft for #528 additions (a feat spec is verified only by its node's SEAL).

## Isolation proof
Spawned blank as analyst subagent; got only the issue text + operator context line from the main session.
No implementer reasoning seen. Code read independently; Q2 (birthday/gender/marital/_id not named in the issue
but also not printed) and Q3 (pre-existing snapshots) were found here, not in the task prompt.
