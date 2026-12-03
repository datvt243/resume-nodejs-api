import { coverLetterFilename, renderCoverLetterHtml } from '@/services/createCoverLetter';
import type { CoverLetterData } from '@/services/createCoverLetter';

const data: CoverLetterData = {
  fullName: 'Võ Tấn Đạt',
  contact: { email: 'dat@example.com', phone: '', address: 'HCM', github: '', linkedin: '', website: '' },
  date: '2026-09-04',
  company: 'Acme',
  position: 'Backend',
  body: 'Line one\nline two\n\n<script>alert(1)</script>',
};

describe('renderCoverLetterHtml', () => {
  it('follows ?lang= for <html lang>, <title> and the date', () => {
    const vi = renderCoverLetterHtml(data, 'vi');
    expect(vi).toContain('<html lang="vi">');
    expect(vi).toContain('<title>Võ Tấn Đạt - Thư xin việc</title>');
    const en = renderCoverLetterHtml(data, 'en');
    expect(en).toContain('<html lang="en">');
    expect(en).toContain('<title>Võ Tấn Đạt - Cover Letter</title>');
    expect(en).toContain('September 4, 2026');
  });

  it('escapes the body, keeps line/paragraph breaks, and leaves out empty contact fields', () => {
    const html = renderCoverLetterHtml(data, 'vi');
    expect(html).toContain('<p>Line one<br />line two</p><p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('tel:');
    expect(html.match(/letter-spacing:[^;]*/g)).toEqual(['letter-spacing: normal']);
  });

  it('omits the company/position line without a linked application', () => {
    expect(renderCoverLetterHtml({ ...data, company: null, position: null })).not.toContain('class="role"');
    expect(renderCoverLetterHtml(data)).toContain('<p class="role">Backend – Acme</p>');
  });
});

describe('coverLetterFilename', () => {
  it('slugifies the name, never uses the email', () => {
    expect(coverLetterFilename(data, 'en', 'pdf')).toBe('Vo_Tan_Dat_Cover_Letter_EN.pdf');
    expect(coverLetterFilename(data, 'vi', 'docx')).toBe('Vo_Tan_Dat_Cover_Letter_VI.docx');
    expect(coverLetterFilename({ ...data, fullName: '' }, 'vi', 'pdf')).toBe('Cover_Letter_VI.pdf');
  });
});
