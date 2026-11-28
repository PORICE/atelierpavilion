import React, { useCallback, useEffect, useState } from 'react';
import {
 Bell,
 Keyboard,
 Moon,
 ShoppingBag,
 Store,
 Sun,
} from 'lucide-react';
import { SellerStudioTab, useMarketplace } from '../context/MarketplaceContext';
import { NotificationCenterModal } from './NotificationCenterModal';
import { ShortcutsHelpModal } from './ShortcutsHelpModal';

export const TopBar: React.FC = () => {
 const {
 activeView,
 sellerTab,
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
 const [hidden, setHidden] = useState(false);

 const closeNotifications = useCallback(() => setIsNotificationOpen(false), []);
 const closeShortcuts = useCallback(() => setIsShortcutsOpen(false), []);

 const sellerMode =
   activeView === 'seller_studio' ||
   activeView === 'product_editor' ||
   activeView === 'stripe_checkout';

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

 useEffect(() => {
 const onKeyDown = (event: KeyboardEvent) => {
 if (event.key !== '?' || event.metaKey || event.ctrlKey || event.altKey) return;
 const target = event.target as HTMLElement | null;
 if (
 target?.isContentEditable ||
 ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')
 ) return;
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
 if (y > lastY && y > 120) setHidden(true);
 else if (y < lastY) setHidden(false);
 lastY = y;
 };
 window.addEventListener('scroll', onScroll, { passive: true });
 return () => window.removeEventListener('scroll', onScroll);
 }, []);

 return (
 <>
 <header
 className={`no-print sticky top-0 z-40 w-full border-b border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#161412] transition-transform duration-300 ${
 hidden ? '-translate-y-full' : 'translate-y-0'
 }`}
 >
 <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
 {/* Left: Brand Wordmark */}
 <button
 type="button"
 onClick={() => handleNav('catalog')}
 className="inline-flex items-center gap-2.5 font-editorial text-2xl sm:text-[28px] font-medium tracking-tight text-[#191714] dark:text-[#F2EEE7] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F] hover:opacity-85 transition-opacity"
 >
 <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#1E3A5F] text-xs font-semibold tracking-wide text-white">
 AP
 </span>
 Atelier Pavilion
 </button>

 {/* Right: Actions, Notifications, Theme & Quote Bag */}
 <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
 {!sellerMode && (
 <nav
 aria-label="Secondary navigation"
 className="hidden lg:flex items-center gap-6 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#635B50] dark:text-[#B3A89A]"
 >
 {sellerMode ? (
 <>
 <button
 type="button"
 onClick={() => handleNav('catalog')}
 className="hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:text-white transition-colors cursor-pointer"
 >
 View storefront
 </button>
 <button
 type="button"
 onClick={() => { setSellerTab('dashboard'); handleNav('seller_studio', 'dashboard'); }}
 className={`hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:text-white transition-colors cursor-pointer ${
 sellerTab === 'dashboard' ? 'font-semibold text-[#1E3A5F] dark:text-blue-300' : ''
 }`}
 >
 Dashboard
 </button>
 <button
 type="button"
 onClick={() => { setSellerTab('inventory'); handleNav('seller_studio', 'inventory'); }}
 className={`hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:text-white transition-colors cursor-pointer ${
 sellerTab === 'inventory' ? 'font-semibold text-[#1E3A5F] dark:text-blue-300' : ''
 }`}
 >
 Inventory
 </button>
 <button
 type="button"
 onClick={() => { setSellerTab('requests'); handleNav('seller_studio', 'requests'); }}
 className={`hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:text-white transition-colors cursor-pointer ${
 sellerTab === 'requests' ? 'font-semibold text-[#1E3A5F] dark:text-blue-300' : ''
 }`}
 >
 RFQs
 {activeVendorAlertCount > 0 && (
 <span className="ml-1 font-mono text-[11px] font-semibold text-[#991B1B] dark:text-red-400 tabular-nums">
 ({activeVendorAlertCount})
 </span>
 )}
 </button>
 </>
 ) : (
 <>
 <button
 type="button"
 onClick={() => handleNav('catalog')}
 className={`hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:text-white transition-colors cursor-pointer ${
 activeView === 'catalog' ? 'font-semibold text-[#1E3A5F] dark:text-blue-300' : ''
 }`}
 >
 Catalog
 </button>
 <button
 type="button"
 onClick={() => handleNav('my_quotes')}
 className={`hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:text-white transition-colors cursor-pointer ${
 activeView === 'my_quotes' || activeView === 'quote_export'
 ? 'font-semibold text-[#1E3A5F] dark:text-blue-300'
 : ''
 }`}
 >
 My Quotes
 </button>
 <button
 type="button"
 onClick={() => handleNav('create_shop')}
 className={`hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:text-white transition-colors cursor-pointer ${
 activeView === 'create_shop' ? 'font-semibold text-[#1E3A5F] dark:text-blue-300' : ''
 }`}
 >
 Create Shop
 </button>
 </>
 )}
 </nav>
 )}

 {/* Keyboard shortcuts */}
 <button
 type="button"
 onClick={() => setIsShortcutsOpen(true)}
 aria-label="Keyboard shortcuts"
 className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-transparent text-[#191714] dark:text-[#F2EEE7] hover:border-[#DCD3C6] hover:bg-[#EDE7DC] dark:hover:border-[#37332E] dark:hover:bg-[#26231F] cursor-pointer"
 >
 <Keyboard className="h-4 w-4" aria-hidden="true" />
 </button>


 <button
 type="button"
 onClick={() => setIsNotificationOpen(true)}
 aria-label={`Open notifications (${unreadCount} unread)`}
 className="relative inline-flex h-11 w-11 items-center justify-center rounded-sm border border-transparent text-[#191714] dark:text-[#F2EEE7] hover:border-[#DCD3C6] hover:bg-[#EDE7DC] dark:hover:border-[#37332E] dark:hover:bg-[#26231F] cursor-pointer"
 >
 <Bell className="h-4 w-4" aria-hidden="true" />
 {unreadCount > 0 && (
 <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#991B1B] font-mono text-[10px] font-bold text-white tabular-nums ">
 {unreadCount}
 </span>
 )}
 </button>

 {/* Theme toggle */}
 <button
 type="button"
 onClick={(e) => toggleTheme(e)}
 aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
 className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] hover:bg-[#F6F2EC] dark:bg-[#26231F] transition-all cursor-pointer dark:hover:border-blue-400/60"
 >
 {theme === 'light' ? (
 <Moon className="h-4 w-4 text-[#191714] dark:text-[#F2EEE7]" aria-hidden="true" />
 ) : (
 <Sun className="h-4 w-4 text-[#D4B27C]" aria-hidden="true" />
 )}
 </button>

 {/* Quote Bag */}
 <button
 type="button"
 onClick={activeView === 'quote_bag' ? openQuoteBagPage : openQuoteBagDrawer}
 aria-label={`Bag (${totalBagCount}): open quote bag`}
 aria-keyshortcuts="B"
 className="inline-flex items-center gap-2 rounded-sm bg-[#1E3A5F] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#162D4A]"
 >
 <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
 <span className="tabular-nums">Bag ({totalBagCount})</span>
 
 </button>
 <span className="sr-only" role="status" aria-live="polite">
 Quote bag contains {totalBagCount} items
 </span>
 </div>
 </div>

 </header>

 <NotificationCenterModal
 isOpen={isNotificationOpen}
 onClose={closeNotifications}
 />
 <ShortcutsHelpModal isOpen={isShortcutsOpen} onClose={closeShortcuts} />
 </>
 );
};
