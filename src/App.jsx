import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import SiteLayout from './components/SiteLayout.jsx';
import Home from './pages/Home.jsx';
import Availability from './pages/Availability.jsx';
import NotFound from './pages/NotFound.jsx';
import Loading from './components/Loading.jsx';
import { useGlassLight } from './lib/useCinema.js';

// O painel só é baixado por quem acessa /admin.
const AdminPage = lazy(() => import('./admin/AdminPage.jsx'));

export default function App() {
  useGlassLight();
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="disponibilidade" element={<Availability />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route
        path="admin/*"
        element={
          <Suspense fallback={<Loading />}>
            <AdminPage />
          </Suspense>
        }
      />
    </Routes>
  );
}
