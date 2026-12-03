/**
 * POST /api/v1/cv/tailor — ranks the authenticated candidate's own
 * education/experience/project/certificate entries against a job
 * description; `save: true` also stores the suggested subset as a new
 * CV profile.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import { NextFunction, Request, Response } from 'express';
import Joi from 'joi';
import { Model } from 'mongoose';

import { handleError } from '@/utils';
import { ok, created } from '@/utils/response';
import { validateSchema } from '@/utils/valid';
import { idQuerySafe } from '@/utils/querySafe';
import { t } from '@/utils/i18n';
import { BadRequestError, ValidationError } from '@/errors';
import { rankSections, type TailorEntry } from '@/services/cvTailor';
import { handlerCreate as createProfile } from '@/candidate_profile/profile/profile.service';
import type { CrudDocument } from '@/services';
import * as MODELS from '@/models';

export const schemaCvTailor = Joi.object({
  jobDescription: Joi.string().trim().min(1).required(),
  save: Joi.boolean().default(false),
  name: Joi.string().trim().min(1).max(100),
  // verifyToken injects the caller's id; ownership comes from req.user only.
  candidateId: Joi.any().strip(),
});

const asCrud = (model: unknown) => model as Model<CrudDocument>;

export const fnCvTailor = async (req: Request, res: Response, next: NextFunction) => {
  const owner = idQuerySafe.safeQuery({}, { candidateId: req.user?._id });
  if (!('candidateId' in owner)) return next(new BadRequestError(t('candidate.userNotFound', req.lang)));

  const validation = validateSchema({ schema: schemaCvTailor, item: { ...(req.body as Record<string, unknown>) }, lang: req.lang });
  if (!validation.isValidated) return next(new ValidationError(validation.message, validation.errors ?? []));
  const { jobDescription, save, name } = validation.value as { jobDescription: string; save: boolean; name?: string };

  try {
    const filter = { ...owner, deletedAt: null };
    const entriesOf = (model: unknown) => asCrud(model).find(filter).lean<TailorEntry[]>().exec();
    const [education, experience, project, certificate] = await Promise.all([
      entriesOf(MODELS.Education),
      entriesOf(MODELS.Experience),
      entriesOf(MODELS.Project),
      entriesOf(MODELS.Certificate),
    ]);

    const ranking = rankSections(jobDescription, { education, experience, project, certificate });
    if (!save) return ok(res, ranking, t('cvTailor.completed', req.lang));

    if (!Object.values(ranking.suggested).some((ids) => ids.length)) {
      const noMatch = t('cvTailor.noMatchingEntries', req.lang);
      throw new ValidationError(noMatch, [{ field: 'jobDescription', message: noMatch }]);
    }

    const idsOf = async (model: unknown) => (await asCrud(model).find(filter, '_id').lean<TailorEntry[]>().exec()).map((doc) => String(doc['_id']));
    const [awardIds, referenceIds] = await Promise.all([idsOf(MODELS.Award), idsOf(MODELS.Reference)]);

    const { data: profile } = await createProfile(
      {
        candidateId: owner['candidateId'],
        name: name ?? `Tailored ${new Date().toISOString().slice(0, 10)}`,
        ...ranking.suggested,
        awardIds,
        referenceIds,
      },
      req.lang,
    );
    return created(res, { ...ranking, profile }, t('cvTailor.saved', req.lang));
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};
