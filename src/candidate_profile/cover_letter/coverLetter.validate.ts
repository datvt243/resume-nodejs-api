/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import Joi from 'joi';
import { _id, candidateId } from '@/config/joi.config';

export const COVER_LETTER_BODY_MAX = 5000;

const bodyText = Joi.string().allow('').max(COVER_LETTER_BODY_MAX);

type LocalizedBody = { vi?: string; en?: string };

// At least one language must have non-whitespace text.
const hasText: Joi.CustomValidator<LocalizedBody> = (value, helpers) => (value.vi?.trim() || value.en?.trim() ? value : helpers.error('any.required'));

export const schemaCoverLetter = Joi.object({
  _id,
  title: Joi.string().min(1).max(100).trim().required(),
  body: Joi.object<LocalizedBody>({ vi: bodyText, en: bodyText }).required().custom(hasText),
  // null or '' unlinks; ownership is checked in coverLetter.service.ts.
  applicationId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .allow(null, ''),
  candidateId,
});
