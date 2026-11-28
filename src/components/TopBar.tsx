import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Keyboard,
  Menu,
  Moon,
  ShoppingBag,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { SellerStudioTab, useMarketplace } from '../context/MarketplaceContext';
import { NotificationCenterModal } from './NotificationCenterModal';
import { ShortcutsHelpModal } from './ShortcutsHelpModal';

export const TopBar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    setSellerTab,
    openQuoteBagPage,
    openQuoteBagDrawer,
    totalBagCount,
    activeVendorAlertCount,
    theme,
    toggleTheme,
    quoteRequests,
  } = useMarketplace();

  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  const closeNotifications = useCallback(() => setIsNotificationOpen(false), []);
  const closeShortcuts = useCallback(() => setIsShortcutsOpen(false), []);

  const readyQuotesCount = quoteRequests.filter(
    (q) => q.status === 'quote_ready'
  ).length;
  const unreadCount = activeVendorAlertCount + readyQuotesCount;

  const handleNav = (
    view: 'catalog' | 'my_quotes' | 'seller_studio' | 'create_shop',
    tab?: SellerStudioTab
  ) => {
    setActiveView(view);
    if (tab) {
      setSellerTab(tab);
    }
    setIsMobileMenuOpen(false);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '?' || event.metaKey || event.ctrlKey || event.altKey)
        return;
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')
      )
        return;
      event.preventDefault();
      setIsShortcutsOpen(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastY && y > 120) {
        setHidden(true);
        setIsMobileMenuOpen(false);
      } else if (y < lastY) {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header
        className={`no-print sticky top-0 z-40 w-full border-b border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm transition-transform duration-300 ${
          hidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('catalog')}
            className="inline-flex items-center gap-2.5 font-editorial text-xl sm:text-[26px] font-semibold tracking-tight text-slate-900 dark:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F] hover:opacity-85 transition-opacity"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E3A5F] text-xs font-semibold tracking-wide text-white">
              AP
            </span>
            Atelier Pavilion
          </button>

          {/* Center/Right: Desktop Nav + Utility Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-zinc-400 mr-2"
            >
              <button
                type="button"
                onClick={() => handleNav('catalog')}
                className={`rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
                  activeView === 'catalog' ||
                  activeView === 'product_detail' ||
                  activeView === 'vendor_profile'
                    ? 'bg-slate-100 dark:bg-zinc-800 font-semibold text-slate-900 dark:text-zinc-100'
                    : 'hover:bg-slate-50 dark:hover:bg-zinc-900 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                Catalog
              </button>

              <button
                type="button"
                onClick={() => handleNav('my_quotes')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
                  activeView === 'my_quotes' || activeView === 'quote_export'
                    ? 'bg-slate-100 dark:bg-zinc-800 font-semibold text-slate-900 dark:text-zinc-100'
                    : 'hover:bg-slate-50 dark:hover:bg-zinc-900 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                <span>My Quotes</span>
                {readyQuotesCount > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-sky-600 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                    {readyQuotesCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('create_shop')}
                className={`rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${
                  activeView === 'create_shop'
                    ? 'bg-slate-100 dark:bg-zinc-800 font-semibold text-slate-900 dark:text-zinc-100'
                    : 'hover:bg-slate-50 dark:hover:bg-zinc-900 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                Open a Shop
              </button>

              <button
                type="button"
                onClick={() => handleNav('seller_studio', 'dashboard')}
                className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] dark:text-sky-400 hover:border-[#1E3A5F] dark:hover:border-sky-400 transition-colors cursor-pointer"
              >
                <Store className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Seller Studio</span>
                {activeVendorAlertCount > 0 && (
                  <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400 tabular-nums">
                    ({activeVendorAlertCount})
                  </span>
                )}
              </button>
            </nav>

            {/* Keyboard shortcuts */}
            <button
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-slate-600 dark:text-zinc-300 hover:border-slate-200 hover:bg-slate-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => setIsNotificationOpen(true)}
              aria-label={`Open notifications (${unreadCount} unread)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-slate-600 dark:text-zinc-300 hover:border-slate-200 hover:bg-slate-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:border-slate-300 dark:hover:border-zinc-600 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              )}
            </button>

            {/* Quote Bag */}
            <button
              type="button"
              onClick={
                activeView === 'quote_bag' ? openQuoteBagPage : openQuoteBagDrawer
              }
              aria-label={`Bag (${totalBagCount}): open quote bag`}
              aria-keyshortcuts="B"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1E3A5F] px-3.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#162D4A] transition-colors"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">Bag ({totalBagCount})</span>
            </button>
            <span className="sr-only" role="status" aria-live="polite">
              Quote bag contains {totalBagCount} items
            </span>

            {/* Mobile Nav Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              aria-expanded={isMobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {isMobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-3 space-y-1"
          >
            <button
              type="button"
              onClick={() => handleNav('catalog')}
              className={`block w-full rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                activeView === 'catalog'
                  ? 'bg-slate-100 dark:bg-zinc-800 font-semibold text-slate-900 dark:text-zinc-100'
                  : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900'
              }`}
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => handleNav('my_quotes')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                activeView === 'my_quotes' || activeView === 'quote_export'
                  ? 'bg-slate-100 dark:bg-zinc-800 font-semibold text-slate-900 dark:text-zinc-100'
                  : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900'
              }`}
            >
              <span>My Quotes</span>
              {readyQuotesCount > 0 && (
                <span className="rounded-full bg-sky-600 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                  {readyQuotesCount} ready
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleNav('create_shop')}
              className={`block w-full rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer ${
                activeView === 'create_shop'
                  ? 'bg-slate-100 dark:bg-zinc-800 font-semibold text-slate-900 dark:text-zinc-100'
                  : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900'
              }`}
            >
              Open a Shop
            </button>
            <button
              type="button"
              onClick={() => handleNav('seller_studio', 'dashboard')}
              className="flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-left text-xs font-semibold text-[#1E3A5F] dark:text-sky-400 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5" aria-hidden="true" />
                Seller Studio
              </span>
              {activeVendorAlertCount > 0 && (
                <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                  {activeVendorAlertCount} alerts
                </span>
              )}
            </button>
          </nav>
        )}
      </header>

      <NotificationCenterModal
        isOpen={isNotificationOpen}
        onClose={closeNotifications}
      />
      <ShortcutsHelpModal isOpen={isShortcutsOpen} onClose={closeShortcuts} />
    </>
  );
};
