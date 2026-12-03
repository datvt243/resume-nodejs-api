/**
 * Ranks a candidate's own CV-section entries against a job description by
 * dictionary keyword coverage (same matcher as the ATS self-check), for
 * `POST /api/v1/cv/tailor`.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import { extractKeywords } from '@/services/keywordMatcher';

export const TAILOR_SECTIONS = {
  education: ['school', 'major', 'description'],
  experience: ['company', 'position', 'description', 'skills'],
  project: ['name', 'position', 'description', 'technology'],
  certificate: ['name', 'organization', 'description'],
} as const;

export type TailorSection = keyof typeof TAILOR_SECTIONS;
export type TailorEntry = Record<string, unknown>;
export type RankedEntry = { id: string; matched: string[]; coverage: number };

/** Plain strings, string arrays and localized `{ vi, en }` values, both languages. */
const fieldText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(fieldText).join('\n');
  if (value && typeof value === 'object') {
    const { vi, en } = value as { vi?: unknown; en?: unknown };
    return `${fieldText(vi)}\n${fieldText(en)}`;
  }
  return '';
};

// Newline-joined so a multi-word alias can't match across two fields.
const entryText = (section: TailorSection, entry: TailorEntry): string =>
  TAILOR_SECTIONS[section].map((field) => fieldText(entry[field])).join('\n');

export const rankSections = (jobDescription: string, entries: Record<TailorSection, TailorEntry[]>) => {
  const keywords = [...extractKeywords(jobDescription)].sort();

  const rank = (section: TailorSection): RankedEntry[] =>
    entries[section]
      .map((entry) => {
        const found = extractKeywords(entryText(section, entry));
        const matched = keywords.filter((keyword) => found.has(keyword));
        const startDate = entry['startDate'];
        return {
          id: String(entry['_id']),
          matched,
          coverage: keywords.length ? matched.length / keywords.length : 0,
          // Undated entries (stored as null/'') lose coverage ties; a finite floor keeps the subtraction NaN-free.
          start: typeof startDate === 'number' ? startDate : Number.MIN_SAFE_INTEGER,
        };
      })
      .sort((a, b) => b.coverage - a.coverage || b.start - a.start)
      .map(({ id, matched, coverage }) => ({ id, matched, coverage }));

  const sections = {
    education: rank('education'),
    experience: rank('experience'),
    project: rank('project'),
    certificate: rank('certificate'),
  };
  const suggestedIds = (ranked: RankedEntry[]) => ranked.filter((entry) => entry.coverage > 0).map((entry) => entry.id);

  return {
    keywords,
    sections,
    suggested: {
      educationIds: suggestedIds(sections.education),
      experienceIds: suggestedIds(sections.experience),
      projectIds: suggestedIds(sections.project),
      certificateIds: suggestedIds(sections.certificate),
    },
  };
};
