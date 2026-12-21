/** JWT session auth. The mobile app sends `Authorization: Bearer <token>`. */
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { findUserById, type User } from '../db/users.js';
import { unauthorized } from '../lib/errors.js';

declare global {
  namespace Express {
    interface Request {
      user: User;
    }
  }
}

export const signSession = (userId: string) => jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: '30d' });

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) throw unauthorized('Missing token');
  let userId: string;
  try {
    userId = (jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload).sub!;
  } catch {
    throw unauthorized('Invalid or expired session');
  }
  const user = await findUserById(userId);
  if (!user) throw unauthorized('User no longer exists');
  req.user = user;
  next();
}
