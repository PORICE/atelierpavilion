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
  getGuestCapacitySuggestion,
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
        className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4 text-xs text-[#64748B] dark:text-[#94A3B8]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Marketplace
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Event Quote Bag
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
          <Calendar className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
          {formatDateShort(eventContext.startDate)} – {formatDateShort(eventContext.endDate)} ·{' '}
          {rentalDays} {rentalDays === 1 ? 'day' : 'days'}
        </span>
      </nav>

      {/* Page Heading */}
      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0F766E] dark:text-[#2DD4BF]">
            Quotation Request Builder
          </p>
          <div className="mt-2 flex items-center gap-2.5">
            <div className="h-2 w-24 overflow-hidden rounded-[var(--ap-radius-sm,4px)] bg-[#E2E8F0] dark:bg-[#1F2937]">
              <div className="h-full w-1/2 rounded-[var(--ap-radius-sm,4px)] bg-[#0F766E] dark:bg-[#14B8A6]" />
            </div>
            <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
              Step 1 of 2
            </span>
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Event Quote Bag
          </h1>
        </div>

        {groupedByVendor.length > 0 && !confirmClearBag && (
          <button
            type="button"
            onClick={() => setConfirmClearBag(true)}
            className={`inline-flex items-center gap-1.5 self-start rounded-[var(--ap-radius-lg,10px)] px-4 py-2 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnDestructive}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Quote Bag
          </button>
        )}
      </div>

      {/* Two-step Clear Bag Banner */}
      {confirmClearBag && groupedByVendor.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--ap-radius-xl,12px)] border border-[#DC2626]/35 bg-[#FEF2F2] dark:bg-[#450A0A]/50 px-4 py-3">
          <p className="text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
            Remove {quoteBag.length} lines ({totalUnitsCount} units) across{' '}
            {groupedByVendor.length} {groupedByVendor.length === 1 ? 'supplier' : 'suppliers'}?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClearBag(false)}
              className={`rounded-[var(--ap-radius-lg,10px)] px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Keep items
            </button>
            <button
              type="button"
              onClick={() => {
                clearBag();
                setConfirmClearBag(false);
              }}
              className={`rounded-[var(--ap-radius-lg,10px)] px-3 py-1.5 text-xs ${AP_SURFACES.btnSecondaryCoral}`}
            >
              Confirm clear
            </button>
          </div>
        </div>
      )}

      {groupedByVendor.length === 0 ? (
        <div className={`mt-8 ${AP_SURFACES.card} p-14 text-center`}>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Your quote bag is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#475569] dark:text-[#94A3B8]">
            Add rentals to request supplier quotes.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className={`mt-6 rounded-[var(--ap-radius-lg,10px)] px-5 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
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
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--ap-radius-lg,10px)] ${
                  mismatchedDurationCount > 0 || stockOrMinIssuesCount > 0
                    ? 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
                    : 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                }`}
              >
                {mismatchedDurationCount > 0 || stockOrMinIssuesCount > 0 ? (
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {mismatchedDurationCount > 0
                    ? `${mismatchedDurationCount} item(s) differ from ${rentalDays}d span (${recommendedDurationMeta.label})`
                    : `Matched to ${rentalDays}d span (${recommendedDurationMeta.label})`}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {stockOrMinIssuesCount > 0
                    ? `${stockOrMinIssuesCount} line(s) need stock or min-order adjustment.`
                    : `${quoteBag.length} lines · ${totalUnitsCount} units · ${groupedByVendor.length} ${
                        groupedByVendor.length === 1 ? 'supplier' : 'suppliers'
                      }`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {mismatchedDurationCount > 0 && (
                <button
                  type="button"
                  onClick={() => applyDurationToAll(recommendedDuration)}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-3.5 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Sync to {recommendedDurationMeta.label}
                </button>
              )}
              <div
                role="group"
                aria-label="Apply package duration to all items"
                className="inline-flex items-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-1"
              >
                <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  Set all
                </span>
                {RENTAL_DURATIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => applyDurationToAll(opt.id)}
                    className={`rounded-[var(--ap-radius-md,8px)] px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      opt.id === recommendedDuration
                        ? 'bg-white dark:bg-[#111827] text-[#0F766E] dark:text-[#2DD4BF]'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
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
                    <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-5 py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {vendor.logoDataUrl ? (
                          <img
                            src={vendor.logoDataUrl}
                            alt={`${vendor.name} logo`}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] object-contain p-1 shrink-0"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--ap-radius-lg,10px)] border border-[#0F766E]/20 bg-[#F0FDFA] dark:bg-[#134E4A]/40 text-[#0F766E] dark:text-[#2DD4BF]">
                            <Building2 className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openVendorProfile(vendor.id)}
                            className="truncate text-left text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
                          >
                            {vendor.name}
                          </button>
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {vendor.city} · {items.length}{' '}
                            {items.length === 1 ? 'item' : 'items'} ({vendorUnits} units)
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                          Subtotal
                        </p>
                        <p className="font-mono text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                          {formatCurrency(estimate.itemsSubtotal)}
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] px-5">
                      {items.map(({ product, quantity, duration, available }) => {
                        const durationMeta = getDurationMeta(duration);
                        const packageRate = getProductDurationPrice(product, duration);
                        const lineEst = packageRate * quantity;
                        const exceedsStock = quantity > available;
                        const minOrder = product.minOrderQty ?? 1;
                        const belowMin = quantity < minOrder;
                        const durationDiffersFromSpan = duration !== recommendedDuration;
                        const capacityHint = getGuestCapacitySuggestion(
                          product,
                          eventContext.guestCount
                        );

                        return (
                          <div key={product.id} className="py-5">
                            <div className="flex items-start gap-4">
                              <button
                                type="button"
                                onClick={() => openProductPage(product.id)}
                                className="hidden sm:block h-20 w-24 shrink-0 overflow-hidden rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] cursor-pointer"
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
                                      className="text-left text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
                                    >
                                      {product.name}
                                    </button>
                                    <p className="mt-0.5 font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                                      {formatCurrency(packageRate)} / {durationMeta.unitLabel} ×{' '}
                                      {quantity}
                                    </p>
                                  </div>
                                  <p className="font-mono text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums shrink-0">
                                    {formatCurrency(lineEst)}
                                  </p>
                                </div>

                                {/* Inline metadata & warnings */}
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] px-2 py-0.5 font-semibold ${
                                      exceedsStock
                                        ? 'border border-[#D97706]/40 bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
                                        : 'bg-[#F0FDFA] text-[#115E59] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                                    }`}
                                  >
                                    {exceedsStock ? (
                                      <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    ) : (
                                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    )}
                                    {available} avail
                                  </span>

                                  {minOrder > 1 && (
                                    <span
                                      className={`rounded-[var(--ap-radius-md,8px)] px-2 py-0.5 font-semibold ${
                                        belowMin
                                          ? 'border border-[#DC2626]/35 bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#450A0A]/50 dark:text-[#F87171]'
                                          : 'bg-[#F1F5F9] dark:bg-[#090D16] text-[#64748B] dark:text-[#94A3B8]'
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
                                      className="rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-2 py-0.5 font-semibold text-[#115E59] dark:text-[#2DD4BF] hover:bg-[#0F766E]/18 cursor-pointer"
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
                                      className="rounded-[var(--ap-radius-md,8px)] border border-[#D97706] bg-white dark:bg-[#111827] px-2 py-0.5 font-bold text-[#B45309] dark:text-[#FBBF24] hover:bg-[#FFFBEB] dark:hover:bg-[#451A03]/40 cursor-pointer"
                                    >
                                      Cap to {available}
                                    </button>
                                  )}

                                  {capacityHint && capacityHint.recommendedQty > quantity && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBagQuantity(
                                          product.id,
                                          capacityHint.recommendedQty
                                        )
                                      }
                                      className="rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/40 bg-white dark:bg-[#111827] px-2 py-0.5 font-bold text-[#115E59] dark:text-[#2DD4BF] hover:bg-[#F0FDFA] dark:hover:bg-[#134E4A]/40 cursor-pointer"
                                    >
                                      Add recommended {capacityHint.recommendedQty} units
                                    </button>
                                  )}

                                  {belowMin && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBagQuantity(product.id, minOrder)
                                      }
                                      className="rounded-[var(--ap-radius-md,8px)] border border-[#DC2626]/40 bg-white dark:bg-[#111827] px-2 py-0.5 font-bold text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/40 cursor-pointer"
                                    >
                                      Set min ({minOrder})
                                    </button>
                                  )}
                                </div>

                                {exceedsStock && (
                                  <p className="mt-1.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                                    Exceeds stock ({available} avail)
                                  </p>
                                )}

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <div className="inline-flex items-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16]">
                                      <button
                                        type="button"
                                        aria-label={`Decrease ${product.name}`}
                                        onClick={() =>
                                          updateBagQuantity(product.id, quantity - 1)
                                        }
                                        className="flex h-9 w-9 items-center justify-center rounded-l-[var(--ap-radius-lg,10px)] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2937] cursor-pointer"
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
                                        className="h-9 w-12 bg-transparent text-center font-mono text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        aria-label={`Increase ${product.name}`}
                                        onClick={() =>
                                          updateBagQuantity(product.id, quantity + 1)
                                        }
                                        className="flex h-9 w-9 items-center justify-center rounded-r-[var(--ap-radius-lg,10px)] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2937] cursor-pointer"
                                      >
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                    </div>

                                    <div
                                      role="group"
                                      aria-label={`Duration for ${product.name}`}
                                      className="inline-flex items-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-1"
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
                                            className={`h-7 rounded-[var(--ap-radius-md,8px)] px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                              active
                                                ? 'bg-white dark:bg-[#111827] text-[#0F766E] dark:text-[#2DD4BF]'
                                                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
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
                                    className="inline-flex items-center gap-1 rounded-[var(--ap-radius-lg,10px)] px-2.5 py-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:bg-[#450A0A]/40 dark:hover:text-[#F87171] transition-colors cursor-pointer"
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
                <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0F766E] dark:text-[#2DD4BF]">
                  Baseline Estimate
                </h2>

                {/* Per-vendor breakdown when multiple suppliers */}
                <div className="mt-4 space-y-2 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3">
                  {groupedByVendor.map(({ vendor, items, estimate }) => (
                    <div
                      key={vendor.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-[#0F172A] dark:text-[#F8FAFC] font-medium">
                        {vendor.name}{' '}
                        <span className="text-[#64748B] dark:text-[#94A3B8] font-normal">
                          ({items.length} {items.length === 1 ? 'line' : 'lines'})
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums shrink-0">
                        {formatCurrency(estimate.itemsSubtotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
                    <dt>Equipment Subtotal</dt>
                    <dd className="font-mono font-medium text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                      {formatCurrency(combinedEstimate.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
                    <dt>Ata Service (1%)</dt>
                    <dd className="font-mono font-medium text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                      {formatCurrency(combinedEstimate.ataServiceFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
                    <dt>Estimated VAT (16%)</dt>
                    <dd className="font-mono font-medium text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                      {formatCurrency(combinedEstimate.tax)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#E2E8F0] dark:border-[#1F2937] pt-3 text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    <dt>Estimated Total</dt>
                    <dd className="font-mono text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                      {formatCurrency(combinedEstimate.total)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  Delivery quoted post-review · Contacts unlock on booking.
                </p>
              </section>

              <form
                noValidate
                onSubmit={handleSubmit}
                className={`${AP_SURFACES.card} p-6 space-y-4`}
              >
                <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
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
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
                        className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                      >
                        {fieldErrors.eventName}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
                        className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                      >
                        {fieldErrors.startDate}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
                <p className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                  {rentalDays}d total
                </p>
                {(datesInvalid || fieldErrors.endDate) && (
                  <p
                    id="quote-err-endDate"
                    role="alert"
                    className="text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                  >
                    {fieldErrors.endDate ||
                      'Pickup date must be on or after load-in date.'}
                  </p>
                )}

                <label className="block">
                  <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
                      className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                    >
                      {fieldErrors.venueAddress}
                    </p>
                  )}
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
                        className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                      >
                        {fieldErrors.renterName}
                      </p>
                    )}
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
                        className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                      >
                        {fieldErrors.renterPhone}
                      </p>
                    )}
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
                      className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                    >
                      {fieldErrors.renterEmail}
                    </p>
                  )}
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                      Est. Budget (KES)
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
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                      Range Min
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
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                      Range Max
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
                    className="text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                  >
                    {fieldErrors.estimatedBudgetKes}
                  </p>
                )}
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Used for RFQ fee tier only.
                </p>

                <label className="block">
                  <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    Site Access &amp; Setup Notes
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
                      className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171]"
                    >
                      {fieldErrors.notes}
                    </p>
                  )}
                </label>

                <button
                  type="submit"
                  className={`w-full rounded-[var(--ap-radius-lg,10px)] px-5 py-3 text-sm ${AP_SURFACES.btnPrimary}`}
                >
                  {groupedByVendor.length === 1
                    ? 'Request Final Quote'
                    : `Request ${groupedByVendor.length} Vendor Quotes`}
                </button>
              </form>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setActiveView('catalog')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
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
