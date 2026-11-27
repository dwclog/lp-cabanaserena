/** Utilitários de data compartilhados entre o site e a API. Datas sempre em "AAAA-MM-DD". */

/** Fuso de Mato Grosso do Sul: define o que é "hoje" para o calendário. */
export const TIME_ZONE = 'America/Campo_Grande';

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export const toISO = (date) => date.toISOString().slice(0, 10);

/** Converte "AAAA-MM-DD" em Date ao meio-dia UTC (evita saltos de fuso). */
export const fromISO = (iso) => new Date(`${iso}T12:00:00Z`);

export function isValidISO(value) {
  if (typeof value !== 'string') return false;
  const match = ISO.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  if (year < 2020 || year > 2100) return false;
  const date = fromISO(value);
  return !Number.isNaN(date.getTime()) && toISO(date) === value;
}

export function todayISO(now = new Date()) {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

export function addDays(iso, amount) {
  const date = fromISO(iso);
  date.setUTCDate(date.getUTCDate() + amount);
  return toISO(date);
}

/** Lista todas as datas entre duas datas (inclusive), em qualquer ordem. */
export function rangeBetween(a, b) {
  const [start, end] = a <= b ? [a, b] : [b, a];
  const days = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return days;
}

/** Agrupa datas consecutivas em períodos: [{ start, end, days }] */
export function groupPeriods(dates) {
  const periods = [];
  for (const date of [...dates].sort()) {
    const last = periods[periods.length - 1];
    if (last && addDays(last.end, 1) === date) {
      last.end = date;
      last.days.push(date);
    } else {
      periods.push({ start: date, end: date, days: [date] });
    }
  }
  return periods;
}
