import { Suspense, lazy, useEffect } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { ErrorBoundary } from './shared/ErrorBoundary';
import { Loading } from './shared/components';
import { useDocumentTheme, usePreferences } from './shared/preferences';

const Workspace = lazy(() => import('./workspace/Workspace'));
const Demo = lazy(() => import('./workspace/Demo'));
const Admin = lazy(() => import('./admin/Admin'));

function BrowserPage({ page }: { page: string }) {
  useDocumentTheme();
  useEffect(() => {
    try {
      if (localStorage.getItem('overline.theme') === 'light') usePreferences.getState().setTheme('light');
    } catch { /* Keep the default theme. */ }
  }, []);
  const visit = page === 'visit' ? location.pathname.replace(/\/$/, '') : undefined;
  if (page === 'demo') return <Demo />;
  if (page === 'admin') return <Admin />;
  if (page === 'workspace' || visit) return <Workspace visit={visit} />;
  return null;
}

const root = document.getElementById('overline-root');
if (root) {
  const page = root.dataset.page ?? '';
  const app = <ErrorBoundary><Suspense fallback={<Loading />}><BrowserPage page={page} /></Suspense></ErrorBoundary>;
  const appOrigin = document.body.dataset.appOrigin;
  if (page === 'workspace' && appOrigin && location.origin !== appOrigin) {
    location.replace(appOrigin + '/app' + location.search + location.hash);
  } else if (page === 'home') {
    void import('./pages/Home').then(({ default: Home }) => {
      hydrateRoot(root, <Home radar={root.dataset.radar} />);
    });
  }
  else if (page) createRoot(root).render(app);
}
