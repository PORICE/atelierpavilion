import React, { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { TopBar } from './components/TopBar';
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
import { StripeSampleCheckoutView } from './components/StripeSampleCheckoutView';
import { SuperadminView } from './components/SuperadminView';
import { AdminLoginPortal } from './components/AdminLoginPortal';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { PrivacyView, TermsView } from './components/LegalPages';

const AdminSessionGate: React.FC<{ loading: boolean; onSignIn: () => void }> = ({
  loading,
  onSignIn,
}) => (
  <div className="flex min-h-screen items-center justify-center bg-[#F3F0EA] px-6 py-16 text-[#20232B] dark:bg-[#111318] dark:text-[#F4F5F7]">
    <div className="w-full max-w-md rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FCFBF8] dark:bg-[#181B22] p-8 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#1E3A5F]/35 text-[#1E3A5F] dark:border-[#A8CCF5]/35 dark:text-[#A8CCF5]">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>
        Administrative access required
      </h1>
      <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
        {loading ? 'Verifying your secure session…' : 'Sign in through the dedicated administrator portal to continue.'}
      </p>
      <button
        type="button"
        onClick={() => {
          onSignIn();
          window.location.assign('/superadmino');
        }}
        disabled={loading}
        className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#1E3A5F] px-5 text-sm font-semibold text-white hover:bg-[#162D4A] disabled:opacity-50"
      >
        Open secure sign-in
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
    resetDemoData,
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
    activeView === 'product_editor' ||
    activeView === 'stripe_checkout';

  const [showDemoChip, setShowDemoChip] = useState(() => {
    try {
      return localStorage.getItem('atelier_demo_chip_dismissed') !== '1';
    } catch {
      return true;
    }
  });

  const dismissDemoChip = () => {
    setShowDemoChip(false);
    try {
      localStorage.setItem('atelier_demo_chip_dismissed', '1');
    } catch {
      /* ignore */
    }
  };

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
      className={`relative flex flex-col bg-[#F3F0EA] text-[#20232B] dark:bg-[#111318] dark:text-[#F4F5F7] transition-colors duration-200 ${
        isHome ? 'h-dvh overflow-hidden' : 'min-h-screen'
      }`}
    >
      <ParallaxArchBackdrop variant={isHome ? 'vivid' : 'subtle'} />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-[#1E3A5F] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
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
        {activeView === 'stripe_checkout' && <StripeSampleCheckoutView />}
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
          className="no-print fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-[#272B36] bg-[#20232B] px-4 py-3 text-xs font-medium text-white"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#1E3A5F]" aria-hidden="true" />
          <span className="flex-1">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                dismissToast();
              }}
              className="shrink-0 rounded-lg bg-[#FFC247] px-2.5 py-1 text-[11px] font-bold text-[#20232B] hover:bg-[#F5B432] transition-colors cursor-pointer"
            >
              {toast.undoLabel ?? 'Undo'}
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="shrink-0 rounded p-0.5 text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {!sellerMode && (
        <footer className="no-print relative z-10 shrink-0 border-t border-[#CBD2DE] bg-[#FAF7F2] dark:border-[#272B36] dark:bg-[#181B22] text-[#525C6E] dark:text-[#9CA3AF]">
          <div
            className={`mx-auto flex max-w-[1200px] flex-col items-start justify-between px-4 sm:px-6 text-xs sm:flex-row sm:items-center ${
              isHome ? 'gap-2.5 sm:gap-4 py-3 sm:py-4' : 'gap-4 py-7'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[#20232B] dark:text-[#F4F5F7]">
                Atelier Pavilion
              </span>
              <span aria-hidden="true">·</span>
              <span>Nairobi Event Rentals · Quotations powered by Ata</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:gap-5">
              <a
                href="#/"
                onClick={(e) => { e.preventDefault(); setActiveView('home'); }}
                className="font-medium hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] transition-colors cursor-pointer"
              >
                Home
              </a>
              <a
                href="#/catalog"
                onClick={(e) => { e.preventDefault(); setActiveView('catalog'); }}
                className="font-medium hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] transition-colors cursor-pointer"
              >
                Marketplace
              </a>
              <a
                href="#/terms"
                className="hover:text-[#20232B] dark:hover:text-white transition-colors cursor-pointer"
              >
                Terms
              </a>
              <a
                href="#/privacy"
                className="hover:text-[#20232B] dark:hover:text-white transition-colors cursor-pointer"
              >
                Privacy
              </a>
              <a
                href="#/quotes"
                onClick={(e) => { e.preventDefault(); setActiveView('my_quotes'); }}
                className="font-medium hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] transition-colors cursor-pointer"
              >
                My Quotes
              </a>
              <a
                href="#/create-shop"
                onClick={(e) => { e.preventDefault(); setActiveView('create_shop'); }}
                className="font-medium hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] transition-colors cursor-pointer"
              >
                Become a supplier
              </a>
              <a
                href="#/seller"
                onClick={(e) => { e.preventDefault(); setActiveView('seller_studio'); }}
                className="font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] hover:underline transition-colors cursor-pointer"
              >
                Seller Studio
              </a>
              <a
                href="/superadmino"
                className="font-medium hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] transition-colors cursor-pointer"
              >
                Admin portal
              </a>
              {showDemoChip && (
                <span className="inline-flex items-center gap-2 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3 py-1 text-[11px]">
                  <span className="text-[#525C6E] dark:text-[#9CA3AF]">Demo catalog</span>
                  <button
                    type="button"
                    onClick={resetDemoData}
                    className="font-semibold text-[#1E3A5F] hover:underline dark:text-[#A8CCF5] cursor-pointer"
                  >
                    Load full demo
                  </button>
                  <button
                    type="button"
                    aria-label="Dismiss demo notice"
                    onClick={dismissDemoChip}
                    className="text-[#525C6E] hover:text-[#20232B] dark:text-[#9CA3AF] dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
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

function AppRoutes() {
  const { setActiveView } = useMarketplace();
  const { status: adminStatus } = useAdminAuth();
  const [adminPortal, setAdminPortal] = useState(isAdminPortalLocation);

  useEffect(() => {
    const syncLocation = () => setAdminPortal(isAdminPortalLocation());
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
  }, [setActiveView]);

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
    <AdminAuthProvider>
      <MarketplaceProvider>
        <AppRoutes />
      </MarketplaceProvider>
    </AdminAuthProvider>
  );
}
