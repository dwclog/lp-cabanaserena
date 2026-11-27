import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

const resolve = (value, fallback) => path.resolve(ROOT, value || fallback);

export function loadConfig(overrides = {}) {
  const env = { ...process.env, ...overrides };
  const production = env.NODE_ENV === 'production';

  let sessionSecret = env.SESSION_SECRET;
  if (!sessionSecret || sessionSecret.length < 32) {
    if (production) {
      throw new Error('Defina SESSION_SECRET (mínimo de 32 caracteres). Rode "npm run set-password".');
    }
    sessionSecret = crypto.randomBytes(48).toString('hex');
  }

  let cookieSecure = 'auto';
  if (env.COOKIE_SECURE === 'true') cookieSecure = true;
  if (env.COOKIE_SECURE === 'false') cookieSecure = false;

  return {
    production,
    port: Number(env.PORT) || 3001,
    host: env.HOST || '0.0.0.0',
    adminPasswordHash: env.ADMIN_PASSWORD_HASH || '',
    sessionSecret,
    sessionHours: Number(env.SESSION_HOURS) || 8,
    cookieSecure,
    trustProxy: Number(env.TRUST_PROXY) || 0,
    loginMaxAttempts: Number(env.LOGIN_MAX_ATTEMPTS) || 8,
    dataDir: resolve(env.DATA_DIR, 'data'),
    uploadsDir: resolve(env.UPLOADS_DIR, 'data/uploads'),
    imagesDir: path.join(ROOT, 'public', 'images'),
    distDir: path.join(ROOT, 'dist'),
    defaultDbFile: path.join(ROOT, 'server', 'defaults', 'db.default.json'),
  };
}
