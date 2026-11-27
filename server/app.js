import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import compression from 'compression';
import { createStore } from './services/store.js';
import { MemorySessionStore } from './services/sessionStore.js';
import { publicRoutes } from './routes/public.js';
import { authRoutes } from './routes/auth.js';
import { adminRoutes } from './routes/admin.js';

export async function createApp(config) {
  const store = createStore(config);
  await store.init();
  fs.mkdirSync(config.uploadsDir, { recursive: true });

  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          frameSrc: ['https://www.google.com', 'https://www.openstreetmap.org'],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          // permite testar pela rede local em http
          upgradeInsecureRequests: null,
        },
      },
      // o mapa incorporado precisa receber a origem do site
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );
  app.use(compression());

  // ---------- API ----------
  const api = express.Router();
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.use(express.json({ limit: '200kb' }));
  api.use(publicRoutes(store)); // sem sessão e sem escrita

  const sessions = session({
    name: 'cs.sid',
    secret: config.sessionSecret,
    store: new MemorySessionStore(),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.cookieSecure,
      maxAge: config.sessionHours * 3600 * 1000,
    },
  });
  api.use('/auth', sessions, authRoutes(config));
  api.use('/admin', sessions, adminRoutes(store, config));
  api.use((_req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));
  app.use('/api', api);

  // ---------- Fotos ----------
  const missing = (_req, res) => res.status(404).type('txt').send('Imagem não encontrada.');
  app.use('/uploads', express.static(config.uploadsDir, { maxAge: '30d', immutable: true, fallthrough: true }), missing);
  // Servidas direto de public/images: fotos novas aparecem sem recompilar o site.
  app.use('/images', express.static(config.imagesDir, { maxAge: '10m', fallthrough: true }), missing);

  // ---------- Site compilado ----------
  const indexFile = path.join(config.distDir, 'index.html');
  app.use('/assets', express.static(path.join(config.distDir, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(config.distDir, { index: false }));
  app.get('/{*splat}', (req, res) => {
    const hidden = req.path.includes('/.'); // ex.: /.env
    if (hidden || req.path.startsWith('/assets/') || req.path.startsWith('/data/') || path.extname(req.path)) {
      return res.status(404).end();
    }
    if (!fs.existsSync(indexFile)) {
      return res.status(503).type('txt').send('Site ainda não compilado. Rode "npm run build" (ou use "npm run dev").');
    }
    if (req.path.startsWith('/admin')) res.set('X-Robots-Tag', 'noindex, nofollow');
    res.set('Cache-Control', 'no-cache').sendFile(indexFile);
  });

  // ---------- Erros ----------
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    let status = error.status || error.statusCode || 500;
    let message = error.expose ? error.message : 'Não foi possível concluir a operação.';
    if (error.name === 'MulterError') {
      status = 400;
      message = error.code === 'LIMIT_FILE_SIZE' ? 'A foto deve ter no máximo 15 MB.' : 'Envio de arquivo inválido.';
    }
    if (error.type === 'entity.parse.failed') message = 'Os dados enviados são inválidos.';
    if (error.type === 'entity.too.large') message = 'Os dados enviados são grandes demais.';
    if (status >= 500) console.error(error);
    res.status(status).json({ error: message });
  });

  return { app, store };
}
