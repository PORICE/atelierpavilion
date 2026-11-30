import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Heart,
  Keyboard,
  MapPin,
  Menu,
  Moon,
  ShoppingBag,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { SellerStudioTab, useMarketplace } from '../context/MarketplaceContext';
import { AtelierBrandMark } from './AtelierBrandMark';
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
    wishlistIds,
    activeVendorAlertCount,
    theme,
    toggleTheme,
    quoteRequests,
    activeVendorId,
  } = useMarketplace();

  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const notificationsTriggerRef = useRef<HTMLButtonElement>(null);
  const shortcutsTriggerRef = useRef<HTMLButtonElement>(null);

  const closeNotifications = useCallback(() => setIsNotificationOpen(false), []);
  const closeShortcuts = useCallback(() => setIsShortcutsOpen(false), []);

  const readyQuotesCount = quoteRequests.filter(
    (q) => q.vendorId === activeVendorId && q.status === 'quote_ready'
  ).length;
  const unreadCount = activeVendorAlertCount + readyQuotesCount;

  const handleNav = (
    view: 'home' | 'catalog' | 'my_quotes' | 'seller_studio' | 'create_shop' | 'superadmin',
    tab?: SellerStudioTab
  ) => {
    setActiveView(view);
    if (tab) {
      setSellerTab(tab);
    }
    setIsMobileMenuOpen(false);
  };

  const handleOpenSavedShortlist = () => {
    window.location.hash = '#/catalog?saved=1';
    if (activeView !== 'catalog') {
      setActiveView('catalog');
      window.setTimeout(() => {
        window.location.hash = '#/catalog?saved=1';
      }, 20);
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

  const isHomeActive = activeView === 'home';
  const isCatalogActive =
    activeView === 'catalog' ||
    activeView === 'product_detail' ||
    activeView === 'vendor_profile';
  const isQuotesActive =
    activeView === 'my_quotes' || activeView === 'quote_export';
  const isCreateShopActive = activeView === 'create_shop';

  return (
    <>
      <header className="no-print sticky top-0 z-40 w-full border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22]">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Brand Wordmark & City */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
            >
              <AtelierBrandMark className="h-8 w-8 shrink-0" />
              <span>Atelier Pavilion</span>
            </button>

            <span className="hidden xl:inline-flex items-center gap-1 rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 py-1 text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
              <MapPin className="h-3 w-3 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
              <span>Nairobi</span>
            </span>
          </div>

          {/* Center/Right: Desktop Nav + Utility Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1 text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF] mr-2"
            >
              <button
                type="button"
                onClick={() => handleNav('home')}
                className={`relative px-3 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-lg ${
                  isHomeActive
                    ? 'font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] bg-[#1E3A5F]/6'
                    : 'hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                }`}
              >
                Home
                {isHomeActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[#1E3A5F] dark:bg-[#A8CCF5]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('catalog')}
                className={`relative px-3 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-lg ${
                  isCatalogActive
                    ? 'font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] bg-[#1E3A5F]/6'
                    : 'hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                }`}
              >
                Marketplace
                {isCatalogActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[#1E3A5F] dark:bg-[#A8CCF5]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('my_quotes')}
                className={`relative inline-flex items-center gap-1.5 px-3 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-lg ${
                  isQuotesActive
                    ? 'font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] bg-[#1E3A5F]/6'
                    : 'hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                }`}
              >
                <span>My Quotes</span>
                {readyQuotesCount > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#162D4A] px-1.5 font-mono text-[10px] font-bold text-white tabular-nums">
                    {readyQuotesCount}
                  </span>
                )}
                {isQuotesActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[#1E3A5F] dark:bg-[#A8CCF5]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('create_shop')}
                className={`relative px-3 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-lg ${
                  isCreateShopActive
                    ? 'font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] bg-[#1E3A5F]/6'
                    : 'hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                }`}
              >
                Become a supplier
                {isCreateShopActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[#1E3A5F] dark:bg-[#A8CCF5]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('seller_studio', 'dashboard')}
                className="ml-1 inline-flex items-center gap-1.5 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3 py-1.5 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:border-[#A8CCF5] dark:hover:text-[#A8CCF5] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Store className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
                <span>Seller Studio</span>
                {activeVendorAlertCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#FFC247] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#20232B] tabular-nums">
                    {activeVendorAlertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('superadmin')}
                className="ml-1 inline-flex items-center gap-1.5 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3 py-1.5 text-xs font-semibold text-[#162D4A] dark:text-[#A8CCF5] hover:border-[#1E3A5F] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Superadmin
              </button>
            </nav>

            {/* Saved Shortlist quick button */}
            {wishlistIds.length > 0 && (
              <button
                type="button"
                onClick={handleOpenSavedShortlist}
                aria-label={`Saved shortlist (${wishlistIds.length} items)`}
                title={`View saved shortlist (${wishlistIds.length})`}
                className="relative inline-flex h-9 items-center gap-1 rounded-xl border border-[#F05252]/35 bg-[#F05252]/8 px-2.5 text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5] hover:border-[#F05252] hover:bg-[#F05252]/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Heart className="h-3.5 w-3.5 fill-[#F05252] text-[#F05252]" aria-hidden="true" />
                <span className="font-mono text-[11px] font-bold tabular-nums">
                  {wishlistIds.length}
                </span>
              </button>
            )}

            {/* Keyboard shortcuts */}
            <button
              ref={shortcutsTriggerRef}
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#CBD2DE] hover:bg-[#F3F0EA] hover:text-[#20232B] dark:hover:border-[#272B36] dark:hover:bg-[#1F242D] dark:hover:text-[#F4F5F7] transition-colors cursor-pointer"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Notifications */}
            <button
              ref={notificationsTriggerRef}
              type="button"
              onClick={() => setIsNotificationOpen(true)}
              aria-label={`Open notifications (${unreadCount} unread)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#CBD2DE] hover:bg-[#F3F0EA] hover:text-[#20232B] dark:hover:border-[#272B36] dark:hover:bg-[#1F242D] dark:hover:text-[#F4F5F7] transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D63838] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              aria-keyshortcuts="T"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#20232B] dark:text-[#F4F5F7] hover:border-[#1E3A5F]/40 transition-colors cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-[#FFC247]" aria-hidden="true" />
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
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#1E3A5F] px-3.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#162D4A] transition-colors"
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
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] cursor-pointer"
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
            className="lg:hidden border-t border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-4 py-3 space-y-1.5"
          >
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`block w-full rounded-xl px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                isHomeActive
                  ? 'bg-[#1E3A5F]/10 font-semibold text-[#1E3A5F] dark:text-[#A8CCF5]'
                  : 'text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('catalog')}
              className={`block w-full rounded-xl px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                isCatalogActive
                  ? 'bg-[#1E3A5F]/10 font-semibold text-[#1E3A5F] dark:text-[#A8CCF5]'
                  : 'text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]'
              }`}
            >
              Marketplace
            </button>
            {wishlistIds.length > 0 && (
              <button
                type="button"
                onClick={handleOpenSavedShortlist}
                className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#F05252]/10 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 fill-[#F05252] text-[#F05252]" aria-hidden="true" />
                  Saved Shortlist
                </span>
                <span className="font-mono text-[11px]">{wishlistIds.length}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNav('my_quotes')}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                isQuotesActive
                  ? 'bg-[#1E3A5F]/10 font-semibold text-[#1E3A5F] dark:text-[#A8CCF5]'
                  : 'text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]'
              }`}
            >
              <span>My Quotes</span>
              {readyQuotesCount > 0 && (
                <span className="rounded-full bg-[#162D4A] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                  {readyQuotesCount} ready
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleNav('create_shop')}
              className={`block w-full rounded-xl px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                isCreateShopActive
                  ? 'bg-[#1E3A5F]/10 font-semibold text-[#1E3A5F] dark:text-[#A8CCF5]'
                  : 'text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]'
              }`}
            >
              Become a supplier
            </button>
            <button
              type="button"
              onClick={() => handleNav('seller_studio', 'dashboard')}
              className="flex w-full items-center justify-between rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3.5 py-2.5 text-left text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5 text-[#1E3A5F]" aria-hidden="true" />
                Seller Studio
              </span>
              {activeVendorAlertCount > 0 && (
                <span className="rounded-full bg-[#FFC247] px-2 py-0.5 font-mono text-[10px] font-bold text-[#20232B]">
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
        returnFocusRef={notificationsTriggerRef}
      />
      <ShortcutsHelpModal
        isOpen={isShortcutsOpen}
        onClose={closeShortcuts}
        returnFocusRef={shortcutsTriggerRef}
      />
    </>
  );
};
