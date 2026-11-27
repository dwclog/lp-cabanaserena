import Reveal from '../Reveal.jsx';
import SmartImage from '../SmartImage.jsx';

export default function Amenities({ areas }) {
  if (!areas.length) return null;
  return (
    <section id="comodidades" className="section section--white amenities">
      <div className="wrap">
        <Reveal className="head head--split">
          <h2 className="title">Comodidades</h2>
          <p>Cada ambiente, com o que você encontra nele.</p>
        </Reveal>
        {areas.map((area) => (
          <article key={area.id} className={`room ${area.items.length > 6 ? 'room--long' : ''}`}>
            <Reveal className="room__photo">
              <SmartImage src={area.image} alt={area.imageAlt || area.title} />
            </Reveal>
            <Reveal className="room__text">
              <h3 className="title title--md">{area.title}</h3>
              <ul className="inventory">
                {area.items.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}
              </ul>
              {area.courtesy.length > 0 && (
                <div className="courtesy">
                  <h4>Cortesia</h4>
                  <ul>
                    {area.courtesy.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}
                  </ul>
                </div>
              )}
            </Reveal>
          </article>
        ))}
      </div>
    </section>
  );
}
