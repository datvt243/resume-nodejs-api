/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import express, { Request, Response, NextFunction } from 'express';
import { asyncHandler } from '@/utils/asyncHandler';
import { Collections } from '@/types/base.type';
import { baseDelete, baseGetAll, baseRestore } from '@/candidate_profile/BaseController';
import { fnCreate, fnUpdate } from '@/candidate_profile/profile/profile.controller';
import { fnCreateShareLink, fnListShareLinks, fnRevokeShareLink } from '@/candidate_profile/profile/shareLink.controller';
import { ensureDefaultProfile } from '@/candidate_profile/profile/profile.service';
import { handleError } from '@/utils';

const router = express.Router();

/**
 * @swagger
 * /api/v1/profile:
 *   get:
 *     tags: [Profile]
 *     summary: List all CV profiles for the authenticated candidate
 *     description: A default "Tổng hợp" (All) profile containing every existing CV-section item is synthesized on first read if the candidate has none yet.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/PageParam'
 *       - $ref: '#/components/parameters/LimitParam'
 *       - $ref: '#/components/parameters/SortParam'
 *     responses:
 *       200:
 *         description: List of CV profiles. `data` is always an array; `meta` holds page/limit/total/totalPages (one page with everything when `limit` is omitted).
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
 *                         $ref: '#/components/schemas/Profile'
 */
router.get(
  '/',
  async (req: Request, _res: Response, next: NextFunction) => {
    req.body.collection = Collections.PROFILE;
    try {
      await ensureDefaultProfile(req.body.candidateId);
      next();
    } catch (err) {
      handleError({ err, next, lang: req.lang });
    }
  },
  asyncHandler(baseGetAll),
);

/**
 * @swagger
 * /api/v1/profile/create:
 *   post:
 *     tags: [Profile]
 *     summary: Create a new CV profile (named subset of Education/Experience/Project/Certificate/Award/Reference entries)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Profile'
 *     responses:
 *       201:
 *         description: CV profile created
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
 * /api/v1/profile/update:
 *   put:
 *     tags: [Profile]
 *     summary: Update an existing CV profile
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Profile'
 *     responses:
 *       200:
 *         description: CV profile updated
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
 * /api/v1/profile/delete/{id}:
 *   delete:
 *     tags: [Profile]
 *     summary: Delete a CV profile by ID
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
 *         description: CV profile deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.delete(
  '/delete/:id',
  (req: Request, _res: Response, next: NextFunction) => {
    req.params['collection'] = Collections.PROFILE;
    next();
  },
  asyncHandler(baseDelete),
);

/**
 * @swagger
 * /api/v1/profile/restore/{id}:
 *   post:
 *     tags: [Profile]
 *     summary: Restore a soft-deleted CV profile by ID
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
 *         description: CV profile restored
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post(
  '/restore/:id',
  (req: Request, _res: Response, next: NextFunction) => {
    req.params['collection'] = Collections.PROFILE;
    next();
  },
  asyncHandler(baseRestore),
);

/**
 * @swagger
 * /api/v1/profile/{id}/share:
 *   post:
 *     tags: [Profile]
 *     summary: Create an expiring share link to one of your own CV profiles
 *     description: The link opens `/api/me/{identifier}?share=<token>` (and its download-pdf/visit routes) filtered to this profile, even while the candidate is private. Unknown, foreign, deleted or malformed profile id → 404.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               expiresAt:
 *                 type: string
 *                 format: date-time
 *                 description: Must be in the future and at most 365 days ahead; default now + 30 days
 *               label:
 *                 type: string
 *                 maxLength: 100
 *                 description: Free text, e.g. the recruiter's name
 *     responses:
 *       201:
 *         description: Share link created
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/ShareLink'
 *       400:
 *         description: Validation error at `expiresAt` or `label`
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: Not one of your non-deleted CV profiles
 *   get:
 *     tags: [Profile]
 *     summary: List a CV profile's share links (incl. expired and revoked), newest first
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - $ref: '#/components/parameters/PageParam'
 *       - $ref: '#/components/parameters/LimitParam'
 *     responses:
 *       200:
 *         description: "`data` is an array of share links; `meta` holds page/limit/total/totalPages"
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
 *                         $ref: '#/components/schemas/ShareLink'
 *       404:
 *         description: Not one of your non-deleted CV profiles
 */
router.post('/:id/share', asyncHandler(fnCreateShareLink));
router.get('/:id/share', asyncHandler(fnListShareLinks));

/**
 * @swagger
 * /api/v1/profile/{id}/share/{shareId}:
 *   delete:
 *     tags: [Profile]
 *     summary: Revoke a share link; it stops working immediately (kept in the list with `revokedAt`)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: shareId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Revoked (revoking an already revoked link also answers 200)
 *       404:
 *         description: Not a share link of that CV profile of yours
 */
router.delete('/:id/share/:shareId', asyncHandler(fnRevokeShareLink));

export default router;
