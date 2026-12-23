/**
 * Weekly visit digest against a real (in-memory) MongoDB, so the
 * stats aggregation and the per-week marker run for real; nodemailer is
 * mocked so the rendered mail body can be asserted.
 */

import mongoose from 'mongoose';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';
import type { Express } from 'express';

import { createApp } from '@/server';
import { Candidate, Profile, Visit } from '@/models';
import { memStore } from '@/middlewares/rateLimit.middleware';
import { logger } from '@/logger';
import { t } from '@/utils/i18n';
import { lastCompleteIsoWeeks } from '@/candidate/visitStats.service';
import { runVisitDigest } from '@/candidate/visitDigest.service';

const sendMail = jest.fn().mockResolvedValue({});
jest.mock('nodemailer', () => ({ createTransport: jest.fn(() => ({ sendMail })) }));
jest.mock('@/logger');
// withTimeout never clears its 5s timer, which would keep Jest alive after the run.
jest.mock('@/utils/timeout', () => ({
  ...jest.requireActual<typeof import('@/utils/timeout')>('@/utils/timeout'),
  withDBTimeout: <T>(promise: Promise<T>) => promise,
}));

const PASSWORD = 'Str0ng!Passw0rd';
// Wednesday 2026-12-02 10:00 in Asia/Ho_Chi_Minh → last complete ISO week = 2026-W48 (Mon 11-23 … Sun 11-29).
const NOW = Date.UTC(2026, 11, 2, 3);
const THIS_WEEK = new Date(Date.UTC(2026, 10, 25, 5));
const LAST_WEEK = new Date(Date.UTC(2026, 10, 18, 5));

let mongo: MongoMemoryServer;
let app: Express;
const savedEnv = { SMTP_HOST: process.env['SMTP_HOST'], APP_URL: process.env['APP_URL'] };

type Mail = { to: string; subject: string; text: string };
const digests = (): Mail[] =>
  sendMail.mock.calls.map(([mail]) => mail as Mail).filter((mail) => mail.subject === t('mail.visitDigest.subject'));

const signUp = async (email: string) => {
  await request(app).post('/api/v1/auth/register').send({ email, password: PASSWORD, repassword: PASSWORD });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  const candidate = await Candidate.findOne({ email }).lean<{ _id: mongoose.Types.ObjectId }>();
  if (!candidate) throw new Error(`sign-up failed for ${email}`);
  return { token: res.body.data.token as string, candidateId: candidate._id };
};

const optedIn = async (email: string, extra: Record<string, unknown> = {}) => {
  const { candidateId } = await signUp(email);
  await Candidate.updateOne({ _id: candidateId }, { visitDigestEmail: true, ...extra });
  return candidateId;
};

// Raw insert: Mongoose's timestamps would overwrite createdAt on create().
const visits = (candidateId: mongoose.Types.ObjectId, createdAt: Date, rows: Record<string, unknown>[]) =>
  Visit.collection.insertMany(rows.map((row) => ({ candidateId, ip: '', location: '', referrer: null, profileId: null, createdAt, updatedAt: createdAt, ...row })));

const marker = async (candidateId: mongoose.Types.ObjectId) =>
  (await Candidate.findById(candidateId).lean<{ visitDigestSentWeek: string | null }>())?.visitDigestSentWeek;

beforeAll(async () => {
  Object.assign(process.env, { SMTP_HOST: 'smtp.test', APP_URL: 'https://app.test' });
  mongo = await startMongo();
  await mongoose.connect(mongo.getUri());
  app = createApp();
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
  Object.entries(savedEnv).forEach(([key, value]) => (value === undefined ? delete process.env[key] : (process.env[key] = value)));
});

beforeEach(async () => {
  memStore.clear();
  await Promise.all([Candidate.deleteMany({}), Visit.deleteMany({}), Profile.deleteMany({})]);
  sendMail.mockClear();
  jest.mocked(logger.error).mockClear();
});

describe('lastCompleteIsoWeeks', () => {
  it('Monday 00:30 local already closes the previous week; Sunday 23:00 local does not', () => {
    expect(lastCompleteIsoWeeks(Date.UTC(2026, 10, 29, 17, 30)).label).toBe('2026-W48');
    expect(lastCompleteIsoWeeks(Date.UTC(2026, 10, 29, 16)).label).toBe('2026-W47');
  });

  it('returns Mon–Sun of that week and of the week before', () => {
    const { thisWeek, lastWeek } = lastCompleteIsoWeeks(NOW);
    expect([thisWeek.from, thisWeek.to]).toEqual([{ year: 2026, month: 11, day: 23 }, { year: 2026, month: 11, day: 29 }]);
    expect([lastWeek.from, lastWeek.to]).toEqual([{ year: 2026, month: 11, day: 16 }, { year: 2026, month: 11, day: 22 }]);
  });
});

describe('PATCH /api/v1/candidate/update visitDigestEmail', () => {
  it('defaults to false, rejects a non-boolean, stores true, never accepts the marker', async () => {
    const { token, candidateId } = await signUp('toggle@example.com');
    const patch = (body: Record<string, unknown>) =>
      request(app)
        .patch('/api/v1/candidate/update')
        .set({ Authorization: `Bearer ${token}` })
        .send({ _id: String(candidateId), ...body });
    expect((await Candidate.findById(candidateId).lean<{ visitDigestEmail: boolean }>())?.visitDigestEmail).toBe(false);

    const bad = await patch({ visitDigestEmail: 'yes' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details).toEqual([expect.objectContaining({ field: 'visitDigestEmail' })]);

    const marker = await patch({ visitDigestSentWeek: '2026-W48' });
    expect(marker.status).toBe(400);
    expect(marker.body.error.details).toEqual([expect.objectContaining({ field: 'visitDigestSentWeek' })]);

    expect((await patch({ visitDigestEmail: true })).status).toBe(200);
    expect((await Candidate.findById(candidateId).lean<{ visitDigestEmail: boolean }>())?.visitDigestEmail).toBe(true);
  });
});

describe('runVisitDigest', () => {
  it('mails only opted-in, non-deleted candidates with visits last week, once per week, with the expected content', async () => {
    const mailed = await optedIn('digest@example.com');
    const [cv, oldCv] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
    await Profile.collection.insertMany([
      { _id: cv, candidateId: mailed, name: 'Backend CV', deletedAt: null },
      { _id: oldCv, candidateId: mailed, name: 'Old CV', deletedAt: 1 },
    ]);
    await visits(mailed, THIS_WEEK, [
      { referrer: 'linkedin.com', location: 'Hanoi, HN, VN', profileId: cv },
      { referrer: 'linkedin.com', location: 'Hanoi, HN, VN', profileId: cv },
      { referrer: 'linkedin.com', location: 'Austin, TX, US' },
      { referrer: 'github.com', location: 'Austin, TX, US', profileId: cv },
      { referrer: 'github.com', location: 'Tokyo, 13, JP', profileId: oldCv },
      { referrer: 'google.com', location: 'SG' },
      {},
    ]);
    // Monday 00:30 local (Sunday 17:30 UTC) belongs to W48, not W47.
    await visits(mailed, new Date(Date.UTC(2026, 10, 22, 17, 30)), [{}]);
    await visits(mailed, LAST_WEEK, [{}, {}]);

    const optedOut = (await signUp('optout@example.com')).candidateId;
    const deleted = await optedIn('deleted@example.com', { deletedAt: 1 });
    const quiet = await optedIn('quiet@example.com');
    for (const id of [optedOut, deleted]) await visits(id, THIS_WEEK, [{}]);
    await visits(quiet, LAST_WEEK, [{}, {}, {}]);
    sendMail.mockClear(); // register's verify-email sends

    expect(await runVisitDigest(NOW)).toBe(1);
    const [mail, ...others] = digests();
    expect(others).toHaveLength(0);
    expect(mail?.to).toBe('digest@example.com');
    expect((await Candidate.findById(mailed).lean<{ emailVerified: boolean }>())?.emailVerified).toBe(false);

    const text = mail?.text ?? '';
    expect(text).toContain('2026-W48: 8');
    expect(text).toContain('(tuần trước: 2)'); // DEFAULT_LANG = vi
    // Top 3 only, stats order (count desc, then null first): google.com / JP / SG fall off.
    expect(text).toContain('- linkedin.com: 3\n- truy cập trực tiếp: 2\n- github.com: 2');
    expect(text).toContain('- không rõ: 2\n- US: 2\n- VN: 2');
    expect(text).not.toMatch(/google\.com|JP|SG/);
    expect(text).toContain('- Backend CV: 3');
    expect(text).toContain('- Old CV (đã xoá): 1');
    expect(text).toContain('- liên kết mặc định: 4');
    expect(text).toContain('https://app.test/');
    expect(await marker(mailed)).toBe('2026-W48');

    // Same week again (late or repeated cron run) → nothing.
    expect(await runVisitDigest(NOW + 24 * 60 * 60 * 1000)).toBe(0);
    expect(digests()).toHaveLength(1);
  });

  it('a failed send is logged, restores the marker, and the next candidate is still mailed', async () => {
    const first = await optedIn('fail-a@example.com', { visitDigestSentWeek: '2026-W47' });
    const second = await optedIn('fail-b@example.com', { visitDigestSentWeek: '2026-W47' });
    for (const id of [first, second]) await visits(id, THIS_WEEK, [{}]);
    sendMail.mockClear();
    sendMail.mockRejectedValueOnce(new Error('smtp down'));

    expect(await runVisitDigest(NOW)).toBe(1);
    expect(logger.error).toHaveBeenCalledWith('[visitDigest] Digest failed', expect.objectContaining({ err: 'smtp down' }));
    expect([await marker(first), await marker(second)].sort()).toEqual(['2026-W47', '2026-W48']);

    // The failed one is retried by the next run.
    expect(await runVisitDigest(NOW)).toBe(1);
    expect([await marker(first), await marker(second)]).toEqual(['2026-W48', '2026-W48']);
  });

  it('without SMTP_HOST nothing is sent and the week stays unclaimed for a run after the env is fixed', async () => {
    const candidateId = await optedIn('nosmtp@example.com');
    await visits(candidateId, THIS_WEEK, [{}]);
    sendMail.mockClear();
    delete process.env['SMTP_HOST'];
    try {
      expect(await runVisitDigest(NOW)).toBe(0);
      expect(await marker(candidateId)).toBeNull();
    } finally {
      process.env['SMTP_HOST'] = 'smtp.test';
    }
    expect(digests()).toHaveLength(0);
    expect(await runVisitDigest(NOW)).toBe(1);
    expect(await marker(candidateId)).toBe('2026-W48');
  });
});
