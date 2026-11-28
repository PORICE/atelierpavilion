import React from 'react';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { TopBar } from './components/TopBar';
import { CatalogView } from './components/CatalogView';
import { ProductDetailView } from './components/ProductDetailView';
import { VendorProfileView } from './components/VendorProfileView';
import { CreateShopView } from './components/CreateShopView';
import { QuoteBagView } from './components/QuoteBagView';
import { MyQuotesView } from './components/MyQuotesView';
import { QuoteExportView } from './components/QuoteExportView';
import { SellerStudioView } from './components/SellerStudioView';
import { ProductEditorView } from './components/ProductEditorView';
import { StripeSampleCheckoutView } from './components/StripeSampleCheckoutView';

const AppShell: React.FC = () => {
  const { activeView, setActiveView, toastMessage, resetDemoData } = useMarketplace();

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#1C1917] dark:bg-[#121215] dark:text-[#F4F4F5] transition-colors duration-200">
      <TopBar />

      <main className="flex-1">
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
      </main>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 rounded-md border border-[#1C4532]/20 bg-[#1C1917] px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#F4F4F5]"
        >
          {toastMessage}
        </div>
      )}

      <footer className="no-print border-t border-[#E4DDD3] bg-[#FAF8F5] dark:border-[#32323A] dark:bg-[#18181B] dark:text-[#A1A1AA] transition-colors">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-6 py-7 text-xs text-[#6B645C] dark:text-[#A1A1AA] sm:flex-row sm:items-center">
          <div>
            <span className="font-editorial text-base font-semibold text-[#1C1917] dark:text-[#F4F4F5]">
              Atelier Pavilion
            </span>
            <span aria-hidden="true"> · </span>
            <span>Nairobi Event Rentals · Quotations powered by Ata</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setActiveView('my_quotes')}
              className="hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer"
            >
              My Quotes
            </button>
            <button
              type="button"
              onClick={() => setActiveView('create_shop')}
              className="hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer"
            >
              Open a Shop
            </button>
            <button
              type="button"
              onClick={() => setActiveView('seller_studio')}
              className="hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer"
            >
              Seller Studio
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="underline decoration-[#E4DDD3] underline-offset-4 hover:text-[#1C1917] dark:decoration-[#32323A] dark:hover:text-white transition-colors cursor-pointer"
            >
              Reset Demo Data
            </button>
          </div>
        </div>
      </footer>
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
