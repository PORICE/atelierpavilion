import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
 ArrowUpDown,
 Calendar,
 Check,
 ChevronDown,
 MapPin,
 Search,
 SlidersHorizontal,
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
import { useFocusTrap } from '../utils/focusTrap';
import heroImage from '../assets/images/hero_sailcloth_marquee_1795818237776.webp';
import heroImage720 from '../assets/images/hero_sailcloth_720.webp';
import heroImage1100 from '../assets/images/hero_sailcloth_1100.webp';

const CITY_OPTIONS = [
 'Nairobi',
 'Mombasa',
 'Kisumu',
 'Nakuru',
 'Eldoret',
 'Thika',
 'Nanyuki',
];

export const CatalogView: React.FC = () => {
 const {
 vendors,
 products,
 quoteBag,
 quoteRequests,
 eventContext,
 rentalDays,
 catalogVendorFilter,
 setCatalogVendorFilter,
 addToBag,
 updateBagDuration,
 openProductPage,
 openVendorProfile,
 openQuoteBagDrawer,
 updateEventContext,
 } = useMarketplace();

 const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
 const [searchQuery, setSearchQuery] = useState('');
 const [minPriceInput, setMinPriceInput] = useState('');
 const [maxPriceInput, setMaxPriceInput] = useState('');
 const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'stock_desc'>('featured');
 const [onlyAvailable, setOnlyAvailable] = useState(false);
 const [isPricePopoverOpen, setIsPricePopoverOpen] = useState(false);
 const [isFiltersOpen, setIsFiltersOpen] = useState(false);
 const [hasSearched, setHasSearched] = useState(false);
 const compareCloseRef = useRef<HTMLButtonElement>(null);
 const compareDialogRef = useRef<HTMLDivElement>(null);
 const compareReturnFocusRef = useRef<HTMLElement | null>(null);
 const [justAddedId, setJustAddedId] = useState<string | null>(null);
 const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
 const [compareIds, setCompareIds] = useState<string[]>([]);
 const [isCompareOpen, setIsCompareOpen] = useState(false);
 const [selectedCity, setSelectedCity] = useState('');
 const [isDatePopoverOpen, setIsDatePopoverOpen] = useState(false);
 const [isInitialLoading, setIsInitialLoading] = useState(true);
 const [showBackToTop, setShowBackToTop] = useState(false);
 const [searchHidden, setSearchHidden] = useState(false);
 const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
 try {
 return JSON.parse(localStorage.getItem('atelier_recently_viewed') || '[]');
 } catch {
 return [];
 }
 });

 const bagTotal = useMemo(() => {
 return quoteBag.reduce((acc, item) => {
 const product = products.find((p) => p.id === item.productId);
 if (!product) return acc;
 const price = getProductDurationPrice(product, item.duration);
 return acc + price * item.quantity;
 }, 0);
 }, [quoteBag, products]);
 const [cardDurations, setCardDurations] = useState<Record<string, RentalDuration>>({});

 const pricePopoverRef = useRef<HTMLDivElement>(null);
 const filtersButtonRef = useRef<HTMLButtonElement>(null);
 const filtersDrawerRef = useRef<HTMLDivElement>(null);
 const datePopoverRef = useRef<HTMLDivElement>(null);

 useEffect(() => {
 const t = window.setTimeout(() => setIsInitialLoading(false), 200);
 return () => window.clearTimeout(t);
 }, []);

 useEffect(() => {
 const onScroll = () => setShowBackToTop(window.scrollY > 600);
 window.addEventListener('scroll', onScroll, { passive: true });
 return () => window.removeEventListener('scroll', onScroll);
 }, []);

 useEffect(() => {
 let lastY = window.scrollY;
 const onScroll = () => {
 const y = window.scrollY;
 if (y > lastY && y > 120) setSearchHidden(true);
 else if (y < lastY) setSearchHidden(false);
 lastY = y;
 };
 window.addEventListener('scroll', onScroll, { passive: true });
 return () => window.removeEventListener('scroll', onScroll);
 }, []);

 const closeFilters = useCallback(() => setIsFiltersOpen(false), []);
 useFocusTrap(isFiltersOpen, filtersDrawerRef, closeFilters, filtersButtonRef);

 useEffect(() => {
 if (!isDatePopoverOpen) return;
 const handleClickOutside = (event: MouseEvent | TouchEvent) => {
 if (datePopoverRef.current && !datePopoverRef.current.contains(event.target as Node)) {
 setIsDatePopoverOpen(false);
 }
 };
 document.addEventListener('mousedown', handleClickOutside);
 document.addEventListener('touchstart', handleClickOutside);
 return () => {
 document.removeEventListener('mousedown', handleClickOutside);
 document.removeEventListener('touchstart', handleClickOutside);
 };
 }, [isDatePopoverOpen]);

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

 // Detect the user's city via browser geolocation
 useEffect(() => {
 let cancelled = false;
 const fallback = 'Nairobi';
 if (!navigator.geolocation) {
 setSelectedCity(fallback);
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
 const detected =
 data?.address?.city ||
 data?.address?.town ||
 data?.address?.county ||
 fallback;
 if (!cancelled) setSelectedCity(detected);
 } catch {
 if (!cancelled) setSelectedCity(fallback);
 }
 },
 () => {
 if (!cancelled) setSelectedCity(fallback);
 },
 { timeout: 5000 }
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

 const defaultDuration: RentalDuration =
 rentalDays >= 7 ? 'weekly' : rentalDays >= 3 ? 'weekend' : '1-day';

 const getSelectedDuration = (productId: string): RentalDuration => {
 const bagEntry = bagItemMap.get(productId);
 if (bagEntry) return bagEntry.duration;
 return cardDurations[productId] ?? defaultDuration;
 };

 const handleSelectDuration = (productId: string, duration: RentalDuration) => {
 setCardDurations((prev) => ({ ...prev, [productId]: duration }));
 if (bagItemMap.has(productId)) {
 updateBagDuration(productId, duration);
 }
 };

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
 () => compareIds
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
 searchQuery.trim() !== '' ||
 parsedMinPrice !== null ||
 parsedMaxPrice !== null ||
 onlyAvailable ||
 sortBy !== 'featured';

 const resetAllFilters = () => {
 setSelectedCategory('All');
 setCatalogVendorFilter('all');
 setSelectedCity('');
 setSearchQuery('');
 setMinPriceInput('');
 setMaxPriceInput('');
 setOnlyAvailable(false);
 setSortBy('featured');
 setIsPricePopoverOpen(false);
 };

 const filteredProducts = useMemo(() => {
 const q = searchQuery.trim().toLowerCase();
 const getActivePrice = (p: (typeof activeProducts)[number]) => {
 const dur = bagItemMap.get(p.id)?.duration ?? cardDurations[p.id] ?? defaultDuration;
 return getProductDurationPrice(p, dur);
 };

 const list = activeProducts.filter((p) => {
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
 cardDurations,
 defaultDuration,
 eventContext.startDate,
 eventContext.endDate,
 quoteRequests,
 ]);

 const datesInvalid = eventContext.endDate < eventContext.startDate;

 return (
 <div id="rental-catalog-grid" className="w-full">
 <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5 pb-12">
 <p className="sr-only" role="status" aria-live="polite">
 {isInitialLoading
 ? 'Loading rentals'
 : `${filteredProducts.length} rentals found${selectedCity ? ` in ${selectedCity}` : ''}`}
 </p>
 {/* Search-first hero with full-bleed background image */}
 <div className="relative -mx-4 -mt-5 mb-6 overflow-visible sm:-mx-6">
 <picture className="absolute inset-0 block">
 <source media="(max-width: 719px)" srcSet={heroImage720} />
 <source media="(max-width: 1199px)" srcSet={heroImage1100} />
 <img
 src={heroImage}
 alt=""
 aria-hidden="true"
 className="h-full w-full object-cover"
 fetchPriority="high"
 />
 </picture>
 <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/50 to-black/80" />
 <div className="relative z-10 px-4 py-12 sm:px-6 sm:py-16">
 <div className="mb-6">
 <h1 className="font-editorial text-4xl sm:text-5xl font-medium leading-[1.05] tracking-tight text-white text-balance">
 Curated event rentals in Nairobi. Get an instant quote.
 </h1>
 <p className="mt-3 text-base text-white/85 max-w-2xl">
 Tents, seating, tables, lighting and more from verified rental houses.
 </p>
 </div>
 <div className={`sticky top-20 z-30 w-full rounded-sm border border-[#DCD3C6] bg-[#FAF7F2] dark:border-[#37332E] dark:bg-[#1C1A18] transition-transform duration-300 ${searchHidden ? '-translate-y-[140%]' : 'translate-y-0'}`}>
 <div className="flex items-center gap-1 px-3 py-1.5">
 <Search className="h-4 w-4 shrink-0 text-[#7E7367]" />
 <input
 type="text"
 aria-label="Search catalog"
 value={searchQuery}
 onChange={(e) => {
 setSearchQuery(e.target.value);
 setHasSearched(true);
 }}
 placeholder="Search tents, chairs, tables, lighting..."
 className="h-11 min-w-0 flex-1 bg-transparent px-2 text-sm text-[#191714] dark:text-[#F2EEE7] placeholder:text-[#7E7367] focus:outline-none dark:text-[#F2EEE7]"
 />
 {searchQuery && (
 <button
 type="button"
 aria-label="Clear search"
 onClick={() => setSearchQuery('')}
 className="shrink-0 text-[#7E7367] hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:text-white cursor-pointer"
 >
 <X className="h-4 w-4" />
 </button>
 )}
 <kbd className="hidden rounded border border-[#DCD3C6] dark:border-[#37332E] px-1.5 py-0.5 font-mono text-[10px] text-[#7E7367] sm:inline">
 /
 </kbd>
 <span className="h-6 w-px shrink-0 bg-[#DCD3C6] dark:bg-[#37332E]" aria-hidden="true" />
 <div className="relative shrink-0">
 <MapPin className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7E7367]" />
 <input
 type="text"
 list="city-options"
 value={selectedCity}
 onChange={(e) => {
 setSelectedCity(e.target.value);
 setHasSearched(true);
 }}
 placeholder="Locating..."
 aria-label="Filter by city"
 className="h-9 w-28 rounded-full bg-transparent pl-7 pr-2 text-xs text-[#191714] dark:text-[#F2EEE7] placeholder:text-[#7E7367] focus:outline-none dark:text-[#F2EEE7]"
 />
 <datalist id="city-options">
 {CITY_OPTIONS.map((c) => (
 <option key={c} value={c} />
 ))}
 </datalist>
 </div>
 <span className="h-6 w-px shrink-0 bg-[#DCD3C6] dark:bg-[#37332E]" aria-hidden="true" />
 <div className="relative shrink-0" ref={datePopoverRef}>
 <button
 type="button"
 onClick={() => setIsDatePopoverOpen((v) => !v)}
 aria-expanded={isDatePopoverOpen}
 className="inline-flex h-9 items-center gap-1.5 rounded-full bg-transparent px-2 text-xs font-medium text-[#635B50] hover:text-[#191714] dark:text-[#B3A89A] dark:hover:text-white cursor-pointer"
 >
 <Calendar className="h-3.5 w-3.5 text-[#7A5D34] dark:text-[#D4B27C]" aria-hidden="true" />
 <span className="tabular-nums">
 {formatDateShort(eventContext.startDate)} to {formatDateShort(eventContext.endDate)}
 </span>
 </button>
 {isDatePopoverOpen && (
 <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-4 z-30 dark:border-[#37332E] dark:bg-[#1C1A18] space-y-3">
 <label className="flex flex-col gap-1 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Start date
 <input
 type="date"
 value={eventContext.startDate}
 onChange={(e) => {
 updateEventContext({ startDate: e.target.value });
 setHasSearched(true);
 }}
 className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-2.5 py-1.5 text-xs text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none dark:border-[#37332E] dark:bg-[#26231F] dark:text-[#F2EEE7]"
 />
 </label>
 <label className="flex flex-col gap-1 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 End date
 <input
 type="date"
 min={eventContext.startDate}
 value={eventContext.endDate}
 onChange={(e) => {
 updateEventContext({ endDate: e.target.value });
 setHasSearched(true);
 }}
 className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-2.5 py-1.5 text-xs text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none dark:border-[#37332E] dark:bg-[#26231F] dark:text-[#F2EEE7]"
 />
 </label>
 <p className="text-[10px] text-[#635B50] dark:text-[#B3A89A]">
 Dates use YYYY-MM-DD. End date must be on or after start date.
 </p>
 {datesInvalid && (
 <p id="date-range-error" role="alert" className="text-[11px] text-[#991B1B]">
 End date must be on or after the start date.
 </p>
 )}
 <button
 type="button"
 onClick={() => setIsDatePopoverOpen(false)}
 disabled={datesInvalid}
 className="w-full rounded-sm bg-[#1E3A5F] py-1.5 text-xs font-semibold text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 Apply
 </button>
 </div>
 )}
 </div>
 {(hasSearched || hasActiveFilters) && (
 <>
 <span className="h-6 w-px shrink-0 bg-[#DCD3C6] dark:bg-[#37332E]" aria-hidden="true" />
 <button
 ref={filtersButtonRef}
 type="button"
 onClick={() => setIsFiltersOpen((v) => !v)}
 aria-expanded={isFiltersOpen}
 aria-controls="catalog-filters-drawer"
 className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm bg-[#1E3A5F] px-3.5 text-xs font-semibold text-white hover:bg-[#162D4A] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
 >
 <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Filters</span>
 {hasActiveFilters && (
 <span className="ml-0.5 rounded-full bg-[#1E3A5F] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
 {filteredProducts.length}
 </span>
 )}
 </button>
 </>
 )}
 </div>
 </div>
 </div>
 </div>

 {/* Collapsible filters drawer */}
 {isFiltersOpen && (
 <div
 ref={filtersDrawerRef}
 tabIndex={-1}
 id="catalog-filters-drawer"
 role="dialog"
 aria-modal="true"
 aria-labelledby="catalog-filters-title"
 className="mb-6 rounded-2xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-4 sm:p-5 dark:border-[#37332E] dark:bg-[#1C1A18] space-y-4"
 >
 <h2 id="catalog-filters-title" className="sr-only">
 Catalog filters
 </h2>
 <div
 role="tablist"
 aria-label="Filter equipment categories"
 className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
 >
 {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => {
 const active = selectedCategory === cat;
 const count = categoryCounts.get(cat) ?? 0;
 return (
 <button
 key={cat}
 type="button"
 role="tab"
 aria-selected={active}
 onClick={() => setSelectedCategory(cat)}
 className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-[#1E3A5F] text-white '
 : 'border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#635B50] dark:text-[#B3A89A] hover:border-[#1E3A5F]/50 hover:text-[#191714] dark:text-[#F2EEE7] dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#B3A89A] dark:hover:text-white'
 }`}
 >
 <span>{cat}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/80' : 'text-[#7E7367]'
 }`}
 >
 {count}
 </span>
 </button>
 );
 })}
 </div>

 <div className="flex flex-wrap items-center gap-2">
 <div className="relative">
 <select
 aria-label="Sort furnishings"
 value={sortBy}
 onChange={(e) =>
 setSortBy(
 e.target.value as
 | 'featured'
 | 'price_asc'
 | 'price_desc'
 | 'stock_desc'
 )
 }
 className="h-9 rounded-full border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] pl-3.5 pr-8 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F]/50 focus:border-[#1E3A5F] focus:outline-none transition-colors cursor-pointer appearance-none dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#F2EEE7]"
 >
 <option value="featured">Sort: Featured</option>
 <option value="price_asc">Price: Low to High</option>
 <option value="price_desc">Price: High to Low</option>
 <option value="stock_desc">Availability: High Stock</option>
 </select>
 <ArrowUpDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#635B50] dark:text-[#B3A89A]" />
 </div>

 <div className="relative">
 <select
 aria-label="Filter by rental supplier"
 value={catalogVendorFilter}
 onChange={(e) => setCatalogVendorFilter(e.target.value)}
 className="h-9 rounded-full border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] pl-3.5 pr-8 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F]/50 focus:border-[#1E3A5F] focus:outline-none transition-colors cursor-pointer appearance-none dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#F2EEE7]"
 >
 <option value="all">All Rental Houses</option>
 {vendors.map((v) => (
 <option key={v.id} value={v.id}>
 {v.name} ({vendorCounts.get(v.id) ?? 0})
 </option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#635B50] dark:text-[#B3A89A]" />
 </div>

 <button
 type="button"
 aria-pressed={onlyAvailable}
 onClick={() => setOnlyAvailable((v) => !v)}
 className={`inline-flex items-center gap-1.5 h-9 rounded-full border px-3 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
 onlyAvailable
 ? 'border-[#1E3A5F] bg-[#1E3A5F]/10 text-[#1E3A5F] font-semibold dark:border-blue-300 dark:text-blue-300'
 : 'border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F]/50 dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#B3A89A]'
 }`}
 >
 <span
 className={`h-2 w-2 rounded-full ${
 onlyAvailable ? 'bg-blue-500' : 'bg-stone-300 dark:bg-stone-600'
 }`}
 />
 <span>In Stock Only</span>
 </button>

 <div className="relative" ref={pricePopoverRef}>
 <button
 type="button"
 onClick={() => setIsPricePopoverOpen((v) => !v)}
 className={`inline-flex items-center gap-1.5 h-9 rounded-full border px-3 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
 parsedMinPrice !== null || parsedMaxPrice !== null
 ? 'border-[#1E3A5F] bg-[#1E3A5F]/10 text-[#1E3A5F] font-semibold dark:border-blue-300 dark:text-blue-300'
 : 'border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F]/50 dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#B3A89A]'
 }`}
 >
 <SlidersHorizontal className="h-3 w-3 text-[#7A5D34] dark:text-[#D4B27C]" />
 <span>
 {parsedMinPrice !== null || parsedMaxPrice !== null
 ? `${parsedMinPrice ? `> ${parsedMinPrice}` : ''} ${parsedMaxPrice ? `< ${parsedMaxPrice}` : ''}`
 : 'Price'}
 </span>
 <ChevronDown className="h-3 w-3 text-[#635B50] dark:text-[#B3A89A]" />
 </button>

 {isPricePopoverOpen && (
 <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-4 z-30 dark:border-[#37332E] dark:bg-[#1C1A18] animate-in fade-in zoom-in-95 duration-150">
 <div className="flex items-center justify-between pb-2 border-b border-[#DCD3C6] dark:border-[#37332E]">
 <span className="text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Price Filter (KES)
 </span>
 {(minPriceInput || maxPriceInput) && (
 <button
 type="button"
 onClick={() => {
 setMinPriceInput('');
 setMaxPriceInput('');
 }}
 className="text-[11px] text-[#1E3A5F] dark:text-blue-300 hover:underline cursor-pointer"
 >
 Clear
 </button>
 )}
 </div>
 <div className="mt-3 grid grid-cols-2 gap-2">
 <label className="flex flex-col gap-1 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Min (KES)
 <input
 type="number"
 step={500}
 value={minPriceInput}
 onChange={(e) => setMinPriceInput(e.target.value)}
 placeholder="0"
 className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-2.5 py-1.5 text-xs text-[#191714] dark:text-[#F2EEE7] tabular-nums focus:border-[#1E3A5F] focus:outline-none dark:border-[#37332E] dark:bg-[#26231F] dark:text-[#F2EEE7]"
 />
 </label>
 <label className="flex flex-col gap-1 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Max (KES)
 <input
 type="number"
 step={500}
 value={maxPriceInput}
 onChange={(e) => setMaxPriceInput(e.target.value)}
 placeholder="50,000+"
 className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-2.5 py-1.5 text-xs text-[#191714] dark:text-[#F2EEE7] tabular-nums focus:border-[#1E3A5F] focus:outline-none dark:border-[#37332E] dark:bg-[#26231F] dark:text-[#F2EEE7]"
 />
 </label>
 </div>

 <div className="mt-3 flex flex-wrap gap-1">
 <button
 type="button"
 onClick={() => {
 setMinPriceInput('');
 setMaxPriceInput('5000');
 }}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] px-2 py-0.5 text-[10px] text-[#635B50] dark:text-[#B3A89A] hover:bg-[#F6F2EC] dark:bg-[#26231F] dark:border-[#37332E] dark:text-[#B3A89A]"
 >
 &lt; 5k
 </button>
 <button
 type="button"
 onClick={() => {
 setMinPriceInput('5000');
 setMaxPriceInput('20000');
 }}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] px-2 py-0.5 text-[10px] text-[#635B50] dark:text-[#B3A89A] hover:bg-[#F6F2EC] dark:bg-[#26231F] dark:border-[#37332E] dark:text-[#B3A89A]"
 >
 5k – 20k
 </button>
 <button
 type="button"
 onClick={() => {
 setMinPriceInput('20000');
 setMaxPriceInput('');
 }}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] px-2 py-0.5 text-[10px] text-[#635B50] dark:text-[#B3A89A] hover:bg-[#F6F2EC] dark:bg-[#26231F] dark:border-[#37332E] dark:text-[#B3A89A]"
 >
 20k+
 </button>
 </div>

 <button
 type="button"
 onClick={() => setIsPricePopoverOpen(false)}
 className="mt-3.5 w-full rounded-sm bg-[#1E3A5F] py-1.5 text-xs font-semibold text-white hover:bg-[#162D4A] transition-colors cursor-pointer"
 >
 Apply
 </button>
 </div>
 )}
 </div>
 </div>
 </div>
 )}

 {/* Active Filters Summary (Only when filtered) */} {hasActiveFilters && (
 <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs mb-2">
 <span className="text-[#7E7367] dark:text-[#635B50] text-[11px] font-medium mr-1">
 Filtered by:
 </span>
 {selectedCategory !== 'All' && (
 <span className="inline-flex items-center gap-1 rounded-full bg-[#1E3A5F]/10 border border-[#1E3A5F]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#1E3A5F] dark:text-blue-300">
 {selectedCategory}
 <button
 type="button"
 onClick={() => setSelectedCategory('All')}
 className="hover:text-red-600 cursor-pointer"
 >
 <X className="h-3 w-3" />
 </button>
 </span>
 )}
 {catalogVendorFilter !== 'all' && (
 <span className="inline-flex items-center gap-1 rounded-full bg-[#1E3A5F]/10 border border-[#1E3A5F]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#1E3A5F] dark:text-blue-300">
 {vendorMap.get(catalogVendorFilter)?.name}
 <button
 type="button"
 onClick={() => setCatalogVendorFilter('all')}
 className="hover:text-red-600 cursor-pointer"
 >
 <X className="h-3 w-3" />
 </button>
 </span>
 )}
 {searchQuery && (
 <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-[#26231F] dark:border-[#37332E] dark:text-[#B3A89A]">
 "{searchQuery}"
 <button
 type="button"
 onClick={() => setSearchQuery('')}
 className="hover:text-red-600 cursor-pointer"
 >
 <X className="h-3 w-3" />
 </button>
 </span>
 )}
 {onlyAvailable && (
 <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300">
 In Stock Only
 <button
 type="button"
 onClick={() => setOnlyAvailable(false)}
 className="hover:text-red-600 cursor-pointer"
 >
 <X className="h-3 w-3" />
 </button>
 </span>
 )}
 {(parsedMinPrice !== null || parsedMaxPrice !== null) && (
 <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-[#26231F] dark:border-[#37332E] dark:text-[#B3A89A]">
 KES {parsedMinPrice ?? '0'} – {parsedMaxPrice ?? 'Any'}
 <button
 type="button"
 onClick={() => {
 setMinPriceInput('');
 setMaxPriceInput('');
 }}
 className="hover:text-red-600 cursor-pointer"
 >
 <X className="h-3 w-3" />
 </button>
 </span>
 )}
 <span className="text-[11px] text-[#7E7367] ml-1 tabular-nums">
 ({filteredProducts.length} items found)
 </span>
 </div>
 )}

 <h2 className="sr-only">Rental listings</h2>

 {/* Product grid */}
 {isInitialLoading ? (
 <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
 {Array.from({ length: 8 }).map((_, i) => (
 <div
 key={i}
 className="overflow-hidden rounded-2xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] dark:border-[#37332E] dark:bg-[#1C1A18]"
 >
 <div className="aspect-square w-full animate-pulse bg-[#EDE7DC] dark:bg-[#26231F]" />
 <div className="space-y-2 p-3">
 <div className="h-3 w-3/4 animate-pulse rounded bg-[#EDE7DC] dark:bg-[#26231F]" />
 <div className="h-3 w-1/2 animate-pulse rounded bg-[#EDE7DC] dark:bg-[#26231F]" />
 <div className="h-7 animate-pulse rounded-full bg-[#EDE7DC] dark:bg-[#26231F]" />
 </div>
 </div>
 ))}
 </div>
 ) : filteredProducts.length === 0 ? (
 <div className="mt-10 rounded-2xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-12 text-center animate-in fade-in duration-300 dark:border-[#37332E] dark:bg-[#1C1A18]">
 <svg className="mx-auto h-16 w-24 text-[#1E3A5F]/30 dark:text-blue-300/30" viewBox="0 0 120 60" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
 <path d="M10 50 L60 12 L110 50" />
 <line x1="60" y1="12" x2="60" y2="50" />
 <line x1="10" y1="50" x2="110" y2="50" strokeDasharray="3 3" />
 </svg>
 <p className="mt-3 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 No {searchQuery.trim() ? `matches for "${searchQuery.trim()}"` : 'rentals found'}
 </p>
 <p className="mt-2 text-xs text-[#635B50] dark:text-[#B3A89A] max-w-sm mx-auto">
 {selectedCity
 ? `Nothing available in ${selectedCity} for ${formatDateShort(eventContext.startDate)}.`
 : `Nothing available for ${formatDateShort(eventContext.startDate)}.`}{' '}
 Try another date or clear your filters.
 </p>
 <button
 type="button"
 onClick={resetAllFilters}
 className="mt-5 rounded-full bg-[#1E3A5F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162D4A] transition-colors cursor-pointer"
 >
 Reset All Filters
 </button>
 </div>
 ) : (
 <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 animate-in fade-in duration-300">
 {filteredProducts.map((product) => {
 const vendor = vendorMap.get(product.vendorId);
 const available = getAvailableStockForDates(
 product,
 eventContext.startDate,
 eventContext.endDate,
 quoteRequests
 );
 const selectedDuration = getSelectedDuration(product.id);
 const durationMeta = getDurationMeta(selectedDuration);
 const durationPrice = getProductDurationPrice(product, selectedDuration);
 const inBag = bagItemMap.get(product.id);

 return (
 <article
 key={product.id}
 className="group flex flex-col overflow-hidden rounded-2xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] transition-all duration-200 hover:-translate-y-0.5 hover: dark:border-[#37332E] dark:bg-[#1C1A18]"
 >
 <button
 type="button"
 onClick={() => openProductPage(product.id)}
 className="relative aspect-[4/3] w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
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
 {available > 0 && available <= 3 && (
 <span className="absolute top-2 left-2 rounded-full bg-[#1E3A5F]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1E3A5F] dark:bg-blue-300/20 dark:text-blue-300">
 Only {available} left
 </span>
 )}
 {product.isNew && (
 <span className="absolute top-2 right-2 rounded-full bg-[#1E3A5F] px-2 py-0.5 text-[10px] font-semibold text-white">
 New
 </span>
 )}
 </button>
 <button
 type="button"
 aria-label={compareIds.includes(product.id) ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
 aria-pressed={compareIds.includes(product.id)}
 onClick={(e) => {
 compareReturnFocusRef.current = e.currentTarget;
 setCompareIds((prev) => {
 if (prev.includes(product.id)) return prev.filter((id) => id !== product.id);
 if (prev.length >= 3) return prev;
 return [...prev, product.id];
 });
 }}
 disabled={!compareIds.includes(product.id) && compareIds.length >= 3}
 className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-md cursor-pointer disabled:opacity-40"
 >
 <span
 className={`flex h-6 w-6 items-center justify-center rounded-md border text-[10px] font-bold ${
 compareIds.includes(product.id)
 ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
 : 'border-white/70 bg-white/85 text-[#635B50] hover:border-[#1E3A5F] hover:text-[#1E3A5F]'
 }`}
 >
 {compareIds.includes(product.id) ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : '+'}
 </span>
 </button>

 <div className="flex flex-1 flex-col gap-2 p-3">
 <div className="flex items-start justify-between gap-2">
 <h3 className="text-sm font-semibold leading-snug text-[#191714] dark:text-[#F2EEE7] line-clamp-2">
 <button
 type="button"
 onClick={() => openProductPage(product.id)}
 className="text-left hover:text-[#1E3A5F] dark:hover:text-blue-300 transition-colors cursor-pointer"
 >
 {product.name}
 </button>
 </h3>
 <span className="font-mono text-sm font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums shrink-0">
 {formatCurrency(durationPrice)}
 <span className="text-[10px] font-normal text-[#635B50] dark:text-[#B3A89A]">
 {' '}/ {durationMeta.unitLabel}
 </span>
 </span>
 </div>

 <button
 type="button"
 disabled={available === 0}
 onClick={() => {
 addToBag(product.id, product.minOrderQty, selectedDuration);
 setJustAddedId(product.id);
 if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
 addedTimerRef.current = setTimeout(() => setJustAddedId(null), 1500);
 }}
 className="mt-auto w-full rounded-sm bg-[#1E3A5F] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#162D4A] disabled:cursor-not-allowed disabled:bg-[#DCD3C6] disabled:text-[#635B50] dark:disabled:bg-[#37332E] dark:disabled:text-[#635B50] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
 >
 {available === 0
 ? 'Booked Out'
 : justAddedId === product.id
 ? 'Added to Quote'
 : inBag
 ? `In Bag (${inBag.quantity})`
 : 'Add to Quote'}
 </button>
 </div>
 </article>
 );
 })}
 </div>
 )}
 </section>

 {showBackToTop && (
 <button
 type="button"
 onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
 aria-label="Back to top"
 className={`fixed right-6 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#F2EEE7] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A5F] ${
 quoteBag.length > 0 ? 'bottom-24' : 'bottom-6'
 }`}
 >
 ↑
 </button>
 )}

 <a
 href="mailto:help@atelierpavilion.co.ke"
 className={`fixed left-6 z-40 inline-flex items-center gap-1.5 rounded-full border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-2 text-xs font-medium text-[#635B50] dark:text-[#B3A89A] hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#B3A89A] dark:hover:text-blue-300 cursor-pointer ${
 quoteBag.length > 0 ? 'bottom-24' : 'bottom-6'
 }`}
 >
 Need help?
 </a>

 {recentlyViewedIds.length > 0 && (
 <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-12">
 <h2 className="font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Recently viewed
 </h2>
 <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
 {recentlyViewedIds
 .map((id) => products.find((p) => p.id === id))
 .filter(Boolean)
 .slice(0, 4)
 .map((p) => (
 <button
 key={p!.id}
 type="button"
 onClick={() => openProductPage(p!.id)}
 className="flex items-center gap-2 rounded-2xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-2 text-left transition-colors hover:border-[#1E3A5F] dark:border-[#37332E] dark:bg-[#1C1A18] cursor-pointer"
 >
 <div className="h-10 w-10 shrink-0 overflow-hidden rounded-sm bg-[#EDE7DC] dark:bg-[#26231F]">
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
 <span className="text-[11px] font-medium text-[#191714] dark:text-[#F2EEE7] line-clamp-2">
 {p!.name}
 </span>
 </button>
 ))}
 </div>
 </section>
 )}

 {/* Compare tray */}
 {compareProducts.length > 0 && !isCompareOpen && (
 <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] px-3 py-2 dark:bg-[#1C1A18]">
 <span className="pl-2 text-xs font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {compareProducts.length} selected
 </span>
 <button
 type="button"
 onClick={() => setIsCompareOpen(true)}
 disabled={compareProducts.length < 2}
 className="rounded-sm bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 Compare
 </button>
 <button
 type="button"
 onClick={() => setCompareIds([])}
 aria-label="Clear comparison"
 className="flex h-11 w-11 items-center justify-center rounded-full text-[#635B50] hover:bg-[#EDE7DC] dark:text-[#B3A89A] dark:hover:bg-[#26231F] cursor-pointer"
 >
 <X className="h-4 w-4" aria-hidden="true" />
 </button>
 </div>
 )}

 {isCompareOpen && compareProducts.length > 0 && (
 <div
 className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
 onMouseDown={(e) => { if (e.target === e.currentTarget) setIsCompareOpen(false); }}
 >
 <div
 ref={compareDialogRef}
 tabIndex={-1}
 role="dialog"
 aria-modal="true"
 aria-labelledby="compare-title"
 className="max-h-[85vh] w-full max-w-4xl overflow-auto rounded-2xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] p-5 dark:bg-[#1C1A18]"
 >
 <div className="mb-4 flex items-center justify-between gap-4">
 <h2 id="compare-title" className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Compare rentals
 </h2>
 <button
 ref={compareCloseRef}
 type="button"
 onClick={() => setIsCompareOpen(false)}
 aria-label="Close comparison"
 className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCD3C6] dark:border-[#37332E] text-[#635B50] dark:text-[#B3A89A] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] cursor-pointer"
 >
 <X className="h-4 w-4" aria-hidden="true" />
 </button>
 </div>
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Product comparison</caption>
 <thead>
 <tr>
 <th scope="col" className="w-32 border-b border-[#DCD3C6] dark:border-[#37332E] pb-3 pr-3 align-top font-medium text-[#635B50] dark:text-[#B3A89A]">Item</th>
 {compareProducts.map((p) => (
 <th scope="col" key={p.id} className="border-b border-[#DCD3C6] dark:border-[#37332E] pb-3 pr-3 align-top">
 <span className="block font-semibold text-[#191714] dark:text-[#F2EEE7]">{p.name}</span>
 <button
 type="button"
 onClick={() => setCompareIds((prev) => prev.filter((id) => id !== p.id))}
 className="mt-1 text-[11px] font-medium text-[#635B50] underline dark:text-[#B3A89A] cursor-pointer"
 >
 Remove
 </button>
 </th>
 ))}
 </tr>
 </thead>
 <tbody className="divide-y divide-[#DCD3C6] dark:divide-[#37332E]">
 {[
 { label: 'Price', render: (p: (typeof compareProducts)[number]) => (
 <span className="font-mono font-semibold tabular-nums text-[#191714] dark:text-[#F2EEE7]">
 {formatCurrency(getProductDurationPrice(p, defaultDuration))} / {getDurationMeta(defaultDuration).unitLabel}
 </span>
 ) },
 { label: 'Available', render: (p: (typeof compareProducts)[number]) => (
 <span className="font-mono tabular-nums text-[#191714] dark:text-[#F2EEE7]">
 {getAvailableStockForDates(p, eventContext.startDate, eventContext.endDate, quoteRequests)} units
 </span>
 ) },
 { label: 'Supplier', render: (p: (typeof compareProducts)[number]) => (
 <span className="text-[#635B50] dark:text-[#B3A89A]">{vendorMap.get(p.vendorId)?.name ?? 'Not listed'}</span>
 ) },
 { label: 'Category', render: (p: (typeof compareProducts)[number]) => (
 <span className="text-[#635B50] dark:text-[#B3A89A]">{p.category}</span>
 ) },
 { label: 'Minimum order', render: (p: (typeof compareProducts)[number]) => (
 <span className="font-mono tabular-nums text-[#635B50] dark:text-[#B3A89A]">{p.minOrderQty}</span>
 ) },
 ].map((row) => (
 <tr key={row.label}>
 <th scope="row" className="py-3 pr-3 align-top font-medium text-[#635B50] dark:text-[#B3A89A]">{row.label}</th>
 {compareProducts.map((p) => (
 <td key={p.id} className="py-3 pr-3 align-top">{row.render(p)}</td>
 ))}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 )}

 {quoteBag.length > 0 && (
 <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] px-4 py-3 flex items-center justify-between gap-3 dark:bg-[#1C1A18]">
 <div className="min-w-0">
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 {quoteBag.reduce((a, b) => a + b.quantity, 0)} items in quote
 </p>
 <p className="font-mono text-base font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(bagTotal)}
 </p>
 </div>
 <button
 type="button"
 onClick={openQuoteBagDrawer}
 className="rounded-full bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162D4A] cursor-pointer"
 >
 Review quote
 </button>
 </div>
 )}
 </div>
 );
};
