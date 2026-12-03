/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import express, { Request, Response, NextFunction } from 'express';
import { asyncHandler } from '@/utils/asyncHandler';
import { Collections } from '@/types/base.type';
import { baseDelete, baseGetAll, baseRestore } from '@/candidate_profile/BaseController';
import { fnCreate, fnGetStats, fnUpdate } from '@/candidate_profile/application/application.controller';

const router = express.Router();

/**
 * @swagger
 * /api/v1/application:
 *   get:
 *     tags: [Application]
 *     summary: List all job applications for the authenticated candidate
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/PageParam'
 *       - $ref: '#/components/parameters/LimitParam'
 *       - $ref: '#/components/parameters/SortParam'
 *     responses:
 *       200:
 *         description: List of job applications. `data` is always an array; `meta` holds page/limit/total/totalPages (one page with everything when `limit` is omitted).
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
 *                         $ref: '#/components/schemas/Application'
 */
router.get(
  '/',
  (req: Request, _res: Response, next: NextFunction) => {
    req.body.collection = Collections.APPLICATION;
    next();
  },
  asyncHandler(baseGetAll),
);

/**
 * @swagger
 * /api/v1/application/stats:
 *   get:
 *     tags: [Application]
 *     summary: Own application stats — counts per current status and the applied → interview → offer → accepted funnel
 *     description: All-time, non-deleted applications of the authenticated candidate only; query params are ignored. A funnel stage counts every application that ever reached it (status history or current status; skipped stages count as reached, a later rejection keeps the stages before it).
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Stats object (no `meta`).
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
 *                         total:
 *                           type: integer
 *                         byStatus:
 *                           type: array
 *                           description: One zero-filled row per status, in enum order; counts sum to `total`.
 *                           items:
 *                             type: object
 *                             properties:
 *                               status:
 *                                 type: string
 *                                 enum: [applied, interview, offer, accepted, rejected]
 *                               count:
 *                                 type: integer
 *                         funnel:
 *                           type: array
 *                           description: Exactly 4 rows (applied, interview, offer, accepted).
 *                           items:
 *                             type: object
 *                             properties:
 *                               stage:
 *                                 type: string
 *                                 enum: [applied, interview, offer, accepted]
 *                               count:
 *                                 type: integer
 *                               rate:
 *                                 type: number
 *                                 nullable: true
 *                                 description: count ÷ previous stage's count (the applied row ÷ itself), 0–1 rounded to 4 decimals; null when dividing by 0.
 *                               rateFromApplied:
 *                                 type: number
 *                                 nullable: true
 *                                 description: count ÷ the applied count, 0–1 rounded to 4 decimals; null when dividing by 0.
 *       401:
 *         description: Not authenticated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/stats', asyncHandler(fnGetStats));

/**
 * @swagger
 * /api/v1/application/create:
 *   post:
 *     tags: [Application]
 *     summary: Create a new job application entry
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Application'
 *     responses:
 *       201:
 *         description: Job application created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/create', asyncHandler(fnCreate));

/**
 * @swagger
 * /api/v1/application/update:
 *   put:
 *     tags: [Application]
 *     summary: Update an existing job application entry
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Application'
 *     responses:
 *       200:
 *         description: Job application updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/update', asyncHandler(fnUpdate));

/**
 * @swagger
 * /api/v1/application/delete/{id}:
 *   delete:
 *     tags: [Application]
 *     summary: Delete a job application entry by ID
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
 *         description: Job application deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.delete(
  '/delete/:id',
  (req: Request, _res: Response, next: NextFunction) => {
    req.params['collection'] = Collections.APPLICATION;
    next();
  },
  asyncHandler(baseDelete),
);

/**
 * @swagger
 * /api/v1/application/restore/{id}:
 *   post:
 *     tags: [Application]
 *     summary: Restore a soft-deleted job application entry by ID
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
 *         description: Job application restored
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post(
  '/restore/:id',
  (req: Request, _res: Response, next: NextFunction) => {
    req.params['collection'] = Collections.APPLICATION;
    next();
  },
  asyncHandler(baseRestore),
);

export default router;
