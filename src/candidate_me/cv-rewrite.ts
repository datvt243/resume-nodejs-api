/**
 * POST /api/v1/cv/rewrite — up to 3 LLM rewrite suggestions for the
 * description of one of the caller's own experience/project entries.
 * Suggestions only: nothing is written.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import { NextFunction, Request, Response } from 'express';
import Joi from 'joi';
import { Model } from 'mongoose';

import { handleError } from '@/utils';
import { ok } from '@/utils/response';
import { validateSchema } from '@/utils/valid';
import { idQuerySafe } from '@/utils/querySafe';
import { t, type SupportedLang } from '@/utils/i18n';
import { AppError, AuthenticationError, ErrorCode, NotFoundError, ValidationError } from '@/errors';
import { isAiRewriteEnabled, redact, requestSuggestions } from '@/services/aiRewrite';
import * as MODELS from '@/models';

const MAX_SUGGESTIONS = 3;
const OBJECT_ID = /^[a-f\d]{24}$/i;

export const schemaCvRewrite = Joi.object({
  section: Joi.string().valid('experience', 'project').required(),
  id: Joi.string().trim().required(),
  lang: Joi.string().valid('vi', 'en'),
  // verifyToken injects the caller's id; ownership comes from req.user only.
  candidateId: Joi.any().strip(),
});

type Section = 'experience' | 'project';
type Entry = { description?: Partial<Record<SupportedLang, string>>; position?: string; company?: string; technology?: string[] };

const MODEL_OF: Record<Section, unknown> = { experience: MODELS.Experience, project: MODELS.Project };

const findEntry = async (section: Section, id: string, candidateId: string) => {
  if (!OBJECT_ID.test(id)) return null;
  const query = idQuerySafe.safeQuery({}, { _id: id, candidateId });
  if (!('_id' in query && 'candidateId' in query)) return null;
  return (MODEL_OF[section] as Model<Entry>)
    .findOne({ ...query, deletedAt: null }, 'description position company technology')
    .lean<Entry>()
    .exec();
};

export const fnCvRewrite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reqLang = (req.lang ?? 'vi') as SupportedLang;
    if (!isAiRewriteEnabled()) throw new AppError({ message: t('cvRewrite.disabled', reqLang), errorCode: ErrorCode.SERVICE_UNAVAILABLE });
    if (!req.user?._id) throw new AuthenticationError();

    const validation = validateSchema({ schema: schemaCvRewrite, item: { ...(req.body as Record<string, unknown>) }, lang: req.lang });
    if (!validation.isValidated) throw new ValidationError(validation.message, validation.errors ?? []);
    const { section, id, lang = reqLang } = validation.value as { section: Section; id: string; lang?: SupportedLang };

    const entry = await findEntry(section, id, String(req.user._id));
    if (!entry) throw new NotFoundError(t('cvRewrite.notFound', reqLang));

    const original = entry.description?.[lang] ?? '';
    if (!original.trim()) {
      const empty = t('cvRewrite.emptyDescription', reqLang);
      throw new ValidationError(empty, [{ field: 'description', message: empty }]);
    }

    const context = section === 'experience' ? { label: 'company' as const, value: entry.company ?? '' } : { label: 'technology' as const, value: (entry.technology ?? []).join(', ') };
    const suggestions = (
      await requestSuggestions({ description: redact(original), position: redact(entry.position ?? ''), context: { ...context, value: redact(context.value) } }, lang)
    ).slice(0, MAX_SUGGESTIONS);
    if (!suggestions.length) throw new AppError({ message: t('errors.serviceUnavailable', reqLang), errorCode: ErrorCode.SERVICE_UNAVAILABLE });

    return ok(res, { section, id, lang, original, suggestions }, t('cvRewrite.completed', reqLang));
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};
