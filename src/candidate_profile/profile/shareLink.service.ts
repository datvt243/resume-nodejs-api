/**
 * Expiring, revocable share links to one CV profile: the owner's
 * create/list/revoke, and the token lookup the public routes use.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import { randomBytes } from 'crypto';

import { idQuerySafe, shareLinkQuerySafe } from '@/utils/querySafe';
import { listMeta } from '@/services';
import * as MODELS from '@/models';

const OBJECT_ID = /^[a-f\d]{24}$/i;
const OWNER_FIELDS = '_id token label expiresAt viewCount revokedAt createdAt';

export const handlerCreate = async ({
  candidateId,
  profileId,
  expiresAt,
  label,
}: {
  candidateId: string;
  profileId: string;
  expiresAt: Date;
  label?: string | null | undefined;
}) => {
  const link = await MODELS.ShareLink.create({ candidateId, profileId, token: randomBytes(32).toString('hex'), expiresAt, label: label || null });
  return MODELS.ShareLink.findById(link._id, OWNER_FIELDS).lean().exec();
};

export const handlerList = async ({ candidateId, profileId, page, limit }: { candidateId: string; profileId: string; page: number; limit: number }) => {
  const filter = { candidateId, profileId };
  const [links, total] = await Promise.all([
    // `_id` breaks createdAt ties so a link never shows on two pages.
    MODELS.ShareLink.find(filter, OWNER_FIELDS).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean().exec(),
    MODELS.ShareLink.countDocuments(filter).exec(),
  ]);
  return { data: links, meta: listMeta(total, page, limit) };
};

/** Revokes one link of that profile; null when it isn't one. Revoking twice is a no-op. */
export const handlerRevoke = async ({ candidateId, profileId, shareId }: { candidateId: string; profileId: string; shareId: unknown }) => {
  if (typeof shareId !== 'string' || !OBJECT_ID.test(shareId)) return null;
  const query = idQuerySafe.safeQuery({}, { _id: shareId });
  if (!('_id' in query)) return null;
  const filter = { ...query, candidateId, profileId };
  await MODELS.ShareLink.updateOne({ ...filter, revokedAt: null }, { revokedAt: new Date() }).exec();
  return MODELS.ShareLink.findOne(filter, OWNER_FIELDS).lean().exec();
};

/**
 * The link behind a public `share` token, or null when it is unknown,
 * malformed, revoked, expired (strict `>`), or its CV profile is deleted.
 * Callers must still check the link's candidate is the one being viewed.
 */
export const findActiveShareLink = async (token: unknown) => {
  const query = shareLinkQuerySafe.safeQuery({}, { token });
  if (!('token' in query)) return null;
  const link = await MODELS.ShareLink.findOne({ ...query, revokedAt: null, expiresAt: { $gt: new Date(Date.now()) } }).exec();
  if (!link) return null;
  const profile = await MODELS.Profile.exists({ _id: link.profileId, candidateId: link.candidateId, deletedAt: null });
  return profile ? link : null;
};

/** Public routes: a public candidate, or any candidate through an active share link of their own. */
export const canViewPublicly = (data: { _id?: unknown; isPublic?: boolean | null | undefined } | null | undefined, link: { candidateId: unknown } | null): boolean =>
  !!data && (link ? String(data._id) === String(link.candidateId) : data.isPublic !== false);
