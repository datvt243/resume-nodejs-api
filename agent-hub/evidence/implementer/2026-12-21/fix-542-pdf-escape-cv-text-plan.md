# 2026-12-21 - fix-542-pdf-escape-cv-text (plan)
Worker: implementer · Version: 0.1.0 · Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `fix-542-pdf-escape-cv-text`
Task: #542 Security: unescaped CV text in classic/modern PDF export allows SSRF and JS execution in server Chrome.

## Hub bytes before: 101928
## Feature doc: doctrine/features/cv-export.md — Behavior #8 (Puppeteer render, streamed only) / #9 (browser closed on failure) stay unchanged; the fix adds no contradicting behavior. Standard: doctrine/standards/pdf-export-standard.md rule 6.
## Prior fixes
- 9f51a6d — embedded Barlow as base64 @font-face (#543): fonts are now `data:` URLs, so request interception only needs to allow `data:` + normalize.css.
- 6742711 — head repaired; `<title>` already escaped via `escapeHtml` (#540). Only the title was escaped; body fields never were.
- Commands: `git log --oneline -n 8 -- src/services/createPDF.ts`, `grep -rlF 'createPDF.ts' evidence/implementer | sort | tail -3`.

## Plan
- `createPDF.ats.ts`: export the existing `sanitizeDescription`.
- `createPDF.ts`: escape title/subTitle/skills/name/contact/links/references/languages; sanitize description/introduction/career/careerGoal (mirrors the ATS template: summary + descriptions sanitized, rest escaped).
- `createPDF.ts`: one `lockDown(page)` used by `createCV` + `renderPdfBuffer`: `setJavaScriptEnabled(false)`, request interception allowing only `data:` and the normalize.css URL.
- Tests: unit (pageRender escapes) + real-Chrome (no request reaches a local listener; skipped under CI_NO_CHROME).
