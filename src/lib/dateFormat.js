import { fromISO } from '../../shared/dates.js';

const make = (options) => {
  const formatter = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...options });
  return (iso) => formatter.format(fromISO(iso));
};

export const longDate = make({ day: 'numeric', month: 'long', year: 'numeric' });
export const shortDate = make({ day: '2-digit', month: '2-digit', year: 'numeric' });
export const weekdayDate = make({ weekday: 'short', day: 'numeric', month: 'short' });
export const monthTitle = make({ month: 'long', year: 'numeric' });

export const periodLabel = (start, end) =>
  start === end ? longDate(start) : `${shortDate(start)} a ${shortDate(end)}`;
