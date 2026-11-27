import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/api.js';
import { newId, useAdmin, useDraft } from '../context.jsx';
import { Field, ListField, PriceInput, SaveBar, TabHeader } from '../ui.jsx';

const DEFAULT_WEEKEND = 'Sexta, sábado, domingo, feriados e vésperas';
const WEEKEND_ONLY = 'Sexta, sábado e domingo';

function Group({ heading, group, onChange }) {
  const setRow = (id, changes) =>
    onChange({ ...group, rows: group.rows.map((row) => (row.id === id ? { ...row, ...changes } : row)) });
  return (
    <section className="panel">
      <h2>{heading}</h2>
      <Field label="Título exibido no site" value={group.title} onChange={(title) => onChange({ ...group, title })} />
      {group.rows.map((row) => (
        <div className="tariff-row" key={row.id}>
          <Field label="Período" value={row.label} onChange={(label) => setRow(row.id, { label })} />
          <PriceInput label="Valor" value={row.price} onChange={(price) => setRow(row.id, { price })} />
          <button
            type="button"
            className="icon-button is-danger"
            aria-label={`Remover ${row.label || 'linha'}`}
            onClick={() => window.confirm(`Remover a linha "${row.label}"?`) && onChange({ ...group, rows: group.rows.filter((r) => r.id !== row.id) })}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
      <button type="button" className="btn btn--quiet btn--small" onClick={() => onChange({ ...group, rows: [...group.rows, { id: newId('linha'), label: '', price: null }] })}>
        <Plus size={16} aria-hidden="true" /> Adicionar linha
      </button>
    </section>
  );
}

export default function TariffTab() {
  const { data, run } = useAdmin();
  const revision = data.meta.revisions.tariff;
  const { value, setValue, dirty, reset } = useDraft(data.tariff, revision);

  const groups = [value.weekdays, value.weekends, ...(value.holidays.sameAsWeekends ? [] : [value.holidays])];
  const invalid = groups.some((g) => !g.title.trim() || g.rows.some((r) => !r.label.trim() || !Number.isFinite(r.price)));

  function toggleHolidays(same) {
    setValue((current) => {
      let { title } = current.weekends;
      if (!same && title === DEFAULT_WEEKEND) title = WEEKEND_ONLY;
      if (same && title === WEEKEND_ONLY) title = DEFAULT_WEEKEND;
      return { ...current, weekends: { ...current.weekends, title }, holidays: { ...current.holidays, sameAsWeekends: same } };
    });
  }

  return (
    <>
      <TabHeader title="Tarifário">Valores e condições de pagamento exibidos no site.</TabHeader>
      <Group heading="Segunda a quinta" group={value.weekdays} onChange={(weekdays) => setValue({ ...value, weekdays })} />
      <Group heading="Finais de semana" group={value.weekends} onChange={(weekends) => setValue({ ...value, weekends })} />
      <label className="switch">
        <input type="checkbox" checked={value.holidays.sameAsWeekends} onChange={(e) => toggleHolidays(e.target.checked)} />
        <span>Feriados e vésperas usam os mesmos valores do fim de semana</span>
      </label>
      {!value.holidays.sameAsWeekends && (
        <Group
          heading="Feriados"
          group={value.holidays}
          onChange={(holidays) => setValue({ ...value, holidays })}
        />
      )}
      <section className="panel">
        <h2>Pagamento</h2>
        <ListField label="Condições de pagamento" value={value.paymentConditions} onChange={(paymentConditions) => setValue({ ...value, paymentConditions })} hint="Uma condição por linha. Revise também a resposta sobre pagamento em Perguntas." />
      </section>
      {dirty && invalid && <p className="field__error" role="alert">Preencha todos os títulos, períodos e valores para salvar.</p>}
      <SaveBar dirty={dirty} disabled={invalid} onDiscard={reset} onSave={() => run(() => adminApi.tariff(revision, value), 'Tarifário salvo.')} />
    </>
  );
}
