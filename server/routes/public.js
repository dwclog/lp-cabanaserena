/** Rotas públicas: SOMENTE LEITURA. */
import { Router } from 'express';
import { todayISO } from '../../shared/dates.js';

/** Monta o que o visitante pode ver (sem pacotes desativados nem dados internos). */
export function publicView(data) {
  const { meta, availability, packages, ...rest } = data;
  return { ...rest, packages: packages.filter((item) => item.active) };
}

const upcoming = (dates) => {
  const today = todayISO();
  return dates.filter((date) => date >= today);
};

export function publicRoutes(store) {
  const router = Router();

  router.get('/site', async (_req, res) => {
    res.json(publicView(await store.read()));
  });

  router.get('/availability', async (_req, res) => {
    const data = await store.read();
    res.json({ today: todayISO(), blockedDates: upcoming(data.availability.blockedDates) });
  });

  return router;
}
