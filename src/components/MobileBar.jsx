import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import WhatsAppButton from './WhatsAppButton.jsx';
import { useSiteData } from '../context/SiteData.jsx';

/** Atalho fixo no celular, visível depois do topo e antes do final da página. */
export default function MobileBar() {
  const { site } = useSiteData();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - window.innerHeight * 0.9;
      setVisible(window.scrollY > window.innerHeight * 0.8 && !nearEnd);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className={`mobile-bar ${visible ? 'is-visible' : ''}`} inert={!visible}>
      <Link to="/disponibilidade" className="btn btn--light">
        <CalendarDays size={18} strokeWidth={1.6} aria-hidden="true" />
        Ver datas
      </Link>
      {site.generalInfo.whatsapp && <WhatsAppButton className="btn btn--outline">WhatsApp</WhatsAppButton>}
    </div>
  );
}
