/** Turns any thrown error into a consistent JSON response. */
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors.js';
import { createLogger } from '../lib/logger.js';

const log = createLogger('http');

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Invalid request', details: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  const status = (err as any)?.status === 429 ? 429 : 500;
  log.error(`${req.method} ${req.path} failed`, (err as Error)?.stack ?? err);
  res.status(status).json({ error: status === 429 ? 'MiniU is a little busy — try again in a moment.' : 'Something went wrong' });
}

export const notFoundHandler = (_req: Request, res: Response) => res.status(404).json({ error: 'Route not found' });
