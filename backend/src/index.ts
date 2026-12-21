/**
 * MiniU backend entry point.
 *
 *   /api/health          liveness (also hit by the 13-min keep-alive)
 *   /api/auth/*          Google OAuth + demo sign-in
 *   /api/webhooks/*      Gmail Pub/Sub push
 *   /api/*               authenticated app API
 */
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env, isGoogleConfigured } from './config/env.js';
import { migrate } from './db/migrate.js';
import { pool } from './db/pool.js';
import { createLogger } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { appRouter } from './routes/app.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { webhookRouter } from './routes/webhook.routes.js';
import { startScheduler } from './services/scheduler.js';

const log = createLogger('server');
const app = express();

app.set('trust proxy', 1); // Render sits behind a proxy
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'miniu', uptime: Math.round(process.uptime()) }));
app.use('/api/auth', authRouter);
app.use('/api/webhooks', webhookRouter);
app.use('/api', appRouter);
app.use(notFoundHandler);
app.use(errorHandler);

async function main() {
  await migrate();
  const server = app.listen(env.PORT, () => {
    log.info(`MiniU API listening on :${env.PORT} (model ${env.GROQ_MODEL}, google ${isGoogleConfigured ? 'on' : 'demo-only'})`);
  });
  startScheduler();

  const shutdown = () => {
    log.info('Shutting down…');
    server.close(() => pool.end().then(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  log.error('Failed to start', err);
  process.exit(1);
});
