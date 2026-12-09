import { useCallback, useEffect, useState } from 'react';
import { PublicSite } from './components/PublicSite';
import { fetchAuthStatus } from './components/admin/AdminApi';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLogin } from './components/admin/AdminLogin';
import type { AdminAuthStatus, PublicSiteData } from './types/site';

function getCurrentPath(): string {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

function AdminRouteView({ onBackToSite }: { onBackToSite: () => void }) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [error, setError] = useState('');

  const refreshAuth = useCallback(async () => {
    try {
      const status = await fetchAuthStatus();
      setAuthStatus(status);
      setError('');
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to reach authentication server.'
      );
    }
  }, []);

  useEffect(() => {
    document.title = 'Admin Portal – NEXORA TECHNOLOGIES KOPPA';
    refreshAuth();
  }, [refreshAuth]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#061024] flex items-center justify-center p-6 text-white">
        <div className="rounded-2xl border border-red-400/30 bg-slate-900 p-6 max-w-md text-center space-y-4">
          <p className="text-sm text-red-200">{error}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={refreshAuth}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="rounded-xl border border-blue-500/40 px-4 py-2 text-sm font-medium text-blue-200"
            >
              Back to Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!authStatus) {
    return (
      <div className="min-h-screen bg-[#061024] flex items-center justify-center p-6 text-blue-100 text-sm">
        Checking admin session...
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <AdminLogin
        setupRequired={authStatus.setupRequired}
        dbConfigured={authStatus.dbConfigured !== false}
        notice={authStatus.notice}
        onAuthenticated={refreshAuth}
        onBackToSite={onBackToSite}
      />
    );
  }

  return (
    <AdminDashboard
      onLoggedOut={refreshAuth}
      onViewLiveSite={onBackToSite}
    />
  );
}

export default function App() {
  const [path, setPath] = useState<string>(getCurrentPath);
  const [siteData, setSiteData] = useState<PublicSiteData | null>(null);
  const [loadError, setLoadError] = useState('');

  const loadPublicSite = useCallback(async () => {
    try {
      const res = await fetch('/api/site', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as PublicSiteData;
      setSiteData(data);
      setLoadError('');
    } catch {
      setLoadError('Unable to load website content. Please refresh the page.');
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = getCurrentPath();
      setPath(next);
      if (next !== '/admin') {
        loadPublicSite();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [loadPublicSite]);

  useEffect(() => {
    if (path !== '/admin') {
      loadPublicSite();
    }
  }, [path, loadPublicSite]);

  const navigateTo = useCallback(
    (nextPath: '/' | '/admin') => {
      if (getCurrentPath() !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      setPath(nextPath);
      if (nextPath === '/') {
        loadPublicSite();
      }
    },
    [loadPublicSite]
  );

  if (path === '/admin') {
    return <AdminRouteView onBackToSite={() => navigateTo('/')} />;
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#050E22] flex items-center justify-center p-6 text-white">
        <div className="rounded-2xl border border-blue-800 bg-slate-900 p-6 max-w-md text-center space-y-4">
          <p className="text-sm text-blue-100">{loadError}</p>
          <button
            type="button"
            onClick={loadPublicSite}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Reload Website
          </button>
        </div>
      </div>
    );
  }

  if (!siteData) {
    return (
      <div className="min-h-screen bg-[#050E22] flex items-center justify-center p-6 text-blue-100 text-sm">
        Loading NEXORA TECHNOLOGIES KOPPA...
      </div>
    );
  }

  return (
    <PublicSite
      siteData={siteData}
      onNavigateAdmin={() => navigateTo('/admin')}
    />
  );
}
