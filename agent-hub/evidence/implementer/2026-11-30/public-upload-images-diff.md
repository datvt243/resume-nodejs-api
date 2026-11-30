# 2026-11-30 - public-upload-images (diff)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `public-upload-images`
Task: "#507 security: decide on public exposure of uploaded section images — DECISION (operator, 2026-11-30): option (a) public static serving is intended; make filenames unguessable (fully random 128-bit, drop recordId/timestamp); record decision in PROJECT.md Decisions."
Branch: `fix/507-public-upload-images` (base `staging` @ 50b9b49) · Plan: `evidence/implementer/2026-11-30/public-upload-images-plan.md`

## Hub bytes before
101396

## Feature doc
none — `grep -n "uploads\|image" doctrine/features/INDEX.md` → no output. Suggest `/worker analyst "document section image upload"` (Noticed).

## Prior fixes
See plan note: `a3e1f5b` (introduced old naming), `e003ec3` (__dirname anchoring). Leads only.

## Operator decision
AskUserQuestion 2026-11-30, verbatim answer: "(a) Public + unguessable (Recommended)"; branch type: "fix".

## Diff
| File | Why |
|---|---|
| `src/middlewares/uploadImages.middleware.ts` | `filename` → `` `${crypto.randomBytes(16).toString('hex')}${ext}` `` (drops `req.params.id` + `Date.now()`; `req` → `_req`); header + filename comments state the decision and that only the allow-listed extension comes from the client name |
| `src/__tests__/candidate_profile/imageUploadRoutes.test.ts` | file selection no longer by `${entryId}-` prefix (names are random): per-test snapshot in `beforeEach`, new files = not in snapshot, removed in `afterEach`; URL assertion → `/^\/uploads\/images\/[0-9a-f]{32}\.png$/` |
| `agent-hub/doctrine/domains/PROJECT.md` | Decisions row 2026-11-30 (what, why, rejected alternative (b)) |

Callers of the filename (coverage claim): `grep -rn "uploadImages\|uploads/images\|IMAGE_UPLOAD_DIR" src` →
`src/candidate/candidate.service.ts:13,166` (unlink by `path.basename` of stored URL — format-agnostic),
`src/candidate_profile/BaseController.ts:19,195,200,201,209` (`/uploads/images/${f.filename}` — format-agnostic),
tests `candidate.service.test.ts:180-181` (fixed literal URLs, unaffected), `BaseController.test.ts:9,253` (spy), `imageUploadRoutes.test.ts` (changed). No code parses `<recordId>-` out of a name.

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (copied from `doctrine/MEMORY.md`):
- `npm test`
- `npm run build` (Typecheck row: `inside Build`)
- Lint on touched files: `npx eslint src/middlewares/uploadImages.middleware.ts src/__tests__/candidate_profile/imageUploadRoutes.test.ts`

## Output
Final run (after review fixes):
```
Test Suites: 76 passed, 76 total
Tests:       843 passed, 843 total
Snapshots:   0 total
Time:        23.863 s, estimated 26 s
Ran all test suites.
build exit=0
eslint exit=0
```
`ls src/public/uploads/images/` before and after the run → empty (no leftover test files).
First run (before review fixes) also: `Tests: 843 passed, 843 total`, build tail `> resume-nodejs-api@2.11.0 copy / > cp -R ./src/public ./dist/`, `build exit 0`.

## Acceptance
| Criterion | Evidence |
|---|---|
| (1) filename = `<32 hex>.<ext>` | middleware diff line `cb(null, \`${crypto.randomBytes(16).toString('hex')}${ext}\`)`; asserted by `imageUploadRoutes.test.ts` `toMatch(/^\/uploads\/images\/[0-9a-f]{32}\.png$/)` in "stores the images and answers 200…" for award/certificate/project → `Tests: 843 passed, 843 total` |
| (2) `npm test` + `npm run build` green | `Test Suites: 76 passed, 76 total` · `Tests: 843 passed, 843 total` · `build exit=0` |
| (3) PROJECT.md Decisions row with why + rejected alt | `doctrine/domains/PROJECT.md` Decisions table, row dated 2026-11-30 |
| Lint: no new problems in touched files | `eslint exit=0` on both touched files |
| comments per code-comments.md | 3 comments touched: middleware header (WHY: public by design + residual exposure), filename `/** */` (WHY: URL is the only access control; extension allow-listed), test `/** */` (WHY: random names → snapshot window). All WHY, multi-sentence in `/** */`, no `(#N)` refs, no narrated history |

## Supersedes
none — `grep -n "507" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Still open
none

## Review
`/code-review medium` (forked agent) — 7 findings:
1. `candidate.service.ts:166` account deletion unlinks any basename in client-set `images[]` → can delete another candidate's image whose URL is public. Real, pre-existing (not introduced here; old names were also visible on the public profile) → `## Noticed, not done`.
2. Static serving still exposes private/soft-deleted images → false positive for this node: the operator explicitly chose (a); recorded in the Decisions row.
3. Legacy files keep old names → accepted, recorded in the Decisions row (old names still carry 48 random bits; a rename needs a DB URL migration) → `## Noticed, not done`.
4. Test cleanup could delete other processes' files in the shared dir → fixed: snapshot moved to per-test `beforeEach`, removal in `afterEach` (window = one test).
5. Snapshot taken at collect time → fixed by same change.
6. `BaseController.ts:211` orphaned files if `updateOne` throws → pre-existing → `## Noticed, not done`.
7. Comment claimed nothing comes from client filename → fixed comment (extension does, allow-listed by `fileFilter`).
`/security-review` (inline, scoped to this node's diff): no HIGH/MEDIUM findings — CSPRNG 128-bit, removes `req.params.id` from the name, extension still allow-listed.

## Noticed, not done
- Cross-candidate image deletion on account delete (`src/candidate/candidate.service.ts:149-167`): filenames come from client-settable `images[]`; should only unlink files whose URLs were produced by the upload endpoint for that candidate (or validate `images[]` on update). Suggest a new security issue.
- Orphaned files when `updateOne` fails after multer wrote them (`src/candidate_profile/BaseController.ts:~209-211`).
- Legacy `<recordId>-<ts>-<hex>` files not renamed.
- No feature doc for section image upload → `/worker analyst "document section image upload"`.

## Dead ends
none

## Seal gate
none — no outward-facing action (no commit/push).

## Round 2 — REOPEN fix
REOPEN reason (verbatim, `evidence/verifier/2026-11-30/public-upload-images-reopen.md`): Lint row in `doctrine/MEMORY.md` carries `baseline: 274 errors` → note must cite the `npm run lint` total against that baseline; only touched-file eslint was cited.

### Command
`npm run lint` (from `/Users/_david/Workspace/Project/resume/resume-nodejs-api`, copied from `doctrine/MEMORY.md` Lint row), output to scratchpad; then `grep -c "uploadImages.middleware.ts\|imageUploadRoutes.test.ts"` on that output.

### Output
```
lint exit=1

✖ 273 problems (273 errors, 0 warnings)
  20 errors and 0 warnings potentially fixable with the `--fix` option.

0
```
(last line = grep count of touched files in the lint report)

### Acceptance (added row)
| Criterion | Evidence |
|---|---|
| Lint ≤ baseline 274, none in touched files | `✖ 273 problems (273 errors, 0 warnings)` (273 ≤ 274) · touched-file hits in report: `0` |

No code changed in round 2 — test/build outputs above still apply.
