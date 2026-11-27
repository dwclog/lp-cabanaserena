import { Link } from 'react-router-dom';
import Reveal from '../Reveal.jsx';
import SmartImage from '../SmartImage.jsx';
import WhatsAppButton from '../WhatsAppButton.jsx';
import Fireflies from '../Fireflies.jsx';

export default function FinalCta({ info }) {
  return (
    <section className="cta" aria-labelledby="titulo-final" data-parallax data-scene>
      <SmartImage className="cta__photo" src={info.ctaImage} alt="Entardecer na Cabana Serena" label={false} tone={2} />
      <div className="cta__shade" />
      <Fireflies count={14} />
      <span className="grain" aria-hidden="true" />
      <Reveal className="wrap cta__content">
        <h2 id="titulo-final" className="title title--hero">{info.ctaText}</h2>
        <div className="actions">
          <Link to="/disponibilidade" className="btn btn--light">Consultar disponibilidade</Link>
          <WhatsAppButton className="btn btn--outline" />
        </div>
      </Reveal>
    </section>
  );
}
