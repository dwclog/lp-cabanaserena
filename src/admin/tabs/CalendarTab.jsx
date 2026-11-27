import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import Calendar, { shiftMonth } from '../../components/Calendar.jsx';
import { useMediaQuery } from '../../lib/useMediaQuery.js';
import { longDate, periodLabel } from '../../lib/dateFormat.js';
import { adminApi } from '../../services/api.js';
import { groupPeriods, rangeBetween, todayISO } from '../../../shared/dates.js';
import { useAdmin, useUnsaved } from '../context.jsx';
import { SaveBar, TabHeader } from '../ui.jsx';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export default function CalendarTab() {
  const { data, run } = useAdmin();
  const today = todayISO();
  const wide = useMediaQuery('(min-width: 1100px)');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [mode, setMode] = useState('day');
  const [pending, setPending] = useState({}); // data -> true (bloquear) | false (liberar)
  const [range, setRange] = useState({ start: null, end: null });

  const saved = new Set(data.availability.blockedDates);
  const block = Object.keys(pending).filter((d) => pending[d] && !saved.has(d)).sort();
  const unblock = Object.keys(pending).filter((d) => !pending[d] && saved.has(d)).sort();
  const dirty = block.length + unblock.length > 0;
  useUnsaved(dirty);

  const isBlocked = (d) => (d in pending ? pending[d] : saved.has(d));

  function mark(dates, blocked) {
    setPending((current) => {
      const next = { ...current };
      for (const date of dates) {
        if (saved.has(date) === blocked) delete next[date];
        else next[date] = blocked;
      }
      return next;
    });
  }

  function select(date) {
    if (mode === 'day') return mark([date], !isBlocked(date));
    if (!range.start || range.end) return setRange({ start: date, end: null });
    const [start, end] = [range.start, date].sort();
    return setRange({ start, end });
  }

  const selected = range.start ? rangeBetween(range.start, range.end || range.start) : [];

  function apply(blocked) {
    mark(selected, blocked);
    setRange({ start: null, end: null });
  }

  function getDay(date) {
    const past = date < today;
    const blocked = isBlocked(date);
    const changed = date in pending && pending[date] !== saved.has(date);
    const inRange = selected.includes(date);
    const classes = [
      past ? 'day--past' : blocked ? 'day--blocked' : 'day--free',
      date === today && 'day--today',
      changed && 'day--pending',
      inRange && 'day--selected',
    ];
    const status = blocked ? 'bloqueada' : 'livre';
    const action = mode === 'day' ? `. Toque para ${blocked ? 'liberar' : 'bloquear'}` : '';
    return {
      className: classes.filter(Boolean).join(' '),
      disabled: past,
      label: past ? `${longDate(date)}, data passada` : `${longDate(date)}, ${status}${changed ? ', não salva' : ''}${action}`,
      pressed: past ? undefined : mode === 'day' ? blocked : inRange,
    };
  }

  async function save() {
    const ok = await run(() => adminApi.availability(block, unblock), 'Calendário salvo e publicado.');
    if (ok) setPending({});
  }

  const effective = [...new Set([...saved, ...block])].filter((d) => d >= today && isBlocked(d));
  const periods = groupPeriods(effective);

  return (
    <>
      <TabHeader title="Calendário">Bloqueie as datas ocupadas. O site só muda depois de salvar.</TabHeader>

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Modo de seleção">
          <button type="button" aria-pressed={mode === 'day'} onClick={() => { setMode('day'); setRange({ start: null, end: null }); }}>Dia a dia</button>
          <button type="button" aria-pressed={mode === 'range'} onClick={() => setMode('range')}>Período</button>
        </div>
        <a className="btn btn--quiet btn--small" href="/disponibilidade" target="_blank" rel="noopener">
          <ExternalLink size={16} aria-hidden="true" /> Ver calendário público
        </a>
      </div>
      <p className="hint">
        {mode === 'day'
          ? 'Toque em um dia para bloquear ou liberar. Você pode marcar vários antes de salvar.'
          : 'Toque no primeiro e no último dia do período. É possível trocar de mês entre os dois toques.'}
      </p>

      {mode === 'range' && range.start && (
        <div className="range-panel" role="status">
          <p>
            <strong>{periodLabel(range.start, range.end || range.start)}</strong>
            <span>{plural(selected.length, 'dia selecionado', 'dias selecionados')}</span>
          </p>
          <div className="actions">
            <button type="button" className="btn btn--solid btn--small" onClick={() => apply(true)}>Bloquear período</button>
            <button type="button" className="btn btn--quiet btn--small" onClick={() => apply(false)}>Liberar período</button>
            <button type="button" className="link-button" onClick={() => setRange({ start: null, end: null })}>Cancelar</button>
          </div>
        </div>
      )}

      <div className="availability__calendar">
        <ul className="legend">
          <li><span className="swatch swatch--free" />Livre</li>
          <li><span className="swatch swatch--blocked" />Bloqueada</li>
          <li><span className="swatch swatch--pending" />Não salva</li>
        </ul>
        <Calendar month={month} onMonthChange={setMonth} minMonth={today.slice(0, 7)} maxMonth={shiftMonth(today.slice(0, 7), 24)} count={wide ? 2 : 1} getDay={getDay} onSelect={select} />
      </div>

      <section className="panel">
        <h2>Períodos bloqueados</h2>
        {periods.length === 0 ? (
          <p>Nenhuma data bloqueada a partir de hoje.</p>
        ) : (
          <ul className="periods">
            {periods.map((period) => (
              <li key={period.start}>
                <button type="button" className="periods__label" onClick={() => setMonth(period.start.slice(0, 7))}>
                  <strong>{periodLabel(period.start, period.end)}</strong>
                  <span>
                    {plural(period.days.length, 'dia', 'dias')}
                    {period.days.some((d) => !saved.has(d)) ? ', ainda não salvo' : ''}
                  </span>
                </button>
                <button type="button" className="btn btn--quiet btn--small" onClick={() => mark(period.days, false)}>Liberar</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <SaveBar
        dirty={dirty}
        onSave={save}
        onDiscard={() => setPending({})}
        message={`Não salvo: ${plural(block.length, 'data a bloquear', 'datas a bloquear')} e ${plural(unblock.length, 'a liberar', 'a liberar')}.`}
      />
    </>
  );
}
