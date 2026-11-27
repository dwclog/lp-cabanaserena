import { useEffect } from 'react';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Brilho dos botões de vidro: informa ao CSS onde está o ponteiro. */
export function useGlassLight() {
  useEffect(() => {
    const move = (event) => {
      const target = event.target.closest?.('.btn, .pill, .glass');
      if (!target) return;
      const box = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${event.clientX - box.left}px`);
      target.style.setProperty('--my', `${event.clientY - box.top}px`);
    };
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerdown', move, { passive: true });
    return () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerdown', move);
    };
  }, []);
}

/**
 * Movimento ligado à rolagem:
 *  --scroll (0 a 1) no topo da página;
 *  --shift (-1 a 1) nos elementos com data-parallax, conforme a posição na tela.
 * Também pausa as animações contínuas do que está fora da tela (data-scene).
 */
export function useCinema(ready, route) {
  useEffect(() => {
    if (!ready) return undefined;
    const scenes = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
    });
    document.querySelectorAll('[data-scene]').forEach((node) => scenes.observe(node));
    if (reduced()) return () => scenes.disconnect();

    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      document.querySelectorAll('[data-hero]').forEach((node) => {
        const progress = Math.min(Math.max(window.scrollY / node.offsetHeight, 0), 1);
        node.style.setProperty('--scroll', progress.toFixed(3));
      });
      document.querySelectorAll('[data-parallax]').forEach((node) => {
        const box = node.getBoundingClientRect();
        if (box.bottom < 0 || box.top > height) return;
        const shift = (box.top + box.height / 2 - height / 2) / ((height + box.height) / 2);
        node.style.setProperty('--shift', Math.min(Math.max(shift, -1), 1).toFixed(3));
      });
    };
    const request = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      scenes.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, [ready, route]);
}
