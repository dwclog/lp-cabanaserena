import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import SmartImage from './SmartImage.jsx';

/** Visualização ampliada: setas do teclado, deslize no celular e Esc para fechar. */
export default function Lightbox({ photos, index, onChange, onClose }) {
  const ref = useRef(null);
  const startX = useRef(null);
  const total = photos.length;
  const photo = photos[index];
  const go = (step) => onChange((index + step + total) % total);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('no-scroll');
    return () => document.body.classList.remove('no-scroll');
  }, []);

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label="Fotografia ampliada"
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') go(1);
        if (event.key === 'ArrowLeft') go(-1);
      }}
    >
      <button type="button" className="lightbox__close glass" onClick={() => ref.current.close()} aria-label="Fechar" autoFocus>
        <X strokeWidth={1.4} />
      </button>
      <figure
        onPointerDown={(event) => { startX.current = event.clientX; }}
        onPointerUp={(event) => {
          if (startX.current === null) return;
          const distance = event.clientX - startX.current;
          startX.current = null;
          if (Math.abs(distance) > 50) go(distance < 0 ? 1 : -1);
        }}
        onPointerCancel={() => { startX.current = null; }}
      >
        <SmartImage key={photo.id} className="lightbox__photo" src={photo.image} alt={photo.alt || 'Fotografia da Cabana Serena'} eager label={false} />
        <figcaption>
          <span>{photo.alt}</span>
          <span aria-live="polite">{index + 1} de {total}</span>
        </figcaption>
      </figure>
      {total > 1 && (
        <>
          <button type="button" className="lightbox__arrow lightbox__arrow--prev glass" onClick={() => go(-1)} aria-label="Foto anterior">
            <ChevronLeft strokeWidth={1.4} />
          </button>
          <button type="button" className="lightbox__arrow lightbox__arrow--next glass" onClick={() => go(1)} aria-label="Próxima foto">
            <ChevronRight strokeWidth={1.4} />
          </button>
        </>
      )}
    </dialog>
  );
}
