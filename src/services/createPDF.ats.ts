/**
 * ATS-optimized CV PDF export — single column, no letter-spacing, system
 * font stack, sanitized free-text, localized standard section headings.
 * Sibling to `createPDF.ts` (the pre-existing "classic" visual template,
 * left unchanged) and `createDocx.ts`. See
 * `doctrine/standards/pdf-export-standard.md` for the invariants this
 * file exists to satisfy, and `GET /api/v1/download-pdf?template=ats`
 * for how it's wired up.
 *
 * Split the same way as `createDocx.ts`: `buildAtsContent` is a pure,
 * framework-agnostic content model (no HTML/Puppeteer types) built from
 * the same aggregated candidate data `handlerGetAboutMe` assembles —
 * independently unit-testable. `renderAtsHtml` turns that model into the
 * actual HTML string Puppeteer prints. `createCVAts` is the thin I/O
 * wrapper: prints via the shared `printHtmlToPdf`, applies
 * PDF metadata, and sends the response.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import puppeteer, { type Page, type PDFOptions } from 'puppeteer';
import { filterXSS, type IFilterXSSOptions } from 'xss';
import { Response } from 'express';
import { t, type SupportedLang } from '@/utils/i18n';
import { applyPdfMetadata } from '@/services/pdfMetadata';
import type { AggregatedCandidateData, GeneralInformationData, Skill, EducationData, ExperienceData, ProjectData, Award, Certificate, Language } from '@/types/candidate.type';

/**
 * `sanitize-html`'s latest major pulls in `htmlparser2@12` (ESM-only, no
 * CJS export condition) which this CommonJS project's Jest runner can't
 * `require()` — `xss` gives the same allow-list sanitization with a
 * plain-CJS dependency tree. See pdf-export-standard.md rule 6.
 */
const SANITIZE_OPTIONS: IFilterXSSOptions = {
  whiteList: { p: [], ul: [], ol: [], li: [], strong: [], em: [], br: [], a: ['href'] },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style'],
};

/** The one font fallback stack for every PDF template (pdf-export-standard.md rule 2); classic/modern put embedded Barlow in front. */
export const FONT_FALLBACK_STACK = 'Arial, Helvetica, "Liberation Sans", sans-serif';

export const NORMALIZE_CSS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/normalize/8.0.1/normalize.min.css';

/**
 * Defense in depth behind the escaping: the page renders candidate-written text in a
 * `--no-sandbox` Chromium on the API host, so no script runs and nothing but the
 * embedded fonts and normalize.css may load — anything else would be SSRF.
 */
const lockDownPage = async (page: Page) => {
  await page.setJavaScriptEnabled(false);
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const url = req.url();
    // A request still in flight when the page closes rejects; never let that become an unhandledRejection.
    (url.startsWith('data:') || url === NORMALIZE_CSS_URL ? req.continue() : req.abort()).catch(() => undefined);
  });
};

export const sanitizeDescription = (html: string | undefined | null): string => (html ? filterXSS(html, SANITIZE_OPTIONS) : '');

/** Zero-padded `MM/YYYY` — the exact fix for the classic template's September-padding bug (pdf-export-standard.md rule 4). */
const formatMonthYear = (val: number | null | undefined): string => {
  if (!val) return '';
  const date = new Date(val);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${month}/${date.getFullYear()}`;
};

const formatDateRange = ({
  startDate,
  endDate,
  isCurrent,
  lang,
}: {
  startDate: number | null | undefined;
  endDate: number | null | undefined;
  isCurrent: boolean;
  lang: SupportedLang;
}): string => {
  const start = formatMonthYear(startDate);
  if (!endDate && !isCurrent) return start;
  const end = isCurrent ? t('cv.present', lang) : formatMonthYear(endDate);
  return `${start} – ${end}`;
};

// Lean reads can omit a field saved before its '' default existed — print nothing, don't crash.
export const escapeHtml = (value: string | undefined | null): string =>
  (value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface AtsContactInfo {
  city?: string;
  phone?: string;
  email?: string;
  linkedin?: string;
  github?: string;
  website?: string;
}

export interface AtsSection {
  id: string;
  heading: string;
  bodyHtml: string;
}

export interface AtsContent {
  email: string;
  fullName: string;
  headline: string;
  contact: AtsContactInfo;
  summary: string;
  sections: AtsSection[];
  /** Start dates (ms epoch) of every rendered experience entry, in render order — feeds the `reverse-chronological` ATS check. */
  experienceStartDates: number[];
  /** Top skills, used as PDF Keywords metadata. */
  keywords: string[];
}

export interface AtsContentOptions {
  /** Include personalSkills (soft skills) alongside professional skills. Off by default (pdf-export-standard.md spec). */
  includePersonalSkills?: boolean;
}

export const buildContactLine = (contact: AtsContactInfo): string => {
  const parts: string[] = [];
  if (contact.city) parts.push(escapeHtml(contact.city));
  if (contact.phone) parts.push(`<a href="tel:${escapeHtml(contact.phone)}">${escapeHtml(contact.phone)}</a>`);
  if (contact.email) parts.push(`<a href="mailto:${escapeHtml(contact.email)}">${escapeHtml(contact.email)}</a>`);
  if (contact.linkedin) parts.push(`<a href="${escapeHtml(contact.linkedin)}">${escapeHtml(contact.linkedin)}</a>`);
  if (contact.github) parts.push(`<a href="${escapeHtml(contact.github)}">${escapeHtml(contact.github)}</a>`);
  if (contact.website) parts.push(`<a href="${escapeHtml(contact.website)}">${escapeHtml(contact.website)}</a>`);
  return parts.join(' &middot; ');
};

const LANGUAGE_LEVELS = ['basic', 'intermediate', 'advanced', 'expert'];

/** `English (Advanced)`: a known level in the CV language, a legacy free-text level as stored, no level → the language alone. */
export const languageLine = ({ language, level }: Language, lang: SupportedLang): string => {
  const label = LANGUAGE_LEVELS.includes(level) ? t(`cv.languageLevels.${level}`, lang) : level;
  return label ? `${language} (${label})` : language;
};

/** Main and familiar skill names, plus the professional skills not already picked as one of them — the rows the frontend CV layout prints. */
export const splitSkills = ({ mainSkills = [], familiarSkills = [], professionalSkills = [] }: GeneralInformationData) => {
  const main = mainSkills.map((s) => s.name);
  const familiar = familiarSkills.map((s) => s.name);
  const picked = new Set([...main, ...familiar]);
  return { main, familiar, professional: professionalSkills.filter((s) => !picked.has(s.name)) };
};

const buildSkillsSection = ({
  generalInformation,
  lang,
  includePersonalSkills,
}: {
  generalInformation: GeneralInformationData;
  lang: SupportedLang;
  includePersonalSkills: boolean;
}): AtsSection | null => {
  const { professionalSkillsGroup = [], personalSkills = [] } = generalInformation;
  const { main, familiar, professional: professionalSkills } = splitSkills(generalInformation);
  if (!main.length && !familiar.length && !professionalSkills.length && !(includePersonalSkills && personalSkills.length)) return null;

  const lines: string[] = [];
  const otherLabel = t('cv.otherSkillsGroup', lang);
  if (main.length) lines.push(`<li>${t('cv.mainSkills', lang)}: ${main.map(escapeHtml).join(', ')}</li>`);
  if (familiar.length) lines.push(`<li>${t('cv.familiarSkills', lang)}: ${familiar.map(escapeHtml).join(', ')}</li>`);

  if (professionalSkillsGroup.length) {
    for (const group of professionalSkillsGroup) {
      const groupSkills = professionalSkills.filter((s) => s.group === group);
      if (groupSkills.length) lines.push(`<li>${escapeHtml(group)}: ${groupSkills.map((s) => escapeHtml(s.name)).join(', ')}</li>`);
    }
    const ungrouped = professionalSkills.filter((s) => !s.group || !professionalSkillsGroup.includes(s.group));
    if (ungrouped.length) lines.push(`<li>${otherLabel}: ${ungrouped.map((s) => escapeHtml(s.name)).join(', ')}</li>`);
  } else if (professionalSkills.length) {
    lines.push(`<li>${otherLabel}: ${professionalSkills.map((s: Skill) => escapeHtml(s.name)).join(', ')}</li>`);
  }

  if (includePersonalSkills && personalSkills.length) {
    lines.push(`<li>${t('cv.personalSkills', lang)}: ${personalSkills.map((s: Skill) => escapeHtml(s.name)).join(', ')}</li>`);
  }

  return { id: 'skills', heading: t('cv.skills', lang), bodyHtml: `<ul>${lines.join('')}</ul>` };
};

const buildExperienceSection = (list: ExperienceData[], lang: SupportedLang): { section: AtsSection | null; startDates: number[] } => {
  if (!list.length) return { section: null, startDates: [] };

  const sorted = [...list].sort((a, b) => b.startDate - a.startDate);
  const entries = sorted
    .map((e) => {
      const range = formatDateRange({ startDate: e.startDate, endDate: e.endDate, isCurrent: e.isCurrent, lang });
      const stack = e.skills && e.skills.length ? `<p class="entry-stack">${t('cv.stackLabel', lang)}: ${e.skills.map(escapeHtml).join(', ')}</p>` : '';
      return `
        <div class="entry">
          <p class="entry-title">${
            e.isCareerBreak
              ? `${t('cv.careerBreak', lang)} — ${t(`cv.careerBreakTypes.${e.careerBreakType ?? ''}`, lang)}`
              : `${escapeHtml(e.position)} — ${escapeHtml(e.company)}`
          }</p>
          <p class="entry-meta">${range}</p>
          <div class="entry-body">${sanitizeDescription(e.description)}</div>
          ${stack}
        </div>`;
    })
    .join('');

  return {
    section: { id: 'experience', heading: t('cv.experience', lang), bodyHtml: entries },
    startDates: sorted.map((e) => e.startDate),
  };
};

const buildProjectsSection = (list: ProjectData[], lang: SupportedLang): AtsSection | null => {
  if (!list.length) return null;
  const entries = list
    .map((p) => {
      const range = formatDateRange({ startDate: p.startDate, endDate: p.endDate, isCurrent: p.isWorking, lang });
      const stack = p.technology && p.technology.length ? `<p class="entry-stack">${t('cv.stackLabel', lang)}: ${p.technology.map(escapeHtml).join(', ')}</p>` : '';
      return `
        <div class="entry">
          <p class="entry-title">${escapeHtml(p.name)}${p.position ? ` — ${escapeHtml(p.position)}` : ''}</p>
          <p class="entry-meta">${range}</p>
          <div class="entry-body">${sanitizeDescription(p.description)}</div>
          ${stack}
        </div>`;
    })
    .join('');
  return { id: 'projects', heading: t('cv.projects', lang), bodyHtml: entries };
};

const buildEducationSection = (list: EducationData[], lang: SupportedLang): AtsSection | null => {
  if (!list.length) return null;
  const entries = list
    .map((e) => {
      const range = formatDateRange({ startDate: e.startDate, endDate: e.endDate, isCurrent: e.isCurrent, lang });
      return `
        <div class="entry">
          <p class="entry-title">${escapeHtml(e.major)} — ${escapeHtml(e.school)}</p>
          <p class="entry-meta">${range}</p>
          <div class="entry-body">${sanitizeDescription(e.description)}</div>
        </div>`;
    })
    .join('');
  return { id: 'education', heading: t('cv.education', lang), bodyHtml: entries };
};

const buildCertificatesSection = (list: Certificate[], lang: SupportedLang): AtsSection | null => {
  if (!list.length) return null;
  const entries = list
    .map((c) => {
      const range = formatDateRange({ startDate: c.startDate, endDate: c.isNoExpiration ? null : c.endDate, isCurrent: c.isNoExpiration, lang });
      return `
        <div class="entry">
          <p class="entry-title">${escapeHtml(c.name)} — ${escapeHtml(c.organization)}</p>
          <p class="entry-meta">${range}</p>
          <div class="entry-body">${sanitizeDescription(c.description)}</div>
        </div>`;
    })
    .join('');
  return { id: 'certifications', heading: t('cv.certifications', lang), bodyHtml: entries };
};

const buildAwardsSection = (list: Award[], lang: SupportedLang): AtsSection | null => {
  if (!list.length) return null;
  const entries = list
    .map((a) => {
      const range = formatMonthYear(a.issueDate);
      return `
        <div class="entry">
          <p class="entry-title">${escapeHtml(a.name)} — ${escapeHtml(a.organization)}</p>
          <p class="entry-meta">${range}</p>
          <div class="entry-body">${sanitizeDescription(a.description)}</div>
        </div>`;
    })
    .join('');
  return { id: 'awards', heading: t('cv.awards', lang), bodyHtml: entries };
};

const buildLanguagesSection = (list: Language[], lang: SupportedLang): AtsSection | null => {
  if (!list.length) return null;
  const items = list.map((l) => `<li>${escapeHtml(languageLine(l, lang))}</li>`).join('');
  return { id: 'languages', heading: t('cv.languages', lang), bodyHtml: `<ul>${items}</ul>` };
};

export const buildAtsContent = ({
  RECORD = {},
  lang = 'vi',
  options = {},
}: {
  RECORD?: AggregatedCandidateData;
  lang?: SupportedLang;
  options?: AtsContentOptions;
}): AtsContent => {
  const { includePersonalSkills = false } = options;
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
    certificates = [],
    awards = [],
  } = RECORD;

  const generalInformation: GeneralInformationData = Array.isArray(generalInformationRaw) ? generalInformationRaw[0] || {} : generalInformationRaw || {};
  const { github = '', linkedin = '', website = '' } = socialMedia;

  const contact: AtsContactInfo = {
    ...(address ? { city: address } : {}),
    ...(phone ? { phone } : {}),
    ...(email ? { email } : {}),
    ...(linkedin ? { linkedin } : {}),
    ...(github ? { github } : {}),
    ...(website ? { website } : {}),
  };

  const sections: AtsSection[] = [];
  const skillsSection = buildSkillsSection({ generalInformation, lang, includePersonalSkills });
  if (skillsSection) sections.push(skillsSection);

  const { section: experienceSection, startDates } = buildExperienceSection(experiences, lang);
  if (experienceSection) sections.push(experienceSection);

  const projectsSection = buildProjectsSection(projects, lang);
  if (projectsSection) sections.push(projectsSection);

  const educationSection = buildEducationSection(educations, lang);
  if (educationSection) sections.push(educationSection);

  const certificatesSection = buildCertificatesSection(certificates, lang);
  if (certificatesSection) sections.push(certificatesSection);

  const awardsSection = buildAwardsSection(awards, lang);
  if (awardsSection) sections.push(awardsSection);

  const languagesSection = buildLanguagesSection(generalInformation.foreignLanguages || [], lang);
  if (languagesSection) sections.push(languagesSection);

  const keywords = (generalInformation.professionalSkills || []).slice(0, 15).map((s) => s.name);

  return {
    email: email || 'resume',
    fullName: `${firstName} ${lastName}`.trim(),
    headline: generalInformation.career || '',
    contact,
    summary: introduction || '',
    sections,
    experienceStartDates: startDates,
    keywords,
  };
};

export const renderAtsHtml = (content: AtsContent, lang: SupportedLang = 'vi'): string => {
  const sectionsHtml = content.sections
    .map((section) => `<section class="section"><h2 class="heading">${escapeHtml(section.heading)}</h2>${section.bodyHtml}</section>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(content.fullName)} CV</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: ${FONT_FALLBACK_STACK};
    font-size: 10.5pt;
    line-height: 1.4;
    color: #000;
    margin: 0;
  }
  h1, h2, p, ul, ol, li { margin: 0 0 6pt 0; padding: 0; letter-spacing: normal; }
  .name { font-size: 20pt; font-weight: bold; }
  .headline { font-size: 12pt; margin-top: 2pt; }
  .contact { font-size: 10pt; margin-top: 4pt; }
  .summary { margin-top: 10pt; }
  .section { margin-top: 12pt; }
  .heading { font-size: 12pt; font-weight: bold; text-transform: uppercase; border-bottom: 1pt solid #000; padding-bottom: 2pt; }
  .entry { margin-bottom: 8pt; break-inside: avoid; }
  .entry-title { font-weight: bold; break-after: avoid; }
  .entry-meta { font-style: italic; font-size: 10pt; break-after: avoid; }
  .entry-body p, .entry-body li { margin-bottom: 3pt; }
  .entry-stack { font-size: 10pt; }
  ul, ol { padding-left: 16pt; }
  a { color: #000; text-decoration: underline; }
</style>
</head>
<body>
  <h1 class="name">${escapeHtml(content.fullName)}</h1>
  ${content.headline ? `<p class="headline">${escapeHtml(content.headline)}</p>` : ''}
  <p class="contact">${buildContactLine(content.contact)}</p>
  ${content.summary ? `<section class="section"><h2 class="heading">${escapeHtml(t('cv.summary', lang))}</h2><div class="summary">${sanitizeDescription(content.summary)}</div></section>` : ''}
  ${sectionsHtml}
</body>
</html>`;
};

export const pageRenderAts = ({
  RECORD,
  lang = 'vi',
  options = {},
}: {
  RECORD: AggregatedCandidateData;
  lang?: SupportedLang;
  options?: AtsContentOptions | undefined;
}): { email: string; html: string; content: AtsContent } => {
  const content = buildAtsContent({ RECORD, lang, options });
  const html = renderAtsHtml(content, lang);
  return { email: content.email, html, content };
};

export const slugifyFilename = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    // NFD doesn't decompose đ/Đ (a distinct letter, not d + a mark)
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'CV';

/**
 * Attachment filename for every CV download: the candidate's own `cvFileName`
 * when set, else `<fullName>_<headline>_CV` — names only, never the email —
 * plus a `_VI`/`_EN` suffix so both languages don't download under one name.
 * Always slugified, so the value is safe inside a quoted `Content-Disposition`.
 */
export const cvFilename = ({ cvFileName = '', content, lang }: { cvFileName?: string | undefined; content: Pick<AtsContent, 'fullName' | 'headline'>; lang: SupportedLang }, ext: 'pdf' | 'docx' = 'pdf'): string => {
  const base = cvFileName.trim() ? slugifyFilename(cvFileName) : `${slugifyFilename(content.fullName)}_${slugifyFilename(content.headline || 'CV')}_CV`;
  // A name the candidate already suffixed must not become `..._VI_VI`.
  return `${/_(vi|en)$/i.test(base) ? base : `${base}_${lang.toUpperCase()}`}.${ext}`;
};

export interface CreateCVAtsOptions {
  lang?: SupportedLang;
  pageFormat?: 'A4' | 'Letter';
  contentOptions?: AtsContentOptions;
}

/**
 * Renders the ATS template to a PDF buffer with real metadata applied —
 * the shared core used both by the download endpoint (`createCVAts`,
 * below) and by `POST /api/v1/cv/ats-check` (`candidate_me/ats-check.ts`),
 * which needs the raw buffer (to extract text back out) rather than an
 * HTTP response.
 */
export const renderAtsPdfBuffer = async (data: AggregatedCandidateData, options: CreateCVAtsOptions = {}): Promise<{ buffer: Buffer; content: AtsContent }> => {
  const { lang = 'vi', pageFormat = 'A4' } = options;
  const { content, html } = pageRenderAts({ RECORD: data, lang, options: options.contentOptions });

  const buffer = await applyPdfMetadata(await printHtmlToPdf(html, { ...TAGGED_PDF_OPTIONS, format: pageFormat }), {
    title: `${content.fullName} - ${content.headline || 'CV'} CV`,
    author: content.fullName,
    subject: content.headline || 'CV',
    keywords: content.keywords,
    creator: 'Resume API',
    language: lang,
  });

  return { buffer, content };
};

/** ATS CV + cover letter: tagged, outlined, 15mm margins. */
export const TAGGED_PDF_OPTIONS: PDFOptions = { format: 'A4', margin: { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' }, tagged: true, outline: true };

/**
 * The one Puppeteer print path — classic/modern CV, ATS CV and cover letter.
 * Fonts: page.pdf() awaits `document.fonts.ready` — forced on, a caller can't print before fonts settle (pdf-export-standard.md rule 2).
 */
export const printHtmlToPdf = async (html: string, pdfOptions: PDFOptions): Promise<Buffer> => {
  // Optional pin for CI/Docker; unset → puppeteer's own bundled Chromium.
  const executablePath = process.env['PUPPETEER_EXECUTABLE_PATH'];
  const browser = await puppeteer.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    // --disable-dev-shm-usage: small /dev/shm hosts (Render free tier) crash Chromium otherwise.
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  // Close in `finally`, or each failed render leaks a Chromium process
  try {
    const page = await browser.newPage();
    await lockDownPage(page);
    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    // Buffer only, never written under public/ — express.static would serve it without auth.
    return Buffer.from(await page.pdf({ ...pdfOptions, waitForFonts: true }));
  } finally {
    await browser.close().catch(() => undefined);
  }
};

/**
 * Renders the ATS PDF via Puppeteer and sends it — no disk persistence
 * unless `PERSIST_EXPORTED_PDF` is set (pdf-export-standard.md rule 10:
 * no PII in on-disk paths by default).
 */
export const createCVAts = async ({
  data,
  res,
  options = {},
}: {
  data: AggregatedCandidateData;
  res: Response;
  options?: CreateCVAtsOptions;
}): Promise<void> => {
  const { buffer, content } = await renderAtsPdfBuffer(data, options);

  if (process.env['PERSIST_EXPORTED_PDF']) {
    const fs = await import('fs');
    const path = await import('path');
    const dir = path.join(__dirname, '..', 'public', 'pdf');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${slugifyFilename(content.email)}-ats.pdf`), buffer);
  }

  res.setHeader('Content-Disposition', `attachment; filename="${cvFilename({ cvFileName: data.cvFileName, content, lang: options.lang ?? 'vi' })}"`);
  res.contentType('application/pdf');
  res.send(buffer);
};
