import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { HttpError } from '../services/errors.js';
import { isValidHash, verifyPassword } from '../services/password.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';

export function authRoutes(config) {
  const router = Router();

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.loginMaxAttempts,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) =>
      res.status(429).json({ error: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' }),
  });

  router.get('/session', (req, res) => {
    const authenticated = Boolean(req.session?.isAdmin);
    res.json({
      authenticated,
      csrfToken: authenticated ? req.session.csrfToken : null,
      configured: isValidHash(config.adminPasswordHash),
    });
  });

  router.post('/login', loginLimiter, async (req, res, next) => {
    // Exigir JSON impede o envio por formulários de outros sites.
    if (!req.is('application/json')) throw new HttpError(415, 'Formato não aceito.');
    if (!isValidHash(config.adminPasswordHash)) {
      throw new HttpError(503, 'Acesso administrativo ainda não configurado. Rode "npm run set-password".');
    }
    if (config.cookieSecure === true && !req.secure) {
      throw new HttpError(
        500,
        'COOKIE_SECURE=true exige HTTPS. Acesse por https e confira a variável TRUST_PROXY no servidor.',
      );
    }
    const password = req.body?.password;
    if (typeof password !== 'string' || !password || password.length > 200) {
      throw new HttpError(400, 'Informe a senha.');
    }
    if (!(await verifyPassword(password, config.adminPasswordHash))) {
      throw new HttpError(401, 'Senha incorreta.');
    }
    // Nova sessão a cada login (evita fixação de sessão).
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.isAdmin = true;
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        res.json({ authenticated: true, csrfToken: req.session.csrfToken, configured: true });
      });
    });
  });

  router.post('/logout', requireAuth, requireCsrf, (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie('cs.sid', { path: '/' });
      res.json({ authenticated: false });
    });
  });

  return router;
}
