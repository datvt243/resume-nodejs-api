/**
 * Multer config for project/certificate/award image uploads. Stores to
 * disk under `src/public/uploads/images/` — same public/static pattern
 * already used for PDF export and CV upload. Unlike the CV upload
 * (private, served only through an authenticated route), these images
 * belong to a candidate's public portfolio (shown on `GET /api/me/:email`)
 * — a plain static URL is intentional here, not the same trust-boundary
 * gap recorded as a Trap for `/uploads/cv/*`. Anyone holding the URL can
 * fetch the file even after the profile goes private or the entry is
 * soft-deleted; the unguessable filename is what keeps it from being found.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { Request } from 'express';

/**
 * Anchored to __dirname, not a bare relative literal — resolves to
 * `src/public/uploads/images/` when running from source and
 * `dist/public/uploads/images/` when running compiled, matching exactly
 * what `express.static(path.join(__dirname, 'public'))` serves in
 * `src/server.ts` (fix-hardcoded-src-public-write-paths,
 * doctrine/domains/PROJECT.md — a bare `src/...` literal never matched
 * what's actually served in a compiled deploy, meaning these "public
 * portfolio" images were silently unreachable via their own static URL
 * outside a dev/ts-node run).
 */
export const IMAGE_UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads', 'images');
export const IMAGE_MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per file
export const IMAGE_MAX_FILES = 5; // per request

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(IMAGE_UPLOAD_DIR)) fs.mkdirSync(IMAGE_UPLOAD_DIR, { recursive: true });
    cb(null, IMAGE_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    /**
     * 128 random bits and nothing else: the static URL is the only access
     * control, so the name must be unguessable and must not leak the record
     * id or upload time. Only the extension comes from the client's filename,
     * and `fileFilter` allow-lists it (path traversal / content-type risk).
     */
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomBytes(16).toString('hex')}${ext}`);
  },
});

/**
 * Real content-type check, not just whatever the client's multipart
 * request claims — checked on both mimetype and extension, same
 * discipline as uploadCV.middleware.ts.
 */
const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const isImageMime = file.mimetype.startsWith('image/');
  const isAllowedExt = ALLOWED_EXTENSIONS.includes(path.extname(file.originalname).toLowerCase());
  if (isImageMime && isAllowedExt) return cb(null, true);
  cb(new Error('INVALID_FILE_TYPE'));
};

export const uploadImagesMiddleware = multer({
  storage,
  limits: { fileSize: IMAGE_MAX_FILE_SIZE, files: IMAGE_MAX_FILES },
  fileFilter,
}).array('images', IMAGE_MAX_FILES);
