/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import { NextFunction, Request, Response } from 'express';

import { handleError } from '@/utils';
import { created, ok } from '@/utils/response';
import { validateSchema } from '@/utils/valid';
import { t } from '@/utils/i18n';
import { AuthenticationError, NotFoundError, ValidationError } from '@/errors';
import { MAX_PAGE_LIMIT, parsePositiveInt } from '@/services';
import { resolveVisitProfileId } from '@/candidate_me';
import { schemaShareLink } from './shareLink.validate';
import * as shareLinkService from './shareLink.service';

// Self only: the owner id comes from the verified JWT, never from the request, and `:id` must be one of their own profiles.
const ownProfileId = async (req: Request) => {
  if (!req.user?._id) throw new AuthenticationError();
  const profileId = await resolveVisitProfileId(req.params['id'], req.user._id);
  if (!profileId) throw new NotFoundError(t('shareLink.profileNotFound', req.lang));
  return { candidateId: req.user._id, profileId: String(profileId) };
};

export const fnCreateShareLink = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const owner = await ownProfileId(req);
    const validation = validateSchema({ schema: schemaShareLink(Date.now()), item: { ...(req.body as Record<string, unknown>) }, lang: req.lang });
    if (!validation.isValidated) throw new ValidationError(validation.message, validation.errors ?? []);
    const { expiresAt, label } = validation.value as { expiresAt: Date; label?: string | null };
    const link = await shareLinkService.handlerCreate({ ...owner, expiresAt, label });
    return created(res, link, t('shareLink.created', req.lang));
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};

export const fnListShareLinks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const owner = await ownProfileId(req);
    const page = parsePositiveInt(req.query['page']) ?? 1;
    const limit = Math.min(parsePositiveInt(req.query['limit']) ?? MAX_PAGE_LIMIT, MAX_PAGE_LIMIT);
    const { data, meta } = await shareLinkService.handlerList({ ...owner, page, limit });
    return ok(res, data, t('shareLink.listed', req.lang), meta);
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};

export const fnRevokeShareLink = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const owner = await ownProfileId(req);
    const link = await shareLinkService.handlerRevoke({ ...owner, shareId: req.params['shareId'] });
    if (!link) throw new NotFoundError(t('shareLink.notFound', req.lang));
    return ok(res, link, t('shareLink.revoked', req.lang));
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};
