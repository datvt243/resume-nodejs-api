/**
 * Real-Chrome check (#543) that the classic/modern PDFs embed Barlow — regular and
 * bold, Vietnamese glyphs included — instead of falling back to Arial. Font names
 * are read from the PDF's `/BaseFont` entries. Skipped when `CI_NO_CHROME` is set,
 * like `atsPdfIntegration.test.ts`.
 */
import { createCV, renderPdfBuffer } from '@/services/createPDF';
import type { AggregatedCandidateData } from '@/types/candidate.type';

const describeChrome = process.env['CI_NO_CHROME'] ? describe.skip : describe;

const DATA: AggregatedCandidateData = { email: 'nguyen@example.com', firstName: 'Ễ', lastName: 'Nguyễn' };

const baseFonts = (pdf: Buffer) => [...new Set(pdf.toString('latin1').match(/\/BaseFont\s*\/[\w+-]+/g) ?? [])];

const createCvBuffer = async (theme: 'classic' | 'modern') => {
  let sent: Buffer | undefined;
  const res = { setHeader: jest.fn(), contentType: jest.fn(), send: (body: Buffer) => (sent = body) };
  await createCV(DATA, res as never, { theme });
  return Buffer.from(sent ?? '');
};

describeChrome('PDF export embeds Barlow (#543)', () => {
  it.each([
    ['createCV classic', () => createCvBuffer('classic')],
    ['createCV modern', () => createCvBuffer('modern')],
    ['renderPdfBuffer', () => renderPdfBuffer(DATA)],
  ])('%s prints Barlow regular + bold, no Arial', async (_name, render) => {
    const fonts = baseFonts(await render());

    expect(fonts).toEqual(expect.arrayContaining([expect.stringMatching(/\+Barlow-Regular$/), expect.stringMatching(/\+Barlow-Bold$/)]));
    expect(fonts.join(' ')).not.toMatch(/Arial/);
  }, 30000);
});
