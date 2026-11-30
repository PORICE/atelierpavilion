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
import { AP_SURFACES } from '../utils/designTokens';
import {
  calculateVendorEstimate,
  formatCurrency,
  formatDateShort,
  getAvailableStockForDates,
  getDurationMeta,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { FormErrorSummary } from './FormErrorSummary';
import { ProductVisual } from './ProductVisual';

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
    if (eventContext.renterPhone.replace(/\D/g, '').length < 9)
      errs.renterPhone = 'Enter a valid phone number.';
    if (
      !(Number(eventContext.estimatedBudgetKes) > 0) &&
      !(Number(eventContext.budgetMinKes) > 0 && Number(eventContext.budgetMaxKes) > 0)
    )
      errs.estimatedBudgetKes = 'Enter an estimated budget or a budget range.';
    if (eventContext.notes.trim().length < 12)
      errs.notes = 'Add a brief event description (at least 12 characters).';
    if (!eventContext.startDate) errs.startDate = 'Load-in date is required.';
    if (datesInvalid) errs.endDate = 'Pickup date must be on or after load-in date.';
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;
    submitQuoteRequests();
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4 text-xs text-[#525C6E] dark:text-[#9CA3AF]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Marketplace
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
            Event Quote Bag
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
          <Calendar className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
          {formatDateShort(eventContext.startDate)} – {formatDateShort(eventContext.endDate)} ·{' '}
          {rentalDays} {rentalDays === 1 ? 'day' : 'days'}
        </span>
      </nav>

      {/* Page Heading */}
      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1E3A5F] dark:text-[#A8CCF5]">
            Quotation Request Builder
          </p>
          <div className="mt-2 flex items-center gap-2.5">
            <div className="h-2 w-24 overflow-hidden rounded-full bg-[#CBD2DE] dark:bg-[#272B36]">
              <div className="h-full w-1/2 rounded-full bg-[#1E3A5F]" />
            </div>
            <span className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
              Step 1 of 2 · Review &amp; Dispatch
            </span>
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            Event Quote Bag
          </h1>
          <p className="mt-1 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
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
            className={`inline-flex items-center gap-1.5 self-start rounded-xl px-4 py-2 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnDestructive}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Quote Bag
          </button>
        )}
      </div>

      {/* Two-step Clear Bag Banner */}
      {confirmClearBag && groupedByVendor.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F05252]/35 bg-[#F05252]/10 px-4 py-3">
          <p className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
            Remove all {quoteBag.length} catalog lines ({totalUnitsCount} total units) across{' '}
            {groupedByVendor.length} {groupedByVendor.length === 1 ? 'supplier' : 'suppliers'}?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClearBag(false)}
              className={`rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Keep items
            </button>
            <button
              type="button"
              onClick={() => {
                clearBag();
                setConfirmClearBag(false);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnSecondaryCoral}`}
            >
              Confirm clear bag
            </button>
          </div>
        </div>
      )}

      {groupedByVendor.length === 0 ? (
        <div className={`mt-8 ${AP_SURFACES.card} p-14 text-center`}>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            Your quote bag is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#525C6E] dark:text-[#9CA3AF]">
            Add tents, chairs, tables, linens, or audio visual equipment from the marketplace
            to calculate an instant KES baseline estimate.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className={`mt-6 rounded-xl px-5 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <>
          {/* Duration Sync & Readiness Bar */}
          <div className={`mt-6 flex flex-col gap-3 ${AP_SURFACES.card} p-4 lg:flex-row lg:items-center lg:justify-between`}>
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  mismatchedDurationCount > 0 || stockOrMinIssuesCount > 0
                    ? 'bg-[#FFC247]/22 text-[#7A5100] dark:text-[#FFD67A]'
                    : 'bg-[#1E3A5F]/12 text-[#162D4A] dark:text-[#A8CCF5]'
                }`}
              >
                {mismatchedDurationCount > 0 || stockOrMinIssuesCount > 0 ? (
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                  {mismatchedDurationCount > 0
                    ? `${mismatchedDurationCount} ${
                        mismatchedDurationCount === 1 ? 'item does' : 'items do'
                      } not match your ${rentalDays}-day event span (${recommendedDurationMeta.label} tier)`
                    : `All items match your ${rentalDays}-day event span (${recommendedDurationMeta.label} pricing)`}
                </p>
                <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Sync all to {recommendedDurationMeta.label}
                </button>
              )}
              <div
                role="group"
                aria-label="Apply package duration to all items"
                className="inline-flex items-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-1"
              >
                <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
                  Set all
                </span>
                {RENTAL_DURATIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => applyDurationToAll(opt.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      opt.id === recommendedDuration
                        ? 'bg-[#FAF7F2] dark:bg-[#181B22] text-[#1E3A5F] dark:text-[#A8CCF5]'
                        : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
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
                    className={`${AP_SURFACES.card} overflow-hidden`}
                  >
                    <div className="flex items-center justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-5 py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {vendor.logoDataUrl ? (
                          <img
                            src={vendor.logoDataUrl}
                            alt={`${vendor.name} logo`}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] object-contain p-1 shrink-0"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E3A5F]/20 bg-[#1E3A5F]/10 text-[#1E3A5F] dark:text-[#A8CCF5]">
                            <Building2 className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openVendorProfile(vendor.id)}
                            className="truncate text-left text-base font-bold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
                          >
                            {vendor.name}
                          </button>
                          <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                            {vendor.city} · {items.length}{' '}
                            {items.length === 1 ? 'item' : 'items'} ({vendorUnits} units)
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                          Equipment Subtotal
                        </p>
                        <p className="font-mono text-sm font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                          {formatCurrency(estimate.itemsSubtotal)}
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-[#CBD2DE] dark:divide-[#272B36] px-5">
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
                                className="hidden sm:block h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] cursor-pointer"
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
                                      className="text-left text-sm font-bold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
                                    >
                                      {product.name}
                                    </button>
                                    <p className="mt-0.5 font-mono text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                                      {formatCurrency(packageRate)} / {durationMeta.unitLabel} ×{' '}
                                      {quantity}
                                    </p>
                                  </div>
                                  <p className="font-mono text-sm font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums shrink-0">
                                    {formatCurrency(lineEst)}
                                  </p>
                                </div>

                                {/* Inline metadata & warnings */}
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-semibold ${
                                      exceedsStock
                                        ? 'border border-[#FFC247]/55 bg-[#FFC247]/22 text-[#7A5100] dark:text-[#FFD67A]'
                                        : 'bg-[#1E3A5F]/12 text-[#162D4A] dark:text-[#A8CCF5]'
                                    }`}
                                  >
                                    {exceedsStock ? (
                                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    ) : (
                                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    )}
                                    {available} avail on selected dates
                                  </span>

                                  {minOrder > 1 && (
                                    <span
                                      className={`rounded-lg px-2 py-0.5 font-semibold ${
                                        belowMin
                                          ? 'border border-[#F05252]/35 bg-[#F05252]/12 text-[#B42318] dark:text-[#FCA5A5]'
                                          : 'bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF]'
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
                                      className="rounded-lg border border-[#1E3A5F]/30 bg-[#1E3A5F]/10 px-2 py-0.5 font-semibold text-[#162D4A] dark:text-[#A8CCF5] hover:bg-[#1E3A5F]/18 cursor-pointer"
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
                                      className="rounded-lg border border-[#FFC247] bg-[#FAF7F2] dark:bg-[#181B22] px-2 py-0.5 font-bold text-[#7A5100] dark:text-[#FFD67A] hover:bg-[#FFC247]/15 cursor-pointer"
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
                                      className="rounded-lg border border-[#F05252]/40 bg-[#FAF7F2] dark:bg-[#181B22] px-2 py-0.5 font-bold text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#F05252]/10 cursor-pointer"
                                    >
                                      Set min ({minOrder})
                                    </button>
                                  )}
                                </div>

                                {exceedsStock && (
                                  <p className="mt-1.5 text-[11px] font-medium text-[#7A5100] dark:text-[#FFD67A]">
                                    Exceeds supplier stock for these dates. Seller will confirm sub-rental availability, or you can cap to {available}.
                                  </p>
                                )}

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <div className="inline-flex items-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318]">
                                      <button
                                        type="button"
                                        aria-label={`Decrease ${product.name}`}
                                        onClick={() =>
                                          updateBagQuantity(product.id, quantity - 1)
                                        }
                                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-xl text-[#20232B] dark:text-[#F4F5F7] hover:bg-[#CBD2DE] dark:hover:bg-[#272B36] cursor-pointer"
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
                                        className="h-9 w-12 bg-transparent text-center font-mono text-xs font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        aria-label={`Increase ${product.name}`}
                                        onClick={() =>
                                          updateBagQuantity(product.id, quantity + 1)
                                        }
                                        className="flex h-9 w-9 items-center justify-center rounded-r-xl text-[#20232B] dark:text-[#F4F5F7] hover:bg-[#CBD2DE] dark:hover:bg-[#272B36] cursor-pointer"
                                      >
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                    </div>

                                    <div
                                      role="group"
                                      aria-label={`Duration for ${product.name}`}
                                      className="inline-flex items-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-1"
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
                                            className={`min-h-[44px] rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                              active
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

                                  <button
                                    type="button"
                                    aria-label={`Remove ${product.name}`}
                                    onClick={() => removeFromBag(product.id)}
                                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F05252]/10 hover:text-[#B42318] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer"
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
              <section className={`${AP_SURFACES.card} p-6`}>
                <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1E3A5F] dark:text-[#A8CCF5]">
                  Instant Baseline Estimate
                </h2>

                {/* Per-vendor breakdown when multiple suppliers */}
                <div className="mt-4 space-y-2 border-b border-[#CBD2DE] dark:border-[#272B36] pb-3">
                  {groupedByVendor.map(({ vendor, items, estimate }) => (
                    <div
                      key={vendor.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-[#20232B] dark:text-[#F4F5F7] font-medium">
                        {vendor.name}{' '}
                        <span className="text-[#525C6E] dark:text-[#9CA3AF] font-normal">
                          ({items.length} {items.length === 1 ? 'line' : 'lines'})
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums shrink-0">
                        {formatCurrency(estimate.itemsSubtotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between text-[#525C6E] dark:text-[#9CA3AF]">
                    <dt>Combined Equipment Subtotal</dt>
                    <dd className="font-mono font-medium text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                      {formatCurrency(combinedEstimate.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#525C6E] dark:text-[#9CA3AF]">
                    <dt>Ata Service Charge (1%)</dt>
                    <dd className="font-mono font-medium text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                      {formatCurrency(combinedEstimate.ataServiceFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#525C6E] dark:text-[#9CA3AF]">
                    <dt>Estimated VAT (16%)</dt>
                    <dd className="font-mono font-medium text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                      {formatCurrency(combinedEstimate.tax)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#CBD2DE] dark:border-[#272B36] pt-3 text-base font-bold text-[#20232B] dark:text-[#F4F5F7]">
                    <dt>Estimated Total</dt>
                    <dd className="font-mono text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                      {formatCurrency(combinedEstimate.total)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11px] leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                  Supplier delivery &amp; setup fees are quoted after venue review.
                  Direct supplier phone and email unlock after booking confirmation.
                </p>
              </section>

              <form
                noValidate
                onSubmit={handleSubmit}
                className={`${AP_SURFACES.card} p-6 space-y-4`}
              >
                <h2 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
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
                    renterPhone: 'Phone',
                    estimatedBudgetKes: 'Estimated budget',
                    notes: 'Event description',
                    startDate: 'Load-in date',
                    endDate: 'Pickup date',
                  }}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                      className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                    />
                    {fieldErrors.eventName && (
                      <p
                        id="quote-err-eventName"
                        className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                      >
                        {fieldErrors.eventName}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                      Event Type
                    </span>
                    <input
                      type="text"
                      value={eventContext.eventType}
                      onChange={(e) =>
                        updateEventContext({ eventType: e.target.value })
                      }
                      className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                      Load-In Date
                    </span>
                    <input
                      id="quote-startDate"
                      type="date"
                      aria-invalid={!!fieldErrors.startDate}
                      aria-describedby={
                        fieldErrors.startDate ? 'quote-err-startDate' : undefined
                      }
                      value={eventContext.startDate}
                      onChange={(e) =>
                        updateEventContext({ startDate: e.target.value })
                      }
                      className={`mt-1 w-full px-3 py-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
                    />
                    {fieldErrors.startDate && (
                      <p
                        id="quote-err-startDate"
                        className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                      >
                        {fieldErrors.startDate}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                      className={`mt-1 w-full px-3 py-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
                    />
                  </label>
                </div>
                <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                  Dates use YYYY-MM-DD. Pickup must be on or after load-in ({rentalDays}{' '}
                  {rentalDays === 1 ? 'day' : 'days'}).
                </p>
                {(datesInvalid || fieldErrors.endDate) && (
                  <p
                    id="quote-err-endDate"
                    role="alert"
                    className="text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                  >
                    {fieldErrors.endDate ||
                      'Pickup date must be on or after load-in date.'}
                  </p>
                )}

                <label className="block">
                  <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                    className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                  />
                  {fieldErrors.venueAddress && (
                    <p
                      id="quote-err-venueAddress"
                      className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                    >
                      {fieldErrors.venueAddress}
                    </p>
                  )}
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                      className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                    />
                    {fieldErrors.renterName && (
                      <p
                        id="quote-err-renterName"
                        className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                      >
                        {fieldErrors.renterName}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                      Phone
                    </span>
                    <input
                      id="quote-renterPhone"
                      type="tel"
                      autoComplete="tel"
                      aria-invalid={!!fieldErrors.renterPhone}
                      aria-describedby={
                        fieldErrors.renterPhone ? 'quote-err-renterPhone' : undefined
                      }
                      value={eventContext.renterPhone}
                      onChange={(e) =>
                        updateEventContext({ renterPhone: e.target.value })
                      }
                      className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                    />
                    {fieldErrors.renterPhone && (
                      <p
                        id="quote-err-renterPhone"
                        className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                      >
                        {fieldErrors.renterPhone}
                      </p>
                    )}
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                    className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                  />
                  {fieldErrors.renterEmail && (
                    <p
                      id="quote-err-renterEmail"
                      className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                    >
                      {fieldErrors.renterEmail}
                    </p>
                  )}
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                      Estimated Budget (KES)
                    </span>
                    <input
                      id="quote-estimatedBudgetKes"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      aria-invalid={!!fieldErrors.estimatedBudgetKes}
                      aria-describedby={
                        fieldErrors.estimatedBudgetKes
                          ? 'quote-err-estimatedBudgetKes'
                          : undefined
                      }
                      value={eventContext.estimatedBudgetKes ?? ''}
                      onChange={(e) =>
                        updateEventContext({
                          estimatedBudgetKes: Number(e.target.value) || undefined,
                        })
                      }
                      className={`mt-1 w-full px-3 py-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                      Budget Range From
                    </span>
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={eventContext.budgetMinKes ?? ''}
                      onChange={(e) =>
                        updateEventContext({
                          budgetMinKes: Number(e.target.value) || undefined,
                        })
                      }
                      className={`mt-1 w-full px-3 py-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                      Budget Range To
                    </span>
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={eventContext.budgetMaxKes ?? ''}
                      onChange={(e) =>
                        updateEventContext({
                          budgetMaxKes: Number(e.target.value) || undefined,
                        })
                      }
                      className={`mt-1 w-full px-3 py-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
                    />
                  </label>
                </div>
                {fieldErrors.estimatedBudgetKes && (
                  <p
                    id="quote-err-estimatedBudgetKes"
                    className="text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                  >
                    {fieldErrors.estimatedBudgetKes}
                  </p>
                )}
                <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                  The declared budget or the midpoint of a range is used to calculate supplier
                  unlock fees. It is not a supplier quotation.
                </p>

                <label className="block">
                  <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                    Site Access &amp; Setup Notes for Seller
                  </span>
                  <textarea
                    id="quote-notes"
                    rows={2}
                    value={eventContext.notes}
                    onChange={(e) =>
                      updateEventContext({ notes: e.target.value })
                    }
                    className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                  />
                  {fieldErrors.notes && (
                    <p
                      id="quote-err-notes"
                      className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]"
                    >
                      {fieldErrors.notes}
                    </p>
                  )}
                </label>

                <button
                  type="submit"
                  className={`w-full rounded-xl px-5 py-3 text-sm ${AP_SURFACES.btnPrimary}`}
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Continue browsing
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
