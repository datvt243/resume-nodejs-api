/**
 * GET /api/me/:identifier/download-pdf — unauthenticated ATS PDF of a
 * public profile, so the public portfolio can proxy it instead of keeping
 * its own copy of the template. Same data path as GET /api/me/:identifier
 * and the same renderer as the owner's download-pdf?template=ats.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import { createHash } from 'crypto';
import { NextFunction, Request, Response } from 'express';

import { handleError } from '@/utils';
import { BadRequestError } from '@/errors';
import { t } from '@/utils/i18n';
import { handlerGetAboutMe, profileNotFound } from '@/candidate_me/index';
import { canViewPublicly, findActiveShareLink } from '@/candidate_profile/profile/shareLink.service';
import { cvFilename, renderAtsPdfBuffer, type AtsContent } from '@/services/createPDF.ats';
import type { AggregatedCandidateData } from '@/types/candidate.type';
import type { SupportedLang } from '@/utils/i18n';

export const PUBLIC_PDF_CACHE_TTL_MS = 60 * 60 * 1000;
export const PUBLIC_PDF_CACHE_MAX_ENTRIES = 50;

interface RenderedPdf {
  buffer: Buffer;
  content: AtsContent;
}

/**
 * Keyed by a hash of the exact data being rendered (plus lang), so any
 * edit to the CV produces a new key and no write path needs an
 * invalidation hook. Holds the render promise rather than the buffer, so
 * concurrent identical requests share one Puppeteer launch.
 */
const cache = new Map<string, { expiresAt: number; pdf: Promise<RenderedPdf> }>();

export const clearPublicPdfCache = (): void => cache.clear();

const renderCached = (data: AggregatedCandidateData, lang: SupportedLang): Promise<RenderedPdf> => {
  const now = Date.now();
  const key = createHash('sha256').update(lang).update(JSON.stringify(data)).digest('hex');
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) return hit.pdf;

  for (const [staleKey, entry] of cache) if (entry.expiresAt <= now) cache.delete(staleKey);
  // Map iterates in insertion order, so the first key is the oldest entry.
  for (const oldestKey of cache.keys()) {
    if (cache.size < PUBLIC_PDF_CACHE_MAX_ENTRIES) break;
    cache.delete(oldestKey);
  }

  const pdf = renderAtsPdfBuffer(data, { lang });
  cache.set(key, { expiresAt: now + PUBLIC_PDF_CACHE_TTL_MS, pdf });
  // A failed render must not be served from the cache for the rest of the TTL.
  pdf.catch(() => {
    if (cache.get(key)?.pdf === pdf) cache.delete(key);
  });
  return pdf;
};

export const fnDownloadPublicPdf = async (req: Request, res: Response, next: NextFunction) => {
  const { identifier } = req.params;
  // Only the ATS template is public: the classic renderer also writes the file under public/.
  if (req.query['template'] !== undefined && req.query['template'] !== 'ats') {
    return next(new BadRequestError(t('publicProfile.atsTemplateOnly', req.lang)));
  }
  if (!identifier) {
    return next(new BadRequestError(t('publicProfile.identifierRequired', req.lang)));
  }
  const lang: SupportedLang = req.query['lang'] === 'en' ? 'en' : 'vi';
  const profileId = typeof req.query['profile'] === 'string' ? req.query['profile'] : undefined;

  try {
    const share = req.query['share'];
    const link = share === undefined ? null : await findActiveShareLink(share);
    if (share !== undefined && !link) return next(profileNotFound(lang));
    const _me = await handlerGetAboutMe({ identifier, lang, profileId: link ? String(link.profileId) : profileId });
    const data = _me.data as (AggregatedCandidateData & { _id?: unknown; isPublic?: boolean }) | null;
    // Private profile answers exactly like an unknown one unless opened through its own share link, same as fnGetAboutMe.
    if (!data || !canViewPublicly(data, link)) return next(profileNotFound(lang));

    const { buffer, content } = await renderCached(data, lang);
    res.setHeader('Content-Disposition', `attachment; filename="${cvFilename({ cvFileName: data.cvFileName, content, lang })}"`);
    res.contentType('application/pdf');
    res.send(buffer);
  } catch (err) {
    handleError({ err, next, lang: req.lang });
  }
};
