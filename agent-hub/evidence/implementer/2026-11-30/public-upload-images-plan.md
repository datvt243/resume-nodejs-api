# 2026-11-30 - public-upload-images (plan)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `public-upload-images`
Task: "#507 security: decide on public exposure of uploaded section images — DECISION (operator, 2026-11-30): option (a) public static serving is intended; make filenames unguessable (fully random 128-bit, drop recordId/timestamp); record decision in PROJECT.md Decisions."

## Hub bytes before: 101396

## Feature doc: none
`grep -n "uploads\|image" doctrine/features/INDEX.md` → no output. Issue label `security` (not bug/feature) → /todo pass 0 skipped.

## Prior fixes
- `a3e1f5b` — added image upload endpoint (introduced `<recordId>-<ts>-<6 random bytes>` naming).
- `e003ec3` — anchored IMAGE_UPLOAD_DIR to __dirname.
- `b19cd19`, `e1ef91e`, `6f5f8f5` — comment-only.
Command: `git log --oneline -n 10 -- src/middlewares/uploadImages.middleware.ts`. Leads only — no bug cause here, this is a decision node.

## Plan
- `uploadImages.middleware.ts`: filename → `crypto.randomBytes(16).toString('hex') + ext`; update header comment to state the decision.
- `imageUploadRoutes.test.ts`: test helper selects files by `entryId-` prefix → switch to a pre-existing-files snapshot; URL regex → `[0-9a-f]{32}`.
- Callers checked: `BaseController.ts:209` (builds `/uploads/images/<filename>`, name-agnostic), `candidate.service.ts:166` (deletes by basename from DB urls, name-agnostic). Grep: `grep -rn "uploadImages\|uploads/images\|IMAGE_UPLOAD_DIR" src`.
- PROJECT.md: Decisions row.
