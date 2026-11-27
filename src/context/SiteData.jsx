import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { publicApi } from '../services/api.js';

const SiteDataContext = createContext(null);

export function SiteDataProvider({ children }) {
  const [state, setState] = useState({ site: null, error: '' });

  const load = useCallback(() => {
    setState((current) => ({ ...current, error: '' }));
    publicApi
      .site()
      .then((site) => setState({ site, error: '' }))
      .catch((error) => setState((current) => ({ ...current, error: error.message })));
  }, []);

  useEffect(load, [load]);

  return <SiteDataContext.Provider value={{ ...state, reload: load }}>{children}</SiteDataContext.Provider>;
}

export const useSiteData = () => useContext(SiteDataContext);
