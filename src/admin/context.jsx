import { createContext, useContext, useEffect, useState } from 'react';

export const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

const clone = (value) => structuredClone(value);
const serialize = (value) => JSON.stringify(value, (_k, v) => (Number.isNaN(v) ? 'NaN' : v));

/** Avisa o painel de que há alterações não salvas. */
export function useUnsaved(dirty) {
  const { setDirty } = useAdmin();
  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);
}

/** Cópia editável de uma seção. É refeita quando a revisão salva muda. */
export function useDraft(source, revision) {
  const [state, setState] = useState(() => ({ revision, value: clone(source) }));
  if (state.revision !== revision) setState({ revision, value: clone(source) });
  const dirty = serialize(state.value) !== serialize(source);
  useUnsaved(dirty);
  const setValue = (next) =>
    setState((current) => ({
      ...current,
      value: typeof next === 'function' ? next(current.value) : next,
    }));
  const reset = () => setState({ revision, value: clone(source) });
  return { value: state.value, setValue, dirty, reset };
}

export const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function move(list, index, step) {
  const target = index + step;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
