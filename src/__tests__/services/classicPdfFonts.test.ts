/**
 * Real-Chrome checks on the classic/modern PDFs, sharing one render each so the suite
 * launches no extra Chromium:
 * - Barlow is embedded (regular and bold, Vietnamese glyphs included) instead of
 *   falling back to Arial; font names are read from the PDF's `/BaseFont` entries.
 * - Candidate-written HTML neither loads anything nor hangs the render; a local
 *   listener stands in for an internal address.
 * Skipped when `CI_NO_CHROME` is set, like `atsPdfIntegration.test.ts`.
 */
import http from 'http';
import type { AddressInfo } from 'net';
import { createCV, renderPdfBuffer } from '@/services/createPDF';
import type { AggregatedCandidateData } from '@/types/candidate.type';

const describeChrome = process.env['CI_NO_CHROME'] ? describe.skip : describe;

const baseFonts = (pdf: Buffer) => [...new Set(pdf.toString('latin1').match(/\/BaseFont\s*\/[\w+-]+/g) ?? [])];

describeChrome('classic/modern PDF export (#542, #543)', () => {
  const hits: string[] = [];
  const server = http.createServer((req, res) => {
    hits.push(req.url ?? '');
    res.end('x');
  });
  let data: AggregatedCandidateData;

  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    data = {
      email: 'nguyen@example.com',
      firstName: 'Ễ',
      lastName: 'Nguyễn',
      address: `<link rel=stylesheet href=${base}/address>`,
      introduction: `<img src=${base}/intro onerror="fetch('${base}/onerror')">`,
      experiences: [
        {
          company: `<img src=${base}/company>`,
          position: `<script>fetch('${base}/title')</script>`,
          startDate: 0,
          endDate: 0,
          isCurrent: false,
          description: `<p>Shipped</p><img src=${base}/desc><script>fetch('${base}/script');while(true){}</script>`,
        },
      ],
    };
  });

  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));
  beforeEach(() => (hits.length = 0));

  const createCvBuffer = async (theme: 'classic' | 'modern') => {
    let sent: Buffer | undefined;
    const res = { setHeader: jest.fn(), contentType: jest.fn(), send: (body: Buffer) => (sent = body) };
    await createCV(data, res as never, { theme });
    return Buffer.from(sent ?? '');
  };

  // The escaped text itself is asserted on the HTML in createPDF.test.ts: pdf-parse 1.x
  // keeps global state that intermittently fails a later parse in the same jest worker.
  it.each([
    ['createCV classic', () => createCvBuffer('classic')],
    ['createCV modern', () => createCvBuffer('modern')],
    ['renderPdfBuffer', () => renderPdfBuffer(data)],
  ])('%s prints Barlow regular + bold, no Arial, and requests nothing', async (_name, render) => {
    const fonts = baseFonts(await render());

    expect(hits).toEqual([]);
    expect(fonts).toEqual(expect.arrayContaining([expect.stringMatching(/\+Barlow-Regular$/), expect.stringMatching(/\+Barlow-Bold$/)]));
    expect(fonts.join(' ')).not.toMatch(/Arial/);
  }, 30000);
});
