import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Copy,
  Heart,
  MapPin,
  Minus,
  Plus,
  Share2,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { RentalDuration } from '../types/rental';
import { AP_SURFACES, getCategoryToken } from '../utils/designTokens';
import {
  formatCurrency,
  getAvailableStockForDates,
  getDurationMeta,
  getGuestCapacitySuggestion,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';

export const ProductDetailView: React.FC = () => {
  const {
    products,
    vendors,
    quoteBag,
    wishlistIds,
    toggleWishlist: toggleWishlistItem,
    quoteRequests,
    eventContext,
    rentalDays,
    updateEventContext,
    selectedProductId,
    setActiveView,
    openProductPage,
    openVendorProfile,
    addToBag,
    updateBagDuration,
    openQuoteBagDrawer,
    showToast,
  } = useMarketplace();

  const product = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0] ?? null,
    [products, selectedProductId]
  );

  const vendor = useMemo(
    () => (product ? vendors.find((v) => v.id === product.vendorId) : undefined),
    [vendors, product]
  );

  const bagEntry = useMemo(
    () =>
      product ? quoteBag.find((item) => item.productId === product.id) : undefined,
    [quoteBag, product]
  );

  const [quantity, setQuantity] = useState<number>(() => product?.minOrderQty ?? 1);
  const [duration, setDuration] = useState<RentalDuration>(
    () => bagEntry?.duration ?? '1-day'
  );
  const wishlisted = product ? wishlistIds.includes(product.id) : false;

  useEffect(() => {
    if (product) {
      setQuantity(product.minOrderQty);
      setDuration(bagEntry?.duration ?? '1-day');
    }
  }, [product?.id]);

  const recommendedDuration: RentalDuration = useMemo(() => {
    if (rentalDays >= 7) return 'weekly';
    if (rentalDays >= 3) return 'weekend';
    return '1-day';
  }, [rentalDays]);

  const relatedByVendor = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.isActive &&
          p.category === product.category &&
          p.id !== product.id
      )
      .sort((a, b) => (a.vendorId === product.vendorId ? -1 : 1))
      .slice(0, 3);
  }, [products, product]);

  if (!product) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
          Product not found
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

  const available = getAvailableStockForDates(
    product,
    eventContext.startDate,
    eventContext.endDate,
    quoteRequests
  );
  const unitPackagePrice = getProductDurationPrice(product, duration);
  const durationMeta = getDurationMeta(duration);
  const exceedsAvailable = available > 0 && quantity > available;
  const catToken = getCategoryToken(product.category);
  const CategoryIcon = catToken.icon;

  const capacityHint = getGuestCapacitySuggestion(
    product,
    eventContext.guestCount
  );

  const handleDurationChange = (next: RentalDuration) => {
    setDuration(next);
    if (bagEntry) {
      updateBagDuration(product.id, next);
    }
  };

  const toggleWishlist = () => {
    toggleWishlistItem(product.id);
  };

  return (
    <>
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8 pb-24 lg:pb-12">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4 text-xs text-[#525C6E] dark:text-[#9CA3AF]"
        >
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-3 py-1.5 font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to marketplace
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${catToken.badgeClass}`}
            >
              <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {product.category}
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate font-semibold text-[#20232B] dark:text-[#F4F5F7]">
              {product.name}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    `${window.location.origin}${window.location.pathname}#/product/${encodeURIComponent(
                      product.id
                    )}`
                  );
                  showToast('Link copied to clipboard');
                } catch {
                  /* ignore */
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#20232B] dark:text-[#F4F5F7] hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] transition-colors cursor-pointer"
              title="Copy link to this item"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
              Copy link
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `${product.name} | ${window.location.origin}${window.location.pathname}#/product/${encodeURIComponent(
                  product.id
                )}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A5F]/35 bg-[#1E3A5F]/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#162D4A] dark:text-[#A8CCF5] hover:bg-[#1E3A5F]/18 transition-colors cursor-pointer"
              title="Share on WhatsApp"
            >
              <Share2 className="h-3 w-3" aria-hidden="true" />
              WhatsApp
            </a>
          </div>
        </nav>

        {/* Main 2-Column Product Page */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Visual Showcase */}
          <div className="lg:col-span-7 space-y-5">
            <div className={`group relative aspect-[4/3] overflow-hidden ${AP_SURFACES.card} bg-[#F3F0EA] dark:bg-[#111318]`}>
              <ProductVisual
                imageUrl={product.imageUrl}
                visualPreset={product.visualPreset}
                name={product.name}
                category={product.category}
                dimensions={product.dimensions}
                className="h-full w-full"
                fit="contain"
              />
            </div>

            {/* Technical & Logistics Notes */}
            <div className={`${AP_SURFACES.card} p-6`}>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1E3A5F] dark:text-[#A8CCF5]">
                Specifications &amp; Fulfillment
              </h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-3">
                  <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Location</dt>
                  <dd className="mt-1 inline-flex items-center gap-1 font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                    <MapPin className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
                    {vendor?.city ?? 'Nairobi'}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-3">
                  <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Dimensions</dt>
                  <dd className="mt-1 font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                    {product.dimensions}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-3">
                  <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Material</dt>
                  <dd className="mt-1 font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                    {product.material}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-3">
                  <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Minimum Order</dt>
                  <dd className="mt-1 font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                    {product.minOrderQty}{' '}
                    {product.minOrderQty === 1 ? 'unit' : 'units'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right: Purchase & Live Availability Module */}
          <div className="lg:col-span-5">
            <div className={`${AP_SURFACES.card} p-6 sm:p-7 space-y-5`}>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                  <span className={`inline-flex h-6 w-6 items-center justify-center rounded-lg ${catToken.iconBoxClass}`}>
                    <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                    {catToken.shortLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>by </span>
                  {vendor ? (
                    <button
                      type="button"
                      onClick={() => openVendorProfile(vendor.id)}
                      className="inline-flex items-center gap-1 font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] hover:underline underline-offset-4 cursor-pointer"
                    >
                      {vendor.kycStatus === 'verified' && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#1E3A5F]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#162D4A] dark:text-[#A8CCF5]">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          Verified
                        </span>
                      )}
                      {vendor.name}
                    </button>
                  ) : (
                    <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                      Partner Supplier
                    </span>
                  )}
                </div>

                <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#20232B] dark:text-[#F4F5F7] text-balance">
                  {product.name}
                </h1>

                <p className="mt-2.5 text-sm leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                  {product.description}
                </p>
              </div>

              {/* Inline Event Date Checker */}
              <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#20232B] dark:text-[#F4F5F7]">
                    <Calendar className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
                    Check Dates ({rentalDays}{' '}
                    {rentalDays === 1 ? 'day' : 'days'})
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      available === 0
                        ? 'bg-[#F05252]/12 text-[#B42318] dark:text-[#FCA5A5]'
                        : available < product.minOrderQty
                          ? 'bg-[#FFC247]/22 text-[#7A5100] dark:text-[#FFD67A]'
                          : 'bg-[#1E3A5F]/12 text-[#162D4A] dark:text-[#A8CCF5]'
                    }`}
                  >
                    {available === 0 ? (
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    )}
                    {available} of {product.stockQty} avail
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                      Load-In
                    </span>
                    <input
                      type="date"
                      value={eventContext.startDate}
                      onChange={(e) =>
                        updateEventContext({ startDate: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-2.5 py-1.5 font-mono text-xs text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:border-[#1E3A5F] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                      Pickup
                    </span>
                    <input
                      type="date"
                      min={eventContext.startDate}
                      value={eventContext.endDate}
                      onChange={(e) =>
                        updateEventContext({ endDate: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-2.5 py-1.5 font-mono text-xs text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:border-[#1E3A5F] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[#CBD2DE] dark:bg-[#272B36]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      available === 0
                        ? 'bg-[#F05252]'
                        : available < product.minOrderQty
                          ? 'bg-[#FFC247]'
                          : 'bg-[#1E3A5F]'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        (available / Math.max(1, product.stockQty)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Rental Duration Selector with Savings */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                    Package Tier
                  </span>
                  <span className="font-mono font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                    {formatCurrency(unitPackagePrice)} / {durationMeta.unitLabel}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Select rental duration"
                  className="mt-2 grid grid-cols-3 gap-2"
                >
                  {RENTAL_DURATIONS.map((opt) => {
                    const active = duration === opt.id;
                    const tierPrice = getProductDurationPrice(product, opt.id);
                    const fullPrice = product.dailyRate * opt.days;
                    const savingsPct =
                      fullPrice > 0 && opt.days > 1
                        ? Math.round(((fullPrice - tierPrice) / fullPrice) * 100)
                        : 0;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleDurationChange(opt.id)}
                        className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#1E3A5F] dark:border-[#A8CCF5] bg-[#1E3A5F]/8 dark:bg-[#1E3A5F]/20 ring-1 ring-[#1E3A5F]/25'
                            : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] hover:border-[#1E3A5F]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                            {opt.label}
                          </span>
                          <span className="text-[10px] font-mono text-[#525C6E] dark:text-[#9CA3AF]">
                            {opt.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                          {formatCurrency(tierPrice)} / {getDurationMeta(opt.id).unitLabel}
                        </p>
                        {savingsPct > 0 ? (
                          <p className="mt-0.5 text-[10px] font-bold text-[#162D4A] dark:text-[#A8CCF5]">
                            Save {savingsPct}%
                          </p>
                        ) : (
                          <p className="mt-0.5 text-[10px] text-[#525C6E] dark:text-[#9CA3AF]">
                            Base daily
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {duration !== recommendedDuration && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#1E3A5F]/25 bg-[#1E3A5F]/8 px-3 py-2 text-[11px] text-[#162D4A] dark:text-[#A8CCF5]">
                    <span>
                      Your dates span {rentalDays} days (
                      {getDurationMeta(recommendedDuration).label} tier fits best).
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDurationChange(recommendedDuration)}
                      className="font-bold underline underline-offset-2 shrink-0 cursor-pointer"
                    >
                      Use {getDurationMeta(recommendedDuration).label}
                    </button>
                  </div>
                )}
              </div>

              {/* Quantity + Line Estimate */}
              <div className="flex items-center justify-between gap-4 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
                <div>
                  <p className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                    Line Estimate ({durationMeta.label})
                  </p>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                    {formatCurrency(unitPackagePrice * quantity)}
                  </p>
                </div>

                <div className="flex items-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() =>
                      setQuantity((q) => Math.max(product.minOrderQty, q - 1))
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-l-xl text-[#20232B] dark:text-[#F4F5F7] hover:bg-[#CBD2DE] dark:hover:bg-[#272B36] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <input
                    type="number"
                    min={product.minOrderQty}
                    aria-label="Rental quantity"
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(
                        Math.max(product.minOrderQty, Number(e.target.value) || 1)
                      )
                    }
                    className="h-10 w-14 bg-transparent text-center font-mono text-sm font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-r-xl text-[#20232B] dark:text-[#F4F5F7] hover:bg-[#CBD2DE] dark:hover:bg-[#272B36] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {capacityHint && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3 py-2 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                  <span>{capacityHint.label}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity(
                        available > 0
                          ? Math.min(available, capacityHint.recommendedQty)
                          : capacityHint.recommendedQty
                      )
                    }
                    className="font-bold text-[#1E3A5F] dark:text-[#A8CCF5] underline underline-offset-2 shrink-0 cursor-pointer"
                  >
                    Use{' '}
                    {available > 0
                      ? Math.min(available, capacityHint.recommendedQty)
                      : capacityHint.recommendedQty}
                  </button>
                </div>
              )}

              {exceedsAvailable && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FFC247]/55 bg-[#FFC247]/18 px-3 py-2 text-[11px] font-medium text-[#7A5100] dark:text-[#FFD67A]">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Only {available} units available on these dates.
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(available)}
                    className="font-bold underline underline-offset-2 shrink-0 cursor-pointer"
                  >
                    Cap to {available}
                  </button>
                </div>
              )}

              <div className="hidden lg:flex items-center gap-3">
                <button
                  type="button"
                  disabled={available === 0}
                  onClick={() => {
                    addToBag(product.id, quantity, duration);
                    openQuoteBagDrawer();
                  }}
                  className={`flex-1 rounded-xl px-5 py-3 text-sm ${AP_SURFACES.btnPrimary} disabled:cursor-not-allowed disabled:bg-[#CBD2DE] disabled:text-[#525C6E] disabled:shadow-none dark:disabled:bg-[#272B36] dark:disabled:text-[#9CA3AF]`}
                >
                  {available === 0
                    ? 'Booked Out on Selected Dates'
                    : bagEntry
                      ? 'Add More to Quote Bag'
                      : 'Add to Quote Bag'}
                </button>

                <button
                  type="button"
                  onClick={toggleWishlist}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                    wishlisted
                      ? 'border-[#F05252] bg-[#F05252]/10 text-[#B42318] dark:text-[#FCA5A5]'
                      : 'border-[#F05252]/45 bg-[#FAF7F2] dark:bg-[#181B22] text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#F05252]/10'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  {wishlisted ? 'Saved' : 'Save'}
                </button>
              </div>

              <div className="hidden lg:flex items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                  <span>{vendor?.city ?? 'Nairobi'}</span>
                  <span aria-hidden="true">·</span>
                  <span>1% Ata service fee</span>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                Fulfilled by {vendor?.name ?? 'supplier'}. Final quotation includes
                supplier delivery/setup plus a 1% Ata service charge. Direct supplier
                contacts unlock upon booking confirmation.
              </p>
            </div>
          </div>
        </div>

        {/* More from this supplier */}
        {relatedByVendor.length > 0 && vendor && (
          <section className="mt-14 border-t border-[#CBD2DE] dark:border-[#272B36] pt-10">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                You may also like
              </h2>
              <button
                type="button"
                onClick={() => openVendorProfile(vendor.id)}
                className="text-xs font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] hover:underline underline-offset-4 cursor-pointer"
              >
                View all from {vendor.name}
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedByVendor.map((rel) => {
                const relCat = getCategoryToken(rel.category);
                const RelIcon = relCat.icon;
                return (
                  <article
                    key={rel.id}
                    className={`group flex flex-col overflow-hidden ${AP_SURFACES.cardInteractive}`}
                  >
                    <button
                      type="button"
                      onClick={() => openProductPage(rel.id)}
                      className="aspect-[4/3] w-full text-left cursor-pointer bg-[#F3F0EA] dark:bg-[#111318]"
                    >
                      <ProductVisual
                        imageUrl={rel.imageUrl}
                        visualPreset={rel.visualPreset}
                        name={rel.name}
                        category={rel.category}
                        dimensions={rel.dimensions}
                        className="h-full w-full"
                      />
                    </button>
                    <div className="p-4">
                      <div className="flex items-center gap-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                        <span className={`inline-flex h-5 w-5 items-center justify-center rounded-md ${relCat.iconBoxClass}`}>
                          <RelIcon className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span className="truncate">
                          {relCat.shortLabel} · by{' '}
                          <button
                            type="button"
                            onClick={() => openVendorProfile(vendor.id)}
                            className="font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] hover:underline underline-offset-4 cursor-pointer"
                          >
                            {vendor.name}
                          </button>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openProductPage(rel.id)}
                        className="mt-1.5 text-left text-base font-bold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
                      >
                        {rel.name}
                      </button>
                      <p className="mt-2 font-mono text-sm font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                        {formatCurrency(rel.dailyRate)}{' '}
                        <span className="font-sans text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                          / day
                        </span>
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Sticky mobile CTA */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF] truncate">
            {durationMeta.label} · {quantity} units
          </p>
          <p className="font-mono text-base font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
            {formatCurrency(unitPackagePrice * quantity)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleWishlist}
            aria-label={wishlisted ? 'Remove from saved' : 'Save item'}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              wishlisted
                ? 'border-[#F05252] bg-[#F05252]/12 text-[#D63838] dark:text-[#FCA5A5]'
                : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] text-[#525C6E] dark:text-[#9CA3AF]'
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={available === 0}
            onClick={() => {
              addToBag(product.id, quantity, duration);
              openQuoteBagDrawer();
            }}
            className={`rounded-xl px-5 py-2.5 text-sm ${AP_SURFACES.btnPrimary} disabled:cursor-not-allowed disabled:bg-[#CBD2DE] disabled:text-[#525C6E] disabled:shadow-none dark:disabled:bg-[#272B36] dark:disabled:text-[#9CA3AF]`}
          >
            {available === 0
              ? 'Booked Out'
              : bagEntry
                ? 'Add More'
                : 'Add to Bag'}
          </button>
        </div>
      </div>
    </>
  );
};
