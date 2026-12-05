/**
 * Learning nodejs basic
 *
 * @author Đạt Võ <votan.it@gmail.com>
 * @see https://github.com/datvt243
 */
require('module-alias/register');
require('./alias');
import dotenv from 'dotenv';

import path from 'path';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';

import { errorsMiddleware, notFoundHandler, rateLimitMiddleware, startMemStoreCleanup, requestLogger, languageMiddleware, httpsRedirect } from '@/middlewares';
import { corsConfig, helmetConfig, swaggerSpec, REQUEST_BODY_LIMIT, trustProxySetting } from '@/config';
import { logger } from '@/logger';
import router from '@/routers';
import { initRedis } from '@/services/redis';
import { createShutdown } from '@/utils/gracefulShutdown';
import { moveLegacyCvUploads } from '@/middlewares/uploadCV.middleware';
import { startFollowUpReminders } from '@/candidate_profile/application/application.service';

dotenv.config();

/** The full middleware chain without listen/Redis/cleanup side effects, so the HTTP integration tests can drive it through supertest. */
export const createApp = () => {
  const app = express();

  // req.ip (rate-limit key) must be the real client, not Render's proxy.
  const trustProxyHops = trustProxySetting();
  if (trustProxyHops) app.set('trust proxy', trustProxyHops);

  app.use(requestLogger);
  app.use(httpsRedirect);
  app.use(helmet(helmetConfig()));

  // parse cookies (httpOnly JWT cookies) → req.cookies
  app.use(cookieParser());

  // resolve request language (Accept-Language) → req.lang / req.t(key)
  app.use(languageMiddleware);

  app.use(cors(corsConfig()));

  app.use(express.urlencoded({ extended: true, limit: REQUEST_BODY_LIMIT }));
  app.use(express.json({ limit: REQUEST_BODY_LIMIT }));

  /**
   * @swagger
   * /health:
   *   get:
   *     tags: [Health]
   *     summary: Health check
   *     responses:
   *       200:
   *         description: Service is healthy
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 status:
   *                   type: string
   *                   example: ok
   *                 timestamp:
   *                   type: string
   *                   format: date-time
   *                 uptime:
   *                   type: number
   */
  // Health check endpoint (exempt from rate limiting)
  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // API documentation (Swagger UI) - exempt from rate limiting
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/api-docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  app.use(rateLimitMiddleware);
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(router);
  app.use(notFoundHandler);
  app.use(errorsMiddleware);

  return app;
};

const runServer = async ({ portNumber }: { portNumber: number }) => {
  const app = createApp();

  const _env = process.env['NODE_ENV'] || 'development';
  /**
   * Respect LOCAL_PORT whenever it's actually set, in every environment —
   * it used to be silently ignored in production (always forced to 3008
   * regardless of LOCAL_PORT), which broke docker-compose.prod.yml's
   * port mapping when LOCAL_PORT carried .env.example's dev default
   * (fix-prod-port-ignores-local-port trap, doctrine/domains/PROJECT.md).
   * Only fall back to the env-specific default (3001 dev / 3008 prod,
   * same as before) when LOCAL_PORT is unset, so an existing deploy that
   * never set LOCAL_PORT keeps its current port unchanged.
   */
  const _portNumber = process.env['LOCAL_PORT'] ? portNumber : _env !== 'production' ? portNumber : 3008;

  // Initialize Redis for token blacklist (non-blocking)
  await initRedis();

  try {
    const moved = moveLegacyCvUploads();
    if (moved) logger.info(`[CV] Moved ${moved} legacy CV file(s) out of public/`);
  } catch (err) {
    logger.error('[CV] Failed to move legacy CV files out of public/', { err: (err as Error).message, stack: (err as Error).stack });
  }

  // Start in-memory store cleanup (no-op if Redis is available)
  try {
    startMemStoreCleanup();
  } catch (err) {
    logger.error('[RateLimit] Failed to start memStore cleanup', { err: (err as Error).message, stack: (err as Error).stack });
  }
  startFollowUpReminders();
  const server = app.listen(_portNumber, () => {
    logger.info(`App listening on port: ${_portNumber} - ${_env}`);
  });

  const shutdown = createShutdown(server);
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
};

const { LOCAL_PORT } = process.env;
import connectMongo from '@/database/mongo.db';

const startServer = async () => {
  try {
    const isConnected = await connectMongo();
    isConnected && runServer({ portNumber: parseInt(LOCAL_PORT || '3001', 10) });
  } catch (e) {
    logger.error(`Failed to start server`, { error: (e as Error).message, stack: (e as Error).stack });
  }
};

// Importing this module (tests) must not connect to Mongo, bind a port or install process-wide handlers.
if (require.main === module) {
  // Last safety net: Node ≥15 exits on an unhandled rejection; asyncHandler should make this unreachable.
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', { error: reason instanceof Error ? reason.message : String(reason), stack: reason instanceof Error ? reason.stack : undefined });
  });
  void startServer();
}
