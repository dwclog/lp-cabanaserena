import { Plus } from 'lucide-react';
import Reveal from '../Reveal.jsx';
import WhatsAppButton from '../WhatsAppButton.jsx';

export default function Faq({ items }) {
  if (!items.length) return null;
  return (
    <section id="duvidas" className="section faq">
      <div className="wrap faq__grid">
        <Reveal className="faq__intro">
          <h2 className="title">Perguntas frequentes</h2>
          <p>Não encontrou o que procurava? Pergunte diretamente.</p>
          <WhatsAppButton className="btn btn--quiet" />
        </Reveal>
        <Reveal className="faq__list">
          {items.map((item) => (
            <details key={item.id} name="faq">
              <summary>
                {item.question}
                <Plus size={20} strokeWidth={1.3} aria-hidden="true" />
              </summary>
              <p className={item.answer ? '' : 'is-pending'}>
                {item.answer || 'Esta informação será publicada em breve. Consulte-nos pelo WhatsApp.'}
              </p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
