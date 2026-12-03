# 2026-12-04 - profile-share-links (verdict)
Worker: verifier · Node: `profile-share-links` · Verdict: **SEAL**

## Isolation proof
Fresh spawn by the /todo coordinator via the Agent tool, model sonnet, description "verify_seal profile-share-links"; no implement-pass context.

## Re-run
none — audit-only; node is not outward-facing (no push/publish/external call), note output verbatim and matches `doctrine/MEMORY.md`.

## Cited
- Commands match MEMORY.md: `npm test`, `npm run build` (Typecheck = inside Build, exit 0), `npm run lint`, targeted `npx jest ...`.
- `npm test`: `Tests: 901 passed, 901 total`; 5-suite run `Tests: 94 passed, 94 total`; new file `Tests: 14 passed, 14 total`.
- Lint: `✖ 271 problems` ≤ baseline 274; per-file error lines all outside changed hunks, none in new files; candidate_me/index.ts 29 → 28.
- Feature doc criteria, one by one (note `## Acceptance` table): create/foreign-404, list+meta, revoke → unknown body, private 404 vs `?share=` 200 filtered, fixed-clock expiry, cross-candidate 404, visit shareLinkId/profileId/viewCount once per IP, existing suites, build/lint, validation (expiresAt/label/default), PDF 200/404, api-docs, Behavior 9 cleanup, Behavior 10 docs. All cite named passing tests.
- Comments per code-comments.md: row present with per-file list, `grep` for `(#N)` refs cited.
- `## Feature doc`, `## Review` (9 findings each fixed / false positive / noticed), `## Supersedes: none`, `## Still open`, `## Seal gate: none` present. No doctrine proposal. No cut output.

## Missing
none.

## Forbidden states
None hit (node on diagram, evidence present, no code in haven/, no ratchet regression, single verdict).

## Proportionality
Extra `redactUrl` log redaction (also covers pre-existing `?token=`) comes from a security review finding on the new token and is small; accepted.

## For the operator (not blocking)
- `public-profile.md` rules 3-5/7 and `profile-visits.md` rule 1 still say "private → 404" without the share-link exception; update with operator confirmation.
- Noticed items in the implementer note (per-link 24h dedup, revoke on soft-deleted profile).
