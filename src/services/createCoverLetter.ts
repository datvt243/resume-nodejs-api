/**
 * Cover letter export (`GET /api/v1/download-pdf?coverLetter=<id>`) — one
 * layout for PDF and DOCX, independent of the CV templates. Reuses the ATS
 * renderer's escaping, contact line and Puppeteer print, so the letter
 * holds the same pdf-export-standard.md invariants (no letter-spacing,
 * system fonts awaited, escaped free text, single column, real metadata,
 * nothing written to disk).
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import { Response } from 'express';
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx';
import { t, type SupportedLang } from '@/utils/i18n';
import { applyPdfMetadata } from '@/services/pdfMetadata';
import { buildContactLine, escapeHtml, FONT_FALLBACK_STACK, printHtmlToPdf, TAGGED_PDF_OPTIONS, slugifyFilename, type AtsContactInfo } from '@/services/createPDF.ats';

export interface CoverLetterData {
  fullName: string;
  contact: { email: string; phone: string; address: string; github: string; linkedin: string; website: string };
  /** `YYYY-MM-DD`, server clock. */
  date: string;
  /** From the linked, non-deleted application; null when there is none. */
  company: string | null;
  position: string | null;
  /** Plain text in the resolved language; line breaks are kept. */
  body: string;
}

const toAtsContact = ({ address, phone, email, linkedin, github, website }: CoverLetterData['contact']): AtsContactInfo => ({
  ...(address ? { city: address } : {}),
  ...(phone ? { phone } : {}),
  ...(email ? { email } : {}),
  ...(linkedin ? { linkedin } : {}),
  ...(github ? { github } : {}),
  ...(website ? { website } : {}),
});

/** The stored day date in the export language (e.g. `4 tháng 12, 2026` / `December 4, 2026`). */
const displayDate = (date: string, lang: SupportedLang): string =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === 'en' ? 'en-US' : 'vi-VN', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

const roleLine = ({ position, company }: CoverLetterData): string => [position, company].filter(Boolean).join(' – ');

/** Blank line → new paragraph, single newline → line break. */
const paragraphs = (body: string): string[][] =>
  body
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((block) => block.split('\n'))
    .filter((lines) => lines.some((line) => line.trim()));

export const renderCoverLetterHtml = (data: CoverLetterData, lang: SupportedLang = 'vi'): string => {
  const role = roleLine(data);
  const bodyHtml = paragraphs(data.body)
    .map((lines) => `<p>${lines.map(escapeHtml).join('<br />')}</p>`)
    .join('');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(`${data.fullName} - ${t('coverLetter.documentTitle', lang)}`)}</title>
<style>
  body { font-family: ${FONT_FALLBACK_STACK}; font-size: 11pt; line-height: 1.5; color: #000; margin: 0; }
  h1, p { margin: 0 0 8pt 0; padding: 0; letter-spacing: normal; }
  .name { font-size: 18pt; font-weight: bold; }
  .contact { font-size: 10pt; }
  .date, .role { margin-top: 12pt; }
  .body { margin-top: 16pt; }
  a { color: #000; text-decoration: underline; }
</style>
</head>
<body>
  <h1 class="name">${escapeHtml(data.fullName)}</h1>
  <p class="contact">${buildContactLine(toAtsContact(data.contact))}</p>
  <p class="date">${escapeHtml(displayDate(data.date, lang))}</p>
  ${role ? `<p class="role">${escapeHtml(role)}</p>` : ''}
  <div class="body">${bodyHtml}</div>
</body>
</html>`;
};

export const renderCoverLetterDocx = (data: CoverLetterData, lang: SupportedLang = 'vi'): Document => {
  const { address, phone, email, linkedin, github, website } = data.contact;
  const contactLine = [address, phone, email, linkedin, github, website].filter(Boolean).join(' · ');
  const role = roleLine(data);
  const children: Paragraph[] = [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: data.fullName, bold: true })] })];
  if (contactLine) children.push(new Paragraph({ text: contactLine }));
  children.push(new Paragraph({ text: displayDate(data.date, lang), spacing: { before: 240 } }));
  if (role) children.push(new Paragraph({ text: role, spacing: { before: 240 } }));
  for (const lines of paragraphs(data.body)) {
    children.push(new Paragraph({ spacing: { before: 200 }, children: lines.map((text, i) => new TextRun({ text, ...(i > 0 ? { break: 1 } : {}) })) }));
  }
  return new Document({ sections: [{ children }] });
};

/** `<fullName>_Cover_Letter_<VI|EN>.<ext>` — names only, never the email. */
export const coverLetterFilename = (data: CoverLetterData, lang: SupportedLang, ext: 'pdf' | 'docx'): string =>
  `${data.fullName.trim() ? `${slugifyFilename(data.fullName)}_` : ''}Cover_Letter_${lang.toUpperCase()}.${ext}`;

/** Streams the letter as `.docx` or PDF; the PDF is never written to disk. */
export const createCoverLetterExport = async ({ data, res, lang, format }: { data: CoverLetterData; res: Response; lang: SupportedLang; format: 'pdf' | 'docx' }) => {
  if (format === 'docx') {
    const buffer = await Packer.toBuffer(renderCoverLetterDocx(data, lang));
    res.setHeader('Content-Disposition', `attachment; filename="${coverLetterFilename(data, lang, 'docx')}"`);
    res.contentType('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.send(buffer);
    return;
  }

  const buffer = await applyPdfMetadata(await printHtmlToPdf(renderCoverLetterHtml(data, lang), TAGGED_PDF_OPTIONS), {
    title: `${data.fullName} - ${t('coverLetter.documentTitle', lang)}`,
    author: data.fullName,
    subject: roleLine(data) || t('coverLetter.documentTitle', lang),
    keywords: [],
    creator: 'Resume API',
    language: lang,
  });
  res.setHeader('Content-Disposition', `attachment; filename="${coverLetterFilename(data, lang, 'pdf')}"`);
  res.contentType('application/pdf');
  res.send(buffer);
};
