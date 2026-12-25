/**
 * POST /api/v1/cv/rewrite against a real (in-memory) MongoDB with the LLM
 * client (`requestSuggestions`) mocked — no network call in any test.
 */

import mongoose from 'mongoose';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';
import type { Express } from 'express';

import { createApp } from '@/server';
import { Candidate, Experience, Project } from '@/models';
import { memStore } from '@/middlewares/rateLimit.middleware';
import { AppError, ErrorCode } from '@/errors';
import { requestSuggestions } from '@/services/aiRewrite';

jest.mock('@/logger');
jest.mock('@/utils/timeout', () => ({
  ...jest.requireActual<typeof import('@/utils/timeout')>('@/utils/timeout'),
  withDBTimeout: <T>(promise: Promise<T>) => promise,
}));
jest.mock('@/services/aiRewrite', () => ({
  ...jest.requireActual<typeof import('@/services/aiRewrite')>('@/services/aiRewrite'),
  requestSuggestions: jest.fn(),
}));

const client = requestSuggestions as jest.MockedFunction<typeof requestSuggestions>;
const PASSWORD = 'Str0ng!Passw0rd';

let mongo: MongoMemoryServer;
let app: Express;

const signUp = async (email: string) => {
  await request(app).post('/api/v1/auth/register').send({ email, password: PASSWORD, repassword: PASSWORD });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  const candidate = await Candidate.findOne({ email }).lean<{ _id: mongoose.Types.ObjectId }>();
  return { token: res.body.data.token as string, candidateId: candidate?._id ?? new mongoose.Types.ObjectId() };
};

type AnyModel = mongoose.Model<Record<string, unknown>>;
const asModel = (model: unknown) => model as AnyModel;
const make = async (model: unknown, candidateId: mongoose.Types.ObjectId, fields: Record<string, unknown>) => {
  const _id = new mongoose.Types.ObjectId();
  await asModel(model).create({ _id, candidateId, ...fields });
  return _id.toString();
};

const rewrite = (token: string, body: Record<string, unknown>) => request(app).post('/api/v1/cv/rewrite').set('Authorization', `Bearer ${token}`).send(body);
const sentPayload = () => JSON.stringify(client.mock.calls[0]?.[0]);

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
  client.mockReset();
  client.mockResolvedValue(['Led a team of 5 to ship X', 'Built X with React']);
  process.env['AI_REWRITE_API_KEY'] = 'test-key';
  await Promise.all([Candidate, Experience, Project].map((m) => asModel(m).deleteMany({})));
});

afterAll(() => {
  delete process.env['AI_REWRITE_API_KEY'];
});

describe('POST /api/v1/cv/rewrite', () => {
  it('answers 401 without auth', async () => {
    expect((await request(app).post('/api/v1/cv/rewrite').send({ section: 'experience', id: 'x' })).status).toBe(401);
  });

  it.each([
    ['unset', undefined],
    ['whitespace-only', '   '],
  ])('answers 503 SERVICE_UNAVAILABLE when AI_REWRITE_API_KEY is %s, without calling the client', async (_label, key) => {
    const { token, candidateId } = await signUp(`rw-off-${_label}@example.com`);
    const id = await make(Experience, candidateId, { position: 'Dev', description: { vi: '', en: 'Did things' } });
    if (key === undefined) delete process.env['AI_REWRITE_API_KEY'];
    else process.env['AI_REWRITE_API_KEY'] = key;

    const res = await rewrite(token, { section: 'experience', id, lang: 'en' });

    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
    expect(client).not.toHaveBeenCalled();
  });

  it('returns suggestions for an own experience entry, sends only description/position/company and writes nothing', async () => {
    const { token, candidateId } = await signUp('rw-exp@example.com');
    await Candidate.updateOne({ _id: candidateId }, { firstName: 'Zelda', lastName: 'Quokka', phone: '0900111222' });
    const id = await make(Experience, candidateId, { company: 'Acme', position: 'Backend dev', description: { vi: 'Làm API', en: 'Built REST APIs for billing' } });
    const before = await asModel(Experience).findById(id).lean<{ description: unknown; updatedAt: Date }>();

    const res = await rewrite(token, { section: 'experience', id, lang: 'en', candidateId: new mongoose.Types.ObjectId().toString() });

    expect(res.status).toBe(200);
    expect(Object.keys(res.body.data).sort()).toEqual(['id', 'lang', 'original', 'section', 'suggestions']);
    expect(res.body.data).toMatchObject({ section: 'experience', id, lang: 'en', original: 'Built REST APIs for billing' });
    expect(res.body.data.suggestions).toEqual(['Led a team of 5 to ship X', 'Built X with React']);
    expect(client).toHaveBeenCalledTimes(1);
    expect(client.mock.calls[0]?.[0]).toEqual({ description: 'Built REST APIs for billing', position: 'Backend dev', context: { label: 'company', value: 'Acme' } });
    const payload = sentPayload();
    for (const secret of ['rw-exp@example.com', 'Zelda', 'Quokka', '0900111222', candidateId.toString()]) expect(payload).not.toContain(secret);

    const after = await asModel(Experience).findById(id).lean<{ description: unknown; updatedAt: Date }>();
    expect(after?.description).toEqual(before?.description);
    expect(after?.updatedAt.getTime()).toBe(before?.updatedAt.getTime());
  });

  it('returns suggestions for an own project entry, sending technology but never the link', async () => {
    const { token, candidateId } = await signUp('rw-proj@example.com');
    const id = await make(Project, candidateId, {
      name: 'Shop',
      position: 'Lead',
      technology: ['React', 'Node.js'],
      link: 'https://secret-portfolio.example',
      description: { vi: 'Xây cửa hàng online', en: '' },
    });

    const res = await rewrite(token, { section: 'project', id, lang: 'vi' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ section: 'project', id, lang: 'vi', original: 'Xây cửa hàng online' });
    expect(client).toHaveBeenCalledTimes(1);
    expect(client.mock.calls[0]?.[0].context).toEqual({ label: 'technology', value: 'React, Node.js' });
    expect(client.mock.calls[0]?.[1]).toBe('vi');
    expect(sentPayload()).not.toContain('secret-portfolio');
  });

  it('defaults lang to the request language', async () => {
    const { token, candidateId } = await signUp('rw-lang@example.com');
    const id = await make(Experience, candidateId, { description: { vi: '', en: 'English only' } });

    const res = await request(app).post('/api/v1/cv/rewrite').set('Authorization', `Bearer ${token}`).set('Accept-Language', 'en').send({ section: 'experience', id });

    expect(res.status).toBe(200);
    expect(res.body.data.lang).toBe('en');
    expect(res.body.data.original).toBe('English only');
  });

  it('redacts email, phone and URL before sending; the response original keeps them', async () => {
    const { token, candidateId } = await signUp('rw-redact@example.com');
    const text = 'Contact a@b.com or +84 912 345 678, demo https://x.io (2019 - 2021, +30%)';
    const id = await make(Experience, candidateId, { company: 'Mail me at c@d.org', position: 'Dev', description: { vi: '', en: text } });

    const res = await rewrite(token, { section: 'experience', id, lang: 'en' });

    expect(res.status).toBe(200);
    expect(res.body.data.original).toBe(text);
    const payload = sentPayload();
    for (const secret of ['a@b.com', '+84 912 345 678', '912 345 678', 'https://x.io', 'c@d.org']) expect(payload).not.toContain(secret);
    expect(payload).toContain('[redacted]');
    expect(payload).toContain('2019 - 2021');
  });

  it('keeps the first 3 of 5 suggestions', async () => {
    const { token, candidateId } = await signUp('rw-five@example.com');
    const id = await make(Experience, candidateId, { description: { vi: 'Mô tả', en: '' } });
    client.mockResolvedValue(['1', '2', '3', '4', '5']);

    const res = await rewrite(token, { section: 'experience', id, lang: 'vi' });

    expect(res.status).toBe(200);
    expect(res.body.data.suggestions).toEqual(['1', '2', '3']);
  });

  it.each([
    ['returns 0 suggestions', () => client.mockResolvedValue([])],
    ['rejects', () => client.mockRejectedValue(new AppError({ message: 'down', errorCode: ErrorCode.SERVICE_UNAVAILABLE }))],
  ])('answers 503 when the client %s', async (_label, arrange) => {
    const { token, candidateId } = await signUp(`rw-fail-${_label.length}@example.com`);
    const id = await make(Experience, candidateId, { description: { vi: 'Mô tả', en: '' } });
    arrange();

    const res = await rewrite(token, { section: 'experience', id, lang: 'vi' });

    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
  });

  it("answers the same 404 for another candidate's, a soft-deleted, an unknown and a malformed id, without calling the client", async () => {
    const { token, candidateId } = await signUp('rw-404@example.com');
    const other = await signUp('rw-404-other@example.com');
    const foreign = await make(Experience, other.candidateId, { description: { vi: 'x', en: 'x' } });
    const deleted = await make(Experience, candidateId, { description: { vi: 'x', en: 'x' }, deletedAt: 1 });
    const ownProject = await make(Project, candidateId, { description: { vi: 'x', en: 'x' } });

    for (const [section, id] of [
      ['experience', foreign],
      ['experience', deleted],
      ['experience', new mongoose.Types.ObjectId().toString()],
      ['experience', 'not-an-id'],
      ['experience', ownProject],
    ]) {
      const res = await rewrite(token, { section, id, lang: 'vi' });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    }
    expect(client).not.toHaveBeenCalled();
  });

  it.each([
    ['section not allowed', { section: 'education', id: 'x' }, 'section'],
    ['missing id', { section: 'experience' }, 'id'],
    ['lang not allowed', { section: 'experience', id: 'x', lang: 'fr' }, 'lang'],
  ])('answers 400 VALIDATION_ERROR for %s', async (_label, body, field) => {
    const { token } = await signUp(`rw-invalid-${field}@example.com`);

    const res = await rewrite(token, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe(field);
    expect(client).not.toHaveBeenCalled();
  });

  it('answers 400 at description when the description is empty in lang, without calling the client', async () => {
    const { token, candidateId } = await signUp('rw-empty@example.com');
    const id = await make(Experience, candidateId, { description: { vi: '   ', en: 'Only English' } });

    const res = await rewrite(token, { section: 'experience', id, lang: 'vi' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('description');
    expect(client).not.toHaveBeenCalled();
  });

  it('answers 429 RATE_LIMITED on the 21st request in 24 h without calling the client; another candidate is unaffected', async () => {
    const { token, candidateId } = await signUp('rw-limit@example.com');
    const other = await signUp('rw-limit-other@example.com');
    const id = await make(Experience, candidateId, { description: { vi: 'Mô tả', en: '' } });
    const otherId = await make(Experience, other.candidateId, { description: { vi: 'Mô tả', en: '' } });

    for (let i = 0; i < 20; i++) expect((await rewrite(token, { section: 'experience', id })).status).toBe(200);
    const blocked = await rewrite(token, { section: 'experience', id });

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(client).toHaveBeenCalledTimes(20);
    expect((await rewrite(other.token, { section: 'experience', id: otherId })).status).toBe(200);
  });
});
