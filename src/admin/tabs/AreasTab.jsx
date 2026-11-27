import { useState } from 'react';
import { Plus } from 'lucide-react';
import { adminApi } from '../../services/api.js';
import { move, newId, useAdmin, useDraft } from '../context.jsx';
import { Field, ImageField, ItemActions, ListField, SaveBar, TabHeader } from '../ui.jsx';

/** Editor de blocos com foto: comodidades, área externa e atrações infantis. */
export function BlocksEditor({ section, withText = false, withCourtesy = false, noun }) {
  const { data, run } = useAdmin();
  const revision = data.meta.revisions[section];
  const { value, setValue, dirty, reset } = useDraft(data[section], revision);
  const update = (id, changes) => setValue((list) => list.map((b) => (b.id === id ? { ...b, ...changes } : b)));
  const invalid = value.some((block) => !block.title.trim());

  const add = () =>
    setValue((list) => [
      ...list,
      {
        id: newId('bloco'), title: '', image: '', imageAlt: '', items: [],
        ...(withText ? { text: '' } : { courtesy: [] }),
      },
    ]);

  return (
    <>
      {value.map((block, index) => (
        <section className="panel" key={block.id}>
          <div className="panel__head">
            <h2>{block.title || `Novo ${noun}`}</h2>
            <ItemActions
              index={index} total={value.length} name={block.title || noun}
              onMove={(step) => setValue(move(value, index, step))}
              onRemove={() => setValue(value.filter((b) => b.id !== block.id))}
            />
          </div>
          <div className="panel--columns">
            <ImageField label="Foto" value={block.image} onChange={(image) => update(block.id, { image })} />
            <div className="stack">
              <Field label="Título" value={block.title} onChange={(title) => update(block.id, { title })} />
              {withText && <Field label="Texto" multiline value={block.text} onChange={(text) => update(block.id, { text })} />}
              <ListField label="Itens" value={block.items} onChange={(items) => update(block.id, { items })} />
              {withCourtesy && <ListField label="Cortesia" value={block.courtesy} onChange={(courtesy) => update(block.id, { courtesy })} />}
              <Field label="Descrição da foto" hint="Lida por leitores de tela." value={block.imageAlt} onChange={(imageAlt) => update(block.id, { imageAlt })} />
            </div>
          </div>
        </section>
      ))}
      <button type="button" className="btn btn--quiet" onClick={add}>
        <Plus size={18} aria-hidden="true" /> Adicionar {noun}
      </button>
      {dirty && invalid && <p className="field__error" role="alert">Dê um título a cada bloco para salvar.</p>}
      <SaveBar dirty={dirty} disabled={invalid} onDiscard={reset} onSave={() => run(() => adminApi.section(section, revision, value), 'Alterações salvas.')} />
    </>
  );
}

export default function AreasTab() {
  const [section, setSection] = useState('amenities');
  const { confirmLeave } = useAdmin();
  const change = (next) => next !== section && confirmLeave() && setSection(next);
  return (
    <>
      <TabHeader title="Comodidades">Itens e fotos dos ambientes internos e externos.</TabHeader>
      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Ambientes">
          <button type="button" aria-pressed={section === 'amenities'} onClick={() => change('amenities')}>Ambientes internos</button>
          <button type="button" aria-pressed={section === 'outdoor'} onClick={() => change('outdoor')}>Área externa</button>
        </div>
      </div>
      <BlocksEditor key={section} section={section} withCourtesy noun="ambiente" />
    </>
  );
}
