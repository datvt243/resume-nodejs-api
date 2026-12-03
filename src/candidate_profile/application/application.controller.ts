/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import { Request, Response, NextFunction } from 'express';
import { schemaApplication } from './application.validate';
import * as applicationService from './application.service';
import { createCrudController } from '@/candidate_profile/BaseController';
import { AuthenticationError } from '@/errors';
import { formatReturn, handleError } from '@/utils/index';
import { t } from '@/utils/i18n';

export const { fnCreate, fnUpdate } = createCrudController({
  schema: schemaApplication,
  service: applicationService,
});

export const fnGetStats = async (req: Request, res: Response, next: NextFunction) => {
  // Self only: the id comes from the verified JWT, never from the request.
  try {
    if (!req.user?._id) throw new AuthenticationError();
    const data = await applicationService.handlerGetStats(req.user._id);
    return formatReturn(res, { success: true, message: t('application.getStatsSuccess', req.lang), data });
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};
