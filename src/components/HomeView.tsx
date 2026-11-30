import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Layers,
  MapPin,
  Search,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { PRODUCT_CATEGORIES } from '../data/seedData';
import { ProductCategory } from '../types/rental';
import { formatCurrency } from '../utils/pricing';
import { matchesSearchTerm, ROTATING_SEARCH_TERMS } from '../utils/searchTerms';

const CITY_OPTIONS = [
  'Nairobi',
  'Mombasa',
  'Kisumu',
  'Nakuru',
  'Eldoret',
  'Thika',
  'Nanyuki',
];

const POPULAR_SEARCHES = [
  'Chairs',
  'Tents',
  'Lighting',
  'Suppliers',
  'DJs',
  'Money Queens',
  'Inflatable Castles',
  'Balloons',
  'Tables',
  'Photo Booths',
];

type SuggestionItem =
  | {
      id: string;
      kind: 'query';
      label: string;
      subtitle?: string;
      query: string;
      category?: ProductCategory | 'All';
    }
  | {
      id: string;
      kind: 'category';
      label: string;
      subtitle: string;
      category: ProductCategory;
    }
  | {
      id: string;
      kind: 'vendor';
      label: string;
      subtitle: string;
      query: string;
    }
  | {
      id: string;
      kind: 'product';
      label: string;
      subtitle: string;
      priceLabel: string;
      productId: string;
    };

function renderHighlightedMatch(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <strong className="font-bold text-[#20232B] dark:text-white">
        {text.slice(idx, idx + trimmed.length)}
      </strong>
      {text.slice(idx + trimmed.length)}
    </>
  );
}

export const HomeView: React.FC = () => {
  const {
    products,
    vendors,
    eventContext,
    openCatalogSearch,
    openProductPage,
  } = useMarketplace();

  const [selectedCity, setSelectedCity] = useState<string>('Nairobi');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [selectedDate, setSelectedDate] = useState<string>(eventContext.startDate);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [rotatingTermIndex, setRotatingTermIndex] = useState<number>(0);

  const searchShellRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasTyped = searchQuery.trim().length > 0;
  const rotatingSearchTerm = ROTATING_SEARCH_TERMS[rotatingTermIndex] ?? 'chairs';

  const vendorMap = useMemo(() => {
    const map = new Map<string, (typeof vendors)[number]>();
    for (const v of vendors) map.set(v.id, v);
    return map;
  }, [vendors]);

  const suggestions = useMemo<SuggestionItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const items: SuggestionItem[] = [];
    const seenLabels = new Set<string>();

    // 1. Matching categories
    for (const cat of PRODUCT_CATEGORIES) {
      if (matchesSearchTerm(cat, q)) {
        const count = products.filter((p) => p.isActive && p.category === cat).length;
        items.push({
          id: `cat-${cat}`,
          kind: 'category',
          label: cat,
          subtitle: `Category · ${count} rentals`,
          category: cat,
        });
        seenLabels.add(cat.toLowerCase());
      }
    }

    // 2. Matching popular / keyword completions
    for (const term of POPULAR_SEARCHES) {
      if (matchesSearchTerm(term, q) && !seenLabels.has(term.toLowerCase())) {
        items.push({
          id: `pop-${term}`,
          kind: 'query',
          label: term,
          subtitle: selectedCity ? `Popular in ${selectedCity}` : 'Popular search',
          query: term,
        });
        seenLabels.add(term.toLowerCase());
      }
    }

    // 3. Matching rotating search prompts
    for (const term of ROTATING_SEARCH_TERMS) {
      if (items.length >= 4) break;
      const normalized = term.toLowerCase();
      if (normalized.includes(q) && !seenLabels.has(normalized)) {
        items.push({
          id: `rotate-${normalized}-${items.length}`,
          kind: 'query',
          label: term,
          subtitle: `Try searching ${selectedCity ? `in ${selectedCity}` : 'the catalog'}`,
          query: term,
        });
        seenLabels.add(normalized);
      }
    }

    // 4. Matching suppliers
    for (const v of vendors) {
      if (
        matchesSearchTerm(`${v.name} ${v.specialty} ${v.city} supplier`, q)
      ) {
        if (!seenLabels.has(v.name.toLowerCase())) {
          items.push({
            id: `vendor-${v.id}`,
            kind: 'vendor',
            label: v.name,
            subtitle: `Supplier · ${v.city}`,
            query: v.name,
          });
          seenLabels.add(v.name.toLowerCase());
        }
      }
      if (items.length >= 4) break;
    }

    // 5. Matching active equipment items (prioritizing active pill filters)
    const activeProducts = products.filter((p) => p.isActive);
    const matchingProducts = activeProducts
      .filter((p) => {
        const vendor = vendorMap.get(p.vendorId);
        const hay = `${p.name} ${p.category} ${p.material} ${p.description} ${vendor?.name ?? ''} ${vendor?.city ?? ''} supplier`;
        return matchesSearchTerm(hay, q);
      })
      .sort((a, b) => {
        const aCity = vendorMap.get(a.vendorId)?.city === selectedCity ? 1 : 0;
        const bCity = vendorMap.get(b.vendorId)?.city === selectedCity ? 1 : 0;
        const aCat = selectedCategory === 'All' || a.category === selectedCategory ? 1 : 0;
        const bCat = selectedCategory === 'All' || b.category === selectedCategory ? 1 : 0;
        return bCity + bCat - (aCity + aCat);
      })
      .slice(0, 4);

    for (const p of matchingProducts) {
      const v = vendorMap.get(p.vendorId);
      items.push({
        id: `prod-${p.id}`,
        kind: 'product',
        label: p.name,
        subtitle: `${p.category} · ${v?.name ?? 'Supplier'}${v?.city ? ` (${v.city})` : ''}`,
        priceLabel: `${formatCurrency(p.dailyRate)} / day`,
        productId: p.id,
      });
    }

    // 6. Fallback direct search query option at bottom
    if (!seenLabels.has(q)) {
      items.push({
        id: 'exact-query',
        kind: 'query',
        label: searchQuery.trim(),
        subtitle: `Search all${selectedCategory !== 'All' ? ` ${selectedCategory}` : ' rentals'}${selectedCity ? ` in ${selectedCity}` : ''}`,
        query: searchQuery.trim(),
        category: selectedCategory,
      });
    }

    return items.slice(0, 7);
  }, [
    searchQuery,
    products,
    vendors,
    vendorMap,
    selectedCity,
    selectedCategory,
  ]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [searchQuery]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (
        searchShellRef.current &&
        !searchShellRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    if (hasTyped || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setRotatingTermIndex((index) => (index + 1) % ROTATING_SEARCH_TERMS.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [hasTyped]);

  const runSearch = (override?: {
    query?: string;
    city?: string;
    category?: 'All' | ProductCategory;
  }) => {
    setIsDropdownOpen(false);
    openCatalogSearch({
      query: override?.query !== undefined ? override.query : searchQuery,
      city: override?.city !== undefined ? override.city : selectedCity,
      category: override?.category !== undefined ? override.category : selectedCategory,
      startDate: selectedDate || undefined,
    });
  };

  const handleSelectSuggestion = (item: SuggestionItem) => {
    setIsDropdownOpen(false);
    if (item.kind === 'product') {
      openProductPage(item.productId);
      return;
    }
    if (item.kind === 'category') {
      openCatalogSearch({
        query: '',
        city: selectedCity,
        category: item.category,
        startDate: selectedDate || undefined,
      });
      return;
    }
    openCatalogSearch({
      query: item.query,
      city: selectedCity,
      category: item.kind === 'query' && item.category ? item.category : selectedCategory,
      startDate: selectedDate || undefined,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isDropdownOpen && activeIndex >= 0 && suggestions[activeIndex]) {
      handleSelectSuggestion(suggestions[activeIndex]);
      return;
    }
    runSearch();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!hasTyped || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIsDropdownOpen(true);
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIsDropdownOpen(true);
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setIsDropdownOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div className="relative flex flex-1 min-h-0 w-full flex-col items-center justify-center bg-transparent px-4 sm:px-6 py-3 sm:py-5">
      {/* Search-First Centerpiece */}
      <div className="relative z-20 w-full max-w-4xl pb-2">
        <div className="text-center mb-4 sm:mb-5">
          <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#525C6E] dark:text-[#9CA3AF]">
            Curated Event Rentals Across Kenya
          </p>
          <h1 className="mt-1.5 text-[clamp(1.65rem,4vw,3.1rem)] font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] text-balance leading-[1.1]">
            What are you looking for today?
          </h1>
        </div>

        {/* Sleek Unified Pill Search Console + Google-Style Autocomplete */}
        <p id="home-search-hint" className="sr-only">
          Search examples include chairs, tents, lighting, suppliers, DJs, money queens,
          inflatable castles, and balloons.
        </p>
        <div ref={searchShellRef} className="relative w-full">
          <form
            onSubmit={handleSubmit}
            aria-label="Search event rentals"
            className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-0 rounded-2xl md:rounded-full border border-[#CBD2DE] dark:border-[#323846] bg-[#FAF7F2] dark:bg-[#181B22] px-2.5 py-2 md:px-2 md:py-1.5 focus-within:border-[#1E3A5F] dark:focus-within:border-[#A8CCF5] focus-within:ring-4 focus-within:ring-[#1E3A5F]/10 transition-all"
          >
            {/* Primary Keyword Segment */}
            <div className="flex flex-1 min-w-0 items-center gap-2.5 px-2.5 md:pl-4 md:pr-3 min-h-[42px] md:min-h-[46px]">
              <Search
                className="h-4 w-4 shrink-0 text-[#1E3A5F] dark:text-[#A8CCF5]"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                id="home-search-input"
                type="text"
                role="combobox"
                aria-label="Search catalog"
                aria-describedby="home-search-hint"
                aria-expanded={isDropdownOpen && hasTyped && suggestions.length > 0}
                aria-controls="home-search-suggestions"
                aria-autocomplete="list"
                autoComplete="off"
                value={searchQuery}
                onFocus={() => {
                  if (searchQuery.trim()) setIsDropdownOpen(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  setIsDropdownOpen(val.trim().length > 0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder={`Search ${rotatingSearchTerm}...`}
                className="h-10 min-w-0 flex-1 bg-transparent text-sm sm:text-[15px] text-[#20232B] dark:text-[#F4F5F7] placeholder:text-[#525C6E] dark:placeholder:text-[#9CA3AF] focus:outline-none"
              />
              {hasTyped ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsDropdownOpen(false);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="rounded-full p-1 text-[#525C6E] hover:bg-[#F3F0EA] hover:text-[#20232B] dark:text-[#9CA3AF] dark:hover:bg-[#232732] dark:hover:text-white cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  /
                </kbd>
              )}
            </div>

            {/* Subtle Hairline Divider */}
            <div className="hidden md:block h-6 w-px shrink-0 bg-[#CBD2DE] dark:bg-[#272B36]" />

            {/* Inline Filter Controls inside Pill (City · Category · Event Date) */}
            <div className="grid grid-cols-3 md:flex md:items-center gap-1 md:gap-0 border-t border-[#CBD2DE]/70 dark:border-[#272B36] pt-1.5 md:border-t-0 md:pt-0">
              {/* City */}
              <div className="relative flex items-center px-2 md:px-3 min-h-[38px] md:min-h-[46px] rounded-xl md:rounded-none hover:bg-[#F3F0EA]/60 dark:hover:bg-[#1F242D]/60 transition-colors">
                <MapPin
                  className="h-3.5 w-3.5 shrink-0 text-[#525C6E] dark:text-[#9CA3AF]"
                  aria-hidden="true"
                />
                <select
                  aria-label="Select event city"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="h-9 w-full md:w-[104px] appearance-none bg-transparent pl-1.5 pr-4 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] focus:outline-none cursor-pointer truncate"
                >
                  <option value="">All Cities</option>
                  {CITY_OPTIONS.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-1.5 md:right-2 h-3 w-3 text-[#525C6E] dark:text-[#9CA3AF]"
                  aria-hidden="true"
                />
              </div>

              <div className="hidden md:block h-6 w-px shrink-0 bg-[#CBD2DE] dark:bg-[#272B36]" />

              {/* Category */}
              <div className="relative flex items-center px-2 md:px-3 min-h-[38px] md:min-h-[46px] rounded-xl md:rounded-none hover:bg-[#F3F0EA]/60 dark:hover:bg-[#1F242D]/60 transition-colors">
                <Layers
                  className="h-3.5 w-3.5 shrink-0 text-[#525C6E] dark:text-[#9CA3AF]"
                  aria-hidden="true"
                />
                <select
                  aria-label="Select rental category"
                  value={selectedCategory}
                  onChange={(e) =>
                    setSelectedCategory(e.target.value as 'All' | ProductCategory)
                  }
                  className="h-9 w-full md:w-[126px] appearance-none bg-transparent pl-1.5 pr-4 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] focus:outline-none cursor-pointer truncate"
                >
                  <option value="All">All Categories</option>
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-1.5 md:right-2 h-3 w-3 text-[#525C6E] dark:text-[#9CA3AF]"
                  aria-hidden="true"
                />
              </div>

              <div className="hidden md:block h-6 w-px shrink-0 bg-[#CBD2DE] dark:bg-[#272B36]" />

              {/* Event Date */}
              <label className="flex items-center gap-1.5 px-2 md:px-3 min-h-[38px] md:min-h-[46px] rounded-xl md:rounded-full hover:bg-[#F3F0EA]/60 dark:hover:bg-[#1F242D]/60 transition-colors cursor-pointer">
                <Calendar
                  className="h-3.5 w-3.5 shrink-0 text-[#525C6E] dark:text-[#9CA3AF]"
                  aria-hidden="true"
                />
                <input
                  type="date"
                  aria-label="Select event date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full md:w-[112px] bg-transparent font-mono text-[11px] font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:outline-none cursor-pointer"
                />
              </label>
            </div>

            {/* Conditional Search CTA: Appears Only While Typing or When Input Has Text */}
            {hasTyped && (
              <button
                type="submit"
                className="inline-flex min-h-[40px] md:min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl md:rounded-full bg-[#1E3A5F] px-5 text-xs sm:text-sm font-bold text-white hover:bg-[#162D4A] transition-all whitespace-nowrap cursor-pointer md:ml-1"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Search</span>
              </button>
            )}
          </form>

          {/* Google-Style Live Recommended Searches Dropdown */}
          {isDropdownOpen && hasTyped && suggestions.length > 0 && (
            <div
              id="home-search-suggestions"
              role="listbox"
              aria-label="Recommended searches"
              className="absolute left-0 right-0 top-full mt-2 z-30 max-h-[min(17.5rem,35vh)] overflow-y-auto rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] py-1.5"
            >
              {suggestions.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelectSuggestion(item)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#F3F0EA] dark:bg-[#222733]'
                        : 'hover:bg-[#F3F0EA]/70 dark:hover:bg-[#222733]/70'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF]">
                        {item.kind === 'category' ? (
                          <Tag className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
                        ) : item.kind === 'vendor' ? (
                          <Store className="h-3.5 w-3.5 text-[#1E3A5F]" aria-hidden="true" />
                        ) : (
                          <Search className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#20232B] dark:text-[#F4F5F7]">
                          {renderHighlightedMatch(item.label, searchQuery)}
                        </p>
                        {item.subtitle && (
                          <p className="truncate text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {item.kind === 'product' && (
                        <span className="font-mono text-xs font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                          {item.priceLabel}
                        </span>
                      )}
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Popular Search Suggestions */}
        <div
          aria-label="Popular search suggestions"
          className="mt-4 flex flex-wrap items-center justify-center gap-2"
        >
          <span className="mr-1 text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
            Popular{selectedCity ? ` in ${selectedCity}` : ''}:
          </span>
          {POPULAR_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => runSearch({ query: term })}
              className="inline-flex items-center rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-3.5 py-1.5 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:border-[#A8CCF5] dark:hover:text-[#A8CCF5] transition-colors whitespace-nowrap cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
