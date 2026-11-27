import crypto from 'node:crypto';
import { HttpError } from '../services/errors.js';

export function requireAuth(req, _res, next) {
  if (!req.session?.isAdmin) return next(new HttpError(401, 'Faça login para continuar.'));
  next();
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Exige o token da sessão em toda alteração (proteção contra CSRF). */
export function requireCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const sent = Buffer.from(String(req.get('x-csrf-token') || ''));
  const expected = Buffer.from(String(req.session?.csrfToken || ''));
  if (!expected.length || sent.length !== expected.length || !crypto.timingSafeEqual(sent, expected)) {
    return next(new HttpError(403, 'Sessão de segurança inválida. Recarregue a página.'));
  }
  next();
}
