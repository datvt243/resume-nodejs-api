/**
 * Cover letter `applicationId` ownership rule + export resolution, against a
 * real (in-memory) MongoDB.
 */
import mongoose from 'mongoose';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';

import { Application, CoverLetter } from '@/models';
import { handlerCreate, handlerUpdate, handlerGetExport } from '@/candidate_profile/cover_letter/coverLetter.service';
import { NotFoundError, ValidationError } from '@/errors';

jest.mock('@/logger');
jest.mock('@/utils/timeout', () => ({
  ...jest.requireActual<typeof import('@/utils/timeout')>('@/utils/timeout'),
  withDBTimeout: <T>(promise: Promise<T>) => promise,
}));

let mongo: MongoMemoryServer;
const me = new mongoose.Types.ObjectId();
const other = new mongoose.Types.ObjectId();

const seedApplication = async (candidateId: mongoose.Types.ObjectId, fields: Record<string, unknown> = {}) =>
  String((await Application.create({ _id: new mongoose.Types.ObjectId(), candidateId, company: 'Acme', position: 'Backend', appliedDate: 1, ...fields }))._id);

const letter = (fields: Record<string, unknown> = {}) => ({ _id: null, title: 'Acme', body: { vi: 'Xin chào', en: 'Hello' }, candidateId: String(me), ...fields });

const stored = async () => CoverLetter.findOne({ candidateId: me }).lean<{ _id: mongoose.Types.ObjectId; applicationId: unknown }>();

beforeAll(async () => {
  mongo = await startMongo();
  await mongoose.connect(mongo.getUri());
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([Application.deleteMany({}), CoverLetter.deleteMany({})]);
});

describe('coverLetter.service — applicationId', () => {
  it('links an own non-deleted application', async () => {
    const applicationId = await seedApplication(me);
    await handlerCreate(letter({ applicationId }));
    expect(String((await stored())?.applicationId)).toBe(applicationId);
  });

  it.each([
    ['another candidate', () => seedApplication(other)],
    ['a soft-deleted one', () => seedApplication(me, { deletedAt: 1 })],
    ['an unknown id', () => Promise.resolve(String(new mongoose.Types.ObjectId()))],
  ])('rejects %s with a 400 at `applicationId`, nothing stored', async (_label, makeId) => {
    const err = await handlerCreate(letter({ applicationId: await makeId() })).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ValidationError);
    expect((err as ValidationError).errors).toEqual([expect.objectContaining({ field: 'applicationId' })]);
    expect(await CoverLetter.countDocuments()).toBe(0);
  });

  it("stores '' as null", async () => {
    await handlerCreate(letter({ applicationId: '' }));
    expect((await stored())?.applicationId).toBeNull();
  });

  it('keeps the link on an update without applicationId, and unlinks on null', async () => {
    const applicationId = await seedApplication(me);
    await handlerCreate(letter({ applicationId }));
    const _id = String((await stored())?._id);

    await handlerUpdate({ item: letter({ _id, title: 'Renamed' }), userID: String(me) });
    expect(String((await stored())?.applicationId)).toBe(applicationId);

    await handlerUpdate({ item: letter({ _id, applicationId: null }), userID: String(me) });
    expect((await stored())?.applicationId).toBeNull();
  });
});

describe('coverLetter.service — handlerGetExport', () => {
  const candidate = { _id: me, firstName: 'Dat', lastName: 'Vo', email: 'dat@example.com', phone: '0901234567', address: '', socialMedia: { github: 'https://github.com/x' } };
  const create = async (fields: Record<string, unknown> = {}) =>
    String((await CoverLetter.create({ _id: new mongoose.Types.ObjectId(), candidateId: me, title: 't', body: { vi: 'Xin chào', en: 'Hello' }, ...fields }))._id);

  it.each(['abc', '', ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'], { $ne: null }])('rejects malformed id %p at `coverLetter`', async (id) => {
    const err = await handlerGetExport({ candidate, id, lang: 'vi' }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ValidationError);
    expect((err as ValidationError).errors).toEqual([expect.objectContaining({ field: 'coverLetter' })]);
  });

  it('answers one 404 for unknown, soft-deleted and foreign letters', async () => {
    const ids = [String(new mongoose.Types.ObjectId()), await create({ deletedAt: 1 }), await create({ candidateId: other })];
    for (const id of ids) await expect(handlerGetExport({ candidate, id, lang: 'vi' })).rejects.toBeInstanceOf(NotFoundError);
  });

  it('resolves name, contact, date, linked company/position and the ?lang= body', async () => {
    const id = await create({ applicationId: await seedApplication(me) });
    const data = await handlerGetExport({ candidate, id, lang: 'en' });
    expect(data).toEqual({
      fullName: 'Dat Vo',
      contact: { email: 'dat@example.com', phone: '0901234567', address: '', github: 'https://github.com/x', linkedin: '', website: '' },
      date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      company: 'Acme',
      position: 'Backend',
      body: 'Hello',
    });
  });

  it("dates the letter in Asia/Ho_Chi_Minh, not the host's UTC day", async () => {
    jest.useFakeTimers({ now: new Date('2026-12-04T23:30:00Z'), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval'] });
    try {
      expect((await handlerGetExport({ candidate, id: await create(), lang: 'vi' })).date).toBe('2026-12-05');
    } finally {
      jest.useRealTimers();
    }
  });

  it('falls back to the other language when the chosen one is empty or whitespace', async () => {
    expect((await handlerGetExport({ candidate, id: await create({ body: { vi: 'Xin chào', en: '' } }), lang: 'en' })).body).toBe('Xin chào');
    expect((await handlerGetExport({ candidate, id: await create({ body: { vi: '  ', en: 'Hello' } }), lang: 'vi' })).body).toBe('Hello');
  });

  it('gives null company/position without a link or with a soft-deleted application', async () => {
    for (const id of [await create(), await create({ applicationId: await seedApplication(me, { deletedAt: 1 }) })]) {
      const data = await handlerGetExport({ candidate, id, lang: 'vi' });
      expect([data.company, data.position]).toEqual([null, null]);
    }
  });
});
