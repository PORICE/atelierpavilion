import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Copy,
  Heart,
  Minus,
  Plus,
  Share2,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { RentalDuration } from '../types/rental';
import {
  formatCurrency,
  getAvailableStockForDates,
  getDurationMeta,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';

export const ProductDetailView: React.FC = () => {
  const {
    products,
    vendors,
    quoteBag,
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
  const [wishlisted, setWishlisted] = useState<boolean>(() => {
    try {
      const list = JSON.parse(
        localStorage.getItem('atelier_wishlist') || '[]'
      ) as string[];
      return product ? list.includes(product.id) : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (product) {
      setQuantity(product.minOrderQty);
      setDuration(bagEntry?.duration ?? '1-day');
      try {
        const list = JSON.parse(
          localStorage.getItem('atelier_wishlist') || '[]'
        ) as string[];
        setWishlisted(list.includes(product.id));
      } catch {
        setWishlisted(false);
      }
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
        <h1 className="font-editorial text-3xl font-semibold text-slate-900 dark:text-zinc-100">
          Product not found
        </h1>
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className="mt-5 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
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

  const handleDurationChange = (next: RentalDuration) => {
    setDuration(next);
    if (bagEntry) {
      updateBagDuration(product.id, next);
    }
  };

  const toggleWishlist = () => {
    try {
      const list = JSON.parse(
        localStorage.getItem('atelier_wishlist') || '[]'
      ) as string[];
      const next = wishlisted
        ? list.filter((id) => id !== product.id)
        : [product.id, ...list];
      localStorage.setItem('atelier_wishlist', JSON.stringify(next));
      setWishlisted(!wishlisted);
      showToast(
        wishlisted ? 'Removed from saved items' : `Saved ${product.name}`
      );
    } catch {
      /* ignore */
    }
  };

  return (
    <>
      <div className="mx-auto max-w-[1200px] px-6 py-8 pb-24 lg:pb-12">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 pb-4 text-xs text-slate-500 dark:text-zinc-400"
        >
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:border-sky-400 dark:hover:text-sky-400 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to catalog
            </button>
            <span className="rounded-md bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
              {product.category}
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate font-medium text-slate-900 dark:text-zinc-100">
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
              className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600 dark:text-zinc-300 hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer"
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
              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              title="Share on WhatsApp"
            >
              <Share2 className="h-3 w-3" aria-hidden="true" />
              WhatsApp
            </a>
          </div>
        </nav>

        {/* Main 2-Column Product Page */}
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Visual Showcase */}
          <div className="lg:col-span-7 space-y-4">
            <div className="group aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900">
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
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
                Specifications &amp; Fulfillment
              </h2>
              <dl className="mt-3 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-slate-500 dark:text-zinc-400">Location</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-zinc-100">
                    {vendor?.city ?? 'Nairobi'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-zinc-400">Dimensions</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-zinc-100">
                    {product.dimensions}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-zinc-400">Material</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-zinc-100">
                    {product.material}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-zinc-400">Minimum Order</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
                    {product.minOrderQty}{' '}
                    {product.minOrderQty === 1 ? 'unit' : 'units'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right: Purchase & Live Availability Module */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 space-y-5 shadow-xs">
              <div>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  <span>{product.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span>Supplied by </span>
                  {vendor ? (
                    <button
                      type="button"
                      onClick={() => openVendorProfile(vendor.id)}
                      className="font-semibold text-[#1E3A5F] dark:text-sky-400 underline decoration-[#1E3A5F]/30 underline-offset-4 hover:decoration-[#1E3A5F] cursor-pointer"
                    >
                      {vendor.kycStatus === 'verified' && (
                        <span className="inline-flex items-center gap-0.5 mr-1 text-emerald-700 dark:text-emerald-400">
                          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified
                        </span>
                      )}
                      {vendor.name}
                    </button>
                  ) : (
                    <span className="font-semibold text-slate-900 dark:text-zinc-100">
                      Partner Supplier
                    </span>
                  )}
                </p>

                <h1 className="mt-2 font-editorial text-3xl font-semibold leading-tight text-slate-900 dark:text-zinc-100 text-balance md:text-4xl">
                  {product.name}
                </h1>

                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-zinc-400">
                  {product.description}
                </p>
              </div>

              {/* Inline Event Date Checker */}
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                    <Calendar className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                    Check Dates ({rentalDays}{' '}
                    {rentalDays === 1 ? 'day' : 'days'})
                  </span>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      available === 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {available} of {product.stockQty} avail
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                      Load-In
                    </span>
                    <input
                      type="date"
                      value={eventContext.startDate}
                      onChange={(e) =>
                        updateEventContext({ startDate: e.target.value })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-zinc-100 tabular-nums focus:border-[#1E3A5F] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                      Pickup
                    </span>
                    <input
                      type="date"
                      min={eventContext.startDate}
                      value={eventContext.endDate}
                      onChange={(e) =>
                        updateEventContext({ endDate: e.target.value })
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-zinc-100 tabular-nums focus:border-[#1E3A5F] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      available === 0
                        ? 'bg-rose-500'
                        : available < product.minOrderQty
                          ? 'bg-amber-500'
                          : 'bg-[#1E3A5F] dark:bg-sky-500'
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
                  <span className="font-medium text-slate-600 dark:text-zinc-400">
                    Package Tier
                  </span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                    {formatCurrency(unitPackagePrice)} / {durationMeta.unitLabel}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Select rental duration"
                  className="mt-2 grid grid-cols-3 gap-1.5"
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
                            ? 'border-[#1E3A5F] dark:border-sky-400 bg-sky-50/70 dark:bg-sky-950/40 ring-1 ring-[#1E3A5F]/20 dark:ring-sky-400/30'
                            : 'border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 hover:border-slate-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                            {opt.label}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400">
                            {opt.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] font-semibold text-slate-800 dark:text-zinc-200 tabular-nums">
                          {formatCurrency(tierPrice)}
                        </p>
                        {savingsPct > 0 ? (
                          <p className="mt-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Save {savingsPct}%
                          </p>
                        ) : (
                          <p className="mt-0.5 text-[10px] text-slate-400 dark:text-zinc-500">
                            Base daily
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {duration !== recommendedDuration && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 px-3 py-1.5 text-[11px] text-sky-800 dark:text-sky-200">
                    <span>
                      Your dates span {rentalDays} days (
                      {getDurationMeta(recommendedDuration).label} tier fits best).
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDurationChange(recommendedDuration)}
                      className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
                    >
                      Use {getDurationMeta(recommendedDuration).label}
                    </button>
                  </div>
                )}
              </div>

              {/* Quantity + Line Estimate */}
              <div className="flex items-center justify-between gap-4 border-t border-slate-200 dark:border-zinc-800 pt-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Line Estimate ({durationMeta.label})
                  </p>
                  <p className="font-mono text-3xl font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                    {formatCurrency(unitPackagePrice * quantity)}
                  </p>
                </div>

                <div className="flex items-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() =>
                      setQuantity((q) => Math.max(product.minOrderQty, q - 1))
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-l-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-zinc-700 cursor-pointer"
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
                    className="h-10 w-14 bg-transparent text-center font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100 tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-r-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {exceedsAvailable && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Only {available} units available on these dates.
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(available)}
                    className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
                  >
                    Cap to {available}
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={available === 0}
                onClick={() => {
                  addToBag(product.id, quantity, duration);
                  openQuoteBagDrawer();
                }}
                className="hidden lg:block w-full rounded-xl bg-[#1E3A5F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#162D4A] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500 cursor-pointer"
              >
                {available === 0
                  ? 'Booked Out on Selected Dates'
                  : bagEntry
                    ? 'Add More to Quote Bag'
                    : 'Add to Quote Bag'}
              </button>

              <div className="hidden lg:flex items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 dark:text-zinc-400">
                  <span>{vendor?.city ?? 'Nairobi'}</span>
                  <span aria-hidden="true">·</span>
                  <span>1% Ata service fee</span>
                </div>

                <button
                  type="button"
                  onClick={toggleWishlist}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    wishlisted
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${wishlisted ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  {wishlisted ? 'Saved' : 'Save for later'}
                </button>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
                Fulfilled by {vendor?.name ?? 'supplier'}. Final quotation includes
                supplier delivery/setup plus a 1% Ata service charge. Direct supplier
                contacts unlock upon booking confirmation.
              </p>
            </div>
          </div>
        </div>

        {/* More from this supplier */}
        {relatedByVendor.length > 0 && vendor && (
          <section className="mt-14 border-t border-slate-200 dark:border-zinc-800 pt-10">
            <div className="flex items-baseline justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
                You may also like
              </h2>
              <button
                type="button"
                onClick={() => openVendorProfile(vendor.id)}
                className="text-xs font-semibold text-[#1E3A5F] dark:text-sky-400 hover:underline underline-offset-4 cursor-pointer"
              >
                View all from {vendor.name}
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedByVendor.map((rel) => (
                <article
                  key={rel.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-zinc-700"
                >
                  <button
                    type="button"
                    onClick={() => openProductPage(rel.id)}
                    className="aspect-[4/3] w-full text-left cursor-pointer bg-slate-100 dark:bg-zinc-800"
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
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      <span>{rel.category} · Supplied by </span>
                      <button
                        type="button"
                        onClick={() => openVendorProfile(vendor.id)}
                        className="font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline underline-offset-4 cursor-pointer"
                      >
                        {vendor.name}
                      </button>
                    </p>
                    <button
                      type="button"
                      onClick={() => openProductPage(rel.id)}
                      className="mt-1 text-left text-sm font-semibold text-slate-900 dark:text-zinc-100 hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer"
                    >
                      {rel.name}
                    </button>
                    <p className="mt-2 font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                      {formatCurrency(rel.dailyRate)} / 1-day
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky mobile CTA */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
            {durationMeta.label} · {quantity} units
          </p>
          <p className="font-mono text-base font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
            {formatCurrency(unitPackagePrice * quantity)}
          </p>
        </div>
        <button
          type="button"
          disabled={available === 0}
          onClick={() => {
            addToBag(product.id, quantity, duration);
            openQuoteBagDrawer();
          }}
          className="rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162D4A] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500 cursor-pointer"
        >
          {available === 0
            ? 'Booked Out'
            : bagEntry
              ? 'Add More'
              : 'Add to Bag'}
        </button>
      </div>
    </>
  );
};
