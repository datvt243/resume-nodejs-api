# 2026-11-29 - docs-mark-resolved-traps
- Worker: implementer · Version: 0.1.0
- Node: `docs-mark-resolved-traps` (`haven/diagrams/dev-loop.prime-mermaid.md`)
- Task: `/todo #505` — "docs(agent-hub): mark resolved traps in PROJECT.md" (issue body: mark the 3 fixed Traps rows — prod port 3008, relative `src/public/...` write paths, personal files under `public/` — as Resolved with the fixing file/PR, like the other resolved rows)
- Branch: `chore/505-mark-resolved-traps` (base `staging` @ `469a634`)

## Hub bytes before
101503

## Feature doc
none — docs-only change to hub doctrine, no product feature touched

## Acceptance criteria clarified
before: "baseline 3 → 6" → after: "baseline 4 → 7" — the baseline really has 4 Resolved rows (Chrome, CORS, body limit, lint)

## Diff
| File | Why |
|---|---|
| `agent-hub/doctrine/domains/PROJECT.md` | 3 Traps rows: last cell replaced with `Resolved (#PR, sha): <fix + file:line>` |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | new node row `docs-mark-resolved-traps` (IN_PROGRESS) |

No `src/` file touched (`git diff --stat` = these 2 files only).

## Fix provenance (how the PR/sha were found)
`git log --oneline --all -i --grep='LOCAL_PORT\|prod-port\|src-public-write\|hardcoded-src\|out of public'` →
```
5564e25 Merge pull request #115 from datvt243/fix/prod-port-ignores-local-port
e003ec3 fix(prod): respect LOCAL_PORT + anchor public write paths to __dirname
```
`git log --oneline --merges --ancestry-path cf0b416..HEAD | tail -1` → `bd993b3 Merge pull request #432 from datvt243/383-generated-pdfs-uploaded` (`cf0b416 fix(cv): stop serving generated PDFs and uploaded CVs from public/`).

Cited code lines at HEAD `469a634`:
```
src/server.ts:113   const _portNumber = process.env['LOCAL_PORT'] ? portNumber : _env !== 'production' ? por…
src/server.ts:119   const moved = moveLegacyCvUploads();   (line 120 = its logger.info)
src/middlewares/uploadImages.middleware.ts:30  export const IMAGE_UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads', 'images');
src/middlewares/uploadCV.middleware.ts:26      export const CV_UPLOAD_DIR = path.join(__dirname, '..', 'storage', 'cv');
src/services/createPDF.ts:55    // Buffer only, never written under public/ — express.static would serve it without auth.
```

## Command
`npm test` · `npm run build` (Typecheck = inside Build)

## Output
`npm test`:
```
Test Suites: 76 passed, 76 total
Tests:       842 passed, 842 total
Snapshots:   0 total
Time:        20.567 s, estimated 24 s
Ran all test suites.
```
`npm run build` (tail; `copy` only runs after `tsc &&` succeeds):
```
> resume-nodejs-api@2.11.0 copy
> cp -R ./src/public ./dist/
```
`grep -c '^| .*| Resolved' doctrine/domains/PROJECT.md` → before `4`, after `7`.
Column check on the 3 edited rows (`awk -F' \\| '` field count) → `3`, `3`, `3`.

## Acceptance
| Criterion | Evidence |
|---|---|
| Prod-port row marked Resolved + file/PR | Resolved count 4 → 7; row cites #115 `e003ec3`, `src/server.ts:113` (line shown above) |
| Write-paths row marked Resolved + file/PR | cites #115 `e003ec3` + #432, `uploadImages.middleware.ts:30`, `uploadCV.middleware.ts:26` (lines shown above) |
| Public-files row marked Resolved + file/PR | cites #432 `cf0b416`, `createPDF.ts:55`, `uploadCV.middleware.ts:26`, `server.ts:119` (lines shown above) |
| Table not broken | 3 cells on each edited row |
| No regression | `Tests: 842 passed, 842 total`; build reached `copy` |
| comments per code-comments.md | n/a — no code comments added/changed (no `src/` diff) |

## Supersedes
none — `grep -n '505\|resolved-traps' haven/diagrams/*.md` returned no rows before this node was added

## Review: skipped — docs

## Noticed, not done
- The Traps table has no `Anchor` column (the `implement` step 8–9 format); I didn't add one (out of scope).
- The lint row's "Resolved 2026-09-18 … `n/a`" text is itself stale (`npm run lint` exists, see `doctrine/MEMORY.md`); not part of #505.

## Dead ends
- First test run used `CI_NO_CHROME=1 npm test` — not the verbatim MEMORY.md command; re-ran plain `npm test` (output above is that run).

## Seal gate
none — no outward-facing action (no commit/push)
