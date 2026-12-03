# 2026-12-04 - cover-letter (verifier verdict)
Worker: verifier · Node: `cover-letter` (#513) · Verdict: **SEAL**
Notes audited: evidence/implementer/2026-12-04/cover-letter-plan.md, cover-letter-diff.md · Feature doc: doctrine/features/cover-letter.md

## Isolation proof
Fresh subagent spawn (round 1), task string "agent-hub VERIFIER worker ... run verify_seal for Node `cover-letter` ... spawn: fresh (round 1)"; no implementer context.

## Re-run
none — audit-only; note output verbatim, commands match doctrine/MEMORY.md (npm test / npm run build as Typecheck / npm run lint), no outward-facing action.

## Criteria (feature doc Acceptance criteria, one by one)
1. npm test + validate/service tests: `Tests: 941 passed, 941 total`, cases listed (validate + service files). cited
2. Export tests (400/404/json/lang fallback/null link/template+profile ignored): integration lines cited. cited
3. docx content-type + `*_Cover_Letter_VI.docx`: cited. 4. pdf lang=en text via pdf-parse, no CV headings: cited. 5. 401 / 400 at applicationId: cited.
6. delete/restore/403: cited. 7. public profile has no letter data: cited.
8. candidate_me/createPDF/createDocx suites: `137 passed` (plus ats suites). cited
9. build exit 0 (Typecheck row = inside Build); lint `259 problems` <= baseline 274, per-file BEFORE/AFTER identical, new files 0. cited
10. OpenAPI JSON: path, schema, `coverLetter` param. cited
- comments per code-comments.md: WHY-only comments enumerated, no (#N), opt-ins none. cited
- pdf-export-standard 10 invariants: each confirmed or n/a with reason (4, 5). cited
- Feature doc line present; operator answers recorded (4/4); `## Review` present with fixes/false-positive reasons; no security label; Supersedes/Still open present; no doctrine proposal.

## Forbidden states
None hit (ADHOC_WORK no, NO_EVIDENCE no, EDIT_UNVERIFIED no, CODE_IN_HAVEN no — no code under haven/, DIAGRAM_DRIFT resolved by this SEAL).
## Seal gate
Not outward-facing; none needed. Proportionality: diff matches rules 1-12; `createPDF.ats.ts` helper extraction + `joi.config.ts` `_id` typing justified in note (reuse / lint root cause), small.
## Noted, non-blocking
javascript: URLs in buildContactLine (pre-existing), 400-before-403 order, checkApplicationLink dup — listed under Noticed, not done; follow-up issues advisable.
## Doctrine proposal
none
