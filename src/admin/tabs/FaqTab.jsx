import { Plus } from 'lucide-react';
import { adminApi } from '../../services/api.js';
import { move, newId, useAdmin, useDraft } from '../context.jsx';
import { Field, ItemActions, SaveBar, TabHeader } from '../ui.jsx';

export default function FaqTab() {
  const { data, run } = useAdmin();
  const revision = data.meta.revisions.faq;
  const { value, setValue, dirty, reset } = useDraft(data.faq, revision);
  const update = (id, changes) => setValue((list) => list.map((q) => (q.id === id ? { ...q, ...changes } : q)));
  const invalid = value.some((q) => !q.question.trim());

  return (
    <>
      <TabHeader title="Perguntas frequentes">Perguntas sem resposta aparecem no site com o aviso “será publicada em breve”.</TabHeader>
      {value.map((entry, index) => (
        <section className="panel" key={entry.id}>
          <div className="panel__head">
            <h2>Pergunta {index + 1}{!entry.answer.trim() && <span className="badge">Sem resposta</span>}</h2>
            <ItemActions
              index={index} total={value.length} name={`a pergunta ${index + 1}`}
              onMove={(step) => setValue(move(value, index, step))}
              onRemove={() => setValue(value.filter((q) => q.id !== entry.id))}
            />
          </div>
          <Field label="Pergunta" value={entry.question} onChange={(question) => update(entry.id, { question })} />
          <Field label="Resposta" multiline value={entry.answer} onChange={(answer) => update(entry.id, { answer })} />
        </section>
      ))}
      <button type="button" className="btn btn--quiet" onClick={() => setValue([...value, { id: newId('pergunta'), question: '', answer: '' }])}>
        <Plus size={18} aria-hidden="true" /> Adicionar pergunta
      </button>
      {dirty && invalid && <p className="field__error" role="alert">Há uma pergunta em branco.</p>}
      <SaveBar dirty={dirty} disabled={invalid} onDiscard={reset} onSave={() => run(() => adminApi.section('faq', revision, value), 'Perguntas salvas.')} />
    </>
  );
}
