import { MapPin } from 'lucide-react';
import Reveal from '../Reveal.jsx';

export default function Location({ info }) {
  const entries = [
    ['Endereço', info.address],
    ['Como chegar', info.accessInfo],
    ['Pontos de referência', info.references],
  ];
  return (
    <section id="localizacao" className="section section--white location">
      <div className="wrap location__grid">
        <Reveal>
          <h2 className="title">Localização</h2>
          <dl>
            {entries.map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd className={value ? '' : 'is-pending'}>{value || 'Informação em breve.'}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <Reveal className="location__map">
          {info.mapEmbedUrl ? (
            <iframe
              src={info.mapEmbedUrl}
              title="Mapa da localização da Cabana Serena"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <div className="location__pending">
              <MapPin size={30} strokeWidth={1.2} aria-hidden="true" />
              <p>O mapa será adicionado em breve.</p>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
