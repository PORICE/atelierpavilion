import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Minus, Plus, Trash2 } from 'lucide-react';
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
  } = useMarketplace();

  const [formError, setFormError] = useState<string | null>(null);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quoteBag.length === 0) return;
    if (
      !eventContext.eventName.trim() ||
      !eventContext.venueAddress.trim() ||
      !eventContext.renterName.trim() ||
      !eventContext.renterEmail.trim()
    ) {
      setFormError('Please fill in your event name, venue address, name, and email.');
      return;
    }
    setFormError(null);
    submitQuoteRequests();
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DDD3] pb-4 text-xs text-[#6B645C]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#1C4532] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Catalog
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#1C1917]">Event Quote Bag</span>
        </div>

        <span className="font-mono text-[11px] tabular-nums">
          {formatDateShort(eventContext.startDate)} – {formatDateShort(eventContext.endDate)} ·{' '}
          {rentalDays} {rentalDays === 1 ? 'day' : 'days'}
        </span>
      </nav>

      {/* Page Heading */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#9A7B4F]">
            Quotation Request Builder
          </p>
          <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1917]">
            Event Quote Bag
          </h1>
          <p className="mt-1 text-sm text-[#6B645C]">
            Review your selected furnishings grouped by supplier, verify package durations,
            and request formal itemized quotations.
          </p>
        </div>

        {groupedByVendor.length > 0 && (
          <button
            type="button"
            onClick={clearBag}
            className="self-start rounded-md border border-[#E4DDD3] bg-white px-3.5 py-2 text-xs font-medium text-[#6B645C] hover:border-[#991B1B] hover:text-[#991B1B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear Quote Bag
          </button>
        )}
      </div>

      {groupedByVendor.length === 0 ? (
        <div className="mt-8 rounded-lg border border-[#E4DDD3] bg-white p-14 text-center">
          <h2 className="font-editorial text-3xl font-semibold text-[#1C1917]">
            Your quote bag is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#6B645C]">
            Add tents, chairs, tables, linens, or audio visual equipment from the catalog
            to calculate an instant KES baseline estimate.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="mt-6 rounded-md bg-[#1C4532] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#153526] cursor-pointer"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Supplier Groups & Items */}
          <div className="space-y-6 lg:col-span-7">
            {groupedByVendor.map(({ vendor, items, estimate }) => (
              <section
                key={vendor.id}
                className="rounded-lg border border-[#E4DDD3] bg-white p-6"
              >
                <div className="flex items-center justify-between gap-4 border-b border-[#F2EFE9] pb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {vendor.logoDataUrl && (
                      <img
                        src={vendor.logoDataUrl}
                        alt={`${vendor.name} logo`}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded border border-[#E4DDD3] bg-white object-contain p-1 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openVendorProfile(vendor.id)}
                        className="truncate text-left text-base font-semibold text-[#1C1917] hover:text-[#1C4532] cursor-pointer"
                      >
                        {vendor.name}
                      </button>
                      <p className="text-xs text-[#6B645C]">{vendor.city}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-[#6B645C]">Items Subtotal</p>
                    <p className="font-mono text-sm font-semibold text-[#1C1917] tabular-nums">
                      {formatCurrency(estimate.itemsSubtotal)}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#F2EFE9]">
                  {items.map(({ product, quantity, duration, available }) => {
                    const durationMeta = getDurationMeta(duration);
                    const packageRate = getProductDurationPrice(product, duration);
                    const lineEst = packageRate * quantity;
                    const exceedsStock = quantity > available;

                    return (
                      <div key={product.id} className="py-5 first:pt-4 last:pb-1">
                        <div className="flex items-start gap-4">
                          <button
                            type="button"
                            onClick={() => openProductPage(product.id)}
                            className="hidden sm:block h-20 w-24 shrink-0 overflow-hidden rounded-md border border-[#E4DDD3] cursor-pointer"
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
                                  className="text-left text-sm font-semibold text-[#1C1917] hover:text-[#1C4532] cursor-pointer"
                                >
                                  {product.name}
                                </button>
                                <p className="mt-0.5 font-mono text-xs text-[#6B645C] tabular-nums">
                                  {formatCurrency(packageRate)} / {durationMeta.unitLabel} ×{' '}
                                  {quantity}
                                </p>
                              </div>
                              <p className="font-mono text-sm font-semibold text-[#1C1917] tabular-nums shrink-0">
                                {formatCurrency(lineEst)}
                              </p>
                            </div>

                            {exceedsStock && (
                              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#B45309]">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                Only {available} units free on these dates (seller will
                                confirm sub-rental availability).
                              </p>
                            )}

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <div className="inline-flex items-center rounded-md border border-[#E4DDD3] bg-[#FAF8F5]">
                                  <button
                                    type="button"
                                    aria-label={`Decrease ${product.name}`}
                                    onClick={() =>
                                      updateBagQuantity(product.id, quantity - 1)
                                    }
                                    className="p-2 text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <input
                                    type="number"
                                    min={1}
                                    value={quantity}
                                    onChange={(e) =>
                                      updateBagQuantity(
                                        product.id,
                                        Math.max(1, Number(e.target.value) || 1)
                                      )
                                    }
                                    className="w-12 bg-transparent text-center font-mono text-xs font-medium text-[#1C1917] tabular-nums focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    aria-label={`Increase ${product.name}`}
                                    onClick={() =>
                                      updateBagQuantity(product.id, quantity + 1)
                                    }
                                    className="p-2 text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>

                                <div
                                  role="group"
                                  aria-label={`Duration for ${product.name}`}
                                  className="inline-flex items-center rounded-md bg-[#F2EFE9] p-0.5"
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
                                        className={`rounded px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                          active
                                            ? 'bg-white text-[#1C1917] shadow-xs'
                                            : 'text-[#6B645C] hover:text-[#1C1917]'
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
                                className="inline-flex items-center gap-1 text-xs text-[#6B645C] hover:text-[#991B1B] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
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
            ))}
          </div>

          {/* Right Column: Baseline Estimate + Event & Contact Form */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-lg border border-[#E4DDD3] bg-white p-6">
              <h2 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                Instant Baseline Estimate
              </h2>
              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-[#6B645C]">
                  <dt>Equipment Subtotal</dt>
                  <dd className="font-mono text-[#1C1917] tabular-nums">
                    {formatCurrency(combinedEstimate.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#6B645C]">
                  <dt>Ata Service Charge (1%)</dt>
                  <dd className="font-mono text-[#1C1917] tabular-nums">
                    {formatCurrency(combinedEstimate.ataServiceFee)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#6B645C]">
                  <dt>Estimated VAT (16%)</dt>
                  <dd className="font-mono text-[#1C1917] tabular-nums">
                    {formatCurrency(combinedEstimate.tax)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#E4DDD3] pt-3 text-base font-semibold text-[#1C1917]">
                  <dt>Estimated Total</dt>
                  <dd className="font-mono tabular-nums">
                    {formatCurrency(combinedEstimate.total)}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-[#6B645C]">
                Supplier delivery & setup fees will be added in your finalized quotation.
                Direct supplier phone and email unlock after booking confirmation.
              </p>
            </section>

            <form
              onSubmit={handleSubmit}
              className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-4"
            >
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                Event & Contact Details
              </h2>

              {formError && (
                <p className="rounded-md bg-[#991B1B]/10 px-3 py-2 text-xs font-medium text-[#991B1B]">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs text-[#6B645C]">Event Name</span>
                  <input
                    type="text"
                    required
                    value={eventContext.eventName}
                    onChange={(e) => updateEventContext({ eventName: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#6B645C]">Event Type</span>
                  <input
                    type="text"
                    value={eventContext.eventType}
                    onChange={(e) => updateEventContext({ eventType: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs text-[#6B645C]">Load-In Date</span>
                  <input
                    type="date"
                    value={eventContext.startDate}
                    onChange={(e) => updateEventContext({ startDate: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-xs text-[#1C1917] tabular-nums focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#6B645C]">Pickup Date</span>
                  <input
                    type="date"
                    min={eventContext.startDate}
                    value={eventContext.endDate}
                    onChange={(e) => updateEventContext({ endDate: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-xs text-[#1C1917] tabular-nums focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs text-[#6B645C]">Venue / Delivery Address</span>
                <input
                  type="text"
                  required
                  value={eventContext.venueAddress}
                  onChange={(e) => updateEventContext({ venueAddress: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs text-[#6B645C]">Planner / Contact</span>
                  <input
                    type="text"
                    required
                    value={eventContext.renterName}
                    onChange={(e) => updateEventContext({ renterName: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#6B645C]">Phone</span>
                  <input
                    type="tel"
                    value={eventContext.renterPhone}
                    onChange={(e) => updateEventContext({ renterPhone: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs text-[#6B645C]">Email</span>
                <input
                  type="email"
                  required
                  value={eventContext.renterEmail}
                  onChange={(e) => updateEventContext({ renterEmail: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs text-[#6B645C]">
                  Site Access & Setup Notes for Seller
                </span>
                <textarea
                  rows={2}
                  value={eventContext.notes}
                  onChange={(e) => updateEventContext({ notes: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                className="w-full rounded-md bg-[#1C4532] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#153526] cursor-pointer"
              >
                {groupedByVendor.length === 1
                  ? 'Submit Estimate & Request Final Quote'
                  : `Submit & Request ${groupedByVendor.length} Vendor Quotes`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
