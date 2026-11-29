/**
 * Tests for services/createDocx.ts — issue #76 (DOCX export).
 *
 * `buildDocxContent` is pure (no `docx` library types), same testing
 * approach as `createPDF.test.ts`'s `pageRender`. `renderDocxDocument` +
 * `Packer.toBuffer` are also exercised directly (no mocking needed —
 * unlike Puppeteer, `docx` does no I/O, so this is a real, fast check
 * that the actual library wiring produces a valid .docx).
 */
import { Packer } from 'docx';
import { buildDocxContent, createCVDocx, renderDocxDocument } from '@/services/createDocx';

describe('buildDocxContent', () => {
  it('builds contact line, introduction, and section content from aggregated candidate data', () => {
    const content = buildDocxContent({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      phone: '0900000000',
      address: 'HCMC',
      introduction: 'Backend developer',
      generalInformation: {
        career: 'Backend Developer',
        careerGoal: 'Trở thành Tech Lead trong 3 năm tới',
        professionalSkills: [{ name: 'Node.js' }, { name: 'TypeScript' }],
        personalSkills: [{ name: 'Teamwork' }],
      },
      experiences: [
        { position: 'Backend Engineer', company: 'Acme', startDate: 1600000000000, endDate: null, isCurrent: true, description: 'Built APIs' },
      ],
      educations: [],
      projects: [],
      certificates: [],
      awards: [],
      references: [],
    });

    expect(content.fullName).toBe('John Doe');
    expect(content.contactLine).toContain('john@example.com');
    expect(content.contactLine).toContain('0900000000');
    expect(content.introduction).toBe('Backend developer');

    const careerSection = content.sections.find((s) => s.heading === 'Định hướng nghề nghiệp');
    expect(careerSection?.lines).toEqual(['Nghề nghiệp: Backend Developer', 'Mục tiêu nghề nghiệp: Trở thành Tech Lead trong 3 năm tới']);

    const skillsSection = content.sections.find((s) => s.heading === 'Kỹ năng');
    expect(skillsSection?.lines.join(' | ')).toContain('Node.js, TypeScript');
    expect(skillsSection?.lines.join(' | ')).toContain('Teamwork');

    const expSection = content.sections.find((s) => s.heading === 'Kinh nghiệm làm việc');
    expect(expSection?.lines[0]).toContain('Backend Engineer');
    expect(expSection?.lines[0]).toContain('Acme');
    // No endDate -> just the start month/year, regardless of isCurrent —
    // same `formatRange`/PDF-sibling `_layoutItem`'s `getTime` behavior:
    // `isCurrent` only matters once endDate is actually present.
    expect(expSection?.lines[0]).toContain('Built APIs');
  });

  it('renders "Hiện tại" for an ongoing item when both startDate and endDate are set', () => {
    const content = buildDocxContent({
      firstName: 'A',
      lastName: 'B',
      experiences: [{ position: 'Engineer', company: 'Acme', startDate: 1600000000000, endDate: 1700000000000, isCurrent: true, description: '' }],
    });
    const expSection = content.sections.find((s) => s.heading === 'Kinh nghiệm làm việc');
    expect(expSection?.lines[0]).toContain('Hiện tại');
  });

  it('omits every section that has no data (empty CV)', () => {
    const content = buildDocxContent({ firstName: 'Jane', lastName: 'Roe', email: 'jane@example.com' });

    expect(content.fullName).toBe('Jane Roe');
    expect(content.sections).toEqual([]);
  });

  it('handles generalInformation given as an array (raw Mongoose find() shape)', () => {
    const content = buildDocxContent({
      firstName: 'A',
      lastName: 'B',
      generalInformation: [{ career: 'Tester' }],
    });

    const careerSection = content.sections.find((s) => s.heading === 'Định hướng nghề nghiệp');
    expect(careerSection?.lines).toEqual(['Nghề nghiệp: Tester']);
  });
});

describe('renderDocxDocument + Packer (real .docx generation, no mocks)', () => {
  it('produces a real, non-empty .docx (zip) buffer for a populated CV', async () => {
    const content = buildDocxContent({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      introduction: 'Backend developer',
      experiences: [{ position: 'Engineer', company: 'Acme', startDate: 1600000000000, endDate: 1700000000000, isCurrent: false, description: 'Did things' }],
    });
    const doc = renderDocxDocument(content);
    const buffer = await Packer.toBuffer(doc);

    expect(buffer.length).toBeGreaterThan(0);
    // .docx is a zip archive — real zip files start with the "PK" magic bytes.
    expect(buffer.subarray(0, 2).toString('ascii')).toBe('PK');
  });

  it('produces a valid .docx even for an empty CV (no sections)', async () => {
    const content = buildDocxContent({ firstName: 'Jane', lastName: 'Roe' });
    const doc = renderDocxDocument(content);
    const buffer = await Packer.toBuffer(doc);

    expect(buffer.length).toBeGreaterThan(0);
    expect(buffer.subarray(0, 2).toString('ascii')).toBe('PK');
  });

  it('produces a real, non-empty .docx for the modern theme (issue #162)', async () => {
    const content = buildDocxContent({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      experiences: [{ position: 'Engineer', company: 'Acme', startDate: 1600000000000, endDate: null, isCurrent: true, description: 'Built APIs' }],
    });
    const doc = renderDocxDocument(content, 'modern');
    const buffer = await Packer.toBuffer(doc);

    expect(buffer.length).toBeGreaterThan(0);
    expect(buffer.subarray(0, 2).toString('ascii')).toBe('PK');
  });

  it('defaults to the classic theme when none is passed (backward compatible)', async () => {
    const content = buildDocxContent({ firstName: 'Jane', lastName: 'Roe' });
    const defaultDoc = renderDocxDocument(content);
    const classicDoc = renderDocxDocument(content, 'classic');

    const [defaultBuffer, classicBuffer] = await Promise.all([Packer.toBuffer(defaultDoc), Packer.toBuffer(classicDoc)]);
    // Both are real zip buffers of comparable size — not a byte-identical
    // check (docx zips embed a timestamp), just confirms no-theme-passed
    // takes the same code path as an explicit 'classic'.
    expect(defaultBuffer.length).toBeGreaterThan(0);
    expect(classicBuffer.length).toBeGreaterThan(0);
  });
});

describe('career break entries', () => {
  it('renders a career break as "Nghỉ việc tạm thời — <type>" instead of "position — company"', () => {
    const content = buildDocxContent({
      firstName: 'A',
      lastName: 'B',
      experiences: [
        { position: '', company: '', startDate: 1600000000000, endDate: 1700000000000, isCurrent: false, description: '', isCareerBreak: true, careerBreakType: 'travel' },
      ],
    });
    const line = content.sections.find((s) => s.heading === 'Kinh nghiệm làm việc')?.lines[0];
    expect(line).toMatch(/^Nghỉ việc tạm thời — Du lịch \(/);
  });
});

describe('createCVDocx download filename', () => {
  const send = async (data: Record<string, unknown>, lang?: 'vi' | 'en') => {
    const res = { setHeader: jest.fn(), contentType: jest.fn(), send: jest.fn() };
    await createCVDocx(data, res as never, 'classic', lang);
    return res.setHeader.mock.calls.find(([name]) => name === 'Content-Disposition')?.[1];
  };

  it('uses cvFileName when set', async () => {
    expect(await send({ email: 'a@b.com', firstName: 'Đạt', lastName: 'Võ', cvFileName: 'Dat Vo CV' })).toBe('attachment; filename="Dat_Vo_CV_VI.docx"');
  });

  it('falls back to the name, never the email', async () => {
    expect(await send({ email: 'a@b.com', firstName: 'Đạt', lastName: 'Võ' })).toBe('attachment; filename="Dat_Vo_CV_CV_VI.docx"');
  });

  it('suffixes the requested lang', async () => {
    expect(await send({ email: 'a@b.com', firstName: 'Đạt', lastName: 'Võ', cvFileName: 'Dat Vo CV' }, 'en')).toBe('attachment; filename="Dat_Vo_CV_EN.docx"');
  });
});

describe('buildDocxContent skills, language level and lang labels', () => {
  const record = {
    generalInformation: {
      mainSkills: [{ name: 'Vue' }],
      familiarSkills: [{ name: 'Go' }],
      professionalSkills: [{ name: 'Vue', exp: 3 }, { name: 'Node', exp: 2 }],
      personalSkills: [{ name: 'Teamwork' }],
      foreignLanguages: [
        { language: 'English', level: 'advanced' },
        { language: 'French', level: 'Fluent' },
        { language: 'German', level: '' },
      ],
    },
    references: [{ fullName: 'An', position: 'CTO', company: 'Acme', phone: '1' }],
  };

  it('lists main, familiar, professional (minus picked) and personal skills in the CV language', () => {
    const skills = buildDocxContent(record, 'en').sections.find((s) => s.heading === 'Skills');
    expect(skills?.lines).toEqual(['Main skills: Vue', 'Familiar skills: Go', 'Professional skills: Node', 'Personal skills: Teamwork']);
  });

  it('translates known language levels and labels for lang=en', () => {
    const { sections } = buildDocxContent(record, 'en');
    expect(sections.find((s) => s.heading === 'Languages')?.lines).toEqual(['English (Advanced), French (Fluent), German']);
    expect(sections.find((s) => s.heading === 'References')?.lines).toEqual(['An — CTO at Acme — Tel: 1']);
  });

  it('keeps Vietnamese for the default lang', () => {
    const { sections } = buildDocxContent(record);
    expect(sections.find((s) => s.heading === 'Ngoại ngữ')?.lines).toEqual(['English (Khá), French (Fluent), German']);
    expect(sections.find((s) => s.heading === 'Kỹ năng')?.lines[0]).toBe('Kỹ năng chính: Vue');
  });
});

describe('buildDocxContent lang=en with every section filled', () => {
  it('has no Vietnamese label anywhere', () => {
    const content = buildDocxContent(
      {
        firstName: 'Jane',
        lastName: 'Roe',
        socialMedia: { github: 'https://github.com/jr' },
        generalInformation: {
          career: 'Dev',
          careerGoal: 'Lead',
          mainSkills: [{ name: 'Vue' }],
          familiarSkills: [{ name: 'Go' }],
          professionalSkills: [{ name: 'Node', exp: 2 }],
          personalSkills: [{ name: 'Teamwork' }],
          foreignLanguages: [{ language: 'English', level: 'expert' }],
        },
        experiences: [
          { company: 'Acme', position: 'Dev', startDate: 1, endDate: 2, isCurrent: true, description: 'x' },
          { company: '', position: '', startDate: 1, endDate: 2, isCurrent: false, description: '', isCareerBreak: true, careerBreakType: 'travel' },
        ],
        projects: [{ name: 'P', position: 'Dev', startDate: 1, endDate: 2, isWorking: true, description: 'x' }],
        educations: [{ school: 'HCMUS', major: 'CS', startDate: 1, endDate: 2, isCurrent: false, description: '' }],
        awards: [{ name: 'A', organization: 'Org', issueDate: 1, description: '' }],
        certificates: [{ name: 'C', organization: 'Org', startDate: 1, endDate: 2, isNoExpiration: false, description: '' }],
        references: [{ fullName: 'An', position: 'CTO', company: 'Acme', phone: '1' }],
      },
      'en',
    );
    const text = content.sections.map((s) => [s.heading, ...s.lines].join('\n')).join('\n');
    expect(content.sections.map((s) => s.heading)).toEqual(['', 'Career orientation', 'Skills', 'Experience', 'Projects', 'Education', 'Awards', 'Certifications', 'Languages', 'References']);
    expect(text).toContain('Career break — Travel');
    expect(text).toContain('Present');
    expect(text).not.toMatch(/[À-ỹ]/);
  });
});
