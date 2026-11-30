import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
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

  useEffect(() => {
    setSelectedCategory('All');
    setSearchQuery('');
    setOnlyAvailable(false);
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
        <h1 className="text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
          Supplier not found
        </h1>
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className={`mt-5 rounded-xl px-5 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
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
        className="flex items-center justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4 text-xs text-[#525C6E] dark:text-[#9CA3AF]"
      >
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Marketplace
          </button>
          <span aria-hidden="true">/</span>
          <span>Supplier Profile</span>
          <span aria-hidden="true">/</span>
          <span className="truncate font-semibold text-[#20232B] dark:text-[#F4F5F7]">
            {vendor.name}
          </span>
        </div>

        <span className="hidden sm:inline font-mono text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
          {vendorProducts.length} active{' '}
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
                  className="h-16 w-16 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] object-contain p-1.5 shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#1E3A5F]/25 bg-[#1E3A5F]/10 text-xl font-bold text-[#1E3A5F] dark:text-[#A8CCF5]"
                >
                  {vendor.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${
                      vendor.kycStatus === 'verified'
                        ? 'border-[#1E3A5F]/30 bg-[#1E3A5F]/12 text-[#162D4A] dark:text-[#A8CCF5]'
                        : 'border-[#FFC247]/55 bg-[#FFC247]/22 text-[#7A5100] dark:text-[#FFD67A]'
                    }`}
                  >
                    {vendor.kycStatus === 'verified' ? (
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {vendor.kycStatus === 'verified'
                      ? 'Verified Nairobi Supplier'
                      : 'KYC Pending Review'}
                  </span>
                </div>
                <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#20232B] dark:text-[#F4F5F7]">
                  {vendor.name}
                </h1>
                <p className="mt-1 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
                  {vendor.specialty}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#20232B] dark:text-[#F4F5F7]">
                <MapPin
                  className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]"
                  aria-hidden="true"
                />
                {vendor.city}
              </span>
              <span className="font-semibold text-[#1E3A5F] dark:text-[#A8CCF5]">
                Direct phone &amp; email unlock via Ata once booking is confirmed
              </span>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 border-t border-[#CBD2DE] dark:border-[#272B36] pt-5 text-xs lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-7 lg:pt-0">
            <div>
              <dt className="text-[#525C6E] dark:text-[#9CA3AF]">
                Standard Delivery
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                {formatCurrency(vendor.defaultDeliveryFee)} / delivery
              </dd>
            </div>
            <div>
              <dt className="text-[#525C6E] dark:text-[#9CA3AF]">
                Quote Validity
              </dt>
              <dd className="mt-1 font-mono text-sm font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                {vendor.quoteValidityDays} days
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#525C6E] dark:text-[#9CA3AF]">
                Payment Terms
              </dt>
              <dd className="mt-1 text-xs font-medium leading-relaxed text-[#20232B] dark:text-[#F4F5F7]">
                {vendor.shopTerms?.paymentTerms ?? vendor.paymentTerms}
              </dd>
            </div>
          </dl>
        </div>

        {vendor.shopTerms && (
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#CBD2DE] dark:border-[#272B36] pt-5 text-xs md:grid-cols-3">
            <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-4">
              <p className="font-bold text-[#20232B] dark:text-[#F4F5F7]">
                Cancellation Policy
              </p>
              <p className="mt-1 leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                {vendor.shopTerms.cancellationPolicy}
              </p>
            </div>
            <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-4">
              <p className="font-bold text-[#20232B] dark:text-[#F4F5F7]">
                Damage &amp; Waiver Policy
              </p>
              <p className="mt-1 leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                {vendor.shopTerms.damagePolicy}
              </p>
            </div>
            <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-4">
              <p className="font-bold text-[#20232B] dark:text-[#F4F5F7]">
                Rate &amp; Season Terms
              </p>
              <p className="mt-1 leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                {vendor.shopTerms.annualRatePolicy}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Supplied Inventory Section */}
      <section className="mt-9">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
              Items Supplied by {vendor.name}
            </h2>
            <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
              Showing {displayedProducts.length} of {vendorProducts.length}{' '}
              rental products
            </p>
          </div>

          {/* Inline Event Date Checker */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-3.5 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#20232B] dark:text-[#F4F5F7]">
              <Calendar
                className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]"
                aria-hidden="true"
              />
              Event Dates:
            </span>
            <input
              type="date"
              aria-label="Load-in date"
              value={eventContext.startDate}
              onChange={(e) =>
                updateEventContext({ startDate: e.target.value })
              }
              className="rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2 py-1 font-mono text-[11px] text-[#20232B] dark:text-[#F4F5F7] focus:border-[#1E3A5F] focus:outline-none"
            />
            <span className="text-[#525C6E] dark:text-[#9CA3AF]">–</span>
            <input
              type="date"
              aria-label="Pickup date"
              min={eventContext.startDate}
              value={eventContext.endDate}
              onChange={(e) => updateEventContext({ endDate: e.target.value })}
              className="rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2 py-1 font-mono text-[11px] text-[#20232B] dark:text-[#F4F5F7] focus:border-[#1E3A5F] focus:outline-none"
            />
            <span className="rounded-lg bg-[#1E3A5F]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#1E3A5F] dark:text-[#A8CCF5]">
              {rentalDays}d
            </span>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#525C6E] dark:text-[#9CA3AF]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${vendor.name} items...`}
                aria-label={`Search ${vendor.name} inventory`}
                className="h-9 w-full rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] pl-8 pr-8 text-xs text-[#20232B] dark:text-[#F4F5F7] placeholder:text-[#525C6E] dark:placeholder:text-[#9CA3AF] focus:border-[#1E3A5F] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear supplier search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <label className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-3 text-xs font-medium text-[#20232B] dark:text-[#F4F5F7] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1E3A5F] cursor-pointer"
              />
              <span>Available on dates</span>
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
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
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
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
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
          <div className={`mt-6 ${AP_SURFACES.card} p-12 text-center`}>
            <p className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
              No matching items from {vendor.name}
            </p>
            <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
              Adjust your search, category filter, or date availability check.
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
                  className={`rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveView('catalog')}
                className={`rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
              >
                Browse Full Catalog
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
                    className="aspect-[4/3] w-full bg-[#F3F0EA] dark:bg-[#111318] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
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
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                          <span className={`inline-flex h-5 w-5 items-center justify-center rounded-md ${prodCat.iconBoxClass}`}>
                            <ProdIcon className="h-3 w-3" aria-hidden="true" />
                          </span>
                          {prodCat.shortLabel}
                          {product.minOrderQty > 1 &&
                            ` · Min ${product.minOrderQty}`}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                            available === 0
                              ? 'bg-[#F05252]/12 text-[#B42318] dark:text-[#FCA5A5]'
                              : 'bg-[#1E3A5F]/12 text-[#162D4A] dark:text-[#A8CCF5]'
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

                      <h3 className="mt-2 text-base font-bold leading-snug text-[#20232B] dark:text-[#F4F5F7]">
                        <button
                          type="button"
                          onClick={() => openProductPage(product.id)}
                          className="text-left hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>

                      {/* Rental Duration Selector */}
                      <div
                        role="group"
                        aria-label={`Rental duration for ${product.name}`}
                        className="mt-3.5 grid grid-cols-3 gap-1 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-1"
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
                              className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isSelected
                                  ? 'bg-[#FAF7F2] dark:bg-[#181B22] text-[#1E3A5F] dark:text-[#A8CCF5]'
                                  : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
                      <div>
                        <span className="font-mono text-base font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                          {formatCurrency(durationPrice)}
                        </span>
                        <span className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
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
                        className={`rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnPrimary} disabled:cursor-not-allowed disabled:bg-[#CBD2DE] disabled:text-[#525C6E] disabled:shadow-none dark:disabled:bg-[#272B36] dark:disabled:text-[#9CA3AF] whitespace-nowrap shrink-0`}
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

      {/* Other Nairobi Suppliers */}
      {otherVendors.length > 0 && (
        <section className="mt-14 border-t border-[#CBD2DE] dark:border-[#272B36] pt-9">
          <h2 className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            Other Nairobi Suppliers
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
                  <p className="text-sm font-bold text-[#20232B] dark:text-[#F4F5F7]">
                    {other.name}
                  </p>
                  <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                    {other.specialty}
                  </p>
                  <p className="mt-3 font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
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
