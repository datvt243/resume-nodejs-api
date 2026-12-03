/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import { schemaCoverLetter } from './coverLetter.validate';
import * as coverLetterService from './coverLetter.service';
import { createCrudController } from '@/candidate_profile/BaseController';

export const { fnCreate, fnUpdate } = createCrudController({
  schema: schemaCoverLetter,
  service: coverLetterService,
});
