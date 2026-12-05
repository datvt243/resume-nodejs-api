/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import { NextFunction, Request, Response } from 'express';
import type { Model, Types } from 'mongoose';
import geoip from 'geoip-lite';
import { isIP } from 'net';

import { formatReturn, handleError } from '@/utils';
import { BadRequestError, NotFoundError } from '@/errors';
import { t } from '@/utils/i18n';
import { createCV } from '@/services/createPDF';
import { createCVAts } from '@/services/createPDF.ats';
import { createCVDocx } from '@/services/createDocx';
import { byManualOrder, MANUALLY_ORDERED_COLLECTIONS } from '@/services';
import * as MODEL from '@/models';
import { canViewPublicly, findActiveShareLink } from '@/candidate_profile/profile/shareLink.service';
import { handlerGetExport as handlerGetCoverLetterExport } from '@/candidate_profile/cover_letter/coverLetter.service';
import { createCoverLetterExport } from '@/services/createCoverLetter';
import { recordSnapshotSafely } from './cv-versions';

// One error for unknown and private profiles, so a private profile can't be told apart from a missing one.
export const profileNotFound = (lang: string | undefined) => new NotFoundError(t('publicProfile.notFound', lang));

/**
 * Localized ({vi, en}) fields get resolved down to a single string for
 * public-facing reads (profile view, PDF export) — the owner's own
 * authenticated CRUD endpoints (candidate_profile/*) still return the
 * full {vi, en} object so they can edit both languages.
 */
const resolveLocalizedText = (value: unknown, lang: string): string => {
  if (typeof value === 'string') return value; // defensive: pre-migration data shape
  if (!value || typeof value !== 'object') return '';
  const localized = value as Record<string, unknown>;
  const resolved = localized[lang] || localized['vi'] || localized['en'] || '';
  return typeof resolved === 'string' ? resolved : '';
};

// Everything else on the candidate (birthday, gender, marital, cvFile, isPublic, …) stays owner-only.
const PUBLIC_PROFILE_FIELDS = new Set([
  'firstName',
  'lastName',
  'introduction',
  'socialMedia',
  'slug',
  'email',
  'phone',
  'address',
  'generalInformation',
  'experiences',
  'educations',
  'references',
  'projects',
  'certificates',
  'awards',
]);

export const fnGetAboutMe = async (req: Request, res: Response, next: NextFunction) => {
  const { email } = req.params;
  const lang = req.query['lang'] === 'en' ? 'en' : 'vi';
  /**
   * Optional CV profile filter — a named subset of the candidate's own
   * Education/Experience/Project/Certificate/Award/Reference entries.
   * Omitted -> unchanged behavior (everything), so existing share-links
   * keep working.
   */
  const profileId = typeof req.query['profile'] === 'string' ? req.query['profile'] : undefined;
  if (!email) return next(new BadRequestError(t('publicProfile.identifierRequired', req.lang)));

  try {
    const share = req.query['share'];
    const link = share === undefined ? null : await findActiveShareLink(share);
    if (share !== undefined && !link) return next(profileNotFound(lang));
    // A share link pins its own CV profile; `?profile=` is ignored then.
    const _me = await handlerGetAboutMe({ identifier: email, lang, profileId: link ? String(link.profileId) : profileId });
    /**
     * Private profile — same response shape as "email not found" so a
     * private profile isn't distinguishable from a
     * non-existent one. Only gates this public route; the authenticated
     * self-export path (fnExportPDF) calls handlerGetAboutMe directly
     * and is unaffected — a candidate can always see/export their own
     * data regardless of this flag. A valid share link opens a private
     * profile, but only the candidate it belongs to.
     */
    if (!canViewPublicly(_me.data as { _id?: unknown; isPublic?: boolean } | null, link)) return next(profileNotFound(lang));
    const data = Object.fromEntries(Object.entries(_me.data as Record<string, unknown>).filter(([key]) => PUBLIC_PROFILE_FIELDS.has(key)));
    return formatReturn(res, { ..._me, data });
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};

/**
 * Maps a CV-section collection name to the array field on a Profile
 * document that lists which of that section's ids belong to it.
 * generalInformation has no entry — it's a single document per candidate,
 * not a selectable list.
 */
const PROFILE_ID_FIELDS: Record<string, string> = {
  experiences: 'experienceIds',
  educations: 'educationIds',
  references: 'referenceIds',
  projects: 'projectIds',
  certificates: 'certificateIds',
  awards: 'awardIds',
};

export const handlerGetAboutMe = async ({
  identifier,
  lang = 'vi',
  profileId,
}: {
  identifier: string;
  lang?: string | undefined;
  profileId?: string | undefined;
}) => {
  const removeFields = { __v: 0, createdAt: 0, updatedAt: 0, candidateId: 0 };

  const { candidateQuerySafe } = await import('@/utils/querySafe');
  /**
   * Slug-first — a slug is a non-PII, shareable identifier; email lookup
   * stays as a fallback so existing shared links keep working. QuerySafe
   * silently DROPS a rejected value (e.g. containing "$") instead of
   * throwing — checking the key survived sanitization keeps a rejected
   * identifier from collapsing the query to {} and matching an arbitrary
   * candidate.
   */
  const safeSlugQuery = candidateQuerySafe.safeQuery({}, { slug: identifier });
  let document = 'slug' in safeSlugQuery ? await MODEL.Candidate.findOne(safeSlugQuery, { ...removeFields }).exec() : null;
  if (!document) {
    const safeEmailQuery = candidateQuerySafe.safeQuery({}, { email: identifier });
    document = 'email' in safeEmailQuery ? await MODEL.Candidate.findOne(safeEmailQuery, { ...removeFields }).exec() : null;
  }
  if (!document) throw profileNotFound(lang);

  const { _id } = document;

  /**
   * Resolve the optional profile filter — must belong to this same
   * candidate; an invalid/foreign/deleted profile id is treated the same
   * as "no profile given" (falls back to unfiltered) rather than
   * erroring, on the public routes and the owner's export alike.
   */
  let profileDoc: Awaited<ReturnType<typeof MODEL.Profile.findOne>> = null;
  // A non-ObjectId value would make Mongoose throw a CastError (500) instead of falling back.
  if (profileId && /^[a-f\d]{24}$/i.test(profileId)) {
    const { idQuerySafe: profileIdQuerySafe } = await import('@/utils/querySafe');
    const safeProfileIdQuery = profileIdQuerySafe.safeQuery({}, { _id: profileId });
    profileDoc =
      '_id' in safeProfileIdQuery
        ? await MODEL.Profile.findOne({ ...safeProfileIdQuery, candidateId: _id, deletedAt: null }).exec()
        : null;
  }

  /**
   * `Model<SectionDocument>` instead of `any` — same justified, narrow
   * cast pattern as `BaseController.ts`'s `modelObject`: Mongoose's
   * `Model<T>` is invariant enough that none of these 7 differently-
   * shaped concrete models can be assigned directly to a fixed
   * `Model<SectionDocument>`-typed slot without a cast. Self-contained
   * here rather than importing `CrudDocument` to avoid a cross-module
   * dependency for one local type.
   */
  interface SectionDocument {
    candidateId?: unknown;
  }
  const getMoreInfo: { collection: string; model: Model<SectionDocument> }[] = [
    { collection: 'generalInformation', model: MODEL.generalInformation as unknown as Model<SectionDocument> },
    { collection: 'experiences', model: MODEL.Experience as unknown as Model<SectionDocument> },
    { collection: 'educations', model: MODEL.Education as unknown as Model<SectionDocument> },
    { collection: 'references', model: MODEL.Reference as unknown as Model<SectionDocument> },
    { collection: 'projects', model: MODEL.Project as unknown as Model<SectionDocument> },
    { collection: 'certificates', model: MODEL.Certificate as unknown as Model<SectionDocument> },
    { collection: 'awards', model: MODEL.Award as unknown as Model<SectionDocument> },
  ];

  const dataResult = JSON.parse(JSON.stringify(document));
  delete dataResult.password;

  for (const { collection, model } of getMoreInfo) {
    dataResult[collection] = [];
    const { idQuerySafe } = await import('@/utils/querySafe');
    /**
     * _id here is a Mongoose ObjectId instance (from the raw document,
     * destructured before the JSON.parse/stringify flatten above), not a
     * string. QuerySafe.safeQuery only accepts string values (typeof
     * check) — passing the ObjectId directly made it silently drop the
     * candidateId filter, so this query returned EVERY candidate's CV
     * section data unfiltered.
     */
    const safeCandidateQuery = idQuerySafe.safeQuery({}, { candidateId: _id?.toString() || '' });
    // Profile filter: the id list comes from the already ownership-checked `profileDoc` above (server-derived), so it's safe to merge in directly rather than through QuerySafe.
    const profileIdsField = PROFILE_ID_FIELDS[collection];
    /**
     * Dynamic per-collection field lookup (`experienceIds`/`educationIds`/...)
     * on the real Profile document — genuinely needs a cast since the real
     * document type has no string index signature (its fields are named
     * explicitly in the schema), but `profileIdsField` is only known at
     * runtime. Narrowed to exactly the shape read here.
     */
    const profileIds = profileDoc && profileIdsField ? (profileDoc as unknown as Record<string, unknown[]>)[profileIdsField] : undefined;
    const baseQuery = { ...safeCandidateQuery, deletedAt: null };
    const sectionQuery = profileDoc && profileIdsField ? { ...baseQuery, _id: { $in: profileIds || [] } } : baseQuery;
    // Real hydrated Mongoose documents — immediately flattened via JSON.parse(JSON.stringify(...)) below, so the exact document shape isn't needed here.
    const _find = await model.find(sectionQuery, { _id: 0, ...removeFields }).exec();
    if (!_find) continue;
    /**
     * Flatten Mongoose documents to plain objects immediately (same as
     * `document` above) — spreading a live Mongoose document later (for
     * the language-resolution step) only copies its internal bookkeeping
     * properties ($__, _doc, ...), not the clean schema fields, since
     * those are only reachable via getters that a plain object spread
     * doesn't invoke.
     */
    dataResult[collection] = JSON.parse(JSON.stringify(_find));
  }

  dataResult['generalInformation'] = ((data: Record<string, unknown>[]) => {
    if (!data.length) return {};
    return data[0];
  })(dataResult['generalInformation']);

  /**
   * Resolve localized ({vi, en}) fields down to a single string for this
   * language, falling back to whichever variant is non-empty.
   */
  dataResult.introduction = resolveLocalizedText(dataResult.introduction, lang);
  for (const key of ['educations', 'experiences', 'awards', 'certificates', 'projects']) {
    dataResult[key] = (dataResult[key] || []).map((item: Record<string, unknown>) => ({
      ...item,
      description: resolveLocalizedText(item['description'], lang),
      ...(key === 'educations' && { school: resolveLocalizedText(item['school'], lang), major: resolveLocalizedText(item['major'], lang) }),
    }));
  }
  // One order per section, so a `?profile=` subset keeps the same relative order.
  for (const key of MANUALLY_ORDERED_COLLECTIONS) (dataResult as Record<string, Record<string, unknown>[] | undefined>)[key]?.sort(byManualOrder);
  if (dataResult.generalInformation && Object.keys(dataResult.generalInformation).length) {
    /**
     * Spread into a new plain object rather than mutating in place —
     * generalInformation still holds a live Mongoose document here (only
     * the top-level Candidate doc went through JSON.parse(JSON.stringify)
     * above), so assigning a plain string onto a subdocument path would
     * route through Mongoose's own setter/caster instead of just
     * overwriting the value in the response payload.
     */
    dataResult.generalInformation = {
      ...dataResult.generalInformation,
      career: resolveLocalizedText(dataResult.generalInformation.career, lang),
      careerGoal: resolveLocalizedText(dataResult.generalInformation.careerGoal, lang),
    };
  }

  return {
    success: true,
    data: dataResult,
    message: t('publicProfile.getSuccess', lang),
    // The profile filter actually applied (null = unfiltered); response bodies never include it.
    appliedProfileId: profileDoc && profileId ? profileId.toLowerCase() : null,
  };
};

const VISIT_DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000;

export const fnRecordVisit = async (req: Request, res: Response, next: NextFunction) => {
  const { identifier } = req.params;
  if (!identifier) return next(new BadRequestError(t('publicProfile.identifierRequired', req.lang)));

  try {
    const _result = await handlerRecordVisit(identifier, req);
    return formatReturn(res, _result);
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};

export const handlerRecordVisit = async (identifier: string, req: Request) => {
  const { candidateQuerySafe } = await import('@/utils/querySafe');
  // Slug first, then email, with the same fail-closed check as handlerGetAboutMe above — a rejected value must not fall through to an unfiltered findOne({}).
  const findBy = async (field: 'slug' | 'email') => {
    const safeQuery = candidateQuerySafe.safeQuery({}, { [field]: identifier });
    return field in safeQuery ? MODEL.Candidate.findOne(safeQuery).select('_id isPublic').exec() : null;
  };
  const candidate = (await findBy('slug')) ?? (await findBy('email'));
  const body = req.body as { referrer?: unknown; profile?: unknown; share?: unknown } | undefined;
  const link = !candidate || body?.share === undefined ? null : await findActiveShareLink(body.share);
  // Same 404 as fnGetAboutMe above for an unknown or private profile, or a bad share token — nothing is recorded.
  if (!candidate || (body?.share !== undefined && !link) || !canViewPublicly(candidate, link)) throw profileNotFound(req.lang);

  const ip = visitorIp(req);
  const recorded = { success: true, message: t('publicProfile.visitRecorded', req.lang), data: null };
  /**
   * One visit per visitor IP per candidate per 24h, so reloads don't inflate counts; an unknown IP is never deduped (it would merge every such visitor).
   * shortcut: check-then-create, so two concurrent first hits can both store; fine for analytics, upgrade to a unique bucket key if exact counts matter.
   */
  if (ip && ip !== 'unknown' && (await MODEL.Visit.exists({ candidateId: candidate._id, ip, createdAt: { $gte: new Date(Date.now() - VISIT_DEDUP_WINDOW_MS) } }))) {
    return recorded;
  }

  const geo = ip && ip !== 'unknown' ? geoip.lookup(ip) : null;
  const location = geo ? [geo.city, geo.region, geo.country].filter(Boolean).join(', ') : '';

  const referrer = normalizeReferrer(body?.referrer);
  const profileId = link ? link.profileId : await resolveVisitProfileId(body?.profile, candidate._id);

  await MODEL.Visit.create({ candidateId: candidate._id, ip, location, referrer, profileId, shareLinkId: link?._id ?? null });
  // Counts only visits actually stored, so a 24h dedup hit above never inflates it.
  if (link) await MODEL.ShareLink.updateOne({ _id: link._id }, { $inc: { viewCount: 1 } }).exec();

  return recorded;
};

/**
 * The visitor's IP: the leftmost `X-Forwarded-For` entry, else `req.ip`.
 * Deliberately not `req.ip` alone: the rate-limit key uses the trusted
 * (rightmost, `TRUST_PROXY_HOPS`) entry, while visit geo wants the original
 * client. A direct caller can forge this header; accepted, since the visit
 * endpoint is public and a whole visit is forgeable anyway.
 */
const visitorIp = (req: Request): string => {
  const xff = req.headers['x-forwarded-for'];
  const first = (Array.isArray(xff) ? xff[0] : xff)?.split(',')[0]?.trim();
  if (first && isIP(first)) return first;
  return req.ip || req.socket.remoteAddress || 'unknown';
};

/**
 * The visited candidate's own non-deleted profile id, or null for
 * anything else (absent, malformed, foreign, deleted). The visit POST is
 * public, so a visitor must not be able to plant an arbitrary or another
 * candidate's id in someone's stats — and a bad value must never fail
 * the visit. Malformed ids are rejected before the query because
 * Mongoose would throw a CastError on them. The share-link endpoints use
 * the same check for the owner's `:id`.
 */
export const resolveVisitProfileId = async (raw: unknown, candidateId: Types.ObjectId | string | null): Promise<Types.ObjectId | null> => {
  if (!candidateId || typeof raw !== 'string' || !/^[a-f\d]{24}$/i.test(raw)) return null;
  const { idQuerySafe } = await import('@/utils/querySafe');
  const safeProfileIdQuery = idQuerySafe.safeQuery({}, { _id: raw });
  if (!('_id' in safeProfileIdQuery)) return null;
  const profile = await MODEL.Profile.findOne({ ...safeProfileIdQuery, candidateId, deletedAt: null }).select('_id').exec();
  return profile?._id ?? null;
};

const REFERRER_MAX_LENGTH = 2048;

/**
 * Reduces the client-forwarded `document.referrer` to a bare hostname
 * (lowercased, leading `www.`/`m.` stripped), or null for anything
 * missing, malformed, oversized or not http(s) — a bad value must never
 * fail the visit. Read from the body, not the `Referer` header: the visit
 * POST is an XHR from the profile page, so its own header names the CV
 * site rather than where the visitor came from.
 */
export const normalizeReferrer = (raw: unknown): string | null => {
  if (typeof raw !== 'string' || !raw || raw.length > REFERRER_MAX_LENGTH) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  return url.hostname.replace(/^(www|m)\./, '') || null;
};

export const fnExportPDF = async (req: Request, res: Response, next: NextFunction) => {
  // Use the authenticated user's own id — never a client-supplied one, or any authenticated user could export another candidate's PDF.
  const _id = req.user?._id;
  if (!_id) return next(new BadRequestError(t('candidate.userNotFound', req.lang)));

  const { idQuerySafe } = await import('@/utils/querySafe');
  const find = await MODEL.Candidate.findOne(idQuerySafe.safeQuery({}, { _id })).exec();
  if (!find) return next(new NotFoundError(t('candidate.userNotFound', req.lang)));

  const { email } = find;
  if (!email) return next(new BadRequestError(t('candidate.userNotFound', req.lang)));

  try {
    const lang = req.query['lang'] === 'en' ? 'en' : 'vi';

    // ?coverLetter=<id> exports that letter alone; `template`/`profile` don't apply to it.
    if (req.query['coverLetter'] !== undefined) {
      const letter = await handlerGetCoverLetterExport({ candidate: find, id: req.query['coverLetter'], lang });
      if (req.query['format'] === 'json') {
        formatReturn(res, { success: true, message: t('coverLetter.exportSuccess', lang), data: letter });
        return;
      }
      await createCoverLetterExport({ data: letter, res, lang, format: req.query['format'] === 'docx' ? 'docx' : 'pdf' });
      return;
    }

    const profileId = typeof req.query['profile'] === 'string' ? req.query['profile'] : undefined;
    const { success, message, data, appliedProfileId } = await handlerGetAboutMe({ identifier: email, lang, profileId });

    // ?format=json reuses the same aggregated data already assembled for
    // the PDF path — no new dependency, no new data-fetch.
    if (req.query['format'] === 'json') {
      formatReturn(res, { success, message, data });
      return;
    }

    /**
     * `template=modern` (issue #162) is a visual-style choice, not an
     * ATS-compatibility one — applies to both the `pdf` (default) and
     * `docx` formats. `template=classic` (the default, unchanged) keeps
     * every existing client on the pre-existing visual template/style.
     */
    const theme = req.query['template'] === 'modern' ? 'modern' : 'classic';
    const format = req.query['format'] === 'docx' ? 'docx' : 'pdf';
    // DOCX has no ATS layout, so `template=ats` renders (and is recorded) as classic there.
    const template = format === 'pdf' && req.query['template'] === 'ats' ? 'ats' : theme;

    // ?format=docx — same aggregated data, packed as a .docx instead of
    // rendered to PDF.
    if (format === 'docx') await createCVDocx(data, res, theme, lang);
    // ?template=ats — ATS-optimized template, same aggregated data.
    else if (template === 'ats') await createCVAts({ data, res, options: { lang } });
    else await createCV(data, res, { theme, lang });

    // Only reached after a successful render; the renderers throw on failure.
    await recordSnapshotSafely({ candidateId: _id, data, template, format, lang, profileId: appliedProfileId });
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};
