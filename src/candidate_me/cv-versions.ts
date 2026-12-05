/**
 * CV snapshot history: every owner PDF/DOCX export stores the resolved CV
 * it rendered; `GET /api/v1/cv/versions[/:id]` reads them back.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import { NextFunction, Request, Response } from 'express';
import type { Types } from 'mongoose';
import { isDeepStrictEqual } from 'util';

import { handleError } from '@/utils';
import { ok } from '@/utils/response';
import { idQuerySafe } from '@/utils/querySafe';
import { t } from '@/utils/i18n';
import { AuthenticationError, NotFoundError } from '@/errors';
import { listMeta, MAX_PAGE_LIMIT, parsePositiveInt } from '@/services';
import { logger } from '@/logger';
import * as MODELS from '@/models';

export const SNAPSHOT_RETENTION = 50;

const OBJECT_ID = /^[a-f\d]{24}$/i;
const LIST_FIELDS = '_id template format lang profileId createdAt';
// `_id` breaks createdAt ties so the order is stable across pages and the eviction cut.
const NEWEST_FIRST = { createdAt: -1, _id: -1 } as const;
// Account state, not CV content: a cron or settings change must not look like a new version.
export const ACCOUNT_FIELDS = new Set(['visitDigestSentWeek', 'visitDigestEmail', 'emailVerified', 'isPublic', 'slug', 'cvFile', 'deletedAt']);

const withoutAccountFields = (data: unknown): unknown =>
  data && typeof data === 'object' && !Array.isArray(data) ? Object.fromEntries(Object.entries(data).filter(([key]) => !ACCOUNT_FIELDS.has(key))) : data;

type CandidateId = Types.ObjectId | string;
type StoredSnapshot = { data?: unknown; template?: string; lang?: string; profileId?: Types.ObjectId | null };

export type SnapshotInput = {
  candidateId: CandidateId;
  data: unknown;
  template: 'classic' | 'modern' | 'ats';
  format: 'pdf' | 'docx';
  lang: 'vi' | 'en';
  profileId: Types.ObjectId | string | null;
};

/**
 * Stores one snapshot unless it repeats the newest one (`format` is not
 * compared), then hard-deletes the oldest beyond SNAPSHOT_RETENTION.
 * Snapshots a live application points at are left out of that count and
 * never deleted.
 * shortcut: check-then-create, so two concurrent identical exports can both store; fine for one user's downloads, upgrade to a unique content-hash key if exact dedupe matters.
 */
export const handlerRecordSnapshot = async (input: SnapshotInput) => {
  const query = idQuerySafe.safeQuery({}, { candidateId: String(input.candidateId) });
  if (!('candidateId' in query)) throw new AuthenticationError();
  const data = withoutAccountFields(input.data);
  const newest = await MODELS.CvSnapshot.findOne(query).sort(NEWEST_FIRST).select('data template lang profileId').lean<StoredSnapshot>().exec();
  if (
    newest &&
    newest.template === input.template &&
    newest.lang === input.lang &&
    String(newest.profileId ?? null) === String(input.profileId ?? null) &&
    // Older snapshots may still hold the account fields, so strip both sides.
    isDeepStrictEqual(withoutAccountFields(newest.data), data)
  ) {
    return;
  }

  await MODELS.CvSnapshot.create({ ...input, data });
  if ((await MODELS.CvSnapshot.countDocuments(query).exec()) <= SNAPSHOT_RETENTION) return;

  const linked = await MODELS.Application.distinct('snapshotId', { ...query, deletedAt: null, snapshotId: { $ne: null } }).exec();
  const evicted = await MODELS.CvSnapshot.find({ ...query, _id: { $nin: linked } })
    .sort(NEWEST_FIRST)
    .skip(SNAPSHOT_RETENTION)
    .select('_id')
    .lean<{ _id: Types.ObjectId }[]>()
    .exec();
  if (evicted.length) await MODELS.CvSnapshot.deleteMany({ _id: { $in: evicted.map(({ _id }) => _id) } }).exec();
};

// The export has already been sent when this runs, so a failure is only logged.
export const recordSnapshotSafely = async (input: SnapshotInput) => {
  try {
    await handlerRecordSnapshot(input);
  } catch (err) {
    logger.error('[cv-versions] Snapshot save failed', { err: (err as Error).message, stack: (err as Error).stack });
  }
};

export const handlerList = async ({ candidateId, page, limit }: { candidateId: string; page: number; limit: number }) => {
  const query = idQuerySafe.safeQuery({}, { candidateId });
  if (!('candidateId' in query)) throw new AuthenticationError();
  const [data, total] = await Promise.all([
    MODELS.CvSnapshot.find(query, LIST_FIELDS).sort(NEWEST_FIRST).skip((page - 1) * limit).limit(limit).lean().exec(),
    MODELS.CvSnapshot.countDocuments(query).exec(),
  ]);
  return { data, meta: listMeta(total, page, limit) };
};

/** The caller's own snapshot, or null for a malformed, unknown or foreign id (one 404 for all). */
export const handlerGet = async ({ candidateId, id }: { candidateId: string; id: unknown }) => {
  if (typeof id !== 'string' || !OBJECT_ID.test(id)) return null;
  const query = idQuerySafe.safeQuery({}, { _id: id, candidateId });
  if (!('_id' in query && 'candidateId' in query)) return null;
  return MODELS.CvSnapshot.findOne(query, { __v: 0, candidateId: 0, updatedAt: 0 }).lean().exec();
};

export const fnListCvVersions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user?._id) throw new AuthenticationError();
    const page = parsePositiveInt(req.query['page']) ?? 1;
    const limit = Math.min(parsePositiveInt(req.query['limit']) ?? MAX_PAGE_LIMIT, MAX_PAGE_LIMIT);
    const { data, meta } = await handlerList({ candidateId: String(req.user._id), page, limit });
    return ok(res, data, t('cvVersion.listed', req.lang), meta);
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};

export const fnGetCvVersion = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user?._id) throw new AuthenticationError();
    const snapshot = await handlerGet({ candidateId: String(req.user._id), id: req.params['id'] });
    if (!snapshot) throw new NotFoundError(t('cvVersion.notFound', req.lang));
    return ok(res, snapshot, t('cvVersion.fetched', req.lang));
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};
