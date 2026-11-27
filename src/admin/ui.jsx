import { useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import SmartImage from '../components/SmartImage.jsx';
import { adminApi } from '../services/api.js';
import { formatDecimal, parsePrice } from '../lib/format.js';
import { useAdmin } from './context.jsx';

export const ACCEPT = 'image/jpeg,image/png,image/webp';

export function Field({ label, hint, value, onChange, multiline = false, rows = 3, ...props }) {
  const id = useId();
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} value={value} rows={multiline ? rows : undefined} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

/** Lista editada como texto: um item por linha. */
export function ListField({ label, value, onChange, hint = 'Um item por linha.' }) {
  return (
    <Field label={label} hint={hint} multiline rows={Math.max(3, value.length + 1)} value={value.join('\n')} onChange={(text) => onChange(text === '' ? [] : text.split('\n'))} />
  );
}

export function PriceInput({ label, value, onChange }) {
  const id = useId();
  const [text, setText] = useState(() => formatDecimal(value));
  const [last, setLast] = useState(value);
  if (!Object.is(value, last)) {
    setLast(value);
    setText(formatDecimal(value));
  }
  const invalid = Number.isNaN(value);
  return (
    <div className="field field--price">
      <label htmlFor={id}>{label}</label>
      <span className="price-input">
        <span aria-hidden="true">R$</span>
        <input
          id={id}
          inputMode="decimal"
          value={text}
          aria-invalid={invalid}
          onChange={(event) => {
            const parsed = parsePrice(event.target.value);
            setText(event.target.value);
            setLast(parsed);
            onChange(parsed);
          }}
          onBlur={() => !invalid && setText(formatDecimal(value))}
        />
      </span>
      {invalid && <small className="field__error">Digite um valor como 1.300,00.</small>}
    </div>
  );
}

export function ImageField({ label, value, onChange }) {
  const { run } = useAdmin();
  const input = useRef(null);
  const [sending, setSending] = useState(false);

  async function send(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSending(true);
    await run(async () => {
      const { path } = await adminApi.upload(file);
      onChange(path);
    }, 'Foto enviada. Salve para publicar.', { keepData: true });
    setSending(false);
  }

  return (
    <div className="image-field">
      <span className="field__label">{label}</span>
      <SmartImage src={value} alt={label} label={false} />
      <div className="image-field__actions">
        <button type="button" className="btn btn--quiet btn--small" onClick={() => input.current.click()} disabled={sending}>
          <ImagePlus size={16} aria-hidden="true" />
          {sending ? 'Enviando' : value ? 'Substituir foto' : 'Adicionar foto'}
        </button>
        {value && (
          <button type="button" className="link-button" onClick={() => onChange('')}>Remover foto</button>
        )}
      </div>
      <input ref={input} type="file" accept={ACCEPT} onChange={send} hidden />
      <details className="image-field__path">
        <summary>Usar um arquivo da pasta do site</summary>
        <Field label="Caminho da imagem" value={value} onChange={onChange} placeholder="/images/pasta/foto.jpg" />
      </details>
    </div>
  );
}

export function ItemActions({ index, total, onMove, onRemove, name }) {
  return (
    <div className="item-actions">
      <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Mover ${name} para cima`}><ArrowUp size={18} /></button>
      <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label={`Mover ${name} para baixo`}><ArrowDown size={18} /></button>
      <button
        type="button"
        className="is-danger"
        onClick={() => window.confirm(`Remover ${name}? A remoção só vale depois de salvar.`) && onRemove()}
        aria-label={`Remover ${name}`}
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
}

export function SaveBar({ dirty, onSave, onDiscard, disabled, message = 'Há alterações não salvas.' }) {
  const { busy } = useAdmin();
  if (!dirty) return null;
  return (
    <div className="save-bar" role="region" aria-label="Salvar alterações">
      <p>{message}</p>
      <div className="actions">
        <button type="button" className="btn btn--outline btn--small" onClick={onDiscard} disabled={busy}>Descartar</button>
        <button type="button" className="btn btn--light btn--small" onClick={onSave} disabled={busy || disabled}>
          {busy ? 'Salvando' : 'Salvar alterações'}
        </button>
      </div>
    </div>
  );
}

export function TabHeader({ title, children }) {
  return (
    <div className="tab-header">
      <h1 className="title title--sm">{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
