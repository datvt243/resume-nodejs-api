/**
 * CV snapshot history against a real (in-memory) MongoDB: what an owner
 * export records, dedupe + retention, the read endpoints, the application
 * link and account-delete cleanup. The PDF renderers are stubbed (Chrome is
 * not the subject here); DOCX renders for real.
 */

import mongoose from 'mongoose';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';
import type { Express, Response } from 'express';

import { createApp } from '@/server';
import { Application, Candidate, CoverLetter, CvSnapshot, Profile } from '@/models';
import { memStore } from '@/middlewares/rateLimit.middleware';
import { ACCOUNT_FIELDS, handlerRecordSnapshot, SNAPSHOT_RETENTION } from '@/candidate_me/cv-versions';
import { logger } from '@/logger';

jest.mock('@/logger');
jest.mock('@/services/mail', () => ({ sendAuthLinkEmail: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/utils/timeout', () => ({
  ...jest.requireActual<typeof import('@/utils/timeout')>('@/utils/timeout'),
  withDBTimeout: <T>(promise: Promise<T>) => promise,
}));
jest.mock('@/services/createPDF', () => ({
  ...jest.requireActual<typeof import('@/services/createPDF')>('@/services/createPDF'),
  createCV: (_data: unknown, res: Response) => Promise.resolve(res.type('application/pdf').send(Buffer.from('%PDF-classic'))),
}));
jest.mock('@/services/createPDF.ats', () => ({
  ...jest.requireActual<typeof import('@/services/createPDF.ats')>('@/services/createPDF.ats'),
  createCVAts: ({ res }: { res: Response }) => Promise.resolve(res.type('application/pdf').send(Buffer.from('%PDF-ats'))),
}));

const PASSWORD = 'Str0ng!Passw0rd';

let mongo: MongoMemoryServer;
let app: Express;

const signUp = async (email: string) => {
  await request(app).post('/api/v1/auth/register').send({ email, password: PASSWORD, repassword: PASSWORD });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  const candidate = await Candidate.findOne({ email }).lean<{ _id: mongoose.Types.ObjectId }>();
  const candidateId = candidate?._id ?? new mongoose.Types.ObjectId();
  await Candidate.updateOne({ _id: candidateId }, { firstName: 'Dat', lastName: 'Vo', phone: '0901234567' });
  return { token: res.body.data.token as string, candidateId };
};

const seedProfile = async (candidateId: mongoose.Types.ObjectId) => String((await Profile.create({ _id: new mongoose.Types.ObjectId(), candidateId, name: 'Backend' }))._id);

const download = (token: string, query: string) => request(app).get(`/api/v1/download-pdf?${query}`).set('Authorization', `Bearer ${token}`);
const jsonData = async (token: string, query = '') => (await download(token, `format=json&${query}`)).body.data as unknown;
// What a snapshot stores: the format=json data minus the account-only fields.
const snapshotData = async (token: string, query = '') =>
  Object.fromEntries(Object.entries((await jsonData(token, query)) as Record<string, unknown>).filter(([key]) => !ACCOUNT_FIELDS.has(key)));
// Awaited, unlike the export's fire-after-send write, so skip-vs-store is deterministic.
const recordJson = async (token: string, candidateId: mongoose.Types.ObjectId) =>
  handlerRecordSnapshot({ candidateId, data: await jsonData(token), template: 'classic', format: 'pdf', lang: 'vi', profileId: null });
const snapshots = (candidateId: mongoose.Types.ObjectId) => CvSnapshot.find({ candidateId }).sort({ createdAt: 1, _id: 1 }).lean<({ _id: mongoose.Types.ObjectId } & Record<string, unknown>)[]>();

// The snapshot is written after the file is sent, so the response can arrive first; wait for the expected count.
const snapshotsWhen = async (candidateId: mongoose.Types.ObjectId, count: number) => {
  for (let i = 0; i < 50; i++) {
    const found = await snapshots(candidateId);
    if (found.length === count) return found;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return snapshots(candidateId);
};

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
  jest.restoreAllMocks();
  await Promise.all([Candidate.deleteMany({}), Application.deleteMany({}), CoverLetter.deleteMany({}), CvSnapshot.deleteMany({}), Profile.deleteMany({})]);
});

describe('recording on export', () => {
  it('stores one snapshot per PDF export, holding the format=json data minus account fields, frozen against later edits', async () => {
    const { token, candidateId } = await signUp('snap-a@example.com');
    const expected = await snapshotData(token);

    expect((await download(token, '')).status).toBe(200);
    const [snapshot, ...rest] = await snapshotsWhen(candidateId, 1);
    expect(rest).toHaveLength(0);
    expect(snapshot).toEqual(expect.objectContaining({ template: 'classic', format: 'pdf', lang: 'vi', profileId: null }));
    expect(snapshot?.['data']).toEqual(expected);

    await Candidate.updateOne({ _id: candidateId }, { firstName: 'Changed' });
    const read = await request(app).get(`/api/v1/cv/versions/${String(snapshot?.['_id'])}`).set('Authorization', `Bearer ${token}`);
    expect(read.body.data.data.firstName).toBe('Dat');
  });

  it('records DOCX with template=ats as classic, with lang and the applied own profile', async () => {
    const { token, candidateId } = await signUp('snap-b@example.com');
    const profileId = await seedProfile(candidateId);
    const expected = await snapshotData(token, `lang=en&profile=${profileId}`);

    const res = await download(token, `format=docx&template=ats&lang=en&profile=${profileId}`);
    expect(res.status).toBe(200);
    const [snapshot] = await snapshotsWhen(candidateId, 1);
    expect(snapshot).toEqual(expect.objectContaining({ template: 'classic', format: 'docx', lang: 'en' }));
    expect(String(snapshot?.['profileId'])).toBe(profileId);
    expect(snapshot?.['data']).toEqual(expected);
  });

  it('records template=ats PDF as ats', async () => {
    const { token, candidateId } = await signUp('snap-c@example.com');
    await download(token, 'template=ats');
    expect((await snapshotsWhen(candidateId, 1))[0]).toEqual(expect.objectContaining({ template: 'ats', format: 'pdf' }));
  });

  it.each([
    ['foreign', 'foreign'],
    ['malformed', 'abc'],
  ])('stores profileId null for a %s ?profile=', async (_label, kind) => {
    const { token, candidateId } = await signUp('snap-d@example.com');
    const other = await signUp('snap-e@example.com');
    const profile = kind === 'foreign' ? await seedProfile(other.candidateId) : kind;
    await download(token, `profile=${profile}`);
    expect((await snapshotsWhen(candidateId, 1))[0]?.['profileId']).toBeNull();
  });

  it('stores nothing for format=json or a cover-letter export', async () => {
    const { token, candidateId } = await signUp('snap-f@example.com');
    const letter = await CoverLetter.create({ _id: new mongoose.Types.ObjectId(), candidateId, title: 'Acme', body: { vi: 'Xin chào', en: 'Hello' } });

    expect((await download(token, 'format=json')).status).toBe(200);
    expect((await download(token, `coverLetter=${String(letter._id)}&format=docx`)).status).toBe(200);
    expect(await snapshots(candidateId)).toHaveLength(0);
  });

  it('skips an export identical to the newest snapshot; a different lang stores a second one', async () => {
    const { token, candidateId } = await signUp('snap-g@example.com');
    await download(token, '');
    await snapshotsWhen(candidateId, 1);
    await download(token, '');
    await download(token, 'lang=en');
    // The identical export's write would land before lang=en's, so a skipped duplicate shows as exactly 2 here.
    const found = await snapshotsWhen(candidateId, 2);
    expect(found.map(({ lang }) => lang)).toEqual(['vi', 'en']);
  });

  it('leaves account-only fields out of the stored data; format=json still returns them', async () => {
    const { token, candidateId } = await signUp('snap-i@example.com');
    await Candidate.updateOne({ _id: candidateId }, { slug: 'dat-vo', cvFile: { originalName: 'cv.pdf', uploadedAt: 1 }, visitDigestEmail: true, visitDigestSentWeek: '2026-W48' });
    const json = (await jsonData(token)) as Record<string, unknown>;
    expect(json).toEqual(expect.objectContaining({ isPublic: true, slug: 'dat-vo', emailVerified: false }));

    await download(token, '');
    const [snapshot] = await snapshotsWhen(candidateId, 1);
    const stored = snapshot?.['data'] as Record<string, unknown>;
    for (const field of ACCOUNT_FIELDS) expect(stored).not.toHaveProperty(field);
    expect(stored).toEqual(expect.objectContaining({ firstName: 'Dat', phone: '0901234567' }));
  });

  it.each([
    ['visitDigestSentWeek', { visitDigestSentWeek: '2026-W49' }],
    ['isPublic', { isPublic: false }],
    ['emailVerified', { emailVerified: true }],
  ])('stores no new snapshot when only %s changed; a printed-field change still stores one', async (_field, change) => {
    const { token, candidateId } = await signUp('snap-j@example.com');
    await recordJson(token, candidateId);
    await Candidate.updateOne({ _id: candidateId }, change);
    await recordJson(token, candidateId);
    expect(await snapshots(candidateId)).toHaveLength(1);

    await Candidate.updateOne({ _id: candidateId }, { firstName: 'Changed' });
    await recordJson(token, candidateId);
    expect((await snapshots(candidateId)).map(({ data }) => (data as { firstName: string }).firstName)).toEqual(['Dat', 'Changed']);
  });

  it('treats an older newest snapshot that still holds account fields as identical', async () => {
    const { token, candidateId } = await signUp('snap-k@example.com');
    const legacy = await jsonData(token);
    await CvSnapshot.create({ candidateId, data: legacy, template: 'classic', format: 'pdf', lang: 'vi', profileId: null });
    await recordJson(token, candidateId);
    const [only, ...rest] = await snapshots(candidateId);
    expect(rest).toHaveLength(0);
    expect(only?.['data']).toEqual(legacy);
  });

  it('still answers the export unchanged when saving the snapshot fails', async () => {
    const { token, candidateId } = await signUp('snap-h@example.com');
    jest.spyOn(CvSnapshot, 'create').mockRejectedValueOnce(new Error('db down'));

    const res = await download(token, '');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^application\/pdf/);
    expect(res.body.toString()).toBe('%PDF-classic');
    for (let i = 0; i < 50 && !jest.mocked(logger).error.mock.calls.length; i++) await new Promise((resolve) => setTimeout(resolve, 20));
    expect(await snapshots(candidateId)).toHaveLength(0);
    expect(jest.mocked(logger).error).toHaveBeenCalledWith('[cv-versions] Snapshot save failed', expect.objectContaining({ err: 'db down' }));
  });
});

describe('retention', () => {
  const record = (candidateId: mongoose.Types.ObjectId, i: number) =>
    handlerRecordSnapshot({ candidateId, data: { firstName: `v${i}` }, template: 'classic', format: 'pdf', lang: 'vi', profileId: null });

  it(`keeps the newest ${SNAPSHOT_RETENTION}, evicting the oldest`, async () => {
    const candidateId = new mongoose.Types.ObjectId();
    for (let i = 0; i <= SNAPSHOT_RETENTION; i++) await record(candidateId, i);
    const kept = await snapshots(candidateId);
    expect(kept).toHaveLength(SNAPSHOT_RETENTION);
    expect(kept[0]?.['data']).toEqual({ firstName: 'v1' });
  });

  it('never evicts or counts a snapshot a live application links; a deleted application frees it', async () => {
    const candidateId = new mongoose.Types.ObjectId();
    await record(candidateId, 0);
    const first = (await snapshots(candidateId))[0]?.['_id'];
    const app1 = await Application.create({ _id: new mongoose.Types.ObjectId(), candidateId, company: 'Acme', appliedDate: 1, snapshotId: first });

    for (let i = 1; i <= SNAPSHOT_RETENTION; i++) await record(candidateId, i);
    const kept = await snapshots(candidateId);
    expect(kept).toHaveLength(SNAPSHOT_RETENTION + 1);
    expect(String(kept[0]?._id)).toBe(String(first));

    await Application.updateOne({ _id: app1._id }, { deletedAt: Date.now() });
    await record(candidateId, SNAPSHOT_RETENTION + 1);
    const after = await snapshots(candidateId);
    expect(after).toHaveLength(SNAPSHOT_RETENTION);
    expect(after.map(({ _id }) => String(_id))).not.toContain(String(first));
  });
});

describe('GET /api/v1/cv/versions', () => {
  it('answers 401 without auth', async () => {
    expect((await request(app).get('/api/v1/cv/versions')).status).toBe(401);
  });

  it('pages newest first, without data', async () => {
    const { token, candidateId } = await signUp('snap-i@example.com');
    for (const [i, lang] of ['vi', 'en', 'vi'].entries()) {
      await download(token, `lang=${lang}`);
      await snapshotsWhen(candidateId, i + 1);
    }
    const ids = (await snapshots(candidateId)).map(({ _id }) => String(_id));

    const res = await request(app).get('/api/v1/cv/versions?limit=2&page=2').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]._id).toBe(ids[0]);
    expect(res.body.data[0]).not.toHaveProperty('data');
    expect(res.body.data[0]).toEqual(expect.objectContaining({ template: 'classic', format: 'pdf', lang: 'vi', profileId: null }));

    const first = await request(app).get('/api/v1/cv/versions?limit=2').set('Authorization', `Bearer ${token}`);
    expect(first.body.data.map((s: { _id: string }) => s._id)).toEqual([ids[2], ids[1]]);
  });

  it("returns an own snapshot with data; another candidate's, unknown and malformed ids are 404", async () => {
    const { token, candidateId } = await signUp('snap-j@example.com');
    const other = await signUp('snap-k@example.com');
    await download(token, '');
    await download(other.token, '');
    const own = String((await snapshotsWhen(candidateId, 1))[0]?._id);
    const foreign = String((await snapshotsWhen(other.candidateId, 1))[0]?._id);
    const get = (id: string) => request(app).get(`/api/v1/cv/versions/${id}`).set('Authorization', `Bearer ${token}`);

    const res = await get(own);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(expect.objectContaining({ _id: own, data: expect.objectContaining({ firstName: 'Dat' }) }));
    for (const id of [foreign, String(new mongoose.Types.ObjectId()), 'abc']) expect((await get(id)).status).toBe(404);
  });
});

describe('Application snapshotId', () => {
  const body = { _id: null, company: 'Acme', position: 'Dev', appliedDate: 1, status: 'applied' };

  it("rejects another candidate's snapshot with 400 at snapshotId, stores an own one, keeps it when omitted and unlinks on ''", async () => {
    const { token, candidateId } = await signUp('snap-l@example.com');
    const other = await signUp('snap-m@example.com');
    await download(token, '');
    await download(other.token, '');
    const own = String((await snapshotsWhen(candidateId, 1))[0]?._id);
    const foreign = String((await snapshotsWhen(other.candidateId, 1))[0]?._id);
    const auth = { Authorization: `Bearer ${token}` };

    const rejected = await request(app).post('/api/v1/application/create').set(auth).send({ ...body, snapshotId: foreign });
    expect(rejected.status).toBe(400);
    expect(rejected.body.error.details[0].field).toBe('snapshotId');

    expect((await request(app).post('/api/v1/application/create').set(auth).send({ ...body, snapshotId: own })).status).toBe(201);
    const stored = await Application.findOne({ candidateId }).lean<{ _id: mongoose.Types.ObjectId; snapshotId: mongoose.Types.ObjectId | null }>();
    expect(String(stored?.snapshotId)).toBe(own);

    const update = (extra: Record<string, unknown>) => request(app).put('/api/v1/application/update').set(auth).send({ ...body, _id: String(stored?._id), ...extra });
    expect((await update({})).status).toBe(200);
    expect(String((await Application.findById(stored?._id).lean<{ snapshotId: unknown }>())?.snapshotId)).toBe(own);
    expect((await update({ snapshotId: '' })).status).toBe(200);
    expect((await Application.findById(stored?._id).lean<{ snapshotId: unknown }>())?.snapshotId).toBeNull();
  });
});

describe('account delete', () => {
  it("removes the candidate's snapshots", async () => {
    const { token, candidateId } = await signUp('snap-n@example.com');
    await download(token, '');
    await snapshotsWhen(candidateId, 1);
    expect((await request(app).delete('/api/v1/candidate').set('Authorization', `Bearer ${token}`)).status).toBe(200);
    expect(await CvSnapshot.countDocuments({ candidateId })).toBe(0);
  });
});

describe('/api-docs.json', () => {
  it('documents both endpoints, the CvSnapshot schema and Application.snapshotId', async () => {
    const spec = (await request(app).get('/api-docs.json')).body;
    expect(spec.paths).toHaveProperty(['/api/v1/cv/versions', 'get']);
    expect(spec.paths).toHaveProperty(['/api/v1/cv/versions/{id}', 'get']);
    expect(spec.components.schemas).toHaveProperty('CvSnapshot');
    expect(spec.components.schemas.Application.properties).toHaveProperty('snapshotId');
  });
});
