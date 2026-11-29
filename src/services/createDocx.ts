/**
 * DOCX CV export — see createPDF.ts's `createCV`/`pageRender` for the
 * sibling PDF path this mirrors.
 *
 *   Split the same way as createPDF.ts: `buildDocxContent` is a pure,
 *   framework-agnostic content model (no `docx` library types) built from
 *   the same aggregated candidate data `handlerGetAboutMe` already
 *   assembles — unit-testable on its own, same as `pageRender`.
 *   `renderDocxDocument` turns that plain model into an actual `docx`
 *   `Document`. `createCVDocx` is the thin I/O wrapper that packs it to a
 *   buffer and sends it.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import { Response } from 'express';
import { Document, Packer, Paragraph, HeadingLevel, TextRun, BorderStyle } from 'docx';
import { t, type SupportedLang } from '@/utils/i18n';
import { buildAtsContent, cvFilename, languageLine, splitSkills } from '@/services/createPDF.ats';
import { AggregatedCandidateData, GeneralInformationData, EducationData, ExperienceData, ProjectData, Award, Certificate, Reference, Language } from '@/types/candidate.type';

export interface DocxSection {
  heading: string;
  lines: string[];
}

export interface DocxContent {
  email: string;
  fullName: string;
  contactLine: string;
  introduction: string;
  sections: DocxSection[];
}

const formatDate = (val: number | null | undefined): string => {
  if (!val) return '';
  const date = new Date(val);
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  return `${m < 10 ? `0${m}` : m}/${y}`;
};

const formatRange = ({
  startDate,
  endDate,
  isCurrent,
  lang,
}: {
  startDate: number;
  endDate: number | null;
  isCurrent: boolean;
  lang: SupportedLang;
}): string => {
  const start = formatDate(startDate);
  if (!endDate) return start;
  const end = isCurrent ? t('cv.present', lang) : formatDate(endDate);
  return `${start} - ${end}`;
};

/**
 * Pure content-model builder — same input shape as
 * `createPDF.ts`'s `getDataCandidate`/`pageRender` (the aggregated
 * candidate record `handlerGetAboutMe` produces).
 */
export const buildDocxContent = (RECORD: AggregatedCandidateData = {}, lang: SupportedLang = 'vi'): DocxContent => {
  const {
    firstName = '',
    lastName = '',
    phone = '',
    email = '',
    address = '',
    introduction = '',
    socialMedia = {},
    generalInformation: generalInformationRaw,
    educations = [],
    experiences = [],
    projects = [],
    references = [],
    certificates = [],
    awards = [],
  } = RECORD;

  const generalInformation: GeneralInformationData = Array.isArray(generalInformationRaw)
    ? generalInformationRaw[0] || {}
    : generalInformationRaw || {};
  const { github = '', linkedin = '', website = '' } = socialMedia;

  const contactLine = [address, email, phone].filter(Boolean).join(' - ');
  const sections: DocxSection[] = [];

  // Career / career goal
  const { career = '', careerGoal = '' } = generalInformation;
  if (career || careerGoal) {
    const lines: string[] = [];
    if (career) lines.push(`${t('cv.careerLabel', lang)}: ${career}`);
    if (careerGoal) lines.push(`${t('cv.careerGoalLabel', lang)}: ${careerGoal}`);
    sections.push({ heading: t('cv.careerOrientation', lang), lines });
  }

  // Skills
  const { main, familiar, professional } = splitSkills(generalInformation);
  const skillRows: [string, string[]][] = [
    ['cv.mainSkills', main],
    ['cv.familiarSkills', familiar],
    ['cv.professionalSkills', professional.map((s) => s.name)],
    ['cv.personalSkills', (generalInformation.personalSkills ?? []).map((s) => s.name)],
  ];
  const skillLines = skillRows.filter(([, names]) => names.length).map(([key, names]) => `${t(key, lang)}: ${names.join(', ')}`);
  if (skillLines.length) sections.push({ heading: t('cv.skills', lang), lines: skillLines });

  // Experience
  if (experiences.length) {
    sections.push({
      heading: t('cv.experience', lang),
      lines: experiences.map((e: ExperienceData) => {
        const range = formatRange({ startDate: e.startDate, endDate: e.endDate, isCurrent: e.isCurrent, lang });
        const title = e.isCareerBreak
          ? `${t('cv.careerBreak', lang)} — ${t(`cv.careerBreakTypes.${e.careerBreakType ?? ''}`, lang)}`
          : `${e.position} — ${e.company}`;
        return `${title} (${range})${e.description ? `: ${e.description}` : ''}`;
      }),
    });
  }

  // Projects
  if (projects.length) {
    sections.push({
      heading: t('cv.projects', lang),
      lines: projects.map((p: ProjectData) => {
        const range = formatRange({ startDate: p.startDate, endDate: p.endDate, isCurrent: p.isWorking, lang });
        return `${p.name} — ${p.position || ''} (${range})${p.description ? `: ${p.description}` : ''}`;
      }),
    });
  }

  // Education
  if (educations.length) {
    sections.push({
      heading: t('cv.education', lang),
      lines: educations.map((e: EducationData) => {
        const range = formatRange({ startDate: e.startDate, endDate: e.endDate, isCurrent: e.isCurrent, lang });
        return `${e.major} — ${t('cv.schoolLabel', lang)}: ${e.school} (${range})${e.description ? `: ${e.description}` : ''}`;
      }),
    });
  }

  // Awards
  if (awards.length) {
    sections.push({
      heading: t('cv.awards', lang),
      lines: awards.map((a: Award) => `${a.name} — ${t('cv.organizationLabel', lang)}: ${a.organization} (${formatDate(a.issueDate)})${a.description ? `: ${a.description}` : ''}`),
    });
  }

  // Certificates
  if (certificates.length) {
    sections.push({
      heading: t('cv.certifications', lang),
      lines: certificates.map((c: Certificate) => {
        const range = formatRange({ startDate: c.startDate, endDate: c.endDate, isCurrent: c.isNoExpiration, lang });
        return `${c.name} — ${t('cv.issuerLabel', lang)}: ${c.organization} (${range})${c.description ? `: ${c.description}` : ''}`;
      }),
    });
  }

  // Foreign languages
  const foreignLanguages = generalInformation.foreignLanguages || [];
  if (foreignLanguages.length) {
    sections.push({
      heading: t('cv.languages', lang),
      lines: [foreignLanguages.map((l: Language) => languageLine(l, lang)).join(', ')],
    });
  }

  // References
  if (references.length) {
    sections.push({
      heading: t('cv.references', lang),
      lines: references.map((r: Reference) => `${r.fullName} — ${r.position} ${t('cv.atLabel', lang)} ${r.company} — Tel: ${r.phone}`),
    });
  }

  const website_ = [github, linkedin, website].filter(Boolean).join(' - ');
  if (website_) {
    sections.unshift({ heading: '', lines: [website_] });
  }

  return {
    email: email || 'resume',
    fullName: `${firstName} ${lastName}`.trim(),
    contactLine,
    introduction,
    sections,
  };
};

/** `classic` is the pre-existing style; `modern` applies an accent color + bottom-border headings (issue #162). */
export type DocxTheme = 'classic' | 'modern';

const MODERN_ACCENT_COLOR = '2563EB';

/** Turns the plain content model into an actual `docx` `Document`. */
export const renderDocxDocument = (content: DocxContent, theme: DocxTheme = 'classic'): Document => {
  const isModern = theme === 'modern';
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: content.fullName.toUpperCase(), bold: true, ...(isModern ? { color: MODERN_ACCENT_COLOR } : {}) })],
    }),
  );
  if (content.contactLine) children.push(new Paragraph({ text: content.contactLine }));
  if (content.introduction) children.push(new Paragraph({ text: content.introduction, spacing: { after: 200 } }));

  for (const section of content.sections) {
    if (section.heading) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: section.heading.toUpperCase(), ...(isModern ? { color: MODERN_ACCENT_COLOR } : {}) })],
          spacing: { before: 200 },
          // `exactOptionalPropertyTypes`: omit `border` entirely for
          // classic instead of passing `border: undefined`.
          ...(isModern ? { border: { bottom: { style: BorderStyle.SINGLE, color: MODERN_ACCENT_COLOR, size: 6, space: 2 } } } : {}),
        }),
      );
    }
    for (const line of section.lines) {
      // `exactOptionalPropertyTypes`: `docx`'s own
      // `IParagraphOptions.bullet` is a third-party type we can't widen
      // to accept an explicit `undefined` — omit the key entirely
      // instead of passing `bullet: undefined` when there's no heading.
      children.push(new Paragraph({ text: line, ...(section.heading ? { bullet: { level: 0 } } : {}) }));
    }
  }

  return new Document({ sections: [{ children }] });
};

/** I/O wrapper: builds the content model, renders it, packs to a buffer, sends it. */
export const createCVDocx = async (data: AggregatedCandidateData, res: Response, theme: DocxTheme = 'classic', lang: SupportedLang = 'vi') => {
  const content = buildDocxContent(data, lang);
  const doc = renderDocxDocument(content, theme);
  const buffer = await Packer.toBuffer(doc);

  res.setHeader('Content-Disposition', `attachment; filename="${cvFilename({ cvFileName: data.cvFileName, content: buildAtsContent({ RECORD: data, lang }), lang }, 'docx')}"`);
  res.contentType('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  res.send(buffer);
};
