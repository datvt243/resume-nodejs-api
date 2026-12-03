/**
 * Weekly profile-visit digest: emails every opted-in candidate
 * their visits for the last complete ISO week (Asia/Ho_Chi_Minh) vs the
 * week before, built from `handlerGetVisitStats`. Run by
 * `src/scripts/send-visit-digest.ts` from a Render cron job.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import { Candidate } from '@/models';
import { t, DEFAULT_LANG } from '@/utils/i18n';
import { withDBTimeout } from '@/utils/timeout';
import { sendAuthLinkEmail } from '@/services/mail';
import { logger } from '@/logger';
import { handlerGetVisitStats, lastCompleteIsoWeeks, type VisitStats } from '@/candidate/visitStats.service';

const TOP = 3;

const lines = (rows: string[]): string => (rows.length ? rows.map((row) => `- ${row}`).join('\n') : '-');

const digestParams = (week: string, current: VisitStats, previous: VisitStats): Record<string, string> => {
  const label = (key: string) => t(`mail.visitDigest.${key}`, DEFAULT_LANG);
  return {
    week,
    thisWeek: String(current.total),
    lastWeek: String(previous.total),
    sources: lines(current.sources.slice(0, TOP).map((row) => `${row.source ?? label('direct')}: ${row.count}`)),
    countries: lines(current.countries.slice(0, TOP).map((row) => `${row.country ?? label('unknown')}: ${row.count}`)),
    profiles: lines(
      current.profiles.map((row) => {
        const name = row.profileId === null ? label('defaultProfile') : (row.name ?? row.profileId);
        return `${name}${row.deleted ? ` (${label('deleted')})` : ''}: ${row.count}`;
      }),
    ),
  };
};

/**
 * Sends at most one digest per candidate per ISO week: the candidate is
 * claimed (visitDigestSentWeek set to the week label, only if not already
 * it) right before the send, and a failed send restores the previous value.
 * Filters are server-built, never from a request, so they skip QuerySafe.
 * Returns how many digests were sent.
 */
export const runVisitDigest = async (now: number = Date.now()): Promise<number> => {
  const { label, thisWeek, lastWeek } = lastCompleteIsoWeeks(now);
  const due = { visitDigestEmail: true, deletedAt: null, visitDigestSentWeek: { $ne: label } };
  const candidates = await withDBTimeout(
    Candidate.find(due).select('email visitDigestSentWeek').lean<{ _id: unknown; email?: string; visitDigestSentWeek?: string | null }[]>().exec(),
  );

  let sent = 0;
  for (const candidate of candidates) {
    try {
      if (!candidate.email) continue;
      const current = await withDBTimeout(handlerGetVisitStats(String(candidate._id), thisWeek));
      if (current.total === 0) continue;
      const previous = await withDBTimeout(handlerGetVisitStats(String(candidate._id), lastWeek));

      const claim = await withDBTimeout(Candidate.updateOne({ ...due, _id: candidate._id }, { visitDigestSentWeek: label }).exec());
      if (claim.modifiedCount !== 1) continue;
      const release = () =>
        withDBTimeout(
          Candidate.updateOne({ _id: candidate._id, visitDigestSentWeek: label }, { visitDigestSentWeek: candidate.visitDigestSentWeek ?? null }).exec(),
        );
      let delivered: boolean;
      try {
        delivered = await sendAuthLinkEmail(candidate.email, 'visitDigest', '/', DEFAULT_LANG, digestParams(label, current, previous));
      } catch (err) {
        await release();
        throw err;
      }
      // SMTP/APP_URL unset: nothing went out, so the week must stay unclaimed for a run after the env is fixed.
      if (!delivered) {
        await release();
        continue;
      }
      sent += 1;
    } catch (err) {
      logger.error('[visitDigest] Digest failed', { candidateId: String(candidate._id), err: (err as Error).message, stack: (err as Error).stack });
    }
  }
  return sent;
};
