/** Google Pub/Sub push endpoint for Gmail notifications. */
import { Router } from 'express';
import { env } from '../config/env.js';
import { createLogger } from '../lib/logger.js';
import { handlePubSubPush } from '../services/gmailWatcher.service.js';

const log = createLogger('webhook');
export const webhookRouter = Router();

webhookRouter.post('/gmail', (req, res) => {
  if (!env.PUBSUB_VERIFICATION_TOKEN || req.query.token !== env.PUBSUB_VERIFICATION_TOKEN) {
    return res.status(403).end();
  }
  // Ack immediately (Pub/Sub retries on slow responses), process in the background.
  res.status(204).end();
  handlePubSubPush(req.body).catch((err) => log.error('Gmail push processing failed', err));
});
