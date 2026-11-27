/**
 * Hash de senha com scrypt (nativo do Node.js).
 * Formato: scrypt:N:r:p:sal:hash  (sem o caractere "$", que alguns painéis interpretam).
 */
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const PARAMS = { N: 2 ** 15, r: 8, p: 1 };
const KEY_LENGTH = 64;
const options = ({ N, r, p }) => ({ N, r, p, maxmem: 128 * N * r * 2 });

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, options(PARAMS));
  return ['scrypt', PARAMS.N, PARAMS.r, PARAMS.p, salt.toString('base64url'), key.toString('base64url')].join(':');
}

export function isValidHash(stored) {
  return /^scrypt:\d+:\d+:\d+:[\w-]{16,}:[\w-]{40,}$/.test(stored || '');
}

export async function verifyPassword(password, stored) {
  if (!isValidHash(stored)) return false;
  const [, N, r, p, salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'base64url');
  const key = await scrypt(
    password.normalize('NFKC'),
    Buffer.from(salt, 'base64url'),
    expected.length,
    options({ N: Number(N), r: Number(r), p: Number(p) }),
  );
  return crypto.timingSafeEqual(key, expected);
}
