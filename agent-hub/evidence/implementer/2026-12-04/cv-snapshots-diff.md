# 2026-12-04 - cv-snapshots (implementer diff)
Worker: implementer · Node: `cv-snapshots` (#514) · Branch: feature/514-cv-snapshot-history (base staging @ de4e92f)
Status: sealed_pending_verifier
Plan note: evidence/implementer/2026-12-04/cv-snapshots-plan.md

## Hub bytes before: 102160
## Feature doc: doctrine/features/cv-snapshots.md (draft, all 7 open questions answered by operator; not edited by this diff)

## Diff
| File | Why |
|---|---|
| src/models/cvSnapshot.model.ts (new) | `CvSnapshot` { candidateId, data Mixed, template, format, lang, profileId, timestamps }, `minimize: false` (keeps an empty `generalInformation: {}` so stored data deep-equals format=json), index { candidateId, createdAt -1 } — rules 2, 3 |
| src/models/index.ts | export `CvSnapshot` |
| src/candidate_me/cv-versions.ts (new) | `handlerRecordSnapshot` (dedupe vs newest on data+template+lang+profileId, create, retention N=50 skipping live-application-linked ids, count-gated), `recordSnapshotSafely` (logs, never throws), `handlerList`/`handlerGet` + `fnListCvVersions`/`fnGetCvVersion` — rules 4-10 |
| src/candidate_me/index.ts | `fnExportPDF`: resolve `format`/`template` (docx+ats → classic), render via the same 3 renderers, then `recordSnapshotSafely` (only after a successful render; json and coverLetter branches return earlier). `handlerGetAboutMe` also returns `appliedProfileId` (the ownership-checked profile it filtered by, lowercased; null = unfiltered) — rules 1, 2, 4 |
| src/routers/api/v1/cv.route.ts | `GET /versions`, `GET /versions/:id` + @swagger blocks (router already behind verifyToken at `/cv`) — rules 7-9, 14 |
| src/routers/api/v1/index.ts | download-pdf swagger description: export records a snapshot — rule 14 |
| src/models/application.model.ts, application.validate.ts, application.service.ts | `snapshotId` (ObjectId, default null), Joi 24-hex/null/'', `checkSnapshotLink` (own snapshot via idQuerySafe + withDBTimeout, else `ValidationError` at `snapshotId`; `''`→null; omitted kept) chained after `checkProfileLink` on create/update — rules 11, 12 |
| src/candidate/candidate.service.ts | account delete: `CvSnapshot.deleteMany({ candidateId })` — rule 13 |
| src/locales/{en,vi}.ts | `application.snapshotNotFound`, `cvVersion.{listed,fetched,notFound}` (vi + en) |
| src/config/swagger.config.ts | `CvSnapshot` schema, `Application.snapshotId` — rule 14 |
| .claude/rules/api.md, .claude/rules/models.md | endpoint rows, `snapshotId`, `CvSnapshot` model row — rule 14 |
| src/__tests__/integration/cvSnapshot.http.test.ts (new) | 16 cases, real in-memory Mongo; classic/ATS PDF renderers stubbed (Chrome not the subject), DOCX real |
| src/__tests__/candidate/candidate.service.test.ts | `@/models` mock gains `CvSnapshot.deleteMany`; delete test asserts it |

## Command
From doctrine/MEMORY.md, run from repo root: `npm test` · `npm run build` (Typecheck row = inside Build) · `npm run lint` · plus `npx jest <file>` for focused runs.

## Output
Final tree, `npm test` (run 2 of the final tree):
```
Test Suites: 85 passed, 85 total
Tests:       957 passed, 957 total
Snapshots:   0 total
```
Final tree, `npm test` run 1 (same tree, same code, seconds earlier):
```
FAIL src/__tests__/integration/auth.http.test.ts (25.835 s)
    ✕ rate-limits change-password with the shared auth limiter (11th request → 429) (5004 ms)
    thrown: "Exceeded timeout of 5000 ms for a test.
Test Suites: 1 failed, 84 passed, 85 total
Tests:       1 failed, 956 passed, 957 total
```
→ flake, not this diff: the test touches no changed file; alone it passed 3/3 (`Tests: 12 passed, 12 total` ×3); its own introducing note (evidence/implementer/2026-11-20/account-settings-diff.md:44) recorded it at 2532 ms alone, i.e. half its 5 s budget, so parallel load pushes it over. See Noticed.

`npm run build` → exit 0, tail:
```
> resume-nodejs-api@2.11.0 copy
> cp -R ./src/public ./dist/
```
`npm run lint` → exit 1 (pre-existing), `✖ 259 problems (259 errors, 0 warnings)` — ≤ baseline 274 and equal to the last seal's 259 (evidence/verifier/2026-12-04/cover-letter-seal.md). Changed-file check: `npx eslint src/candidate_me/cv-versions.ts src/models/cvSnapshot.model.ts src/__tests__/integration/cvSnapshot.http.test.ts` → exit 0, no output; the two pre-existing-problem files `src/candidate_me/index.ts` + `src/__tests__/candidate/candidate.service.test.ts`: `before(staging)=33 after=33` (git stash of those two files, eslint count of " error " lines, stash pop). All other touched src files: 0 problems in the full lint output.

Focused verbose run (`npx jest cvSnapshot.http candidate_me/index candidate_profile/application.service candidate/candidate.service integration/application.http --verbose`), exit 0:
```
PASS src/__tests__/candidate/candidate.service.test.ts
PASS src/__tests__/candidate_profile/application.service.test.ts
PASS src/__tests__/candidate_me/index.test.ts
PASS src/__tests__/integration/application.http.test.ts (8.721 s)
PASS src/__tests__/integration/cvSnapshot.http.test.ts (12.624 s)
Tests:       169 passed, 169 total
```
`npx jest src/__tests__/integration/cvSnapshot.http.test.ts --verbose`:
```
    ✓ stores one snapshot per PDF export, holding the format=json data, frozen against later edits
    ✓ records DOCX with template=ats as classic, with lang and the applied own profile
    ✓ records template=ats PDF as ats
    ✓ stores profileId null for a foreign ?profile=
    ✓ stores profileId null for a malformed ?profile=
    ✓ stores nothing for format=json or a cover-letter export
    ✓ skips an export identical to the newest snapshot; a different lang stores a second one
    ✓ still answers the export unchanged when saving the snapshot fails
    ✓ keeps the newest 50, evicting the oldest
    ✓ never evicts or counts a snapshot a live application links; a deleted application frees it
    ✓ answers 401 without auth
    ✓ pages newest first, without data
    ✓ returns an own snapshot with data; another candidate's, unknown and malformed ids are 404
    ✓ rejects another candidate's snapshot with 400 at snapshotId, stores an own one, keeps it when omitted and unlinks on ''
    ✓ removes the candidate's snapshots
    ✓ documents both endpoints, the CvSnapshot schema and Application.snapshotId
Tests:       16 passed, 16 total
```
Mutation check (dedupe test can fail): dedupe condition temporarily forced false → `✕ skips an export identical to the newest snapshot...` / `Tests: 1 failed, 14 skipped, 15 total`; file restored from backup, `grep -c "Math.random"` → 0.

## Acceptance
| Criterion (features/cv-snapshots.md) | Evidence |
|---|---|
| npm test passes + new tests | `Tests: 957 passed, 957 total` (final tree run 2); new file 16/16 above |
| PDF and DOCX each store exactly one snapshot whose data deep-equals format=json data, resolved template/lang/profileId | "stores one snapshot per PDF export..." (`toEqual(expected)` vs `format=json` data, `template classic, format pdf, lang vi, profileId null`); "records DOCX with template=ats as classic, with lang and the applied own profile" (lang=en, own profile id, data == format=json with same lang/profile) |
| `?profile=<foreign or malformed>` → profileId null | "stores profileId null for a foreign ?profile=" / "...malformed ?profile=" |
| docx + template=ats → template classic | "records DOCX with template=ats as classic..." ; PDF ats → `ats`: "records template=ats PDF as ats" |
| coverLetter export → none; format=json → none | "stores nothing for format=json or a cover-letter export" |
| identical consecutive → one; changing lang → second | "skips an export identical..." (`lang` list `['vi','en']`), mutation check above |
| N+1 → N, oldest gone; linked-to-live-app survives + not counted | "keeps the newest 50, evicting the oldest" (`v0` gone, first kept is `v1`); "never evicts or counts a snapshot a live application links; a deleted application frees it" (51 kept while linked, then 50 and the freed one evicted) |
| save throws → export still 200, same body/headers | "still answers the export unchanged when saving the snapshot fails" (200, `application/pdf`, body `%PDF-classic`, 0 snapshots, logger.error called) |
| list `?limit=2&page=2` → meta, ≤2, no data field, newest first | "pages newest first, without data" (`meta {page:2,limit:2,total:3,totalPages:2}`, no `data`, page 1 ids = [newest, 2nd]) |
| get own → 200 with data; foreign/unknown/`abc` → 404 | "returns an own snapshot with data; another candidate's, unknown and malformed ids are 404" |
| no auth → 401 | "answers 401 without auth" |
| application foreign snapshotId → 400 details[0].field snapshotId; own stored; PUT without → unchanged; '' → null | "rejects another candidate's snapshot with 400 at snapshotId, stores an own one, keeps it when omitted and unlinks on ''" |
| account self-delete → 0 snapshots | "removes the candidate's snapshots" (real DELETE /api/v1/candidate) + candidate.service.test `CvSnapshot.deleteMany` called with `{ candidateId: 'cand5' }` (`Tests: 13 passed`) |
| existing export + application behavior unchanged (`npx jest candidate_me/index.test.ts candidate_profile/application.service.test.ts`) | focused run: both PASS, `Tests: 169 passed, 169 total` |
| build exit 0; lint ≤ baseline, none in changed files | build exit 0; `259 problems` ≤ 274; changed-file counts above (new files 0, touched files 33 → 33) |
| /api-docs JSON has both paths + `components.schemas.CvSnapshot` | "documents both endpoints, the CvSnapshot schema and Application.snapshotId" (GET /api-docs.json through createApp) |
| Edge: CV edited after export → old content | same first test: `firstName` changed to `Changed`, `GET /versions/:id` still `Dat` |
| Edge: render failure → no snapshot | by construction: renderers throw (createPDF.ts/createDocx.ts/createPDF.ats.ts have no internal catch; `grep -n "catch\|throw"` showed only `browser.close().catch`), record call sits after the awaited render inside the same try; not separately tested |
| Edge: `?lang=fr` → stored `vi` | by construction: `lang = req.query['lang'] === 'en' ? 'en' : 'vi'` is the value stored; not separately tested |
| comments per code-comments.md | Added: model file overview JSDoc + 3 `//` WHY (frozen data, applied profile null, `minimize:false` reason) + index WHY; cv-versions.ts overview, `NEWEST_FIRST` tie-break WHY, `handlerRecordSnapshot` JSDoc (+ `shortcut:` line per ponytail convention), `recordSnapshotSafely` WHY, `handlerGet` JSDoc; index.ts: docx/ats WHY, "only reached after a successful render" WHY, `appliedProfileId` WHY; application.model `snapshotId` WHY; application.service `checkSnapshotLink` 1-line; test file overview + polling helper WHY. No `(#N)` refs, no WHAT-only comments, no stacked `//`. Opt-ins: none enabled. File header JSDoc kept on new prod files to match repo convention (opt-in OFF, not required) |
| pdf-export-standard | n/a: no renderer (`createPDF*.ts`, `createDocx.ts`) or export format changed — the same three calls with the same arguments; only branch structure (`if/else if/else` instead of early returns) and a post-render hook. Rendered bytes unchanged (DOCX rendered for real in the new test, 200) |

## Supersedes: none
`grep -nE '#514|cv-snapshots' haven/diagrams/dev-loop.prime-mermaid.md` → only line 84, this node.
## Still open: none

## Review
`/code-review medium` on the working-tree diff (forked skill), 6 findings:
1. Dedupe compares whole `data` incl. account fields (visitDigestSentWeek, isPublic, emailVerified...) → an unchanged CV after the weekly digest stores a new snapshot. **Not changed — matches spec**: features/cv-snapshots.md rule 2 says data = exactly the format=json `data`, rule 5 dedupes on that data. Changing either is a behavior decision → raised to the operator (Noticed).
2. Check-then-create race (double-click) can store 2 identical. **Accepted**, `shortcut:` comment added in `handlerRecordSnapshot` (same pattern as the visit dedupe in candidate_me/index.ts).
3. Link-vs-eviction race (`checkSnapshotLink` exists → concurrent export evicts it → app saves dangling id). **Accepted, Noticed**: needs a concurrent export while the 50th-oldest unlinked snapshot is being linked; a dangling id reads as 404, no data exposure.
4. Recording queries bypass QuerySafe/withDBTimeout. **Fixed**: candidateId goes through `idQuerySafe.safeQuery` (fail → AuthenticationError, logged); withDBTimeout not added — the response is already sent, so there is no 503 to give; a failure is logged either way.
5. Extra queries every export. **Fixed**: retention (`distinct` + `find` + `deleteMany`) runs only when `countDocuments > SNAPSHOT_RETENTION`. Hash compare not done (one indexed findOne per export).
6. Redundant Profile lookup + soft-delete race mislabel. **Fixed**: `handlerGetAboutMe` returns `appliedProfileId` (callers checked: ats-check/public-pdf destructure `data`; fnGetAboutMe passes `{..._me, data}` to `formatReturn`, which reads only success/message/errors/data/statusCode/errorCode — not exposed); `resolveVisitProfileId` call removed from the export path. Follow-up: ids lowercased so an uppercase `?profile=` still dedupes.
All tests/build/lint above are from after these fixes.

## Dead ends
- First test run: `TS2322 ... candidateId: ObjectId | null` — `find._id` is nullable in the Candidate type; used the authenticated `_id` (same id, already the export's owner key).
- Tests read Mongo before the post-response snapshot write landed (7 failures, e.g. `Received: undefined` for profileId). Kept the post-send write (a failed render must store nothing) and added a polling helper `snapshotsWhen` to the test.
- `appliedProfileId: profileDoc?._id` → `TS2339 Property '_id' does not exist on type '{}'` (loose `findOne` type); returned the validated request id instead (equal by query).

## Noticed, not done
- Operator decision: should snapshot dedupe (and stored `data`) ignore owner/account-only fields that format=json already returns (`visitDigestSentWeek`, `visitDigestEmail`, `emailVerified`, `isPublic`, `slug`, `cvFile`, `deletedAt`)? Today an opted-in weekly digest makes the next identical export a new snapshot. Spec-consistent as is.
- Review #3 race (link vs eviction), see Review.
- `src/__tests__/integration/auth.http.test.ts` "rate-limits change-password..." 5 s timeout flakes under full-suite load (1 of 3 full runs this session; 2532 ms alone at introduction). Separate node: raise that test's timeout.
- 50 cap not measured against stored size per snapshot (analyst flagged too).

## Coverage searches (verbatim)
`grep -rn "handlerGetAboutMe(" src | grep -v __tests__`:
```
src/candidate_me/ats-check.ts:42:    const { data } = await handlerGetAboutMe({ identifier: find.email, lang, profileId });
src/candidate_me/public-pdf.ts:78:    const _me = await handlerGetAboutMe({ identifier, lang, profileId: link ? String(link.profileId) : profileId });
src/candidate_me/index.ts:77:    const _me = await handlerGetAboutMe({ identifier: email, lang, profileId: link ? String(link.profileId) : profileId });
src/candidate_me/index.ts:395:    const { success, message, data, appliedProfileId } = await handlerGetAboutMe({ identifier: email, lang, profileId });
```
`grep -n "catch\|throw" src/services/createPDF.ts src/services/createDocx.ts src/services/createPDF.ats.ts`:
```
src/services/createPDF.ts:71:    await browser?.close().catch(() => undefined);
src/services/createPDF.ts:99:    await browser.close().catch(() => undefined);
src/services/createPDF.ats.ts:479:    await browser.close().catch(() => undefined);
```
`sed -n 163,164p src/utils/helper.ts` (formatReturn reads only these fields):
```
export const formatReturn = (res: Response, props: formatReturn) => {
  const { success = false, message = '', errors = null, data = null, statusCode = null, errorCode } = props;
```
