import React, { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { TopBar } from './components/TopBar';
import { AtelierGradientLogo } from './components/AtelierGradientLogo';
import { ParallaxArchBackdrop } from './components/ParallaxArchBackdrop';
import { HomeView } from './components/HomeView';
import { CatalogView } from './components/CatalogView';
import { ProductDetailView } from './components/ProductDetailView';
import { VendorProfileView } from './components/VendorProfileView';
import { CreateShopView } from './components/CreateShopView';
import { QuoteBagView } from './components/QuoteBagView';
import { QuoteBagDrawer } from './components/QuoteBagDrawer';
import { MyQuotesView } from './components/MyQuotesView';
import { QuoteExportView } from './components/QuoteExportView';
import { SellerStudioView } from './components/SellerStudioView';
import { NotFoundView } from './components/NotFoundView';
import { ProductEditorView } from './components/ProductEditorView';
import { SuperadminView } from './components/SuperadminView';
import { AdminLoginPortal } from './components/AdminLoginPortal';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';
import { FirebaseErrorBoundary } from './components/FirebaseErrorBoundary';
import { PrivacyView, TermsView } from './components/LegalPages';
import { DesignStudio } from './design-system/DesignStudio';
import { applyApprovedDesignTokens, DESIGN_STORAGE_KEY } from './design-system/applyTokensToDom';

const AdminSessionGate: React.FC<{ loading: boolean; onSignIn: () => void }> = ({
  loading,
  onSignIn,
}) => (
  <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6 py-16 text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC]">
    <div className="w-full max-w-md rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-8 text-center shadow-sm">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--ap-radius-lg,10px)] border border-[#0F766E]/30 bg-[#F0FDFA] text-[#0F766E] dark:border-[#14B8A6]/30 dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold">
        Admin Access Required
      </h1>
      <p className="mt-2 text-sm text-[#475569] dark:text-[#94A3B8]">
        {loading ? 'Verifying session…' : 'Sign in via the admin portal.'}
      </p>
      <button
        type="button"
        onClick={() => {
          onSignIn();
          window.location.assign('/superadmino');
        }}
        disabled={loading}
        className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] px-5 text-sm font-semibold text-white hover:bg-[var(--ap-primary-hover,#115E59)] disabled:opacity-50 cursor-pointer"
      >
        Open Admin Sign-In
      </button>
    </div>
  </div>
);

const AppShell: React.FC = () => {
  const {
    activeView,
    setActiveView,
    toast,
    dismissToast,
    openQuoteBagDrawer,
    openQuoteBagPage,
    toggleTheme,
  } = useMarketplace();

  const { status: adminStatus, user: adminUser } = useAdminAuth();

  const isHome = activeView === 'home';
  const adminMode = activeView === 'superadmin';
  const sellerMode =
    adminMode ||
    activeView === 'seller_studio' ||
    activeView === 'product_editor';

  useEffect(() => {
    const main = document.getElementById('main-content');
    if (main) {
      main.focus({ preventScroll: true });
    }
  }, [activeView]);

  useEffect(() => {
    let gChordActive = false;
    let chordTimer: number | undefined;

    const clearChord = () => {
      gChordActive = false;
      if (chordTimer) {
        window.clearTimeout(chordTimer);
        chordTimer = undefined;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')
      ) {
        clearChord();
        return;
      }

      const key = e.key.toLowerCase();

      if (gChordActive) {
        clearChord();
        if (key === 'h') {
          e.preventDefault();
          setActiveView('home');
          return;
        }
        if (key === 'c') {
          e.preventDefault();
          setActiveView('catalog');
          return;
        }
        if (key === 'q') {
          e.preventDefault();
          setActiveView('my_quotes');
          return;
        }
        if (key === 'b') {
          e.preventDefault();
          openQuoteBagPage();
          return;
        }
        if (key === 's') {
          e.preventDefault();
          setActiveView('seller_studio');
          return;
        }
        if (key === 'o') {
          e.preventDefault();
          setActiveView('create_shop');
          return;
        }
      }

      if (key === 'g') {
        gChordActive = true;
        chordTimer = window.setTimeout(clearChord, 1100);
        return;
      }

      if (e.key === '/') {
        const search = document.querySelector<HTMLInputElement>(
          'input[aria-label="Search catalog"]'
        );
        if (search) {
          e.preventDefault();
          search.focus();
        } else {
          e.preventDefault();
          setActiveView('catalog');
          window.setTimeout(() => {
            document
              .querySelector<HTMLInputElement>('input[aria-label="Search catalog"]')
              ?.focus();
          }, 80);
        }
      } else if (key === 'b') {
        e.preventDefault();
        openQuoteBagDrawer();
      } else if (key === 't') {
        e.preventDefault();
        toggleTheme();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearChord();
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openQuoteBagDrawer, openQuoteBagPage, setActiveView, toggleTheme]);

  return (
    <div
      className={`relative flex flex-col bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-[#F8FAFC] transition-colors duration-200 ${
        isHome ? 'h-dvh overflow-hidden' : 'min-h-screen'
      }`}
    >
      <ParallaxArchBackdrop variant={isHome ? 'vivid' : 'subtle'} />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[var(--ap-radius-md,8px)] focus:bg-[var(--ap-primary,#0F766E)] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        Skip to main content
      </a>
      {!sellerMode && <TopBar />}

      <main
        id="main-content"
        tabIndex={-1}
        className={`relative z-10 flex-1 outline-none ${isHome ? 'min-h-0 flex flex-col overflow-hidden' : ''}`}
      >
        {activeView === 'home' && <HomeView />}
        {activeView === 'catalog' && <CatalogView />}
        {activeView === 'product_detail' && <ProductDetailView />}
        {activeView === 'vendor_profile' && <VendorProfileView />}
        {activeView === 'create_shop' && <CreateShopView />}
        {activeView === 'quote_bag' && <QuoteBagView />}
        {activeView === 'my_quotes' && <MyQuotesView />}
        {activeView === 'quote_export' && <QuoteExportView />}
        {activeView === 'seller_studio' && <SellerStudioView />}
        {activeView === 'product_editor' && <ProductEditorView />}
        {activeView === 'superadmin' && adminStatus === 'authenticated' && adminUser && (
          <SuperadminView user={adminUser} />
        )}
        {activeView === 'superadmin' && adminStatus !== 'authenticated' && (
          <AdminSessionGate
            loading={adminStatus === 'loading'}
            onSignIn={() => {
              window.history.replaceState(null, '', '/superadmino');
            }}
          />
        )}
        {activeView === 'terms' && <TermsView />}
        {activeView === 'privacy' && <PrivacyView />}
        {activeView === 'not_found' && <NotFoundView />}
      </main>

      <QuoteBagDrawer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-[var(--ap-radius-xl,12px)] border border-[#1F2937] bg-[#0F172A] px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#14B8A6]" aria-hidden="true" />
          <span className="flex-1">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                dismissToast();
              }}
              className="shrink-0 rounded-[var(--ap-radius-sm,4px)] bg-[#D97706] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#B45309] transition-colors cursor-pointer"
            >
              {toast.undoLabel ?? 'Undo'}
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="shrink-0 rounded p-0.5 text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {!sellerMode && (
        <footer className="no-print relative z-10 shrink-0 border-t border-[#E2E8F0] bg-white dark:border-[#1F2937] dark:bg-[#111827] text-[#475569] dark:text-[#94A3B8]">
          <div
            className={`mx-auto flex max-w-[1200px] flex-col items-start justify-between px-4 sm:px-6 text-xs sm:flex-row sm:items-center ${
              isHome ? 'gap-2.5 sm:gap-4 py-3 sm:py-4' : 'gap-4 py-6'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <AtelierGradientLogo className="h-7 w-7 shrink-0" />
              <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Atelier Pavilion
              </span>
              <span aria-hidden="true">·</span>
              <span>Nairobi Event Rentals</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:gap-5">
              <a
                href="#/"
                onClick={(e) => { e.preventDefault(); setActiveView('home'); }}
                className="font-medium hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
              >
                Home
              </a>
              <a
                href="#/catalog"
                onClick={(e) => { e.preventDefault(); setActiveView('catalog'); }}
                className="font-medium hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
              >
                Marketplace
              </a>
              <a
                href="#/terms"
                className="hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
              >
                Terms
              </a>
              <a
                href="#/privacy"
                className="hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
              >
                Privacy
              </a>
              <a
                href="#/quotes"
                onClick={(e) => { e.preventDefault(); setActiveView('my_quotes'); }}
                className="font-medium hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
              >
                My Quotes
              </a>
              <a
                href="#/create-shop"
                onClick={(e) => { e.preventDefault(); setActiveView('create_shop'); }}
                className="font-medium hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
              >
                List Inventory
              </a>
              <a
                href="#/seller"
                onClick={(e) => { e.preventDefault(); setActiveView('seller_studio'); }}
                className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline transition-colors cursor-pointer"
              >
                Seller Studio
              </a>
              <a
                href="/superadmino"
                className="font-medium hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
              >
                Super Admin
              </a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

function isAdminPortalLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/superadmino' || window.location.hash === '#/superadmino'
  );
}

function isAdminDashboardLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/superadmin' || window.location.hash === '#/superadmin';
}

function isDesignStudioLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/design' ||
    window.location.hash === '#/design' ||
    window.location.hash === '#design'
  );
}

function AppRoutes() {
  const { setActiveView } = useMarketplace();
  const { status: adminStatus } = useAdminAuth();
  const [adminPortal, setAdminPortal] = useState(isAdminPortalLocation);
  const [isDesignStudio, setIsDesignStudio] = useState(isDesignStudioLocation);

  useEffect(() => {
    applyApprovedDesignTokens();

    const observer = new MutationObserver(() => {
      applyApprovedDesignTokens();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key === DESIGN_STORAGE_KEY || e.key === null) {
        applyApprovedDesignTokens();
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      observer.disconnect();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const syncLocation = () => {
      setAdminPortal(isAdminPortalLocation());
      setIsDesignStudio(isDesignStudioLocation());
    };
    window.addEventListener('popstate', syncLocation);
    window.addEventListener('hashchange', syncLocation);
    return () => {
      window.removeEventListener('popstate', syncLocation);
      window.removeEventListener('hashchange', syncLocation);
    };
  }, []);

  useEffect(() => {
    if (adminPortal || adminStatus !== 'anonymous' || !isAdminDashboardLocation()) return;
    window.history.replaceState(null, '', '/superadmino');
    window.location.hash = '#/superadmino';
    setAdminPortal(true);
  }, [adminPortal, adminStatus]);

  const enterDashboard = React.useCallback(() => {
    window.history.replaceState(null, '', '/superadmin');
    window.location.hash = '#/superadmin';
    setActiveView('superadmin');
    setAdminPortal(false);
  }, [setActiveView]);

  const returnToMarketplace = React.useCallback(() => {
    window.history.replaceState(null, '', '/');
    window.location.hash = '#/';
    setActiveView('home');
    setAdminPortal(false);
    setIsDesignStudio(false);
  }, [setActiveView]);

  if (isDesignStudio) {
    return <DesignStudio onReturnToMarketplace={returnToMarketplace} />;
  }

  return adminPortal ? (
    <AdminLoginPortal
      onAuthenticated={enterDashboard}
      onReturnToMarketplace={returnToMarketplace}
    />
  ) : (
    <AppShell />
  );
}

export default function App() {
  return (
    <FirebaseErrorBoundary>
      <FirebaseAuthProvider>
        <AdminAuthProvider>
          <MarketplaceProvider>
            <AppRoutes />
          </MarketplaceProvider>
        </AdminAuthProvider>
      </FirebaseAuthProvider>
    </FirebaseErrorBoundary>
  );
}
