import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpDown,
  Calendar,
  Check,
  ChevronDown,
  Heart,
  HelpCircle,
  Layers,
  MapPin,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { PRODUCT_CATEGORIES } from '../data/seedData';
import { ProductCategory, RentalDuration } from '../types/rental';
import {
  formatCurrency,
  formatDateShort,
  getAvailableStockForDates,
  getDurationMeta,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';
import { StatusBadge } from './StatusBadge';
import { useFocusTrap } from '../utils/focusTrap';
import { matchesSearchTerm } from '../utils/searchTerms';

const CITY_OPTIONS = [
  'Nairobi',
  'Mombasa',
  'Kisumu',
  'Nakuru',
  'Eldoret',
  'Thika',
  'Nanyuki',
];

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'stock_desc';

function readCatalogHashParams(): URLSearchParams {
  const hash = window.location.hash || '';
  const qIndex = hash.indexOf('?');
  if (qIndex === -1) return new URLSearchParams();
  return new URLSearchParams(hash.slice(qIndex + 1));
}

function isValidCategory(val: string | null): val is 'All' | ProductCategory {
  if (!val) return false;
  if (val === 'All') return true;
  return (PRODUCT_CATEGORIES as readonly string[]).includes(val);
}

function isValidSort(val: string | null): val is SortOption {
  return (
    val === 'featured' ||
    val === 'price_asc' ||
    val === 'price_desc' ||
    val === 'stock_desc'
  );
}

export const CatalogView: React.FC = () => {
  const {
    vendors,
    products,
    quoteBag,
    wishlistIds,
    quoteRequests,
    eventContext,
    rentalDays,
    activeView,
    catalogVendorFilter,
    setCatalogVendorFilter,
    updateEventContext,
    toggleWishlist,
    clearWishlist,
    addToBag,
    setActiveView,
    openProductPage,
    openProductEditor,
    openVendorProfile,
    openQuoteBagDrawer,
    showToast,
  } = useMarketplace();

  const initialParams = useMemo(() => readCatalogHashParams(), []);

  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>(() => {
    const cat = initialParams.get('cat');
    return isValidCategory(cat) ? cat : 'All';
  });
  const [searchQuery, setSearchQuery] = useState(() => initialParams.get('q') ?? '');
  const [minPriceInput, setMinPriceInput] = useState(
    () => initialParams.get('min') ?? ''
  );
  const [maxPriceInput, setMaxPriceInput] = useState(
    () => initialParams.get('max') ?? ''
  );
  const [sortBy, setSortBy] = useState<SortOption>(() => {
    const s = initialParams.get('sort');
    return isValidSort(s) ? s : 'featured';
  });
  const [onlyAvailable, setOnlyAvailable] = useState(
    () => initialParams.get('avail') === '1'
  );
  const [onlySaved, setOnlySaved] = useState(
    () => initialParams.get('saved') === '1'
  );
  const [selectedCity, setSelectedCity] = useState(
    () => initialParams.get('city') ?? ''
  );
  const [detectedCity, setDetectedCity] = useState<string>('');

  const [isPricePopoverOpen, setIsPricePopoverOpen] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [compareDuration, setCompareDuration] = useState<RentalDuration>('1-day');
  const [compareDiffOnly, setCompareDiffOnly] = useState(false);
  const [liveStatusMessage, setLiveStatusMessage] = useState('');
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const [recentlyViewedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('atelier_recently_viewed') || '[]');
    } catch {
      return [];
    }
  });

  const compareCloseRef = useRef<HTMLButtonElement>(null);
  const compareDialogRef = useRef<HTMLDivElement>(null);
  const compareReturnFocusRef = useRef<HTMLElement | null>(null);
  const pricePopoverRef = useRef<HTMLDivElement>(null);
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const filtersDrawerRef = useRef<HTMLDivElement>(null);
  const isHydratingFromHashRef = useRef(false);

  // Sync ?vendor= on initial mount if present
  useEffect(() => {
    const vendorParam = initialParams.get('vendor');
    if (vendorParam && vendors.some((v) => v.id === vendorParam)) {
      setCatalogVendorFilter(vendorParam);
    }
  }, []);

  // Listen to external hash changes (e.g. clicking Saved button in TopBar)
  useEffect(() => {
    const onHashChange = () => {
      if (!window.location.hash.startsWith('#/catalog')) return;
      const params = readCatalogHashParams();
      isHydratingFromHashRef.current = true;

      const cat = params.get('cat');
      setSelectedCategory(isValidCategory(cat) ? cat : 'All');
      setSearchQuery(params.get('q') ?? '');
      setMinPriceInput(params.get('min') ?? '');
      setMaxPriceInput(params.get('max') ?? '');
      const s = params.get('sort');
      setSortBy(isValidSort(s) ? s : 'featured');
      setOnlyAvailable(params.get('avail') === '1');
      setOnlySaved(params.get('saved') === '1');
      setSelectedCity(params.get('city') ?? '');
      const vendorParam = params.get('vendor');
      if (vendorParam) {
        setCatalogVendorFilter(vendorParam);
      } else if (params.toString() !== '') {
        setCatalogVendorFilter('all');
      }

      window.setTimeout(() => {
        isHydratingFromHashRef.current = false;
      }, 0);
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [setCatalogVendorFilter]);

  // Write filter state back to URL hash query params
  useEffect(() => {
    if (activeView !== 'catalog' || isHydratingFromHashRef.current) return;
    const params = new URLSearchParams();
    if (selectedCategory !== 'All') params.set('cat', selectedCategory);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (catalogVendorFilter !== 'all') params.set('vendor', catalogVendorFilter);
    if (selectedCity) params.set('city', selectedCity);
    if (onlySaved) params.set('saved', '1');
    if (minPriceInput.trim()) params.set('min', minPriceInput.trim());
    if (maxPriceInput.trim()) params.set('max', maxPriceInput.trim());
    if (onlyAvailable) params.set('avail', '1');
    if (sortBy !== 'featured') params.set('sort', sortBy);

    const qs = params.toString();
    const targetHash = `#/catalog${qs ? `?${qs}` : ''}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }, [
    activeView,
    selectedCategory,
    searchQuery,
    catalogVendorFilter,
    selectedCity,
    onlySaved,
    minPriceInput,
    maxPriceInput,
    onlyAvailable,
    sortBy,
  ]);

  const bagTotal = useMemo(() => {
    return quoteBag.reduce((acc, item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return acc;
      const price = getProductDurationPrice(product, item.duration);
      return acc + price * item.quantity;
    }, 0);
  }, [quoteBag, products]);

  useEffect(() => {
    const t = window.setTimeout(() => setIsInitialLoading(false), 180);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeFilters = useCallback(() => setIsFiltersOpen(false), []);
  useFocusTrap(isFiltersOpen, filtersDrawerRef, closeFilters, filtersButtonRef);

  useEffect(() => {
    if (!isPricePopoverOpen) return;
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (pricePopoverRef.current && !pricePopoverRef.current.contains(event.target as Node)) {
        setIsPricePopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isPricePopoverOpen]);

  // Suggest nearest city without silently overriding All Locations
  useEffect(() => {
    let cancelled = false;
    if (!navigator.geolocation) {
      setDetectedCity('Nairobi');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (cancelled) return;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&zoom=10`
          );
          const data = await res.json();
          const city =
            data?.address?.city ||
            data?.address?.town ||
            data?.address?.county ||
            'Nairobi';
          if (!cancelled) setDetectedCity(city);
        } catch {
          if (!cancelled) setDetectedCity('Nairobi');
        }
      },
      () => {
        if (!cancelled) setDetectedCity('Nairobi');
      },
      { timeout: 4000 }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const bagItemMap = useMemo(() => {
    const map = new Map<string, (typeof quoteBag)[number]>();
    for (const item of quoteBag) map.set(item.productId, item);
    return map;
  }, [quoteBag]);

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

  const defaultDuration: RentalDuration =
    rentalDays >= 7 ? 'weekly' : rentalDays >= 3 ? 'weekend' : '1-day';

  useEffect(() => {
    setCompareDuration(defaultDuration);
  }, [defaultDuration]);

  const vendorMap = useMemo(() => {
    const map = new Map<string, (typeof vendors)[number]>();
    for (const v of vendors) map.set(v.id, v);
    return map;
  }, [vendors]);

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive),
    [products]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<'All' | ProductCategory, number>();
    counts.set('All', activeProducts.length);
    for (const cat of PRODUCT_CATEGORIES) counts.set(cat, 0);
    for (const p of activeProducts) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return counts;
  }, [activeProducts]);

  const vendorCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of activeProducts) {
      counts.set(p.vendorId, (counts.get(p.vendorId) ?? 0) + 1);
    }
    return counts;
  }, [activeProducts]);

  const compareProducts = useMemo(
    () =>
      compareIds
        .map((id) => activeProducts.find((p) => p.id === id))
        .filter((p): p is (typeof activeProducts)[number] => Boolean(p)),
    [compareIds, activeProducts]
  );

  const closeCompare = useCallback(() => setIsCompareOpen(false), []);
  useFocusTrap(isCompareOpen, compareDialogRef, closeCompare, compareReturnFocusRef);

  const parsedMinPrice = useMemo(() => {
    if (minPriceInput.trim() === '') return null;
    const val = Number(minPriceInput);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }, [minPriceInput]);

  const parsedMaxPrice = useMemo(() => {
    if (maxPriceInput.trim() === '') return null;
    const val = Number(maxPriceInput);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }, [maxPriceInput]);

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    catalogVendorFilter !== 'all' ||
    selectedCity !== '' ||
    onlySaved ||
    searchQuery.trim() !== '' ||
    parsedMinPrice !== null ||
    parsedMaxPrice !== null ||
    onlyAvailable ||
    sortBy !== 'featured';

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setCatalogVendorFilter('all');
    setSelectedCity('');
    setOnlySaved(false);
    setSearchQuery('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setOnlyAvailable(false);
    setSortBy('featured');
    setIsPricePopoverOpen(false);
  };

  const activeFilterChips = useMemo(() => {
    const chips: { id: string; label: string; clear: () => void }[] = [];
    if (onlySaved) {
      chips.push({
        id: 'saved',
        label: 'Saved Shortlist',
        clear: () => setOnlySaved(false),
      });
    }
    if (selectedCategory !== 'All') {
      chips.push({
        id: 'category',
        label: selectedCategory,
        clear: () => setSelectedCategory('All'),
      });
    }
    if (catalogVendorFilter !== 'all') {
      chips.push({
        id: 'vendor',
        label: vendorMap.get(catalogVendorFilter)?.name ?? 'Supplier',
        clear: () => setCatalogVendorFilter('all'),
      });
    }
    if (selectedCity) {
      chips.push({
        id: 'city',
        label: `City: ${selectedCity}`,
        clear: () => setSelectedCity(''),
      });
    }
    if (searchQuery.trim()) {
      chips.push({
        id: 'search',
        label: `"${searchQuery.trim()}"`,
        clear: () => setSearchQuery(''),
      });
    }
    if (onlyAvailable) {
      chips.push({
        id: 'available',
        label: 'In Stock Only',
        clear: () => setOnlyAvailable(false),
      });
    }
    if (parsedMinPrice !== null || parsedMaxPrice !== null) {
      chips.push({
        id: 'price',
        label: `KES ${parsedMinPrice ?? '0'} – ${parsedMaxPrice ?? 'Any'} / ${getDurationMeta(defaultDuration).unitLabel}`,
        clear: () => {
          setMinPriceInput('');
          setMaxPriceInput('');
        },
      });
    }
    if (sortBy !== 'featured') {
      chips.push({
        id: 'sort',
        label:
          sortBy === 'price_asc'
            ? 'Sort: Price Low-High'
            : sortBy === 'price_desc'
              ? 'Sort: Price High-Low'
              : 'Sort: High Stock',
        clear: () => setSortBy('featured'),
      });
    }
    return chips;
  }, [
    onlySaved,
    selectedCategory,
    catalogVendorFilter,
    selectedCity,
    searchQuery,
    onlyAvailable,
    parsedMinPrice,
    parsedMaxPrice,
    defaultDuration,
    sortBy,
    vendorMap,
    setCatalogVendorFilter,
  ]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const getActivePrice = (p: (typeof activeProducts)[number]) => {
      const dur = bagItemMap.get(p.id)?.duration ?? defaultDuration;
      return getProductDurationPrice(p, dur);
    };

    const list = activeProducts.filter((p) => {
      if (onlySaved && !wishlistSet.has(p.id)) return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (catalogVendorFilter !== 'all' && p.vendorId !== catalogVendorFilter) return false;
      if (selectedCity) {
        const city = vendorMap.get(p.vendorId)?.city.toLowerCase() ?? '';
        if (!city.includes(selectedCity.toLowerCase())) return false;
      }
      if (parsedMinPrice !== null || parsedMaxPrice !== null) {
        const activePrice = getActivePrice(p);
        if (parsedMinPrice !== null && activePrice < parsedMinPrice) return false;
        if (parsedMaxPrice !== null && activePrice > parsedMaxPrice) return false;
      }
      if (onlyAvailable) {
        const avail = getAvailableStockForDates(
          p,
          eventContext.startDate,
          eventContext.endDate,
          quoteRequests
        );
        if (avail <= 0) return false;
      }
      if (q) {
        const vendorName = vendorMap.get(p.vendorId)?.name.toLowerCase() ?? '';
        const vendorCity = vendorMap.get(p.vendorId)?.city.toLowerCase() ?? '';
        const haystack = [
          p.name,
          p.category,
          p.material,
          p.dimensions,
          p.description,
          vendorName,
          vendorCity,
          'supplier',
        ].join(' ');
        if (!matchesSearchTerm(haystack, q)) return false;
      }
      return true;
    });

    if (sortBy === 'featured') return list;

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return getActivePrice(a) - getActivePrice(b);
      if (sortBy === 'price_desc') return getActivePrice(b) - getActivePrice(a);
      if (sortBy === 'stock_desc') {
        const availA = getAvailableStockForDates(
          a,
          eventContext.startDate,
          eventContext.endDate,
          quoteRequests
        );
        const availB = getAvailableStockForDates(
          b,
          eventContext.startDate,
          eventContext.endDate,
          quoteRequests
        );
        return availB - availA;
      }
      return 0;
    });
  }, [
    activeProducts,
    onlySaved,
    wishlistSet,
    selectedCategory,
    catalogVendorFilter,
    selectedCity,
    parsedMinPrice,
    parsedMaxPrice,
    onlyAvailable,
    searchQuery,
    sortBy,
    vendorMap,
    bagItemMap,
    defaultDuration,
    eventContext.startDate,
    eventContext.endDate,
    quoteRequests,
  ]);

  const savedProducts = useMemo(
    () => activeProducts.filter((p) => wishlistSet.has(p.id)),
    [activeProducts, wishlistSet]
  );

  const handleAddAllSavedToBag = () => {
    let added = 0;
    for (const product of savedProducts) {
      const avail = getAvailableStockForDates(
        product,
        eventContext.startDate,
        eventContext.endDate,
        quoteRequests
      );
      if (avail <= 0) continue;
      const dur = bagItemMap.get(product.id)?.duration ?? defaultDuration;
      const qty = Math.min(avail, Math.max(1, product.minOrderQty || 1));
      addToBag(product.id, qty, dur);
      added += 1;
    }
    if (added > 0) {
      showToast(`Added ${added} saved ${added === 1 ? 'item' : 'items'} to Quote Bag`);
      openQuoteBagDrawer();
    } else {
      showToast('No saved items have available stock for these event dates');
    }
  };

  const compareRows = useMemo(() => {
    const durMeta = getDurationMeta(compareDuration);
    const rows = [
      {
        id: 'price',
        label: `Rate (${durMeta.label})`,
        comparableKey: (p: (typeof compareProducts)[number]) =>
          String(getProductDurationPrice(p, compareDuration)),
        render: (p: (typeof compareProducts)[number]) => (
          <span className="font-mono font-bold tabular-nums text-[#0F766E] dark:text-[#2DD4BF]">
            {formatCurrency(getProductDurationPrice(p, compareDuration))} / {durMeta.unitLabel}
          </span>
        ),
      },
      {
        id: 'available',
        label: 'Available for dates',
        comparableKey: (p: (typeof compareProducts)[number]) =>
          String(
            getAvailableStockForDates(
              p,
              eventContext.startDate,
              eventContext.endDate,
              quoteRequests
            )
          ),
        render: (p: (typeof compareProducts)[number]) => {
          const avail = getAvailableStockForDates(
            p,
            eventContext.startDate,
            eventContext.endDate,
            quoteRequests
          );
          return (
            <span
              className={`font-mono tabular-nums font-semibold ${
                avail === 0
                  ? 'text-[#B91C1C] dark:text-[#F87171]'
                  : 'text-[#115E59] dark:text-[#2DD4BF]'
              }`}
            >
              {avail} of {p.stockQty} units
            </span>
          );
        },
      },
      {
        id: 'dimensions',
        label: 'Dimensions',
        comparableKey: (p: (typeof compareProducts)[number]) => p.dimensions,
        render: (p: (typeof compareProducts)[number]) => (
          <span className="text-[#0F172A] dark:text-[#F8FAFC]">{p.dimensions}</span>
        ),
      },
      {
        id: 'material',
        label: 'Material',
        comparableKey: (p: (typeof compareProducts)[number]) => p.material,
        render: (p: (typeof compareProducts)[number]) => (
          <span className="text-[#0F172A] dark:text-[#F8FAFC]">{p.material}</span>
        ),
      },
      {
        id: 'supplier',
        label: 'Supplier',
        comparableKey: (p: (typeof compareProducts)[number]) =>
          vendorMap.get(p.vendorId)?.name ?? '',
        render: (p: (typeof compareProducts)[number]) => {
          const v = vendorMap.get(p.vendorId);
          return v ? (
            <button
              type="button"
              onClick={() => {
                setIsCompareOpen(false);
                openVendorProfile(v.id);
              }}
              className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer text-left"
            >
              {v.name} ({v.city})
            </button>
          ) : (
            <span className="text-[#475569] dark:text-[#94A3B8]">Partner Supplier</span>
          );
        },
      },
      {
        id: 'category',
        label: 'Category',
        comparableKey: (p: (typeof compareProducts)[number]) => p.category,
        render: (p: (typeof compareProducts)[number]) => (
          <span className="text-[#0F172A] dark:text-[#F8FAFC]">{p.category}</span>
        ),
      },
      {
        id: 'minOrder',
        label: 'Minimum order',
        comparableKey: (p: (typeof compareProducts)[number]) => String(p.minOrderQty),
        render: (p: (typeof compareProducts)[number]) => (
          <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {p.minOrderQty} {p.minOrderQty === 1 ? 'unit' : 'units'}
          </span>
        ),
      },
    ];

    if (!compareDiffOnly || compareProducts.length < 2) return rows;
    return rows.filter((row) => {
      const vals = new Set(compareProducts.map((p) => row.comparableKey(p)));
      return vals.size > 1;
    });
  }, [
    compareDuration,
    compareDiffOnly,
    compareProducts,
    eventContext.startDate,
    eventContext.endDate,
    quoteRequests,
    vendorMap,
    openVendorProfile,
  ]);

  return (
    <div id="rental-catalog-grid" className="w-full pb-20 lg:pb-12">
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5 pb-10">
        <p className="sr-only" role="status" aria-live="polite">
          {liveStatusMessage ||
            (isInitialLoading
              ? 'Loading rentals'
              : `${filteredProducts.length} rentals found${
                  selectedCity ? ` in ${selectedCity}` : ''
                }`)}
        </p>

        {/* Slim Marketplace Header Line */}
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {selectedCity ? `Event Rentals in ${selectedCity}` : 'Event Rentals'}
          </h1>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
            {filteredProducts.length} / {activeProducts.length} listings · {rentalDays}d ({getDurationMeta(defaultDuration).label}) ·{' '}
            {vendors.length} suppliers
          </p>
        </div>

        {/* Single Compact Unified Toolbar */}
        <div className="lg:sticky lg:top-[72px] z-30 mb-5 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-2.5 py-2">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-1.5">
            {/* Search Input */}
            <div className="flex min-w-0 flex-1 items-center gap-2 px-1.5">
              <Search
                className="h-4 w-4 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Search catalog"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search equipment, suppliers..."
                className="h-9 min-w-0 flex-1 bg-transparent text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="shrink-0 rounded-[var(--ap-radius-md,8px)] p-1 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white cursor-pointer transition-colors"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                  /
                </kbd>
              )}
            </div>

            <div className="hidden lg:block h-5 w-px shrink-0 bg-[#E2E8F0] dark:bg-[#1F2937]" />

            {/* Compact Controls Cluster */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-2 lg:border-t-0 lg:pt-0 lg:flex-nowrap shrink-0">
              {/* Category Selector */}
              <div className="relative flex items-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2.5 h-8 focus-within:border-[#0F766E]">
                <Layers
                  className="h-3.5 w-3.5 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]"
                  aria-hidden="true"
                />
                <select
                  aria-label="Filter equipment categories"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value as 'All' | ProductCategory);
                    setOnlySaved(false);
                  }}
                  className="h-full appearance-none bg-transparent pl-1.5 pr-5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none cursor-pointer"
                >
                  {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? 'All Rentals' : cat} ({categoryCounts.get(cat) ?? 0})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 h-3 w-3 text-[#64748B] dark:text-[#94A3B8]"
                  aria-hidden="true"
                />
              </div>

              {/* Saved Shortlist Toggle */}
              <button
                type="button"
                aria-pressed={onlySaved}
                onClick={() => setOnlySaved((v) => !v)}
                className={`inline-flex h-8 items-center gap-1 rounded-[var(--ap-radius-lg,10px)] border px-2.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  onlySaved
                    ? 'bg-[#DC2626] border-[#DC2626] text-white'
                    : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#DC2626] hover:text-[#B91C1C] dark:hover:text-[#F87171]'
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    onlySaved
                      ? 'fill-current'
                      : wishlistIds.length > 0
                        ? 'fill-[#DC2626] text-[#DC2626]'
                        : ''
                  }`}
                  aria-hidden="true"
                />
                <span>Saved</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    onlySaved ? 'text-white/90' : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {wishlistIds.length}
                </span>
              </button>

              {/* Inline Event Load-In & Pickup Dates */}
              <div className="flex items-center gap-1 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2 h-8 focus-within:border-[#0F766E]">
                <Calendar
                  className="h-3.5 w-3.5 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]"
                  aria-hidden="true"
                />
                <input
                  type="date"
                  aria-label="Event load-in date"
                  title="Load-In Date"
                  value={eventContext.startDate}
                  onChange={(e) =>
                    updateEventContext({ startDate: e.target.value })
                  }
                  className="w-[104px] bg-transparent font-mono text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:outline-none cursor-pointer"
                />
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true">
                  –
                </span>
                <input
                  type="date"
                  aria-label="Event pickup date"
                  title="Pickup Date"
                  min={eventContext.startDate}
                  value={eventContext.endDate}
                  onChange={(e) =>
                    updateEventContext({ endDate: e.target.value })
                  }
                  className="w-[104px] bg-transparent font-mono text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:outline-none cursor-pointer"
                />
              </div>

              {/* Inline Guest Count */}
              <label className="flex items-center gap-1 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2 h-8 text-xs focus-within:border-[#0F766E]">
                <Users className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" aria-hidden="true" />
                <input
                  type="number"
                  min={10}
                  max={5000}
                  step={10}
                  aria-label="Expected guest count"
                  title="Expected Guest Count"
                  value={eventContext.guestCount}
                  onChange={(e) =>
                    updateEventContext({
                      guestCount: Math.max(1, Number(e.target.value) || 50),
                    })
                  }
                  className="w-11 bg-transparent text-right font-mono text-[11px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:outline-none"
                />
                <span className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  guests
                </span>
              </label>

              {/* More Filters Drawer Toggle */}
              <button
                ref={filtersButtonRef}
                type="button"
                onClick={() => setIsFiltersOpen((v) => !v)}
                aria-expanded={isFiltersOpen}
                aria-controls="catalog-filters-drawer"
                className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] border px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isFiltersOpen || hasActiveFilters
                    ? 'border-[#0F766E] bg-[#0F766E] text-white dark:border-[#14B8A6] dark:bg-[#14B8A6] dark:text-[#090D16]'
                    : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/50'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filters</span>
                {activeFilterChips.length > 0 && (
                  <span className="font-mono text-[10px] tabular-nums opacity-85">
                    ({activeFilterChips.length})
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Saved Shortlist Action Bar when Saved Filter is Active */}
        {onlySaved && (
          <div className="mb-5 flex flex-col gap-3 rounded-[var(--ap-radius-xl,12px)] border border-[#DC2626]/35 bg-[#FEF2F2] dark:bg-[#450A0A]/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Saved ({savedProducts.length}{' '}
              {savedProducts.length === 1 ? 'item' : 'items'})
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {savedProducts.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleAddAllSavedToBag}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] bg-[#0F766E] px-3.5 text-xs font-semibold text-white hover:bg-[#115E59] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    Add All to Quote Bag
                  </button>
                  <button
                    type="button"
                    onClick={clearWishlist}
                    className="inline-flex min-h-[44px] items-center rounded-[var(--ap-radius-lg,10px)] border border-[#DC2626]/40 bg-white dark:bg-[#111827] px-3 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/60 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Clear
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setOnlySaved(false)}
                className="inline-flex h-8 items-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-3 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Show All
              </button>
            </div>
          </div>
        )}

        {/* Collapsible Filters Drawer */}
        {isFiltersOpen && (
          <div
            ref={filtersDrawerRef}
            tabIndex={-1}
            id="catalog-filters-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="catalog-filters-title"
            className="mb-6 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8F0] dark:border-[#1F2937]">
              <h2
                id="catalog-filters-title"
                className="text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Refine Catalog
              </h2>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-xs text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer font-semibold"
                  >
                    Reset filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFiltersOpen(false)}
                  aria-label="Close filters"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <select
                  aria-label="Filter by location"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="h-9 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] pl-8 pr-8 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 focus:border-[#0F766E] focus:outline-none transition-colors cursor-pointer appearance-none"
                >
                  <option value="">All Locations</option>
                  {CITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <MapPin className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
              </div>

              {detectedCity && selectedCity !== detectedCity && (
                <button
                  type="button"
                  onClick={() => setSelectedCity(detectedCity)}
                  className="inline-flex h-9 items-center gap-1 rounded-[var(--ap-radius-lg,10px)] border border-dashed border-[#0F766E]/40 bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-3 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#0F766E]/12 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  Near {detectedCity}
                </button>
              )}

              <div className="relative">
                <select
                  aria-label="Sort furnishings"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] pl-3.5 pr-8 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 focus:border-[#0F766E] focus:outline-none transition-colors cursor-pointer appearance-none"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="stock_desc">Availability: High Stock</option>
                </select>
                <ArrowUpDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#64748B] dark:text-[#94A3B8]" />
              </div>

              <div className="relative">
                <select
                  aria-label="Filter by rental supplier"
                  value={catalogVendorFilter}
                  onChange={(e) => setCatalogVendorFilter(e.target.value)}
                  className="h-9 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] pl-3.5 pr-8 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 focus:border-[#0F766E] focus:outline-none transition-colors cursor-pointer appearance-none"
                >
                  <option value="all">All Rental Houses</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({vendorCounts.get(v.id) ?? 0})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
              </div>

              <button
                type="button"
                aria-pressed={onlyAvailable}
                onClick={() => setOnlyAvailable((v) => !v)}
                className={`inline-flex items-center gap-1.5 h-9 rounded-[var(--ap-radius-lg,10px)] border px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  onlyAvailable
                    ? 'border-[#0F766E] bg-[#F0FDFA] text-[#115E59] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                    : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:border-[#0F766E]/50'
                }`}
              >
                <Check
                  className={`h-3.5 w-3.5 ${
                    onlyAvailable ? 'text-[#0F766E] dark:text-[#2DD4BF]' : 'text-[#64748B]'
                  }`}
                  aria-hidden="true"
                />
                <span>In Stock Only</span>
              </button>

              <div className="relative" ref={pricePopoverRef}>
                <button
                  type="button"
                  onClick={() => setIsPricePopoverOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 h-9 rounded-[var(--ap-radius-lg,10px)] border px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    parsedMinPrice !== null || parsedMaxPrice !== null
                      ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                      : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:border-[#0F766E]/40'
                  }`}
                >
                  <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {parsedMinPrice !== null || parsedMaxPrice !== null
                      ? `${parsedMinPrice ? `> ${parsedMinPrice}` : ''} ${
                          parsedMaxPrice ? `< ${parsedMaxPrice}` : ''
                        } / ${getDurationMeta(defaultDuration).unitLabel}`
                      : 'Price'}
                  </span>
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </button>

                {isPricePopoverOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-4 shadow-xl z-30">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0] dark:border-[#1F2937]">
                      <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Price Filter (KES)
                      </span>
                      {(minPriceInput || maxPriceInput) && (
                        <button
                          type="button"
                          onClick={() => {
                            setMinPriceInput('');
                            setMaxPriceInput('');
                          }}
                          className="text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                        Min (KES)
                        <input
                          type="number"
                          step={500}
                          value={minPriceInput}
                          onChange={(e) => setMinPriceInput(e.target.value)}
                          placeholder="0"
                          className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:border-[#0F766E] focus:outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                        Max (KES)
                        <input
                          type="number"
                          step={500}
                          value={maxPriceInput}
                          onChange={(e) => setMaxPriceInput(e.target.value)}
                          placeholder="50,000+"
                          className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:border-[#0F766E] focus:outline-none"
                        />
                      </label>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMinPriceInput('');
                          setMaxPriceInput('5000');
                        }}
                        className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] cursor-pointer"
                      >
                        &lt; 5k
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMinPriceInput('5000');
                          setMaxPriceInput('20000');
                        }}
                        className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] cursor-pointer"
                      >
                        5k – 20k
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMinPriceInput('20000');
                          setMaxPriceInput('');
                        }}
                        className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] cursor-pointer"
                      >
                        20k+
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsPricePopoverOpen(false)}
                      className="mt-3.5 w-full rounded-[var(--ap-radius-lg,10px)] bg-[#0F766E] py-2 text-xs font-semibold text-white hover:bg-[#115E59] transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Active Filters Summary Bar */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs mb-3">
            <span className="text-[#64748B] dark:text-[#94A3B8] text-[11px] font-semibold mr-1">
              Filtered:
            </span>
            {activeFilterChips.map((chip) => (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1F2937] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {chip.label}
                <button
                  type="button"
                  aria-label={`Remove ${chip.label} filter`}
                  onClick={chip.clear}
                  className="text-[#64748B] dark:text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] ml-1 tabular-nums">
              ({filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'})
            </span>
          </div>
        )}

        <div id="catalog-results-anchor" />
        <h2 className="sr-only">Rental listings</h2>

        {/* Product Grid */}
        {isInitialLoading ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827]"
              >
                <div className="aspect-[4/3] w-full animate-pulse bg-[#E2E8F0] dark:bg-[#1F2937]" />
                <div className="space-y-2.5 p-4">
                  <div className="h-3 w-1/2 animate-pulse rounded bg-[#E2E8F0] dark:bg-[#1F2937]" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-[#E2E8F0] dark:bg-[#1F2937]" />
                  <div className="h-8 animate-pulse rounded-[var(--ap-radius-lg,10px)] bg-[#E2E8F0] dark:bg-[#1F2937]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="mt-6 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-10 text-center">
            <svg
              className="mx-auto h-14 w-24 text-[#0F766E]/45 dark:text-[#2DD4BF]/45"
              viewBox="0 0 120 60"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M10 50 L60 12 L110 50" />
              <line x1="60" y1="12" x2="60" y2="50" />
              <line x1="10" y1="50" x2="110" y2="50" strokeDasharray="3 3" />
            </svg>
            <p className="mt-3 text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {onlySaved && wishlistIds.length === 0
                ? 'Your saved list is empty'
                : activeProducts.length === 0 && !onlySaved
                  ? 'No equipment listed yet'
                  : searchQuery.trim()
                    ? `No matches for "${searchQuery.trim()}"`
                    : 'No matching rentals'}
            </p>
            {onlySaved && wishlistIds.length === 0 && (
              <p className="mt-2 text-xs text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
                Tap the heart on any item to save it.
              </p>
            )}
            {activeProducts.length === 0 && !onlySaved && (
              <p className="mt-2 text-xs text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
                Suppliers can publish verified inventory from Seller Studio.
              </p>
            )}

            {activeFilterChips.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {activeFilterChips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={chip.clear}
                    className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#DC2626] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <span>Remove {chip.label}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {activeProducts.length === 0 && !onlySaved ? (
                <>
                  <button
                    type="button"
                    onClick={() => openProductEditor(null)}
                    className="rounded-[var(--ap-radius-lg,10px)] bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#115E59] transition-colors cursor-pointer"
                  >
                    List Equipment
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('seller_studio')}
                    className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-5 py-2.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] transition-colors cursor-pointer"
                  >
                    Open Seller Studio
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="rounded-[var(--ap-radius-lg,10px)] bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#115E59] transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const vendor = vendorMap.get(product.vendorId);
              const available = getAvailableStockForDates(
                product,
                eventContext.startDate,
                eventContext.endDate,
                quoteRequests
              );
              const activeDuration = bagItemMap.get(product.id)?.duration ?? defaultDuration;
              const durationMeta = getDurationMeta(activeDuration);
              const durationPrice = getProductDurationPrice(product, activeDuration);
              const inBag = bagItemMap.get(product.id);
              const isSaved = wishlistSet.has(product.id);
              const isCompared = compareIds.includes(product.id);
              const minQty = Math.max(1, product.minOrderQty || 1);
              const quickAddQty = available > 0 ? Math.min(available, minQty) : minQty;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0F766E]/60"
                >
                  {/* Photo Stage */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16]">
                    <button
                      type="button"
                      onClick={() => openProductPage(product.id)}
                      aria-label={`View ${product.name}`}
                      className="block h-full w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F766E]"
                    >
                      <ProductVisual
                        imageUrl={product.imageUrl}
                        visualPreset={product.visualPreset}
                        name={product.name}
                        category={product.category}
                        dimensions={product.dimensions}
                        className="h-full w-full"
                        fit="contain"
                      />
                    </button>

                    {/* Status Badge (Only critical or New) */}
                    <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {available === 0 ? (
                        <StatusBadge
                          status="danger"
                          label="Booked Out"
                          className="bg-white dark:bg-[#111827]"
                        />
                      ) : available <= 3 ? (
                        <StatusBadge
                          status="warning"
                          label={`Only ${available} left`}
                          className="bg-white dark:bg-[#111827]"
                        />
                      ) : product.isNew ? (
                        <StatusBadge
                          status="info"
                          label="New"
                          className="bg-white dark:bg-[#111827]"
                        />
                      ) : null}
                    </div>

                    {/* Save Shortlist Toggle */}
                    <button
                      type="button"
                      aria-label={
                        isSaved
                          ? `Remove ${product.name} from saved items`
                          : `Save ${product.name} to shortlist`
                      }
                      aria-pressed={isSaved}
                      onClick={() => toggleWishlist(product.id)}
                      className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-[var(--ap-radius-md,8px)] border transition-colors cursor-pointer ${
                        isSaved
                          ? 'border-[#DC2626] bg-[#DC2626] text-white'
                          : 'border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-[#475569] dark:text-[#94A3B8] hover:border-[#DC2626] hover:text-[#DC2626]'
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>

                    {/* Compare Toggle */}
                    <button
                      type="button"
                      aria-label={
                        isCompared
                          ? `Remove ${product.name} from compare`
                          : `Compare ${product.name}`
                      }
                      aria-pressed={isCompared}
                      disabled={!isCompared && compareIds.length >= 3}
                      onClick={(e) => {
                        compareReturnFocusRef.current = e.currentTarget;
                        setCompareIds((prev) => {
                          if (prev.includes(product.id)) {
                            setLiveStatusMessage(`Removed ${product.name} from compare`);
                            return prev.filter((id) => id !== product.id);
                          }
                          if (prev.length >= 3) return prev;
                          setLiveStatusMessage(
                            `Added ${product.name} to compare (${prev.length + 1} selected)`
                          );
                          return [...prev, product.id];
                        });
                      }}
                      title={
                        !isCompared && compareIds.length >= 3
                          ? 'Maximum 3 items can be compared'
                          : isCompared
                            ? 'Remove from compare'
                            : 'Add to compare'
                      }
                      className={`absolute bottom-3 right-3 flex h-7 items-center gap-1 rounded-[var(--ap-radius-md,8px)] border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        isCompared
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'bg-white dark:bg-[#111827] border-[#E2E8F0] dark:border-[#1F2937] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] hover:text-[#0F766E]'
                      }`}
                    >
                      {isCompared ? (
                        <>
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Compared</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" aria-hidden="true" />
                          <span>Compare</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Clean Card Body */}
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    {/* Title */}
                    <h3 className="text-base font-bold leading-snug text-[#0F172A] dark:text-[#F8FAFC] line-clamp-1">
                      <button
                        type="button"
                        onClick={() => openProductPage(product.id)}
                        className="text-left hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
                      >
                        {product.name}
                      </button>
                    </h3>

                    {/* Primary Price & Availability */}
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-mono text-base font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                        {formatCurrency(durationPrice)}
                        <span className="font-sans text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                          {' '}
                          / {durationMeta.unitLabel}
                        </span>
                      </p>
                      {available > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#115E59] dark:text-[#2DD4BF]">
                          <Check className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                          <span>{available} avail</span>
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
                          Unavailable
                        </span>
                      )}
                    </div>

                    {/* Supplier & City */}
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                      {vendor ? (
                        <button
                          type="button"
                          onClick={() => openVendorProfile(vendor.id)}
                          className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] hover:underline cursor-pointer"
                        >
                          {vendor.name}
                        </button>
                      ) : (
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          Partner Supplier
                        </span>
                      )}
                      {' · '}
                      {vendor?.city ?? 'Nairobi'}
                    </p>

                    {/* Single Primary Action */}
                    <div className="mt-auto pt-1">
                      <button
                        type="button"
                        disabled={available === 0}
                        onClick={() => {
                          addToBag(product.id, quickAddQty, activeDuration);
                          setJustAddedId(product.id);
                          if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
                          addedTimerRef.current = setTimeout(() => setJustAddedId(null), 1500);
                        }}
                        className={`h-10 w-full rounded-[var(--ap-radius-lg,10px)] px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B] dark:disabled:bg-[#1F2937] dark:disabled:text-[#94A3B8] ${
                          justAddedId === product.id
                            ? 'bg-[#115E59] text-white'
                            : 'bg-[#0F766E] text-white hover:bg-[#115E59]'
                        }`}
                      >
                        {available === 0
                          ? 'Booked Out'
                          : justAddedId === product.id
                            ? 'Added'
                            : inBag
                              ? `In Bag (${inBag.quantity}) · Add`
                              : 'Add to Quote'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Viewed + Clean Inline Support Link */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-8 space-y-6">
        {recentlyViewedIds.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Recently viewed
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-5">
              {recentlyViewedIds
                .map((id) => products.find((p) => p.id === id))
                .filter(Boolean)
                .slice(0, 4)
                .map((p) => (
                  <button
                    key={p!.id}
                    type="button"
                    onClick={() => openProductPage(p!.id)}
                    className="flex items-center gap-2.5 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-2.5 text-left transition-colors hover:border-[#0F766E] cursor-pointer"
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[var(--ap-radius-lg,10px)] bg-[#F1F5F9] dark:bg-[#090D16]">
                      <ProductVisual
                        imageUrl={p!.imageUrl}
                        visualPreset={p!.visualPreset}
                        name={p!.name}
                        category={p!.category}
                        dimensions={p!.dimensions}
                        className="h-full w-full"
                        fit="contain"
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-2">
                      {p!.name}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-5 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span className="font-mono tabular-nums">
            {filteredProducts.length} of {activeProducts.length} listings · {vendors.length} suppliers
          </span>
          <a
            href="mailto:help@atelierpavilion.co.ke"
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Concierge help
          </a>
        </div>
      </section>

      {/* Desktop Back-to-Top */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="hidden lg:inline-flex fixed bottom-20 right-6 z-40 h-10 w-10 items-center justify-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {/* Desktop Compare Floating Tray */}
      {compareProducts.length > 0 && !isCompareOpen && (
        <div className="hidden lg:flex fixed bottom-5 left-1/2 z-40 -translate-x-1/2 items-center gap-3 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-2 shadow-xl">
          <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
            {compareProducts.length}/3 selected
          </span>
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            disabled={compareProducts.length < 2}
            className="rounded-[var(--ap-radius-md,8px)] bg-[#0F766E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Compare ({compareProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            aria-label="Clear comparison"
            className="flex h-7 w-7 items-center justify-center rounded-[var(--ap-radius-md,8px)] text-[#64748B] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Unified Mobile Bottom Dock */}
      {(quoteBag.length > 0 || (compareProducts.length > 0 && !isCompareOpen)) && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-2.5 flex items-center justify-between gap-2.5 shadow-lg">
          <div className="min-w-0">
            {quoteBag.length > 0 ? (
              <>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                  {quoteBag.reduce((a, b) => a + b.quantity, 0)} items in quote
                </p>
                <p className="font-mono text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                  {formatCurrency(bagTotal)}
                </p>
              </>
            ) : (
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {compareProducts.length} selected
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {compareProducts.length > 0 && (
              <button
                type="button"
                disabled={compareProducts.length < 2}
                onClick={() => setIsCompareOpen(true)}
                className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Compare ({compareProducts.length})
              </button>
            )}
            {quoteBag.length > 0 && (
              <button
                type="button"
                onClick={openQuoteBagDrawer}
                className="rounded-[var(--ap-radius-lg,10px)] bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Review Quote
              </button>
            )}
          </div>
        </div>
      )}

      {/* Side-by-Side Compare Modal */}
      {isCompareOpen && compareProducts.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D16]/60 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsCompareOpen(false);
          }}
        >
          <div
            ref={compareDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-title"
            className="max-h-[88vh] w-full max-w-4xl overflow-auto rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-2xl"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
              <div>
                <h2
                  id="compare-title"
                  className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  Compare Rentals
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                  {formatDateShort(eventContext.startDate)} –{' '}
                  {formatDateShort(eventContext.endDate)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Compare duration tier"
                  className="inline-flex rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-0.5"
                >
                  {RENTAL_DURATIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCompareDuration(opt.id)}
                      className={`rounded-[var(--ap-radius-md,8px)] px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        compareDuration === opt.id
                          ? 'bg-white dark:bg-[#111827] text-[#0F766E] dark:text-[#2DD4BF]'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compareDiffOnly}
                    onChange={(e) => setCompareDiffOnly(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#0F766E]"
                  />
                  Differences only
                </label>

                <button
                  ref={compareCloseRef}
                  type="button"
                  onClick={() => setIsCompareOpen(false)}
                  aria-label="Close comparison"
                  className="flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">Product comparison</caption>
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className="w-36 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3 pr-3 align-top font-semibold text-[#64748B] dark:text-[#94A3B8]"
                    >
                      Specification
                    </th>
                    {compareProducts.map((p) => {
                      const avail = getAvailableStockForDates(
                        p,
                        eventContext.startDate,
                        eventContext.endDate,
                        quoteRequests
                      );
                      return (
                        <th
                          scope="col"
                          key={p.id}
                          className="min-w-[180px] border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3 pr-3 align-top"
                        >
                          <div className="mb-2 h-24 w-full overflow-hidden rounded-[var(--ap-radius-lg,10px)] bg-[#F1F5F9] dark:bg-[#090D16]">
                            <ProductVisual
                              imageUrl={p.imageUrl}
                              visualPreset={p.visualPreset}
                              name={p.name}
                              category={p.category}
                              dimensions={p.dimensions}
                              className="h-full w-full"
                              fit="contain"
                            />
                          </div>
                          <span className="block font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {p.name}
                          </span>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={avail === 0}
                              onClick={() => {
                                addToBag(p.id, p.minOrderQty, compareDuration);
                                showToast(`Added ${p.name} to Quote Bag`);
                              }}
                              className="rounded-[var(--ap-radius-lg,10px)] bg-[#0F766E] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#115E59] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {avail === 0 ? 'Booked Out' : 'Add to Quote'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCompareIds((prev) => prev.filter((id) => id !== p.id))
                              }
                              className="text-[11px] font-medium text-[#64748B] underline hover:text-[#DC2626] dark:text-[#94A3B8] cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
                  {compareRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={compareProducts.length + 1}
                        className="py-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]"
                      >
                        All specs match.
                      </td>
                    </tr>
                  ) : (
                    compareRows.map((row) => (
                      <tr key={row.id}>
                        <th
                          scope="row"
                          className="py-3 pr-3 align-top font-semibold text-[#475569] dark:text-[#94A3B8]"
                        >
                          {row.label}
                        </th>
                        {compareProducts.map((p) => (
                          <td key={p.id} className="py-3 pr-3 align-top">
                            {row.render(p)}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
