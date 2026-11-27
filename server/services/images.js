/** Tratamento das fotos enviadas pelo painel: valida, corrige a rotação, reduz e converte. */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { HttpError } from './errors.js';

const ACCEPTED = new Set(['jpeg', 'png', 'webp']);

export async function saveImage(buffer, uploadsDir) {
  const invalid = new HttpError(400, 'Envie uma foto nos formatos JPG, PNG ou WebP.');
  let output;
  try {
    const image = sharp(buffer, { limitInputPixels: 60_000_000 });
    const { format } = await image.metadata();
    if (!ACCEPTED.has(format)) throw invalid;
    // A conversão descarta os metadados da câmera, inclusive a localização GPS.
    output = await image
      .rotate()
      .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw invalid;
  }
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(8).toString('hex')}.webp`;
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, name), output, { flag: 'wx' });
  return `/uploads/${name}`;
}

/**
 * Apaga envios que ficaram sem uso (foto substituída ou removida).
 * Arquivos recentes são preservados, pois podem pertencer a um formulário ainda não salvo.
 * Fotos usadas por alguma cópia de segurança também são preservadas, para a restauração funcionar.
 */
export async function removeUnusedUploads({ uploadsDir, backupDir, data, minAgeMs = 24 * 3600 * 1000 }) {
  let files;
  try {
    files = await fs.readdir(uploadsDir);
  } catch {
    return;
  }
  let references = JSON.stringify(data);
  for (const name of await fs.readdir(backupDir).catch(() => [])) {
    references += await fs.readFile(path.join(backupDir, name), 'utf8').catch(() => '');
  }
  await Promise.all(
    files
      .filter((name) => name.endsWith('.webp') && !references.includes(`/uploads/${name}`))
      .map(async (name) => {
        const target = path.join(uploadsDir, name);
        const stats = await fs.stat(target).catch(() => null);
        if (stats && Date.now() - stats.mtimeMs > minAgeMs) await fs.rm(target, { force: true });
      }),
  );
}
