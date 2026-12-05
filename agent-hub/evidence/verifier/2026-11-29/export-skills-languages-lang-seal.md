# 2026-11-29 - export-skills-languages-lang (SEAL, round 2)
- Worker: verifier · Version: 0.1.0
- Node: `export-skills-languages-lang` (`haven/diagrams/dev-loop.prime-mermaid.md`, #503, branch `fix/503-pdf-docx-export`)
- New PM status: SEALED (row archived to `haven/diagrams/dev-loop-archive.md`; the oldest pointer was trimmed so 20 remain)
- Notes audited: `evidence/implementer/2026-11-29/export-skills-languages-lang.md` (round 1, unchanged) + `evidence/implementer/2026-11-29/export-skills-languages-lang-r2.md` (round 2, re-read from disk)
- Prior verdict: `evidence/verifier/2026-11-29/export-skills-languages-lang-reopen.md`
- Feature doc: `doctrine/features/cv-export.md`, Behavior #3. This is a fix, so Status is left as is and `Last verified:` is set to `f35ad06`

## Isolation proof
Resumed round 2 via the coordinator's SendMessage: "Round 2 for node export-skills-languages-lang: re-read ... export-skills-languages-lang-r2.md from disk ... (spawn=resumed)". This context holds only my own round-1 verdict, not the implementer's reasoning. Round 1 was a fresh spawn (see the reopen note).

## Reasoning
| Criterion | Verdict | Evidence |
|---|---|---|
| (1) main/familiar first, picked names dropped | ok | round 1 tests + extracted text (unchanged) |
| (2) language level translated / legacy / empty | ok | round 1 tests + extracted text (unchanged) |
| (3) lang=en no Vietnamese label, classic + DOCX, default vi, `<html lang>` | ok | REOPEN #1 fixed with verbatim `grep -n "[À-ỹ]" src/services/createPDF.ts src/services/createDocx.ts`: only the two `@author` JSDoc lines (createDocx.ts:13, createPDF.ts:2). REOPEN #2 fixed with 2 new tests that fill every section and check the full output: DOCX `buildDocxContent lang=en with every section filled › has no Vietnamese label anywhere` (exact English headings, `Career break — Travel`, `Present`, `not.toMatch(/[À-ỹ]/)`) and classic `pageRender lang=en with every section filled › has no Vietnamese label anywhere` (9 headings, `Company: Acme`, `not.toMatch(/[À-ỹ]/)` on the full HTML) |
| (4) Behavior #3 | ok | follows from (3) |
| (5) test / build / lint | ok | `Tests: 53 passed, 53 total` (2 files); `Test Suites: 76 passed, 76 total` / `Tests: 842 passed, 842 total` (840 + 2 new); `build exit 0` (Typecheck inside Build); `✖ 273 problems` ≤ 274; touched test files `✖ 4 problems` at pre-existing createPDF.test.ts 193/202/214/224, same as base. The first round-2 run had +2 cast errors, which were fixed and recorded under Dead ends |
| (6) real PDF text both templates × langs | ok | round 1 extraction (src/services unchanged in round 2 per the diff stat) |
| comments per code-comments.md | ok | round 1 row stands; round 2 is tests only and adds no comments |
| Feature doc / Review / Supersedes / Still open | ok | doc not changed; round 2 adds no production code, so the round 1 review stands; none / none |
| pdf-export-standard 1–10 | ok | round 1 section stands. Rules 1 and 6 were broken in classic before this diff and are under Noticed |

Forbidden states: none hit. Seal gate: no outward action. Proportionality: round 2 only adds tests. Doctrine proposal: none.

## Re-run
none (audit only; the note's output is verbatim and covers every criterion)
