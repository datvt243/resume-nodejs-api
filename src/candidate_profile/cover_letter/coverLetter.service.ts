/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import type { Types } from 'mongoose';
import CoverLetterModel from '@/models/coverLetter.model';
import ApplicationModel from '@/models/application.model';
import { createCrudService } from '@/candidate_profile/BaseService';
import { idQuerySafe } from '@/utils/querySafe';
import { t, DEFAULT_LANG, type SupportedLang } from '@/utils/i18n';
import { NotFoundError, ValidationError } from '@/errors';
import { withDBTimeout } from '@/utils/timeout';
import type { CoverLetterData } from '@/services/createCoverLetter';
import { VISIT_STATS_DEFAULT_TZ } from '@/candidate/visitStats.service';

const crud = createCrudService({
  model: CoverLetterModel,
  name: 'thư xin việc',
});

export const { handlerGet, handlerDelete } = crud;

/**
 * Joi only checks the shape of `applicationId`; this rejects one that isn't
 * a non-deleted application of the same candidate. `''` is normalised to
 * null (unlink); an omitted `applicationId` is left out, so an update keeps
 * the current link. Same rule as `profileId` on applications.
 */
const checkApplicationLink = async (item: Record<string, unknown>, lang: string): Promise<Record<string, unknown>> => {
  const applicationId = item['applicationId'] === '' ? null : item['applicationId'];
  if (applicationId === undefined) return item;
  if (applicationId === null) return { ...item, applicationId: null };

  const safeQuery = idQuerySafe.safeQuery({}, { _id: applicationId, candidateId: item['candidateId'] });
  const owned = '_id' in safeQuery && 'candidateId' in safeQuery ? await withDBTimeout(ApplicationModel.exists({ ...safeQuery, deletedAt: null }).exec()) : null;
  if (owned) return item;

  const message = t('coverLetter.applicationNotFound', lang);
  throw new ValidationError(message, [{ field: 'applicationId', message }]);
};

export const handlerCreate = async (item: Record<string, unknown>, lang: string = DEFAULT_LANG) => {
  return crud.handlerCreate(await checkApplicationLink(item, lang), lang);
};

export const handlerUpdate = async (props: { item: Record<string, unknown>; userID?: string | undefined; lang?: string | undefined }) => {
  return crud.handlerUpdate({ ...props, item: await checkApplicationLink(props.item, props.lang ?? DEFAULT_LANG) });
};

type ExportCandidate = {
  _id: unknown;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  socialMedia?: { github?: string | null; linkedin?: string | null; website?: string | null } | null;
};

type StoredLetter = { body?: { vi?: string; en?: string }; applicationId?: Types.ObjectId | null };

/** Today as `YYYY-MM-DD` in the app's default zone — the host clock is UTC, a day behind Vietnam's morning. */
const today = (now: Date): string => new Intl.DateTimeFormat('en-CA', { timeZone: VISIT_STATS_DEFAULT_TZ }).format(now);

/**
 * The caller's own letter resolved for export (`download-pdf?coverLetter=`).
 * Malformed id → 400 at `coverLetter`; unknown, deleted or another
 * candidate's → one 404, so a foreign id can't be told from a missing one.
 */
export const handlerGetExport = async ({ candidate, id, lang }: { candidate: ExportCandidate; id: unknown; lang: SupportedLang }): Promise<CoverLetterData> => {
  if (typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) {
    const message = t('coverLetter.invalidId', lang);
    throw new ValidationError(message, [{ field: 'coverLetter', message }]);
  }
  const candidateId = String(candidate._id);
  const safeQuery = idQuerySafe.safeQuery({}, { _id: id, candidateId });
  const letter =
    '_id' in safeQuery && 'candidateId' in safeQuery
      ? await withDBTimeout(CoverLetterModel.findOne({ ...safeQuery, deletedAt: null }).select('body applicationId').lean<StoredLetter>().exec())
      : null;
  if (!letter) throw new NotFoundError(t('coverLetter.notFound', lang));

  // A deleted (or since-unlinked) application just drops the company/position line.
  const appQuery = letter.applicationId ? idQuerySafe.safeQuery({}, { _id: String(letter.applicationId), candidateId }) : {};
  const application =
    '_id' in appQuery && 'candidateId' in appQuery
      ? await withDBTimeout(ApplicationModel.findOne({ ...appQuery, deletedAt: null }).select('company position').lean<{ company?: string; position?: string }>().exec())
      : null;

  const { vi = '', en = '' } = letter.body ?? {};
  const [chosen, other] = lang === 'en' ? [en, vi] : [vi, en];
  const social = candidate.socialMedia ?? {};
  return {
    fullName: `${candidate.firstName ?? ''} ${candidate.lastName ?? ''}`.trim(),
    contact: {
      email: candidate.email ?? '',
      phone: candidate.phone ?? '',
      address: candidate.address ?? '',
      github: social.github ?? '',
      linkedin: social.linkedin ?? '',
      website: social.website ?? '',
    },
    date: today(new Date()),
    company: application ? (application.company ?? '') : null,
    position: application ? (application.position ?? '') : null,
    // Whitespace-only counts as empty, so it falls back to the other language.
    body: chosen.trim() ? chosen : other,
  };
};
