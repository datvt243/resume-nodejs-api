/**
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */

import { _log } from '.';
import bcrypt from 'bcrypt';

// 12 rounds (~220 ms per op); 4 only inside a Jest worker (JEST_WORKER_ID is set by Jest alone, never by a deploy),
// or bcrypt-heavy integration tests pass the 5 s timeout under full-suite load.
const saltRounds = process.env['JEST_WORKER_ID'] ? 4 : 12;

export const bcryptGenerateSalt = async (pass: string): Promise<string> => {
  try {
    const salt = await bcrypt.genSalt(saltRounds);
    const hash = await bcrypt.hash(pass, salt);
    return hash;
  } catch {
    _log('Error hashing password');
    throw new Error('Failed to hash password');
  }
};

export const bcryptCompareHash = async (str: string, hash: string): Promise<boolean> => {
  if (!str || !hash) return false;
  try {
    return Boolean(await bcrypt.compare(str, hash)); // make sure alway return boolean
  } catch {
    _log('Error comparing hash:');
    return false;
  }
};
