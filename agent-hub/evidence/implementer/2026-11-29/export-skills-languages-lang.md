# 2026-11-29 - export-skills-languages-lang (plan + diff)
Worker: implementer · Node: `export-skills-languages-lang` · Issue: #503 · Branch: `fix/503-pdf-docx-export` (cut from `staging` @ f35ad06) · Status: sealed_pending_verifier

## Hub bytes before: 101491
## Feature doc: doctrine/features/cv-export.md
Bug fix touching a documented feature. Behavior #3 (`?lang=en` → English, else Vietnamese) is the spec this restores for classic PDF + DOCX labels; Behavior #5/#6 (format/template routing) unchanged. The doc says nothing about which skill rows or language-level text are printed, so nothing contradicts it → doc not edited.

## Prior fixes
`git log --oneline -n 6 -- src/services/createPDF.ts src/services/createPDF.ats.ts src/services/createDocx.ts`: cf0b416 (stop serving PDFs from public/), 80ba039 (_VI/_EN filename suffix), 7305544 (cvFileName), 3b6baa4 (ATS summary sanitized HTML), 6a9e7a2, 131b449. None touched skills/languages/labels. Archive grep for `503`: no hit.

## Slug check
`grep -c export-skills-languages` in `dev-loop.prime-mermaid.md` and `dev-loop-archive.md` → 0 / 0 before the row was added.

## Operator decision
Asked (AskUserQuestion, 2026-11-29): issue lists only skill + language labels, but `pdf-export-standard.md` rule 3 forbids any hard-coded locale. Operator answer verbatim: "All labels (Recommended)" → every hard-coded label in classic PDF + DOCX now comes from `src/locales/<lang>.ts`.

## Acceptance criteria (node)
1. Classic PDF, ATS PDF, DOCX print `mainSkills` then `familiarSkills` before the professional rows; a professional skill whose name was picked as main/familiar is left out (frontend `resume-vuejs-website/src/utilities/cvSkills.ts` `skillRows`).
2. Known language levels `basic|intermediate|advanced|expert` print translated (en Basic/Intermediate/Advanced/Expert, vi Cơ bản/Trung bình/Khá/Giỏi); any other stored level printed as stored; empty level → language only.
3. `lang=en` classic PDF + DOCX contain no Vietnamese label; default lang unchanged Vietnamese. `<html lang>` follows lang.
4. Matches `features/cv-export.md` Behavior #3.
5. `npm test` + `npm run build` green; lint ≤ 274 baseline and no new error in touched files.
6. Real Puppeteer-rendered PDF text extracted for both templates × both langs (pdf-export-standard rules 1–5 are invisible to tests).
Self-check (step 5): no vague adjective; each criterion maps to a jest assertion or a cited command output.

## Diff
Files: `src/locales/{vi,en}.ts` (new `cv.*` keys: mainSkills, familiarSkills, professionalSkills, personalSkills, careerOrientation, careerLabel, careerGoalLabel, schoolLabel, issuerLabel, organizationLabel, references, companyLabel, positionLabel, atLabel, languageLevels.*), `src/services/createPDF.ats.ts` (exported `languageLine` + `splitSkills`, ATS skills rows + language level, personal-skills row label), `src/services/createPDF.ts` (`pageRender`/`renderPdfBuffer`/`_helper`/`getHTMLLayout` take `lang`; every label via `t()`; ungrouped-or-unknown-group skills under Other), `src/services/createDocx.ts` (`buildDocxContent(RECORD, lang)`, every label via `t()`), `src/candidate_me/ats-check.ts` (passes `lang` to `renderPdfBuffer`, comment corrected), 3 test files.
```
 src/__tests__/services/createDocx.test.ts    | 34 +++++++++++
 src/__tests__/services/createPDF.ats.test.ts | 29 +++++++++-
 src/__tests__/services/createPDF.test.ts     | 62 ++++++++++++++++++++
 src/candidate_me/ats-check.ts                |  9 ++-
 src/locales/en.ts                            | 20 +++++++
 src/locales/vi.ts                            | 20 +++++++
 src/services/createDocx.ts                   | 70 ++++++++++++-----------
 src/services/createPDF.ats.ts                | 27 +++++++--
 src/services/createPDF.ts                    | 84 +++++++++++++++-------------
 9 files changed, 272 insertions(+), 83 deletions(-)

diff --git a/src/candidate_me/ats-check.ts b/src/candidate_me/ats-check.ts
index 8a7b40b..f950ff5 100644
--- a/src/candidate_me/ats-check.ts
+++ b/src/candidate_me/ats-check.ts
@@ -50,12 +50,11 @@ export const fnAtsCheck = async (req: Request, res: Response, next: NextFunction
 
     if (template === 'classic') {
       /**
-       * The classic template hardcodes Vietnamese section labels (not
-       * localized) and sets no PDF metadata, so standard-headings and
-       * metadata have nothing to judge — `template` marks them not
-       * applicable and they drop out of the score.
+       * Only the ATS template is graded on standard headings and PDF
+       * metadata (classic sets none), so `template` marks both not
+       * applicable for classic and they drop out of the score.
        */
-      buffer = await renderPdfBuffer(candidateData);
+      buffer = await renderPdfBuffer(candidateData, lang);
     } else {
       const atsResult = await renderAtsPdfBuffer(candidateData, { lang });
       buffer = atsResult.buffer;
diff --git a/src/locales/en.ts b/src/locales/en.ts
index 9eaed9f..2097f8c 100644
--- a/src/locales/en.ts
+++ b/src/locales/en.ts
@@ -181,6 +181,26 @@ export default {
     present: 'Present',
     otherSkillsGroup: 'Other',
     stackLabel: 'Stack',
+    mainSkills: 'Main skills',
+    familiarSkills: 'Familiar skills',
+    professionalSkills: 'Professional skills',
+    personalSkills: 'Personal skills',
+    careerOrientation: 'Career orientation',
+    careerLabel: 'Career',
+    careerGoalLabel: 'Career goal',
+    schoolLabel: 'School',
+    issuerLabel: 'Issued by',
+    organizationLabel: 'Organization',
+    references: 'References',
+    companyLabel: 'Company',
+    positionLabel: 'Position',
+    atLabel: 'at',
+    languageLevels: {
+      basic: 'Basic',
+      intermediate: 'Intermediate',
+      advanced: 'Advanced',
+      expert: 'Expert',
+    },
     careerBreak: 'Career break',
     careerBreakTypes: {
       careerTransition: 'Career transition',
diff --git a/src/locales/vi.ts b/src/locales/vi.ts
index ad3d2de..143fae4 100644
--- a/src/locales/vi.ts
+++ b/src/locales/vi.ts
@@ -181,6 +181,26 @@ export default {
     present: 'Hiện tại',
     otherSkillsGroup: 'Khác',
     stackLabel: 'Công nghệ',
+    mainSkills: 'Kỹ năng chính',
+    familiarSkills: 'Kỹ năng quen thuộc',
+    professionalSkills: 'Kỹ năng chuyên môn',
+    personalSkills: 'Kỹ năng cá nhân',
+    careerOrientation: 'Định hướng nghề nghiệp',
+    careerLabel: 'Nghề nghiệp',
+    careerGoalLabel: 'Mục tiêu nghề nghiệp',
+    schoolLabel: 'Trường',
+    issuerLabel: 'Nơi cấp',
+    organizationLabel: 'Đơn vị',
+    references: 'Người tham khảo',
+    companyLabel: 'Công ty',
+    positionLabel: 'Chức vụ',
+    atLabel: 'tại',
+    languageLevels: {
+      basic: 'Cơ bản',
+      intermediate: 'Trung bình',
+      advanced: 'Khá',
+      expert: 'Giỏi',
+    },
     careerBreak: 'Nghỉ việc tạm thời',
     careerBreakTypes: {
       careerTransition: 'Chuyển đổi nghề nghiệp',
diff --git a/src/services/createDocx.ts b/src/services/createDocx.ts
index ace67d9..bf63640 100644
--- a/src/services/createDocx.ts
+++ b/src/services/createDocx.ts
@@ -16,8 +16,8 @@
 import { Response } from 'express';
 import { Document, Packer, Paragraph, HeadingLevel, TextRun, BorderStyle } from 'docx';
 import { t, type SupportedLang } from '@/utils/i18n';
-import { buildAtsContent, cvFilename } from '@/services/createPDF.ats';
-import { AggregatedCandidateData, GeneralInformationData, Skill, EducationData, ExperienceData, ProjectData, Award, Certificate, Reference, Language } from '@/types/candidate.type';
+import { buildAtsContent, cvFilename, languageLine, splitSkills } from '@/services/createPDF.ats';
+import { AggregatedCandidateData, GeneralInformationData, EducationData, ExperienceData, ProjectData, Award, Certificate, Reference, Language } from '@/types/candidate.type';
 
 export interface DocxSection {
   heading: string;
@@ -44,14 +44,16 @@ const formatRange = ({
   startDate,
   endDate,
   isCurrent,
+  lang,
 }: {
   startDate: number;
   endDate: number | null;
   isCurrent: boolean;
+  lang: SupportedLang;
 }): string => {
   const start = formatDate(startDate);
   if (!endDate) return start;
-  const end = isCurrent ? 'Hiện tại' : formatDate(endDate);
+  const end = isCurrent ? t('cv.present', lang) : formatDate(endDate);
   return `${start} - ${end}`;
 };
 
@@ -60,7 +62,7 @@ const formatRange = ({
  * `createPDF.ts`'s `getDataCandidate`/`pageRender` (the aggregated
  * candidate record `handlerGetAboutMe` produces).
  */
-export const buildDocxContent = (RECORD: AggregatedCandidateData = {}): DocxContent => {
+export const buildDocxContent = (RECORD: AggregatedCandidateData = {}, lang: SupportedLang = 'vi'): DocxContent => {
   const {
     firstName = '',
     lastName = '',
@@ -90,28 +92,30 @@ export const buildDocxContent = (RECORD: AggregatedCandidateData = {}): DocxCont
   const { career = '', careerGoal = '' } = generalInformation;
   if (career || careerGoal) {
     const lines: string[] = [];
-    if (career) lines.push(`Nghề nghiệp: ${career}`);
-    if (careerGoal) lines.push(`Mục tiêu nghề nghiệp: ${careerGoal}`);
-    sections.push({ heading: 'Định hướng nghề nghiệp', lines });
+    if (career) lines.push(`${t('cv.careerLabel', lang)}: ${career}`);
+    if (careerGoal) lines.push(`${t('cv.careerGoalLabel', lang)}: ${careerGoal}`);
+    sections.push({ heading: t('cv.careerOrientation', lang), lines });
   }
 
   // Skills
-  const { personalSkills = [], professionalSkills = [] } = generalInformation;
-  if (personalSkills.length || professionalSkills.length) {
-    const lines: string[] = [];
-    if (professionalSkills.length) lines.push(`Kỹ năng chuyên môn: ${professionalSkills.map((s: Skill) => s.name).join(', ')}`);
-    if (personalSkills.length) lines.push(`Kỹ năng cá nhân: ${personalSkills.map((s: Skill) => s.name).join(', ')}`);
-    sections.push({ heading: 'Kỹ năng', lines });
-  }
+  const { main, familiar, professional } = splitSkills(generalInformation);
+  const skillRows: [string, string[]][] = [
+    ['cv.mainSkills', main],
+    ['cv.familiarSkills', familiar],
+    ['cv.professionalSkills', professional.map((s) => s.name)],
+    ['cv.personalSkills', (generalInformation.personalSkills ?? []).map((s) => s.name)],
+  ];
+  const skillLines = skillRows.filter(([, names]) => names.length).map(([key, names]) => `${t(key, lang)}: ${names.join(', ')}`);
+  if (skillLines.length) sections.push({ heading: t('cv.skills', lang), lines: skillLines });
 
   // Experience
   if (experiences.length) {
     sections.push({
-      heading: 'Kinh nghiệm làm việc',
+      heading: t('cv.experience', lang),
       lines: experiences.map((e: ExperienceData) => {
-        const range = formatRange({ startDate: e.startDate, endDate: e.endDate, isCurrent: e.isCurrent });
+        const range = formatRange({ startDate: e.startDate, endDate: e.endDate, isCurrent: e.isCurrent, lang });
         const title = e.isCareerBreak
-          ? `${t('cv.careerBreak', 'vi')} — ${t(`cv.careerBreakTypes.${e.careerBreakType ?? ''}`, 'vi')}`
+          ? `${t('cv.careerBreak', lang)} — ${t(`cv.careerBreakTypes.${e.careerBreakType ?? ''}`, lang)}`
           : `${e.position} — ${e.company}`;
         return `${title} (${range})${e.description ? `: ${e.description}` : ''}`;
       }),
@@ -121,9 +125,9 @@ export const buildDocxContent = (RECORD: AggregatedCandidateData = {}): DocxCont
   // Projects
   if (projects.length) {
     sections.push({
-      heading: 'Dự án',
+      heading: t('cv.projects', lang),
       lines: projects.map((p: ProjectData) => {
-        const range = formatRange({ startDate: p.startDate, endDate: p.endDate, isCurrent: p.isWorking });
+        const range = formatRange({ startDate: p.startDate, endDate: p.endDate, isCurrent: p.isWorking, lang });
         return `${p.name} — ${p.position || ''} (${range})${p.description ? `: ${p.description}` : ''}`;
       }),
     });
@@ -132,10 +136,10 @@ export const buildDocxContent = (RECORD: AggregatedCandidateData = {}): DocxCont
   // Education
   if (educations.length) {
     sections.push({
-      heading: 'Học vấn',
+      heading: t('cv.education', lang),
       lines: educations.map((e: EducationData) => {
-        const range = formatRange({ startDate: e.startDate, endDate: e.endDate, isCurrent: e.isCurrent });
-        return `${e.major} — Trường: ${e.school} (${range})${e.description ? `: ${e.description}` : ''}`;
+        const range = formatRange({ startDate: e.startDate, endDate: e.endDate, isCurrent: e.isCurrent, lang });
+        return `${e.major} — ${t('cv.schoolLabel', lang)}: ${e.school} (${range})${e.description ? `: ${e.description}` : ''}`;
       }),
     });
   }
@@ -143,18 +147,18 @@ export const buildDocxContent = (RECORD: AggregatedCandidateData = {}): DocxCont
   // Awards
   if (awards.length) {
     sections.push({
-      heading: 'Giải thưởng',
-      lines: awards.map((a: Award) => `${a.name} — Đơn vị: ${a.organization} (${formatDate(a.issueDate)})${a.description ? `: ${a.description}` : ''}`),
+      heading: t('cv.awards', lang),
+      lines: awards.map((a: Award) => `${a.name} — ${t('cv.organizationLabel', lang)}: ${a.organization} (${formatDate(a.issueDate)})${a.description ? `: ${a.description}` : ''}`),
     });
   }
 
   // Certificates
   if (certificates.length) {
     sections.push({
-      heading: 'Chứng chỉ',
+      heading: t('cv.certifications', lang),
       lines: certificates.map((c: Certificate) => {
-        const range = formatRange({ startDate: c.startDate, endDate: c.endDate, isCurrent: c.isNoExpiration });
-        return `${c.name} — Nơi cấp: ${c.organization} (${range})${c.description ? `: ${c.description}` : ''}`;
+        const range = formatRange({ startDate: c.startDate, endDate: c.endDate, isCurrent: c.isNoExpiration, lang });
+        return `${c.name} — ${t('cv.issuerLabel', lang)}: ${c.organization} (${range})${c.description ? `: ${c.description}` : ''}`;
       }),
     });
   }
@@ -163,16 +167,16 @@ export const buildDocxContent = (RECORD: AggregatedCandidateData = {}): DocxCont
   const foreignLanguages = generalInformation.foreignLanguages || [];
   if (foreignLanguages.length) {
     sections.push({
-      heading: 'Ngoại ngữ',
-      lines: [foreignLanguages.map((l: Language) => `${l.language} (${l.level})`).join(', ')],
+      heading: t('cv.languages', lang),
+      lines: [foreignLanguages.map((l: Language) => languageLine(l, lang)).join(', ')],
     });
   }
 
   // References
   if (references.length) {
     sections.push({
-      heading: 'Người tham khảo',
-      lines: references.map((r: Reference) => `${r.fullName} — ${r.position} tại ${r.company} — Tel: ${r.phone}`),
+      heading: t('cv.references', lang),
+      lines: references.map((r: Reference) => `${r.fullName} — ${r.position} ${t('cv.atLabel', lang)} ${r.company} — Tel: ${r.phone}`),
     });
   }
 
@@ -236,11 +240,11 @@ export const renderDocxDocument = (content: DocxContent, theme: DocxTheme = 'cla
 
 /** I/O wrapper: builds the content model, renders it, packs to a buffer, sends it. */
 export const createCVDocx = async (data: AggregatedCandidateData, res: Response, theme: DocxTheme = 'classic', lang: SupportedLang = 'vi') => {
-  const content = buildDocxContent(data);
+  const content = buildDocxContent(data, lang);
   const doc = renderDocxDocument(content, theme);
   const buffer = await Packer.toBuffer(doc);
 
-  res.setHeader('Content-Disposition', `attachment; filename="${cvFilename({ cvFileName: data.cvFileName, content: buildAtsContent({ RECORD: data }), lang }, 'docx')}"`);
+  res.setHeader('Content-Disposition', `attachment; filename="${cvFilename({ cvFileName: data.cvFileName, content: buildAtsContent({ RECORD: data, lang }), lang }, 'docx')}"`);
   res.contentType('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
   res.send(buffer);
 };
diff --git a/src/services/createPDF.ats.ts b/src/services/createPDF.ats.ts
index de2c6b6..39c7747 100644
--- a/src/services/createPDF.ats.ts
+++ b/src/services/createPDF.ats.ts
@@ -111,6 +111,22 @@ const buildContactLine = (contact: AtsContactInfo): string => {
   return parts.join(' &middot; ');
 };
 
+const LANGUAGE_LEVELS = ['basic', 'intermediate', 'advanced', 'expert'];
+
+/** `English (Advanced)`: a known level in the CV language, a legacy free-text level as stored, no level → the language alone. */
+export const languageLine = ({ language, level }: Language, lang: SupportedLang): string => {
+  const label = LANGUAGE_LEVELS.includes(level) ? t(`cv.languageLevels.${level}`, lang) : level;
+  return label ? `${language} (${label})` : language;
+};
+
+/** Main and familiar skill names, plus the professional skills not already picked as one of them — the rows the frontend CV layout prints. */
+export const splitSkills = ({ mainSkills = [], familiarSkills = [], professionalSkills = [] }: GeneralInformationData) => {
+  const main = mainSkills.map((s) => s.name);
+  const familiar = familiarSkills.map((s) => s.name);
+  const picked = new Set([...main, ...familiar]);
+  return { main, familiar, professional: professionalSkills.filter((s) => !picked.has(s.name)) };
+};
+
 const buildSkillsSection = ({
   generalInformation,
   lang,
@@ -120,11 +136,14 @@ const buildSkillsSection = ({
   lang: SupportedLang;
   includePersonalSkills: boolean;
 }): AtsSection | null => {
-  const { professionalSkills = [], professionalSkillsGroup = [], personalSkills = [] } = generalInformation;
-  if (!professionalSkills.length && !(includePersonalSkills && personalSkills.length)) return null;
+  const { professionalSkillsGroup = [], personalSkills = [] } = generalInformation;
+  const { main, familiar, professional: professionalSkills } = splitSkills(generalInformation);
+  if (!main.length && !familiar.length && !professionalSkills.length && !(includePersonalSkills && personalSkills.length)) return null;
 
   const lines: string[] = [];
   const otherLabel = t('cv.otherSkillsGroup', lang);
+  if (main.length) lines.push(`<li>${t('cv.mainSkills', lang)}: ${main.map(escapeHtml).join(', ')}</li>`);
+  if (familiar.length) lines.push(`<li>${t('cv.familiarSkills', lang)}: ${familiar.map(escapeHtml).join(', ')}</li>`);
 
   if (professionalSkillsGroup.length) {
     for (const group of professionalSkillsGroup) {
@@ -138,7 +157,7 @@ const buildSkillsSection = ({
   }
 
   if (includePersonalSkills && personalSkills.length) {
-    lines.push(`<li>${otherLabel}: ${personalSkills.map((s: Skill) => escapeHtml(s.name)).join(', ')}</li>`);
+    lines.push(`<li>${t('cv.personalSkills', lang)}: ${personalSkills.map((s: Skill) => escapeHtml(s.name)).join(', ')}</li>`);
   }
 
   return { id: 'skills', heading: t('cv.skills', lang), bodyHtml: `<ul>${lines.join('')}</ul>` };
@@ -240,7 +259,7 @@ const buildAwardsSection = (list: Award[], lang: SupportedLang): AtsSection | nu
 
 const buildLanguagesSection = (list: Language[], lang: SupportedLang): AtsSection | null => {
   if (!list.length) return null;
-  const items = list.map((l) => `<li>${escapeHtml(l.language)} (${escapeHtml(l.level)})</li>`).join('');
+  const items = list.map((l) => `<li>${escapeHtml(languageLine(l, lang))}</li>`).join('');
   return { id: 'languages', heading: t('cv.languages', lang), bodyHtml: `<ul>${items}</ul>` };
 };
 
diff --git a/src/services/createPDF.ts b/src/services/createPDF.ts
index 73d9e2f..9e65cd8 100644
--- a/src/services/createPDF.ts
+++ b/src/services/createPDF.ts
@@ -7,7 +7,7 @@ import puppeteer, { Browser } from 'puppeteer';
 
 import { Response } from 'express';
 import { t, type SupportedLang } from '@/utils/i18n';
-import { buildAtsContent, cvFilename } from '@/services/createPDF.ats';
+import { buildAtsContent, cvFilename, languageLine, splitSkills } from '@/services/createPDF.ats';
 import {
   informationPersonal,
   Skill,
@@ -45,7 +45,7 @@ export const createCV = async (data: AggregatedCandidateData, res: Response, opt
     browser = await puppeteer.launch(otp);
     const page = await browser.newPage();
 
-    const { html: contentHTML } = pageRender(data, options.theme ?? 'classic');
+    const { html: contentHTML } = pageRender(data, options.theme ?? 'classic', options.lang ?? 'vi');
 
     await page.setContent(contentHTML, {
       waitUntil: 'domcontentloaded',
@@ -63,7 +63,7 @@ export const createCV = async (data: AggregatedCandidateData, res: Response, opt
       },
     });
 
-    res.setHeader('Content-Disposition', `attachment; filename="${cvFilename({ cvFileName: data.cvFileName, content: buildAtsContent({ RECORD: data }), lang: options.lang ?? 'vi' })}"`);
+    res.setHeader('Content-Disposition', `attachment; filename="${cvFilename({ cvFileName: data.cvFileName, content: buildAtsContent({ RECORD: data, lang: options.lang ?? 'vi' }), lang: options.lang ?? 'vi' })}"`);
     res.contentType('application/pdf');
     res.send(pdfBuffer);
   } finally {
@@ -79,7 +79,7 @@ export const createCV = async (data: AggregatedCandidateData, res: Response, opt
  * classic template's own text-extraction quality. Does not change what
  * `createCV`/`GET /download-pdf` produce or how.
  */
-export const renderPdfBuffer = async (data: AggregatedCandidateData): Promise<Buffer> => {
+export const renderPdfBuffer = async (data: AggregatedCandidateData, lang: SupportedLang = 'vi'): Promise<Buffer> => {
   const executablePath = process.env['PUPPETEER_EXECUTABLE_PATH'];
   const browser = await puppeteer.launch({
     ...(executablePath ? { executablePath } : {}),
@@ -89,7 +89,7 @@ export const renderPdfBuffer = async (data: AggregatedCandidateData): Promise<Bu
   // Close in `finally`, or each failed render leaks a Chromium process
   try {
     const page = await browser.newPage();
-    const { html: contentHTML } = pageRender(data);
+    const { html: contentHTML } = pageRender(data, 'classic', lang);
     await page.setContent(contentHTML, { waitUntil: 'domcontentloaded' });
 
     const mm = '5mm';
@@ -100,7 +100,7 @@ export const renderPdfBuffer = async (data: AggregatedCandidateData): Promise<Bu
   }
 };
 
-export const pageRender = (RECORD: AggregatedCandidateData, theme: PdfTheme = 'classic') => {
+export const pageRender = (RECORD: AggregatedCandidateData, theme: PdfTheme = 'classic', lang: SupportedLang = 'vi') => {
   const {
     candidate,
     generalInformation,
@@ -113,7 +113,7 @@ export const pageRender = (RECORD: AggregatedCandidateData, theme: PdfTheme = 'c
   } = getDataCandidate(RECORD);
 
   let _content = '';
-  const _ = _helper();
+  const _ = _helper(lang);
 
   _content += _.renderInfo(candidate);
   _content += _.renderCareer(generalInformation);
@@ -126,7 +126,7 @@ export const pageRender = (RECORD: AggregatedCandidateData, theme: PdfTheme = 'c
   _content += _.renderForeignLanguages(generalInformation?.foreignLanguages || []);
   _content += _.renderReferences(references);
 
-  const html = getHTMLLayout(_content, theme);
+  const html = getHTMLLayout(_content, theme, lang);
   return {
     email: candidate?.email || 'resume',
     html,
@@ -169,7 +169,7 @@ const getDataCandidate = (RECORD: AggregatedCandidateData) => {
   };
 };
 
-const _helper = () => {
+const _helper = (lang: SupportedLang) => {
   const _layoutItem = (props: Item) => {
     const { title, subTitle, startDate, endDate, isCurrent, description, skills = [] } = props;
 
@@ -187,7 +187,7 @@ const _helper = () => {
         return _start;
       }
 
-      const _end = timeProps.isCurrent ? 'Hiện tại' : formatDate(timeProps.endDate);
+      const _end = timeProps.isCurrent ? t('cv.present', lang) : formatDate(timeProps.endDate);
       return `${_start} - ${_end}`;
     })({ startDate, endDate, isCurrent });
 
@@ -274,18 +274,19 @@ const _helper = () => {
       if (!career && !careerGoal) return '';
 
       let _result = '';
-      career && (_result += `<p><strong>Nghề nghiệp:</strong> ${career}</p>`);
-      careerGoal && (_result += `<p><strong>Mục tiêu nghề nghiệp:</strong> ${careerGoal}</p>`);
+      career && (_result += `<p><strong>${t('cv.careerLabel', lang)}:</strong> ${career}</p>`);
+      careerGoal && (_result += `<p><strong>${t('cv.careerGoalLabel', lang)}:</strong> ${careerGoal}</p>`);
 
-      return _boxContent('Định hướng nghề nghiệp', _result);
+      return _boxContent(t('cv.careerOrientation', lang), _result);
     },
     renderSkills: function (generalInformation: GeneralInformationData) {
-      function getContent(title = '', skills: Skill[] = []) {
-        if (!skills.length) return '';
-        return `<li>${title}: ${skills.map((e) => e.name).join(', ')}</li>`;
+      function getContent(title: string, names: string[]) {
+        if (!names.length) return '';
+        return `<li>${title}: ${names.join(', ')}</li>`;
       }
       function getProfessionalSkills(skills: Skill[], groups: string[]) {
-        if (!groups.length) return getContent('Kỹ năng chuyên môn', skills);
+        const label = t('cv.professionalSkills', lang);
+        if (!groups.length) return getContent(label, skills.map((i) => i.name));
 
         if (skills.filter((i) => i.group).length) {
           const _groups: { name: string; skills: Skill[] | [] }[] = [];
@@ -293,7 +294,7 @@ const _helper = () => {
             _groups.push({ name: gr, skills: skills.filter((i) => i.group === gr) });
           }
 
-          _groups.push({ name: 'other', skills: skills.filter((i) => !i.group) });
+          _groups.push({ name: t('cv.otherSkillsGroup', lang), skills: skills.filter((i) => !i.group || !groups.includes(i.group)) });
 
           let str = '';
           for (const { name, skills } of _groups) {
@@ -302,19 +303,22 @@ const _helper = () => {
 
           return str;
         }
-        return getContent('Kỹ năng chuyên môn', skills);
+        return getContent(label, skills.map((i) => i.name));
       }
-      const { personalSkills = [], professionalSkills = [], professionalSkillsGroup = [] } = generalInformation;
+      const { personalSkills = [], professionalSkillsGroup = [] } = generalInformation;
+      const { main, familiar, professional } = splitSkills(generalInformation);
+      const rows =
+        getContent(t('cv.mainSkills', lang), main) + getContent(t('cv.familiarSkills', lang), familiar) + getProfessionalSkills(professional, professionalSkillsGroup);
 
-      if (!personalSkills.length && !professionalSkills.length) return '';
+      if (!rows && !personalSkills.length) return '';
 
       return _boxContent(
-        'Kỹ năng',
+        t('cv.skills', lang),
         `<ul class="list" style="padding-left: 2.5rem">
-                    ${getProfessionalSkills(professionalSkills, professionalSkillsGroup)}
+                    ${rows}
                 </ul>
                 <ul class="list">
-                    ${getContent('Kỹ năng cá nhân', personalSkills)}
+                    ${getContent(t('cv.personalSkills', lang), personalSkills.map((i) => i.name))}
                 </ul>`,
       );
     },
@@ -324,11 +328,11 @@ const _helper = () => {
       const _content = list
         .map((el) => {
           const { school: subTitle, major: title, startDate, endDate, description, isCurrent } = el;
-          return _layoutItem({ title, subTitle: `Trường: ${subTitle}`, startDate, endDate, isCurrent, description });
+          return _layoutItem({ title, subTitle: `${t('cv.schoolLabel', lang)}: ${subTitle}`, startDate, endDate, isCurrent, description });
         })
         .join('');
 
-      return _boxContent('Học vấn', _content);
+      return _boxContent(t('cv.education', lang), _content);
     },
     renderExperience: function (list: ExperienceData[] = []) {
       if (!list.length) return '';
@@ -338,7 +342,7 @@ const _helper = () => {
           const { company: subTitle, position: title, startDate, endDate, description, isCurrent, skills } = el;
           return _layoutItem({
             ...(el.isCareerBreak
-              ? { title: t('cv.careerBreak', 'vi'), subTitle: t(`cv.careerBreakTypes.${el.careerBreakType ?? ''}`, 'vi') }
+              ? { title: t('cv.careerBreak', lang), subTitle: t(`cv.careerBreakTypes.${el.careerBreakType ?? ''}`, lang) }
               : { title, subTitle: `${subTitle}` }),
             startDate,
             endDate,
@@ -349,7 +353,7 @@ const _helper = () => {
         })
         .join('');
 
-      return _boxContent('Kinh nghiệm làm việc', _content);
+      return _boxContent(t('cv.experience', lang), _content);
     },
     renderProject: function (list: ProjectData[] = []) {
       if (!list.length) return '';
@@ -377,18 +381,18 @@ const _helper = () => {
         })
         .join('');
 
-      return _boxContent('Dự Án', _content);
+      return _boxContent(t('cv.projects', lang), _content);
     },
     renderForeignLanguages: function (list: Language[] = []) {
       if (!list.length) return '';
       return _boxContent(
-        'Ngoại ngữ',
+        t('cv.languages', lang),
         `<ul style="display: flex-inline-block">
                     ${list
                       .map((el) => {
                         return `
                                 <li style="padding-right: 20px; text-transform: capitalize">
-                                    ${el.language} (${el.level})
+                                    ${languageLine(el, lang)}
                                 </li>`;
                       })
                       .join('')}
@@ -398,15 +402,15 @@ const _helper = () => {
     renderReferences: function (list: Reference[]) {
       if (!list.length) return '';
       return _boxContent(
-        'Người tham khảo',
+        t('cv.references', lang),
         `<ul class="d-flex">
                     ${list
                       .map((e: Reference) => {
                         return `
                                 <li class="col-6">
                                     <p>${e.fullName.toLocaleUpperCase()}</p>
-                                    <p>Công ty: ${e.company}</p>
-                                    <p>Chức vụ: ${e.position}</p>
+                                    <p>${t('cv.companyLabel', lang)}: ${e.company}</p>
+                                    <p>${t('cv.positionLabel', lang)}: ${e.position}</p>
                                     <p>Tel: ${e.phone} </p>
                                 </li>
                             `;
@@ -428,11 +432,11 @@ const _helper = () => {
             description = '',
             isNoExpiration: isCurrent,
           } = el;
-          return _layoutItem({ title, subTitle: `Nơi cấp: ${subTitle}`, startDate, endDate, isCurrent, description });
+          return _layoutItem({ title, subTitle: `${t('cv.issuerLabel', lang)}: ${subTitle}`, startDate, endDate, isCurrent, description });
         })
         .join('');
 
-      return _boxContent('Chứng chỉ', _content);
+      return _boxContent(t('cv.certifications', lang), _content);
     },
     renderAwards: function (list: Award[]) {
       if (!list.length) return '';
@@ -442,7 +446,7 @@ const _helper = () => {
           const { organization: subTitle, name: title, issueDate: startDate, description = '' } = el;
           return _layoutItem({
             title,
-            subTitle: `Đơn vị: ${subTitle}`,
+            subTitle: `${t('cv.organizationLabel', lang)}: ${subTitle}`,
             startDate,
             endDate: null,
             isCurrent: false,
@@ -451,15 +455,15 @@ const _helper = () => {
         })
         .join('');
 
-      return _boxContent('Giải thưởng', _content);
+      return _boxContent(t('cv.awards', lang), _content);
     },
   };
 };
 
-const getHTMLLayout = (content = '', theme: PdfTheme = 'classic') => {
+const getHTMLLayout = (content = '', theme: PdfTheme = 'classic', lang: SupportedLang = 'vi') => {
   const htmlContent = `
         <!DOCTYPE html>
-        <html lang="en">
+        <html lang="${lang}">
             <head>
                 <meta charset="UTF-8" />
                 <meta http-equiv="X-UA-Compatible" content="IE=edge"/>
```

## Command
From `/Users/_david/Workspace/Project/resume/resume-nodejs-api` (copied from `doctrine/MEMORY.md`):
- `npx jest src/__tests__/services/createPDF.test.ts src/__tests__/services/createPDF.ats.test.ts src/__tests__/services/createDocx.test.ts src/__tests__/candidate_me`
- `npm test`
- `npm run build` (Typecheck row = inside Build)
- `npm run lint` run as `npx eslint .`, plus touched files on HEAD vs `git stash` base
- Real PDF text: scratch script (outside the repo) calling `renderPdfBuffer(data, lang)` + `renderAtsPdfBuffer(data, { lang })` → `extractPdfText` (`src/services/atsExtract.ts`), run with `TS_NODE_PROJECT=tsconfig.json TS_NODE_TRANSPILE_ONLY=1 npx ts-node -r tsconfig-paths/register`

## Output
Targeted (before review fixes):
```
Test Suites: 7 passed, 7 total
Tests:       159 passed, 159 total
```
Final, after review fixes:
```
Test Suites: 76 passed, 76 total
Tests:       840 passed, 840 total
build exit 0
✖ 273 problems (273 errors, 0 warnings)
```
`npx jest src/__tests__/services/createPDF.ats.test.ts` after the last test edit: `Tests:       22 passed, 22 total`.
Touched files lint, HEAD vs base (`git stash`), per file: identical both sides —
```
1 src/__tests__/services/createPDF.ats.test.ts
4 src/__tests__/services/createPDF.test.ts
5 src/candidate_me/ats-check.ts
9 src/services/createPDF.ts
```
(`✖ 19 problems` on both; rules unbound-method in tests, no-unsafe-* in ats-check.ts lines 36–42, no-unused-expressions `x && (_result += …)` in createPDF.ts — all pre-existing patterns.) Total 273 ≤ baseline 274, same 273 on base.

Real extracted PDF text (verbatim, blank lines dropped):
```
--- classic en
J A N E   R O E
- a@b.com
S K I L L S
Main skills: Vue
Familiar skills: Go
Professional skills: Node
Personal skills: Teamwork
E D U C AT I O N
CS
09/2020 - Present
School: HCMUS
L A N G U A G E S
English (Advanced)
French (Fluent)
--- ats en
Jane Roe
a@b.com
SKILLS
Main skills: Vue
Familiar skills: Go
Other: Node
EDUCATION
CS — HCMUS
09/2020 – Present
LANGUAGES
English (Advanced)
French (Fluent)
--- classic vi
J A N E   R O E
- a@b.com
K Ỹ   N Ă N G
Kỹ năng chính: Vue
Kỹ năng quen thuộc: Go
Kỹ năng chuyên môn: Node
Kỹ năng cá nhân: Teamwork
H Ọ C   V Ấ N
CS
09/2020 - Hiện tại
Trường: HCMUS
N G O Ạ I   N G Ữ
English (Khá)
French (Fluent)
--- ats vi
Jane Roe
a@b.com
KỸ NĂNG
Kỹ năng chính: Vue
Kỹ năng quen thuộc: Go
Khác: Node
HỌC VẤN
CS — HCMUS
09/2020 – Hiện tại
NGOẠI NGỮ
English (Khá)
French (Fluent)
```

## Acceptance
1. Main/familiar first, picked removed: `pageRender … prints main, familiar, then professional skills without the picked ones`; ATS `prints main and familiar skills first and drops them from the professional rows`; DOCX `lists main, familiar, professional (minus picked) and personal skills`; extracted text above (`Professional skills: Node`, Vue not repeated). ✅
2. Level: tests `translates a known language level, keeps a legacy one, drops an empty one` (classic), DOCX `English (Advanced), French (Fluent), German`, ATS `English (Khá)`; extracted text `English (Advanced)` / `English (Khá)` / `French (Fluent)`. ✅
3. No Vietnamese for en: test `has no Vietnamese labels for lang=en` (`not.toMatch(/Kỹ năng|Ngoại ngữ|Học vấn|Trường|Hiện tại/)`, `<html lang="en">`); `grep -n "[À-ỹ]" src/services/createPDF.ts src/services/createDocx.ts` → no non-comment hit; default-lang tests unchanged and passing (existing `ĐỊNH HƯỚNG NGHỀ NGHIỆP`, `Hiện tại`, `Kỹ năng` assertions). ✅
4. Behavior #3 restored for classic/DOCX labels. ✅
5. See Output. ✅
6. See extracted text. ✅
- Comments per `code-comments.md`: 2 JSDoc on exported `languageLine`/`splitSkills` (why: frontend parity / legacy level), corrected ats-check JSDoc; no `(#N)` refs. ✅

## pdf-export-standard invariants
1. letter-spacing: NOT introduced; classic CSS already has `letter-spacing: .25em/.18em/.06em` (createPDF.ts ~508–552) → extracted `S K I L L S`. Pre-existing, unchanged → Noticed.
2. Network fonts: none added.
3. i18n labels: now satisfied for classic + DOCX (this node).
4. MM/YYYY: unchanged (`09/2020`).
5. Per-item lists render: main/familiar/professional/personal rows render (tests + extraction).
6. Sanitized free-text: ATS escapes `languageLine` output; classic unchanged (no escaping, pre-existing) → Noticed.
7. No DOB/gender/photo: none added.
8. Single-column ATS: unchanged.
9. PDF metadata: unchanged (ATS only).
10. No PII in on-disk paths: unchanged.

## Supersedes: none
`grep "#503"` in the active diagram → only this row.
## Still open: none

## Review
`/code-review medium` (forked) on the working tree, 9 findings:
1. Classic grouped skills drop a skill whose group isn't in `professionalSkillsGroup` → FIXED (`!i.group || !groups.includes(i.group)`, test `prints a skill whose group is no longer listed under Other`).
2. ATS personal row labelled `Other` → FIXED (`cv.personalSkills`; existing opt-in test now asserts `Personal skills: Communication`).
3. `languageLine` exact-lowercase match → not changed: frontend `cvSkills.languageLevel` matches exactly the same way and the frontend select stores lowercase; a different casing is legacy free text, printed as stored (issue: "Legacy free-text levels should stay as stored").
4. ats-check comment inaccurate after my reword → FIXED (comment now states only ATS is graded on headings/metadata; behavior unchanged). Grading classic on standard headings → Noticed.
5. Classic PDF HTML unescaped (HTML injection/SSRF via headless Chromium) → pre-existing in every classic render function, not introduced; security, own issue → Noticed.
6. Filename `buildAtsContent` without lang → FIXED in createPDF.ts + createDocx.ts.
7. `Tel:` hard-coded / renderInfo labels → false positive: `renderInfo` has no labels (read lines 229–262); `Tel:` is language-neutral, kept.
8. Three date-range copies → cleanup, out of scope → Noticed.
9. Helpers live in ATS module → kept: createPDF.ts/createDocx.ts already import `buildAtsContent`/`cvFilename` from it, no new coupling.
After fixes: npm test 840/840, build exit 0, lint 273 (see Output).

## Noticed, not done
- Classic PDF `letter-spacing` on headings (standard rule 1) → extracted `S K I L L S`. Own node.
- Classic PDF does not escape user strings (review #5) — HTML injection into server-side Chromium. Security; own issue recommended.
- ATS check could grade classic on standard headings now that labels are localized.
- ATS keywords metadata (`createPDF.ats.ts` ~307) still built from professionalSkills only, not mainSkills.
- Date-range formatting duplicated in 3 export modules.

## Dead ends
- First lint per-file compare printed nothing: zsh does not word-split `$F`; switched to an array `F=(…)`.
- One extraction re-run failed `TS5109 moduleResolution` because `TS_NODE_PROJECT=tsconfig.json` was omitted; re-run with it → exit 0.

## Seal gate
No outward-facing action (no commit/push). `gh issue develop` created the remote branch in Step 0 of `/todo` (part of the skill contract).
