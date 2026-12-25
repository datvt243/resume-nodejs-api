/**
 * Cover letter CRUD (`/api/v1/cover-letter`) and its letter-only export
 * (`/api/v1/download-pdf?coverLetter=`) against a real (in-memory) MongoDB.
 * The PDF case renders with real Chrome and is skipped under CI_NO_CHROME.
 */

import mongoose from 'mongoose';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';
import type { Express } from 'express';

import { createApp } from '@/server';
import { Application, Candidate, CoverLetter } from '@/models';
import { memStore } from '@/middlewares/rateLimit.middleware';
import { PDFDocument } from 'pdf-lib';
import { extractPdfText } from '@/services/atsExtract';

jest.mock('@/logger');
jest.mock('@/services/mail', () => ({ sendAuthLinkEmail: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/utils/timeout', () => ({
  ...jest.requireActual<typeof import('@/utils/timeout')>('@/utils/timeout'),
  withDBTimeout: <T>(promise: Promise<T>) => promise,
}));

const PASSWORD = 'Str0ng!Passw0rd';
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

let mongo: MongoMemoryServer;
let app: Express;

const signUp = async (email: string) => {
  await request(app).post('/api/v1/auth/register').send({ email, password: PASSWORD, repassword: PASSWORD });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  const candidate = await Candidate.findOne({ email }).lean<{ _id: mongoose.Types.ObjectId }>();
  const candidateId = candidate?._id ?? new mongoose.Types.ObjectId();
  await Candidate.updateOne({ _id: candidateId }, { firstName: 'Dat', lastName: 'Vo', phone: '0901234567', slug: `${email.split('@')[0]}-slug` });
  return { token: res.body.data.token as string, candidateId };
};

const seedApplication = async (candidateId: mongoose.Types.ObjectId) =>
  String((await Application.create({ _id: new mongoose.Types.ObjectId(), candidateId, company: 'Acme Corp', position: 'Backend Engineer', appliedDate: 1 }))._id);

const seedLetter = async (candidateId: mongoose.Types.ObjectId, fields: Record<string, unknown> = {}) =>
  String(
    (await CoverLetter.create({ _id: new mongoose.Types.ObjectId(), candidateId, title: 'Acme', body: { vi: 'Kính gửi quý công ty', en: 'Dear hiring team' }, ...fields }))._id,
  );

const download = (token: string, query: string) => request(app).get(`/api/v1/download-pdf?${query}`).set('Authorization', `Bearer ${token}`);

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
  await Promise.all([Candidate.deleteMany({}), Application.deleteMany({}), CoverLetter.deleteMany({})]);
});

describe('/api/v1/cover-letter CRUD', () => {
  it('answers 401 without auth', async () => {
    expect((await request(app).post('/api/v1/cover-letter/create').send({ _id: null, title: 't', body: { vi: 'x' } })).status).toBe(401);
  });

  it("rejects another candidate's application with 400 at applicationId", async () => {
    const { token } = await signUp('cl-a@example.com');
    const other = await signUp('cl-b@example.com');
    const res = await request(app)
      .post('/api/v1/cover-letter/create')
      .set('Authorization', `Bearer ${token}`)
      .send({ _id: null, title: 'Acme', body: { vi: 'x', en: '' }, applicationId: await seedApplication(other.candidateId) });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('applicationId');
  });

  it('creates, lists both languages, soft-deletes and restores', async () => {
    const { token, candidateId } = await signUp('cl-c@example.com');
    const auth = { Authorization: `Bearer ${token}` };
    const created = await request(app).post('/api/v1/cover-letter/create').set(auth).send({ _id: null, title: 'Acme', body: { vi: 'Xin chào', en: 'Hello' } });
    expect(created.status).toBe(201);
    const id = String((await CoverLetter.findOne({ candidateId }).lean<{ _id: mongoose.Types.ObjectId }>())?._id);

    const listed = await request(app).get('/api/v1/cover-letter').set(auth);
    expect(listed.body.data).toEqual([expect.objectContaining({ _id: id, title: 'Acme', body: { vi: 'Xin chào', en: 'Hello' } })]);

    expect((await request(app).delete(`/api/v1/cover-letter/delete/${id}`).set(auth)).status).toBe(200);
    expect((await request(app).get('/api/v1/cover-letter').set(auth)).body.data).toEqual([]);

    expect((await request(app).post(`/api/v1/cover-letter/restore/${id}`).set(auth)).status).toBe(200);
    expect((await request(app).get('/api/v1/cover-letter').set(auth)).body.data).toHaveLength(1);
  });

  it("answers 403 when updating another candidate's letter", async () => {
    const { token } = await signUp('cl-d@example.com');
    const other = await signUp('cl-e@example.com');
    const id = await seedLetter(other.candidateId);
    const res = await request(app).put('/api/v1/cover-letter/update').set('Authorization', `Bearer ${token}`).send({ _id: id, title: 'Mine now', body: { vi: 'x' } });
    expect(res.status).toBe(403);
  });

  it('never shows cover letters on the public profile', async () => {
    const { candidateId } = await signUp('cl-f@example.com');
    await seedLetter(candidateId);
    const res = await request(app).get('/api/me/cl-f-slug');
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toMatch(/Kính gửi|Dear hiring|coverLetter/);
  });
});

describe('GET /api/v1/download-pdf?coverLetter=', () => {
  it('answers 400 at coverLetter for a malformed id', async () => {
    const { token } = await signUp('ex-a@example.com');
    const res = await download(token, 'coverLetter=abc&format=json');
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('coverLetter');
  });

  it("answers 404 for an unknown, soft-deleted own, or another candidate's letter", async () => {
    const { token, candidateId } = await signUp('ex-b@example.com');
    const other = await signUp('ex-c@example.com');
    const ids = [String(new mongoose.Types.ObjectId()), await seedLetter(candidateId, { deletedAt: 1 }), await seedLetter(other.candidateId)];
    for (const id of ids) expect((await download(token, `coverLetter=${id}&format=json`)).status).toBe(404);
  });

  it('returns the resolved letter as json; template/profile change nothing', async () => {
    const { token, candidateId } = await signUp('ex-d@example.com');
    const id = await seedLetter(candidateId, { applicationId: await seedApplication(candidateId) });

    const res = await download(token, `coverLetter=${id}&format=json&lang=en`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(expect.objectContaining({ fullName: 'Dat Vo', company: 'Acme Corp', position: 'Backend Engineer', body: 'Dear hiring team' }));

    const other = await download(token, `coverLetter=${id}&format=json&lang=en&template=ats&profile=${String(new mongoose.Types.ObjectId())}`);
    expect(other.body.data).toEqual(res.body.data);
  });

  it('falls back to vi when body.en is empty; no link → null company/position', async () => {
    const { token, candidateId } = await signUp('ex-e@example.com');
    const id = await seedLetter(candidateId, { body: { vi: 'Chỉ tiếng Việt', en: '' } });
    const { data } = (await download(token, `coverLetter=${id}&format=json&lang=en`)).body;
    expect(data).toEqual(expect.objectContaining({ body: 'Chỉ tiếng Việt', company: null, position: null }));
  });

  it('exports a .docx attachment named *_Cover_Letter_VI.docx', async () => {
    const { token, candidateId } = await signUp('ex-f@example.com');
    const res = await download(token, `coverLetter=${await seedLetter(candidateId)}&format=docx&template=ats`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain(DOCX);
    expect(res.headers['content-disposition']).toBe('attachment; filename="Dat_Vo_Cover_Letter_VI.docx"');
  });

  const itChrome = process.env['CI_NO_CHROME'] ? it.skip : it;
  itChrome(
    'exports the letter alone as a PDF (name, English body, linked company — no CV headings)',
    async () => {
      const { token, candidateId } = await signUp('ex-g@example.com');
      const id = await seedLetter(candidateId, { applicationId: await seedApplication(candidateId), body: { vi: 'Kính gửi', en: 'Dear hiring team,\n\nI <script>x</script> apply.' } });
      const res = await download(token, `coverLetter=${id}&lang=en`).buffer(true).parse((r, cb) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => cb(null, Buffer.concat(chunks)));
      });
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('application/pdf');
      expect(res.headers['content-disposition']).toBe('attachment; filename="Dat_Vo_Cover_Letter_EN.pdf"');
      const { text } = await extractPdfText(res.body as Buffer);
      expect(text).toContain('Dat Vo');
      expect(text).toContain('Dear hiring team');
      expect(text).toContain('<script>x</script>');
      expect(text).toContain('Acme Corp');
      expect(text).not.toMatch(/EXPERIENCE|EDUCATION|SKILLS/);
      expect((await PDFDocument.load(res.body as Buffer)).getTitle()).toBe('Dat Vo - Cover Letter');
    },
    60_000,
  );
});
