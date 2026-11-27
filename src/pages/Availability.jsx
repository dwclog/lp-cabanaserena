import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Calendar, { shiftMonth } from '../components/Calendar.jsx';
import WhatsAppButton from '../components/WhatsAppButton.jsx';
import { useSiteData } from '../context/SiteData.jsx';
import { publicApi } from '../services/api.js';
import { longDate, weekdayDate } from '../lib/dateFormat.js';
import { reservationMessage } from '../lib/whatsapp.js';
import { useMediaQuery } from '../lib/useMediaQuery.js';
import { rangeBetween } from '../../shared/dates.js';

const EMPTY = { start: null, end: null };

export default function Availability() {
  const { site } = useSiteData();
  const [params] = useSearchParams();
  const selectedPackage = site.packages.find((item) => item.id === params.get('pacote'));
  const twoMonths = useMediaQuery('(min-width: 1180px)');

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [month, setMonth] = useState(null);
  const [selection, setSelection] = useState(EMPTY);
  const [notice, setNotice] = useState('');

  const load = useCallback(() => {
    publicApi
      .availability()
      .then((result) => {
        setData(result);
        setError('');
        setMonth((current) => current ?? result.today.slice(0, 7));
      })
      .catch((failure) => setError(failure.message));
  }, []);

  useEffect(() => {
    document.title = 'Disponibilidade | Cabana Serena';
    load();
    // mantém as datas atualizadas enquanto a página está aberta
    const refresh = () => document.visibilityState === 'visible' && load();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  const blocked = useMemo(() => new Set(data?.blockedDates), [data]);

  // Se uma data escolhida for bloqueada pela proprietária, a seleção é desfeita.
  useEffect(() => {
    if (!selection.start) return;
    if (rangeBetween(selection.start, selection.end || selection.start).some((d) => blocked.has(d))) {
      setSelection(EMPTY);
      setNotice('A disponibilidade mudou. Escolha as datas novamente.');
    }
  }, [blocked, selection]);

  function select(iso) {
    setNotice('');
    const { start, end } = selection;
    if (!start || end || iso < start) return setSelection({ start: iso, end: null });
    if (iso === start) return setSelection(EMPTY);
    if (rangeBetween(start, iso).some((d) => blocked.has(d))) {
      setNotice('Há datas indisponíveis nesse período. Começamos uma nova seleção.');
      return setSelection({ start: iso, end: null });
    }
    return setSelection({ start, end: iso });
  }

  function getDay(iso) {
    const past = iso < data.today;
    const unavailable = blocked.has(iso);
    const { start, end } = selection;
    const selected = iso === start || iso === end;
    const between = start && end && iso > start && iso < end;
    const classes = [
      past ? 'day--past' : unavailable ? 'day--blocked' : 'day--free',
      iso === data.today && 'day--today',
      selected && 'day--selected',
      between && 'day--between',
    ];
    const status = past ? 'data passada' : unavailable ? 'indisponível' : 'disponível';
    return {
      className: classes.filter(Boolean).join(' '),
      disabled: past || unavailable,
      label: `${longDate(iso)}, ${status}`,
      pressed: past || unavailable ? undefined : Boolean(selected || between),
    };
  }

  const { start, end } = selection;

  return (
    <section className="availability">
      <div className="wrap">
        <header className="availability__head">
          <h1 className="title">Disponibilidade</h1>
          <p>Veja as datas livres e envie sua solicitação de reserva pelo WhatsApp.</p>
        </header>

        <div className="availability__layout">
          <div className="availability__calendar">
            <ul className="legend">
              <li><span className="swatch swatch--free" />Disponível</li>
              <li><span className="swatch swatch--blocked" />Indisponível</li>
              <li><span className="swatch swatch--selected" />Sua seleção</li>
            </ul>
            {error && (
              <div className="alert" role="alert">
                <p>{error}</p>
                <button type="button" className="btn btn--solid" onClick={load}>Tentar novamente</button>
              </div>
            )}
            {!data && !error && <p role="status" className="availability__loading">Carregando as datas</p>}
            {data && month && (
              <Calendar
                month={month}
                onMonthChange={setMonth}
                minMonth={data.today.slice(0, 7)}
                maxMonth={shiftMonth(data.today.slice(0, 7), 24)}
                count={twoMonths ? 2 : 1}
                getDay={getDay}
                onSelect={select}
              />
            )}
          </div>

          <aside className="request" aria-label="Sua solicitação">
            <h2 className="title title--sm">Sua solicitação</h2>
            {selectedPackage && <p className="request__package">Pacote: <strong>{selectedPackage.name}</strong></p>}
            <dl aria-live="polite">
              <div><dt>{start && end ? 'Chegada' : 'Data'}</dt><dd>{start ? weekdayDate(start) : 'Escolha no calendário'}</dd></div>
              <div><dt>Saída</dt><dd>{end ? weekdayDate(end) : start ? 'Escolha, se quiser' : 'Opcional'}</dd></div>
            </dl>
            {notice && <p className="request__notice" role="status">{notice}</p>}
            <WhatsAppButton className="btn btn--solid" message={reservationMessage({ start, end, packageName: selectedPackage?.name })}>
              Solicitar reserva
            </WhatsAppButton>
            {start && (
              <button type="button" className="link-button" onClick={() => setSelection(EMPTY)}>Limpar seleção</button>
            )}
            {site.tariff.paymentConditions.length > 0 && (
              <ul className="request__payment">
                {site.tariff.paymentConditions.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}
              </ul>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
