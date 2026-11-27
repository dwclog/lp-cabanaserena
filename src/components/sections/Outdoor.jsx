import Reveal from '../Reveal.jsx';
import SmartImage from '../SmartImage.jsx';

export default function Outdoor({ areas }) {
  if (!areas.length) return null;
  return (
    <section id="area-externa" className="outdoor">
      <Reveal className="wrap outdoor__head">
        <h2 className="title title--hero">Viva o lado de fora</h2>
      </Reveal>
      {areas.map((area, index) => {
        const split = index % 3 === 1;
        return (
          <article key={area.id} data-parallax className={`scene ${split ? 'scene--split' : 'scene--wide'} ${index % 3 === 2 ? 'scene--right' : ''}`}>
            <SmartImage className="scene__photo" src={area.image} alt={area.imageAlt || area.title} tone={index % 3} />
            <Reveal className="scene__card">
              <h3 className="title title--md">{area.title}</h3>
              <ul>
                {[...area.items, ...area.courtesy].map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}
              </ul>
            </Reveal>
          </article>
        );
      })}
    </section>
  );
}
