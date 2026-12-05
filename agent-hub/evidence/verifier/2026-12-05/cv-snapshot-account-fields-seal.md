# 2026-12-05 - cv-snapshot-account-fields (verifier verdict)
Worker: verifier · Node: `cv-snapshot-account-fields` · New PM status: SEALED

## Isolation proof
Fresh subagent spawned by `/todo` pass 2 with task "agent-hub verifier worker ... verify_seal" naming the diff note path; no access to the implementer's conversation.

## Reasoning
Audited the note only (no diff opened). Commands match doctrine/MEMORY.md (jest file, npm test, npm run build = typecheck, npm run lint with baseline 274). Output verbatim, not cut.
- Printed-field-unchanged dedupe (visitDigestSentWeek/isPublic/emailVerified): it.each 3 cases; 6 tests fail under mutation A. Cited.
- Stored data has none of the 7 keys: "leaves account-only fields out" test; mutation A fails it.
- format=json unchanged (rule 17): same test asserts isPublic/slug/emailVerified present.
- Printed change (firstName) still stores: it.each second half.
- Pre-#528 newest snapshot, CV unchanged: dedicated test; fails under mutation B.
- Absent vs null: strip by key before compare; covered by default null -> '2026-W49' case.
- `npx jest cvSnapshot.http`: 21/21; npm test 996/996; build exit 0; lint 259 <= 274, 0 in changed files.
- Comments per code-comments.md: 2 WHY comments, issue refs removed.
- Feature doc cited (rules 15-18 + #528 bullets); Supersedes/Still open: none; Review present, all 7 findings resolved or false positive with reason.
- Forbidden states: none hit. Proportionality: diff limited to source, test, swagger, 2 rules docs.
- Minor: note has no `## Seal gate` line; diff is not outward-facing, so not a REOPEN reason.

## Re-run
none — audit-only; node is not outward-facing.
