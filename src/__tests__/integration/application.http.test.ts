/**
 * Application status history, follow-up reminders and GET /application/stats
 * against a real (in-memory) MongoDB: the funnel math, the sweep's query and
 * marker writes only mean something on real documents.
 */

import mongoose from 'mongoose';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';
import type { Express } from 'express';

import { createApp } from '@/server';
import { Application, Candidate } from '@/models';
import { memStore } from '@/middlewares/rateLimit.middleware';
import { sendAuthLinkEmail } from '@/services/mail';
import { runFollowUpSweep } from '@/candidate_profile/application/application.service';

jest.mock('@/logger');
jest.mock('@/services/mail', () => ({ sendAuthLinkEmail: jest.fn().mockResolvedValue(undefined) }));
// withTimeout never clears its 5s timer, which would keep Jest alive after the run.
jest.mock('@/utils/timeout', () => ({
  ...jest.requireActual<typeof import('@/utils/timeout')>('@/utils/timeout'),
  withDBTimeout: <T>(promise: Promise<T>) => promise,
}));

const PASSWORD = 'Str0ng!Passw0rd';
const sendMail = jest.mocked(sendAuthLinkEmail);

let mongo: MongoMemoryServer;
let app: Express;

const signUp = async (email: string) => {
  await request(app).post('/api/v1/auth/register').send({ email, password: PASSWORD, repassword: PASSWORD });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  const candidate = await Candidate.findOne({ email }).lean<{ _id: mongoose.Types.ObjectId }>();
  return { token: res.body.data.token as string, candidateId: candidate?._id ?? new mongoose.Types.ObjectId() };
};

const history = (...statuses: string[]) => statuses.map((status, i) => ({ status, at: i + 1 }));

const seed = (candidateId: mongoose.Types.ObjectId, fields: Record<string, unknown>) =>
  Application.create({ _id: new mongoose.Types.ObjectId(), candidateId, company: 'Acme', position: 'Dev', appliedDate: 1, ...fields });

beforeAll(async () => {
  mongo = await startMongo();
  await mongoose.connect(mongo.getUri());
  app = createApp();
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  memStore.clear();
  sendMail.mockClear();
  await Application.deleteMany({});
});

describe('GET /api/v1/application/stats', () => {
  it('answers 401 without auth', async () => {
    expect((await request(app).get('/api/v1/application/stats')).status).toBe(401);
  });

  it('counts current status and the reached-stage funnel over own non-deleted rows only', async () => {
    const { token, candidateId } = await signUp('stats@example.com');
    const other = await signUp('stats-other@example.com');
    await seed(candidateId, { status: 'applied', statusHistory: history('applied') });
    await seed(candidateId, { status: 'rejected', statusHistory: history('applied', 'interview', 'rejected') });
    await seed(candidateId, { status: 'offer', statusHistory: history('applied', 'offer') });
    await seed(candidateId, { status: 'accepted', statusHistory: history('applied', 'interview', 'offer', 'accepted') });
    await seed(candidateId, { status: 'rejected', statusHistory: [] });
    await seed(candidateId, { status: 'accepted', statusHistory: history('applied', 'offer', 'accepted'), deletedAt: 1 });
    await seed(other.candidateId, { status: 'accepted', statusHistory: history('applied', 'offer', 'accepted') });

    const res = await request(app).get('/api/v1/application/stats?from=2020-01-01').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.meta).toBeUndefined();
    expect(res.body.data).toEqual({
      total: 5,
      byStatus: [
        { status: 'applied', count: 1 },
        { status: 'interview', count: 0 },
        { status: 'offer', count: 1 },
        { status: 'accepted', count: 1 },
        { status: 'rejected', count: 2 },
      ],
      funnel: [
        { stage: 'applied', count: 5, rate: 1, rateFromApplied: 1 },
        { stage: 'interview', count: 3, rate: 0.6, rateFromApplied: 0.6 },
        { stage: 'offer', count: 2, rate: 0.6667, rateFromApplied: 0.4 },
        { stage: 'accepted', count: 1, rate: 0.5, rateFromApplied: 0.2 },
      ],
    });
  });

  it('zero applications → zero rows and null rates', async () => {
    const { token } = await signUp('stats-empty@example.com');

    const res = await request(app).get('/api/v1/application/stats').set('Authorization', `Bearer ${token}`);

    expect(res.body.data.total).toBe(0);
    expect(res.body.data.byStatus).toHaveLength(5);
    expect(res.body.data.byStatus.every((row: { count: number }) => row.count === 0)).toBe(true);
    expect(res.body.data.funnel).toEqual(['applied', 'interview', 'offer', 'accepted'].map((stage) => ({ stage, count: 0, rate: null, rateFromApplied: null })));
  });
});

describe('status history over HTTP', () => {
  it('create seeds it, a change appends, a body statusHistory is ignored', async () => {
    const { token } = await signUp('history@example.com');
    const auth = { Authorization: `Bearer ${token}` };
    const body = { _id: null, company: 'Acme', position: 'Dev', appliedDate: 1, status: 'interview', statusHistory: [{ status: 'accepted', at: 0 }] };

    expect((await request(app).post('/api/v1/application/create').set(auth).send(body)).status).toBe(201);
    const [created] = await Application.find({}).lean<{ _id: mongoose.Types.ObjectId; statusHistory: { status: string }[] }[]>();
    expect(created?.statusHistory.map((e) => e.status)).toEqual(['interview']);

    const updated = await request(app)
      .put('/api/v1/application/update')
      .set(auth)
      .send({ ...body, _id: String(created?._id), status: 'offer', followUpAt: null });
    expect(updated.status).toBe(200);
    const stored = await Application.findById(created?._id).lean<{ statusHistory: { status: string }[]; followUpAt: number | null }>();
    expect(stored?.statusHistory.map((e) => e.status)).toEqual(['interview', 'offer']);
    expect(stored?.followUpAt).toBeNull();
  });
});

describe('runFollowUpSweep', () => {
  const NOW = 1_800_000_000_000;

  it('mails a due opted-in open application once, and skips everything else', async () => {
    const { candidateId } = await signUp('remind@example.com');
    const due = await seed(candidateId, { company: 'DueCo', status: 'applied', followUpAt: NOW - 1, followUpEmail: true });
    await seed(candidateId, { status: 'applied', followUpAt: NOW - 1, followUpEmail: false });
    await seed(candidateId, { status: 'accepted', followUpAt: NOW - 1, followUpEmail: true });
    await seed(candidateId, { status: 'rejected', followUpAt: NOW - 1, followUpEmail: true });
    await seed(candidateId, { status: 'applied', followUpAt: NOW - 1, followUpEmail: true, deletedAt: 1 });
    await seed(candidateId, { status: 'applied', followUpAt: NOW + 60_000, followUpEmail: true });
    await seed(candidateId, { status: 'applied', followUpAt: NOW - 1, followUpEmail: true, followUpReminderSentAt: NOW - 5 });
    sendMail.mockClear(); // register's verify-email send

    expect(await runFollowUpSweep(NOW)).toBe(1);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith('remind@example.com', 'applicationFollowUp', '', 'vi', { company: 'DueCo', position: 'Dev' });
    expect((await Application.findById(due._id).lean<{ followUpReminderSentAt: number }>())?.followUpReminderSentAt).toBe(NOW);

    expect(await runFollowUpSweep(NOW + 1000)).toBe(0);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it('an application saved with a past followUpAt is never mailed; moving it to the future mails once more when due', async () => {
    const { token } = await signUp('remind-api@example.com');
    const auth = { Authorization: `Bearer ${token}` };
    const body = { _id: null, company: 'Acme', position: 'Dev', appliedDate: 1, status: 'applied', followUpEmail: true, followUpAt: Date.now() - 1000 };

    await request(app).post('/api/v1/application/create').set(auth).send(body);
    const [created] = await Application.find({}).lean<{ _id: mongoose.Types.ObjectId }[]>();
    expect(await runFollowUpSweep()).toBe(0);

    const later = Date.now() + 60_000;
    await request(app)
      .put('/api/v1/application/update')
      .set(auth)
      .send({ ...body, _id: String(created?._id), followUpAt: later });
    expect(await runFollowUpSweep(later - 1)).toBe(0);
    expect(await runFollowUpSweep(later)).toBe(1);
    expect(await runFollowUpSweep(later + 1)).toBe(0);
  });

  it('a failed send leaves the marker unset so the next sweep retries', async () => {
    const { candidateId } = await signUp('remind-fail@example.com');
    await seed(candidateId, { status: 'interview', followUpAt: NOW - 1, followUpEmail: true });
    sendMail.mockRejectedValueOnce(new Error('smtp down'));

    expect(await runFollowUpSweep(NOW)).toBe(0);
    expect(await runFollowUpSweep(NOW)).toBe(1);
  });

  it('a row closed after the find but before its claim is not mailed', async () => {
    const { candidateId } = await signUp('remind-race@example.com');
    const row = await seed(candidateId, { status: 'offer', followUpAt: NOW - 1, followUpEmail: true });
    // The owner lookup sits between the find and the claim; the row is closed there.
    const exec = async () => {
      await Application.updateOne({ _id: row._id }, { status: 'rejected' }).exec();
      return { email: 'remind-race@example.com' };
    };
    jest.spyOn(Candidate, 'findById').mockReturnValueOnce({ select: () => ({ lean: () => ({ exec }) }) } as never);
    sendMail.mockClear();

    expect(await runFollowUpSweep(NOW)).toBe(0);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('overlapping sweeps mail a due row once', async () => {
    const { candidateId } = await signUp('remind-overlap@example.com');
    await seed(candidateId, { status: 'applied', followUpAt: NOW - 1, followUpEmail: true });
    sendMail.mockClear();

    const results = await Promise.all([runFollowUpSweep(NOW), runFollowUpSweep(NOW)]);

    expect(results.reduce((a, b) => a + b, 0)).toBe(1);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });
});
