# Analyst note: flaky integration tests (#557) — no_feature

## Task (verbatim)
GitHub issue #557, label `bug`: "fix flaky integration tests timing out at 5000 ms under full-suite load". `/release` gate (`npm test` after `npm ci`, Node 22.23.2) failed with 3 integration tests hitting Jest's default 'Exceeded timeout of 5000 ms': auth.http.test.ts 'rate-limits change-password with the shared auth limiter (11th request -> 429)'; application.http.test.ts:198 'runFollowUpSweep > overlapping sweeps mail a due row once'; cvSnapshot.http.test.ts:281 'Application snapshotId > rejects another candidate's snapshot with 400 at snapshotId...'. Each passes alone; a different set fails per full run, also on plain staging (818eb94). GitHub CI passed. Fix the root cause so `npm test` is reliably green under full-suite load.

## Outcome
`no_feature`. Nothing written under doctrine/features/, no INDEX change.

## Why
The task is test infrastructure (Jest config / integration harness): the default 5000 ms per-test timeout in `jest.config.ts` (no `testTimeout`, no `maxWorkers`) is too tight for MongoMemoryServer-backed HTTP tests when many Jest workers run in parallel. No product behavior changes; the touched tests belong to existing documented features (account-settings, job-applications, cv-snapshots), whose Behavior is not altered.

## Doc path
none

## Sources read
agent-hub/haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}; agent-hub/doctrine/features/INDEX.md; agent-hub/doctrine/MEMORY.md (test commands); jest.config.ts; src/__tests__/integration/ (listing, grep for timeouts/bcrypt).

## Code map (for the implementer, hints not spec)
- `jest.config.ts:1-20` — no `testTimeout`/`maxWorkers`; candidate fix site (e.g. `testTimeout` raised, or fewer workers for integration).
- `src/__tests__/integration/*.http.test.ts` — 7 files, each starts its own MongoMemoryServer; no per-file `jest.setTimeout` found by grep.
- Likely slow paths: 11 sequential authenticated requests (bcrypt, 12 rounds per CLAUDE.md) in the auth rate-limit test; unverified, implementer should measure.

## Questions + answers
None. Fix choice (higher timeout vs lower bcrypt rounds in test env vs fewer workers) is an implementation decision, not a Behavior question. Do not weaken production bcrypt rounds (security invariant).

## Isolation proof
Fresh blank-context subagent; saw only the task text and hub files above, no implementer reasoning or main-session history.
