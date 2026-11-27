import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import Reveal from '../Reveal.jsx';
import Ridge from '../Ridge.jsx';
import SmartImage from '../SmartImage.jsx';
import WhatsAppButton from '../WhatsAppButton.jsx';
import { formatPrice } from '../../lib/format.js';
import { reservationMessage } from '../../lib/whatsapp.js';

export default function Packages({ packages }) {
  return (
    <section id="pacotes" className="section packages">
      <div className="wrap">
        <Reveal className="head head--split">
          <h2 className="title">Pacotes e experiências</h2>
          <p>Opções preparadas pela proprietária para a sua estadia.</p>
        </Reveal>
        {packages.length === 0 ? (
          <Reveal className="packages__empty">
            <div className="packages__art"><Ridge seed="pacotes" tone={1} /></div>
            <div>
              <h3 className="title title--md">Novidades em breve</h3>
              <p>Os pacotes ainda serão publicados. Enquanto isso, fale com a gente sobre a data que você tem em mente.</p>
              <div className="actions">
                <Link to="/disponibilidade" className="btn btn--solid">Consultar disponibilidade</Link>
                <WhatsAppButton className="btn btn--quiet" />
              </div>
            </div>
          </Reveal>
        ) : (
          <div className="packages__grid">
            {packages.map((item) => (
              <Reveal as="article" key={item.id} className="package">
                <SmartImage src={item.image} alt={item.name} />
                <div className="package__body">
                  <h3 className="title title--md">{item.name}</h3>
                  {item.description && <p className="package__description">{item.description}</p>}
                  {item.includes.length > 0 && (
                    <>
                      <h4>Itens inclusos</h4>
                      <ul>
                        {item.includes.map((entry, i) => (
                          <li key={`${i}-${entry}`}><Check size={16} strokeWidth={1.6} aria-hidden="true" />{entry}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  <p className="package__price">{item.price === null ? 'Valor sob consulta' : formatPrice(item.price)}</p>
                  <div className="package__actions">
                    <Link to={`/disponibilidade?pacote=${item.id}`} className="btn btn--solid">Consultar disponibilidade</Link>
                    <WhatsAppButton className="btn btn--quiet" message={reservationMessage({ packageName: item.name })}>
                      Solicitar reserva pelo WhatsApp
                    </WhatsAppButton>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
