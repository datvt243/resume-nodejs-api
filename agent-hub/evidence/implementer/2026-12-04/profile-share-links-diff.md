# 2026-12-04 - profile-share-links (diff)
Worker: implementer · Version: 0.1.0 · Node: `profile-share-links` (haven/diagrams/dev-loop.prime-mermaid.md, PENDING) · Task: `/todo "fix #512"` → issue #512 "feat(profile): expiring, revocable share links" · Branch: `feature/512-expiring-revocable-share` (from `staging` @ c6d70f1)
Status: sealed_pending_verifier

## Hub bytes before: 102048
(measured in pick_next, see `evidence/implementer/2026-12-04/profile-share-links-plan.md`)

## Feature doc: doctrine/features/profile-share-links.md
Not edited by the implementer. Related docs `public-profile.md` / `profile-visits.md` still state "private → 404" without the share exception — see `## Still open`.

## Prior fixes
n/a — feat task.

## Diff
| file | why |
|---|---|
| `src/models/shareLink.model.ts` (new) | Behavior 1: ShareLink collection (candidateId, profileId, unique raw `token`, `label`, `expiresAt`, `viewCount`, `revokedAt`, timestamps); index `{candidateId, profileId, createdAt:-1}` |
| `src/models/index.ts` | export `ShareLink` |
| `src/models/visit.model.ts` | Behavior 7: `shareLinkId` (default null) |
| `src/utils/querySafe.ts` | `shareLinkQuerySafe = new QuerySafe(['token'])` — public token lookup goes through QuerySafe (invariant) |
| `src/candidate_profile/profile/shareLink.validate.ts` (new) | Behavior 2: Joi `expiresAt` (ISO, > now, ≤ now+365d, default now+30d), `label` (trim, ≤100), `candidateId` stripped; schema built per request from `Date.now()` |
| `src/candidate_profile/profile/shareLink.service.ts` (new) | create (randomBytes(32) hex) / list (newest first, listMeta) / revoke (soft, idempotent) / `findActiveShareLink` (QuerySafe, `revokedAt:null`, `expiresAt > Date.now()` strict, profile non-deleted) / `canViewPublicly` |
| `src/candidate_profile/profile/shareLink.controller.ts` (new) | Behavior 2-4: owner from `req.user._id` only; `:id` checked via existing `resolveVisitProfileId` (own non-deleted, 24-hex) → 404 |
| `src/routers/api/v1/profile.route.ts` | `POST/GET /:id/share`, `DELETE /:id/share/:shareId` + swagger blocks (Behavior 10) |
| `src/config/swagger.config.ts` | `ShareLink` schema, `Visit.shareLinkId` |
| `src/candidate_me/index.ts` | Behavior 5-8: `fnGetAboutMe` honours `?share=` (bad token → `profileNotFound`, link's profileId replaces `?profile=`, private allowed only for the link's own candidate); `handlerRecordVisit` body `share` → stores `shareLinkId` + link profileId, `$inc viewCount` only after a stored visit; `resolveVisitProfileId` accepts a string candidateId |
| `src/candidate_me/public-pdf.ts` | Behavior 5: same `share` gate for the public ATS PDF |
| `src/candidate/candidate.service.ts` | Behavior 9: account delete → `ShareLink.deleteMany({candidateId})` |
| `src/locales/en.ts`, `src/locales/vi.ts` | `shareLink.*` messages, `fieldLabels.expiresAt/label`, `joiErrors` `date.base/format/greater/max` |
| `src/utils/redactUrl.ts` (new), `src/middlewares/requestLogger.middleware.ts`, `src/middlewares/errors.middleware.ts` | Review finding 1 (security): `share=`/`token=` query values redacted before the request log line / dev error `reqUrl` / route-not-found message |
| `src/__tests__/integration/shareLink.http.test.ts` (new) | acceptance tests (mongodb-memory-server + supertest; ATS render mocked) |
| `src/__tests__/candidate/candidate.service.test.ts` | `@/models` mock + `ShareLink.deleteMany` assertion in the account-delete test |
| `src/__tests__/middlewares/requestLogger.test.ts` | redaction test |
| `.claude/rules/api.md`, `.claude/rules/models.md` | Behavior 10 docs (3 endpoints, `share` on the 3 public routes, ShareLink model, Visit.shareLinkId) |

`git diff --stat -- src .claude | tail -1` → ` 16 files changed, 209 insertions(+), 25 deletions(-)`; new untracked: `src/__tests__/integration/shareLink.http.test.ts`, `src/candidate_profile/profile/shareLink.{controller,service,validate}.ts`, `src/models/shareLink.model.ts`, `src/utils/redactUrl.ts`.

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (verbatim from `doctrine/MEMORY.md`):
- `npm test`
- `npm run build` (Typecheck row = `inside Build`)
- `npm run lint`
- `npx jest src/__tests__/candidate_me/index.test.ts src/__tests__/candidate_me/public-pdf.test.ts src/__tests__/candidate_profile/profile.service.test.ts src/__tests__/integration/shareLink.http.test.ts src/__tests__/middlewares/requestLogger.test.ts`
- `npx jest src/__tests__/integration/shareLink.http.test.ts`

## Output
Final run (after review fixes):
```
npm test exit=0

Test Suites: 80 passed, 80 total
Tests:       901 passed, 901 total
Snapshots:   0 total
Time:        21.498 s, estimated 25 s
Ran all test suites.
```
```
npm run build exit=0

> resume-nodejs-api@2.11.0 build
> tsc && npm run copy


> resume-nodejs-api@2.11.0 copy
> cp -R ./src/public ./dist/
```
```
lint exit=1
✖ 271 problems (271 errors, 0 warnings)
  20 errors and 0 warnings potentially fixable with the `--fix` option.
```
Lint on changed/new src files (`npx eslint <changed+untracked src> -f json`, per-file error lines):
```
5 src/__tests__/candidate/candidate.service.test.ts [132, 159, 195, 196, 197]
28 src/candidate_me/index.ts [176, 177, 180, 214, 217, 220, 226, 228, 236, 245, 246, 247, 248, 254, 378, 398, 404, 408]
3 src/routers/api/v1/profile.route.ts [48, 50]
```
Changed hunks (`git diff -U0 ... | grep "^@@"`): candidate.service.test.ts new lines 30, 119, 140, 146; candidate_me/index.ts new lines 19, 70-74, 81-82, 84, 281-284, 300, 302-304, 329-332; profile.route.ts new lines 11, 181-290 — no reported error line falls in a changed hunk (all pre-existing). Base count for `src/candidate_me/index.ts` on stash = 29 errors, now 28.
```
Test Suites: 5 passed, 5 total
Tests:       94 passed, 94 total
Snapshots:   0 total
Time:        13.055 s, estimated 22 s
Ran all test suites matching /src\/__tests__\/candidate_me\/index.test.ts|src\/__tests__\/candidate_me\/public-pdf.test.ts|src\/__tests__\/candidate_profile\/profile.service.test.ts|src\/__tests__\/integration\/shareLink.http.test.ts|src\/__tests__\/middlewares\/requestLogger.test.ts/i.
```
New test file, per-test (run before review fixes; re-included in the 94/94 run above):
```
PASS src/__tests__/integration/shareLink.http.test.ts (14.199 s)
  owner endpoints
    ✓ creates a link on an own profile with a 64-hex token and default 30-day expiry (542 ms)
    ✓ answers 404 and stores nothing for a foreign, deleted or malformed profile id (1000 ms)
    ✓ rejects an expiresAt in the past or over 365 days ahead, and a 101-char label (529 ms)
    ✓ lists only that profile's links, newest first, with list meta (571 ms)
    ✓ revokes a link: the token then answers exactly like an unknown profile; revoking again is 200 (566 ms)
    ✓ answers 404 when revoking another candidate's link (1004 ms)
  public routes with ?share=
    ✓ opens a private candidate's profile filtered to the link's CV profile (559 ms)
    ✓ expires strictly at expiresAt (fixed clock): one second before → 200, at expiresAt → 404 like unknown (554 ms)
    ✓ answers 404 for candidate A's token on candidate B's slug, an unknown token, or a token whose profile is deleted — even when public (1044 ms)
    ✓ serves the ATS PDF of a private profile through a valid link, 404 once expired (587 ms)
  POST /api/me/:identifier/visit with share
    ✓ records a visit to a private candidate with shareLinkId + profileId and counts it once per IP per 24h (606 ms)
    ✓ stores nothing for an invalid token, and keeps shareLinkId null without one (553 ms)
  account delete
    ✓ deletes the candidate's share links (554 ms)
  /api-docs.json
    ✓ documents the share endpoints (6 ms)

Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
```

## Acceptance
| Criterion (feature doc `## Acceptance criteria`) | Evidence |
|---|---|
| create own → 201 + 64-hex token; foreign/deleted/malformed → 404, nothing stored | shareLink.http.test.ts "creates a link on an own profile with a 64-hex token…" ✓, "answers 404 and stores nothing for a foreign, deleted or malformed profile id" ✓ (asserts `ShareLink.countDocuments() === 0`) |
| list only that profile's links + list meta | "lists only that profile's links, newest first, with list meta" ✓ (`meta` = `{page:1,limit:100,total:2,totalPages:1}`, other profile's link excluded) |
| revoke → token gives same 404 body as `GET /api/me/does-not-exist` | "revokes a link: … answers exactly like an unknown profile; revoking again is 200" ✓ (`toEqual(await notFoundBody())`) |
| private: `/api/me/<slug>` 404, `?share=<valid>` 200 with only the link's CV-profile entries | "opens a private candidate's profile filtered to the link's CV profile" ✓ (educations = `['Shown']` of 2) |
| expiry fixed clock: past → 404 identical to unknown; 1s before → 200 | "expires strictly at expiresAt (fixed clock)…" ✓ (`Date.now` spied to `expiresAt-1000` → 200, `expiresAt` → 404 equal to unknown body) |
| A's token on B's slug → 404 | "answers 404 for candidate A's token on candidate B's slug, an unknown token, or a token whose profile is deleted — even when public" ✓ (also covers `share[$ne]=x` → 404, Edge case 1) |
| visit with valid token on private → stored with shareLinkId + profileId, viewCount 1; repeat same IP 24h → 200, viewCount 1 | "records a visit to a private candidate with shareLinkId + profileId and counts it once per IP per 24h" ✓ (also `GET /api/v1/candidate/visits` returns `shareLinkId`, Behavior 7) |
| existing suites (index, public-pdf, profile.service) pass | 5-suite run: `Tests: 94 passed, 94 total` |
| `npm run build` exit 0; lint ≤ baseline, none in changed files | `npm run build exit=0`; `✖ 271 problems` ≤ 274 (MEMORY.md baseline); per-file lines above all outside changed hunks |
| validation: past / >365d → 400 at `expiresAt`; 101-char label → 400 at `label`; no body → 201, expiresAt ≈ now+30d | "rejects an expiresAt in the past or over 365 days ahead, and a 101-char label" ✓ (`details[].field` = `['expiresAt']` / `['label']`, `VALIDATION_ERROR`); "creates … default 30-day expiry" ✓ |
| private PDF `?share=<valid>` → 200 application/pdf; expired → 404 identical to unknown | "serves the ATS PDF of a private profile through a valid link, 404 once expired" ✓ (ATS render mocked; real render path unchanged, covered by atsPdfIntegration.test.ts) |
| `/api-docs` JSON lists the 3 endpoints | "documents the share endpoints" ✓ |
| Behavior 9 account delete removes links | "deletes the candidate's share links" ✓ + candidate.service.test.ts `ShareLink.deleteMany` toHaveBeenCalledWith `{ candidateId: 'cand5' }` (in 901/901) |
| Behavior 10 `.claude/rules/api.md` | Profile paragraph + `/api/me/:email`, `download-pdf`, `visit` rows updated; models.md ShareLink row + Visit.shareLinkId |
| comments per code-comments.md | Comments added: shareLink.model.ts (file overview JSDoc; `// Stored raw like the reset/verify tokens…`, `// Revoke keeps the document…`, `// Owner list…`), shareLink.validate.ts (`// Built per request: the allowed expiry window moves with the clock.`, `// verifyToken injects…`), shareLink.service.ts (overview JSDoc + JSDoc on `findActiveShareLink`/`handlerRevoke`/`canViewPublicly`, `// _id breaks createdAt ties…`), shareLink.controller.ts (`// Self only: …`), visit.model.ts (`// Share link the visit came through…`), candidate_me/index.ts (`// A share link pins its own CV profile…`, extended private-profile JSDoc, `// Counts only visits actually stored…`, `resolveVisitProfileId` JSDoc + 1 sentence), public-pdf.ts (updated `// Private profile…`), redactUrl.ts (`// Query params that grant access…`) — all WHY, `//` single sentence / `/** */` multi-sentence, no `(#N)` refs (`grep -rn "#512\|(#" <changed src files>` → only pre-existing `(#380)` in candidate.service.test.ts:50) |

## Supersedes: none
`grep -n "profile-share-links\|#512" agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` → only line 84 (this node).

## Still open
- `doctrine/features/public-profile.md` rules 3-5/7 and `profile-visits.md` rule 1 still say "private → 404" with no share-link exception (analyst flagged; implementer may not edit a feature doc without operator confirmation — pick_next 5b). For the verifier/operator on SEAL.

## Review
`/code-review medium` (forked, 9 candidates, no verification pass):
1. Share token written to logs via `req.originalUrl` (requestLogger, dev `reqUrl`, route-not-found) — **fixed**: `src/utils/redactUrl.ts` (`share=`/`token=` values → `[redacted]`) at both middleware sites; test in requestLogger.test.ts. Also covers the pre-existing `?token=` JWT/verify-link query values (same root cause, same line). First version crashed 13 tests (`TypeError: Cannot read properties of undefined (reading 'replace')` — mocked reqs have no `originalUrl`) → default `url = ''`, then 901/901.
2. 24h visit dedup ignores shareLinkId → per-link viewCount undercounts behind a shared IP — **not changed (spec)**: operator answer Q6a "The existing one-visit-per-IP-per-24h rule applies"; `profile-visits` doc defines that rule per candidate. Moved to `## Noticed, not done` for an operator decision.
3. Soft-deleted profile: owner can't list/revoke its links; restore revives them — **false positive (spec)**: feature doc Edge case "CV profile soft-deleted → its links 404; restored → links work again if not expired/revoked". Noted below.
4. Foreign-candidate token still runs the full aggregation before the 404 — perf only on a misuse path → `## Noticed, not done`.
5. Expired/revoked token on a public candidate → 404 instead of public view — **false positive (spec)**: Behavior 6 / operator Q7a.
6. Visit token lookup runs even when the candidate is unknown — **fixed**: `const link = !candidate || body?.share === undefined ? null : …`.
7. `findOwnProfile` duplicated `resolveVisitProfileId` — **fixed**: removed, controller reuses `resolveVisitProfileId` (param widened to `Types.ObjectId | string | null`).
8. `findActiveShareLink` + `handlerGetAboutMe` both query the Profile — perf (1 extra indexed query per share view) → `## Noticed, not done`.
9. Owner filters built without QuerySafe — **false positive**: values are server-derived (JWT id + ownership-checked profile id), same precedent as `handlerGetVisits` (`candidate.service.ts` comment "trusted-id pattern … no QuerySafe wrapping needed"); user-supplied `:id`/`:shareId`/`share` all pass a 24-hex check + `idQuerySafe`/`shareLinkQuerySafe`.
Not `security`-labeled → no `/security-review`.

## Noticed, not done
- Per-link dedup (review 2): scope the 24h dedup by `shareLinkId` so each link counts its own visitor — needs an operator decision (changes the documented per-candidate rule).
- Owner cannot list/revoke links of a soft-deleted profile (review 3) — spec'd behavior; consider allowing revoke on deleted profiles.
- Review 4 / 8: avoid aggregation for a foreign token; fold the deleted-profile check into `handlerGetAboutMe`.
- `logRequest` in `src/logger/index.ts` also writes `req.originalUrl` but has no callers (`grep -rn "logRequest(" src | grep -v __tests__` → no output).

## Dead ends
- `canViewPublicly` first placed in `candidate_me/index.ts` → would break `public-pdf.test.ts`'s `jest.mock('@/candidate_me/index')` factory (only `handlerGetAboutMe`/`profileNotFound`); moved to `shareLink.service.ts` before any run.
- `redactUrl(url: string)` → 13 failures `TypeError: Cannot read properties of undefined (reading 'replace')`; fixed with default `''`.

## Seal gate
none — no commit/push/external call. `/ship` not run.
