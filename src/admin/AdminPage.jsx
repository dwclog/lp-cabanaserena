import { useCallback, useEffect, useRef, useState } from 'react';
import { Baby, BedDouble, CalendarDays, CircleHelp, ExternalLink, Gift, Images, Info, LogOut, Receipt } from 'lucide-react';
import Loading from '../components/Loading.jsx';
import Logo from '../components/Logo.jsx';
import { adminApi } from '../services/api.js';
import { AdminContext } from './context.jsx';
import Login from './Login.jsx';
import CalendarTab from './tabs/CalendarTab.jsx';
import TariffTab from './tabs/TariffTab.jsx';
import PackagesTab from './tabs/PackagesTab.jsx';
import AreasTab from './tabs/AreasTab.jsx';
import GalleryTab from './tabs/GalleryTab.jsx';
import ChildrenTab from './tabs/ChildrenTab.jsx';
import FaqTab from './tabs/FaqTab.jsx';
import InfoTab from './tabs/InfoTab.jsx';
import '../styles/admin.css';

const TABS = [
  ['calendario', 'Calendário', CalendarDays, CalendarTab],
  ['tarifario', 'Tarifário', Receipt, TariffTab],
  ['pacotes', 'Pacotes', Gift, PackagesTab],
  ['comodidades', 'Comodidades', BedDouble, AreasTab],
  ['galeria', 'Galeria', Images, GalleryTab],
  ['criancas', 'Crianças', Baby, ChildrenTab],
  ['perguntas', 'Perguntas', CircleHelp, FaqTab],
  ['informacoes', 'Informações', Info, InfoTab],
];

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('calendario');
  const [expired, setExpired] = useState(false);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [bootError, setBootError] = useState('');
  const dirtyRef = useRef(false);
  const setDirty = useCallback((value) => { dirtyRef.current = value; }, []);

  const fail = useCallback((error) => {
    if (error.status === 401) {
      setExpired(true);
      return;
    }
    setToast({ type: 'error', message: error.message, conflict: error.status === 409 });
  }, []);

  const reload = useCallback(() => adminApi.data().then(setData).catch(fail), [fail]);

  const start = useCallback(() => {
    setBootError('');
    adminApi
      .session()
      .then(async (result) => {
        if (result.authenticated) setData(await adminApi.data());
        setSession(result);
      })
      .catch((error) => setBootError(error.message));
  }, []);

  useEffect(() => {
    document.title = 'Painel | Cabana Serena';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.append(robots);
    start();
    const warn = (event) => {
      if (dirtyRef.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      robots.remove();
      window.removeEventListener('beforeunload', warn);
    };
  }, [start]);

  useEffect(() => {
    if (toast?.type !== 'success') return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  /** Executa uma operação no servidor, com aviso de sucesso ou erro. */
  const run = useCallback(
    async (action, success, { keepData = false } = {}) => {
      setBusy(true);
      setToast(null);
      try {
        const result = await action();
        if (!keepData) setData(result);
        setToast({ type: 'success', message: success });
        return true;
      } catch (error) {
        fail(error);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [fail],
  );

  const confirmLeave = useCallback(
    () => !dirtyRef.current || window.confirm('Há alterações não salvas. Deseja descartá-las?'),
    [],
  );

  if (!session) return <Loading error={bootError} onRetry={start} />;

  if (!session.authenticated) {
    return (
      <Login
        configured={session.configured}
        onSuccess={async () => {
          try {
            setData(await adminApi.data());
            setSession({ authenticated: true, configured: true });
          } catch (error) {
            setBootError(error.message);
            setSession(null);
          }
        }}
      />
    );
  }

  if (!data) return <Loading />;

  function openTab(next) {
    if (next === tab || !confirmLeave()) return;
    setTab(next);
    setToast(null);
    window.scrollTo(0, 0);
    reload(); // traz alterações feitas em outro aparelho
  }

  async function logout() {
    if (!confirmLeave()) return;
    try {
      await adminApi.logout();
    } catch (error) {
      if (error.status !== 401) return fail(error);
    }
    dirtyRef.current = false;
    window.location.assign('/admin');
    return undefined;
  }

  const Current = TABS.find(([id]) => id === tab)[3];

  return (
    <AdminContext.Provider value={{ data, run, busy, setDirty, confirmLeave }}>
      <div className="admin" inert={expired}>
        <header className="admin__top">
          <Logo />
          <div>
            <a href="/" target="_blank" rel="noopener"><ExternalLink size={18} aria-hidden="true" /><span>Ver site</span></a>
            <button type="button" onClick={logout}><LogOut size={18} aria-hidden="true" /><span>Sair</span></button>
          </div>
        </header>
        <nav className="admin__tabs" aria-label="Seções do painel">
          {TABS.map(([id, label, Icon]) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => openTab(id)}>
              <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
        <main className="admin__main">
          <fieldset disabled={busy}>
            <Current />
          </fieldset>
        </main>
      </div>
      <div className="toast-region" aria-live="polite">
        {toast && (
          <div className={`toast toast--${toast.type}`}>
            <p>{toast.message}</p>
            {toast.conflict && (
              <button type="button" onClick={() => { setToast(null); reload(); }}>Recarregar dados</button>
            )}
            <button type="button" onClick={() => setToast(null)}>Fechar</button>
          </div>
        )}
      </div>
      {expired && (
        <Login
          expired
          configured
          onSuccess={() => {
            setExpired(false);
            setToast({ type: 'success', message: 'Você entrou novamente. Salve as alterações pendentes.' });
          }}
        />
      )}
    </AdminContext.Provider>
  );
}
