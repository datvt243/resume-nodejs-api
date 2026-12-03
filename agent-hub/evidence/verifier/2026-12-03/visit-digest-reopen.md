# 2026-12-03 - visit-digest (verdict)
Worker: verifier · Node: `visit-digest` (#511) · New PM status: PENDING (unchanged; REOPEN is a verdict, row not moved) · Verdict: REOPEN

## Isolation proof
Fresh Agent spawn, model sonnet, blank context; spawn description "verify_seal visit-digest" with task string naming only the node slug, note paths and hub path. This context holds none of the implementer pass's reasoning.

## Reasoning
Audited the note only (`evidence/implementer/2026-12-03/visit-digest-diff.md`), the node row (line 84), `doctrine/MEMORY.md`, the cited feature doc.
- Commands match MEMORY: `npm test` (886/886), `npm run build` exit 0 (typecheck inside Build, cited), `npm run lint` 272 <= baseline 274. Touched-file lint errors: 2 pre-existing `_id` lines in `candidate.validate.ts`, base comparison cited (25 -> 26 shift); same treatment prior seals accepted. OK.
- Behavior 6/7/8/9 + acceptance rows (PATCH validation, content, unverified mailed, skips, idempotence, Monday 00:30, failed send, SMTP unset): each cites a named passing test. OK.
- `## Feature doc`, `## Review` (all 10 findings dispositioned), `## Supersedes`/`## Still open`, `## Seal gate`: present. OK.
- Swagger / package.json rows: cited by file; OK.

## Missing
1. Criterion "Stats reused, no second aggregation": the note claims "no `aggregate(` in the file" with no search command and no output. A coverage claim without its exact command + output is missing evidence (recipe step 6). Fix: paste e.g. `grep -n "aggregate(" src/candidate/visitDigest.service.ts` and its (empty) output with exit code, and the `handlerGetVisitStats` call sites.
2. Output looks cut (recipe step 5): the prod smoke run lines end in `,...}` (elided fields of the JSON log lines) and the `npm run build` block shows only the `cp` line. Fix: paste the smoke output verbatim, full lines, and the full build tail.

Everything else is met; once these two are patched in the note no code change is needed.

## Re-run
none — audit-only; REOPEN under steps 5/6, no re-run per "Re-run scope".
