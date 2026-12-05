# 2026-11-29 - export-skills-languages-lang (REOPEN)
- Worker: verifier · Version: 0.1.0
- Node: `export-skills-languages-lang` (`haven/diagrams/dev-loop.prime-mermaid.md`, #503, branch `fix/503-pdf-docx-export`)
- New PM status: unchanged (PENDING). REOPEN is a verdict, not a state, and step 11 only touches the row on SEAL
- Note audited: `evidence/implementer/2026-11-29/export-skills-languages-lang.md`
- Feature doc: `doctrine/features/cv-export.md` (Behavior #3 cited, doc not changed)

## Isolation proof
Fresh Agent spawn. Task string: "You are the agent-hub VERIFIER for the Resume API repo ... run `verify_seal` for node `export-skills-languages-lang` ... Spawn mode: fresh". That is not the implementer's `/todo` task string, and this context holds none of the implement pass's reasoning. Only the evidence note was audited; no diff was opened outside the note.

## Reasoning
| Criterion | Verdict | Evidence cited in note |
|---|---|---|
| (1) main then familiar first, picked names dropped from professional (classic, ATS, DOCX) | ok | 3 named tests (classic `prints main, familiar, then professional skills without the picked ones`, ATS `prints main and familiar skills first ...`, DOCX `lists main, familiar, professional (minus picked) ...`); extracted text `Main skills: Vue` / `Familiar skills: Go` / `Professional skills: Node` (en+vi, classic), `Other: Node` (ATS), Vue not repeated |
| (2) known level translated, legacy kept, empty gives language only | ok | tests `translates a known language level, keeps a legacy one, drops an empty one`, DOCX `English (Advanced), French (Fluent), German`; extracted `English (Advanced)` / `English (Khá)` / `French (Fluent)` |
| (3) `lang=en` classic PDF + DOCX have no Vietnamese label, default stays vi, `<html lang>` follows lang | MISSING (partial) | `<html lang="en">` and the default-vi assertions are cited. The "no Vietnamese label" claim covers every section, but its evidence is (a) one test whose regex checks only 5 words (`Kỹ năng|Ngoại ngữ|Học vấn|Trường|Hiện tại`), (b) an extraction fixture with only skills/education/languages, and (c) the coverage grep `grep -n "[À-ỹ]" src/services/createPDF.ts src/services/createDocx.ts`, reported only as a paraphrase ("no non-comment hit"). The hits were filtered by hand and are not shown. No cited test or extraction covers DOCX `lang=en` for career, experience (incl. career break), projects, certificates, awards or references, so for those sections the hidden grep output is the only evidence |
| (4) matches `cv-export.md` Behavior #3 | depends on (3) | same gap as (3) |
| (5) `npm test` + build + lint | ok | `Tests: 840 passed, 840 total` (76 suites, nothing skipped, so `atsPdfIntegration` ran); `build exit 0` (Typecheck = inside Build per MEMORY); `✖ 273 problems` ≤ baseline 274; per-file counts in touched files the same on HEAD and the `git stash` base (accepted reading, see `2026-11-17/auth-service-throw-apperror-seal.md`) |
| (6) real Puppeteer text, both templates × both langs | ok | 4 verbatim extraction blocks via `extractPdfText` |
| comments per code-comments.md | ok | row present: 2 JSDoc on exported helpers state why, the ats-check JSDoc was corrected, no `(#N)` |
| Feature doc line / not changed | ok | `## Feature doc` present, no `## Feature doc changed` |
| Review | ok | `/code-review medium`, 9 findings each fixed, marked false positive with a reason, or moved to Noticed (#5 is security but was there before this diff, recorded as needing its own issue) |
| Supersedes / Still open | ok | `none`; `grep "#503"` shows only this row |
| pdf-export-standard 1–10 | ok | each rule addressed. Rule 1 (classic `letter-spacing`, extracted `S K I L L S`) and rule 6 (classic does not escape) were there before this diff and are named under Noticed |

Forbidden states: ADHOC_WORK no (row exists) · NO_EVIDENCE no · EDIT_UNVERIFIED **yes, partial** (criterion 3's coverage claim has no verbatim output) · CODE_IN_HAVEN no · DIAGRAM_DRIFT no.
Seal gate: no outward action besides the `gh issue develop` branch, which the skill contract covers. Proportionality: the operator chose "All labels". The Other-group fix and the ATS personal-row label are fixes from the review on touched lines. Ok.
Doctrine proposal: none.

## Missing
1. Criterion 3 / Behavior #3: paste the **verbatim** output of `grep -n "[À-ỹ]" src/services/createPDF.ts src/services/createDocx.ts` (every hit with its line number, comment hits included) so the "only comments remain" claim can be audited. The recipe says a coverage claim without its output counts as missing evidence, and a paraphrase counts as hidden output.
2. Same criterion, DOCX: no cited assertion or extraction shows a `lang=en` DOCX with career, experience (incl. career break), projects, certificates, awards and references free of Vietnamese labels. Either the verbatim grep from item 1 covers it, or add a `buildDocxContent(fixture, 'en')` assertion (and/or extend the classic `lang=en` test regex) with a fixture that fills every section.

## Re-run
none (audit only; the gap is evidence that is missing from the note, so per "Re-run scope" this is a REOPEN, not a re-run)
