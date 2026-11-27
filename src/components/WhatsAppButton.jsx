import { MessageCircle } from 'lucide-react';
import { useSiteData } from '../context/SiteData.jsx';
import { reservationMessage, whatsappUrl } from '../lib/whatsapp.js';

export default function WhatsAppButton({ children = 'Falar pelo WhatsApp', message, className = 'btn btn--solid' }) {
  const { site } = useSiteData();
  const number = site?.generalInfo.whatsapp;
  const icon = <MessageCircle size={18} strokeWidth={1.6} aria-hidden="true" />;

  if (!number) {
    return (
      <button type="button" className={className} disabled title="O número de WhatsApp ainda não foi cadastrado.">
        {icon}
        WhatsApp em breve
      </button>
    );
  }
  return (
    <a className={className} href={whatsappUrl(number, message || reservationMessage())} target="_blank" rel="noopener noreferrer">
      {icon}
      {children}
    </a>
  );
}
