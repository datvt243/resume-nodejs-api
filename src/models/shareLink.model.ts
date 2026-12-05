/**
 * An expiring, revocable link to one CV profile, opened with `?share=<token>`
 * on the public profile routes even while the candidate is private.
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import mongoose from 'mongoose';
const Schema = mongoose.Schema;
const ObjectId = mongoose.Schema.Types.ObjectId;

const schema = new Schema(
  {
    candidateId: { type: ObjectId, required: true, ref: 'candidate' },
    profileId: { type: ObjectId, required: true, ref: 'profile' },
    // Stored raw like the reset/verify tokens, so the owner's list can show the link again.
    token: { type: String, required: true, unique: true },
    label: { type: String, default: null },
    expiresAt: { type: Date, required: true },
    viewCount: { type: Number, default: 0 },
    // Revoke keeps the document, so visits recorded through it still resolve.
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Owner list (one profile's links, newest first); the prefix also serves the account-delete cleanup.
schema.index({ candidateId: 1, profileId: 1, createdAt: -1 });

const ShareLink = mongoose.model('shareLink', schema);

export default ShareLink;
