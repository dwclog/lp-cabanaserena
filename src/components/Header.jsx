import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from './Logo.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';

const LINKS = [
  { id: 'espaco', label: 'O espaço' },
  { id: 'galeria', label: 'Galeria' },
  { id: 'comodidades', label: 'Comodidades' },
  { id: 'area-externa', label: 'Área externa' },
  { id: 'familia', label: 'Família', mobileOnly: true },
  { id: 'tarifario', label: 'Tarifário' },
  { id: 'pacotes', label: 'Pacotes', mobileOnly: true },
  { id: 'localizacao', label: 'Localização', mobileOnly: true },
  { id: 'duvidas', label: 'Dúvidas' },
];

export default function Header() {
  const { pathname, hash, key } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname, hash, key]);

  useEffect(() => {
    if (!open) return undefined;
    const desktop = window.matchMedia('(min-width: 1240px)');
    const close = () => setOpen(false);
    const onKey = (event) => event.key === 'Escape' && close();
    document.body.classList.add('no-scroll');
    document.getElementById('conteudo')?.setAttribute('inert', '');
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', close);
    return () => {
      document.body.classList.remove('no-scroll');
      document.getElementById('conteudo')?.removeAttribute('inert');
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', close);
    };
  }, [open]);

  return (
    <header className={`header ${scrolled || pathname !== '/' ? 'header--scrolled' : ''} ${open ? 'header--open' : ''}`}>
      <div className="header__bar glass">
        <nav className="header__nav" aria-label="Principal">
          {LINKS.filter((link) => !link.mobileOnly).map((link) => (
            <Link key={link.id} to={`/#${link.id}`}>{link.label}</Link>
          ))}
        </nav>
        <Link to="/" className="header__logo" aria-label="Cabana Serena, página inicial">
          <Logo compact />
        </Link>
        <Link to="/disponibilidade" className="btn btn--white header__cta">Ver datas</Link>
        <button
          type="button"
          className="header__toggle"
          aria-expanded={open}
          aria-controls="menu-movel"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X strokeWidth={1.4} /> : <Menu strokeWidth={1.4} />}
        </button>
      </div>
      <div id="menu-movel" className="menu" hidden={!open}>
        <nav aria-label="Menu">
          {LINKS.map((link) => (
            <Link key={link.id} to={`/#${link.id}`}>{link.label}</Link>
          ))}
        </nav>
        <div className="menu__actions">
          <Link to="/disponibilidade" className="btn btn--light">Consultar disponibilidade</Link>
          <WhatsAppButton className="btn btn--outline" />
        </div>
      </div>
    </header>
  );
}
