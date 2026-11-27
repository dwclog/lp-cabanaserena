import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Lightbox from '../Lightbox.jsx';
import SmartImage from '../SmartImage.jsx';

/** Posição de cada foto em relação à central (a lista é circular). */
const offsetOf = (index, active, total) => {
  const half = Math.floor(total / 2);
  return ((index - active + total + half) % total) - half;
};

/** Carrossel com a fotografia central ampliada. Setas, toque, teclado e ampliação. */
export default function Gallery({ photos }) {
  const [state, setState] = useState({ active: 0, previous: 0 });
  const [open, setOpen] = useState(false);
  const startX = useRef(null);
  const swiped = useRef(false);
  const total = photos.length;
  if (!total) return null;

  const active = Math.min(state.active, total - 1);
  const previous = Math.min(state.previous, total - 1);
  const show = (index) => setState({ active: (index + total) % total, previous: active });

  return (
    <section id="galeria" className="gallery" aria-labelledby="titulo-galeria" data-scene>
      {/* luz ambiente: a própria foto central, muito desfocada */}
      <div className="gallery__ambient" key={photos[active].id} aria-hidden="true">
        <SmartImage src={photos[active].image} alt="" label={false} />
      </div>
      <h2 id="titulo-galeria" className="gallery__title">Galeria</h2>
      <div
        className="carousel"
        role="group"
        aria-roledescription="carrossel"
        aria-label="Fotografias do espaço"
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') show(active + 1);
          if (event.key === 'ArrowLeft') show(active - 1);
        }}
        onPointerDown={(event) => {
          startX.current = event.clientX;
          swiped.current = false;
        }}
        onPointerUp={(event) => {
          if (startX.current === null) return;
          const distance = event.clientX - startX.current;
          startX.current = null;
          if (Math.abs(distance) > 40) {
            swiped.current = true;
            show(active + (distance < 0 ? 1 : -1));
          }
        }}
        onPointerCancel={() => { startX.current = null; }}
      >
        {photos.map((photo, index) => {
          const offset = offsetOf(index, active, total);
          const distance = Math.abs(offset);
          // quem dá a volta na lista muda de lado sem atravessar a tela
          const jumped = Math.abs(offset - offsetOf(index, previous, total)) > total / 2;
          const name = photo.alt || `Fotografia ${index + 1}`;
          return (
            <figure
              key={photo.id}
              className={`slide ${offset === 0 ? 'slide--active' : ''} ${jumped ? 'slide--jump' : ''}`}
              style={{ '--side': Math.sign(offset), '--steps': Math.max(distance - 1, 0) }}
              data-far={distance > 3 || undefined}
              aria-hidden={distance > 2 || undefined}
            >
              <button
                type="button"
                tabIndex={distance > 2 ? -1 : 0}
                aria-label={offset === 0 ? `Ampliar: ${name}` : `Mostrar: ${name}`}
                onClick={() => {
                  if (swiped.current) return;
                  if (offset === 0) setOpen(true);
                  else show(index);
                }}
              >
                <SmartImage src={photo.image} alt={name} label={false} />
              </button>
              <figcaption>{photo.alt}</figcaption>
            </figure>
          );
        })}
        {total > 1 && (
          <>
            <button type="button" className="carousel__arrow carousel__arrow--prev glass" onClick={() => show(active - 1)} aria-label="Foto anterior">
              <ArrowLeft size={20} strokeWidth={1.5} />
            </button>
            <button type="button" className="carousel__arrow carousel__arrow--next glass" onClick={() => show(active + 1)} aria-label="Próxima foto">
              <ArrowRight size={20} strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>
      <p className="sr-only" aria-live="polite">{photos[active].alt}, foto {active + 1} de {total}</p>
      {open && <Lightbox photos={photos} index={active} onChange={show} onClose={() => setOpen(false)} />}
    </section>
  );
}
