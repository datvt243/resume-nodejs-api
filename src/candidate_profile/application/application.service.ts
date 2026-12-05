/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import ApplicationModel, { APPLICATION_STATUSES } from '@/models/application.model';
import { Candidate, CvSnapshot } from '@/models';
import ProfileModel from '@/models/profile.model';
import { createCrudService } from '@/candidate_profile/BaseService';
import { idQuerySafe } from '@/utils/querySafe';
import { t, DEFAULT_LANG } from '@/utils/i18n';
import { AuthenticationError, BadRequestError, ValidationError } from '@/errors';
import { withDBTimeout } from '@/utils/timeout';
import { sendAuthLinkEmail } from '@/services/mail';
import { logger } from '@/logger';

const crud = createCrudService({
  model: ApplicationModel,
  name: 'đơn ứng tuyển',
});

export const { handlerGet, handlerDelete } = crud;

/**
 * Joi only checks the shape of `profileId`; this rejects one that isn't a
 * non-deleted profile of the same candidate, so an application can never
 * point at someone else's (or a deleted) profile. `''` is normalised to
 * null (unlink); an omitted `profileId` is left out, so an update keeps
 * the current link.
 */
const checkProfileLink = async (item: Record<string, unknown>, lang: string): Promise<Record<string, unknown>> => {
  const profileId = item['profileId'] === '' ? null : item['profileId'];
  if (profileId === undefined) return item;
  if (profileId === null) return { ...item, profileId: null };

  const safeQuery = idQuerySafe.safeQuery({}, { _id: profileId, candidateId: item['candidateId'] });
  const owned = '_id' in safeQuery && 'candidateId' in safeQuery ? await ProfileModel.exists({ ...safeQuery, deletedAt: null }) : null;
  if (owned) return item;

  throw new BadRequestError(t('application.profileNotFound', lang));
};

// Same rule for `snapshotId`: only one of the caller's own CV snapshots; `''` unlinks, omitted keeps the link.
const checkSnapshotLink = async (item: Record<string, unknown>, lang: string): Promise<Record<string, unknown>> => {
  const snapshotId = item['snapshotId'] === '' ? null : item['snapshotId'];
  if (snapshotId === undefined) return item;
  if (snapshotId === null) return { ...item, snapshotId: null };

  const safeQuery = idQuerySafe.safeQuery({}, { _id: snapshotId, candidateId: item['candidateId'] });
  const owned = '_id' in safeQuery && 'candidateId' in safeQuery ? await withDBTimeout(CvSnapshot.exists(safeQuery).exec()) : null;
  if (owned) return item;

  const message = t('application.snapshotNotFound', lang);
  throw new ValidationError(message, [{ field: 'snapshotId', message }]);
};

const checkLinks = async (item: Record<string, unknown>, lang: string) => checkSnapshotLink(await checkProfileLink(item, lang), lang);

const OPEN_STATUS_RANK: Record<string, number> = { applied: 0, interview: 1, offer: 2 };

/** Open statuses move forward only (skips allowed) or end in `rejected`; `accepted` follows `offer`; `accepted`/`rejected` are final. */
export const isStatusTransitionAllowed = (from: string, to: string): boolean => {
  const fromRank = OPEN_STATUS_RANK[from];
  if (from === to) return true;
  if (fromRank === undefined) return false;
  if (to === 'rejected') return true;
  if (to === 'accepted') return from === 'offer';
  const toRank = OPEN_STATUS_RANK[to];
  return toRank !== undefined && toRank > fromRank;
};

type StatusEntry = { status: string; at: number };
type StoredApplication = { status?: string; statusHistory?: StatusEntry[]; followUpAt?: number | null };

/** A followUpAt already due when saved never gets a reminder, so it is marked sent right away. */
const followUpMarker = (followUpAt: unknown, now: number): number | null => (typeof followUpAt === 'number' && followUpAt <= now ? now : null);

/**
 * Checks the status transition against the stored row, appends a history
 * entry on a real status change, and resets the reminder marker only when
 * followUpAt actually changes (PUT re-sends the whole document). A missing,
 * deleted or foreign id skips all of it so the base update still answers
 * its own 404/403.
 */
const applyStoredState = async (item: Record<string, unknown>, lang: string): Promise<Record<string, unknown>> => {
  const status = item['status'];
  if (typeof status !== 'string' && item['followUpAt'] === undefined) return item;

  const safeQuery = idQuerySafe.safeQuery({}, { _id: item['_id'], candidateId: item['candidateId'] });
  if (!('_id' in safeQuery && 'candidateId' in safeQuery)) return item;

  // shortcut: read-then-write, so two concurrent updates can both pass; fine for one candidate's own data, use a conditional updateOne if that changes.
  const current = await withDBTimeout(
    ApplicationModel.findOne({ ...safeQuery, deletedAt: null }).select('status statusHistory followUpAt').lean<StoredApplication>().exec(),
  );
  if (!current) return item;

  const now = Date.now();
  const next = { ...item };
  if (typeof status === 'string' && typeof current.status === 'string') {
    if (!isStatusTransitionAllowed(current.status, status)) throw new BadRequestError(t('application.statusTransitionInvalid', lang));
    if (status !== current.status) next['statusHistory'] = [...(current.statusHistory ?? []), { status, at: now }];
  }
  if (item['followUpAt'] !== undefined && item['followUpAt'] !== (current.followUpAt ?? null)) {
    next['followUpReminderSentAt'] = followUpMarker(item['followUpAt'], now);
  }
  return next;
};

export const handlerCreate = async (item: Record<string, unknown>, lang: string = DEFAULT_LANG) => {
  const now = Date.now();
  const seeded = { ...item, statusHistory: [{ status: item['status'], at: now }], followUpReminderSentAt: followUpMarker(item['followUpAt'], now) };
  return crud.handlerCreate(await checkLinks(seeded, lang), lang);
};

export const handlerUpdate = async (props: { item: Record<string, unknown>; userID?: string | undefined; lang?: string | undefined }) => {
  const lang = props.lang ?? DEFAULT_LANG;
  const item = await applyStoredState(props.item, lang);
  return crud.handlerUpdate({ ...props, item: await checkLinks(item, lang) });
};

const FUNNEL_STAGES = ['applied', 'interview', 'offer', 'accepted'];

const ratio = (count: number, of: number): number | null => (of === 0 ? null : Math.round((count / of) * 1e4) / 1e4);

/**
 * `candidateId` is always req.user._id. A row counts in every funnel stage
 * up to the highest one it ever reached (history or current status), so
 * skipped stages count as reached and a later `rejected` keeps its stages.
 */
export const handlerGetStats = async (candidateId: string) => {
  const safeQuery = idQuerySafe.safeQuery({}, { candidateId });
  if (!('candidateId' in safeQuery)) throw new AuthenticationError();
  const rows = await withDBTimeout(
    ApplicationModel.find({ ...safeQuery, deletedAt: null }).select('status statusHistory').lean<StoredApplication[]>().exec(),
  );
  const reached = rows.map((row) =>
    Math.max(0, ...[...(row.statusHistory ?? []).map((entry) => entry.status), row.status].map((s) => FUNNEL_STAGES.indexOf(s ?? ''))),
  );
  const counts = FUNNEL_STAGES.map((_stage, rank) => reached.filter((r) => r >= rank).length);
  const applied = counts[0] ?? 0;

  return {
    total: rows.length,
    byStatus: APPLICATION_STATUSES.map((status) => ({ status, count: rows.filter((row) => row.status === status).length })),
    funnel: FUNNEL_STAGES.map((stage, rank) => {
      const count = counts[rank] ?? 0;
      return { stage, count, rate: ratio(count, counts[rank - 1] ?? count), rateFromApplied: ratio(count, applied) };
    }),
  };
};

export const FOLLOW_UP_SWEEP_MS = 15 * 60 * 1000;

const DUE_FILTER = { deletedAt: null, followUpEmail: true, followUpReminderSentAt: null, status: { $nin: ['accepted', 'rejected'] } };

/**
 * Emails every due, opted-in, still-open application once per followUpAt.
 * Each row is claimed (marker set under the full due filter) right before
 * its send, so an overlapping sweep or an edit that closed/opted out the
 * row since the find can't produce a mail; a failed send releases the
 * claim so the next sweep retries. Filters are server-built, never from a
 * request, so they skip QuerySafe (it would also block the operators).
 * shortcut: in-process, one sweep per app instance; claims keep copies from duplicating, move to an external scheduler if timing ever matters.
 */
export const runFollowUpSweep = async (now: number = Date.now()): Promise<number> => {
  const due = await withDBTimeout(
    ApplicationModel.find({ ...DUE_FILTER, followUpAt: { $ne: null, $lte: now } })
      .select('company position candidateId followUpAt')
      .lean<{ _id: unknown; company?: string; position?: string; candidateId: unknown; followUpAt: number }[]>()
      .exec(),
  );

  let sent = 0;
  for (const row of due) {
    try {
      const owner = await withDBTimeout(Candidate.findById(row.candidateId).select('email').lean<{ email?: string }>().exec());
      if (!owner?.email) continue;
      const claim = await withDBTimeout(
        ApplicationModel.updateOne({ ...DUE_FILTER, _id: row._id, followUpAt: row.followUpAt }, { followUpReminderSentAt: now }).exec(),
      );
      if (claim.modifiedCount !== 1) continue;
      try {
        await sendAuthLinkEmail(owner.email, 'applicationFollowUp', '', DEFAULT_LANG, { company: row.company ?? '', position: row.position ?? '' });
      } catch (err) {
        await withDBTimeout(ApplicationModel.updateOne({ _id: row._id, followUpReminderSentAt: now }, { followUpReminderSentAt: null }).exec());
        throw err;
      }
      sent += 1;
    } catch (err) {
      logger.error('[application] Follow-up reminder failed', { err: (err as Error).message, stack: (err as Error).stack });
    }
  }
  return sent;
};

export const startFollowUpReminders = (): NodeJS.Timeout => {
  const timer = setInterval(() => {
    runFollowUpSweep().catch((err: Error) => logger.error('[application] Follow-up sweep failed', { err: err.message, stack: err.stack }));
  }, FOLLOW_UP_SWEEP_MS);
  timer.unref();
  return timer;
};
