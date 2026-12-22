# 2026-12-22 - chore-547-prod-call-gate (diff)
Worker: implementer · Version: 0.1.0 · Node: `chore-547-prod-call-gate` (haven/diagrams/dev-loop.prime-mermaid.md) · Task: "fix #547" — agent-hub: implementer called production API before approval; evidence rows accept 'pre-existing' for PDF rules
Status: sealed_pending_verifier

## Hub bytes before: 101962

## Feature doc: none — agent-hub process docs, no product feature touched.

## Prior fixes
n/a — docs/chore task.

## Diff
| File | Why |
|---|---|
| `haven/workers/implementer/recipes/implement.md` | Contract NEVER rule: no production host/account calls during diagnosis/testing without recorded operator approval; reproduce locally or on staging. Step 4 seal gate now covers the whole pass incl. diagnosis. (issue suggestion 1) |
| `haven/workers/verifier/recipes/verify_seal.md` | Step 8 checks the seal gate against every action the notes record (plan, diagnosis, dead ends, output), REOPEN if an outward-facing action lacks quoted approval or `## Seal gate: none` contradicts the notes (suggestion 2). Project extensions: PDF rule outcome must be holds / n/a with reason / recorded exception; "pre-existing/out of scope/unchanged" → REOPEN (suggestion 3). |
| `CLAUDE.md` (Project extensions, PDF paragraph) | Same "not an outcome" sentence at the source rule. |
| `doctrine/standards/pdf-export-standard.md` § Enforcement | Same sentence, so (a)/(b) can't be read as allowing "pre-existing". |
| `evidence/README.md` | `## Seal gate` format: approval for every outward-facing action in the whole pass, diagnosis included. |
| `haven/diagrams/dev-loop.prime-mermaid.md` | Node row added (IN_PROGRESS). |

No `src/` change: `git diff --name-only -- src | wc -l` → `0`.

Not done on purpose: the verifier reading the raw session transcript (issue says "transcript/evidence"). `verify_seal` Re-run scope forbids whole-transcript reads and the verifier has no transcript path; the check is anchored on what the notes record, and the implementer rule makes a prod call without a quoted approval a recipe violation.

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (doctrine/MEMORY.md):
- `npm test`
- `npm run build` (Typecheck row: `inside Build`)
- `npx jest src/__tests__/integration/auth.http.test.ts src/__tests__/integration/cvSnapshot.http.test.ts` (re-run of the failing files alone)
- Lint: n/a — no `.ts`/`.js` file touched (`git diff --name-only -- src` = 0 lines); eslint does not lint `.md`.

## Output
`npm test` run 1:
```
Test Suites: 2 failed, 87 passed, 89 total
Tests:       3 failed, 1004 passed, 1007 total
Snapshots:   0 total
Time:        57.773 s
Ran all test suites.
```
(failure trace tail: `at Object.<anonymous> (src/__tests__/integration/cvSnapshot.http.test.ts:306:1)`)

`npm test` run 2:
```
FAIL src/__tests__/integration/auth.http.test.ts (27.545 s)
  ● account settings: change password / change email › rate-limits change-password with the shared auth limiter (11th request → 429)
Test Suites: 1 failed, 88 passed, 89 total
Tests:       1 failed, 1006 passed, 1007 total
```
Failing files alone:
```
Test Suites: 2 passed, 2 total
Tests:       33 passed, 33 total
```
`npm run build` → `build exit 0`.

Failures are load/timing flakes unrelated to this diff: no `src/` or test file changed (0 lines above), the set differs between two identical runs, and both files pass alone. Same auth flake recorded in `evidence/verifier/2026-12-22/fix-546-classic-pdf-letter-spacing-seal.md` ("the one failure is the auth 5s timeout shown failing on base too and 12/12 alone").

New rules present (`grep -n "production host"` + `grep -n '"pre-existing"\|"Pre-existing"'`):
```
evidence/README.md:52:  in the whole pass, diagnosis included (a production host call counts),
haven/workers/implementer/recipes/implement.md:9:- NEVER: call a production host or log in as a production account
haven/workers/implementer/recipes/implement.md:35:   NEVER rule on production hosts above), not only the diff.
haven/workers/verifier/recipes/verify_seal.md:152:   production host or login as a production account) without the
haven/workers/verifier/recipes/verify_seal.md:245:  node. "pre-existing", "out of scope" or "unchanged" is not an
CLAUDE.md:69:note, or name which one doesn't apply and why. "Pre-existing", "out of
doctrine/standards/pdf-export-standard.md:134:classic template, which doesn't claim ATS-safety"). "Pre-existing",
```

## Acceptance
| Criterion | Evidence |
|---|---|
| (1) implementer forbids prod calls during diagnosis without approval, local/staging instead | `implement.md:9` NEVER rule (+ `:35` step 4) |
| (2) verifier checks seal gate against recorded actions, not only diff | `verify_seal.md:152` (step 8 rewrite) |
| (3) "pre-existing/out of scope/unchanged" rejected as PDF rule outcome | `verify_seal.md:245`, `CLAUDE.md:69`, `pdf-export-standard.md:134` |
| (4) evidence `## Seal gate` format covers diagnosis | `evidence/README.md:52` |
| No `src/` change; tests/build unaffected | `git diff --name-only -- src | wc -l` → `0`; build exit 0; test failures flaky + pass alone (Output) |
| comments per code-comments.md | n/a — no code comment added/changed (only `.md` files) |

## Supersedes: none
`grep -n "#547" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Review: skipped — docs

## Noticed, not done
- `npm test` integration flakes (auth rate-limit test, cvSnapshot.http) under full-suite load — separate issue if wanted.

## Dead ends: none

## Seal gate: none — no commit/push/external call in this pass, diagnosis included (only local `gh issue view`/`gh issue develop` for branch setup in /todo Step 0, operator-invoked via `/todo`).
