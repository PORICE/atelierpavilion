import React, {
 createContext,
 useCallback,
 useContext,
 useEffect,
 useMemo,
 useState,
} from 'react';
import { flushSync } from 'react-dom';
import {
 DEFAULT_EVENT_CONTEXT,
 SEED_DISPATCHES,
 SEED_PRODUCTS,
 SEED_QUOTE_REQUESTS,
 SEED_REMINDERS,
 SEED_VENDORS,
} from '../data/seedData';
import {
 ActiveView,
 AlertStateEntry,
 BillingTransaction,
 DispatchLineItem,
 DispatchStatus,
 EventContext,
 ListingPlanId,
 OperationalReminder,
  ProductCategory,
  QuoteBagItem,
  QuoteLineItem,
  QuoteRequest,
  QuoteTemplateId,
  RentalDispatch,
  RentalDuration,
  RentalProduct,
  RevisionMeta,
  SellerQuoteDetails,
  ShopTerms,
  TeamCapability,
  TeamRolePreset,
  Vendor,
  VendorKycDetails,
} from '../types/rental';
import {
 addDaysIso,
 ATA_SERVICE_CHARGE_RATE,
 calculateRentalDays,
 calculateSellerQuoteTotals,
 calculateVendorEstimate,
 formatCurrency,
 getDurationDays,
 getListingPlan,
 getProductDurationPrice,
} from '../utils/pricing';
import {
 buildDefaultOwnerMember,
 deriveOperationalAlerts,
 getActiveTeamMember,
 getLocalTodayIso,
 getVendorTeamMembers,
 hasMemberCapability,
} from '../utils/operations';
import {
 getQuoteTemplate,
 isQuoteTemplateUnlocked,
} from '../utils/quoteTemplates';
import {
 cancelStripeSubscription,
 createStripeCheckoutSession,
 fetchStripeStatus,
 StripeStatusResponse,
 verifyStripeSession,
} from '../utils/stripeClient';

const STORAGE_KEY = 'atelier_pavilion_nairobi_v4';

interface PersistedState {
 vendors: Vendor[];
 products: RentalProduct[];
 quoteBag: QuoteBagItem[];
 eventContext: EventContext;
 quoteRequests: QuoteRequest[];
 dispatches: RentalDispatch[];
 reminders: OperationalReminder[];
 alertStates: Record<string, AlertStateEntry>;
 activeVendorId: string;
}

export type SellerStudioTab =
 | 'dashboard'
 | 'analytics'
 | 'requests'
 | 'builder'
 | 'formats'
 | 'inventory'
 | 'dispatches'
 | 'alerts'
 | 'team'
 | 'plans'
 | 'shop_kyc';

export interface CreateManualDispatchInput {
 vendorId: string;
 renterName: string;
 renterPhone: string;
 renterEmail?: string;
 eventName: string;
 venueAddress: string;
 setupDate: string;
 setupTime: string;
 collectionDate: string;
 collectionTime: string;
 quoteValueKes: number;
 items: DispatchLineItem[];
 status: DispatchStatus;
 assignedMemberName?: string;
 notes?: string;
}

export interface AddTeamMemberInput {
 name: string;
 email: string;
 phone?: string;
 rolePreset: TeamRolePreset;
 capabilities: TeamCapability[];
}

export interface CreateShopInput {
 name: string;
 logoDataUrl?: string;
 city: string;
 specialty: string;
 contactEmail: string;
 phone: string;
 defaultDeliveryFee: number;
 defaultTaxRate: number;
 quoteValidityDays: number;
 planId: ListingPlanId;
 initialWalletTopUpKes: number;
 kycDetails: Omit<VendorKycDetails, 'submittedAt' | 'verifiedAt'>;
 shopTerms: ShopTerms;
}

export interface UpdateShopPatch {
 name: string;
 logoDataUrl?: string;
 city: string;
 specialty: string;
 contactEmail: string;
 phone: string;
 defaultDeliveryFee: number;
 defaultTaxRate: number;
 quoteValidityDays: number;
 shopTerms: ShopTerms;
 kycDetails: VendorKycDetails;
}

export interface ToastPayload {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface MarketplaceContextValue {
  vendors: Vendor[];
  products: RentalProduct[];
  quoteBag: QuoteBagItem[];
  wishlistIds: string[];
  eventContext: EventContext;
  quoteRequests: QuoteRequest[];
  activeVendorId: string;
  activeView: ActiveView;
  sellerTab: SellerStudioTab;
  selectedProductId: string | null;
  selectedVendorProfileId: string | null;
  selectedQuoteId: string | null;
  editingProductId: string | null;
  exportingQuoteId: string | null;
  catalogVendorFilter: string;
  rentalDays: number;
  totalBagCount: number;
  toastMessage: string | null;
  toast: ToastPayload | null;
  dismissToast: () => void;
  setActiveView: (view: ActiveView) => void;
  setSellerTab: (tab: SellerStudioTab) => void;
  setSelectedQuoteId: (id: string | null) => void;
  setActiveVendorId: (id: string) => void;
  setCatalogVendorFilter: (vendorId: string) => void;
  openProductPage: (productId: string) => void;
  openVendorProfile: (vendorId: string) => void;
  openCatalogForVendor: (vendorId: string) => void;
  openCatalogSearch: (params?: {
    query?: string;
    city?: string;
    category?: ProductCategory | 'All';
    startDate?: string;
  }) => void;
  openQuoteBagPage: () => void;
  isQuoteBagOpen: boolean;
  openQuoteBagDrawer: () => void;
  closeQuoteBagDrawer: () => void;
  openQuoteExportPage: (quoteId: string) => void;
  openProductEditor: (productId: string | null) => void;
  showToast: (
    msg: string,
    undo?: { label?: string; onUndo: () => void }
  ) => void;
  toggleWishlist: (productId: string) => void;
  clearWishlist: () => void;
  updateEventContext: (patch: Partial<EventContext>) => void;
  addToBag: (productId: string, quantity?: number, duration?: RentalDuration) => void;
  updateBagQuantity: (productId: string, quantity: number) => void;
  updateBagDuration: (productId: string, duration: RentalDuration) => void;
  removeFromBag: (productId: string) => void;
  clearBag: () => void;
  submitQuoteRequests: (overrideContext?: Partial<EventContext>) => string[];
 addProduct: (product: Omit<RentalProduct, 'id'>) => void;
 updateProduct: (id: string, patch: Partial<RentalProduct>) => void;
 deleteProduct: (id: string) => void;
 bulkUpdateProductsStatus: (ids: string[], isActive: boolean) => boolean;
 bulkDeleteProducts: (ids: string[]) => boolean;
 saveSellerQuote: (
 quoteId: string,
 lineItems: QuoteLineItem[],
 sellerQuote: SellerQuoteDetails,
 sendToRenter: boolean
 ) => void;
 unlockQuoteRequest: (quoteId: string) => boolean;
 createShop: (input: CreateShopInput) => string;
 approveDemoKyc: (vendorId: string) => void;
 updateShopProfileAndTerms: (vendorId: string, patch: UpdateShopPatch) => void;
 updateVendorQuoteTemplate: (
 vendorId: string,
 templateId: QuoteTemplateId
 ) => boolean;
 switchVendorPlan: (vendorId: string, planId: ListingPlanId) => boolean;
 topUpVendorWallet: (vendorId: string, amountKes: number) => void;
 stripeStatus: StripeStatusResponse;
 stripeBusy: boolean;
 sampleCheckoutPlanId: 'growth' | 'enterprise';
 pendingStripeCheckout: {
 sessionId: string;
 url: string;
 vendorId: string;
 planId: 'growth' | 'enterprise';
 } | null;
 clearPendingStripeCheckout: () => void;
 openStripeSampleCheckout: (
 vendorId: string,
 planId: 'growth' | 'enterprise'
 ) => void;
  completeSampleStripeSubscription: (params: {
    vendorId: string;
    planId: 'growth' | 'enterprise';
    cardBrand: string;
    cardLast4: string;
    paymentMethod?: 'card' | 'mpesa';
  }) => void;
 startStripeSubscriptionCheckout: (
 vendorId: string,
 planId: 'growth' | 'enterprise'
 ) => Promise<void>;
 verifyAndApplyStripeSession: (sessionId: string) => Promise<boolean>;
 cancelVendorStripeSubscription: (vendorId: string) => Promise<void>;
 dispatches: RentalDispatch[];
 reminders: OperationalReminder[];
 alertStates: Record<string, AlertStateEntry>;
 activeVendorAlertCount: number;
 preselectedDispatchProductId: string | null;
 setPreselectedDispatchProductId: (id: string | null) => void;
 openLogRentalForProduct: (productId: string) => void;
 canActiveMember: (vendorId: string, capability: TeamCapability) => boolean;
 createManualDispatch: (input: CreateManualDispatchInput) => boolean;
 updateDispatchStatus: (dispatchId: string, status: DispatchStatus) => void;
 deleteDispatch: (dispatchId: string) => void;
 addOperationalReminder: (input: {
 vendorId: string;
 title: string;
 dueDate: string;
 dueTime?: string;
 notes?: string;
 }) => boolean;
 completeOperationalReminder: (reminderId: string) => void;
 snoozeOperationalAlert: (alertId: string, days?: number) => void;
 dismissOperationalAlert: (alertId: string) => void;
 setActiveTeamMember: (vendorId: string, memberId: string) => void;
 addTeamMember: (vendorId: string, input: AddTeamMemberInput) => boolean;
 updateTeamMemberCapabilities: (
 vendorId: string,
 memberId: string,
 rolePreset: TeamRolePreset,
 capabilities: TeamCapability[]
 ) => boolean;
 removeTeamMember: (vendorId: string, memberId: string) => boolean;
  acceptQuote: (quoteId: string) => void;
  requestQuoteRevision: (
    quoteId: string,
    note: string,
    revisionMeta?: RevisionMeta
  ) => void;
  declineQuote: (quoteId: string) => void;
 resetDemoData: () => void;
 theme: 'light' | 'dark';
 toggleTheme: (event?: React.MouseEvent) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

function loadInitialState(): PersistedState {
 try {
 const raw = localStorage.getItem(STORAGE_KEY);
 if (raw) {
 const parsed = JSON.parse(raw) as Partial<PersistedState>;
 if (
 Array.isArray(parsed.vendors) &&
 Array.isArray(parsed.products) &&
 Array.isArray(parsed.quoteRequests) &&
 parsed.eventContext
 ) {
 const normalizedVendors = parsed.vendors.map((v) => {
 const members = getVendorTeamMembers(v);
 return {
 ...v,
 teamMembers: members,
 activeMemberId: v.activeMemberId ?? members[0]?.id,
 };
 });
 return {
 vendors: normalizedVendors,
 products: parsed.products,
 quoteBag: Array.isArray(parsed.quoteBag)
 ? parsed.quoteBag.map((item) => ({
 ...item,
 duration: item.duration ?? '1-day',
 }))
 : [],
 eventContext: parsed.eventContext,
 quoteRequests: parsed.quoteRequests,
 dispatches: Array.isArray(parsed.dispatches)
 ? parsed.dispatches
 : SEED_DISPATCHES,
 reminders: Array.isArray(parsed.reminders)
 ? parsed.reminders
 : SEED_REMINDERS,
 alertStates:
 parsed.alertStates && typeof parsed.alertStates === 'object'
 ? parsed.alertStates
 : {},
 activeVendorId: parsed.activeVendorId || normalizedVendors[0]?.id || SEED_VENDORS[0].id,
 };
 }
 }
 } catch {
 // Fallback to seed data if storage is unavailable
 }
 return {
 vendors: SEED_VENDORS,
 products: SEED_PRODUCTS,
 quoteBag: [],
 eventContext: DEFAULT_EVENT_CONTEXT,
 quoteRequests: [],
 dispatches: [],
 reminders: [],
 alertStates: {},
 activeVendorId: SEED_VENDORS[0].id,
 };
}

function parseHashRoute(
 products: RentalProduct[],
 vendors: Vendor[],
 quoteRequests: QuoteRequest[]
): {
 view: ActiveView;
 productId: string | null;
 vendorId: string | null;
 quoteExportId: string | null;
 editingProductId: string | null;
} {
  const rawHash = window.location.hash || '';
  const hash = rawHash.split('?')[0];
  if (hash.startsWith('#/product/')) {
    const id = decodeURIComponent(hash.slice('#/product/'.length));
    if (products.some((p) => p.id === id)) {
      return {
        view: 'product_detail',
        productId: id,
        vendorId: null,
        quoteExportId: null,
        editingProductId: null,
      };
    }
  }
  if (hash.startsWith('#/vendor/')) {
    const id = decodeURIComponent(hash.slice('#/vendor/'.length));
    if (vendors.some((v) => v.id === id)) {
      return {
        view: 'vendor_profile',
        productId: null,
        vendorId: id,
        quoteExportId: null,
        editingProductId: null,
      };
    }
  }
  if (hash === '#/quote-bag') {
    return {
      view: 'quote_bag',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash.startsWith('#/quotes/') && hash.endsWith('/export')) {
    const rawId = hash.slice('#/quotes/'.length, -'/export'.length);
    const id = decodeURIComponent(rawId);
    if (quoteRequests.some((q) => q.id === id)) {
      return {
        view: 'quote_export',
        productId: null,
        vendorId: null,
        quoteExportId: id,
        editingProductId: null,
      };
    }
    return {
      view: 'my_quotes',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/seller/product/new') {
    return {
      view: 'product_editor',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash.startsWith('#/seller/product/') && hash.endsWith('/edit')) {
    const rawId = hash.slice('#/seller/product/'.length, -'/edit'.length);
    const id = decodeURIComponent(rawId);
    return {
      view: 'product_editor',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: products.some((p) => p.id === id) ? id : null,
    };
  }
  if (hash === '#/create-shop') {
    return {
      view: 'create_shop',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/quotes') {
    return {
      view: 'my_quotes',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/seller/stripe-checkout') {
    return {
      view: 'stripe_checkout',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/seller' || hash === '#/seller/dashboard') {
    return {
      view: 'seller_studio',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  // Empty or root hash → dedicated Home landing view
  if (hash === '' || hash === '#/' || hash === '#') {
    return {
      view: 'home',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/catalog') {
    return {
      view: 'catalog',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  return {
    view: 'not_found',
    productId: null,
    vendorId: null,
    quoteExportId: null,
    editingProductId: null,
  };
}

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({
 children,
}) => {
 const [state, setState] = useState<PersistedState>(() => loadInitialState());
 const initialRoute = useMemo(
 () => parseHashRoute(state.products, state.vendors, state.quoteRequests),
 []
 );
 const [activeView, setActiveViewState] = useState<ActiveView>(initialRoute.view);
 const [isQuoteBagOpen, setIsQuoteBagOpen] = useState(false);
 const [selectedProductId, setSelectedProductId] = useState<string | null>(
 initialRoute.productId
 );
 const [selectedVendorProfileId, setSelectedVendorProfileId] = useState<string | null>(
 initialRoute.vendorId
 );
 const [exportingQuoteId, setExportingQuoteId] = useState<string | null>(
 initialRoute.quoteExportId
 );
 const [editingProductId, setEditingProductId] = useState<string | null>(
 initialRoute.editingProductId
 );
 const [sellerTab, setSellerTab] = useState<SellerStudioTab>('dashboard');
 const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(
 SEED_QUOTE_REQUESTS[0]?.id ?? null
 );
 const [catalogVendorFilter, setCatalogVendorFilter] = useState<string>('all');
  const [preselectedDispatchProductId, setPreselectedDispatchProductId] = useState<
    string | null
  >(null);
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const toastMessage = toast?.message ?? null;
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('atelier_wishlist') || '[]');
      return Array.isArray(stored) ? stored.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
 const [stripeStatus, setStripeStatus] = useState<StripeStatusResponse>({
 configured: false,
 mode: 'unconfigured',
 webhookConfigured: false,
 });
 const [stripeBusy, setStripeBusy] = useState(false);
 const [sampleCheckoutPlanId, setSampleCheckoutPlanId] = useState<
 'growth' | 'enterprise'
 >('growth');
 const [pendingStripeCheckout, setPendingStripeCheckout] = useState<{
 sessionId: string;
 url: string;
 vendorId: string;
 planId: 'growth' | 'enterprise';
 } | null>(null);

 const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
 try {
 const stored = localStorage.getItem('atelier_pavilion_theme');
 if (stored === 'dark' || stored === 'light') return stored;
 return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
 } catch {
 return 'light';
 }
 });

 useEffect(() => {
 try {
 localStorage.setItem('atelier_pavilion_theme', theme);
 if (theme === 'dark') {
 document.documentElement.classList.add('dark');
 } else {
 document.documentElement.classList.remove('dark');
 }
 } catch {}
 }, [theme]);

 const toggleTheme = useCallback((event?: React.MouseEvent) => {
 const nextTheme = theme === 'light' ? 'dark' : 'light';

 if (
 typeof document !== 'undefined' &&
 'startViewTransition' in document &&
 !window.matchMedia('(prefers-reduced-motion: reduce)').matches
 ) {
 let x = window.innerWidth - 60;
 let y = 35;

 if (event?.currentTarget && 'getBoundingClientRect' in event.currentTarget) {
 const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
 x = rect.left + rect.width / 2;
 y = rect.top + rect.height / 2;
 } else if (event?.clientX !== undefined && event?.clientY !== undefined) {
 x = event.clientX;
 y = event.clientY;
 }

 const endRadius = Math.hypot(
 Math.max(x, window.innerWidth - x),
 Math.max(y, window.innerHeight - y)
 );

 const transition = document.startViewTransition(() => {
 flushSync(() => {
 setThemeState(nextTheme);
 try {
 localStorage.setItem('atelier_pavilion_theme', nextTheme);
 if (nextTheme === 'dark') {
 document.documentElement.classList.add('dark');
 } else {
 document.documentElement.classList.remove('dark');
 }
 } catch {}
 });
 });

 transition.ready.then(() => {
 document.documentElement.animate(
 {
 clipPath: [
 `circle(0px at ${x}px ${y}px)`,
 `circle(${endRadius}px at ${x}px ${y}px)`,
 ],
 },
 {
 duration: 800,
 easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
 pseudoElement: '::view-transition-new(root)',
 }
 );
 }).catch(() => {});
 } else {
 setThemeState(nextTheme);
 try {
 localStorage.setItem('atelier_pavilion_theme', nextTheme);
 if (nextTheme === 'dark') {
 document.documentElement.classList.add('dark');
 } else {
 document.documentElement.classList.remove('dark');
 }
 } catch {}
 }
 }, [theme]);

 useEffect(() => {
 try {
 localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
 } catch {
 // Ignore quota errors
 }
 }, [state]);

 useEffect(() => {
 const onHashChange = () => {
 const next = parseHashRoute(state.products, state.vendors, state.quoteRequests);
 setActiveViewState(next.view);
 setSelectedProductId(next.productId);
 setSelectedVendorProfileId(next.vendorId);
 setExportingQuoteId(next.quoteExportId);
 setEditingProductId(next.editingProductId);
 window.scrollTo({ top: 0, behavior: 'auto' });
 };
 window.addEventListener('hashchange', onHashChange);
 return () => window.removeEventListener('hashchange', onHashChange);
 }, [state.products, state.vendors, state.quoteRequests]);

 const setActiveView = useCallback((view: ActiveView) => {
 setActiveViewState(view);
 if (view === 'home') {
 window.location.hash = '#/';
 } else if (view === 'catalog') {
 window.location.hash = '#/catalog';
 } else if (view === 'create_shop') {
 window.location.hash = '#/create-shop';
 } else if (view === 'quote_bag') {
 window.location.hash = '#/quote-bag';
 } else if (view === 'my_quotes') {
 window.location.hash = '#/quotes';
 } else if (view === 'seller_studio') {
 window.location.hash = '#/seller';
 } else if (view === 'stripe_checkout') {
 window.location.hash = '#/seller/stripe-checkout';
 }
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

 const openProductPage = useCallback((productId: string) => {
 setSelectedProductId(productId);
 setActiveViewState('product_detail');
 window.location.hash = `#/product/${encodeURIComponent(productId)}`;
 window.scrollTo({ top: 0, behavior: 'auto' });
 try {
 const key = 'atelier_recently_viewed';
 const prev = JSON.parse(localStorage.getItem(key) || '[]') as string[];
 const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
 localStorage.setItem(key, JSON.stringify(next));
 } catch {
 /* ignore */
 }
 }, []);

 const openVendorProfile = useCallback((vendorId: string) => {
 setSelectedVendorProfileId(vendorId);
 setActiveViewState('vendor_profile');
 window.location.hash = `#/vendor/${encodeURIComponent(vendorId)}`;
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

 const openCatalogForVendor = useCallback(
 (vendorId: string) => {
 setCatalogVendorFilter(vendorId);
 setActiveView('catalog');
 },
 [setActiveView]
 );

  const openCatalogSearch = useCallback(
    (params?: {
      query?: string;
      city?: string;
      category?: ProductCategory | 'All';
      startDate?: string;
    }) => {
      if (params?.startDate) {
        setState((prev) => {
          const nextStart = params.startDate!;
          const prevSpan = Math.max(
            0,
            calculateRentalDays(prev.eventContext.startDate, prev.eventContext.endDate) - 1
          );
          const nextEnd =
            prev.eventContext.endDate < nextStart
              ? addDaysIso(nextStart, prevSpan)
              : prev.eventContext.endDate;
          return {
            ...prev,
            eventContext: {
              ...prev.eventContext,
              startDate: nextStart,
              endDate: nextEnd,
            },
          };
        });
      }

      const sp = new URLSearchParams();
      if (params?.category && params.category !== 'All') {
        sp.set('cat', params.category);
      }
      if (params?.query?.trim()) {
        sp.set('q', params.query.trim());
      }
      if (params?.city?.trim()) {
        sp.set('city', params.city.trim());
      }
      const qs = sp.toString();
      setCatalogVendorFilter('all');
      window.location.hash = `#/catalog${qs ? `?${qs}` : ''}`;
      setActiveViewState('catalog');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

 const openQuoteBagPage = useCallback(() => {
 setIsQuoteBagOpen(false);
 setActiveViewState('quote_bag');
 window.location.hash = '#/quote-bag';
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

 const openQuoteBagDrawer = useCallback(() => setIsQuoteBagOpen(true), []);
 const closeQuoteBagDrawer = useCallback(() => setIsQuoteBagOpen(false), []);

 const openQuoteExportPage = useCallback((quoteId: string) => {
 setSelectedQuoteId(quoteId);
 setExportingQuoteId(quoteId);
 setActiveViewState('quote_export');
 window.location.hash = `#/quotes/${encodeURIComponent(quoteId)}/export`;
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

 const openProductEditor = useCallback((productId: string | null) => {
 setEditingProductId(productId);
 setActiveViewState('product_editor');
 window.location.hash = productId
 ? `#/seller/product/${encodeURIComponent(productId)}/edit`
 : '#/seller/product/new';
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const showToast = useCallback(
    (msg: string, undo?: { label?: string; onUndo: () => void }) => {
      setToast({
        id: Date.now() + Math.floor(Math.random() * 1000),
        message: msg,
        undoLabel: undo ? undo.label ?? 'Undo' : undefined,
        onUndo: undo?.onUndo,
      });
    },
    []
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = state.products.find((p) => p.id === productId);
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists
          ? prev.filter((id) => id !== productId)
          : [productId, ...prev];
        try {
          localStorage.setItem('atelier_wishlist', JSON.stringify(next));
        } catch {
          /* ignore */
        }
        if (product) {
          showToast(
            exists
              ? `Removed ${product.name} from Saved Shortlist`
              : `Saved ${product.name} to Shortlist`
          );
        }
        return next;
      });
    },
    [state.products, showToast]
  );

  const clearWishlist = useCallback(() => {
    const previous = [...wishlistIds];
    setWishlistIds([]);
    try {
      localStorage.setItem('atelier_wishlist', '[]');
    } catch {
      /* ignore */
    }
    if (previous.length > 0) {
      showToast(`Cleared ${previous.length} saved items`, {
        onUndo: () => {
          setWishlistIds(previous);
          try {
            localStorage.setItem('atelier_wishlist', JSON.stringify(previous));
          } catch {
            /* ignore */
          }
        },
      });
    }
  }, [wishlistIds, showToast]);

 const canActiveMember = useCallback(
 (vendorId: string, capability: TeamCapability): boolean => {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const member = getActiveTeamMember(vendor);
 return hasMemberCapability(member, capability);
 },
 [state.vendors]
 );

 const requireCapability = useCallback(
 (
 vendorId: string,
 capability: TeamCapability,
 actionDescription: string
 ): boolean => {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const member = getActiveTeamMember(vendor);
 if (hasMemberCapability(member, capability)) return true;
 showToast(
 `${member.name} does not have permission to ${actionDescription}. Switch operator or grant capability in Team & Access.`
 );
 return false;
 },
 [state.vendors, showToast]
 );

 const activeVendorAlertCount = useMemo(() => {
 const activeVendor =
 state.vendors.find((v) => v.id === state.activeVendorId) ?? state.vendors[0];
 if (!activeVendor) return 0;
 const alerts = deriveOperationalAlerts({
 vendorId: activeVendor.id,
 dispatches: state.dispatches,
 reminders: state.reminders,
 alertStates: state.alertStates,
 });
 return alerts.filter((a) => !a.isSnoozed).length;
 }, [state.vendors, state.activeVendorId, state.dispatches, state.reminders, state.alertStates]);

 const openLogRentalForProduct = useCallback((productId: string) => {
 setPreselectedDispatchProductId(productId);
 setSellerTab('dispatches');
 setActiveViewState('seller_studio');
 window.location.hash = '#/seller';
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

  useEffect(() => {
    if (!toast) return;
    const duration = toast.onUndo ? 5500 : 3400;
    const timer = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

 const rentalDays = useMemo(
 () => calculateRentalDays(state.eventContext.startDate, state.eventContext.endDate),
 [state.eventContext.startDate, state.eventContext.endDate]
 );

 const totalBagCount = useMemo(
 () => state.quoteBag.reduce((acc, item) => acc + item.quantity, 0),
 [state.quoteBag]
 );

 const updateEventContext = useCallback((patch: Partial<EventContext>) => {
 setState((prev) => {
 const next = { ...prev.eventContext, ...patch };
 if (next.endDate < next.startDate) {
 next.endDate = next.startDate;
 }
 return { ...prev, eventContext: next };
 });
 }, []);

 const addToBag = useCallback(
 (productId: string, quantity?: number, duration: RentalDuration = '1-day') => {
 const product = state.products.find((p) => p.id === productId);
 if (!product) return;
 const addQty = quantity ?? product.minOrderQty ?? 1;

 setState((prev) => {
 const existing = prev.quoteBag.find((item) => item.productId === productId);
 if (existing) {
 return {
 ...prev,
 quoteBag: prev.quoteBag.map((item) =>
 item.productId === productId
 ? { ...item, quantity: item.quantity + addQty, duration }
 : item
 ),
 };
 }
 return {
 ...prev,
 quoteBag: [...prev.quoteBag, { productId, quantity: addQty, duration }],
 };
 });
 showToast(`Added ${addQty} × ${product.name} (${duration}) to Quote Bag`);
 },
 [state.products, showToast]
 );

 const updateBagQuantity = useCallback((productId: string, quantity: number) => {
 setState((prev) => {
 if (quantity <= 0) {
 return {
 ...prev,
 quoteBag: prev.quoteBag.filter((item) => item.productId !== productId),
 };
 }
 return {
 ...prev,
 quoteBag: prev.quoteBag.map((item) =>
 item.productId === productId ? { ...item, quantity } : item
 ),
 };
 });
 }, []);

 const updateBagDuration = useCallback(
 (productId: string, duration: RentalDuration) => {
 setState((prev) => ({
 ...prev,
 quoteBag: prev.quoteBag.map((item) =>
 item.productId === productId ? { ...item, duration } : item
 ),
 }));
 },
 []
 );

  const removeFromBag = useCallback(
    (productId: string) => {
      const removedItem = state.quoteBag.find((item) => item.productId === productId);
      const removedIndex = state.quoteBag.findIndex((item) => item.productId === productId);
      const product = state.products.find((p) => p.id === productId);

      setState((prev) => ({
        ...prev,
        quoteBag: prev.quoteBag.filter((item) => item.productId !== productId),
      }));

      if (removedItem) {
        showToast(`Removed ${product?.name ?? 'item'} from Quote Bag`, {
          onUndo: () => {
            setState((prev) => {
              if (prev.quoteBag.some((i) => i.productId === removedItem.productId)) {
                return prev;
              }
              const next = [...prev.quoteBag];
              next.splice(Math.min(removedIndex, next.length), 0, removedItem);
              return { ...prev, quoteBag: next };
            });
          },
        });
      }
    },
    [state.quoteBag, state.products, showToast]
  );

  const clearBag = useCallback(() => {
    const previousBag = [...state.quoteBag];
    setState((prev) => ({ ...prev, quoteBag: [] }));
    if (previousBag.length > 0) {
      showToast(`Cleared ${previousBag.length} items from Quote Bag`, {
        onUndo: () => {
          setState((prev) => ({
            ...prev,
            quoteBag: prev.quoteBag.length === 0 ? previousBag : prev.quoteBag,
          }));
        },
      });
    }
  }, [state.quoteBag, showToast]);

 const submitQuoteRequests = useCallback(
 (overrideContext?: Partial<EventContext>): string[] => {
 const ctx: EventContext = { ...state.eventContext, ...overrideContext };
 const fallbackDays = calculateRentalDays(ctx.startDate, ctx.endDate);

 const grouped = new Map<
 string,
 { product: RentalProduct; quantity: number; duration: RentalDuration }[]
 >();

 for (const bagItem of state.quoteBag) {
 const product = state.products.find((p) => p.id === bagItem.productId);
 if (!product) continue;
 const list = grouped.get(product.vendorId) ?? [];
 list.push({
 product,
 quantity: bagItem.quantity,
 duration: bagItem.duration ?? '1-day',
 });
 grouped.set(product.vendorId, list);
 }

 if (grouped.size === 0) return [];

 const createdIds: string[] = [];
 const nowIso = new Date().toISOString();
 const todayIso = nowIso.slice(0, 10);

 const newRequests: QuoteRequest[] = [];
 let sequenceBase = 104 + state.quoteRequests.length;

 grouped.forEach((vendorItems, vendorId) => {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 const quoteId = `QT-2026-${sequenceBase++}`;
 createdIds.push(quoteId);

 const lineItems: QuoteLineItem[] = vendorItems.map(
 ({ product, quantity, duration }) => {
 const itemDays = getDurationDays(duration);
 const packagePrice = getProductDurationPrice(product, duration);
 const effectiveRate = Number((packagePrice / itemDays).toFixed(4));
 return {
 productId: product.id,
 productName: product.name,
 category: product.category,
 quantity,
 days: itemDays,
 catalogRate: effectiveRate,
 quotedRate: effectiveRate,
 discountAmount: 0,
 };
 }
 );

 const estimateSummary = calculateVendorEstimate(
 vendorItems,
 fallbackDays,
 vendor
 );

 newRequests.push({
 id: quoteId,
 vendorId,
 renterName: ctx.renterName,
 renterEmail: ctx.renterEmail,
 renterPhone: ctx.renterPhone,
 isUnlockedBySeller: false,
 eventContext: {
 eventName: ctx.eventName,
 eventType: ctx.eventType,
 startDate: ctx.startDate,
 endDate: ctx.endDate,
 guestCount: ctx.guestCount,
 venueAddress: ctx.venueAddress,
 notes: ctx.notes,
 },
 createdAt: nowIso,
 updatedAt: nowIso,
 status: 'estimate_requested',
 lineItems,
 estimateSummary,
 sellerQuote: {
 deliveryFee: vendor?.defaultDeliveryFee ?? 8500,
 setupLaborFee: 0,
 damageWaiverRate: 4,
 ataServiceRate: ATA_SERVICE_CHARGE_RATE,
 taxRate: vendor?.defaultTaxRate ?? 16,
 securityDeposit: Math.round(estimateSummary.itemsSubtotal * 0.15),
 extraDiscount: 0,
 validUntil: addDaysIso(todayIso, vendor?.quoteValidityDays ?? 14),
 sellerNotes: '',
 termsText:
 vendor?.shopTerms?.paymentTerms ??
 vendor?.paymentTerms ??
 '40% deposit upon confirmation to lock event dates.',
 },
 });
 });

 setState((prev) => ({
 ...prev,
 eventContext: ctx,
 quoteBag: [],
 quoteRequests: [...newRequests, ...prev.quoteRequests],
 }));

 setSelectedQuoteId(createdIds[0] ?? null);
 setActiveView('my_quotes');
 showToast(
 createdIds.length === 1
 ? `Quote request ${createdIds[0]} sent to supplier`
 : `${createdIds.length} supplier quote requests submitted`
 );

 return createdIds;
 },
 [
 state.eventContext,
 state.products,
 state.quoteBag,
 state.quoteRequests.length,
 state.vendors,
 setActiveView,
 showToast,
 ]
 );

 const addProduct = useCallback(
 (productData: Omit<RentalProduct, 'id'>) => {
 if (!requireCapability(productData.vendorId, 'manage_inventory', 'add products')) {
 return;
 }
 const vendor = state.vendors.find((v) => v.id === productData.vendorId);
 const plan = getListingPlan(vendor?.planId);
 const activeCount = state.products.filter(
 (p) => p.vendorId === productData.vendorId && p.isActive
 ).length;

 let shouldPublish = productData.isActive;
 let reasonMessage = shouldPublish
 ? `Published "${productData.name}" to catalog`
 : `Saved "${productData.name}" as draft`;

 if (vendor?.kycStatus !== 'verified') {
 shouldPublish = false;
 reasonMessage = `Saved "${productData.name}" as draft. Verify shop KYC to publish publicly`;
 } else if (
 shouldPublish &&
 plan.maxActiveProducts !== null &&
 activeCount >= plan.maxActiveProducts
 ) {
 shouldPublish = false;
 reasonMessage = `Saved as draft. ${plan.name} limit (${plan.maxActiveProducts} active items) reached`;
 }

 const id = `prod-${Date.now()}`;
 setState((prev) => ({
 ...prev,
 products: [{ ...productData, isActive: shouldPublish, id }, ...prev.products],
 }));
 showToast(reasonMessage);
 },
 [requireCapability, state.vendors, state.products, showToast]
 );

 const updateProduct = useCallback(
 (id: string, patch: Partial<RentalProduct>) => {
 const existing = state.products.find((p) => p.id === id);
 if (!existing) return;
 if (!requireCapability(existing.vendorId, 'manage_inventory', 'edit products')) {
 return;
 }

 if (patch.isActive === true && !existing.isActive) {
 const vendor = state.vendors.find((v) => v.id === existing.vendorId);
 if (vendor?.kycStatus !== 'verified') {
 showToast('Complete or approve Shop KYC before publishing items');
 return;
 }
 const plan = getListingPlan(vendor.planId);
 const activeCount = state.products.filter(
 (p) => p.vendorId === existing.vendorId && p.isActive
 ).length;
 if (plan.maxActiveProducts !== null && activeCount >= plan.maxActiveProducts) {
 showToast(
 `${plan.name} allows ${plan.maxActiveProducts} active products. Upgrade plan to publish more`
 );
 return;
 }
 }

 setState((prev) => ({
 ...prev,
 products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
 }));
 showToast('Updated inventory listing');
 },
 [requireCapability, state.products, state.vendors, showToast]
 );

 const deleteProduct = useCallback(
 (id: string) => {
 const existing = state.products.find((p) => p.id === id);
 if (!existing) return;
 if (!requireCapability(existing.vendorId, 'manage_inventory', 'delete products')) {
 return;
 }
 setState((prev) => ({
 ...prev,
 products: prev.products.filter((p) => p.id !== id),
 quoteBag: prev.quoteBag.filter((item) => item.productId !== id),
 }));
 showToast('Removed listing from inventory');
 },
 [requireCapability, state.products, showToast]
 );

 const bulkUpdateProductsStatus = useCallback(
 (ids: string[], isActive: boolean): boolean => {
 const uniqueIds = Array.from(new Set(ids));
 if (uniqueIds.length === 0) return false;
 const targets = state.products.filter((p) => uniqueIds.includes(p.id));
 if (targets.length === 0) return false;

 const vendorId = targets[0].vendorId;
 if (
 !requireCapability(
 vendorId,
 'manage_inventory',
 isActive ? 'publish products' : 'archive products'
 )
 ) {
 return false;
 }

 const toChange = targets.filter((p) => p.isActive !== isActive);
 if (toChange.length === 0) {
 showToast(
 isActive
 ? 'Selected listings are already published'
 : 'Selected listings are already drafts'
 );
 return true;
 }

 if (isActive) {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (vendor?.kycStatus !== 'verified') {
 showToast('Complete or approve Shop KYC before publishing items');
 return false;
 }
 const plan = getListingPlan(vendor.planId);
 const activeCount = state.products.filter(
 (p) => p.vendorId === vendorId && p.isActive
 ).length;
 if (
 plan.maxActiveProducts !== null &&
 activeCount + toChange.length > plan.maxActiveProducts
 ) {
 const remaining = Math.max(0, plan.maxActiveProducts - activeCount);
 showToast(
 `${plan.name} allows ${plan.maxActiveProducts} active products (${remaining} slot${remaining === 1 ? '' : 's'} left). Upgrade plan or select fewer items`
 );
 return false;
 }
 }

 const changeSet = new Set(toChange.map((p) => p.id));
 setState((prev) => ({
 ...prev,
 products: prev.products.map((p) =>
 changeSet.has(p.id) ? { ...p, isActive } : p
 ),
 }));
 showToast(
 isActive
 ? `Published ${toChange.length} listing${toChange.length === 1 ? '' : 's'} to catalog`
 : `Moved ${toChange.length} listing${toChange.length === 1 ? '' : 's'} to drafts`
 );
 return true;
 },
 [requireCapability, state.products, state.vendors, showToast]
 );

 const bulkDeleteProducts = useCallback(
 (ids: string[]): boolean => {
 const uniqueIds = Array.from(new Set(ids));
 if (uniqueIds.length === 0) return false;
 const targets = state.products.filter((p) => uniqueIds.includes(p.id));
 if (targets.length === 0) return false;

 const vendorId = targets[0].vendorId;
 if (!requireCapability(vendorId, 'manage_inventory', 'delete products')) {
 return false;
 }

 const idSet = new Set(targets.map((p) => p.id));
 setState((prev) => ({
 ...prev,
 products: prev.products.filter((p) => !idSet.has(p.id)),
 quoteBag: prev.quoteBag.filter((item) => !idSet.has(item.productId)),
 }));
 showToast(
 `Removed ${targets.length} listing${targets.length === 1 ? '' : 's'} from inventory`
 );
 return true;
 },
 [requireCapability, state.products, showToast]
 );

 const saveSellerQuote = useCallback(
 (
 quoteId: string,
 lineItems: QuoteLineItem[],
 sellerQuote: SellerQuoteDetails,
 sendToRenter: boolean
 ) => {
 const targetQuote = state.quoteRequests.find((q) => q.id === quoteId);
 if (!targetQuote) return;
 if (
 !requireCapability(
 targetQuote.vendorId,
 'approve_quotes',
 sendToRenter ? 'approve and send quotes' : 'edit quotation drafts'
 )
 ) {
 return;
 }

 const vendor = state.vendors.find((v) => v.id === targetQuote.vendorId);
 const chosenTemplateId =
 sellerQuote.templateId ?? vendor?.quoteTemplateId ?? 'atelier_classic';

 if (vendor && !isQuoteTemplateUnlocked(chosenTemplateId, vendor.planId)) {
 const tplName = getQuoteTemplate(chosenTemplateId).name;
 showToast(
 `${tplName} requires Growth or Enterprise plan. Upgrade or choose a free format.`
 );
 return;
 }

 const nowIso = new Date().toISOString();
 setState((prev) => ({
 ...prev,
 quoteRequests: prev.quoteRequests.map((req) => {
 if (req.id !== quoteId) return req;
 return {
 ...req,
 lineItems,
 sellerQuote: {
 ...sellerQuote,
 templateId: chosenTemplateId,
 sentAt: sendToRenter ? nowIso : sellerQuote.sentAt,
 },
 status: sendToRenter ? 'quote_ready' : req.status,
 updatedAt: nowIso,
 };
 }),
 }));
 showToast(
 sendToRenter
 ? `Final quotation ${quoteId} sent to renter`
 : `Saved draft for ${quoteId}`
 );
 },
 [requireCapability, state.quoteRequests, state.vendors, showToast]
 );

 const unlockQuoteRequest = useCallback(
 (quoteId: string): boolean => {
 const quote = state.quoteRequests.find((q) => q.id === quoteId);
 if (!quote) return false;
 if (quote.isUnlockedBySeller) {
 setSelectedQuoteId(quoteId);
 setSellerTab('builder');
 return true;
 }
 if (!requireCapability(quote.vendorId, 'approve_quotes', 'unlock RFQs')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === quote.vendorId);
 if (!vendor) return false;

 if (vendor.kycStatus !== 'verified') {
 showToast('Verify your shop KYC in Shop & KYC before unlocking RFQs');
 setSellerTab('shop_kyc');
 return false;
 }

 const plan = getListingPlan(vendor.planId);
 const fee = plan.rfqUnlockFeeKes;
 if (vendor.walletBalance < fee) {
 showToast(
 `Insufficient Ata Wallet balance (${formatCurrency(vendor.walletBalance)}). Top up to unlock for ${formatCurrency(fee)}.`
 );
 setSellerTab('plans');
 return false;
 }

 const todayIso = new Date().toISOString().slice(0, 10);
 const txn: BillingTransaction = {
 id: `TXN-${Date.now()}`,
 date: todayIso,
 type: 'rfq_unlock',
 description: `RFQ Unlock · ${quote.id} (${quote.eventContext.eventName})`,
 amountKes: -fee,
 };

 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendor.id
 ? {
 ...v,
 walletBalance: v.walletBalance - fee,
 billingTransactions: [txn, ...v.billingTransactions],
 }
 : v
 ),
 quoteRequests: prev.quoteRequests.map((q) =>
 q.id === quoteId
 ? { ...q, isUnlockedBySeller: true, updatedAt: new Date().toISOString() }
 : q
 ),
 }));

 setSelectedQuoteId(quoteId);
 setSellerTab('builder');
 showToast(
 `Unlocked ${quoteId} for ${formatCurrency(fee)}. Planner contacts revealed`
 );
 return true;
 },
 [state.quoteRequests, state.vendors, showToast]
 );

 const createShop = useCallback(
 (input: CreateShopInput): string => {
 const nowIso = new Date().toISOString();
 const todayIso = nowIso.slice(0, 10);
 const plan = getListingPlan(input.planId);
 const topUp = Math.max(plan.monthlyPriceKes, input.initialWalletTopUpKes);
 const openingBalance = topUp - plan.monthlyPriceKes;
 const newVendorId = `vendor-${Date.now()}`;

 const newVendor: Vendor = {
 id: newVendorId,
 name: input.name.trim(),
 logoDataUrl: input.logoDataUrl,
 city: input.city.trim() || 'Nairobi',
 specialty: input.specialty.trim() || 'Event Furnishings & Rentals',
 contactEmail: input.contactEmail.trim(),
 phone: input.phone.trim(),
 defaultDeliveryFee: Math.max(0, input.defaultDeliveryFee),
 defaultTaxRate: Math.max(0, input.defaultTaxRate),
 quoteValidityDays: Math.max(1, input.quoteValidityDays),
 paymentTerms: input.shopTerms.paymentTerms,
 kycStatus: 'pending',
 kycDetails: {
 ...input.kycDetails,
 submittedAt: nowIso,
 },
 shopTerms: input.shopTerms,
 planId: input.planId,
 quoteTemplateId: 'atelier_classic',
 walletBalance: openingBalance,
 billingTransactions: [
 {
 id: `TXN-${Date.now() + 1}`,
 date: todayIso,
 type: 'plan_subscription',
 description: `${plan.name} Monthly Subscription`,
 amountKes: -plan.monthlyPriceKes,
 },
 {
 id: `TXN-${Date.now()}`,
 date: todayIso,
 type: 'wallet_topup',
 description: 'Initial Ata Wallet Opening Deposit',
 amountKes: topUp,
 },
 ],
 teamMembers: [
 buildDefaultOwnerMember({
 id: newVendorId,
 name: input.name.trim(),
 contactEmail: input.contactEmail.trim(),
 phone: input.phone.trim(),
 kycDetails: { directorName: input.kycDetails.directorName },
 }),
 ],
 activeMemberId: `member-${newVendorId}-owner`,
 };

 setState((prev) => ({
 ...prev,
 vendors: [newVendor, ...prev.vendors],
 activeVendorId: newVendorId,
 }));
 setSelectedQuoteId(null);
 setSellerTab('inventory');
 setActiveView('seller_studio');
 showToast(`Created "${newVendor.name}". Add products or verify KYC`);
 return newVendorId;
 },
 [setActiveView, showToast]
 );

 const approveDemoKyc = useCallback(
 (vendorId: string) => {
 if (!requireCapability(vendorId, 'edit_shop_kyc', 'approve shop KYC')) {
 return;
 }
 const nowIso = new Date().toISOString();
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? {
 ...v,
 kycStatus: 'verified',
 kycDetails: { ...v.kycDetails, verifiedAt: nowIso },
 }
 : v
 ),
 }));
 showToast('Shop KYC verified. You can now publish products and unlock RFQs');
 },
 [requireCapability, showToast]
 );

 const updateShopProfileAndTerms = useCallback(
 (vendorId: string, patch: UpdateShopPatch) => {
 if (!requireCapability(vendorId, 'edit_shop_kyc', 'edit shop profile & KYC')) {
 return;
 }
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? {
 ...v,
 name: patch.name.trim() || v.name,
 logoDataUrl: patch.logoDataUrl,
 city: patch.city.trim() || v.city,
 specialty: patch.specialty.trim() || v.specialty,
 contactEmail: patch.contactEmail.trim() || v.contactEmail,
 phone: patch.phone.trim() || v.phone,
 defaultDeliveryFee: Math.max(0, patch.defaultDeliveryFee),
 defaultTaxRate: Math.max(0, patch.defaultTaxRate),
 quoteValidityDays: Math.max(1, patch.quoteValidityDays),
 paymentTerms: patch.shopTerms.paymentTerms,
 shopTerms: patch.shopTerms,
 kycDetails: patch.kycDetails,
 }
 : v
 ),
 }));
 showToast('Saved shop profile, logo, KYC details, and terms');
 },
 [requireCapability, showToast]
 );

 const updateVendorQuoteTemplate = useCallback(
 (vendorId: string, templateId: QuoteTemplateId): boolean => {
 if (!requireCapability(vendorId, 'edit_shop_kyc', 'change quotation format')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const tpl = getQuoteTemplate(templateId);

 if (!isQuoteTemplateUnlocked(templateId, vendor.planId)) {
 showToast(
 `${tpl.name} is a Premium format. Upgrade to Growth or Enterprise to activate it.`
 );
 return false;
 }

 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId ? { ...v, quoteTemplateId: templateId } : v
 ),
 }));
 showToast(`Activated "${tpl.name}" as ${vendor.name}'s quotation format`);
 return true;
 },
 [requireCapability, state.vendors, showToast]
 );

 const switchVendorPlan = useCallback(
 (vendorId: string, planId: ListingPlanId): boolean => {
 if (!requireCapability(vendorId, 'manage_billing', 'change subscription plan')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor || vendor.planId === planId) return false;
 const nextPlan = getListingPlan(planId);
 const activeCount = state.products.filter(
 (p) => p.vendorId === vendorId && p.isActive
 ).length;

 if (
 nextPlan.maxActiveProducts !== null &&
 activeCount > nextPlan.maxActiveProducts
 ) {
 showToast(
 `Archive ${activeCount - nextPlan.maxActiveProducts} active product(s) before downgrading to ${nextPlan.name}`
 );
 return false;
 }

 if (vendor.walletBalance < nextPlan.monthlyPriceKes) {
 showToast(
 `Top up Ata Wallet to at least ${formatCurrency(nextPlan.monthlyPriceKes)} to activate ${nextPlan.name}`
 );
 return false;
 }

 const todayIso = new Date().toISOString().slice(0, 10);
 const txn: BillingTransaction = {
 id: `TXN-${Date.now()}`,
 date: todayIso,
 type: 'plan_subscription',
 description: `Switched to ${nextPlan.name} (${nextPlan.maxActiveProducts ? `Up to ${nextPlan.maxActiveProducts} products` : 'Unlimited products'})`,
 amountKes: -nextPlan.monthlyPriceKes,
 };

 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? {
 ...v,
 planId,
 quoteTemplateId: isQuoteTemplateUnlocked(
 v.quoteTemplateId ?? 'atelier_classic',
 planId
 )
 ? v.quoteTemplateId
 : 'atelier_classic',
 walletBalance: v.walletBalance - nextPlan.monthlyPriceKes,
 billingTransactions: [txn, ...v.billingTransactions],
 }
 : v
 ),
 }));
 showToast(`Activated ${nextPlan.name}`);
 return true;
 },
 [requireCapability, state.vendors, state.products, showToast]
 );

 const topUpVendorWallet = useCallback(
 (vendorId: string, amountKes: number) => {
 if (!requireCapability(vendorId, 'manage_billing', 'top up Ata Wallet')) {
 return;
 }
 if (amountKes <= 0) return;
 const todayIso = new Date().toISOString().slice(0, 10);
 const txn: BillingTransaction = {
 id: `TXN-${Date.now()}`,
 date: todayIso,
 type: 'wallet_topup',
 description: 'M-Pesa Ata Wallet Top-Up',
 amountKes,
 };
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? {
 ...v,
 walletBalance: v.walletBalance + amountKes,
 billingTransactions: [txn, ...v.billingTransactions],
 }
 : v
 ),
 }));
 showToast(`Credited ${formatCurrency(amountKes)} to Ata Wallet`);
 },
 [requireCapability, showToast]
 );

 const applyVerifiedStripeActivation = useCallback(
 (params: {
 vendorId: string;
 planId: 'growth' | 'enterprise';
 amountKes: number;
 sessionId: string;
 customerId?: string | null;
 subscriptionId?: string | null;
 }) => {
 const nextPlan = getListingPlan(params.planId);
 const todayIso = new Date().toISOString().slice(0, 10);
 const txnId = `STR-${params.sessionId.slice(-8).toUpperCase()}`;

 setState((prev) => ({
 ...prev,
 activeVendorId: params.vendorId,
 vendors: prev.vendors.map((v) => {
 if (v.id !== params.vendorId) return v;
 const alreadyLogged = v.billingTransactions.some((t) => t.id === txnId);
 const nextTxns: BillingTransaction[] = alreadyLogged
 ? v.billingTransactions
 : [
 {
 id: txnId,
 date: todayIso,
 type: 'stripe_subscription',
 description: `Stripe Monthly Subscription · ${nextPlan.name} (All 10 Quotation Formats Unlocked)`,
 amountKes: -params.amountKes,
 },
 ...v.billingTransactions,
 ];
 return {
 ...v,
 planId: params.planId,
 stripeCustomerId: params.customerId ?? v.stripeCustomerId,
 stripeSubscriptionId: params.subscriptionId ?? v.stripeSubscriptionId,
 stripeSubscriptionStatus: 'active',
 billingTransactions: nextTxns,
 };
 }),
 }));
 },
 []
 );

 const verifyAndApplyStripeSession = useCallback(
 async (sessionId: string): Promise<boolean> => {
 setStripeBusy(true);
 try {
 const result = await verifyStripeSession(sessionId);
 if (result.verified && result.vendorId && result.planId) {
 const plan = getListingPlan(result.planId);
 applyVerifiedStripeActivation({
 vendorId: result.vendorId,
 planId: result.planId,
 amountKes: result.amountKes ?? plan.monthlyPriceKes,
 sessionId: result.sessionId ?? sessionId,
 customerId: result.customerId,
 subscriptionId: result.subscriptionId,
 });
 setPendingStripeCheckout(null);
 setActiveViewState('seller_studio');
 setSellerTab('plans');
 showToast(
 `Stripe payment confirmed. ${plan.name} & all 10 quotation formats unlocked`
 );
 return true;
 }
 showToast(
 result.message || 'Stripe checkout payment has not been completed yet.'
 );
 return false;
 } catch (err) {
 showToast(
 err instanceof Error ? err.message : 'Unable to verify Stripe payment.'
 );
 return false;
 } finally {
 setStripeBusy(false);
 }
 },
 [applyVerifiedStripeActivation, showToast]
 );

 const openStripeSampleCheckout = useCallback(
 (vendorId: string, planId: 'growth' | 'enterprise') => {
 if (!requireCapability(vendorId, 'manage_billing', 'manage Stripe plans')) {
 return;
 }
 setState((prev) => ({ ...prev, activeVendorId: vendorId }));
 setSampleCheckoutPlanId(planId);
 setActiveViewState('stripe_checkout');
 window.location.hash = '#/seller/stripe-checkout';
 window.scrollTo({ top: 0, behavior: 'auto' });
 },
 [requireCapability]
 );

  const completeSampleStripeSubscription = useCallback(
    (params: {
      vendorId: string;
      planId: 'growth' | 'enterprise';
      cardBrand: string;
      cardLast4: string;
      paymentMethod?: 'card' | 'mpesa';
    }) => {
      const nextPlan = getListingPlan(params.planId);
      const todayIso = new Date().toISOString().slice(0, 10);
      const randSuffix = Math.floor(1000 + Math.random() * 9000);
      const isMpesa = params.paymentMethod === 'mpesa';
      const txnId = isMpesa
        ? `MPS-${params.cardLast4}${randSuffix}`
        : `STR-${params.cardLast4}${randSuffix}`;
      const sampleSubId = `sub_sample_${params.planId}_${randSuffix}`;
      const sampleCusId = `cus_sample_${params.vendorId.slice(-6)}_${randSuffix}`;
      const desc = isMpesa
        ? `M-Pesa STK Sample Subscription (•••• ${params.cardLast4}) · ${nextPlan.name}`
        : `Stripe Sample Subscription (${params.cardBrand} •••• ${params.cardLast4}) · ${nextPlan.name}`;

      setState((prev) => ({
        ...prev,
        activeVendorId: params.vendorId,
        vendors: prev.vendors.map((v) =>
          v.id === params.vendorId
            ? {
                ...v,
                planId: params.planId,
                stripeCustomerId: sampleCusId,
                stripeSubscriptionId: sampleSubId,
                stripeSubscriptionStatus: 'active',
                stripeCardBrand: params.cardBrand,
                stripeCardLast4: params.cardLast4,
                billingTransactions: [
                  {
                    id: txnId,
                    date: todayIso,
                    type: 'stripe_subscription',
                    description: desc,
                    amountKes: -nextPlan.monthlyPriceKes,
                  },
                  ...v.billingTransactions,
                ],
              }
            : v
        ),
      }));

      setActiveViewState('seller_studio');
      setSellerTab('plans');
      window.location.hash = '#/seller';
      window.scrollTo({ top: 0, behavior: 'auto' });
      showToast(
        isMpesa
          ? `Sample M-Pesa STK (•••• ${params.cardLast4}) confirmed. ${nextPlan.name} & all 7 premium quotation formats unlocked`
          : `Sample ${params.cardBrand} •••• ${params.cardLast4} approved. ${nextPlan.name} & all 7 premium quotation formats unlocked`
      );
    },
    [showToast]
  );

 const startStripeSubscriptionCheckout = useCallback(
 async (vendorId: string, planId: 'growth' | 'enterprise') => {
 if (!requireCapability(vendorId, 'manage_billing', 'subscribe via Stripe')) {
 return;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return;

 if (!stripeStatus.configured) {
 openStripeSampleCheckout(vendorId, planId);
 return;
 }

 setStripeBusy(true);
 try {
 const session = await createStripeCheckoutSession({
 planId,
 vendorId: vendor.id,
 vendorName: vendor.name,
 vendorEmail: vendor.contactEmail,
 });
 setPendingStripeCheckout({
 sessionId: session.sessionId,
 url: session.url,
 vendorId: vendor.id,
 planId,
 });
 showToast('Stripe Checkout ready. Click "Continue to Stripe Checkout" to complete payment.');
 } catch (err) {
 showToast(
 err instanceof Error
 ? err.message
 : 'Unable to start Stripe subscription checkout.'
 );
 } finally {
 setStripeBusy(false);
 }
 },
 [requireCapability, state.vendors, stripeStatus.configured, openStripeSampleCheckout, showToast]
 );

 const cancelVendorStripeSubscription = useCallback(
 async (vendorId: string) => {
 if (!requireCapability(vendorId, 'manage_billing', 'cancel Stripe subscription')) {
 return;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor?.stripeSubscriptionId) return;

 if (vendor.stripeSubscriptionId.startsWith('sub_sample_')) {
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? { ...v, stripeSubscriptionStatus: 'canceling' }
 : v
 ),
 }));
 showToast(
 'Sample Stripe subscription set to cancel at end of current billing period'
 );
 return;
 }

 setStripeBusy(true);
 try {
 await cancelStripeSubscription(vendor.id, vendor.stripeSubscriptionId);
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? { ...v, stripeSubscriptionStatus: 'canceling' }
 : v
 ),
 }));
 showToast('Stripe subscription set to cancel at end of current billing period');
 } catch (err) {
 showToast(
 err instanceof Error
 ? err.message
 : 'Unable to cancel Stripe subscription.'
 );
 } finally {
 setStripeBusy(false);
 }
 },
 [requireCapability, state.vendors, showToast]
 );

 const clearPendingStripeCheckout = useCallback(() => {
 setPendingStripeCheckout(null);
 }, []);

 useEffect(() => {
 let active = true;
 fetchStripeStatus().then((status) => {
 if (active) setStripeStatus(status);
 });

 const params = new URLSearchParams(window.location.search);
 const sessionId = params.get('stripe_session_id');
 const cancelled = params.get('stripe_cancelled');

 if (sessionId) {
 verifyAndApplyStripeSession(sessionId).finally(() => {
 const cleanUrl = `${window.location.pathname}${window.location.hash || '#/seller'}`;
 window.history.replaceState({}, '', cleanUrl);
 });
 } else if (cancelled) {
 setActiveViewState('seller_studio');
 setSellerTab('plans');
 showToast('Stripe checkout was cancelled. No charge was made.');
 const cleanUrl = `${window.location.pathname}${window.location.hash || '#/seller'}`;
 window.history.replaceState({}, '', cleanUrl);
 }

 return () => {
 active = false;
 };
 }, []);

 const createManualDispatch = useCallback(
 (input: CreateManualDispatchInput): boolean => {
 if (!requireCapability(input.vendorId, 'manage_dispatches', 'log rental dispatches')) {
 return false;
 }
 if (!input.renterName.trim() || !input.eventName.trim() || !input.venueAddress.trim()) {
 showToast('Enter client name, event/booking title, and venue address');
 return false;
 }
 const validItems = input.items.filter((i) => i.quantity > 0);
 if (validItems.length === 0) {
 showToast('Select at least one rental product with quantity greater than 0');
 return false;
 }
 if (input.collectionDate < input.setupDate) {
 showToast('Collection date cannot be earlier than setup date');
 return false;
 }

 const nowIso = new Date().toISOString();
 const id = `DSP-${new Date().getFullYear()}-${String(
 state.dispatches.length + 10
 ).padStart(2, '0')}-${Math.floor(10 + Math.random() * 89)}`;

 const record: RentalDispatch = {
 id,
 vendorId: input.vendorId,
 source: 'manual',
 renterName: input.renterName.trim(),
 renterPhone: input.renterPhone.trim() || 'Not provided',
 renterEmail: input.renterEmail?.trim() || undefined,
 eventName: input.eventName.trim(),
 venueAddress: input.venueAddress.trim(),
 setupDate: input.setupDate,
 setupTime: input.setupTime || '08:00',
 collectionDate: input.collectionDate,
 collectionTime: input.collectionTime || '10:00',
 quoteValueKes: Math.max(0, Number(input.quoteValueKes) || 0),
 items: validItems,
 status: input.status,
 assignedMemberName: input.assignedMemberName?.trim() || undefined,
 notes: input.notes?.trim() || undefined,
 createdAt: nowIso,
 updatedAt: nowIso,
 };

 setState((prev) => ({
 ...prev,
 dispatches: [record, ...prev.dispatches],
 }));
 setPreselectedDispatchProductId(null);
 showToast(`Logged rental dispatch ${record.id} for ${record.renterName}`);
 return true;
 },
 [requireCapability, state.dispatches.length, showToast]
 );

 const updateDispatchStatus = useCallback(
 (dispatchId: string, status: DispatchStatus) => {
 const target = state.dispatches.find((d) => d.id === dispatchId);
 if (!target) return;
 if (!requireCapability(target.vendorId, 'manage_dispatches', 'update dispatch status')) {
 return;
 }
 const nowIso = new Date().toISOString();
 setState((prev) => ({
 ...prev,
 dispatches: prev.dispatches.map((d) =>
 d.id === dispatchId ? { ...d, status, updatedAt: nowIso } : d
 ),
 }));
 const statusText: Record<DispatchStatus, string> = {
 scheduled: 'Scheduled Setup',
 out_on_site: 'Out on Site (Setup Complete)',
 collection_due: 'Collection Due',
 returned: 'Returned to Warehouse',
 };
 showToast(`${target.eventName} marked as ${statusText[status]}`);
 },
 [requireCapability, state.dispatches, showToast]
 );

 const deleteDispatch = useCallback(
 (dispatchId: string) => {
 const target = state.dispatches.find((d) => d.id === dispatchId);
 if (!target) return;
 if (!requireCapability(target.vendorId, 'manage_dispatches', 'remove dispatches')) {
 return;
 }
 setState((prev) => ({
 ...prev,
 dispatches: prev.dispatches.filter((d) => d.id !== dispatchId),
 }));
 showToast(`Removed dispatch ${dispatchId}`);
 },
 [requireCapability, state.dispatches, showToast]
 );

 const addOperationalReminder = useCallback(
 (input: {
 vendorId: string;
 title: string;
 dueDate: string;
 dueTime?: string;
 notes?: string;
 }): boolean => {
 if (!requireCapability(input.vendorId, 'manage_dispatches', 'create operational reminders')) {
 return false;
 }
 if (!input.title.trim() || !input.dueDate) {
 showToast('Enter a reminder title and due date');
 return false;
 }
 const reminder: OperationalReminder = {
 id: `REM-${Date.now()}`,
 vendorId: input.vendorId,
 title: input.title.trim(),
 dueDate: input.dueDate,
 dueTime: input.dueTime?.trim() || undefined,
 notes: input.notes?.trim() || undefined,
 completed: false,
 createdAt: new Date().toISOString(),
 };
 setState((prev) => ({
 ...prev,
 reminders: [reminder, ...prev.reminders],
 }));
 showToast('Added shop reminder to Alerts & Schedule');
 return true;
 },
 [requireCapability, showToast]
 );

 const completeOperationalReminder = useCallback(
 (reminderId: string) => {
 const target = state.reminders.find((r) => r.id === reminderId);
 if (!target) return;
 if (
 !requireCapability(
 target.vendorId,
 'manage_dispatches',
 'complete operational reminders'
 )
 ) {
 return;
 }
 setState((prev) => ({
 ...prev,
 reminders: prev.reminders.map((r) =>
 r.id === reminderId ? { ...r, completed: true } : r
 ),
 }));
 showToast('Reminder marked complete');
 },
 [requireCapability, state.reminders, showToast]
 );

  const snoozeOperationalAlert = useCallback(
    (alertId: string, days = 1) => {
      const prevEntry = state.alertStates[alertId];
      const snoozedUntil = addDaysIso(getLocalTodayIso(), Math.max(1, days));
      setState((prev) => ({
        ...prev,
        alertStates: {
          ...prev.alertStates,
          [alertId]: { ...prev.alertStates[alertId], snoozedUntil },
        },
      }));
      showToast(`Snoozed alert until ${snoozedUntil}`, {
        onUndo: () => {
          setState((prev) => {
            const nextStates = { ...prev.alertStates };
            if (prevEntry) nextStates[alertId] = prevEntry;
            else delete nextStates[alertId];
            return { ...prev, alertStates: nextStates };
          });
        },
      });
    },
    [state.alertStates, showToast]
  );

  const dismissOperationalAlert = useCallback(
    (alertId: string) => {
      const prevEntry = state.alertStates[alertId];
      setState((prev) => ({
        ...prev,
        alertStates: {
          ...prev.alertStates,
          [alertId]: { ...prev.alertStates[alertId], dismissed: true },
        },
      }));
      showToast('Alert dismissed', {
        onUndo: () => {
          setState((prev) => {
            const nextStates = { ...prev.alertStates };
            if (prevEntry) nextStates[alertId] = prevEntry;
            else delete nextStates[alertId];
            return { ...prev, alertStates: nextStates };
          });
        },
      });
    },
    [state.alertStates, showToast]
  );

 const setActiveTeamMember = useCallback(
 (vendorId: string, memberId: string) => {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return;
 const member = getVendorTeamMembers(vendor).find((m) => m.id === memberId);
 if (!member) return;
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId ? { ...v, activeMemberId: memberId } : v
 ),
 }));
 showToast(`Operating as ${member.name}`);
 },
 [state.vendors, showToast]
 );

 const addTeamMember = useCallback(
 (vendorId: string, input: AddTeamMemberInput): boolean => {
 if (!requireCapability(vendorId, 'manage_team', 'add team members')) {
 return false;
 }
 if (!input.name.trim() || !input.email.includes('@')) {
 showToast('Enter a valid team member name and email');
 return false;
 }
 const newMember = {
 id: `member-${Date.now()}`,
 name: input.name.trim(),
 email: input.email.trim(),
 phone: input.phone?.trim() || undefined,
 rolePreset: input.rolePreset,
 capabilities:
 input.rolePreset === 'owner'
 ? ([
 'approve_quotes',
 'manage_inventory',
 'manage_dispatches',
 'manage_team',
 'manage_billing',
 'edit_shop_kyc',
 ] as TeamCapability[])
 : [...input.capabilities],
 isActive: true,
 addedAt: new Date().toISOString(),
 };
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) => {
 if (v.id !== vendorId) return v;
 const existing = getVendorTeamMembers(v);
 return {
 ...v,
 teamMembers: [...existing, newMember],
 };
 }),
 }));
 showToast(`Added ${newMember.name} to team`);
 return true;
 },
 [requireCapability, showToast]
 );

 const updateTeamMemberCapabilities = useCallback(
 (
 vendorId: string,
 memberId: string,
 rolePreset: TeamRolePreset,
 capabilities: TeamCapability[]
 ): boolean => {
 if (!requireCapability(vendorId, 'manage_team', 'update member permissions')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const members = getVendorTeamMembers(vendor);
 const target = members.find((m) => m.id === memberId);
 if (!target) return false;

 if (target.rolePreset === 'owner' && !capabilities.includes('manage_team')) {
 showToast('Primary shop owner must retain Team Management capability');
 return false;
 }

 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) => {
 if (v.id !== vendorId) return v;
 const currentMembers = getVendorTeamMembers(v);
 return {
 ...v,
 teamMembers: currentMembers.map((m) =>
 m.id === memberId
 ? {
 ...m,
 rolePreset,
 capabilities:
 rolePreset === 'owner'
 ? ([
 'approve_quotes',
 'manage_inventory',
 'manage_dispatches',
 'manage_team',
 'manage_billing',
 'edit_shop_kyc',
 ] as TeamCapability[])
 : [...capabilities],
 }
 : m
 ),
 };
 }),
 }));
 showToast(`Updated permissions for ${target.name}`);
 return true;
 },
 [requireCapability, state.vendors, showToast]
 );

 const removeTeamMember = useCallback(
 (vendorId: string, memberId: string): boolean => {
 if (!requireCapability(vendorId, 'manage_team', 'remove team members')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const members = getVendorTeamMembers(vendor);
 const target = members.find((m) => m.id === memberId);
 if (!target) return false;
 if (target.rolePreset === 'owner' || members.length <= 1) {
 showToast('Cannot remove the primary shop owner');
 return false;
 }

 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) => {
 if (v.id !== vendorId) return v;
 const remaining = getVendorTeamMembers(v).filter(
 (m) => m.id !== memberId
 );
 return {
 ...v,
 teamMembers: remaining,
 activeMemberId:
 v.activeMemberId === memberId ? remaining[0]?.id : v.activeMemberId,
 };
 }),
 }));
 showToast(`Removed ${target.name} from team`);
 return true;
 },
 [requireCapability, state.vendors, showToast]
 );

 const acceptQuote = useCallback(
 (quoteId: string) => {
 const nowIso = new Date().toISOString();
 const targetQuote = state.quoteRequests.find((q) => q.id === quoteId);
 setState((prev) => {
 const nextQuotes = prev.quoteRequests.map((req) =>
 req.id === quoteId ? { ...req, status: 'accepted' as const, updatedAt: nowIso } : req
 );
 const alreadySynced = prev.dispatches.some((d) => d.quoteId === quoteId);
 let nextDispatches = prev.dispatches;

 if (targetQuote && !alreadySynced) {
 const totals = calculateSellerQuoteTotals(
 targetQuote.lineItems,
 targetQuote.sellerQuote
 );
 const syncedDispatch: RentalDispatch = {
 id: `DSP-${targetQuote.id}`,
 vendorId: targetQuote.vendorId,
 source: 'quote_sync',
 quoteId: targetQuote.id,
 renterName: targetQuote.renterName,
 renterPhone: targetQuote.renterPhone,
 renterEmail: targetQuote.renterEmail,
 eventName: targetQuote.eventContext.eventName,
 venueAddress: targetQuote.eventContext.venueAddress,
 setupDate: targetQuote.eventContext.startDate,
 setupTime: '08:30',
 collectionDate: targetQuote.eventContext.endDate,
 collectionTime: '10:30',
 quoteValueKes: totals.finalTotal,
 items: targetQuote.lineItems.map((li) => ({
 productId: li.productId,
 productName: li.productName,
 quantity: li.quantity,
 })),
 status: 'scheduled',
 notes: targetQuote.sellerQuote.sellerNotes || 'Auto-synced from accepted quotation.',
 createdAt: nowIso,
 updatedAt: nowIso,
 };
 nextDispatches = [syncedDispatch, ...prev.dispatches];
 }

 return {
 ...prev,
 quoteRequests: nextQuotes,
 dispatches: nextDispatches,
 };
 });
 showToast(
 `Booking confirmed for ${quoteId}. Supplier contacts unlocked & scheduled in Dispatches`
 );
 },
 [state.quoteRequests, showToast]
 );

  const requestQuoteRevision = useCallback(
    (quoteId: string, note: string, revisionMeta?: RevisionMeta) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        quoteRequests: prev.quoteRequests.map((req) =>
          req.id === quoteId
            ? {
                ...req,
                status: 'revision_requested',
                revisionNote: note,
                revisionMeta:
                  revisionMeta &&
                  (revisionMeta.requestedChanges ||
                    revisionMeta.targetBudgetKes ||
                    revisionMeta.referenceUrl)
                    ? revisionMeta
                    : req.revisionMeta,
                updatedAt: nowIso,
              }
            : req
        ),
      }));
      showToast(`Revision note sent for ${quoteId}`);
    },
    [showToast]
  );

 const declineQuote = useCallback(
 (quoteId: string) => {
 const nowIso = new Date().toISOString();
 setState((prev) => ({
 ...prev,
 quoteRequests: prev.quoteRequests.map((req) =>
 req.id === quoteId ? { ...req, status: 'declined', updatedAt: nowIso } : req
 ),
 }));
 showToast(`Declined quotation ${quoteId}`);
 },
 [showToast]
 );

 const setActiveVendorId = useCallback((id: string) => {
 setState((prev) => ({ ...prev, activeVendorId: id }));
 }, []);

 const resetDemoData = useCallback(() => {
 const fresh: PersistedState = {
 vendors: SEED_VENDORS,
 products: SEED_PRODUCTS,
 quoteBag: [
 { productId: 'prod-crossback-chair', quantity: 80, duration: 'weekend' },
 { productId: 'prod-oak-banquet-table', quantity: 8, duration: 'weekend' },
 ],
 eventContext: DEFAULT_EVENT_CONTEXT,
 quoteRequests: SEED_QUOTE_REQUESTS,
 dispatches: SEED_DISPATCHES,
 reminders: SEED_REMINDERS,
 alertStates: {},
 activeVendorId: SEED_VENDORS[0].id,
 };
 setState(fresh);
 setCatalogVendorFilter('all');
 setSelectedQuoteId(SEED_QUOTE_REQUESTS[0]?.id ?? null);
 showToast('Nairobi demo catalog, dispatches, team roles, and sample quotes restored');
 }, [showToast]);

  const value: MarketplaceContextValue = {
    vendors: state.vendors,
    products: state.products,
    quoteBag: state.quoteBag,
    wishlistIds,
    eventContext: state.eventContext,
    quoteRequests: state.quoteRequests,
    dispatches: state.dispatches,
    reminders: state.reminders,
    alertStates: state.alertStates,
    activeVendorAlertCount,
    preselectedDispatchProductId,
    setPreselectedDispatchProductId,
    openLogRentalForProduct,
    activeVendorId: state.activeVendorId,
    activeView,
    sellerTab,
    selectedProductId,
    selectedVendorProfileId,
    selectedQuoteId,
    editingProductId,
    exportingQuoteId,
    catalogVendorFilter,
    rentalDays,
    totalBagCount,
    toastMessage,
    toast,
    dismissToast,
    setActiveView,
    setSellerTab,
    setSelectedQuoteId,
    setActiveVendorId,
    setCatalogVendorFilter,
    openProductPage,
    openVendorProfile,
    openCatalogForVendor,
    openCatalogSearch,
    openQuoteBagPage,
    isQuoteBagOpen,
    openQuoteBagDrawer,
    closeQuoteBagDrawer,
    openQuoteExportPage,
    openProductEditor,
    showToast,
    toggleWishlist,
    clearWishlist,
    canActiveMember,
 updateEventContext,
 addToBag,
 updateBagQuantity,
 updateBagDuration,
 removeFromBag,
 clearBag,
 submitQuoteRequests,
 addProduct,
 updateProduct,
 deleteProduct,
 bulkUpdateProductsStatus,
 bulkDeleteProducts,
 saveSellerQuote,
 unlockQuoteRequest,
 createShop,
 approveDemoKyc,
 updateShopProfileAndTerms,
 updateVendorQuoteTemplate,
 switchVendorPlan,
 topUpVendorWallet,
 stripeStatus,
 stripeBusy,
 sampleCheckoutPlanId,
 pendingStripeCheckout,
 clearPendingStripeCheckout,
 openStripeSampleCheckout,
 completeSampleStripeSubscription,
 startStripeSubscriptionCheckout,
 verifyAndApplyStripeSession,
 cancelVendorStripeSubscription,
 createManualDispatch,
 updateDispatchStatus,
 deleteDispatch,
 addOperationalReminder,
 completeOperationalReminder,
 snoozeOperationalAlert,
 dismissOperationalAlert,
 setActiveTeamMember,
 addTeamMember,
 updateTeamMemberCapabilities,
 removeTeamMember,
 acceptQuote,
 requestQuoteRevision,
 declineQuote,
 resetDemoData,
 theme,
 toggleTheme,
 };

 return (
 <MarketplaceContext.Provider value={value}>
 {children}
 </MarketplaceContext.Provider>
 );
};

export function useMarketplace(): MarketplaceContextValue {
 const ctx = useContext(MarketplaceContext);
 if (!ctx) {
 throw new Error('useMarketplace must be used inside MarketplaceProvider');
 }
 return ctx;
}
