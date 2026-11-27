import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useSiteData } from '../context/SiteData.jsx';
import { whatsappUrl, reservationMessage } from '../lib/whatsapp.js';

export default function Footer() {
  const { site } = useSiteData();
  const { instagram, whatsapp, address } = site.generalInfo;
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div>
          <Logo />
          <p className="footer__phrase">{site.generalInfo.heroPhrase}</p>
        </div>
        <nav aria-label="Rodapé" className="footer__links">
          <Link to="/#espaco">O espaço</Link>
          <Link to="/#tarifario">Tarifário</Link>
          <Link to="/disponibilidade">Disponibilidade</Link>
          <Link to="/#duvidas">Dúvidas</Link>
        </nav>
        <div className="footer__links">
          {whatsapp && (
            <a href={whatsappUrl(whatsapp, reservationMessage())} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          )}
          {instagram && (
            <a href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noopener noreferrer">
              Instagram @{instagram}
            </a>
          )}
          {address && <p>{address}</p>}
        </div>
      </div>
      <p className="wrap footer__legal">© {new Date().getFullYear()} Cabana Serena</p>
    </footer>
  );
}
