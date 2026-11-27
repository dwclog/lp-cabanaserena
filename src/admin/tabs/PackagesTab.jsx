import { useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import SmartImage from '../../components/SmartImage.jsx';
import { formatPrice } from '../../lib/format.js';
import { adminApi } from '../../services/api.js';
import { useAdmin, useDraft } from '../context.jsx';
import { Field, ImageField, ListField, PriceInput, SaveBar, TabHeader } from '../ui.jsx';

const BLANK = { name: '', image: '', description: '', includes: [], price: null, active: false };
const fieldsOf = (item) => Object.fromEntries(Object.keys(BLANK).map((key) => [key, item[key]]));

function Editor({ item, onClose }) {
  const { run, busy } = useAdmin();
  const creating = !item;
  const source = creating ? BLANK : fieldsOf(item);
  const { value, setValue, dirty, reset } = useDraft(source, item?.revision ?? 0);
  const set = (key) => (next) => setValue((current) => ({ ...current, [key]: next }));
  const invalid = !value.name.trim() || Number.isNaN(value.price);

  async function save() {
    // envia somente o que mudou
    const changes = Object.fromEntries(
      Object.entries(value).filter(([key, v]) => JSON.stringify(v) !== JSON.stringify(source[key])),
    );
    const ok = await run(
      () => (creating ? adminApi.createPackage(value) : adminApi.updatePackage(item.id, item.revision, changes)),
      creating ? 'Pacote criado.' : 'Pacote salvo.',
    );
    if (ok && creating) onClose();
  }

  async function remove() {
    if (!window.confirm(`Excluir o pacote "${item.name}"? Esta ação não pode ser desfeita pelo painel.`)) return;
    if (await run(() => adminApi.deletePackage(item.id), 'Pacote excluído.')) onClose();
  }

  return (
    <>
      <button type="button" className="link-button back" onClick={() => (!dirty || window.confirm('Descartar as alterações deste pacote?')) && onClose()}>
        <ArrowLeft size={16} aria-hidden="true" /> Todos os pacotes
      </button>
      <TabHeader title={creating ? 'Novo pacote' : 'Editar pacote'} />
      <section className="panel panel--columns">
        <ImageField label="Fotografia" value={value.image} onChange={set('image')} />
        <div className="stack">
          <Field label="Nome" value={value.name} onChange={set('name')} maxLength={100} />
          <PriceInput label="Valor" value={value.price} onChange={set('price')} />
          <Field label="Descrição" multiline rows={5} value={value.description} onChange={set('description')} maxLength={2000} />
          <ListField label="Itens inclusos" value={value.includes} onChange={set('includes')} />
          <label className="switch">
            <input type="checkbox" checked={value.active} onChange={(e) => set('active')(e.target.checked)} />
            <span>Ativo (aparece no site)</span>
          </label>
        </div>
      </section>
      <div className="actions">
        <button type="button" className="btn btn--solid" onClick={save} disabled={busy || invalid || (!dirty && !creating)}>
          {creating ? 'Criar pacote' : 'Salvar pacote'}
        </button>
        {!creating && <button type="button" className="btn btn--danger" onClick={remove} disabled={busy}>Excluir pacote</button>}
      </div>
      {!creating && <SaveBar dirty={dirty} disabled={invalid} onDiscard={reset} onSave={save} />}
    </>
  );
}

export default function PackagesTab() {
  const { data, run, busy } = useAdmin();
  const [editing, setEditing] = useState(null); // null | 'new' | id

  if (editing) {
    const item = data.packages.find((p) => p.id === editing);
    if (editing === 'new' || item) {
      return <Editor key={editing} item={item} onClose={() => setEditing(null)} />;
    }
  }

  return (
    <>
      <TabHeader title="Pacotes">Somente pacotes ativos aparecem no site.</TabHeader>
      <div className="toolbar">
        <button type="button" className="btn btn--solid" onClick={() => setEditing('new')}>
          <Plus size={18} aria-hidden="true" /> Criar pacote
        </button>
      </div>
      {data.packages.length === 0 && <p className="panel">Nenhum pacote cadastrado. Crie o primeiro quando quiser.</p>}
      <ul className="package-list">
        {data.packages.map((item) => (
          <li key={item.id}>
            <SmartImage src={item.image} alt={item.name} label={false} />
            <div>
              <h2>{item.name}</h2>
              <p>{item.price === null ? 'Sem valor informado' : formatPrice(item.price)}</p>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={item.active}
                  disabled={busy}
                  onChange={(e) => run(() => adminApi.updatePackage(item.id, item.revision, { active: e.target.checked }), e.target.checked ? 'Pacote ativado.' : 'Pacote desativado.')}
                />
                <span>{item.active ? 'Ativo' : 'Desativado'}</span>
              </label>
            </div>
            <button type="button" className="btn btn--quiet btn--small" onClick={() => setEditing(item.id)}>Editar</button>
          </li>
        ))}
      </ul>
    </>
  );
}
