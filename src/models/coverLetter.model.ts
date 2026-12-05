/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import mongoose from 'mongoose';
import { localizedTextSchema } from '@/models/part';
const Schema = mongoose.Schema;
const ObjectId = mongoose.Schema.Types.ObjectId;

const schema = new Schema(
  {
    _id: ObjectId,
    // List label only; never rendered in the exported letter.
    title: { type: String, default: '' },
    body: { type: localizedTextSchema, default: () => ({}) },
    // Kept (not nulled) if that application is soft-deleted later.
    applicationId: { type: ObjectId, default: null, ref: 'application' },
    candidateId: { type: ObjectId, required: [true, 'Vui lòng nhập ID ứng viên'], ref: 'candidate' },
    // soft-delete — null nghĩa là chưa xoá
    deletedAt: { type: Number, default: null },
  },
  { timestamps: true },
);

// Every query filters on candidateId + soft-delete; the prefix also serves candidateId-only lookups.
schema.index({ candidateId: 1, deletedAt: 1 });

const CoverLetter = mongoose.model('coverLetter', schema);

export default CoverLetter;
