import { ChevronLeft, ChevronRight } from 'lucide-react';
import { monthTitle } from '../lib/dateFormat.js';

const WEEKDAYS = [
  ['dom', 'domingo'], ['seg', 'segunda'], ['ter', 'terça'], ['qua', 'quarta'],
  ['qui', 'quinta'], ['sex', 'sexta'], ['sáb', 'sábado'],
];
const pad = (n) => String(n).padStart(2, '0');

/** "AAAA-MM" deslocado em n meses. */
export function shiftMonth(month, n) {
  const [year, m] = month.split('-').map(Number);
  const total = year * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

function Month({ month, getDay, onSelect }) {
  const [year, m] = month.split('-').map(Number);
  const offset = new Date(Date.UTC(year, m - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const title = monthTitle(`${month}-01`);
  return (
    <div className="month">
      <h2 className="month__title" aria-live="polite">{title}</h2>
      <div className="month__grid" role="group" aria-label={title}>
        {WEEKDAYS.map(([short, long]) => (
          <abbr key={short} className="month__weekday" title={long}>{short}</abbr>
        ))}
        {Array.from({ length: offset }, (_, i) => <span key={`vazio-${i}`} />)}
        {Array.from({ length }, (_, i) => {
          const iso = `${month}-${pad(i + 1)}`;
          const { className = '', disabled = false, label, pressed } = getDay(iso);
          return (
            <button
              key={iso}
              type="button"
              data-date={iso}
              className={`day ${className}`}
              disabled={disabled}
              aria-label={label}
              aria-pressed={pressed}
              onClick={() => onSelect(iso)}
            >
              <span>{i + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Calendar({ month, onMonthChange, minMonth, maxMonth, count = 1, getDay, onSelect }) {
  const months = Array.from({ length: count }, (_, i) => shiftMonth(month, i));
  return (
    <div className="calendar">
      <button type="button" className="calendar__nav calendar__nav--prev glass" onClick={() => onMonthChange(shiftMonth(month, -1))} disabled={month <= minMonth} aria-label="Mês anterior">
        <ChevronLeft strokeWidth={1.4} />
      </button>
      <button type="button" className="calendar__nav calendar__nav--next glass" onClick={() => onMonthChange(shiftMonth(month, 1))} disabled={month >= maxMonth} aria-label="Próximo mês">
        <ChevronRight strokeWidth={1.4} />
      </button>
      <div className={`calendar__months calendar__months--${count}`}>
        {months.map((value) => <Month key={value} month={value} getDay={getDay} onSelect={onSelect} />)}
      </div>
    </div>
  );
}
