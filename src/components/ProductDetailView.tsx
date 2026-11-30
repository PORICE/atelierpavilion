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
  const [showFullDesc, setShowFullDesc] = useState(false);
  const wishlisted = product ? wishlistIds.includes(product.id) : false;

  useEffect(() => {
    if (product) {
      setQuantity(product.minOrderQty);
      setDuration(bagEntry?.duration ?? '1-day');
      setShowFullDesc(false);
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
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Product not found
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
          className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4 text-xs text-[#64748B] dark:text-[#94A3B8]"
        >
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-3 py-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Catalog
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border px-2.5 py-1 text-[11px] font-semibold ${catToken.badgeClass}`}
            >
              <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {product.category}
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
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
                  showToast('Link copied');
                } catch {
                  /* ignore */
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
              title="Copy link"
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
              className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/35 bg-[#F0FDFA] dark:bg-[#134E4A]/35 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#0F766E]/15 transition-colors cursor-pointer"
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
            <div className={`group relative aspect-[4/3] overflow-hidden ${AP_SURFACES.card} bg-[#F1F5F9] dark:bg-[#090D16]`}>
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
            <div className={`${AP_SURFACES.card} p-5 sm:p-6`}>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0F766E] dark:text-[#2DD4BF]">
                Specs
              </h2>
              <dl className="mt-3.5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-3">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Location</dt>
                  <dd className="mt-1 inline-flex items-center gap-1 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    <MapPin className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                    {vendor?.city ?? 'Nairobi'}
                  </dd>
                </div>
                <div className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-3">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Dimensions</dt>
                  <dd className="mt-1 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {product.dimensions}
                  </dd>
                </div>
                <div className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-3">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Material</dt>
                  <dd className="mt-1 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {product.material}
                  </dd>
                </div>
                <div className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-3">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Min Order</dt>
                  <dd className="mt-1 font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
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
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  <span className={`inline-flex h-6 w-6 items-center justify-center rounded-[var(--ap-radius-sm,4px)] ${catToken.iconBoxClass}`}>
                    <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {catToken.shortLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  {vendor ? (
                    <button
                      type="button"
                      onClick={() => openVendorProfile(vendor.id)}
                      className="inline-flex items-center gap-1 font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline underline-offset-4 cursor-pointer"
                    >
                      {vendor.kycStatus === 'verified' && (
                        <span className="inline-flex items-center gap-0.5 rounded-[var(--ap-radius-sm,4px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          Verified
                        </span>
                      )}
                      {vendor.name}
                    </button>
                  ) : (
                    <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Partner Supplier
                    </span>
                  )}
                </div>

                <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[#0F172A] dark:text-[#F8FAFC] text-balance">
                  {product.name}
                </h1>

                {product.description && (
                  <div className="mt-2">
                    <p
                      className={`text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8] ${
                        showFullDesc ? '' : 'line-clamp-2'
                      }`}
                    >
                      {product.description}
                    </p>
                    {product.description.length > 110 && (
                      <button
                        type="button"
                        onClick={() => setShowFullDesc((v) => !v)}
                        className="mt-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        {showFullDesc ? 'Less' : 'More'}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Inline Event Date Checker */}
              <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F8FAFC]">
                    <Calendar className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                    Dates ({rentalDays}d)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      available === 0
                        ? 'bg-[#FEF2F2] text-[#DC2626] dark:bg-[#450A0A]/60 dark:text-[#F87171]'
                        : available < product.minOrderQty
                          ? 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
                          : 'bg-[#ECFDF5] text-[#059669] dark:bg-[#064E3B]/50 dark:text-[#34D399]'
                    }`}
                  >
                    {available === 0 ? (
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    )}
                    {available}/{product.stockQty} avail
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                      Load-In
                    </span>
                    <input
                      type="date"
                      value={eventContext.startDate}
                      onChange={(e) =>
                        updateEventContext({ startDate: e.target.value })
                      }
                      className="mt-1 w-full rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-2.5 py-1.5 font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:border-[#0F766E] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                      Pickup
                    </span>
                    <input
                      type="date"
                      min={eventContext.startDate}
                      value={eventContext.endDate}
                      onChange={(e) =>
                        updateEventContext({ endDate: e.target.value })
                      }
                      className="mt-1 w-full rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-2.5 py-1.5 font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:border-[#0F766E] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1F2937]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      available === 0
                        ? 'bg-[#DC2626]'
                        : available < product.minOrderQty
                          ? 'bg-[#D97706]'
                          : 'bg-[#0F766E]'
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
                  <span className="font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    Tier
                  </span>
                  <span className="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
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
                        className={`rounded-[var(--ap-radius-md,8px)] border p-2.5 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#0F766E] dark:border-[#2DD4BF] bg-[#F0FDFA] dark:bg-[#134E4A]/35 ring-1 ring-[#0F766E]/20'
                            : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] hover:border-[#0F766E]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {opt.label}
                          </span>
                          <span className="text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                            {opt.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                          {formatCurrency(tierPrice)} / {getDurationMeta(opt.id).unitLabel}
                        </p>
                        {savingsPct > 0 ? (
                          <p className="mt-0.5 text-[10px] font-bold text-[#059669] dark:text-[#34D399]">
                            Save {savingsPct}%
                          </p>
                        ) : (
                          <p className="mt-0.5 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                            Daily
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {duration !== recommendedDuration && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/25 bg-[#F0FDFA] dark:bg-[#134E4A]/35 px-3 py-2 text-[11px] text-[#0F766E] dark:text-[#2DD4BF]">
                    <span>
                      Use {getDurationMeta(recommendedDuration).label} ({rentalDays}d)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDurationChange(recommendedDuration)}
                      className="font-bold underline underline-offset-2 shrink-0 cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>

              {/* Quantity + Line Estimate */}
              <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
                <div>
                  <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Estimate ({durationMeta.label})
                  </p>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                    {formatCurrency(unitPackagePrice * quantity)}
                  </p>
                </div>

                <div className="flex items-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() =>
                      setQuantity((q) => Math.max(product.minOrderQty, q - 1))
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-l-[var(--ap-radius-md,8px)] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2937] cursor-pointer"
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
                    className="h-10 w-14 bg-transparent text-center font-mono text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-r-[var(--ap-radius-md,8px)] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2937] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {capacityHint && (
                <div className="flex items-center justify-between gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-3 py-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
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
                    className="font-bold text-[#0F766E] dark:text-[#2DD4BF] underline underline-offset-2 shrink-0 cursor-pointer"
                  >
                    Use{' '}
                    {available > 0
                      ? Math.min(available, capacityHint.recommendedQty)
                      : capacityHint.recommendedQty}
                  </button>
                </div>
              )}

              {exceedsAvailable && (
                <div className="flex items-center justify-between gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#D97706]/35 bg-[#FFFBEB] dark:bg-[#451A03]/45 px-3 py-2 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Only {available} avail
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(available)}
                    className="font-bold underline underline-offset-2 shrink-0 cursor-pointer"
                  >
                    Cap {available}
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
                  className={`flex-1 rounded-[var(--ap-radius-md,8px)] px-5 py-3 text-sm ${AP_SURFACES.btnPrimary} disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B] disabled:shadow-none dark:disabled:bg-[#1F2937] dark:disabled:text-[#94A3B8]`}
                >
                  {available === 0
                    ? 'Booked Out'
                    : bagEntry
                      ? 'Add More'
                      : 'Add to Quote Bag'}
                </button>

                <button
                  type="button"
                  onClick={toggleWishlist}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                    wishlisted
                      ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626] dark:bg-[#450A0A]/50 dark:text-[#F87171]'
                      : 'border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-[#475569] dark:text-[#94A3B8] hover:border-[#DC2626] hover:text-[#DC2626]'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  {wishlisted ? 'Saved' : 'Save'}
                </button>
              </div>

              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                +1% Ata fee · Contacts unlock on booking
              </p>
            </div>
          </div>
        </div>

        {/* More from this supplier */}
        {relatedByVendor.length > 0 && vendor && (
          <section className="mt-14 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-10">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Related Items
              </h2>
              <button
                type="button"
                onClick={() => openVendorProfile(vendor.id)}
                className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline underline-offset-4 cursor-pointer"
              >
                More from {vendor.name}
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
                      className="aspect-[4/3] w-full text-left cursor-pointer bg-[#F1F5F9] dark:bg-[#090D16]"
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
                      <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <span className={`inline-flex h-5 w-5 items-center justify-center rounded-[var(--ap-radius-sm,4px)] ${relCat.iconBoxClass}`}>
                          <RelIcon className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span className="truncate">{relCat.shortLabel}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openProductPage(rel.id)}
                        className="mt-1.5 text-left text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
                      >
                        {rel.name}
                      </button>
                      <p className="mt-2 font-mono text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                        {formatCurrency(rel.dailyRate)}{' '}
                        <span className="font-sans text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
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
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
            {durationMeta.label} · {quantity} units
          </p>
          <p className="font-mono text-base font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
            {formatCurrency(unitPackagePrice * quantity)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleWishlist}
            aria-label={wishlisted ? 'Remove from saved' : 'Save item'}
            className={`flex h-10 w-10 items-center justify-center rounded-[var(--ap-radius-md,8px)] border transition-colors cursor-pointer ${
              wishlisted
                ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626] dark:bg-[#450A0A]/50 dark:text-[#F87171]'
                : 'border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-[#64748B] dark:text-[#94A3B8]'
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
            className={`rounded-[var(--ap-radius-md,8px)] px-5 py-2.5 text-sm ${AP_SURFACES.btnPrimary} disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B] disabled:shadow-none dark:disabled:bg-[#1F2937] dark:disabled:text-[#94A3B8]`}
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
