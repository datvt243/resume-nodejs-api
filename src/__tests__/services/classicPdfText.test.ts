/**
 * The classic PDF's name, headings and item titles must extract as whole words,
 * not letter-spaced tokens (`N G U Y Ễ N`) — pdf-export-standard rule 1.
 * Skipped when `CI_NO_CHROME` is set, like `atsPdfIntegration.test.ts`.
 */
import { renderPdfBuffer } from '@/services/createPDF';
import { extractPdfText } from '@/services/atsExtract';
import type { AggregatedCandidateData } from '@/types/candidate.type';

const describeChrome = process.env['CI_NO_CHROME'] ? describe.skip : describe;

/**
 * shortcut: pdf-parse 1.x throws ("bad XRef entry") on valid PDFs for ~0.4s after Puppeteer
 * runs in the same process, so retry briefly; drop once pdf-parse is replaced or fixed.
 */
const extractWithRetry = async (pdf: Buffer, attempts = 15): Promise<string> => {
  try {
    return (await extractPdfText(pdf)).text;
  } catch (err) {
    if (attempts <= 1) throw err;
    await new Promise((resolve) => setTimeout(resolve, 200));
    return extractWithRetry(pdf, attempts - 1);
  }
};

const data: AggregatedCandidateData = {
  email: 'nguyen@example.com',
  firstName: 'Văn',
  lastName: 'Nguyễn',
  experiences: [
    {
      company: 'Acme',
      position: 'Frontend Developer',
      startDate: 0,
      endDate: 0,
      isCurrent: false,
      description: '<p>Shipped</p>',
    },
  ],
};

describeChrome('classic PDF text extraction', () => {
  it('extracts the name, headings and item titles unspaced', async () => {
    const text = await extractWithRetry(await renderPdfBuffer(data, 'en'));
    const upper = text.toUpperCase();

    expect(upper).toContain('VĂN NGUYỄN');
    expect(upper).toContain('FRONTEND DEVELOPER');
    expect(upper).toContain('EXPERIENCE');
    expect(text).not.toMatch(/N G U Y/);
  }, 30000);
});
