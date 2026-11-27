/** Rotas administrativas: exigem sessão autenticada e token CSRF. */
import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import * as validate from '../services/validators.js';
import { HttpError } from '../services/errors.js';
import { removeUnusedUploads, saveImage } from '../services/images.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';

export function adminRoutes(store, config) {
  const router = Router();
  router.use(requireAuth, requireCsrf);

  /** Responde com os dados atualizados e limpa fotos sem uso em segundo plano. */
  const reply = (res, data, status = 200) => {
    res.status(status).json(data);
    removeUnusedUploads({ uploadsDir: config.uploadsDir, backupDir: store.backupDir, data }).catch((error) =>
      console.warn('Limpeza de fotos:', error.message),
    );
  };

  router.get('/data', async (_req, res) => res.json(await store.read()));

  // Calendário: envia apenas as diferenças, nunca a lista inteira.
  router.patch('/availability', async (req, res) => {
    const { block, unblock } = validate.availabilityChange(req.body);
    const { data } = await store.update((db) => {
      const dates = new Set(db.availability.blockedDates);
      block.forEach((date) => dates.add(date));
      unblock.forEach((date) => dates.delete(date));
      db.availability.blockedDates = [...dates].sort();
      db.meta.revisions.availability = (db.meta.revisions.availability ?? 0) + 1;
    });
    reply(res, data);
  });

  router.put('/tariff', async (req, res) => {
    validate.object(req.body, ['revision', 'value']);
    const value = validate.tariff(req.body.value);
    const { data } = await store.updateSection('tariff', validate.revision(req.body.revision), (db) => {
      db.tariff = value;
    });
    reply(res, data);
  });

  router.put('/sections/:section', async (req, res) => {
    const { section } = req.params;
    if (!Object.hasOwn(validate.SECTIONS, section)) throw new HttpError(404, 'Seção não encontrada.');
    validate.object(req.body, ['revision', 'value']);
    const value = validate.SECTIONS[section](req.body.value);
    const { data } = await store.updateSection(section, validate.revision(req.body.revision), (db) => {
      db[section] = value;
    });
    reply(res, data);
  });

  router.patch('/general', async (req, res) => {
    validate.object(req.body, ['revision', 'changes']);
    const changes = validate.generalInfo(req.body.changes);
    const { data } = await store.updateSection('generalInfo', validate.revision(req.body.revision), (db) => {
      Object.assign(db.generalInfo, changes);
    });
    reply(res, data);
  });

  router.post('/packages', async (req, res) => {
    const fields = validate.packageData(req.body);
    const { data } = await store.update((db) => {
      if (db.packages.length >= 40) throw new HttpError(400, 'Limite de 40 pacotes atingido.');
      db.packages.push({ id: `pacote-${crypto.randomBytes(6).toString('hex')}`, revision: 0, ...fields });
    });
    reply(res, data, 201);
  });

  const findPackage = (db, packageId) => {
    const found = db.packages.find((item) => item.id === packageId);
    if (!found) throw new HttpError(404, 'Pacote não encontrado.');
    return found;
  };

  router.patch('/packages/:id', async (req, res) => {
    validate.object(req.body, ['revision', 'changes']);
    const expected = validate.revision(req.body.revision);
    const changes = validate.packageData(req.body.changes, { partial: true });
    const { data } = await store.update((db) => {
      const item = findPackage(db, req.params.id);
      if (item.revision !== expected) {
        throw new HttpError(409, 'Este pacote foi alterado em outra aba ou aparelho. Recarregue os dados.');
      }
      Object.assign(item, changes, { revision: item.revision + 1 });
    });
    reply(res, data);
  });

  router.delete('/packages/:id', async (req, res) => {
    const { data } = await store.update((db) => {
      findPackage(db, req.params.id);
      db.packages = db.packages.filter((item) => item.id !== req.params.id);
    });
    reply(res, data);
  });

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 0 },
  }).single('image');

  router.post('/uploads', upload, async (req, res) => {
    if (!req.file) throw new HttpError(400, 'Selecione uma foto.');
    res.status(201).json({ path: await saveImage(req.file.buffer, config.uploadsDir) });
  });

  return router;
}
