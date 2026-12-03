/**
 * Sends the weekly profile-visit digest and exits — run by a Render
 * cron job every Monday morning.
 *
 * Usage: npm run digest:visits (dev, ts-node) · npm run digest:visits:prod (after npm run build)
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
// Registers `@/` for the compiled dist/ run (server.ts does the same); must load before any `@/` import.
import 'module-alias/register';
import '../alias';
import dotenv from 'dotenv';
dotenv.config();

import connectMongo, { MongoDBConnection } from '@/database/mongo.db';
import { runVisitDigest } from '@/candidate/visitDigest.service';
import { logger } from '@/logger';

const run = async () => {
  if (!(await connectMongo())) {
    logger.error('[visitDigest] Failed to connect to MongoDB — aborting.');
    process.exitCode = 1;
    return;
  }
  try {
    logger.info(`[visitDigest] Sent ${await runVisitDigest()} digest(s).`);
  } finally {
    await MongoDBConnection.getInstance().disconnect();
  }
};

run()
  .catch((err: Error) => {
    logger.error('[visitDigest] Unexpected error', { err: err.message, stack: err.stack });
    process.exitCode = 1;
  })
  // Redis/logger handles may keep the event loop alive; the run is over either way.
  .finally(() => setTimeout(() => process.exit(), 1000).unref());
