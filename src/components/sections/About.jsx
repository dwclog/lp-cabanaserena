import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Reveal from '../Reveal.jsx';
import SmartImage from '../SmartImage.jsx';

/** Painel editorial: fotografia ao fundo e um cartão claro com texto e imagens. */
export default function About({ info, outdoor }) {
  const highlight = outdoor[outdoor.length - 1];
  return (
    <section id="espaco" className="about">
      <div className="about__frame" data-parallax>
        <SmartImage className="about__backdrop" src={info.aboutImage} alt="Vista a partir da Cabana Serena" label={false} tone={2} />
        <div className="about__shade" />

        <Reveal className="about__card">
          <div className="about__head">
            <h2>{info.aboutTitle}</h2>
            <p>conforto e privacidade</p>
          </div>
          <p className="about__summary">
            Quarto com vista para os morros, cozinha equipada, sala com lareira e área externa com piscina.
          </p>
          <figure className="about__wide">
            <SmartImage src={info.aboutDetailImage} alt="Detalhe da Cabana Serena" label={false} />
            <figcaption>A cabana</figcaption>
          </figure>
          {highlight && (
            <figure className="about__small">
              <Link to="/#area-externa" tabIndex={-1} aria-hidden="true">
                <SmartImage src={highlight.image} alt={highlight.imageAlt || highlight.title} label={false} />
              </Link>
              <figcaption>{highlight.title}</figcaption>
            </figure>
          )}
          <p className="about__text">{info.aboutText}</p>
        </Reveal>

        <div className="about__side">
          <Link to="/disponibilidade" className="about__corner">
            consultar datas
            <span className="glass" aria-hidden="true"><ArrowUpRight size={18} strokeWidth={1.6} /></span>
          </Link>
          <p className="about__quote">Um lugar para desacelerar, com a natureza por perto.</p>
          <div>
            <Link to="/disponibilidade" className="about__start">planeje sua estadia</Link>
            <p className="about__fine">Escolha as datas no calendário e solicite a reserva pelo WhatsApp.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
