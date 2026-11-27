import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { adminApi } from '../../services/api.js';
import { move, newId, useAdmin, useDraft } from '../context.jsx';
import { ACCEPT, Field, ImageField, ItemActions, SaveBar, TabHeader } from '../ui.jsx';

export default function GalleryTab() {
  const { data, run } = useAdmin();
  const revision = data.meta.revisions.gallery;
  const { value, setValue, dirty, reset } = useDraft(data.gallery, revision);
  const input = useRef(null);
  const [progress, setProgress] = useState('');
  const invalid = value.some((photo) => !photo.image);

  async function add(event) {
    const files = [...event.target.files];
    event.target.value = '';
    for (const [i, file] of files.entries()) {
      setProgress(`Enviando ${i + 1} de ${files.length}`);
      const ok = await run(async () => {
        const { path } = await adminApi.upload(file);
        setValue((list) => [...list, { id: newId('foto'), image: path, alt: '' }]);
      }, 'Foto enviada. Salve para publicar.', { keepData: true });
      if (!ok) break;
    }
    setProgress('');
  }

  return (
    <>
      <TabHeader title="Galeria">A ordem abaixo é a ordem exibida no site.</TabHeader>
      <div className="toolbar">
        <button type="button" className="btn btn--solid" onClick={() => input.current.click()} disabled={Boolean(progress)}>
          <ImagePlus size={18} aria-hidden="true" /> {progress || 'Adicionar fotos'}
        </button>
        <input ref={input} type="file" accept={ACCEPT} multiple onChange={add} hidden />
      </div>
      {value.length === 0 && <p className="panel">A galeria está vazia e não aparece no site.</p>}
      <ul className="gallery-editor">
        {value.map((photo, index) => (
          <li className="panel" key={photo.id}>
            <ImageField label={`Foto ${index + 1}`} value={photo.image} onChange={(image) => setValue((list) => list.map((p) => (p.id === photo.id ? { ...p, image } : p)))} />
            <Field label="Legenda" value={photo.alt} onChange={(alt) => setValue((list) => list.map((p) => (p.id === photo.id ? { ...p, alt } : p)))} />
            <ItemActions
              index={index} total={value.length} name={`a foto ${index + 1}`}
              onMove={(step) => setValue(move(value, index, step))}
              onRemove={() => setValue(value.filter((p) => p.id !== photo.id))}
            />
          </li>
        ))}
      </ul>
      {dirty && invalid && <p className="field__error" role="alert">Há uma foto sem imagem. Adicione o arquivo ou remova o item.</p>}
      <SaveBar dirty={dirty} disabled={invalid || Boolean(progress)} onDiscard={reset} onSave={() => run(() => adminApi.section('gallery', revision, value), 'Galeria salva.')} />
    </>
  );
}
