import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Minus,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { RentalDuration, RentalProduct, Vendor } from '../types/rental';
import {
  calculateVendorEstimate,
  formatCurrency,
  formatDateShort,
  getAvailableStockForDates,
  getDurationMeta,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';
import { FormErrorSummary } from './FormErrorSummary';

export const QuoteBagView: React.FC = () => {
  const {
    quoteBag,
    products,
    vendors,
    quoteRequests,
    eventContext,
    rentalDays,
    setActiveView,
    openProductPage,
    openVendorProfile,
    updateEventContext,
    updateBagQuantity,
    updateBagDuration,
    removeFromBag,
    clearBag,
    submitQuoteRequests,
    showToast,
  } = useMarketplace();

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmClearBag, setConfirmClearBag] = useState(false);

  const recommendedDuration: RentalDuration = useMemo(() => {
    if (rentalDays >= 7) return 'weekly';
    if (rentalDays >= 3) return 'weekend';
    return '1-day';
  }, [rentalDays]);

  const recommendedDurationMeta = useMemo(
    () => getDurationMeta(recommendedDuration),
    [recommendedDuration]
  );

  const groupedByVendor = useMemo(() => {
    const groups: {
      vendor: Vendor;
      items: {
        product: RentalProduct;
        quantity: number;
        duration: RentalDuration;
        available: number;
      }[];
      estimate: ReturnType<typeof calculateVendorEstimate>;
    }[] = [];

    const map = new Map<
      string,
      {
        product: RentalProduct;
        quantity: number;
        duration: RentalDuration;
        available: number;
      }[]
    >();

    for (const bagItem of quoteBag) {
      const product = products.find((p) => p.id === bagItem.productId);
      if (!product) continue;
      const available = getAvailableStockForDates(
        product,
        eventContext.startDate,
        eventContext.endDate,
        quoteRequests
      );
      const list = map.get(product.vendorId) ?? [];
      list.push({
        product,
        quantity: bagItem.quantity,
        duration: bagItem.duration ?? '1-day',
        available,
      });
      map.set(product.vendorId, list);
    }

    map.forEach((items, vendorId) => {
      const vendor = vendors.find((v) => v.id === vendorId);
      if (!vendor) return;
      groups.push({
        vendor,
        items,
        estimate: calculateVendorEstimate(items, rentalDays, vendor),
      });
    });

    return groups;
  }, [
    quoteBag,
    products,
    vendors,
    eventContext.startDate,
    eventContext.endDate,
    quoteRequests,
    rentalDays,
  ]);

  const mismatchedDurationCount = useMemo(
    () =>
      quoteBag.filter((item) => (item.duration ?? '1-day') !== recommendedDuration)
        .length,
    [quoteBag, recommendedDuration]
  );

  const stockOrMinIssuesCount = useMemo(
    () =>
      groupedByVendor.reduce(
        (count, g) =>
          count +
          g.items.filter(
            (i) =>
              i.quantity > i.available ||
              i.quantity < (i.product.minOrderQty ?? 1)
          ).length,
        0
      ),
    [groupedByVendor]
  );

  const combinedEstimate = useMemo(() => {
    return groupedByVendor.reduce(
      (acc, g) => ({
        subtotal: acc.subtotal + g.estimate.itemsSubtotal,
        ataServiceFee: acc.ataServiceFee + g.estimate.ataServiceFee,
        tax: acc.tax + g.estimate.estimatedTax,
        total: acc.total + g.estimate.estimatedTotal,
      }),
      { subtotal: 0, ataServiceFee: 0, tax: 0, total: 0 }
    );
  }, [groupedByVendor]);

  const totalUnitsCount = useMemo(
    () => quoteBag.reduce((sum, item) => sum + item.quantity, 0),
    [quoteBag]
  );

  const datesInvalid = Boolean(
    eventContext.startDate &&
      eventContext.endDate &&
      eventContext.endDate < eventContext.startDate
  );

  const applyDurationToAll = (targetDuration: RentalDuration) => {
    for (const item of quoteBag) {
      if ((item.duration ?? '1-day') !== targetDuration) {
        updateBagDuration(item.productId, targetDuration);
      }
    }
    const meta = getDurationMeta(targetDuration);
    showToast(`Updated all bag items to ${meta.label} package pricing`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quoteBag.length === 0) return;
    const errs: Record<string, string> = {};
    if (!eventContext.eventName.trim()) errs.eventName = 'Event name is required.';
    if (!eventContext.venueAddress.trim())
      errs.venueAddress = 'Venue or delivery address is required.';
    if (!eventContext.renterName.trim()) errs.renterName = 'Planner name is required.';
    if (!eventContext.renterEmail.trim()) errs.renterEmail = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eventContext.renterEmail.trim()))
      errs.renterEmail = 'Enter a valid email address.';
    if (datesInvalid) errs.endDate = 'Pickup date must be on or after load-in date.';
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;
    submitQuoteRequests();
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 pb-4 text-xs text-slate-500 dark:text-zinc-400"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Catalog
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-slate-900 dark:text-zinc-100">
            Event Quote Bag
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-slate-600 dark:text-zinc-300">
          <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
          {formatDateShort(eventContext.startDate)} – {formatDateShort(eventContext.endDate)} ·{' '}
          {rentalDays} {rentalDays === 1 ? 'day' : 'days'}
        </span>
      </nav>

      {/* Page Heading */}
      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
            Quotation Request Builder
          </p>
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
              <div className="h-full w-1/2 rounded-full bg-[#1E3A5F] dark:bg-sky-500" />
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              Step 1 of 2 · Review &amp; Dispatch
            </span>
          </div>
          <h1 className="mt-1.5 font-editorial text-4xl font-semibold text-slate-900 dark:text-zinc-100">
            Event Quote Bag
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
            Verify package durations against your event dates, resolve stock limits, and request itemized quotes from{' '}
            {groupedByVendor.length > 0
              ? `${groupedByVendor.length} ${groupedByVendor.length === 1 ? 'supplier' : 'suppliers'}`
              : 'verified suppliers'}
            .
          </p>
        </div>

        {groupedByVendor.length > 0 && !confirmClearBag && (
          <button
            type="button"
            onClick={() => setConfirmClearBag(true)}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Quote Bag
          </button>
        )}
      </div>

      {/* Two-step Clear Bag Banner */}
      {confirmClearBag && groupedByVendor.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3">
          <p className="text-xs font-medium text-rose-800 dark:text-rose-200">
            Remove all {quoteBag.length} catalog lines ({totalUnitsCount} total units) across{' '}
            {groupedByVendor.length} {groupedByVendor.length === 1 ? 'supplier' : 'suppliers'}?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClearBag(false)}
              className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-700 cursor-pointer"
            >
              Keep items
            </button>
            <button
              type="button"
              onClick={() => {
                clearBag();
                setConfirmClearBag(false);
              }}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              Confirm clear bag
            </button>
          </div>
        </div>
      )}

      {groupedByVendor.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-14 text-center shadow-xs">
          <h2 className="font-editorial text-3xl font-semibold text-slate-900 dark:text-zinc-100">
            Your quote bag is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-zinc-400">
            Add tents, chairs, tables, linens, or audio visual equipment from the catalog
            to calculate an instant KES baseline estimate.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="mt-6 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#162D4A] transition-colors cursor-pointer"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <>
          {/* Duration Sync & Readiness Bar */}
          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  mismatchedDurationCount > 0 || stockOrMinIssuesCount > 0
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                    : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {mismatchedDurationCount > 0 || stockOrMinIssuesCount > 0 ? (
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                  {mismatchedDurationCount > 0
                    ? `${mismatchedDurationCount} ${
                        mismatchedDurationCount === 1 ? 'item does' : 'items do'
                      } not match your ${rentalDays}-day event span (${recommendedDurationMeta.label} tier)`
                    : `All items match your ${rentalDays}-day event span (${recommendedDurationMeta.label} pricing)`}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                  {stockOrMinIssuesCount > 0
                    ? `${stockOrMinIssuesCount} line ${
                        stockOrMinIssuesCount === 1 ? 'needs' : 'need'
                      } stock or minimum-order adjustment below.`
                    : `${quoteBag.length} catalog lines · ${totalUnitsCount} total units across ${groupedByVendor.length} ${
                        groupedByVendor.length === 1 ? 'supplier' : 'suppliers'
                      }.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {mismatchedDurationCount > 0 && (
                <button
                  type="button"
                  onClick={() => applyDurationToAll(recommendedDuration)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162D4A] transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Sync all to {recommendedDurationMeta.label}
                </button>
              )}
              <div
                role="group"
                aria-label="Apply package duration to all items"
                className="inline-flex items-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 p-0.5"
              >
                <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Set all
                </span>
                {RENTAL_DURATIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => applyDurationToAll(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      opt.id === recommendedDuration
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs'
                        : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Column: Supplier Groups & Items */}
            <div className="space-y-6 lg:col-span-7">
              {groupedByVendor.map(({ vendor, items, estimate }) => {
                const vendorUnits = items.reduce((s, i) => s + i.quantity, 0);
                return (
                  <section
                    key={vendor.id}
                    className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-800/50 px-5 py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {vendor.logoDataUrl ? (
                          <img
                            src={vendor.logoDataUrl}
                            alt={`${vendor.name} logo`}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 object-contain p-1 shrink-0"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400">
                            <Building2 className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openVendorProfile(vendor.id)}
                            className="truncate text-left text-base font-semibold text-slate-900 dark:text-zinc-100 hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer"
                          >
                            {vendor.name}
                          </button>
                          <p className="text-xs text-slate-500 dark:text-zinc-400">
                            {vendor.city} · {items.length}{' '}
                            {items.length === 1 ? 'item' : 'items'} ({vendorUnits} units)
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                          Equipment Subtotal
                        </p>
                        <p className="font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {formatCurrency(estimate.itemsSubtotal)}
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200 dark:divide-zinc-800 px-5">
                      {items.map(({ product, quantity, duration, available }) => {
                        const durationMeta = getDurationMeta(duration);
                        const packageRate = getProductDurationPrice(product, duration);
                        const lineEst = packageRate * quantity;
                        const exceedsStock = quantity > available;
                        const minOrder = product.minOrderQty ?? 1;
                        const belowMin = quantity < minOrder;
                        const durationDiffersFromSpan = duration !== recommendedDuration;

                        return (
                          <div key={product.id} className="py-5">
                            <div className="flex items-start gap-4">
                              <button
                                type="button"
                                onClick={() => openProductPage(product.id)}
                                className="hidden sm:block h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-800 cursor-pointer"
                              >
                                <ProductVisual
                                  imageUrl={product.imageUrl}
                                  visualPreset={product.visualPreset}
                                  name={product.name}
                                  category={product.category}
                                  className="h-full w-full"
                                />
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => openProductPage(product.id)}
                                      className="text-left text-sm font-semibold text-slate-900 dark:text-zinc-100 hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer"
                                    >
                                      {product.name}
                                    </button>
                                    <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                                      {formatCurrency(packageRate)} / {durationMeta.unitLabel} ×{' '}
                                      {quantity}
                                    </p>
                                  </div>
                                  <p className="font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100 tabular-nums shrink-0">
                                    {formatCurrency(lineEst)}
                                  </p>
                                </div>

                                {/* Inline metadata & warnings */}
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium ${
                                      exceedsStock
                                        ? 'border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                    }`}
                                  >
                                    {exceedsStock && (
                                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    )}
                                    {available} avail on selected dates
                                  </span>

                                  {minOrder > 1 && (
                                    <span
                                      className={`rounded-md px-2 py-0.5 font-medium ${
                                        belowMin
                                          ? 'border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                                      }`}
                                    >
                                      Min {minOrder}
                                    </span>
                                  )}

                                  {durationDiffersFromSpan && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBagDuration(product.id, recommendedDuration)
                                      }
                                      className="rounded-md border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-2 py-0.5 font-medium text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 cursor-pointer"
                                    >
                                      Switch to {recommendedDurationMeta.label}
                                    </button>
                                  )}

                                  {exceedsStock && available >= 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBagQuantity(product.id, available)
                                      }
                                      className="rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-zinc-900 px-2 py-0.5 font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/60 cursor-pointer"
                                    >
                                      Cap to {available}
                                    </button>
                                  )}

                                  {belowMin && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBagQuantity(product.id, minOrder)
                                      }
                                      className="rounded-md border border-rose-300 dark:border-rose-700 bg-white dark:bg-zinc-900 px-2 py-0.5 font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/60 cursor-pointer"
                                    >
                                      Set min ({minOrder})
                                    </button>
                                  )}
                                </div>

                                {exceedsStock && (
                                  <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                                    Exceeds supplier stock for these dates—seller will confirm sub-rental availability or you can cap to {available}.
                                  </p>
                                )}

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800">
                                      <button
                                        type="button"
                                        aria-label={`Decrease ${product.name}`}
                                        onClick={() =>
                                          updateBagQuantity(product.id, quantity - 1)
                                        }
                                        className="flex h-9 w-9 items-center justify-center rounded-l-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-zinc-700 cursor-pointer"
                                      >
                                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                      <input
                                        type="number"
                                        min={1}
                                        aria-label={`Quantity for ${product.name}`}
                                        value={quantity}
                                        onChange={(e) =>
                                          updateBagQuantity(
                                            product.id,
                                            Math.max(1, Number(e.target.value) || 1)
                                          )
                                        }
                                        className="h-9 w-12 bg-transparent text-center font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 tabular-nums focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        aria-label={`Increase ${product.name}`}
                                        onClick={() =>
                                          updateBagQuantity(product.id, quantity + 1)
                                        }
                                        className="flex h-9 w-9 items-center justify-center rounded-r-lg text-slate-700 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-zinc-700 cursor-pointer"
                                      >
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                    </div>

                                    <div
                                      role="group"
                                      aria-label={`Duration for ${product.name}`}
                                      className="inline-flex items-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 p-0.5"
                                    >
                                      {RENTAL_DURATIONS.map((opt) => {
                                        const active = duration === opt.id;
                                        return (
                                          <button
                                            key={opt.id}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() =>
                                              updateBagDuration(product.id, opt.id)
                                            }
                                            className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                              active
                                                ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs'
                                                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                                            }`}
                                          >
                                            {opt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    aria-label={`Remove ${product.name}`}
                                    onClick={() => removeFromBag(product.id)}
                                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 dark:text-zinc-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Remove
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Right Column: Baseline Estimate + Event & Contact Form */}
            <div className="space-y-6 lg:col-span-5">
              <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xs">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
                  Instant Baseline Estimate
                </h2>

                {/* Per-vendor breakdown when multiple suppliers */}
                <div className="mt-4 space-y-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
                  {groupedByVendor.map(({ vendor, items, estimate }) => (
                    <div
                      key={vendor.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-slate-600 dark:text-zinc-300">
                        {vendor.name}{' '}
                        <span className="text-slate-400 dark:text-zinc-500">
                          ({items.length} {items.length === 1 ? 'line' : 'lines'})
                        </span>
                      </span>
                      <span className="font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums shrink-0">
                        {formatCurrency(estimate.itemsSubtotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                    <dt>Combined Equipment Subtotal</dt>
                    <dd className="font-mono text-slate-900 dark:text-zinc-100 tabular-nums">
                      {formatCurrency(combinedEstimate.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                    <dt>Ata Service Charge (1%)</dt>
                    <dd className="font-mono text-slate-900 dark:text-zinc-100 tabular-nums">
                      {formatCurrency(combinedEstimate.ataServiceFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                    <dt>Estimated VAT (16%)</dt>
                    <dd className="font-mono text-slate-900 dark:text-zinc-100 tabular-nums">
                      {formatCurrency(combinedEstimate.tax)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 dark:border-zinc-800 pt-3 text-base font-semibold text-slate-900 dark:text-zinc-100">
                    <dt>Estimated Total</dt>
                    <dd className="font-mono tabular-nums">
                      {formatCurrency(combinedEstimate.total)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
                  Supplier delivery &amp; setup fees are quoted after venue review.
                  Direct supplier phone and email unlock after booking confirmation.
                </p>
              </section>

              <form
                noValidate
                onSubmit={handleSubmit}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4 shadow-xs"
              >
                <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
                  Event &amp; Contact Details
                </h2>

                <FormErrorSummary
                  errors={fieldErrors}
                  fieldIdPrefix="quote-"
                  labels={{
                    eventName: 'Event name',
                    venueAddress: 'Venue address',
                    renterName: 'Planner name',
                    renterEmail: 'Email',
                    endDate: 'Pickup date',
                  }}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                      Event Name
                    </span>
                    <input
                      id="quote-eventName"
                      type="text"
                      required
                      autoComplete="off"
                      aria-invalid={!!fieldErrors.eventName}
                      aria-describedby={
                        fieldErrors.eventName ? 'quote-err-eventName' : undefined
                      }
                      value={eventContext.eventName}
                      onChange={(e) =>
                        updateEventContext({ eventName: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                    />
                    {fieldErrors.eventName && (
                      <p
                        id="quote-err-eventName"
                        className="mt-1 text-[11px] text-rose-600 dark:text-rose-400"
                      >
                        {fieldErrors.eventName}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                      Event Type
                    </span>
                    <input
                      type="text"
                      value={eventContext.eventType}
                      onChange={(e) =>
                        updateEventContext({ eventType: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                      Load-In Date
                    </span>
                    <input
                      id="quote-startDate"
                      type="date"
                      value={eventContext.startDate}
                      onChange={(e) =>
                        updateEventContext({ startDate: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-xs text-slate-900 dark:text-zinc-100 tabular-nums focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                      Pickup Date
                    </span>
                    <input
                      id="quote-endDate"
                      type="date"
                      min={eventContext.startDate}
                      aria-invalid={datesInvalid || !!fieldErrors.endDate}
                      aria-describedby={
                        datesInvalid || fieldErrors.endDate
                          ? 'quote-err-endDate'
                          : undefined
                      }
                      value={eventContext.endDate}
                      onChange={(e) =>
                        updateEventContext({ endDate: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-mono text-xs text-slate-900 dark:text-zinc-100 tabular-nums focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Dates use YYYY-MM-DD. Pickup must be on or after load-in ({rentalDays}{' '}
                  {rentalDays === 1 ? 'day' : 'days'}).
                </p>
                {(datesInvalid || fieldErrors.endDate) && (
                  <p
                    id="quote-err-endDate"
                    role="alert"
                    className="text-[11px] text-rose-600 dark:text-rose-400"
                  >
                    {fieldErrors.endDate ||
                      'Pickup date must be on or after load-in date.'}
                  </p>
                )}

                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                    Venue / Delivery Address
                  </span>
                  <input
                    id="quote-venueAddress"
                    type="text"
                    required
                    autoComplete="street-address"
                    aria-invalid={!!fieldErrors.venueAddress}
                    aria-describedby={
                      fieldErrors.venueAddress
                        ? 'quote-err-venueAddress'
                        : undefined
                    }
                    value={eventContext.venueAddress}
                    onChange={(e) =>
                      updateEventContext({ venueAddress: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                  />
                  {fieldErrors.venueAddress && (
                    <p
                      id="quote-err-venueAddress"
                      className="mt-1 text-[11px] text-rose-600 dark:text-rose-400"
                    >
                      {fieldErrors.venueAddress}
                    </p>
                  )}
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                      Planner / Contact
                    </span>
                    <input
                      id="quote-renterName"
                      type="text"
                      required
                      autoComplete="name"
                      aria-invalid={!!fieldErrors.renterName}
                      aria-describedby={
                        fieldErrors.renterName ? 'quote-err-renterName' : undefined
                      }
                      value={eventContext.renterName}
                      onChange={(e) =>
                        updateEventContext({ renterName: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                    />
                    {fieldErrors.renterName && (
                      <p
                        id="quote-err-renterName"
                        className="mt-1 text-[11px] text-rose-600 dark:text-rose-400"
                      >
                        {fieldErrors.renterName}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                      Phone
                    </span>
                    <input
                      type="tel"
                      autoComplete="tel"
                      value={eventContext.renterPhone}
                      onChange={(e) =>
                        updateEventContext({ renterPhone: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                    Email
                  </span>
                  <input
                    id="quote-renterEmail"
                    type="email"
                    required
                    autoComplete="email"
                    aria-invalid={!!fieldErrors.renterEmail}
                    aria-describedby={
                      fieldErrors.renterEmail ? 'quote-err-renterEmail' : undefined
                    }
                    value={eventContext.renterEmail}
                    onChange={(e) =>
                      updateEventContext({ renterEmail: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                  />
                  {fieldErrors.renterEmail && (
                    <p
                      id="quote-err-renterEmail"
                      className="mt-1 text-[11px] text-rose-600 dark:text-rose-400"
                    >
                      {fieldErrors.renterEmail}
                    </p>
                  )}
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                    Site Access &amp; Setup Notes for Seller
                  </span>
                  <textarea
                    rows={2}
                    value={eventContext.notes}
                    onChange={(e) =>
                      updateEventContext({ notes: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#1E3A5F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#162D4A] cursor-pointer"
                >
                  {groupedByVendor.length === 1
                    ? 'Submit Estimate & Request Final Quote'
                    : `Submit & Request ${groupedByVendor.length} Vendor Quotes`}
                </button>
              </form>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setActiveView('catalog')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-zinc-400 hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Continue shopping
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
