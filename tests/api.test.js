import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { loadConfig } from '../server/config.js';
import { createApp } from '../server/app.js';
import { hashPassword } from '../server/services/password.js';
import { addDays, todayISO } from '../shared/dates.js';

const PASSWORD = 'senha-de-teste-123';
let dir;
let server;
let base;
let config;

async function start() {
  const { app } = await createApp(config);
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
}
const stop = () => new Promise((resolve) => server.close(resolve));

/** Cliente mínimo que guarda o cookie e o token CSRF. */
function client() {
  let cookie = '';
  let csrf = '';
  const call = async (method, url, body, extra = {}) => {
    const headers = { ...extra };
    if (cookie) headers.cookie = cookie;
    if (csrf && !('x-csrf-token' in headers)) headers['x-csrf-token'] = csrf;
    let payload = body;
    if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
      headers['content-type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const response = await fetch(base + url, { method, headers, body: payload });
    const set = response.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const type = response.headers.get('content-type') || '';
    const data = type.includes('json') ? await response.json() : await response.text();
    return { status: response.status, data, headers: response.headers };
  };
  call.login = async (password = PASSWORD) => {
    const result = await call('POST', '/api/auth/login', { password });
    if (result.status === 200) csrf = result.data.csrfToken;
    return result;
  };
  call.cookie = () => cookie;
  return call;
}

const readDb = async () => JSON.parse(await fs.readFile(path.join(dir, 'db.json'), 'utf8'));
const day = (n) => addDays(todayISO(), n);

before(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cabana-'));
  config = loadConfig({
    DATA_DIR: dir,
    UPLOADS_DIR: path.join(dir, 'uploads'),
    ADMIN_PASSWORD_HASH: await hashPassword(PASSWORD),
    SESSION_SECRET: 'x'.repeat(40),
    LOGIN_MAX_ATTEMPTS: '5',
    NODE_ENV: 'test',
    COOKIE_SECURE: 'auto',
    TRUST_PROXY: '0',
  });
  await start();
});

after(async () => {
  await stop();
  await fs.rm(dir, { recursive: true, force: true });
});

describe('público', () => {
  test('cria o db.json inicial e entrega os valores informados', async () => {
    const { status, data } = await client()('GET', '/api/site');
    assert.equal(status, 200);
    assert.deepEqual(data.tariff.weekdays.rows.map((r) => r.price), [950, 1300, 120]);
    assert.deepEqual(data.tariff.weekends.rows.map((r) => r.price), [770, 1200, 1600, 170]);
    assert.deepEqual(data.packages, []);
    assert.equal(data.meta, undefined);
    assert.doesNotMatch(JSON.stringify(data), /scrypt|SESSION/);
  });

  test('não existe rota pública de escrita', async () => {
    const visitor = client();
    for (const [method, url] of [
      ['PATCH', '/api/availability'], ['POST', '/api/availability'], ['PUT', '/api/site'],
    ]) {
      assert.equal((await visitor(method, url, { block: [day(3)] })).status, 404);
    }
  });

  test('o arquivo JSON e o .env não são acessíveis pela web', async () => {
    for (const url of ['/data/db.json', '/db.json', '/.env', '/images/..%2f..%2fdata%2fdb.json', '/uploads/..%2fdb.json']) {
      const { status, data } = await client()('GET', url);
      assert.notEqual(status, 200, url);
      assert.doesNotMatch(String(data), /blockedDates/);
    }
  });

  test('foto inexistente responde 404', async () => {
    assert.equal((await client()('GET', '/images/hero/nao-existe.jpg')).status, 404);
  });
});

describe('autenticação', () => {
  test('rotas administrativas recusam visitantes', async () => {
    const visitor = client();
    const attempts = [
      ['GET', '/api/admin/data'], ['PATCH', '/api/admin/availability'], ['PUT', '/api/admin/tariff'],
      ['PATCH', '/api/admin/general'], ['POST', '/api/admin/packages'], ['DELETE', '/api/admin/packages/x'],
      ['PUT', '/api/admin/sections/faq'], ['POST', '/api/admin/uploads'],
    ];
    for (const [method, url] of attempts) {
      const body = method === 'GET' ? undefined : { block: [day(2)] };
      assert.equal((await visitor(method, url, body)).status, 401, `${method} ${url}`);
    }
    assert.deepEqual((await readDb()).availability.blockedDates, []);
  });

  test('senha errada é recusada; a correta cria cookie protegido', async () => {
    const owner = client();
    assert.equal((await owner.login('errada-errada')).status, 401);
    const ok = await owner.login();
    assert.equal(ok.status, 200);
    const cookie = ok.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);
    assert.equal((await owner('GET', '/api/admin/data')).status, 200);
  });

  test('exige token CSRF nas alterações', async () => {
    const owner = client();
    await owner.login();
    for (const token of ['', 'invalido']) {
      const result = await owner('PATCH', '/api/admin/availability', { block: [day(4)] }, { 'x-csrf-token': token });
      assert.equal(result.status, 403);
    }
  });

  test('formulário comum não faz login', async () => {
    const result = await client()('POST', '/api/auth/login', `password=${PASSWORD}`, {
      'content-type': 'application/x-www-form-urlencoded',
    });
    assert.equal(result.status, 415);
  });

  test('sair encerra a sessão, mesmo reutilizando o cookie', async () => {
    const owner = client();
    await owner.login();
    const oldCookie = owner.cookie();
    assert.equal((await owner('POST', '/api/auth/logout')).status, 200);
    const replay = await fetch(`${base}/api/admin/data`, { headers: { cookie: oldCookie } });
    assert.equal(replay.status, 401);
  });
});

describe('calendário e persistência', () => {
  const owner = client();
  before(async () => assert.equal((await owner.login()).status, 200));

  test('bloqueia, libera e reflete no calendário público', async () => {
    await owner('PATCH', '/api/admin/availability', { block: [day(10), day(11), day(12), day(10)] });
    let pub = await client()('GET', '/api/availability');
    assert.deepEqual(pub.data.blockedDates, [day(10), day(11), day(12)]);
    await owner('PATCH', '/api/admin/availability', { unblock: [day(11)] });
    pub = await client()('GET', '/api/availability');
    assert.deepEqual(pub.data.blockedDates, [day(10), day(12)]);
  });

  test('recusa datas inválidas sem alterar o arquivo', async () => {
    const before_ = await fs.readFile(path.join(dir, 'db.json'), 'utf8');
    for (const body of [
      { block: ['2027-02-30'] }, { block: ['amanhã'] }, {}, { block: [day(1)], unblock: [day(1)] },
      { blockedDates: [] },
    ]) {
      assert.equal((await owner('PATCH', '/api/admin/availability', body)).status, 400);
    }
    assert.equal(await fs.readFile(path.join(dir, 'db.json'), 'utf8'), before_);
  });

  test('40 alterações simultâneas: nenhuma se perde e o JSON continua íntegro', async () => {
    const dates = Array.from({ length: 40 }, (_, i) => day(100 + i));
    const results = await Promise.all(
      dates.map((date) => owner('PATCH', '/api/admin/availability', { block: [date] })),
    );
    assert.ok(results.every((r) => r.status === 200));
    const db = await readDb();
    assert.ok(dates.every((date) => db.availability.blockedDates.includes(date)));
    const leftovers = (await fs.readdir(dir)).filter((n) => n.endsWith('.tmp'));
    assert.deepEqual(leftovers, []);
    const backups = await fs.readdir(path.join(dir, 'backups'));
    const recent = backups.filter((n) => n.startsWith('db-'));
    assert.equal(recent.length, 30);
    assert.equal(backups.filter((n) => n.startsWith('diario-')).length, 1);
  });

  test('os dados permanecem após reiniciar o servidor', async () => {
    const expected = (await readDb()).availability.blockedDates;
    await stop();
    await start();
    assert.deepEqual((await client()('GET', '/api/availability')).data.blockedDates, expected);
    assert.equal((await owner('GET', '/api/admin/data')).status, 401, 'sessão antiga expira no reinício');
    await owner.login();
  });

  test('atualização parcial preserva os demais campos', async () => {
    const start_ = await readDb();
    const result = await owner('PATCH', '/api/admin/general', {
      revision: start_.meta.revisions.generalInfo,
      changes: { whatsapp: '(67) 99999-8888', instagram: '@cabanaserena' },
    });
    assert.equal(result.status, 200);
    const db = await readDb();
    assert.equal(db.generalInfo.whatsapp, '5567999998888');
    assert.equal(db.generalInfo.instagram, 'cabanaserena');
    assert.equal(db.generalInfo.heroPhrase, start_.generalInfo.heroPhrase);
    assert.deepEqual(db.availability, start_.availability);
    assert.deepEqual(db.tariff, start_.tariff);
  });

  test('tela desatualizada não sobrescreve dados novos', async () => {
    const db = await readDb();
    const revision = db.meta.revisions.faq;
    const value = db.faq.map((q) => (q.id === 'checkin' ? { ...q, answer: 'Resposta de teste' } : q));
    assert.equal((await owner('PUT', '/api/admin/sections/faq', { revision, value })).status, 200);
    assert.equal((await owner('PUT', '/api/admin/sections/faq', { revision, value: db.faq })).status, 409);
    assert.equal((await readDb()).faq.find((q) => q.id === 'checkin').answer, 'Resposta de teste');
  });

  test('recusa seções incompletas ou desconhecidas', async () => {
    const db = await readDb();
    const rev = db.meta.revisions;
    assert.equal((await owner('PUT', '/api/admin/tariff', { revision: rev.tariff, value: { weekdays: db.tariff.weekdays } })).status, 400);
    assert.equal((await owner('PUT', '/api/admin/sections/faq', { revision: rev.faq })).status, 400);
    assert.equal((await owner('PUT', '/api/admin/sections/availability', { revision: 0, value: [] })).status, 404);
    assert.equal((await owner('PUT', '/api/admin/sections/__proto__', { revision: 0, value: [] })).status, 404);
    assert.equal((await owner('PATCH', '/api/admin/general', { revision: rev.generalInfo, changes: { admin: true } })).status, 400);
    assert.equal((await owner('PATCH', '/api/admin/general', { revision: rev.generalInfo, changes: { mapEmbedUrl: 'https://exemplo.com/x' } })).status, 400);
    assert.deepEqual((await readDb()).tariff, db.tariff);
  });

  test('edita o tarifário', async () => {
    const db = await readDb();
    const value = structuredClone(db.tariff);
    value.weekdays.rows[0].price = 999.9;
    value.holidays.sameAsWeekends = false;
    value.holidays.rows[0].price = 850;
    const result = await owner('PUT', '/api/admin/tariff', { revision: db.meta.revisions.tariff, value });
    assert.equal(result.status, 200);
    const pub = (await client()('GET', '/api/site')).data.tariff;
    assert.equal(pub.weekdays.rows[0].price, 999.9);
    assert.equal(pub.holidays.rows[0].price, 850);
  });

  test('cria, ativa, edita e exclui pacotes', async () => {
    let result = await owner('POST', '/api/admin/packages', { name: 'Pacote de teste' });
    assert.equal(result.status, 201);
    const created = result.data.packages.at(-1);
    assert.equal(created.active, false);
    assert.equal((await client()('GET', '/api/site')).data.packages.length, 0);

    result = await owner('PATCH', `/api/admin/packages/${created.id}`, {
      revision: 0, changes: { active: true, price: 500, description: 'Descrição', includes: ['Item'] },
    });
    assert.equal(result.status, 200);
    result = await owner('PATCH', `/api/admin/packages/${created.id}`, { revision: 1, changes: { price: 550 } });
    const edited = result.data.packages[0];
    assert.equal(edited.price, 550);
    assert.equal(edited.description, 'Descrição', 'campos não enviados são preservados');
    assert.equal((await client()('GET', '/api/site')).data.packages.length, 1);
    assert.equal((await owner('PATCH', `/api/admin/packages/${created.id}`, { revision: 0, changes: { price: 1 } })).status, 409);
    assert.equal((await owner('DELETE', `/api/admin/packages/${created.id}`)).status, 200);
    assert.equal((await readDb()).packages.length, 0);
  });

  test('envia foto: converte, reduz, remove metadados e recusa arquivos falsos', async () => {
    const jpg = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: '#597653' } })
      .withExif({ IFD0: { Copyright: 'teste' } })
      .jpeg()
      .toBuffer();
    const form = new FormData();
    form.append('image', new Blob([jpg], { type: 'image/jpeg' }), 'foto.jpg');
    const result = await owner('POST', '/api/admin/uploads', form);
    assert.equal(result.status, 201);
    assert.match(result.data.path, /^\/uploads\/[\w-]+\.webp$/);
    const served = await fetch(base + result.data.path);
    assert.equal(served.status, 200);
    const meta = await sharp(Buffer.from(await served.arrayBuffer())).metadata();
    assert.equal(meta.width, 2400);
    assert.equal(meta.exif, undefined);

    for (const [content, name] of [['<svg xmlns="http://www.w3.org/2000/svg"/>', 'x.svg'], ['não é imagem', 'x.jpg']]) {
      const bad = new FormData();
      bad.append('image', new Blob([content], { type: 'image/jpeg' }), name);
      assert.equal((await owner('POST', '/api/admin/uploads', bad)).status, 400);
    }
  });

  test('se o db.json sumir e houver cópias, o servidor não recomeça do zero', async () => {
    const file = path.join(dir, 'db.json');
    const good = await fs.readFile(file, 'utf8');
    await fs.rm(file);
    await assert.rejects(createApp(config), /Restaure uma cópia/);
    await assert.rejects(fs.access(file));
    await fs.writeFile(file, good);
  });

  test('um db.json danificado nunca é sobrescrito', async () => {
    const file = path.join(dir, 'db.json');
    const good = await fs.readFile(file, 'utf8');
    await fs.writeFile(file, '{ quebrado');
    const originalError = console.error;
    console.error = () => {};
    const result = await owner('PATCH', '/api/admin/availability', { block: [day(200)] });
    console.error = originalError;
    assert.equal(result.status, 500);
    assert.equal(await fs.readFile(file, 'utf8'), '{ quebrado');
    await fs.writeFile(file, good);
  });
});

describe('hospedagem com HTTPS', () => {
  test('cookie seguro atrás de proxy; aviso claro sem HTTPS', async () => {
    const other = await fs.mkdtemp(path.join(os.tmpdir(), 'cabana-https-'));
    const { app } = await createApp({
      ...config, dataDir: other, uploadsDir: path.join(other, 'uploads'), cookieSecure: true, trustProxy: 1,
    });
    const secure = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const url = `http://127.0.0.1:${secure.address().port}/api/auth/login`;
    const login = (headers) =>
      fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify({ password: PASSWORD }),
      });
    const viaHttps = await login({ 'x-forwarded-proto': 'https' });
    assert.equal(viaHttps.status, 200);
    assert.match(viaHttps.headers.get('set-cookie'), /Secure/);
    const viaHttp = await login({});
    assert.equal(viaHttp.status, 500);
    assert.match((await viaHttp.json()).error, /HTTPS/);
    await new Promise((resolve) => secure.close(resolve));
    await fs.rm(other, { recursive: true, force: true });
  });
});

describe('limite de tentativas', () => {
  test('bloqueia após muitas senhas erradas', async () => {
    const attacker = client();
    const statuses = [];
    for (let i = 0; i < 8; i += 1) statuses.push((await attacker.login('chute-chute-chute')).status);
    assert.equal(statuses.at(-1), 429);
    assert.equal((await attacker.login()).status, 429);
  });
});
