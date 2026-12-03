import { rankSections, type TailorEntry } from '@/services/cvTailor';

const empty = { education: [], experience: [], project: [], certificate: [] };

describe('rankSections', () => {
  const JD = 'We need a React and Node.js engineer.';

  it('ranks by coverage and suggests only entries with coverage > 0', () => {
    const experience: TailorEntry[] = [
      { _id: 'none', company: 'Acme', position: 'Accountant', startDate: 3 },
      { _id: 'react', company: 'Beta', position: 'Frontend', skills: ['ReactJS'], startDate: 2 },
      { _id: 'both', company: 'Gamma', description: { vi: 'Dùng react', en: 'Built APIs in nodejs' }, startDate: 1 },
    ];

    const result = rankSections(JD, { ...empty, experience });

    expect(result.keywords).toEqual(['node.js', 'react']);
    expect(result.sections.experience).toEqual([
      { id: 'both', matched: ['node.js', 'react'], coverage: 1 },
      { id: 'react', matched: ['react'], coverage: 0.5 },
      { id: 'none', matched: [], coverage: 0 },
    ]);
    expect(result.suggested.experienceIds).toEqual(['both', 'react']);
  });

  it('breaks coverage ties by startDate descending, undated entries last', () => {
    const project: TailorEntry[] = [
      { _id: 'old', name: 'React app', startDate: 100 },
      { _id: 'undated', name: 'React app', startDate: null },
      { _id: 'new', name: 'React app', startDate: 200 },
      { _id: 'blank', name: 'React app', startDate: '' },
    ];

    const ids = rankSections(JD, { ...empty, project }).sections.project.map((entry) => entry.id);

    expect(ids.slice(0, 2)).toEqual(['new', 'old']);
    expect(ids.slice(2).sort()).toEqual(['blank', 'undated']);
  });

  it('matches a keyword present only in the en side of a localized field', () => {
    const education: TailorEntry[] = [{ _id: 'en-only', school: { vi: '', en: '' }, description: { vi: '', en: 'Thesis on Node.js' } }];

    expect(rankSections(JD, { ...empty, education }).suggested.educationIds).toEqual(['en-only']);
  });

  it('gives every entry coverage 0 and suggests nothing when the JD has no known keyword', () => {
    const certificate: TailorEntry[] = [{ _id: 'c', name: 'React certificate' }];

    const result = rankSections('Friendly team player wanted', { ...empty, certificate });

    expect(result.keywords).toEqual([]);
    expect(result.sections.certificate).toEqual([{ id: 'c', matched: [], coverage: 0 }]);
    expect(result.suggested).toEqual({ educationIds: [], experienceIds: [], projectIds: [], certificateIds: [] });
  });
});
