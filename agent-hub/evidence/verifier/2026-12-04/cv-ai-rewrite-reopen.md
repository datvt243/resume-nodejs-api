# 2026-12-04 - cv-ai-rewrite (verifier verdict) - REOPEN
Node: `cv-ai-rewrite` (#515) · Round 1 · Note audited: `evidence/implementer/2026-12-04/cv-ai-rewrite-diff.md` (+ plan)

## Verdict: REOPEN
forbidden_hit: `EDIT_UNVERIFIED` (a claimed-done criterion that is not done)

## Missing
- Feature doc `## Acceptance criteria` last bullet: "`.env.example` and `CLAUDE.md`'s env list document `AI_REWRITE_API_KEY` and `AI_REWRITE_MODEL` as optional." The note's own Acceptance row says: "`.env.example`: NOT done". `git status --short .env.example` is empty (file unmodified). The criterion is therefore unmet; a permission denial on the implementer's Read is not evidence. Fix: append the two optional vars (e.g. via Bash `cat >>`/Edit/Write without a Read, or ask the operator to grant it), or have the operator amend the doc criterion and record the answer under `## Feature doc changed`.

## Criteria audit (all others cited in note, audit-only)
- Test criteria (503 off x2, own experience/project 200 keys, 5->3 / 0->503, payload exclusions, redaction, 404 x3, 400 x3, client reject 503, unchanged description/updatedAt, 21st request 429 + bucket sharing): each matched to a verbatim passing test name. OK.
- `npx jest src/__tests__/middlewares`: covered by full run 87/87, 991 tests (rateLimit.test.ts in the 3-file run, 40 passed). OK.
- `npm test`, `npm run build` (exit 0, Typecheck = inside Build), lint 259 <= baseline 274, per-file table shows 0 new, rateLimit.test.ts 13 -> 13. OK.
- Comments per code-comments.md: stated in note; OK.
- `## Review`, `## Feature doc`, `## Supersedes: none`, `## Still open: none`, command match with doctrine/MEMORY.md: present. OK.
- Full-run-1 flakes explained with isolated passing reruns. OK.
- Proportionality: rateLimit fallback fix touches every limiter, justified by feature-doc edge case + CLAUDE.md; acceptable.

## Not blocking (for the next note)
- Live provider smoke test (API version / beta header / default model) unverified; fetch mocked. Recorded as Noticed by implementer; operator call before prod.

## Isolation proof
Spawned fresh via Agent tool, description "agent-hub VERIFIER worker for cv-ai-rewrite, round 1, blank context" (the implementer pass had no such spawn).

## Re-run
none (audit-only; node is not outward-facing, note output verbatim, command matches doctrine).

## PM status
Unchanged (`cv-ai-rewrite` stays PENDING/IN_PROGRESS; REOPEN is a verdict, not a state). Feature doc stays draft.
