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
    openProductPage,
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
        label: `KES ${parsedMinPrice ?? '0'} – ${parsedMaxPrice ?? 'Any'}`,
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
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.dimensions.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          vendorName.includes(q) ||
          vendorCity.includes(q);
        if (!matches) return false;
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
          <span className="font-mono font-bold tabular-nums text-[#3157E8] dark:text-[#8BA3FF]">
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
                  ? 'text-[#B42318] dark:text-[#FCA5A5]'
                  : 'text-[#0D6E47] dark:text-[#6EE7B7]'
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
          <span className="text-[#20232B] dark:text-[#F4F5F7]">{p.dimensions}</span>
        ),
      },
      {
        id: 'material',
        label: 'Material',
        comparableKey: (p: (typeof compareProducts)[number]) => p.material,
        render: (p: (typeof compareProducts)[number]) => (
          <span className="text-[#20232B] dark:text-[#F4F5F7]">{p.material}</span>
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
              className="font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline cursor-pointer text-left"
            >
              {v.name} ({v.city})
            </button>
          ) : (
            <span className="text-[#525C6E]">Partner Supplier</span>
          );
        },
      },
      {
        id: 'category',
        label: 'Category',
        comparableKey: (p: (typeof compareProducts)[number]) => p.category,
        render: (p: (typeof compareProducts)[number]) => (
          <span className="text-[#20232B] dark:text-[#F4F5F7]">{p.category}</span>
        ),
      },
      {
        id: 'minOrder',
        label: 'Minimum order',
        comparableKey: (p: (typeof compareProducts)[number]) => String(p.minOrderQty),
        render: (p: (typeof compareProducts)[number]) => (
          <span className="font-mono tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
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
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            {selectedCity ? `Event Rentals in ${selectedCity}` : 'Event Rentals'}
          </h1>
          <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF] font-mono tabular-nums">
            {filteredProducts.length} of {activeProducts.length} listings · {rentalDays}{' '}
            {rentalDays === 1 ? 'day' : 'days'} ({getDurationMeta(defaultDuration).label}) ·{' '}
            {vendors.length} suppliers
          </p>
        </div>

        {/* Single Compact Unified Toolbar (Search · Category & Saved · Dates & Guests · Filters) */}
        <div className="lg:sticky lg:top-[72px] z-30 mb-5 rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white/95 dark:bg-[#181B22]/95 backdrop-blur-xl px-2.5 py-2 shadow-[0_4px_16px_rgba(0,0,0,0.07)]">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-1.5">
            {/* Search Input */}
            <div className="flex min-w-0 flex-1 items-center gap-2 px-1.5">
              <Search
                className="h-4 w-4 shrink-0 text-[#3157E8] dark:text-[#8BA3FF]"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Search catalog"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search equipment, suppliers..."
                className="h-9 min-w-0 flex-1 bg-transparent text-sm text-[#20232B] dark:text-[#F4F5F7] placeholder:text-[#525C6E] dark:placeholder:text-[#9CA3AF] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="shrink-0 rounded-full p-1 text-[#525C6E] hover:text-[#20232B] dark:text-[#9CA3AF] dark:hover:text-white cursor-pointer transition-colors"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-1.5 py-0.5 font-mono text-[10px] text-[#525C6E] dark:text-[#9CA3AF]">
                  /
                </kbd>
              )}
            </div>

            <div className="hidden lg:block h-5 w-px shrink-0 bg-[#CBD2DE] dark:bg-[#272B36]" />

            {/* Compact Controls Cluster */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#CBD2DE]/70 dark:border-[#272B36] pt-2 lg:border-t-0 lg:pt-0 lg:flex-nowrap shrink-0">
              {/* Category Selector */}
              <div className="relative flex items-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 h-8 focus-within:border-[#3157E8]">
                <Layers
                  className="h-3.5 w-3.5 shrink-0 text-[#3157E8] dark:text-[#8BA3FF]"
                  aria-hidden="true"
                />
                <select
                  aria-label="Filter equipment categories"
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value as 'All' | ProductCategory);
                    setOnlySaved(false);
                  }}
                  className="h-full appearance-none bg-transparent pl-1.5 pr-5 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] focus:outline-none cursor-pointer"
                >
                  {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? 'All Rentals' : cat} ({categoryCounts.get(cat) ?? 0})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 h-3 w-3 text-[#525C6E] dark:text-[#9CA3AF]"
                  aria-hidden="true"
                />
              </div>

              {/* Saved Shortlist Toggle */}
              <button
                type="button"
                aria-pressed={onlySaved}
                onClick={() => setOnlySaved((v) => !v)}
                className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  onlySaved
                    ? 'bg-[#D63838] border-[#F05252] text-white shadow-[0_2px_8px_rgba(240,82,82,0.24)]'
                    : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#20232B] dark:text-[#F4F5F7] hover:border-[#F05252] hover:text-[#B42318] dark:hover:text-[#FCA5A5]'
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    onlySaved
                      ? 'fill-current'
                      : wishlistIds.length > 0
                        ? 'fill-[#F05252] text-[#F05252]'
                        : ''
                  }`}
                  aria-hidden="true"
                />
                <span>Saved</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    onlySaved ? 'text-white/90' : 'text-[#525C6E] dark:text-[#9CA3AF]'
                  }`}
                >
                  {wishlistIds.length}
                </span>
              </button>

              {/* Inline Event Load-In & Pickup Dates */}
              <div className="flex items-center gap-1 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2 h-8 focus-within:border-[#3157E8]">
                <Calendar
                  className="h-3.5 w-3.5 shrink-0 text-[#3157E8] dark:text-[#8BA3FF]"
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
                  className="w-[104px] bg-transparent font-mono text-[11px] font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:outline-none cursor-pointer"
                />
                <span className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true">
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
                  className="w-[104px] bg-transparent font-mono text-[11px] font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:outline-none cursor-pointer"
                />
              </div>

              {/* Inline Guest Count */}
              <label className="flex items-center gap-1 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2 h-8 text-xs focus-within:border-[#3157E8]">
                <Users className="h-3.5 w-3.5 text-[#8055D9] shrink-0" aria-hidden="true" />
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
                  className="w-11 bg-transparent text-right font-mono text-[11px] font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:outline-none"
                />
                <span className="text-[10px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isFiltersOpen || hasActiveFilters
                    ? 'border-[#20232B] bg-[#20232B] text-white dark:border-[#F4F5F7] dark:bg-[#F4F5F7] dark:text-[#20232B]'
                    : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/50'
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
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#F05252]/35 bg-[#F05252]/8 dark:bg-[#F05252]/15 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs">
              <p className="font-bold text-[#20232B] dark:text-[#F4F5F7]">
                Saved Shortlist ({savedProducts.length}{' '}
                {savedProducts.length === 1 ? 'item' : 'items'})
              </p>
              <p className="text-[#525C6E] dark:text-[#9CA3AF]">
                Add all shortlisted equipment into your Quote Bag at your selected tiers and quantities.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {savedProducts.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleAddAllSavedToBag}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#3157E8] px-3.5 text-xs font-semibold text-white hover:bg-[#2545C7] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    Add All to Quote Bag
                  </button>
                  <button
                    type="button"
                    onClick={clearWishlist}
                    className="inline-flex h-8 items-center rounded-xl border border-[#F05252]/40 bg-white dark:bg-[#181B22] px-3 text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#F05252]/10 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Clear Shortlist
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setOnlySaved(false)}
                className="inline-flex h-8 items-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] px-3 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Show All Marketplace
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
            className="mb-6 rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] p-4 sm:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.1)] space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#CBD2DE] dark:border-[#272B36]">
              <h2
                id="catalog-filters-title"
                className="text-xs font-bold uppercase tracking-wider text-[#20232B] dark:text-[#F4F5F7]"
              >
                Refine Catalog
              </h2>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-xs text-[#3157E8] dark:text-[#8BA3FF] hover:underline cursor-pointer font-semibold"
                  >
                    Reset all filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFiltersOpen(false)}
                  aria-label="Close filters"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] hover:text-[#20232B] dark:text-[#9CA3AF] dark:hover:text-white cursor-pointer"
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
                  className="h-9 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] pl-8 pr-8 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/40 focus:border-[#3157E8] focus:outline-none transition-colors cursor-pointer appearance-none"
                >
                  <option value="">All Locations</option>
                  {CITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <MapPin className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#3157E8]" />
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]" />
              </div>

              {detectedCity && selectedCity !== detectedCity && (
                <button
                  type="button"
                  onClick={() => setSelectedCity(detectedCity)}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-dashed border-[#3157E8]/40 bg-[#3157E8]/6 px-3 text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:bg-[#3157E8]/12 whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="h-9 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] pl-3.5 pr-8 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/40 focus:border-[#3157E8] focus:outline-none transition-colors cursor-pointer appearance-none"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="stock_desc">Availability: High Stock</option>
                </select>
                <ArrowUpDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#525C6E] dark:text-[#9CA3AF]" />
              </div>

              <div className="relative">
                <select
                  aria-label="Filter by rental supplier"
                  value={catalogVendorFilter}
                  onChange={(e) => setCatalogVendorFilter(e.target.value)}
                  className="h-9 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] pl-3.5 pr-8 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/40 focus:border-[#3157E8] focus:outline-none transition-colors cursor-pointer appearance-none"
                >
                  <option value="all">All Rental Houses</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({vendorCounts.get(v.id) ?? 0})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]" />
              </div>

              <button
                type="button"
                aria-pressed={onlyAvailable}
                onClick={() => setOnlyAvailable((v) => !v)}
                className={`inline-flex items-center gap-1.5 h-9 rounded-xl border px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  onlyAvailable
                    ? 'border-[#16A36A] bg-[#16A36A]/12 text-[#0D6E47] dark:bg-[#16A36A]/20 dark:text-[#6EE7B7]'
                    : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-white hover:border-[#16A36A]/50'
                }`}
              >
                <Check
                  className={`h-3.5 w-3.5 ${
                    onlyAvailable ? 'text-[#16A36A]' : 'text-[#525C6E]'
                  }`}
                  aria-hidden="true"
                />
                <span>In Stock Only</span>
              </button>

              <div className="relative" ref={pricePopoverRef}>
                <button
                  type="button"
                  onClick={() => setIsPricePopoverOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 h-9 rounded-xl border px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    parsedMinPrice !== null || parsedMaxPrice !== null
                      ? 'border-[#3157E8] bg-[#3157E8]/10 text-[#3157E8] dark:text-[#8BA3FF]'
                      : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-white hover:border-[#3157E8]/40'
                  }`}
                >
                  <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {parsedMinPrice !== null || parsedMaxPrice !== null
                      ? `${parsedMinPrice ? `> ${parsedMinPrice}` : ''} ${
                          parsedMaxPrice ? `< ${parsedMaxPrice}` : ''
                        }`
                      : 'Price'}
                  </span>
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </button>

                {isPricePopoverOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] p-4 shadow-xl z-30">
                    <div className="flex items-center justify-between pb-2 border-b border-[#CBD2DE] dark:border-[#272B36]">
                      <span className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                        Price Filter (KES)
                      </span>
                      {(minPriceInput || maxPriceInput) && (
                        <button
                          type="button"
                          onClick={() => {
                            setMinPriceInput('');
                            setMaxPriceInput('');
                          }}
                          className="text-[11px] font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1 text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                        Min (KES)
                        <input
                          type="number"
                          step={500}
                          value={minPriceInput}
                          onChange={(e) => setMinPriceInput(e.target.value)}
                          placeholder="0"
                          className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 py-1.5 text-xs text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:border-[#3157E8] focus:outline-none"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                        Max (KES)
                        <input
                          type="number"
                          step={500}
                          value={maxPriceInput}
                          onChange={(e) => setMaxPriceInput(e.target.value)}
                          placeholder="50,000+"
                          className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 py-1.5 text-xs text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:border-[#3157E8] focus:outline-none"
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
                        className="rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 py-1 text-[11px] font-medium text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8] cursor-pointer"
                      >
                        &lt; 5k
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMinPriceInput('5000');
                          setMaxPriceInput('20000');
                        }}
                        className="rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 py-1 text-[11px] font-medium text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8] cursor-pointer"
                      >
                        5k – 20k
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMinPriceInput('20000');
                          setMaxPriceInput('');
                        }}
                        className="rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 py-1 text-[11px] font-medium text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8] cursor-pointer"
                      >
                        20k+
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsPricePopoverOpen(false)}
                      className="mt-3.5 w-full rounded-xl bg-[#3157E8] py-2 text-xs font-semibold text-white hover:bg-[#2545C7] transition-colors cursor-pointer"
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
            <span className="text-[#525C6E] dark:text-[#9CA3AF] text-[11px] font-semibold mr-1">
              Filtered by:
            </span>
            {activeFilterChips.map((chip) => (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#181B22] border border-[#CBD2DE] dark:border-[#272B36] px-2.5 py-1 text-[11px] font-semibold text-[#20232B] dark:text-[#F4F5F7]"
              >
                {chip.label}
                <button
                  type="button"
                  aria-label={`Remove ${chip.label} filter`}
                  onClick={chip.clear}
                  className="text-[#525C6E] hover:text-[#F05252] cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
            <span className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF] ml-1 tabular-nums">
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
                className="overflow-hidden rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
              >
                <div className="aspect-[4/3] w-full animate-pulse bg-[#CBD2DE] dark:bg-[#272B36]" />
                <div className="space-y-2.5 p-4">
                  <div className="h-3 w-1/2 animate-pulse rounded bg-[#CBD2DE] dark:bg-[#272B36]" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-[#CBD2DE] dark:bg-[#272B36]" />
                  <div className="h-8 animate-pulse rounded-xl bg-[#CBD2DE] dark:bg-[#272B36]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] p-10 text-center shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
            <svg
              className="mx-auto h-14 w-24 text-[#3157E8]/45 dark:text-[#8BA3FF]/45"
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
            <p className="mt-3 text-xl font-bold text-[#20232B] dark:text-[#F4F5F7]">
              {onlySaved && wishlistIds.length === 0
                ? 'Your saved shortlist is empty'
                : searchQuery.trim()
                  ? `No matches for "${searchQuery.trim()}"`
                  : 'No rentals match your current filters'}
            </p>
            <p className="mt-2 text-xs text-[#525C6E] dark:text-[#9CA3AF] max-w-md mx-auto">
              {onlySaved && wishlistIds.length === 0
                ? 'Tap the heart icon on any tent, seating, lighting, or tableware piece to save it here for side-by-side planning.'
                : `${
                    selectedCity ? `Nothing available in ${selectedCity} ` : 'Nothing matched '
                  }for ${formatDateShort(eventContext.startDate)}. Remove a filter below or reset all filters.`}
            </p>

            {activeFilterChips.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {activeFilterChips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={chip.clear}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3 py-1.5 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#F05252] hover:text-[#B42318] cursor-pointer"
                  >
                    <span>Remove {chip.label}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 rounded-xl bg-[#3157E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2545C7] transition-colors cursor-pointer shadow-[0_2px_8px_rgba(49,87,232,0.24)]"
            >
              Reset All Filters
            </button>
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
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] shadow-[0_2px_10px_rgba(32,35,43,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3157E8]/60 hover:shadow-[0_12px_28px_rgba(32,35,43,0.12)]"
                >
                  {/* Photo Stage */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] dark:bg-[#111318]">
                    <button
                      type="button"
                      onClick={() => openProductPage(product.id)}
                      className="block h-full w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3157E8]"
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
                          className="bg-white/95 dark:bg-[#181B22]/95 shadow-xs"
                        />
                      ) : available <= 3 ? (
                        <StatusBadge
                          status="warning"
                          label={`Only ${available} left`}
                          className="bg-white/95 dark:bg-[#181B22]/95 shadow-xs"
                        />
                      ) : product.isNew ? (
                        <StatusBadge
                          status="info"
                          label="New"
                          className="bg-white/95 dark:bg-[#181B22]/95 shadow-xs"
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
                      className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-colors cursor-pointer ${
                        isSaved
                          ? 'border-[#F05252] bg-[#D63838] text-white shadow-xs'
                          : 'border-[#CBD2DE] dark:border-[#272B36] bg-white/95 dark:bg-[#181B22]/95 text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#F05252] hover:text-[#F05252]'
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
                      className={`absolute bottom-3 right-3 flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold backdrop-blur-sm transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        isCompared
                          ? 'border-[#3157E8] bg-[#3157E8] text-white shadow-xs'
                          : 'bg-white/95 dark:bg-[#181B22]/95 border-[#CBD2DE] dark:border-[#272B36] text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8] hover:text-[#3157E8]'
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
                    <h3 className="text-base font-bold leading-snug text-[#20232B] dark:text-[#F4F5F7] line-clamp-1">
                      <button
                        type="button"
                        onClick={() => openProductPage(product.id)}
                        className="text-left hover:text-[#3157E8] dark:hover:text-[#8BA3FF] transition-colors cursor-pointer"
                      >
                        {product.name}
                      </button>
                    </h3>

                    {/* Primary Price & Availability */}
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-mono text-base font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
                        {formatCurrency(durationPrice)}
                        <span className="font-sans text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                          {' '}
                          / {durationMeta.unitLabel}
                        </span>
                      </p>
                      {available > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D6E47] dark:text-[#6EE7B7]">
                          <Check className="h-3.5 w-3.5 text-[#16A36A]" aria-hidden="true" />
                          <span>{available} avail</span>
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                          Unavailable
                        </span>
                      )}
                    </div>

                    {/* Supplier & City */}
                    <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF] truncate">
                      by{' '}
                      {vendor ? (
                        <button
                          type="button"
                          onClick={() => openVendorProfile(vendor.id)}
                          className="font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#3157E8] hover:underline cursor-pointer"
                        >
                          {vendor.name}
                        </button>
                      ) : (
                        <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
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
                        className={`h-10 w-full rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:bg-[#CBD2DE] disabled:text-[#525C6E] dark:disabled:bg-[#272B36] dark:disabled:text-[#9CA3AF] ${
                          justAddedId === product.id
                            ? 'bg-[#118053] text-white'
                            : 'bg-[#3157E8] text-white hover:bg-[#2545C7] shadow-[0_2px_8px_rgba(49,87,232,0.22)]'
                        }`}
                      >
                        {available === 0
                          ? 'Booked Out'
                          : justAddedId === product.id
                            ? 'Added to Quote'
                            : inBag
                              ? `In Bag (${inBag.quantity}) · Add More`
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
            <h2 className="text-lg font-bold text-[#20232B] dark:text-[#F4F5F7]">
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
                    className="flex items-center gap-2.5 rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] p-2.5 text-left shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition-colors hover:border-[#3157E8] cursor-pointer"
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#F3F0EA] dark:bg-[#111318]">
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
                    <span className="text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] line-clamp-2">
                      {p!.name}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
          <span>
            Showing {filteredProducts.length} of {activeProducts.length} active catalog pieces across{' '}
            {vendors.length} Nairobi &amp; Kenyan rental houses.
          </span>
          <a
            href="mailto:help@atelierpavilion.co.ke"
            className="inline-flex items-center gap-1.5 font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Need sourcing help? Contact concierge
          </a>
        </div>
      </section>

      {/* Desktop Back-to-Top */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="hidden lg:inline-flex fixed bottom-20 right-6 z-40 h-10 w-10 items-center justify-center rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-white/95 dark:bg-[#181B22]/95 text-[#20232B] dark:text-[#F4F5F7] shadow-[0_2px_8px_rgba(0,0,0,0.12)] hover:border-[#3157E8] hover:text-[#3157E8] cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {/* Desktop Compare Floating Tray */}
      {compareProducts.length > 0 && !isCompareOpen && (
        <div className="hidden lg:flex fixed bottom-5 left-1/2 z-40 -translate-x-1/2 items-center gap-3 rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-white/95 dark:bg-[#181B22]/95 backdrop-blur-md px-4 py-2 shadow-xl">
          <span className="text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
            {compareProducts.length} of 3 selected to compare
          </span>
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            disabled={compareProducts.length < 2}
            className="rounded-full bg-[#3157E8] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2545C7] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Compare ({compareProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            aria-label="Clear comparison"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#525C6E] hover:bg-[#F3F0EA] dark:text-[#9CA3AF] dark:hover:bg-[#1F242D] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Unified Mobile Bottom Dock */}
      {(quoteBag.length > 0 || (compareProducts.length > 0 && !isCompareOpen)) && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#CBD2DE] dark:border-[#272B36] bg-white/95 dark:bg-[#181B22]/95 backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-2.5 shadow-lg">
          <div className="min-w-0">
            {quoteBag.length > 0 ? (
              <>
                <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF] truncate">
                  {quoteBag.reduce((a, b) => a + b.quantity, 0)} items in quote
                </p>
                <p className="font-mono text-sm font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
                  {formatCurrency(bagTotal)}
                </p>
              </>
            ) : (
              <p className="text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                {compareProducts.length} selected for comparison
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {compareProducts.length > 0 && (
              <button
                type="button"
                disabled={compareProducts.length < 2}
                onClick={() => setIsCompareOpen(true)}
                className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3 py-2 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Compare ({compareProducts.length})
              </button>
            )}
            {quoteBag.length > 0 && (
              <button
                type="button"
                onClick={openQuoteBagDrawer}
                className="rounded-xl bg-[#3157E8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2545C7] whitespace-nowrap shrink-0 cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#20232B]/60 backdrop-blur-[2px] p-4"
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
            className="max-h-[88vh] w-full max-w-4xl overflow-auto rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] p-5 sm:p-6 shadow-2xl"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4">
              <div>
                <h2
                  id="compare-title"
                  className="text-xl font-bold text-[#20232B] dark:text-[#F4F5F7]"
                >
                  Compare Event Rentals
                </h2>
                <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                  Checked for {formatDateShort(eventContext.startDate)} –{' '}
                  {formatDateShort(eventContext.endDate)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Compare duration tier"
                  className="inline-flex rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-0.5"
                >
                  {RENTAL_DURATIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCompareDuration(opt.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        compareDuration === opt.id
                          ? 'bg-white dark:bg-[#181B22] text-[#3157E8] dark:text-[#8BA3FF] shadow-xs'
                          : 'text-[#525C6E] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] px-2.5 py-1.5 text-[11px] font-semibold text-[#20232B] dark:text-[#F4F5F7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compareDiffOnly}
                    onChange={(e) => setCompareDiffOnly(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#3157E8]"
                  />
                  Differences only
                </label>

                <button
                  ref={compareCloseRef}
                  type="button"
                  onClick={() => setIsCompareOpen(false)}
                  aria-label="Close comparison"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] cursor-pointer"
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
                      className="w-36 border-b border-[#CBD2DE] dark:border-[#272B36] pb-3 pr-3 align-top font-semibold text-[#525C6E] dark:text-[#9CA3AF]"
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
                          className="min-w-[180px] border-b border-[#CBD2DE] dark:border-[#272B36] pb-3 pr-3 align-top"
                        >
                          <div className="mb-2 h-24 w-full overflow-hidden rounded-xl bg-[#F3F0EA] dark:bg-[#111318]">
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
                          <span className="block font-bold text-[#20232B] dark:text-[#F4F5F7]">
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
                              className="rounded-xl bg-[#3157E8] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2545C7] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {avail === 0 ? 'Booked Out' : 'Add to Quote'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCompareIds((prev) => prev.filter((id) => id !== p.id))
                              }
                              className="text-[11px] font-medium text-[#525C6E] underline hover:text-[#D63838] dark:text-[#9CA3AF] cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#CBD2DE] dark:divide-[#272B36]">
                  {compareRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={compareProducts.length + 1}
                        className="py-6 text-center text-xs text-[#525C6E] dark:text-[#9CA3AF]"
                      >
                        All specifications match across these items. Toggle &quot;Differences only&quot; off to view every attribute.
                      </td>
                    </tr>
                  ) : (
                    compareRows.map((row) => (
                      <tr key={row.id}>
                        <th
                          scope="row"
                          className="py-3 pr-3 align-top font-semibold text-[#525C6E] dark:text-[#9CA3AF]"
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
