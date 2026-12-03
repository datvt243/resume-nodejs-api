# 2026-12-04 - cv-snapshots (implementer plan)
Worker: implementer · Node: `cv-snapshots` (#514) · Branch: feature/514-cv-snapshot-history

## Hub bytes before: 102160
## Feature doc: doctrine/features/cv-snapshots.md
Open questions: all 7 answered (operator, round 2). Acceptance criteria = the doc's `## Acceptance criteria` (node row points to it). Self-check (pick_next 5): every criterion names a request + expected status/field or a command from doctrine/MEMORY.md — no ambiguity/underspecification/coverage gap found; not rewritten.

## Node
Added `cv-snapshots` PENDING to haven/diagrams/dev-loop.prime-mermaid.md (slug not in dev-loop-archive.md: `grep -c` → 0).

## Code anchors (grep-confirmed)
- src/candidate_me/index.ts `fnExportPDF` — hook after each successful render (docx / ats / classic|modern); renderers throw on failure (no internal catch), so a failed render never reaches the hook.
- src/candidate_me/index.ts `resolveVisitProfileId` — reused to get the profile actually applied (same own + non-deleted + 24-hex rule as `handlerGetAboutMe`'s filter) without changing `handlerGetAboutMe`.
- New: src/models/cvSnapshot.model.ts, src/candidate_me/cv-versions.ts (service + handlers, sibling of ats-check/cv-tailor which cv.route.ts already mounts).
- src/routers/api/v1/cv.route.ts — `/versions`, `/versions/:id` (already behind verifyToken at index.ts `/cv`).
- src/models/application.model.ts + application.validate.ts + application.service.ts — `snapshotId` like `profileId`, ValidationError at `snapshotId` like cover-letter's `applicationId`.
- src/candidate/candidate.service.ts — account delete `deleteMany`.
- src/config/swagger.config.ts, src/locales/{vi,en}.ts, .claude/rules/{api,models}.md.

## Prior fixes: n/a (feature)
