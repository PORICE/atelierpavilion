import React, { useState } from 'react';
import {
  Bell,
  Moon,
  ShoppingBag,
  Store,
  Sun,
} from 'lucide-react';
import { SellerStudioTab, useMarketplace } from '../context/MarketplaceContext';
import { NotificationCenterModal } from './NotificationCenterModal';

export const TopBar: React.FC = () => {
  const {
    activeView,
    sellerTab,
    setActiveView,
    setSellerTab,
    openQuoteBagPage,
    totalBagCount,
    activeVendorAlertCount,
    theme,
    toggleTheme,
    quoteRequests,
  } = useMarketplace();

  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const unreadCount =
    activeVendorAlertCount +
    quoteRequests.filter((q) => q.status === 'quote_ready').length;

  const handleNav = (
    view: 'catalog' | 'my_quotes' | 'seller_studio' | 'create_shop',
    tab?: SellerStudioTab
  ) => {
    setActiveView(view);
    if (tab) {
      setSellerTab(tab);
    }
  };

  return (
    <>
      <header className="no-print sticky top-3 sm:top-4 z-40 mx-auto w-full max-w-[1150px] px-3 sm:px-4">
        {/* Floating Capsule Bar: Translucent pure-white glass with soft stone border */}
        <div className="relative flex items-center justify-between gap-3 sm:gap-4 rounded-full border border-[#E4DDD3] bg-white/95 px-4 sm:px-6 py-2.5 shadow-[0_8px_30px_rgb(0,0,0,0.06)] backdrop-blur-xl dark:border-[#32323A] dark:bg-[#1B1B1F]/95 dark:shadow-none text-[#1C1917] dark:text-[#F4F4F5] transition-colors">
          {/* Left: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('catalog')}
            className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F4F4F5] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C4532] hover:opacity-85 transition-opacity"
          >
            Atelier Pavilion
          </button>

          {/* Center: Create Shop Main Mid CTA */}
          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleNav('create_shop')}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                activeView === 'create_shop'
                  ? 'border-[#1C4532] bg-[#1C4532] text-white shadow-xs'
                  : 'border-[#E4DDD3] bg-[#FAF8F5] text-[#1C1917] hover:border-[#1C4532] hover:bg-white dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#F4F4F5] dark:hover:border-emerald-500/60'
              }`}
            >
              <Store className="h-3.5 w-3.5 text-[#9A7B4F]" aria-hidden="true" />
              <span>Create Shop</span>
            </button>
          </div>

          {/* Right: Actions, Notifications, Theme & Quote Bag */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <nav
              aria-label="Secondary navigation"
              className="hidden lg:flex items-center gap-3.5 text-xs font-medium text-[#6B645C] dark:text-[#A1A1AA]"
            >
              <button
                type="button"
                onClick={() => handleNav('my_quotes')}
                className={`hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer ${
                  activeView === 'my_quotes' || activeView === 'quote_export'
                    ? 'font-semibold text-[#1C4532] dark:text-emerald-400'
                    : ''
                }`}
              >
                My Quotes
              </button>

              <button
                type="button"
                onClick={() => handleNav('seller_studio', 'dashboard')}
                className={`hover:text-[#1C1917] dark:hover:text-white transition-colors cursor-pointer ${
                  (activeView === 'seller_studio' && sellerTab !== 'builder') ||
                  activeView === 'product_editor' ||
                  activeView === 'stripe_checkout'
                    ? 'font-semibold text-[#1C4532] dark:text-emerald-400'
                    : ''
                }`}
              >
                Seller Studio
                {activeVendorAlertCount > 0 && (
                  <span className="ml-1 font-mono text-[11px] font-semibold text-[#9A7B4F] tabular-nums">
                    ({activeVendorAlertCount})
                  </span>
                )}
              </button>
            </nav>

            {/* Notification Center Trigger */}
            <button
              type="button"
              onClick={() => setIsNotificationOpen(true)}
              aria-label={`Open notifications (${unreadCount} unread)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4DDD3] bg-white text-[#1C1917] hover:border-[#1C4532] hover:bg-[#FAF8F5] transition-all cursor-pointer dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#F4F4F5] dark:hover:border-emerald-500/60"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#991B1B] font-mono text-[10px] font-bold text-white tabular-nums shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Theme Toggle (Fires 800ms expanding circular ripple) */}
            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4DDD3] bg-white text-[#1C1917] hover:border-[#1C4532] hover:bg-[#FAF8F5] transition-all cursor-pointer dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#F4F4F5] dark:hover:border-emerald-500/60"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4 text-[#1C1917]" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-[#D4B27C]" aria-hidden="true" />
              )}
            </button>

            {/* Quote Bag */}
            <button
              type="button"
              onClick={openQuoteBagPage}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs ${
                activeView === 'quote_bag'
                  ? 'bg-[#153526] ring-2 ring-[#1C4532]/30'
                  : 'bg-[#1C4532] hover:bg-[#153526]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">Bag ({totalBagCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Row */}
        <div className="mt-2 flex md:hidden items-center justify-between gap-2 overflow-x-auto rounded-full border border-[#E4DDD3] bg-white/95 px-4 py-1.5 text-xs font-medium text-[#6B645C] shadow-md backdrop-blur-xl dark:border-[#32323A] dark:bg-[#1B1B1F]/95 dark:text-[#A1A1AA]">
          <button
            type="button"
            onClick={() => handleNav('create_shop')}
            className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              activeView === 'create_shop'
                ? 'border-[#1C4532] bg-[#1C4532] text-white'
                : 'border-[#E4DDD3] bg-[#FAF8F5] text-[#1C1917] dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#F4F4F5]'
            }`}
          >
            Create Shop
          </button>

          <button
            type="button"
            onClick={() => handleNav('my_quotes')}
            className={`whitespace-nowrap px-2.5 py-1 text-xs transition-colors ${
              activeView === 'my_quotes' ? 'font-semibold text-[#1C4532] dark:text-emerald-400' : ''
            }`}
          >
            Quotes
          </button>

          <button
            type="button"
            onClick={() => handleNav('seller_studio', 'dashboard')}
            className={`whitespace-nowrap px-2.5 py-1 text-xs transition-colors ${
              activeView === 'seller_studio' ? 'font-semibold text-[#1C4532] dark:text-emerald-400' : ''
            }`}
          >
            Studio
          </button>
        </div>
      </header>

      <NotificationCenterModal
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
      />
    </>
  );
};
