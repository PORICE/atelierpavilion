import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Heart,
  Keyboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Palette,
  ShoppingBag,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { useFirebaseAuth } from '../context/FirebaseAuthContext';
import { SellerStudioTab, useMarketplace } from '../context/MarketplaceContext';
import { AtelierBrandMark } from './AtelierBrandMark';
import { NotificationCenterModal } from './NotificationCenterModal';
import { ShortcutsHelpModal } from './ShortcutsHelpModal';

export const TopBar: React.FC = () => {
  const {
    user: firebaseUser,
    authReady,
    signingIn,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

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
      <header className="no-print sticky top-0 z-40 w-full border-b border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Brand Wordmark & City */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
            >
              <AtelierBrandMark className="h-8 w-8 shrink-0" />
              <span>Atelier Pavilion</span>
            </button>

            <span className="hidden xl:inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-2 py-0.5 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
              <MapPin className="h-3 w-3 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
              <span>Nairobi</span>
            </span>
          </div>

          {/* Center/Right: Desktop Nav + Utility Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1 text-xs font-medium text-[#475569] dark:text-[#94A3B8] mr-2"
            >
              <button
                type="button"
                onClick={() => handleNav('home')}
                className={`relative px-3 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-[var(--ap-radius-md,8px)] ${
                  isHomeActive
                    ? 'font-semibold text-[#0F766E] dark:text-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#134E4A]/40'
                    : 'hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                Home
                {isHomeActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[var(--ap-primary,#0F766E)] dark:bg-[#2DD4BF]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('catalog')}
                className={`relative px-3 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-[var(--ap-radius-md,8px)] ${
                  isCatalogActive
                    ? 'font-semibold text-[#0F766E] dark:text-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#134E4A]/40'
                    : 'hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                Marketplace
                {isCatalogActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[var(--ap-primary,#0F766E)] dark:bg-[#2DD4BF]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('my_quotes')}
                className={`relative inline-flex items-center gap-1.5 px-3 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-[var(--ap-radius-md,8px)] ${
                  isQuotesActive
                    ? 'font-semibold text-[#0F766E] dark:text-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#134E4A]/40'
                    : 'hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                <span>My Quotes</span>
                {readyQuotesCount > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--ap-primary,#0F766E)] px-1.5 font-mono text-[10px] font-bold text-white tabular-nums">
                    {readyQuotesCount}
                  </span>
                )}
                {isQuotesActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[var(--ap-primary,#0F766E)] dark:bg-[#2DD4BF]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('create_shop')}
                className={`relative px-3 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer rounded-[var(--ap-radius-md,8px)] ${
                  isCreateShopActive
                    ? 'font-semibold text-[#0F766E] dark:text-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#134E4A]/40'
                    : 'hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                Become a supplier
                {isCreateShopActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[var(--ap-primary,#0F766E)] dark:bg-[#2DD4BF]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('seller_studio', 'dashboard')}
                className="ml-1 inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:border-[#14B8A6] dark:hover:text-[#2DD4BF] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Store className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                <span>Seller Studio</span>
                {activeVendorAlertCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#D97706] px-1.5 py-0.2 font-mono text-[10px] font-bold text-white tabular-nums">
                    {activeVendorAlertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNav('superadmin')}
                className="ml-1 inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:border-[#14B8A6] dark:hover:text-[#2DD4BF] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Superadmin
              </button>

              <a
                href="/design"
                onClick={(e) => {
                  e.preventDefault();
                  window.history.pushState(null, '', '/design');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }}
                title="Open Design System Studio"
                className="ml-1 inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/50 px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:border-[#0F766E] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>/design</span>
              </a>
            </nav>

            {/* Saved Shortlist quick button */}
            {wishlistIds.length > 0 && (
              <button
                type="button"
                onClick={handleOpenSavedShortlist}
                aria-label={`Saved shortlist (${wishlistIds.length} items)`}
                title={`Saved (${wishlistIds.length})`}
                className="relative inline-flex h-9 items-center gap-1 rounded-[var(--ap-radius-md,8px)] border border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-[#450A0A]/40 px-2.5 text-xs font-semibold text-[#DC2626] dark:text-[#F87171] hover:border-[#DC2626] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Heart className="h-3.5 w-3.5 fill-[#DC2626] text-[#DC2626]" aria-hidden="true" />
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
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-transparent text-[#475569] dark:text-[#94A3B8] hover:border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:hover:border-[#1F2937] dark:hover:bg-[#1F2937] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Notifications */}
            <button
              ref={notificationsTriggerRef}
              type="button"
              onClick={() => setIsNotificationOpen(true)}
              aria-label={`Open notifications (${unreadCount} unread)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-transparent text-[#475569] dark:text-[#94A3B8] hover:border-[#E2E8F0] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:hover:border-[#1F2937] dark:hover:bg-[#1F2937] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 transition-colors cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-[#FBBF24]" aria-hidden="true" />
              )}
            </button>

            {/* Firebase Account */}
            {authReady &&
              (firebaseUser ? (
                <div className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] pl-2 pr-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                  {firebaseUser.photoURL ? (
                    <img
                      src={firebaseUser.photoURL}
                      alt={firebaseUser.displayName || 'Account'}
                      referrerPolicy="no-referrer"
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F766E] text-[10px] font-bold text-white">
                      {(firebaseUser.displayName || firebaseUser.email || 'U').charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[96px] truncate">
                    {firebaseUser.displayName?.split(' ')[0] ||
                      firebaseUser.email?.split('@')[0] ||
                      'Account'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    title="Sign out"
                    aria-label="Sign out"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--ap-radius-sm,4px)] text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#1F2937] dark:hover:text-[#F8FAFC] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void signInWithGoogle()}
                  className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:border-[#14B8A6] dark:hover:text-[#2DD4BF] whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
                >
                  <LogIn className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                  <span>{signingIn ? 'Signing in...' : 'Sign in'}</span>
                </button>
              ))}

            {/* Quote Bag */}
            <button
              type="button"
              onClick={
                activeView === 'quote_bag' ? openQuoteBagPage : openQuoteBagDrawer
              }
              aria-label={`Bag (${totalBagCount}): open quote bag`}
              aria-keyshortcuts="B"
              className="inline-flex h-9 items-center gap-2 rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] px-3.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[var(--ap-primary-hover,#115E59)] transition-colors"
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
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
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
            className="lg:hidden border-t border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-3 space-y-1.5"
          >
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`block w-full rounded-[var(--ap-radius-md,8px)] px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                isHomeActive
                  ? 'bg-[#F0FDFA] dark:bg-[#134E4A]/50 font-semibold text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('catalog')}
              className={`block w-full rounded-[var(--ap-radius-md,8px)] px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                isCatalogActive
                  ? 'bg-[#F0FDFA] dark:bg-[#134E4A]/50 font-semibold text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937]'
              }`}
            >
              Marketplace
            </button>
            {wishlistIds.length > 0 && (
              <button
                type="button"
                onClick={handleOpenSavedShortlist}
                className="flex w-full items-center justify-between rounded-[var(--ap-radius-md,8px)] px-3.5 py-2.5 text-left text-xs font-semibold text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/40 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 fill-[#DC2626] text-[#DC2626]" aria-hidden="true" />
                  Saved Shortlist
                </span>
                <span className="font-mono text-[11px]">{wishlistIds.length}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNav('my_quotes')}
              className={`flex w-full items-center justify-between rounded-[var(--ap-radius-md,8px)] px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                isQuotesActive
                  ? 'bg-[#F0FDFA] dark:bg-[#134E4A]/50 font-semibold text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937]'
              }`}
            >
              <span>My Quotes</span>
              {readyQuotesCount > 0 && (
                <span className="rounded-full bg-[var(--ap-primary,#0F766E)] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                  {readyQuotesCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleNav('create_shop')}
              className={`block w-full rounded-[var(--ap-radius-md,8px)] px-3.5 py-2.5 text-left text-xs font-medium cursor-pointer ${
                isCreateShopActive
                  ? 'bg-[#F0FDFA] dark:bg-[#134E4A]/50 font-semibold text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937]'
              }`}
            >
              Become a supplier
            </button>
            <button
              type="button"
              onClick={() => handleNav('seller_studio', 'dashboard')}
              className="flex w-full items-center justify-between rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-3.5 py-2.5 text-left text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                Seller Studio
              </span>
              {activeVendorAlertCount > 0 && (
                <span className="rounded-full bg-[#D97706] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  {activeVendorAlertCount}
                </span>
              )}
            </button>
            <a
              href="/design"
              onClick={(e) => {
                e.preventDefault();
                setIsMobileMenuOpen(false);
                window.history.pushState(null, '', '/design');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="flex w-full items-center justify-between rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/50 px-3.5 py-2.5 text-left text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                Design Tokens (/design)
              </span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#0F766E]/15">
                Internal
              </span>
            </a>
            {authReady && (
              firebaseUser ? (
                <div className="flex w-full items-center justify-between rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-3.5 py-2 text-xs">
                  <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {firebaseUser.displayName || firebaseUser.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      void signOutUser();
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[#DC2626] dark:text-[#F87171] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    void signInWithGoogle();
                  }}
                  className="flex w-full items-center gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/35 bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-3.5 py-2.5 text-left text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              )
            )}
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
