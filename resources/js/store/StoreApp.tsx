import React, { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './StoreContext';
import { StoreFooter, StoreHeader } from './components/StoreChrome';
import './store.css';

const HOME_TITLE = 'Divanya Luxury | Mobilier & décoration';
const HOME_DESCRIPTION = 'Découvrez l’univers Divanya Luxury : tables, bergères, chaises, salons et décoration pour un intérieur élégant. Retrouvez-nous à Casablanca.';

const StoreShell: React.FC = () => {
  const { home } = useStore();
  const { pathname } = useLocation();
  const isHome = pathname === '/boutique' || pathname === '/boutique/';

  useEffect(() => {
    const previousTitle = document.title;
    const meta = document.querySelector('meta[name="description"]');
    const previousDescription = meta?.getAttribute('content') ?? null;
    document.title = isHome ? HOME_TITLE : (home?.settings.brandName ?? 'Divanya Luxury');
    if (isHome) meta?.setAttribute('content', HOME_DESCRIPTION);
    return () => {
      document.title = previousTitle;
      if (meta && previousDescription !== null) meta.setAttribute('content', previousDescription);
    };
  }, [home, isHome]);

  return (
    <div className="materia-store">
      <StoreHeader />
      <main>
        <Suspense fallback={<p className="px-6 py-24 text-center text-sm text-[#8A8175]">Chargement…</p>}>
          <Outlet />
        </Suspense>
      </main>
      <StoreFooter />
    </div>
  );
};

export const StoreApp: React.FC = () => (
  <StoreProvider>
    <StoreShell />
  </StoreProvider>
);
