import { schemaCoverLetter } from '@/candidate_profile/cover_letter/coverLetter.validate';

const base = { _id: null, title: 'Backend @ Acme', body: { vi: 'Kính gửi', en: '' } };
const errorPaths = (item: Record<string, unknown>) => schemaCoverLetter.validate(item, { abortEarly: false }).error?.details.map((d) => d.path.join('.')) ?? [];

describe('schemaCoverLetter', () => {
  it('accepts a body with text in one language only', () => {
    expect(errorPaths(base)).toEqual([]);
    expect(errorPaths({ ...base, body: { vi: '', en: 'Dear' } })).toEqual([]);
  });

  it.each([[''], ['   '], ['x'.repeat(101)]])('rejects title %p at `title`', (title) => {
    expect(errorPaths({ ...base, title })).toEqual(['title']);
  });

  it('accepts a 100-char title', () => {
    expect(errorPaths({ ...base, title: 'x'.repeat(100) })).toEqual([]);
  });

  it.each([[{ vi: '', en: '  ' }], [{}], [undefined]])('rejects an empty/whitespace/missing body %p at `body`', (body) => {
    expect(errorPaths({ ...base, body })).toEqual(['body']);
  });

  it('caps each language at 5000 chars', () => {
    expect(errorPaths({ ...base, body: { vi: 'x', en: 'y'.repeat(5000) } })).toEqual([]);
    expect(errorPaths({ ...base, body: { vi: 'x', en: 'y'.repeat(5001) } })).toEqual(['body.en']);
    expect(errorPaths({ ...base, body: { vi: 'y'.repeat(5001), en: '' } })).toEqual(['body.vi']);
  });

  it('accepts a 24-hex, null or empty applicationId and rejects anything else', () => {
    for (const applicationId of ['507f1f77bcf86cd799439011', null, '']) expect(errorPaths({ ...base, applicationId })).toEqual([]);
    expect(errorPaths({ ...base, applicationId: 'abc' })).toEqual(['applicationId']);
    expect(errorPaths({ ...base, applicationId: { $ne: null } })).toEqual(['applicationId']);
  });
});
