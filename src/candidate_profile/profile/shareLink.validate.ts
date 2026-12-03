/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import Joi from 'joi';

export const SHARE_LINK_DEFAULT_DAYS = 30;
export const SHARE_LINK_MAX_DAYS = 365;
const DAY_MS = 24 * 60 * 60 * 1000;

// Built per request: the allowed expiry window moves with the clock.
export const schemaShareLink = (now: number) =>
  Joi.object({
    expiresAt: Joi.date()
      .iso()
      .greater(new Date(now))
      .max(new Date(now + SHARE_LINK_MAX_DAYS * DAY_MS))
      .default(() => new Date(now + SHARE_LINK_DEFAULT_DAYS * DAY_MS)),
    label: Joi.string().trim().max(100).allow('', null),
    // verifyToken injects the caller's id; ownership comes from req.user only.
    candidateId: Joi.any().strip(),
  });
