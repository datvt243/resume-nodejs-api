/**
 * POST /api/v1/cv/tailor against a real (in-memory) MongoDB: ownership,
 * soft-delete filtering and the profile write only mean something on real
 * documents.
 */

import mongoose from 'mongoose';
import request from 'supertest';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { startMongo } from '@/__tests__/helpers/mongoMemory';
import type { Express } from 'express';

import { createApp } from '@/server';
import { Award, Candidate, Certificate, Education, Experience, Profile, Project, Reference } from '@/models';
import { memStore } from '@/middlewares/rateLimit.middleware';

jest.mock('@/logger');
// withTimeout never clears its 5s timer, which would keep Jest alive after the run.
jest.mock('@/utils/timeout', () => ({
  ...jest.requireActual<typeof import('@/utils/timeout')>('@/utils/timeout'),
  withDBTimeout: <T>(promise: Promise<T>) => promise,
}));

const PASSWORD = 'Str0ng!Passw0rd';
const JD = 'Senior engineer: React, Node.js and Docker.';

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
const make = async (model: AnyModel, candidateId: mongoose.Types.ObjectId, fields: Record<string, unknown>) => {
  const _id = new mongoose.Types.ObjectId();
  await model.create({ _id, candidateId, ...fields });
  return _id.toString();
};

const tailor = (token: string, body: Record<string, unknown>) => request(app).post('/api/v1/cv/tailor').set('Authorization', `Bearer ${token}`).send(body);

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
  await Promise.all([Candidate, Education, Experience, Project, Certificate, Award, Reference, Profile].map((m) => asModel(m).deleteMany({})));
});

describe('POST /api/v1/cv/tailor', () => {
  it('answers 401 without auth', async () => {
    expect((await request(app).post('/api/v1/cv/tailor').send({ jobDescription: JD })).status).toBe(401);
  });

  it('suggest mode ranks only own non-deleted entries and writes nothing', async () => {
    const { token, candidateId } = await signUp('tailor@example.com');
    const other = await signUp('tailor-other@example.com');

    const full = await make(asModel(Experience), candidateId, { company: 'A', skills: ['React', 'Node.js', 'Docker'], startDate: 1 });
    const partial = await make(asModel(Experience), candidateId, { company: 'B', position: 'React developer', startDate: 2 });
    const unrelated = await make(asModel(Experience), candidateId, { company: 'C', position: 'Accountant', startDate: 3 });
    const deleted = await make(asModel(Experience), candidateId, { company: 'D', skills: ['React', 'Node.js', 'Docker'], deletedAt: 1 });
    const foreign = await make(asModel(Experience), other.candidateId, { company: 'E', skills: ['React', 'Node.js', 'Docker'] });
    const foreignProject = await make(asModel(Project), other.candidateId, { name: 'React Node.js Docker' });

    const res = await tailor(token, { jobDescription: JD, candidateId: other.candidateId.toString() });

    expect(res.status).toBe(200);
    expect(res.body.data.keywords).toEqual(['docker', 'node.js', 'react']);
    expect(res.body.data.sections.experience.map((e: { id: string }) => e.id)).toEqual([full, partial, unrelated]);
    expect(res.body.data.sections.experience[0].coverage).toBe(1);
    expect(res.body.data.suggested).toEqual({ educationIds: [], experienceIds: [full, partial], projectIds: [], certificateIds: [] });
    const everyId = JSON.stringify(res.body.data);
    expect(everyId).not.toContain(deleted);
    expect(everyId).not.toContain(foreign);
    expect(everyId).not.toContain(foreignProject);
    expect(await asModel(Profile).countDocuments({})).toBe(0);
  });

  it('save mode creates one profile with the suggested ids and every non-deleted award/reference', async () => {
    const { token, candidateId } = await signUp('tailor-save@example.com');
    const edu = await make(asModel(Education), candidateId, { school: { vi: '', en: 'Node.js bootcamp' } });
    const exp = await make(asModel(Experience), candidateId, { company: 'A', skills: ['React'] });
    await make(asModel(Experience), candidateId, { company: 'B', position: 'Accountant' });
    const award = await make(asModel(Award), candidateId, { name: 'Best intern' });
    await make(asModel(Award), candidateId, { name: 'Old award', deletedAt: 1 });
    const reference = await make(asModel(Reference), candidateId, { fullName: 'Jane Roe' });

    const res = await tailor(token, { jobDescription: JD, save: true });

    expect(res.status).toBe(201);
    expect(res.body.data.suggested.experienceIds).toEqual([exp]);
    const profiles = await asModel(Profile).find({}).lean<Array<Record<string, unknown>>>();
    expect(profiles).toHaveLength(1);
    const [profile] = profiles;
    const ids = (field: string) => (profile?.[field] as unknown[]).map(String);
    expect(String(profile?.['candidateId'])).toBe(candidateId.toString());
    expect(profile?.['name']).toMatch(/^Tailored \d{4}-\d{2}-\d{2}$/);
    expect(ids('educationIds')).toEqual([edu]);
    expect(ids('experienceIds')).toEqual([exp]);
    expect(ids('projectIds')).toEqual([]);
    expect(ids('awardIds')).toEqual([award]);
    expect(ids('referenceIds')).toEqual([reference]);
    expect(String(res.body.data.profile._id)).toBe(String(profile?.['_id']));
  });

  it('save mode uses the body name when given', async () => {
    const { token, candidateId } = await signUp('tailor-name@example.com');
    await make(asModel(Project), candidateId, { name: 'React dashboard' });

    const res = await tailor(token, { jobDescription: JD, save: true, name: '  Frontend  ' });

    expect(res.status).toBe(201);
    expect(res.body.data.profile.name).toBe('Frontend');
  });

  it('save mode with no known keyword answers 400 at jobDescription and writes nothing; suggest mode answers 200', async () => {
    const { token, candidateId } = await signUp('tailor-empty@example.com');
    await make(asModel(Project), candidateId, { name: 'React dashboard' });

    const saved = await tailor(token, { jobDescription: 'Friendly team player wanted', save: true });
    expect(saved.status).toBe(400);
    expect(saved.body.error.code).toBe('VALIDATION_ERROR');
    expect(saved.body.error.details[0].field).toBe('jobDescription');
    expect(await asModel(Profile).countDocuments({})).toBe(0);

    const suggested = await tailor(token, { jobDescription: 'Friendly team player wanted' });
    expect(suggested.status).toBe(200);
    expect(suggested.body.data.suggested.projectIds).toEqual([]);
  });

  it.each([
    ['missing', {}, 'jobDescription'],
    ['empty', { jobDescription: '   ' }, 'jobDescription'],
    ['non-string', { jobDescription: 42 }, 'jobDescription'],
    ['name too long', { jobDescription: JD, save: true, name: 'x'.repeat(101) }, 'name'],
  ])('rejects a %s body field with 400 VALIDATION_ERROR', async (_label, body, field) => {
    const { token } = await signUp(`tailor-invalid-${field}-${Object.keys(body).length}@example.com`);

    const res = await tailor(token, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe(field);
    expect(await asModel(Profile).countDocuments({})).toBe(0);
  });
});
