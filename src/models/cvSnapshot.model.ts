/**
 * A frozen copy of the resolved CV an owner exported as PDF/DOCX, so they
 * can later see exactly which version went to which company.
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
    // Same object `download-pdf?format=json` returns as `data`; never updated after create.
    data: { type: Schema.Types.Mixed, required: true },
    template: { type: String, enum: ['classic', 'modern', 'ats'], required: true },
    format: { type: String, enum: ['pdf', 'docx'], required: true },
    lang: { type: String, enum: ['vi', 'en'], required: true },
    // Profile actually applied; null = unfiltered export.
    profileId: { type: ObjectId, default: null, ref: 'profile' },
  },
  // Mixed `data` would otherwise drop empty objects such as an empty generalInformation.
  { timestamps: true, minimize: false },
);

// Owner list + retention sweep (newest first); the prefix also serves the account-delete cleanup.
schema.index({ candidateId: 1, createdAt: -1 });

const CvSnapshot = mongoose.model('cvSnapshot', schema);

export default CvSnapshot;
