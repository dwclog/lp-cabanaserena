import { adminApi } from '../../services/api.js';
import { useAdmin, useDraft } from '../context.jsx';
import { Field, ImageField, SaveBar, TabHeader } from '../ui.jsx';

const GROUPS = [
  ['Contato', [
    ['whatsapp', 'WhatsApp', { hint: 'Com DDD. Ex.: (67) 99999-9999.', inputMode: 'tel' }],
    ['instagram', 'Instagram', { hint: 'Nome de usuário. Ex.: @seuperfil' }],
  ]],
  ['Descrição do espaço', [
    ['aboutTitle', 'Título da apresentação'],
    ['aboutText', 'Descrição do espaço', { multiline: true, rows: 6 }],
    ['childrenIntro', 'Introdução da seção para famílias', { multiline: true }],
  ]],
  ['Textos de abertura e encerramento', [
    ['heroPhrase', 'Frase principal', { multiline: true, rows: 2 }],
    ['heroText', 'Texto de apresentação no topo', { multiline: true }],
    ['ctaText', 'Frase final'],
  ]],
  ['Localização', [
    ['address', 'Endereço', { multiline: true, rows: 2 }],
    ['accessInfo', 'Informações de acesso', { multiline: true }],
    ['references', 'Pontos de referência', { multiline: true }],
    ['mapEmbedUrl', 'Mapa', { multiline: true, hint: 'No Google Maps: Compartilhar, Incorporar um mapa, Copiar HTML. Cole aqui.' }],
  ]],
];

const PHOTOS = [
  ['heroImage', 'Foto principal (topo)'],
  ['aboutImage', 'Apresentação (fundo do painel)'],
  ['aboutDetailImage', 'Apresentação (foto no cartão)'],
  ['ctaImage', 'Encerramento'],
];

export default function InfoTab() {
  const { data, run } = useAdmin();
  const revision = data.meta.revisions.generalInfo;
  const { value, setValue, dirty, reset } = useDraft(data.generalInfo, revision);
  const set = (key) => (next) => setValue((current) => ({ ...current, [key]: next }));

  const save = () => {
    const changes = Object.fromEntries(Object.entries(value).filter(([key, v]) => v !== data.generalInfo[key]));
    return run(() => adminApi.general(revision, changes), 'Informações salvas.');
  };

  return (
    <>
      <TabHeader title="Informações gerais">Contato, textos, endereço e fotos principais.</TabHeader>
      {GROUPS.map(([title, fields]) => (
        <section className="panel" key={title}>
          <h2>{title}</h2>
          {fields.map(([key, label, props]) => (
            <Field key={key} label={label} value={value[key]} onChange={set(key)} {...props} />
          ))}
        </section>
      ))}
      <section className="panel">
        <h2>Fotos principais</h2>
        <div className="photo-grid">
          {PHOTOS.map(([key, label]) => <ImageField key={key} label={label} value={value[key]} onChange={set(key)} />)}
        </div>
      </section>
      <SaveBar dirty={dirty} onDiscard={reset} onSave={save} />
    </>
  );
}
