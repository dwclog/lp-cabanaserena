/**
 * Armazenamento em arquivo JSON.
 *
 * Garantias:
 *  - Escritas em fila (uma de cada vez), cada uma partindo da versão mais recente do arquivo.
 *  - Gravação atômica: escreve em um arquivo temporário, força a ida ao disco e só então
 *    substitui o db.json. Uma queda no meio do processo nunca deixa o arquivo pela metade.
 *  - Cópia de segurança antes de cada alteração (30 mais recentes) e uma por dia (30 dias).
 *  - Um db.json ilegível nunca é sobrescrito: a operação falha e avisa.
 *
 * A fila vive na memória: execute apenas UMA instância do servidor.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { HttpError } from './errors.js';

const MAX_BACKUPS = 30; // últimas alterações
const MAX_DAILY = 30; // um retrato por dia
const REQUIRED_KEYS = [
  'meta', 'availability', 'tariff', 'packages', 'amenities',
  'outdoor', 'childrenInfo', 'gallery', 'faq', 'generalInfo',
];

export function createStore({ dataDir, defaultDbFile }) {
  const file = path.join(dataDir, 'db.json');
  const backupDir = path.join(dataDir, 'backups');
  let queue = Promise.resolve();
  let sequence = 0;

  async function init() {
    await fs.mkdir(backupDir, { recursive: true });
    try {
      await fs.access(file);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      // Se há cópias de segurança, o banco sumiu: não recomeçar do zero sem avisar.
      if ((await fs.readdir(backupDir)).some((name) => name.endsWith('.json'))) {
        throw new Error(`${file} não foi encontrado. Restaure uma cópia da pasta ${backupDir}.`);
      }
      // Primeira execução (ou disco novo na hospedagem): cria a partir do modelo.
      const seed = await fs.readFile(defaultDbFile, 'utf8');
      await writeAtomic(seed);
    }
    await read(); // falha cedo se o arquivo estiver danificado
  }

  async function read() {
    let data;
    try {
      data = JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (error) {
      throw new Error(
        `Não foi possível ler ${file} (${error.message}). ` +
          `Restaure uma cópia da pasta ${backupDir}.`,
      );
    }
    const missing = REQUIRED_KEYS.filter((key) => data?.[key] === undefined);
    if (missing.length) {
      throw new Error(`db.json incompleto: faltam os campos ${missing.join(', ')}.`);
    }
    return data;
  }

  async function renameWithRetry(from, to) {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await fs.rename(from, to);
      } catch (error) {
        // No Windows, antivírus ou editores podem travar o arquivo por instantes.
        if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code) || attempt >= 6) throw error;
        await new Promise((done) => setTimeout(done, attempt * 40));
      }
    }
  }

  async function writeAtomic(contents) {
    sequence += 1;
    const temp = `${file}.${process.pid}.${sequence}.tmp`;
    try {
      const handle = await fs.open(temp, 'w', 0o600);
      try {
        await handle.writeFile(contents, 'utf8');
        await handle.sync();
      } finally {
        await handle.close();
      }
      await renameWithRetry(temp, file);
    } finally {
      await fs.rm(temp, { force: true });
    }
  }

  async function prune(pattern, keep) {
    const found = (await fs.readdir(backupDir)).filter((name) => pattern.test(name)).sort();
    await Promise.all(
      found.slice(0, Math.max(0, found.length - keep)).map((name) => fs.rm(path.join(backupDir, name), { force: true })),
    );
  }

  async function backup() {
    // Primeira alteração do dia: guarda como o banco estava antes dela.
    const daily = path.join(backupDir, `diario-${new Date().toISOString().slice(0, 10)}.json`);
    await fs.copyFile(file, daily, fs.constants.COPYFILE_EXCL).catch((error) => {
      if (error.code !== 'EEXIST') throw error;
    });
    await prune(/^diario-.*\.json$/, MAX_DAILY);

    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    sequence += 1;
    await fs.copyFile(file, path.join(backupDir, `db-${stamp}-${String(sequence).padStart(6, '0')}.json`));
    await prune(/^db-.*\.json$/, MAX_BACKUPS);
  }

  /**
   * Altera o banco com segurança. `mutate` recebe os dados atuais, modifica o que for
   * necessário e pode devolver um valor. Se lançar erro, nada é gravado.
   */
  function update(mutate) {
    const task = queue.then(async () => {
      const data = await read();
      const result = await mutate(data);
      data.meta.updatedAt = new Date().toISOString();
      await backup();
      await writeAtomic(`${JSON.stringify(data, null, 2)}\n`);
      return { data, result };
    });
    queue = task.catch(() => {});
    return task;
  }

  /**
   * Altera uma seção protegida por número de revisão: impede que uma tela antiga
   * (outra aba ou outro aparelho) apague alterações mais recentes.
   */
  function updateSection(section, expectedRevision, mutate) {
    return update(async (data) => {
      const current = data.meta.revisions[section] ?? 0;
      if (expectedRevision !== current) {
        throw new HttpError(
          409,
          'Estas informações foram alteradas em outra aba ou aparelho. Recarregue os dados e tente novamente.',
        );
      }
      const result = await mutate(data);
      data.meta.revisions[section] = current + 1;
      return result;
    });
  }

  return { file, backupDir, init, read, update, updateSection };
}
