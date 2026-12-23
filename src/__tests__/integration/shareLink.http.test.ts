/**
 * Expiring, revocable share links (POST/GET/DELETE /api/v1/profile/:id/share)
 * and `share` on the public /api/me routes, against a real (in-memory)
 * MongoDB: the token lookup, expiry filter and view counter only mean
 * something on real documents.
 */

import mongoose from 'mongoose';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';
import type { Express } from 'express';

import { createApp } from '@/server';
import { Candidate, Education, Profile, ShareLink, Visit } from '@/models';
import { memStore } from '@/middlewares/rateLimit.middleware';
import { clearPublicPdfCache } from '@/candidate_me/public-pdf';

jest.mock('@/logger');
jest.mock('@/services/mail', () => ({ sendAuthLinkEmail: jest.fn().mockResolvedValue(undefined) }));
// withTimeout never clears its 5s timer, which would keep Jest alive after the run.
jest.mock('@/utils/timeout', () => ({
  ...jest.requireActual<typeof import('@/utils/timeout')>('@/utils/timeout'),
  withDBTimeout: <T>(promise: Promise<T>) => promise,
}));
// Puppeteer is out of scope here; atsPdfIntegration.test.ts covers the real render.
jest.mock('@/services/createPDF.ats', () => ({
  ...jest.requireActual<typeof import('@/services/createPDF.ats')>('@/services/createPDF.ats'),
  renderAtsPdfBuffer: jest.fn().mockResolvedValue({ buffer: Buffer.from('%PDF-1.7 fake'), content: { fullName: 'Share Test', headline: '', email: '' } }),
}));

const PASSWORD = 'Str0ng!Passw0rd';
const DAY_MS = 24 * 60 * 60 * 1000;

let mongo: MongoMemoryServer;
let app: Express;

type Owner = { token: string; candidateId: mongoose.Types.ObjectId; slug: string; profileId: string };

/** A registered candidate with a slug, two educations and a CV profile listing only the first one. */
const setUp = async (name: string, { isPublic }: { isPublic: boolean }): Promise<Owner> => {
  const email = `${name}@example.com`;
  await request(app).post('/api/v1/auth/register').send({ email, password: PASSWORD, repassword: PASSWORD });
  const login = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD });
  const candidate = await Candidate.findOne({ email }).lean<{ _id: mongoose.Types.ObjectId }>();
  const candidateId = candidate?._id ?? new mongoose.Types.ObjectId();
  const slug = `${name}-slug`;
  await Candidate.updateOne({ _id: candidateId }, { slug, isPublic });

  const shown = new mongoose.Types.ObjectId();
  await Education.create({ _id: shown, candidateId, school: { vi: 'Shown', en: 'Shown' }, major: { vi: 'A', en: 'A' } });
  await Education.create({ _id: new mongoose.Types.ObjectId(), candidateId, school: { vi: 'Hidden', en: 'Hidden' }, major: { vi: 'B', en: 'B' } });
  const profileId = new mongoose.Types.ObjectId();
  await Profile.create({ _id: profileId, candidateId, name: 'For Acme', educationIds: [shown] });

  return { token: login.body.data.token as string, candidateId, slug, profileId: String(profileId) };
};

const createLink = (owner: Owner, body: Record<string, unknown> = {}, profileId = owner.profileId) =>
  request(app).post(`/api/v1/profile/${profileId}/share`).set('Authorization', `Bearer ${owner.token}`).send(body);

const notFoundBody = async () => (await request(app).get('/api/me/does-not-exist')).body;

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
  clearPublicPdfCache();
  jest.restoreAllMocks();
  await mongoose.connection.db?.dropDatabase();
});

describe('owner endpoints', () => {
  it('creates a link on an own profile with a 64-hex token and default 30-day expiry', async () => {
    const owner = await setUp('create', { isPublic: true });
    const before = Date.now();

    const res = await createLink(owner);

    expect(res.status).toBe(201);
    expect(res.body.data.token).toMatch(/^[a-f\d]{64}$/);
    expect(res.body.data).toMatchObject({ label: null, viewCount: 0, revokedAt: null });
    const expiresAt = new Date(res.body.data.expiresAt).getTime();
    expect(expiresAt).toBeGreaterThanOrEqual(before + 30 * DAY_MS);
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + 30 * DAY_MS);
  });

  it('answers 404 and stores nothing for a foreign, deleted or malformed profile id', async () => {
    const owner = await setUp('owner404', { isPublic: true });
    const other = await setUp('other404', { isPublic: true });
    const deleted = new mongoose.Types.ObjectId();
    await Profile.create({ _id: deleted, candidateId: owner.candidateId, name: 'Gone', deletedAt: Date.now() });

    for (const id of [other.profileId, String(deleted), 'not-an-id']) {
      expect((await createLink(owner, {}, id)).status).toBe(404);
    }
    expect(await ShareLink.countDocuments()).toBe(0);
  });

  it('rejects an expiresAt in the past or over 365 days ahead, and a 101-char label', async () => {
    const owner = await setUp('validate', { isPublic: true });

    for (const expiresAt of [new Date(Date.now() - DAY_MS).toISOString(), new Date(Date.now() + 366 * DAY_MS).toISOString()]) {
      const res = await createLink(owner, { expiresAt });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details.map((d: { field: string }) => d.field)).toEqual(['expiresAt']);
    }
    const res = await createLink(owner, { label: 'x'.repeat(101) });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toEqual(['label']);
    expect(await ShareLink.countDocuments()).toBe(0);
  });

  it("lists only that profile's links, newest first, with list meta", async () => {
    const owner = await setUp('list', { isPublic: true });
    const second = new mongoose.Types.ObjectId();
    await Profile.create({ _id: second, candidateId: owner.candidateId, name: 'Other' });
    await createLink(owner, { label: 'first' });
    await createLink(owner, { label: 'second' });
    await createLink(owner, { label: 'elsewhere' }, String(second));

    const res = await request(app).get(`/api/v1/profile/${owner.profileId}/share`).set('Authorization', `Bearer ${owner.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.map((l: { label: string }) => l.label)).toEqual(['second', 'first']);
    expect(res.body.meta).toEqual({ page: 1, limit: 100, total: 2, totalPages: 1 });
  });

  it('revokes a link: the token then answers exactly like an unknown profile; revoking again is 200', async () => {
    const owner = await setUp('revoke', { isPublic: true });
    const { _id, token } = (await createLink(owner)).body.data;
    const revoke = () => request(app).delete(`/api/v1/profile/${owner.profileId}/share/${_id}`).set('Authorization', `Bearer ${owner.token}`);

    const res = await revoke();
    expect(res.status).toBe(200);
    expect(res.body.data.revokedAt).not.toBeNull();
    expect((await revoke()).status).toBe(200);

    const view = await request(app).get(`/api/me/${owner.slug}?share=${token}`);
    expect(view.status).toBe(404);
    expect(view.body).toEqual(await notFoundBody());
  });

  it("answers 404 when revoking another candidate's link", async () => {
    const owner = await setUp('revokeowner', { isPublic: true });
    const other = await setUp('revokeother', { isPublic: true });
    const { _id } = (await createLink(owner)).body.data;

    const res = await request(app).delete(`/api/v1/profile/${other.profileId}/share/${_id}`).set('Authorization', `Bearer ${other.token}`);

    expect(res.status).toBe(404);
    expect(await ShareLink.countDocuments({ revokedAt: null })).toBe(1);
  });
});

describe('public routes with ?share=', () => {
  it("opens a private candidate's profile filtered to the link's CV profile", async () => {
    const owner = await setUp('private', { isPublic: false });
    const { token } = (await createLink(owner)).body.data;

    expect((await request(app).get(`/api/me/${owner.slug}`)).status).toBe(404);
    const res = await request(app).get(`/api/me/${owner.slug}?share=${token}&lang=en`);

    expect(res.status).toBe(200);
    expect(res.body.data.educations.map((e: { school: string }) => e.school)).toEqual(['Shown']);
    expect(res.body.data.isPublic).toBeUndefined();
  });

  it('expires strictly at expiresAt (fixed clock): one second before → 200, at expiresAt → 404 like unknown', async () => {
    const owner = await setUp('expiry', { isPublic: false });
    const { token, expiresAt } = (await createLink(owner, { expiresAt: new Date(Date.now() + DAY_MS).toISOString() })).body.data;
    const at = new Date(expiresAt).getTime();

    jest.spyOn(Date, 'now').mockReturnValue(at - 1000);
    expect((await request(app).get(`/api/me/${owner.slug}?share=${token}`)).status).toBe(200);

    jest.spyOn(Date, 'now').mockReturnValue(at);
    const res = await request(app).get(`/api/me/${owner.slug}?share=${token}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual(await notFoundBody());
  });

  it("answers 404 for candidate A's token on candidate B's slug, an unknown token, or a token whose profile is deleted — even when public", async () => {
    const a = await setUp('tokena', { isPublic: true });
    const b = await setUp('tokenb', { isPublic: true });
    const { token } = (await createLink(a)).body.data;
    const unknown = await notFoundBody();

    for (const url of [`/api/me/${b.slug}?share=${token}`, `/api/me/${a.slug}?share=${'0'.repeat(64)}`, `/api/me/${a.slug}?share[$ne]=x`]) {
      const res = await request(app).get(url);
      expect(res.status).toBe(404);
      expect(res.body).toEqual(unknown);
    }

    await Profile.updateOne({ _id: a.profileId }, { deletedAt: Date.now() });
    expect((await request(app).get(`/api/me/${a.slug}?share=${token}`)).status).toBe(404);
  });

  it('serves the ATS PDF of a private profile through a valid link, 404 once expired', async () => {
    const owner = await setUp('pdf', { isPublic: false });
    const { token, expiresAt } = (await createLink(owner)).body.data;

    const ok = await request(app).get(`/api/me/${owner.slug}/download-pdf?share=${token}`);
    expect(ok.status).toBe(200);
    expect(ok.headers['content-type']).toMatch(/^application\/pdf/);

    jest.spyOn(Date, 'now').mockReturnValue(new Date(expiresAt).getTime());
    const expired = await request(app).get(`/api/me/${owner.slug}/download-pdf?share=${token}`);
    expect(expired.status).toBe(404);
    expect(expired.body).toEqual(await notFoundBody());
  });
});

describe('POST /api/me/:identifier/visit with share', () => {
  it('records a visit to a private candidate with shareLinkId + profileId and counts it once per IP per 24h', async () => {
    const owner = await setUp('visit', { isPublic: false });
    const { _id, token } = (await createLink(owner)).body.data;
    const visit = () => request(app).post(`/api/me/${owner.slug}/visit`).set('X-Forwarded-For', '8.8.8.8').send({ share: token });

    expect((await visit()).status).toBe(200);
    expect((await visit()).status).toBe(200);

    const visits = await Visit.find({ candidateId: owner.candidateId }).lean();
    expect(visits).toHaveLength(1);
    expect(String(visits[0]?.shareLinkId)).toBe(_id);
    expect(String(visits[0]?.profileId)).toBe(owner.profileId);
    expect((await ShareLink.findById(_id).lean())?.viewCount).toBe(1);

    const list = await request(app).get('/api/v1/candidate/visits').set('Authorization', `Bearer ${owner.token}`);
    expect(list.body.data[0].shareLinkId).toBe(_id);
  });

  it('stores nothing for an invalid token, and keeps shareLinkId null without one', async () => {
    const owner = await setUp('visitbad', { isPublic: true });

    expect((await request(app).post(`/api/me/${owner.slug}/visit`).send({ share: 'nope' })).status).toBe(404);
    expect(await Visit.countDocuments()).toBe(0);

    expect((await request(app).post(`/api/me/${owner.slug}/visit`).send({})).status).toBe(200);
    expect((await Visit.findOne().lean())?.shareLinkId).toBeNull();
  });
});

describe('account delete', () => {
  it("deletes the candidate's share links", async () => {
    const owner = await setUp('delete', { isPublic: true });
    await createLink(owner);

    expect((await request(app).delete('/api/v1/candidate').set('Authorization', `Bearer ${owner.token}`)).status).toBe(200);
    expect(await ShareLink.countDocuments({ candidateId: owner.candidateId })).toBe(0);
  });
});

describe('/api-docs.json', () => {
  it('documents the share endpoints', async () => {
    const { paths } = (await request(app).get('/api-docs.json')).body;

    expect(Object.keys(paths['/api/v1/profile/{id}/share'])).toEqual(expect.arrayContaining(['post', 'get']));
    expect(Object.keys(paths['/api/v1/profile/{id}/share/{shareId}'])).toEqual(['delete']);
  });
});
