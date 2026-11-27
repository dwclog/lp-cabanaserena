import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import SmartImage from '../SmartImage.jsx';
import Fireflies from '../Fireflies.jsx';

export default function Hero({ info }) {
  return (
    <section className="hero" aria-labelledby="titulo-principal" data-hero data-scene>
      <div className="hero__frame" style={{ '--hero-image': info.heroImage ? `url("${info.heroImage}")` : 'none' }}>
        {/* FOTO PRINCIPAL DO HERO: /images/hero/hero-cabana-serena.jpg (editável no painel) */}
        <SmartImage className="hero__photo" src={info.heroImage} alt="Cabana Serena ao entardecer, com deck de madeira e luzes acesas entre as árvores" eager label={false} tone={2} />
        <div className="hero__shade" />
        <Fireflies count={18} />
        <span className="grain" aria-hidden="true" />

        <h1 id="titulo-principal" className="hero__name">
          <span>Cabana</span> <span>Serena</span>
        </h1>
        <p className="hero__note">{info.heroText}</p>

        <div className="hero__call">
          <p className="hero__phrase">{info.heroPhrase}</p>
          <div className="hero__actions">
            <Link to="/#espaco" className="pill pill--main">
              Conheça o espaço
              <span aria-hidden="true"><ArrowUpRight size={22} strokeWidth={1.5} /></span>
            </Link>
            <Link to="/disponibilidade" className="pill pill--white">Consultar disponibilidade</Link>
          </div>
        </div>

        <Link to="/#tarifario" className="hero__card glass">
          <strong>Tarifário</strong>
          <span>Veja os valores das diárias e as formas de pagamento.</span>
          <i aria-hidden="true"><ArrowUpRight size={18} strokeWidth={1.6} /></i>
        </Link>
      </div>
    </section>
  );
}
