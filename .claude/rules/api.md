---
paths:
  - "src/routers/**"
  - "src/auth/**"
  - "src/candidate/**"
  - "src/candidate_me/**"
  - "src/candidate_profile/**"
  - "src/middlewares/**"
  - "src/utils/**"
  - "src/config/**"
---

# API endpoints & auth flow

Moved verbatim from root `CLAUDE.md`. Swagger (`src/config/swagger.config.ts`, `/api-docs`) is the machine-readable spec; keep both in sync when a route changes.

All v1 routes: `/api/v1/...` — JWT required except auth. Auth accepts either an
`Authorization: Bearer <token>` header or an httpOnly JWT cookie; cookie-only
state-changing requests must also pass the double-submit CSRF check (see Security).

## Auth `/api/v1/auth` (authLimiter: 10 req/15 min per IP on login/register/forgot/reset/change-password/change-email, one shared bucket)

| Method | Path | Description |
|---|---|---|
| POST | `/register` | Create user, bcrypt hash password |
| POST | `/login` | Validate + return access + refresh tokens |
| POST | `/logout` | Blacklist current token (CSRF-checked) |
| POST | `/logout-all` | Revoke every token issued to this candidate up to now |
| POST | `/refresh` | Rotate tokens; blacklist old refresh token (CSRF-checked); reuse of a rotated token > 10s later revokes all sessions |
| POST | `/forgot-password` | Request password reset (link emailed via SMTP, `services/mail.ts`) |
| POST | `/reset-password` | Reset password using a reset token |
| GET | `/verify-email` | Verify email using the token emailed on register |
| POST | `/change-password` | Signed in: `{ currentPassword, password, repassword }` → wrong current / same as current → 400; revokes every session, returns + sets a fresh pair for the caller |
| POST | `/change-email` | Signed in: `{ currentPassword, email }` → taken 409, same 400; emails a 24h single-use confirm link to the new address, stored email unchanged until confirmed |
| GET | `/confirm-email-change` | `?token=` from change-email → re-checks uniqueness (409), sets email + `emailVerified`, notices the old address; sessions kept |

## Candidate `/api/v1/candidate`

| Method | Path | Description |
|---|---|---|
| GET | `/:email` | Get own profile by email (self only — another candidate's email → 404, same as unknown) |
| PUT | `/update` | Full update |
| PATCH | `/update` | Partial update (incl. `visitDigestEmail` boolean, default false — opt-in weekly visit digest email, sent by `npm run digest:visits:prod` from a Render cron job) |
| DELETE | `/` | Delete own account + all CV section data (self only, via `req.user._id`) |
| POST | `/upload-cv` | Upload own PDF résumé (multer, max 5MB) |
| GET | `/cv-file` | Download own uploaded résumé |
| POST | `/parse-linkedin-export` | Parse a LinkedIn "Data export" ZIP → Education/Experience entries in the `/bulk` item shape (`_id: null`, `{ vi, en }` text with the same value in both, no `endDate` when unknown/ongoing), postable unchanged; stateless, nothing persisted |
| POST | `/parse-cv-pdf` | Parse an existing PDF CV (max 5MB, memory only) → same Education/Experience shape + `extractedText`; best-effort heading/date-range heuristic (vi + en), stateless, nothing persisted |
| GET | `/visits` | Own public-profile visits, newest first, paged: `?page=` (default 1), `?limit=` (default 20, max 100); `meta.total` is the visit count |
| DELETE | `/visits` | Hard-delete all own visits (no restore); returns `data: { deletedCount }` |
| GET | `/visits/stats` | Own visit stats: `?interval=day\|week\|month` (default `day`), inclusive local `from`/`to` (`YYYY-MM-DD`, default last 30 days), `?tz=` IANA zone (default `Asia/Ho_Chi_Minh`); zero-filled `series` (ISO weeks `YYYY-Www`) + `countries` from the recorded geo location + `sources` from the recorded referrer hostname (null = direct/unknown) + `profiles` (`{ profileId, name, deleted, count }`, null = default link; a profile deleted since keeps its row with `deleted: true`); ≤ 400 buckets |

## CV Sections + Application + Profile + Cover letter (all follow same CRUD pattern)

Sections: `education`, `experience`, `award`, `certificate`, `project`, `reference`, `generalInformation`, `application`, `profile`, `cover-letter`

| Method | Path | Description |
|---|---|---|
| GET | `/` | List all for authenticated user (optional `page`/`limit`/`sort` query) |
| POST | `/create` | Create entry |
| PUT | `/update` | Update entry |
| DELETE | `/delete/:id` | Soft-delete by ID (`deletedAt` set; ownership checked) |
| POST | `/restore/:id` | Restore a soft-deleted entry by ID |

`cover-letter` (`/api/v1/cover-letter`): `{ title (1–100), body: { vi, en } (≤ 5000 each, ≥ 1 non-blank, else 400 at `body`), applicationId? }` — `applicationId` must be an own non-deleted application (else 400 at `applicationId`), `null`/`''` unlinks, omitted on update keeps it; never on public/share/ATS/tailor views. `generalInformation` also has `PATCH /update`. `profile` (see `profile.model.ts`)
holds named subsets of the other sections' ids for tailoring a public share
link; `GET /` synthesizes a default "Tổng hợp" (All) profile on first read if
the candidate has none yet (`ensureDefaultProfile`). `profile` also has expiring share links (self only, `:id` = own non-deleted profile, else 404): `POST /:id/share` `{ expiresAt?, label? }` (`expiresAt` ISO, future and ≤ 365 days ahead, default +30 days; `label` ≤ 100 chars; else 400 at that field) → 201 `{ _id, token (64 hex, stored raw), label, expiresAt, viewCount, revokedAt, createdAt }`; `GET /:id/share` → that profile's links incl. expired/revoked, newest first, `page`/`limit` (default/max 100) + `meta`; `DELETE /:id/share/:shareId` → sets `revokedAt` (kept; already revoked → 200), not a link of that own profile → 404. Account delete removes them. `education` and
`experience` also have `POST /bulk` (`{ items: [...] }`, up to 100 items,
best-effort — each item validated/created independently via the same
`fnBulkCreate` path as `/create`; response `data: { results, summary }`). `education` and `project` also have `PUT /reorder` (`{ ids: [...] }` = every own non-deleted entry once, else 400 at `ids.<i>` / `ids`, nothing written; stores `order = i`); their owner list (no `?sort`) and every CV view list `order` asc, then entries without one by `startDate` desc. `order` in a create/update/bulk body is ignored. `application` also has `GET /stats` (self only, all-time, non-deleted, query params ignored; `data: { total, byStatus: [{ status, count }] (5 zero-filled rows by current status), funnel: [{ stage, count, rate, rateFromApplied }] }` for applied → interview → offer → accepted, a row counting in every stage up to the highest it ever reached via `statusHistory` or current status; `rate` = ÷ previous stage, `rateFromApplied` = ÷ applied, 0–1 at 4 decimals, `null` on ÷ 0). Application `statusHistory` is server-owned (create seeds it, each real status change appends one entry; ignored in a body); `followUpAt` (epoch ms \| null) + `followUpEmail` (opt-in, default false) → an in-process 15-min sweep emails the owner once per `followUpAt` when due (skips `accepted`/`rejected`/deleted; a `followUpAt` already past when saved never mails). Application `snapshotId` (optional) links an own CV snapshot (`/api/v1/cv/versions`; anything else → 400 at `snapshotId`; `null`/`''` unlinks, omitted on update keeps it).

## Other

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | None | Health check |
| GET | `/api/me/search` | None | Keyword search (`?q=` 2–100 chars, `page`/`limit` ≤ 100) over public profiles that have a slug — escaped case-insensitive substring on GeneralInformation `positionDesired`/`professionalSkills.name`, Experience `company`/`position`/`skills`, Education `school`/`major` (an entry counts only if a non-deleted profile of that candidate lists it; general information needs ≥1 non-deleted profile); returns `data: [{ slug, firstName, lastName, positionDesired }]` + `meta`, never email. Registered before `/api/me/:email` (a slug literally `search` is shadowed) |
| GET | `/api/me/:email` | None | Public profile by vanity slug (checked first) or email; `?lang=vi\|en` and `?profile=<id>` (filters sections to that CV profile); `?share=<token>` opens it filtered to the link's CV profile even when private (`?profile=` ignored) — unknown/revoked/expired (`expiresAt > now`, strict)/other candidate's/deleted-profile token → the same 404 as an unknown identifier, also on a public profile |
| GET | `/api/me/:identifier/download-pdf` | None | Public profile's ATS PDF (attachment, same renderer + metadata as the owner's `download-pdf?template=ats`); `?template=ats` only (anything else → 400), `?lang=`, `?profile=`, `?share=` (same rules as `/api/me/:email`). Private profile answers exactly like an unknown identifier unless opened through a valid share link. Rendered buffer cached in memory per sha256(resolved data) + lang (1h TTL, 50 entries, concurrent requests share one render), so a CV edit re-renders on the next request. Nothing written to disk |
| POST | `/api/me/:identifier/visit` | None | Record a visit to the public profile by vanity slug (checked first) or email; unknown or private (`isPublic: false`) → 404, nothing stored (a repeat from the same IP to the same candidate within 24h → 200, nothing stored; an unknown IP is never deduped) (count, timestamp, IP, geo via `geoip-lite`; IP = leftmost `X-Forwarded-For` entry if it's a valid IP, else the socket address — client-spoofable, accepted); optional body `referrer` (the SPA's `document.referrer` — the request's own `Referer` header is ignored) stored as hostname only, `www.`/`m.` stripped, invalid → null; optional body `profile` (the `?profile=` id the visitor was shown) stored only if it is a non-deleted profile of that candidate, else null; optional body `share` (token): valid → recorded even when private, with the link's `profileId` + `shareLinkId`, and the link's `viewCount` +1 per stored visit (a dedup hit counts nothing); invalid → 404, nothing stored; no `share` → `shareLinkId: null` |
| GET | `/api/v1/download-pdf` | Token via query | Export own CV; `?format=pdf\|json\|docx` (default `pdf`), `?lang=vi\|en`, `?template=classic\|modern\|ats` (default `classic`; `modern` is an additional visual theme, applies to `pdf` and `docx`; `ats` is the ATS-optimized single-column template, PDF-only; `template` ignored for `format=json`), `?profile=<id>` (one of the caller's own profiles → sections filtered to its ids; unknown/deleted/invalid → unfiltered, same rule as the public routes); `?coverLetter=<id>` → that own letter ALONE, one layout (`template`/`profile` ignored): `format=json` → `{ fullName, contact, date, company, position, body }` (`company`/`position` null without a live linked application, `body` in `lang` with fallback), `docx`, else PDF; file `<fullName>_Cover_Letter_<VI\|EN>`; malformed → 400 at `coverLetter`, unknown/deleted/foreign → 404 |
| POST | `/api/v1/cv/ats-check` | Bearer/cookie | Renders the candidate's own CV in memory (`template`/`lang` default `ats`/`vi`), extracts its text (`pdf-parse`), and scores it against 10 ATS-safety checks (`template=classic`: `standard-headings` + `metadata` come back `applicable: false` and are left out of the score); optional `jobDescription` body field adds a keyword-coverage report; `?profile=<id>` filters the checked CV like `download-pdf` |
| POST | `/api/v1/cv/tailor` | Bearer/cookie | `{ jobDescription, save?, name? }` → ranks own non-deleted education/experience/project/certificate entries by JD keyword coverage (`services/cvTailor.ts`, ats-check's matcher; text = listed free-text fields, vi + en), ties by `startDate` desc, undated last; `data: { keywords, sections, suggested }` (`suggested` = coverage > 0). `save: true` → new Profile from the suggested ids + every non-deleted award/reference, `name` default `Tailored YYYY-MM-DD`, 201 with `profile`; nothing matched → 400 at `jobDescription`, nothing written |
| POST | `/api/v1/cv/rewrite` | Bearer/cookie | `{ section: experience\|project, id, lang? }` → up to 3 LLM rewrites of that own non-deleted entry's `description[lang]` (`lang` default = request language): `data: { section, id, lang, original, suggestions }`, nothing saved. Off unless `AI_REWRITE_API_KEY` is set (503 `SERVICE_UNAVAILABLE`); sends only description + position + company (experience) / technology (project), emails/phones/URLs → `[redacted]` (`services/aiRewrite.ts`, Anthropic Messages API via `fetch`); malformed/unknown/deleted/foreign id → 404; empty description in `lang` → 400 at `description`; LLM failure or 0 suggestions → 503; `aiRewriteLimiter` 20 req / 24 h per candidate (all IPs share one bucket) |
| GET | `/api/v1/cv/versions` | Bearer/cookie | Own CV snapshots, newest first, metadata only (`_id, template, format, lang, profileId, createdAt`), `page`/`limit` (default/max 100) + `meta`. One snapshot per successful PDF/DOCX `download-pdf` export (not `format=json`/`coverLetter`/public/share/ATS-check/tailor); identical to the newest (data + template + lang + profileId; account-only fields `visitDigestSentWeek`/`visitDigestEmail`/`emailVerified`/`isPublic`/`slug`/`cvFile`/`deletedAt` ignored) → not stored; max 50 kept, oldest hard-deleted first, snapshots linked from a live application exempt and uncounted; account delete removes them, no delete endpoint |
| GET | `/api/v1/cv/versions/:id` | Bearer/cookie | One own snapshot incl. its frozen `data` (the `format=json` payload at export time, minus those account-only fields — snapshots stored before #528 still have them); malformed/unknown/foreign id → 404 |
| GET | `/api-docs` | None | Swagger UI (OpenAPI docs) |
| GET | `/api-docs.json` | None | Raw OpenAPI spec (JSON) |

## Auth flow

1. `POST /auth/register` → validate Joi → check duplicate email → bcrypt(password, 12) → create Candidate doc
2. `POST /auth/login` → find by email → bcryptCompare → sign `accessToken` (TOKEN_SECRET) + `refreshToken` (TOKEN_REFRESH) with payload `{ _id: candidateId, jti }` (random `jti` per token, so two signed in the same second never collide) → set as httpOnly cookies (`utils/authCookies.ts`) and returned in the response body
3. All protected requests → `verifyToken` middleware → extract token (Bearer header, cookie, body, or query via `extractTokenWithSource`) → `jwtVerify` → check blacklist → check per-candidate session-revocation timestamp (`sessionRevocation.ts`) → if the request authenticated purely off the cookie, require a valid double-submit CSRF token → attach `req.user._id` and force `req.body.candidateId` to it
4. `POST /auth/refresh` → CSRF-checked → if the token was already rotated away: 403, and if that rotation was more than 10s ago (not a concurrent refresh) treat it as theft → `invalidateAllSessions` (once — a token already predating the last revocation doesn't re-trigger it) → otherwise verify refresh token → blacklist old refresh token with a rotated-at marker → issue new pair (both carry a fresh random `jti`)
5. `POST /auth/logout` → CSRF-checked → add token to blacklist (Redis TTL = token remaining exp; mem fallback)
6. `POST /auth/logout-all` → bump the candidate's session-invalidated-at timestamp so every token issued before now is rejected on next use, even if not individually blacklisted or expired
