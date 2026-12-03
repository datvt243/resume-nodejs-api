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
    _id: { type: ObjectId, required: false },
    email: {
      type: String,
      default: '',
      required: [false, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email không đúng định dạng'],
      unique: true,
      sparse: true,
      index: true,
    },
    // Hidden from every query by default; only code that compares the hash opts in with `.select('+password')`.
    password: { type: String, default: '', select: false, required: [false, 'Password is required'] },

    firstName: { type: String, default: '', required: false },
    lastName: { type: String, default: '', required: false },

    gender: { type: Boolean, default: 0, required: false },
    marital: { type: Boolean, default: 0, required: false },
    birthday: { type: Number, default: 0, min: 0, required: false },
    address: { type: String, default: '' },

    phone: { type: String, default: '', required: false },
    introduction: { type: localizedTextSchema, default: () => ({}) },
    socialMedia: {
      github: { type: String, required: false },
      linkedin: { type: String, required: false },
      website: { type: String, required: false },
    },
    // CV file đã upload (khác với PDF export live-generate ở /download-pdf)
    cvFile: {
      originalName: { type: String, required: false },
      uploadedAt: { type: Number, required: false },
    },
    // tên file khi download CV (PDF/DOCX); rỗng → tên mặc định từ họ tên + headline
    cvFileName: { type: String, default: '' },
    // hiển thị public tại GET /api/me/:email hay không, default true để giữ nguyên hành vi cũ
    isPublic: { type: Boolean, default: true, required: false },
    // vanity slug cho public profile — không phải PII như email, an toàn hơn để share
    slug: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug không đúng định dạng'],
      unique: true,
      sparse: true,
      index: true,
    },
    // đã xác thực email chưa — không chặn login, chỉ để frontend tự quyết định hiển thị
    emailVerified: { type: Boolean, default: false, required: false },
    // opt-in weekly visit digest email; visitDigestSentWeek = ISO week already mailed, server-owned
    visitDigestEmail: { type: Boolean, default: false },
    visitDigestSentWeek: { type: String, default: null },
    // soft-delete — null nghĩa là chưa xoá
    deletedAt: { type: Number, default: null },
  },
  { timestamps: true },
);

const Candidate = mongoose.model('candidate', schema);

export default Candidate;
