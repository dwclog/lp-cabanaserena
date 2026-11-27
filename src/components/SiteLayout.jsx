import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteDataProvider, useSiteData } from '../context/SiteData.jsx';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import Loading from './Loading.jsx';
import { useCinema } from '../lib/useCinema.js';

/** Rola até a seção do endereço (/#galeria) ou ao topo ao trocar de página. */
function useScrollToHash(ready) {
  const { pathname, hash, key } = useLocation();
  const previousPath = useRef(null);
  useEffect(() => {
    if (!ready) return;
    const samePage = previousPath.current === pathname;
    previousPath.current = pathname;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // aguarda o menu móvel fechar antes de rolar
    const frame = requestAnimationFrame(() => {
      const target = hash && document.getElementById(hash.slice(1));
      if (target) target.scrollIntoView({ behavior: samePage && !reduce ? 'smooth' : 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, pathname, hash, key]);
}

function Layout() {
  const { site, error, reload } = useSiteData();
  useScrollToHash(Boolean(site));
  const { pathname } = useLocation();
  useCinema(Boolean(site), pathname);
  if (!site) return <Loading error={error} onRetry={reload} />;
  return (
    <>
      <a className="skip" href="#conteudo">Ir para o conteúdo</a>
      <Header />
      <main id="conteudo" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

export default function SiteLayout() {
  return (
    <SiteDataProvider>
      <Layout />
    </SiteDataProvider>
  );
}
