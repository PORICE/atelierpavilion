import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ChevronDown,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductCategory, RentalDuration } from '../types/rental';
import { AP_SURFACES, getCategoryToken } from '../utils/designTokens';
import {
  formatCurrency,
  getAvailableStockForDates,
  getDurationMeta,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';

export const VendorProfileView: React.FC = () => {
  const {
    vendors,
    products,
    quoteBag,
    quoteRequests,
    eventContext,
    rentalDays,
    updateEventContext,
    selectedVendorProfileId,
    setActiveView,
    openProductPage,
    openVendorProfile,
    addToBag,
    updateBagDuration,
  } = useMarketplace();

  const vendor = useMemo(
    () =>
      vendors.find((v) => v.id === selectedVendorProfileId) ??
      vendors[0] ??
      null,
    [vendors, selectedVendorProfileId]
  );

  const [selectedCategory, setSelectedCategory] = useState<
    'All' | ProductCategory
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [cardDurations, setCardDurations] = useState<
    Record<string, RentalDuration>
  >({});
  const [isPoliciesOpen, setIsPoliciesOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory('All');
    setSearchQuery('');
    setOnlyAvailable(false);
    setIsPoliciesOpen(false);
  }, [vendor?.id]);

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

  const handleSelectDuration = (
    productId: string,
    duration: RentalDuration
  ) => {
    setCardDurations((prev) => ({ ...prev, [productId]: duration }));
    if (bagItemMap.has(productId)) {
      updateBagDuration(productId, duration);
    }
  };

  const vendorProducts = useMemo(() => {
    if (!vendor) return [];
    return products.filter((p) => p.isActive && p.vendorId === vendor.id);
  }, [products, vendor]);

  const vendorCategories = useMemo(() => {
    const counts = new Map<ProductCategory, number>();
    for (const p of vendorProducts) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [vendorProducts]);

  const displayedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vendorProducts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (onlyAvailable) {
        const avail = getAvailableStockForDates(
          p,
          eventContext.startDate,
          eventContext.endDate,
          quoteRequests
        );
        if (avail < p.minOrderQty) return false;
      }
      return true;
    });
  }, [
    vendorProducts,
    selectedCategory,
    searchQuery,
    onlyAvailable,
    eventContext.startDate,
    eventContext.endDate,
    quoteRequests,
  ]);

  const otherVendors = useMemo(() => {
    if (!vendor) return vendors;
    return vendors.filter((v) => v.id !== vendor.id);
  }, [vendors, vendor]);

  if (!vendor) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Supplier not found
        </h1>
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className={`mt-5 rounded-[var(--ap-radius-md,8px)] px-5 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4 text-xs text-[#64748B] dark:text-[#94A3B8]"
      >
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Marketplace
          </button>
          <span aria-hidden="true">/</span>
          <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {vendor.name}
          </span>
        </div>

        <span className="hidden sm:inline font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
          {vendorProducts.length}{' '}
          {vendorProducts.length === 1 ? 'item' : 'items'}
        </span>
      </nav>

      {/* Supplier Profile Header */}
      <section className={`mt-7 ${AP_SURFACES.card} p-6 md:p-8`}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <div className="flex items-start gap-4">
              {vendor.logoDataUrl ? (
                <img
                  src={vendor.logoDataUrl}
                  alt={`${vendor.name} logo`}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] object-contain p-1.5 shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/25 bg-[#F0FDFA] dark:bg-[#134E4A]/40 text-xl font-bold text-[#0F766E] dark:text-[#2DD4BF]"
                >
                  {vendor.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border px-2 py-0.5 text-[11px] font-semibold ${
                      vendor.kycStatus === 'verified'
                        ? 'border-[#059669]/30 bg-[#ECFDF5] text-[#059669] dark:bg-[#064E3B]/50 dark:text-[#34D399]'
                        : 'border-[#D97706]/40 bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
                    }`}
                  >
                    {vendor.kycStatus === 'verified' ? (
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {vendor.kycStatus === 'verified'
                      ? 'Verified Supplier'
                      : 'KYC Pending'}
                  </span>
                </div>
                <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  {vendor.name}
                </h1>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
                  {vendor.specialty}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                <MapPin
                  className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]"
                  aria-hidden="true"
                />
                {vendor.city}
              </span>
              <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                Contacts unlock on booking
              </span>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-5 text-xs lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-7 lg:pt-0">
            <div>
              <dt className="text-[#64748B] dark:text-[#94A3B8]">
                Delivery
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                {formatCurrency(vendor.defaultDeliveryFee)}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B] dark:text-[#94A3B8]">
                Quote Validity
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {vendor.quoteValidityDays} days
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#64748B] dark:text-[#94A3B8]">
                Payment Terms
              </dt>
              <dd className="mt-1 text-xs font-medium leading-relaxed text-[#0F172A] dark:text-[#F8FAFC]">
                {vendor.shopTerms?.paymentTerms ?? vendor.paymentTerms}
              </dd>
            </div>
          </dl>
        </div>

        {vendor.shopTerms && (
          <div className="mt-5 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
            <button
              type="button"
              onClick={() => setIsPoliciesOpen((v) => !v)}
              aria-expanded={isPoliciesOpen}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
            >
              <span>Shop Terms &amp; Policies</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${isPoliciesOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {isPoliciesOpen && (
              <div className="mt-3 grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
                <div className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-4">
                  <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Cancellation
                  </p>
                  <p className="mt-1 leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    {vendor.shopTerms.cancellationPolicy}
                  </p>
                </div>
                <div className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-4">
                  <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Damage &amp; Waiver
                  </p>
                  <p className="mt-1 leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    {vendor.shopTerms.damagePolicy}
                  </p>
                </div>
                <div className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-4">
                  <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Rate Terms
                  </p>
                  <p className="mt-1 leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    {vendor.shopTerms.annualRatePolicy}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Supplied Inventory Section */}
      <section className="mt-9">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Catalog
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              {displayedProducts.length} / {vendorProducts.length} items
            </p>
          </div>

          {/* Inline Event Date Checker */}
          <div className="flex flex-wrap items-center gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-3.5 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              <Calendar
                className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]"
                aria-hidden="true"
              />
              Dates:
            </span>
            <input
              type="date"
              aria-label="Load-in date"
              value={eventContext.startDate}
              onChange={(e) =>
                updateEventContext({ startDate: e.target.value })
              }
              className="rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2 py-1 font-mono text-[11px] text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#0F766E] focus:outline-none"
            />
            <span className="text-[#64748B] dark:text-[#94A3B8]">–</span>
            <input
              type="date"
              aria-label="Pickup date"
              min={eventContext.startDate}
              value={eventContext.endDate}
              onChange={(e) => updateEventContext({ endDate: e.target.value })}
              className="rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-2 py-1 font-mono text-[11px] text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#0F766E] focus:outline-none"
            />
            <span className="rounded-[var(--ap-radius-sm,4px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">
              {rentalDays}d
            </span>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${vendor.name}...`}
                aria-label={`Search ${vendor.name} inventory`}
                className="h-9 w-full rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] pl-8 pr-8 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear supplier search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <label className="inline-flex h-9 items-center gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-3 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#0F766E] cursor-pointer"
              />
              <span>In stock</span>
            </label>
          </div>

          {vendorCategories.length > 1 && (
            <div
              role="tablist"
              aria-label={`Filter ${vendor.name} inventory by category`}
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'All'}
                onClick={() => setSelectedCategory('All')}
                className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === 'All'
                    ? getCategoryToken('All').activeClass
                    : getCategoryToken('All').inactiveClass
                }`}
              >
                All ({vendorProducts.length})
              </button>
              {vendorCategories.map(([cat, count]) => {
                const active = selectedCategory === cat;
                const token = getCategoryToken(cat);
                const CatIcon = token.icon;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? token.activeClass : token.inactiveClass
                    }`}
                  >
                    <CatIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {token.shortLabel} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {displayedProducts.length === 0 ? (
          <div className={`mt-6 ${AP_SURFACES.card} p-10 text-center`}>
            <p className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              No matching items
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {(selectedCategory !== 'All' || searchQuery || onlyAvailable) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                    setOnlyAvailable(false);
                  }}
                  className={`rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveView('catalog')}
                className={`rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
              >
                Full Catalog
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {displayedProducts.map((product) => {
              const available = getAvailableStockForDates(
                product,
                eventContext.startDate,
                eventContext.endDate,
                quoteRequests
              );
              const selectedDuration = getSelectedDuration(product.id);
              const durationMeta = getDurationMeta(selectedDuration);
              const durationPrice = getProductDurationPrice(
                product,
                selectedDuration
              );
              const inBag = bagItemMap.get(product.id);
              const prodCat = getCategoryToken(product.category);
              const ProdIcon = prodCat.icon;

              return (
                <article
                  key={product.id}
                  className={`group flex flex-col overflow-hidden ${AP_SURFACES.cardInteractive}`}
                >
                  <button
                    type="button"
                    onClick={() => openProductPage(product.id)}
                    className="aspect-[4/3] w-full bg-[#F1F5F9] dark:bg-[#090D16] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F766E]"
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
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#64748B] dark:text-[#94A3B8]">
                          <span className={`inline-flex h-5 w-5 items-center justify-center rounded-[var(--ap-radius-sm,4px)] ${prodCat.iconBoxClass}`}>
                            <ProdIcon className="h-3 w-3" aria-hidden="true" />
                          </span>
                          {prodCat.shortLabel}
                          {product.minOrderQty > 1 &&
                            ` · Min ${product.minOrderQty}`}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                            available === 0
                              ? 'bg-[#FEF2F2] text-[#DC2626] dark:bg-[#450A0A]/60 dark:text-[#F87171]'
                              : 'bg-[#ECFDF5] text-[#059669] dark:bg-[#064E3B]/50 dark:text-[#34D399]'
                          }`}
                        >
                          {available === 0 ? (
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          )}
                          {available} avail
                        </span>
                      </div>

                      <h3 className="mt-2 text-base font-bold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
                        <button
                          type="button"
                          onClick={() => openProductPage(product.id)}
                          className="text-left hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>

                      {/* Rental Duration Selector */}
                      <div
                        role="group"
                        aria-label={`Rental duration for ${product.name}`}
                        className="mt-3.5 grid grid-cols-3 gap-1 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-1"
                      >
                        {RENTAL_DURATIONS.map((opt) => {
                          const isSelected = selectedDuration === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() =>
                                handleSelectDuration(product.id, opt.id)
                              }
                              className={`rounded-[var(--ap-radius-sm,4px)] px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isSelected
                                  ? 'bg-white dark:bg-[#111827] text-[#0F766E] dark:text-[#2DD4BF] shadow-xs'
                                  : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
                      <div>
                        <span className="font-mono text-base font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                          {formatCurrency(durationPrice)}
                        </span>
                        <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {' '}
                          / {durationMeta.unitLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={available === 0}
                        onClick={() =>
                          addToBag(
                            product.id,
                            product.minOrderQty,
                            selectedDuration
                          )
                        }
                        className={`rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnPrimary} disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B] disabled:shadow-none dark:disabled:bg-[#1F2937] dark:disabled:text-[#94A3B8] whitespace-nowrap shrink-0`}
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

      {/* Other Suppliers */}
      {otherVendors.length > 0 && (
        <section className="mt-14 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-9">
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Other Suppliers
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {otherVendors.map((other) => {
              const count = products.filter(
                (p) => p.isActive && p.vendorId === other.id
              ).length;
              return (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => openVendorProfile(other.id)}
                  className={`${AP_SURFACES.cardInteractive} p-5 text-left cursor-pointer`}
                >
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {other.name}
                  </p>
                  <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-1">
                    {other.specialty}
                  </p>
                  <p className="mt-3 font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                    {count} {count === 1 ? 'listing' : 'listings'} →
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
