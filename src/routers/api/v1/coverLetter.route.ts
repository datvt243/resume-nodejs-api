/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import express, { Request, Response, NextFunction } from 'express';
import { asyncHandler } from '@/utils/asyncHandler';
import { Collections } from '@/types/base.type';
import { baseDelete, baseGetAll, baseRestore } from '@/candidate_profile/BaseController';
import { fnCreate, fnUpdate } from '@/candidate_profile/cover_letter/coverLetter.controller';

const router = express.Router();

/**
 * @swagger
 * /api/v1/cover-letter:
 *   get:
 *     tags: [CoverLetter]
 *     summary: List the authenticated candidate's cover letters (both languages of `body`)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/PageParam'
 *       - $ref: '#/components/parameters/LimitParam'
 *       - $ref: '#/components/parameters/SortParam'
 *     responses:
 *       200:
 *         description: List of cover letters. `data` is always an array; `meta` holds page/limit/total/totalPages (one page with everything when `limit` is omitted).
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
 *                         $ref: '#/components/schemas/CoverLetter'
 */
router.get(
  '/',
  (req: Request, _res: Response, next: NextFunction) => {
    (req.body as { collection?: string }).collection = Collections.COVER_LETTER;
    next();
  },
  asyncHandler(baseGetAll),
);

/**
 * @swagger
 * /api/v1/cover-letter/create:
 *   post:
 *     tags: [CoverLetter]
 *     summary: Create a cover letter
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CoverLetter'
 *     responses:
 *       201:
 *         description: Cover letter created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Validation error (incl. `applicationId` not an own non-deleted application)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/create', asyncHandler(fnCreate));

/**
 * @swagger
 * /api/v1/cover-letter/update:
 *   put:
 *     tags: [CoverLetter]
 *     summary: Update an own cover letter (another candidate's → 403)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CoverLetter'
 *     responses:
 *       200:
 *         description: Cover letter updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Validation error (incl. `applicationId` not an own non-deleted application)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/update', asyncHandler(fnUpdate));

/**
 * @swagger
 * /api/v1/cover-letter/delete/{id}:
 *   delete:
 *     tags: [CoverLetter]
 *     summary: Soft-delete an own cover letter by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Cover letter deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.delete(
  '/delete/:id',
  (req: Request, _res: Response, next: NextFunction) => {
    req.params['collection'] = Collections.COVER_LETTER;
    next();
  },
  asyncHandler(baseDelete),
);

/**
 * @swagger
 * /api/v1/cover-letter/restore/{id}:
 *   post:
 *     tags: [CoverLetter]
 *     summary: Restore a soft-deleted cover letter by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Cover letter restored
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post(
  '/restore/:id',
  (req: Request, _res: Response, next: NextFunction) => {
    req.params['collection'] = Collections.COVER_LETTER;
    next();
  },
  asyncHandler(baseRestore),
);

export default router;
