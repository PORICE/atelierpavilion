import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { PRODUCT_CATEGORIES } from '../data/seedData';
import { ProductCategory, RentalDuration } from '../types/rental';
import {
  formatCurrency,
  getAvailableStockForDates,
  getDurationMeta,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';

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
  } = useMarketplace();

  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'stock_desc'>('featured');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [isPricePopoverOpen, setIsPricePopoverOpen] = useState(false);
  const [cardDurations, setCardDurations] = useState<Record<string, RentalDuration>>({});

  const pricePopoverRef = useRef<HTMLDivElement>(null);

  // Close price popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        pricePopoverRef.current &&
        !pricePopoverRef.current.contains(event.target as Node)
      ) {
        setIsPricePopoverOpen(false);
      }
    };

    if (isPricePopoverOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isPricePopoverOpen]);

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
    searchQuery.trim() !== '' ||
    parsedMinPrice !== null ||
    parsedMaxPrice !== null ||
    onlyAvailable ||
    sortBy !== 'featured';

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setCatalogVendorFilter('all');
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

  return (
    <div id="rental-catalog-grid" className="w-full">
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5 pb-12">
        {/* Streamlined, Minimal Discovery Toolbar */}
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between pb-3 border-b border-[#E4DDD3]/70 dark:border-[#32323A]/70">
            {/* Category Navigation Tabs */}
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
                        ? 'bg-[#1C4532] text-white shadow-xs'
                        : 'border border-[#E4DDD3] bg-white text-[#6B645C] hover:border-[#1C4532]/50 hover:text-[#1C1917] dark:border-[#32323A] dark:bg-[#1B1B1F] dark:text-[#A1A1AA] dark:hover:text-white'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        active ? 'text-white/80' : 'text-[#8C827A]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quiet, Minimal Search Field & Filters */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Clean Minimal Search Input */}
              <div className="relative w-44 sm:w-56 focus-within:w-64 transition-all duration-200">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8C827A]" />
                <input
                  type="text"
                  aria-label="Search catalog"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search catalog..."
                  className="h-8.5 w-full rounded-full border border-[#E4DDD3] bg-white pl-8 pr-7 text-xs text-[#1C1917] placeholder:text-[#8C827A] focus:border-[#1C4532] focus:outline-none dark:border-[#32323A] dark:bg-[#1B1B1F] dark:text-[#F4F4F5] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#1C1917] dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Sort Filter Dropdown */}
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
                  className="h-8.5 rounded-full border border-[#E4DDD3] bg-white pl-3.5 pr-8 text-xs font-medium text-[#1C1917] hover:border-[#1C4532]/50 focus:border-[#1C4532] focus:outline-none transition-colors cursor-pointer appearance-none dark:border-[#32323A] dark:bg-[#1B1B1F] dark:text-[#F4F4F5]"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="stock_desc">Availability: High Stock</option>
                </select>
                <ArrowUpDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#6B645C] dark:text-[#A1A1AA]" />
              </div>

              {/* Supplier Dropdown */}
              <div className="relative hidden sm:block">
                <select
                  aria-label="Filter by rental supplier"
                  value={catalogVendorFilter}
                  onChange={(e) => setCatalogVendorFilter(e.target.value)}
                  className="h-8.5 rounded-full border border-[#E4DDD3] bg-white pl-3.5 pr-8 text-xs font-medium text-[#1C1917] hover:border-[#1C4532]/50 focus:border-[#1C4532] focus:outline-none transition-colors cursor-pointer appearance-none dark:border-[#32323A] dark:bg-[#1B1B1F] dark:text-[#F4F4F5]"
                >
                  <option value="all">All Rental Houses</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B645C] dark:text-[#A1A1AA]" />
              </div>

              {/* In-Stock Only Pill */}
              <button
                type="button"
                aria-pressed={onlyAvailable}
                onClick={() => setOnlyAvailable((v) => !v)}
                className={`inline-flex items-center gap-1.5 h-8.5 rounded-full border px-3 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  onlyAvailable
                    ? 'border-[#1C4532] bg-[#1C4532]/10 text-[#1C4532] font-semibold dark:border-emerald-400 dark:text-emerald-400'
                    : 'border-[#E4DDD3] bg-white text-[#6B645C] hover:text-[#1C1917] hover:border-[#1C4532]/50 dark:border-[#32323A] dark:bg-[#1B1B1F] dark:text-[#A1A1AA]'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    onlyAvailable ? 'bg-emerald-600' : 'bg-stone-300 dark:bg-stone-600'
                  }`}
                />
                <span>In Stock Only</span>
              </button>

              {/* Price Filter Popover */}
              <div className="relative" ref={pricePopoverRef}>
                <button
                  type="button"
                  onClick={() => setIsPricePopoverOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 h-8.5 rounded-full border px-3 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    parsedMinPrice !== null || parsedMaxPrice !== null
                      ? 'border-[#1C4532] bg-[#1C4532]/10 text-[#1C4532] font-semibold dark:border-emerald-400 dark:text-emerald-400'
                      : 'border-[#E4DDD3] bg-white text-[#6B645C] hover:text-[#1C1917] hover:border-[#1C4532]/50 dark:border-[#32323A] dark:bg-[#1B1B1F] dark:text-[#A1A1AA]'
                  }`}
                >
                  <SlidersHorizontal className="h-3 w-3 text-[#9A7B4F]" />
                  <span>
                    {parsedMinPrice !== null || parsedMaxPrice !== null
                      ? `${parsedMinPrice ? `> ${parsedMinPrice}` : ''} ${parsedMaxPrice ? `< ${parsedMaxPrice}` : ''}`
                      : 'Price'}
                  </span>
                  <ChevronDown className="h-3 w-3 text-[#6B645C] dark:text-[#A1A1AA]" />
                </button>

                {isPricePopoverOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-[#E4DDD3] bg-white p-4 shadow-xl z-30 dark:border-[#32323A] dark:bg-[#1B1B1F] animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E4DDD3] dark:border-[#32323A]">
                      <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F4F4F5]">
                        Price Filter (KES)
                      </span>
                      {(minPriceInput || maxPriceInput) && (
                        <button
                          type="button"
                          onClick={() => {
                            setMinPriceInput('');
                            setMaxPriceInput('');
                          }}
                          className="text-[11px] text-[#1C4532] dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <label className="flex flex-col gap-1 text-[11px] text-[#6B645C] dark:text-[#A1A1AA]">
                        Min (KES)
                        <input
                          type="number"
                          step={500}
                          value={minPriceInput}
                          onChange={(e) => setMinPriceInput(e.target.value)}
                          placeholder="0"
                          className="rounded-lg border border-[#E4DDD3] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1C1917] tabular-nums focus:border-[#1C4532] focus:outline-none dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#F4F4F5]"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-[11px] text-[#6B645C] dark:text-[#A1A1AA]">
                        Max (KES)
                        <input
                          type="number"
                          step={500}
                          value={maxPriceInput}
                          onChange={(e) => setMaxPriceInput(e.target.value)}
                          placeholder="50,000+"
                          className="rounded-lg border border-[#E4DDD3] bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#1C1917] tabular-nums focus:border-[#1C4532] focus:outline-none dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#F4F4F5]"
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
                        className="rounded-md border border-[#E4DDD3] px-2 py-0.5 text-[10px] text-[#6B645C] hover:bg-[#FAF8F5] dark:border-[#32323A] dark:text-[#A1A1AA]"
                      >
                        &lt; 5k
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMinPriceInput('5000');
                          setMaxPriceInput('20000');
                        }}
                        className="rounded-md border border-[#E4DDD3] px-2 py-0.5 text-[10px] text-[#6B645C] hover:bg-[#FAF8F5] dark:border-[#32323A] dark:text-[#A1A1AA]"
                      >
                        5k – 20k
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMinPriceInput('20000');
                          setMaxPriceInput('');
                        }}
                        className="rounded-md border border-[#E4DDD3] px-2 py-0.5 text-[10px] text-[#6B645C] hover:bg-[#FAF8F5] dark:border-[#32323A] dark:text-[#A1A1AA]"
                      >
                        20k+
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsPricePopoverOpen(false)}
                      className="mt-3.5 w-full rounded-lg bg-[#1C4532] py-1.5 text-xs font-semibold text-white hover:bg-[#153526] transition-colors cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>

              {/* Reset All Filters Button */}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 h-8.5 rounded-full border border-stone-200 bg-stone-100 px-3 text-xs font-medium text-stone-600 hover:text-stone-900 transition-colors cursor-pointer dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#A1A1AA] dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Active Filters Summary (Only when filtered) */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs">
              <span className="text-[#8C827A] dark:text-[#71717A] text-[11px] font-medium mr-1">
                Filtered by:
              </span>
              {selectedCategory !== 'All' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1C4532]/10 border border-[#1C4532]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#1C4532] dark:text-emerald-400">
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
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1C4532]/10 border border-[#1C4532]/20 px-2.5 py-0.5 text-[11px] font-medium text-[#1C4532] dark:text-emerald-400">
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
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-[#25252A] dark:border-[#32323A] dark:text-[#A1A1AA]">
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
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 border border-stone-200 px-2.5 py-0.5 text-[11px] font-medium text-stone-700 dark:bg-[#25252A] dark:border-[#32323A] dark:text-[#A1A1AA]">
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
              <span className="text-[11px] text-[#8C827A] ml-1 tabular-nums">
                ({filteredProducts.length} items found)
              </span>
            </div>
          )}
        </div>

        {/* 3-Column Luxury Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#E4DDD3] bg-white p-12 text-center shadow-xs dark:border-[#32323A] dark:bg-[#1B1B1F]">
            <p className="font-editorial text-2xl font-semibold text-[#1C1917] dark:text-[#F4F4F5]">
              No matching furnishings found
            </p>
            <p className="mt-2 text-xs text-[#6B645C] dark:text-[#A1A1AA] max-w-sm mx-auto">
              Try searching with different keywords or clearing active filters.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 rounded-full bg-[#1C4532] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#153526] transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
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
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DDD3] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md dark:border-[#32323A] dark:bg-[#1B1B1F]"
                >
                  <button
                    type="button"
                    onClick={() => openProductPage(product.id)}
                    className="aspect-[4/3] w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1C4532]"
                  >
                    <ProductVisual
                      imageUrl={product.imageUrl}
                      visualPreset={product.visualPreset}
                      name={product.name}
                      category={product.category}
                      dimensions={product.dimensions}
                      className="h-full w-full"
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[#6B645C] dark:text-[#A1A1AA] truncate">
                          <span>Supplied by </span>
                          <button
                            type="button"
                            onClick={() => openVendorProfile(product.vendorId)}
                            className="font-medium text-[#1C4532] underline decoration-[#1C4532]/30 underline-offset-4 hover:decoration-[#1C4532] dark:text-emerald-400 cursor-pointer"
                          >
                            {vendor?.name ?? 'Partner Supplier'}
                          </button>
                        </p>
                        <span className="text-[11px] font-medium text-[#8C827A] dark:text-[#71717A] shrink-0">
                          {product.category}
                        </span>
                      </div>

                      <h3 className="mt-2 text-base font-semibold leading-snug text-[#1C1917] dark:text-[#F4F4F5]">
                        <button
                          type="button"
                          onClick={() => openProductPage(product.id)}
                          className="text-left hover:text-[#1C4532] dark:hover:text-emerald-400 transition-colors cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>

                      {/* Rental Duration Selector */}
                      <div
                        role="group"
                        aria-label={`Rental duration for ${product.name}`}
                        className="mt-3.5 grid grid-cols-3 gap-1 rounded-xl bg-[#FAF8F5] p-1 border border-[#E4DDD3]/60 dark:border-[#32323A] dark:bg-[#25252A]"
                      >
                        {RENTAL_DURATIONS.map((opt) => {
                          const isSelected = selectedDuration === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => handleSelectDuration(product.id, opt.id)}
                              className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                                isSelected
                                  ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#1B1B1F] dark:text-white'
                                  : 'text-[#6B645C] hover:text-[#1C1917] dark:text-[#A1A1AA] dark:hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#F2EFE9] pt-4 dark:border-[#2A2A30]">
                      <div>
                        <span className="font-mono text-base font-semibold text-[#1C1917] dark:text-[#F4F4F5] tabular-nums">
                          {formatCurrency(durationPrice)}
                        </span>
                        <span className="text-xs text-[#6B645C] dark:text-[#A1A1AA]">
                          {' '}
                          / {durationMeta.unitLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={available === 0}
                        onClick={() =>
                          addToBag(product.id, product.minOrderQty, selectedDuration)
                        }
                        className="rounded-full bg-[#1C4532] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#153526] disabled:cursor-not-allowed disabled:bg-[#E4DDD3] disabled:text-[#6B645C] dark:disabled:bg-[#32323A] dark:disabled:text-[#71717A] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {available === 0
                          ? 'Booked Out'
                          : inBag
                            ? `In Bag (${inBag.quantity})`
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
    </div>
  );
};
