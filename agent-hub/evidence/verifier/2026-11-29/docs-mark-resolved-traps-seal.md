# 2026-11-29 - docs-mark-resolved-traps - SEAL
- Worker: verifier · Version: 0.1.0
- Node: `docs-mark-resolved-traps` (`haven/diagrams/dev-loop.prime-mermaid.md`)
- New PM status: SEALED (row archived to `haven/diagrams/dev-loop-archive.md`; oldest pointer `dedup-visits` trimmed to keep 20, its full row already in the archive)
- Implementer note: `evidence/implementer/2026-11-29/docs-mark-resolved-traps.md`

## Isolation proof
Fresh Agent-tool spawn; the dispatch task string opens "You are the agent-hub VERIFIER, an independent subagent: you never saw the implementer's reasoning" and names issue #505 + the implementer note path. That text isn't in the implementer's `/todo #505` prompt. No implementer reasoning was in context.

## Reasoning
The dispatcher asked for a `git diff` check of the file:line and PR/sha claims, so I read the diff for this docs-only node as well as the note.

| Criterion | Evidence |
|---|---|
| Prod-port row starts `Resolved` + file + PR | Diff: `Resolved (#115, \`e003ec3\`) ... (\`src/server.ts:113\`)`. `sed -n 113p src/server.ts` → `const _portNumber = process.env['LOCAL_PORT'] ? portNumber : _env !== 'production' ? portNumber : 3008;`. `git log -1 e003ec3` → `fix(prod): respect LOCAL_PORT + anchor public write paths to __dirname`; `5564e25 Merge pull request #115`; `git merge-base --is-ancestor e003ec3 HEAD` ok |
| Write-paths row starts `Resolved` + file + PR | Diff cites #115 `e003ec3` + #432. `uploadImages.middleware.ts:30` → `export const IMAGE_UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads', 'images');`. `uploadCV.middleware.ts:26` → `export const CV_UPLOAD_DIR = path.join(__dirname, '..', 'storage', 'cv');`. `git show --stat e003ec3` touches `uploadCV`, `uploadImages`, `server.ts`, `createPDF.ts` |
| Public-files row starts `Resolved` + file + PR | Diff cites #432 `cf0b416`. `createPDF.ts:55` → `// Buffer only, never written under public/ ...`, and `grep 'writeFile\|fs\.'` in createPDF.ts finds nothing. `server.ts:119` → `const moved = moveLegacyCvUploads();`. `cf0b416 fix(cv): stop serving generated PDFs and uploaded CVs from public/` is an ancestor of HEAD, and `bd993b3 Merge pull request #432` |
| Resolved count 4 → 7 | `git show HEAD:agent-hub/doctrine/domains/PROJECT.md \| grep -c '^\| .*\| Resolved'` → `4`; working tree → `7` |
| Table not broken | The diff shows 3 rows replaced, each still having 3 cells. Only the last cell changed |
| No regression | `git diff --stat` → only `PROJECT.md` + diagram (no `src/`). The note's `Tests: 842 passed, 842 total` and the build reaching `copy` both use MEMORY.md commands verbatim, with nothing cut |
| comments per code-comments.md | n/a: no code touched |

- Step 4 (command matches MEMORY.md): `npm test` and `npm run build` (Typecheck = inside Build) match.
- Step 5 (output cut): no `...` or "truncated" in the outputs. The build output is the tail, and the note explains why reaching `copy` means `tsc` passed.
- Step 6 Supersedes: note says `none`, and the active diagram has no other #505 row.
- Step 6b: `## Feature doc: none`. A docs-only hub change needs no feature doc.
- Step 6b2: `## Review: skipped — docs` is allowed because this is a `docs` task.
- Forbidden states: ADHOC_WORK no (node exists on the diagram). NO_EVIDENCE no. EDIT_UNVERIFIED no. CODE_IN_HAVEN no (only a table row in haven). DIAGRAM_DRIFT no (IN_PROGRESS → SEALED).
- Seal gate: no outward-facing action.
- Proportionality: 3 cells and 1 diagram row, the minimum the node needs.
- Nit (not blocking): `src/public/pdf/` and `src/public/uploads/cv/` still exist with only `.gitkeep` (`git ls-files src/public`). That matches the row's claim that nothing personal is served from there now.

## Re-run
none: audit only, plus read-only `git diff`/`git log`/`sed -n` checks of the cited lines that the dispatcher asked for. No build/lint/test was re-run.
