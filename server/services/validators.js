/** Validação de tudo o que o painel envia. Campos desconhecidos são recusados. */
import { HttpError } from './errors.js';
import { isValidISO } from '../../shared/dates.js';

const fail = (message) => {
  throw new HttpError(400, message);
};

export function object(value, allowed, label = 'Dados') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(`${label}: formato inválido.`);
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(`${label}: campo não reconhecido (${unknown.join(', ')}).`);
  return value;
}

export function text(value, label, { max = 200, required = false } = {}) {
  if (typeof value !== 'string') fail(`${label}: informe um texto.`);
  // remove caracteres de controle, mantendo quebras de linha
  const clean = value.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim();
  if (required && !clean) fail(`${label}: preenchimento obrigatório.`);
  if (clean.length > max) fail(`${label}: use no máximo ${max} caracteres.`);
  return clean;
}

export function list(value, label, mapper, { max = 60 } = {}) {
  if (!Array.isArray(value)) fail(`${label}: envie uma lista.`);
  if (value.length > max) fail(`${label}: no máximo ${max} itens.`);
  return value.map(mapper);
}

export const textList = (value, label, options = {}) =>
  list(value, label, (item) => text(item, label, { max: 300, ...options }), { max: 60 }).filter(Boolean);

export function id(value, label = 'Identificador') {
  if (typeof value !== 'string' || !/^[a-z0-9-]{1,60}$/i.test(value)) fail(`${label} inválido.`);
  return value;
}

export function boolean(value, label) {
  if (typeof value !== 'boolean') fail(`${label}: valor inválido.`);
  return value;
}

export function price(value, label, { nullable = false } = {}) {
  if (nullable && value === null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1_000_000) {
    fail(`${label}: informe um valor válido.`);
  }
  return Math.round(value * 100) / 100;
}

/** Aceita somente imagens do próprio site (pasta public/images ou envios pelo painel). */
export function imagePath(value, label = 'Imagem') {
  const path = text(value, label, { max: 300 });
  if (path && (!/^\/(images|uploads)\/[a-zA-Z0-9_\-./]+\.(jpe?g|png|webp|avif)$/i.test(path) || path.includes('..'))) {
    fail(`${label}: use um caminho como /images/pasta/foto.jpg ou envie um arquivo.`);
  }
  return path;
}

export function revision(value) {
  if (!Number.isInteger(value) || value < 0) fail('Revisão ausente ou inválida. Recarregue a página.');
  return value;
}

function uniqueIds(items, label) {
  if (new Set(items.map((item) => item.id)).size !== items.length) fail(`${label}: identificadores repetidos.`);
  return items;
}

export function dateList(value, label) {
  return list(
    value,
    label,
    (date) => (isValidISO(date) ? date : fail(`${label}: data inválida (${String(date).slice(0, 20)}).`)),
    { max: 800 },
  );
}

export function availabilityChange(body) {
  object(body, ['block', 'unblock'], 'Calendário');
  const block = dateList(body.block ?? [], 'Datas a bloquear');
  const unblock = dateList(body.unblock ?? [], 'Datas a liberar');
  if (!block.length && !unblock.length) fail('Nenhuma data foi informada.');
  if (block.some((date) => unblock.includes(date))) fail('A mesma data não pode ser bloqueada e liberada.');
  return { block, unblock };
}

function tariffRows(value, label) {
  const rows = list(value, label, (row) => {
    object(row, ['id', 'label', 'price'], label);
    return {
      id: id(row.id),
      label: text(row.label, `${label} (período)`, { required: true, max: 80 }),
      price: price(row.price, `${label} (valor)`),
    };
  }, { max: 20 });
  return uniqueIds(rows, label);
}

function tariffGroup(value, label) {
  object(value, ['title', 'rows'], label);
  return {
    title: text(value.title, `${label} (título)`, { required: true, max: 120 }),
    rows: tariffRows(value.rows, label),
  };
}

export function tariff(value) {
  object(value, ['weekdays', 'weekends', 'holidays', 'paymentConditions'], 'Tarifário');
  object(value.holidays, ['sameAsWeekends', 'title', 'rows'], 'Feriados');
  return {
    weekdays: tariffGroup(value.weekdays, 'Segunda a quinta'),
    weekends: tariffGroup(value.weekends, 'Fim de semana'),
    holidays: {
      sameAsWeekends: boolean(value.holidays.sameAsWeekends, 'Feriados'),
      ...tariffGroup({ title: value.holidays.title, rows: value.holidays.rows }, 'Feriados'),
    },
    paymentConditions: textList(value.paymentConditions, 'Condições de pagamento'),
  };
}

const PACKAGE_FIELDS = {
  name: (v) => text(v, 'Nome do pacote', { required: true, max: 100 }),
  image: (v) => imagePath(v, 'Fotografia do pacote'),
  description: (v) => text(v, 'Descrição', { max: 2000 }),
  includes: (v) => textList(v, 'Itens inclusos'),
  price: (v) => price(v, 'Valor', { nullable: true }),
  active: (v) => boolean(v, 'Ativo'),
};

/** Criação exige o nome; edição altera somente os campos enviados. */
export function packageData(body, { partial = false } = {}) {
  object(body, Object.keys(PACKAGE_FIELDS), 'Pacote');
  const defaults = { name: undefined, image: '', description: '', includes: [], price: null, active: false };
  const source = partial ? body : { ...defaults, ...body };
  const result = {};
  for (const [key, validate] of Object.entries(PACKAGE_FIELDS)) {
    if (partial && !(key in source)) continue;
    result[key] = validate(source[key]);
  }
  if (!Object.keys(result).length) fail('Nenhuma alteração foi enviada.');
  return result;
}

function areas(value, label) {
  const items = list(value, label, (area) => {
    object(area, ['id', 'title', 'image', 'imageAlt', 'items', 'courtesy'], label);
    return {
      id: id(area.id),
      title: text(area.title, `${label} (título)`, { required: true, max: 80 }),
      image: imagePath(area.image),
      imageAlt: text(area.imageAlt ?? '', 'Descrição da foto', { max: 200 }),
      items: textList(area.items, `${label} (itens)`),
      courtesy: textList(area.courtesy ?? [], 'Cortesia'),
    };
  }, { max: 20 });
  return uniqueIds(items, label);
}

function childrenInfo(value) {
  const items = list(value, 'Para crianças', (block) => {
    object(block, ['id', 'title', 'image', 'imageAlt', 'text', 'items'], 'Para crianças');
    return {
      id: id(block.id),
      title: text(block.title, 'Título', { required: true, max: 80 }),
      image: imagePath(block.image),
      imageAlt: text(block.imageAlt ?? '', 'Descrição da foto', { max: 200 }),
      text: text(block.text, 'Texto', { max: 1000 }),
      items: textList(block.items, 'Itens'),
    };
  }, { max: 20 });
  return uniqueIds(items, 'Para crianças');
}

function faq(value) {
  const items = list(value, 'Perguntas frequentes', (entry) => {
    object(entry, ['id', 'question', 'answer'], 'Pergunta');
    return {
      id: id(entry.id),
      question: text(entry.question, 'Pergunta', { required: true, max: 200 }),
      answer: text(entry.answer, 'Resposta', { max: 3000 }),
    };
  });
  return uniqueIds(items, 'Perguntas frequentes');
}

function gallery(value) {
  const items = list(value, 'Galeria', (photo) => {
    object(photo, ['id', 'image', 'alt'], 'Foto');
    const image = imagePath(photo.image);
    if (!image) fail('Cada foto da galeria precisa de uma imagem.');
    return { id: id(photo.id), image, alt: text(photo.alt, 'Legenda', { max: 200 }) };
  }, { max: 120 });
  return uniqueIds(items, 'Galeria');
}

/** Seções que são salvas por inteiro (com controle de revisão). */
export const SECTIONS = {
  amenities: (v) => areas(v, 'Comodidades'),
  outdoor: (v) => areas(v, 'Área externa'),
  childrenInfo,
  faq,
  gallery,
};

function whatsapp(value) {
  const raw = text(value, 'WhatsApp', { max: 30 });
  if (!raw) return '';
  if (!/^[\d\s()+.-]+$/.test(raw)) fail('WhatsApp: use somente números, com DDD.');
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
  if (digits.length < 12 || digits.length > 15) fail('WhatsApp: informe o número com DDD. Ex.: (67) 99999-9999.');
  return digits;
}

function instagram(value) {
  const raw = text(value, 'Instagram', { max: 120 });
  if (!raw) return '';
  const user = raw
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?].*$/, '');
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(user)) fail('Instagram: informe o nome de usuário. Ex.: @cabanaserena');
  return user;
}

function mapEmbedUrl(value) {
  let raw = text(value, 'Mapa', { max: 2000 });
  if (!raw) return '';
  const iframe = /<iframe[^>]*\ssrc="([^"]+)"/i.exec(raw); // aceita o código "Incorporar um mapa"
  if (iframe) raw = iframe[1].replace(/&amp;/g, '&');
  const allowed = /^https:\/\/(www\.google\.com\/maps\/(embed|d\/embed)|www\.openstreetmap\.org\/export\/embed\.html)/;
  if (!allowed.test(raw)) {
    fail('Mapa: no Google Maps use Compartilhar > Incorporar um mapa e cole o código aqui.');
  }
  return raw;
}

const line = (label, max = 200) => (v) => text(v, label, { max });

const GENERAL_FIELDS = {
  whatsapp,
  instagram,
  address: line('Endereço', 400),
  mapEmbedUrl,
  accessInfo: line('Informações de acesso', 2000),
  references: line('Referências de localização', 2000),
  heroPhrase: line('Frase principal'),
  heroText: line('Texto de apresentação do topo', 400),
  heroImage: (v) => imagePath(v, 'Foto principal'),
  aboutTitle: line('Título da apresentação'),
  aboutText: line('Descrição do espaço', 3000),
  aboutImage: (v) => imagePath(v, 'Foto da apresentação'),
  aboutDetailImage: (v) => imagePath(v, 'Segunda foto da apresentação'),
  childrenIntro: line('Introdução para famílias', 1000),
  ctaText: line('Frase final'),
  ctaImage: (v) => imagePath(v, 'Foto final'),
};

/** Atualização parcial: somente os campos enviados são alterados. */
export function generalInfo(body) {
  object(body, Object.keys(GENERAL_FIELDS), 'Informações gerais');
  const keys = Object.keys(body);
  if (!keys.length) fail('Nenhuma alteração foi enviada.');
  return Object.fromEntries(keys.map((key) => [key, GENERAL_FIELDS[key](body[key])]));
}
