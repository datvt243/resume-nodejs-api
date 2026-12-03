/**
 * CV-wide utility endpoints that aren't a candidate CRUD section — the ATS
 * self-check, job-description tailoring, AI rewrite suggestions and the export snapshot history. Mounted at `/api/v1/cv` behind `verifyToken`
 * (see `routers/api/v1/index.ts`).
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import express from 'express';
import { asyncHandler } from '@/utils/asyncHandler';
const router = express.Router();

import { fnAtsCheck } from '@/candidate_me/ats-check';
import { fnCvTailor } from '@/candidate_me/cv-tailor';
import { fnCvRewrite } from '@/candidate_me/cv-rewrite';
import { aiRewriteLimiter } from '@/middlewares/rateLimit.middleware';
import { fnGetCvVersion, fnListCvVersions } from '@/candidate_me/cv-versions';

/**
 * @swagger
 * /api/v1/cv/ats-check:
 *   post:
 *     tags: [CV]
 *     summary: Render the authenticated candidate's CV in memory and score it against ATS-safety checks
 *     description: >
 *       Authenticates via `Authorization: Bearer` header or the httpOnly
 *       auth cookie only — unlike `GET /download-pdf`, this endpoint does
 *       NOT accept a `?token=` query parameter, since it's a normal JSON
 *       API call (made via fetch/axios, which can set headers), not a
 *       browser-navigated download.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: profile
 *         required: false
 *         schema:
 *           type: string
 *         description: Id of one of the caller's own CV profiles — the checked CV is limited to the entries listed on it. An unknown, deleted, foreign or malformed id falls back to every entry (no error).
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               template:
 *                 type: string
 *                 enum: [ats, classic]
 *                 default: ats
 *                 description: Which template to render and check. `classic` is expected to score lower — it isn't ATS-optimized.
 *               lang:
 *                 type: string
 *                 enum: [vi, en]
 *                 default: vi
 *               jobDescription:
 *                 type: string
 *                 description: Optional job description text to score keyword coverage against
 *     responses:
 *       200:
 *         description: ATS self-check report
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         score: { type: number, description: 'Weighted pass rate, 0-100, over applicable checks only' }
 *                         pages: { type: number }
 *                         checks:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id: { type: string }
 *                               passed: { type: boolean }
 *                               severity: { type: string, enum: [error, warning] }
 *                               message: { type: string }
 *                               applicable: { type: boolean, enum: [false], description: 'Present only when the check does not apply to this template (classic: standard-headings, metadata); not counted in score' }
 *                         extractedText: { type: string }
 *                         keywordMatch:
 *                           type: object
 *                           properties:
 *                             matched: { type: array, items: { type: string } }
 *                             missing: { type: array, items: { type: string } }
 *                             coverage: { type: number }
 */
router.post('/ats-check', asyncHandler(fnAtsCheck));

/**
 * @swagger
 * /api/v1/cv/tailor:
 *   post:
 *     tags: [CV]
 *     summary: Rank the caller's own CV entries against a job description, optionally saving the match as a CV profile
 *     description: >
 *       Ranks the caller's non-deleted education, experience, project and certificate entries by
 *       keyword coverage of the job description (same dictionary matcher as ats-check); ties go to
 *       the most recent startDate. `suggested` holds every entry with coverage > 0. With `save: true`
 *       a new profile is created from the suggested ids plus every non-deleted award and reference
 *       (201); if nothing matches it answers 400 at `jobDescription` and creates nothing.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [jobDescription]
 *             properties:
 *               jobDescription: { type: string, minLength: 1 }
 *               save: { type: boolean, default: false }
 *               name: { type: string, minLength: 1, maxLength: 100, description: 'Profile name in save mode; default `Tailored YYYY-MM-DD` (UTC)' }
 *     responses:
 *       200:
 *         description: Ranking (suggest mode, nothing written)
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         keywords: { type: array, items: { type: string } }
 *                         sections:
 *                           type: object
 *                           description: 'education, experience, project, certificate — each every entry ranked as { id, matched, coverage }'
 *                           additionalProperties:
 *                             type: array
 *                             items:
 *                               type: object
 *                               properties:
 *                                 id: { type: string }
 *                                 matched: { type: array, items: { type: string } }
 *                                 coverage: { type: number }
 *                         suggested:
 *                           type: object
 *                           properties:
 *                             educationIds: { type: array, items: { type: string } }
 *                             experienceIds: { type: array, items: { type: string } }
 *                             projectIds: { type: array, items: { type: string } }
 *                             certificateIds: { type: array, items: { type: string } }
 *       201:
 *         description: Save mode — same data plus `profile`, the created CV profile
 *       400:
 *         description: Invalid body, or save mode with no matching entry (VALIDATION_ERROR)
 */
router.post('/tailor', asyncHandler(fnCvTailor));

/**
 * @swagger
 * /api/v1/cv/rewrite:
 *   post:
 *     tags: [CV]
 *     summary: Up to 3 AI rewrite suggestions for the description of one own experience/project entry (suggestions only, nothing saved)
 *     description: >
 *       Off unless `AI_REWRITE_API_KEY` is set (503 otherwise). Only the
 *       description, position and company/technology are sent to the LLM,
 *       with emails, phone numbers and URLs replaced by `[redacted]`.
 *       Limited to 20 requests per candidate per 24 h.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [section, id]
 *             properties:
 *               section: { type: string, enum: [experience, project] }
 *               id: { type: string }
 *               lang: { type: string, enum: [vi, en], description: 'Description language to rewrite; default the request language' }
 *     responses:
 *       200:
 *         description: Suggestions
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         section: { type: string }
 *                         id: { type: string }
 *                         lang: { type: string }
 *                         original: { type: string }
 *                         suggestions: { type: array, items: { type: string }, minItems: 1, maxItems: 3 }
 *       400:
 *         description: Invalid body, or the entry's description is empty in `lang` (VALIDATION_ERROR)
 *       404:
 *         description: Malformed, unknown, deleted or another candidate's entry (one answer for all)
 *       429:
 *         description: More than 20 requests in 24 h (RATE_LIMITED)
 *       503:
 *         description: Feature not enabled, or the LLM call failed (SERVICE_UNAVAILABLE)
 */
router.post('/rewrite', aiRewriteLimiter, asyncHandler(fnCvRewrite));

/**
 * @swagger
 * /api/v1/cv/versions:
 *   get:
 *     tags: [CV]
 *     summary: List the caller's CV snapshots (one per PDF/DOCX export of `GET /api/v1/download-pdf`), newest first
 *     description: >
 *       Items carry metadata only (no `data`). At most 50 snapshots are kept,
 *       oldest evicted first; snapshots referenced by a non-deleted application
 *       are never evicted and not counted.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 100 }
 *     responses:
 *       200:
 *         description: Snapshots + `meta` ({ page, limit, total, totalPages })
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/CvSnapshot'
 *       401:
 *         description: Not authenticated
 */
router.get('/versions', asyncHandler(fnListCvVersions));

/**
 * @swagger
 * /api/v1/cv/versions/{id}:
 *   get:
 *     tags: [CV]
 *     summary: One of the caller's CV snapshots, including the frozen CV `data`
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: The snapshot
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/CvSnapshot'
 *       401:
 *         description: Not authenticated
 *       404:
 *         description: Malformed, unknown or another candidate's id (one answer for all)
 */
router.get('/versions/:id', asyncHandler(fnGetCvVersion));

export default router;
