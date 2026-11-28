import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { TopBar } from './components/TopBar';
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

const AppShell: React.FC = () => {
 const { activeView, setActiveView, toastMessage, resetDemoData, openQuoteBagDrawer } = useMarketplace();

 const sellerMode =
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
 const onKeyDown = (e: KeyboardEvent) => {
 if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
 const target = e.target as HTMLElement | null;
 if (
 target?.isContentEditable ||
 ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')
 ) return;
 if (e.key === '/') {
 const search = document.querySelector<HTMLInputElement>('input[aria-label="Search catalog"]');
 if (search) {
 e.preventDefault();
 search.focus();
 }
 } else if (e.key.toLowerCase() === 'b') {
 e.preventDefault();
 openQuoteBagDrawer();
 }
 };
 document.addEventListener('keydown', onKeyDown);
 return () => document.removeEventListener('keydown', onKeyDown);
 }, [openQuoteBagDrawer]);

 return (
 <div className="flex min-h-screen flex-col bg-transparent text-slate-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
 <a
 href="#main-content"
 className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[#1E3A5F] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
 onClick={(e) => {
 e.preventDefault();
 document.getElementById('main-content')?.focus();
 }}
 >
 Skip to main content
 </a>
 {!sellerMode && <TopBar />}

 <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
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
 {activeView === 'not_found' && <NotFoundView />}
 </main>

 <QuoteBagDrawer />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 rounded-lg border border-slate-700/60 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        >
          {toastMessage}
        </div>
      )}

      {!sellerMode && (
        <footer className="no-print border-t border-slate-200 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950 text-slate-600 dark:text-zinc-400">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-6 py-7 text-xs text-slate-600 dark:text-zinc-400 sm:flex-row sm:items-center">
            <div>
              <span className="font-editorial text-base font-semibold text-slate-900 dark:text-zinc-100">
                Atelier Pavilion
              </span>
              <span aria-hidden="true"> · </span>
              <span>Nairobi Event Rentals · Quotations powered by Ata</span>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <a
                href="#/catalog"
                onClick={(e) => { e.preventDefault(); setActiveView('catalog'); }}
                className="hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer"
              >
                Catalog
              </a>
              <a
                href="#/terms"
                className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                Terms
              </a>
              <a
                href="#/privacy"
                className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                Privacy
              </a>
              <a
                href="#/quotes"
                onClick={(e) => { e.preventDefault(); setActiveView('my_quotes'); }}
                className="hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer"
              >
                My Quotes
              </a>
              <a
                href="#/create-shop"
                onClick={(e) => { e.preventDefault(); setActiveView('create_shop'); }}
                className="hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer"
              >
                Open a Shop
              </a>
              <a
                href="#/seller"
                onClick={(e) => { e.preventDefault(); setActiveView('seller_studio'); }}
                className="hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer"
              >
                Seller Studio
              </a>
              {showDemoChip && (
                <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1 text-[11px]">
                  <span className="text-slate-500 dark:text-zinc-400">Demo catalog</span>
                  <button
                    type="button"
                    onClick={resetDemoData}
                    className="font-medium text-[#1E3A5F] hover:underline dark:text-sky-400 cursor-pointer"
                  >
                    Load full demo
                  </button>
                  <button
                    type="button"
                    aria-label="Dismiss demo notice"
                    onClick={dismissDemoChip}
                    className="text-slate-400 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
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

export default function App() {
 return (
 <MarketplaceProvider>
 <AppShell />
 </MarketplaceProvider>
 );
}
