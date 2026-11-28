import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { RentalDuration, RentalProduct, Vendor } from '../types/rental';
import {
  calculateRentalDays,
  calculateVendorEstimate,
  formatCurrency,
  formatDateShort,
  getAvailableStockForDates,
  getDurationMeta,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { useFocusTrap } from '../utils/focusTrap';
import { ProductVisual } from './ProductVisual';

interface GroupedBagVendor {
  vendorId: string;
  vendor?: Vendor;
  items: {
    product: RentalProduct;
    quantity: number;
    duration: RentalDuration;
    unitPrice: number;
    lineTotal: number;
    availableStock: number;
  }[];
  itemsSubtotal: number;
  estimatedTax: number;
  ataServiceFee: number;
  estimatedTotal: number;
}

export const QuoteBagDrawer: React.FC = () => {
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const {
    isQuoteBagOpen,
    closeQuoteBagDrawer,
    quoteBag,
    products,
    vendors,
    eventContext,
    quoteRequests,
    updateBagQuantity,
    updateBagDuration,
    removeFromBag,
    clearBag,
    openQuoteBagPage,
    totalBagCount,
  } = useMarketplace();

  const [confirmClear, setConfirmClear] = useState(false);

  useFocusTrap(isQuoteBagOpen, drawerRef, closeQuoteBagDrawer);

  useEffect(() => {
    if (!isQuoteBagOpen) {
      setConfirmClear(false);
    }
  }, [isQuoteBagOpen]);

  const fallbackRentalDays = useMemo(
    () => calculateRentalDays(eventContext.startDate, eventContext.endDate),
    [eventContext.startDate, eventContext.endDate]
  );

  const groupedByVendor = useMemo<GroupedBagVendor[]>(() => {
    const map = new Map<
      string,
      {
        product: RentalProduct;
        quantity: number;
        duration: RentalDuration;
        unitPrice: number;
        lineTotal: number;
        availableStock: number;
      }[]
    >();

    for (const bagItem of quoteBag) {
      const product = products.find((p) => p.id === bagItem.productId);
      if (!product) continue;
      const unitPrice = getProductDurationPrice(product, bagItem.duration);
      const availableStock = getAvailableStockForDates(
        product,
        eventContext.startDate,
        eventContext.endDate,
        quoteRequests
      );
      const entry = {
        product,
        quantity: bagItem.quantity,
        duration: bagItem.duration,
        unitPrice,
        lineTotal: unitPrice * bagItem.quantity,
        availableStock,
      };
      const existing = map.get(product.vendorId) ?? [];
      existing.push(entry);
      map.set(product.vendorId, existing);
    }

    const groups: GroupedBagVendor[] = [];
    for (const [vendorId, items] of map.entries()) {
      const vendor = vendors.find((v) => v.id === vendorId);
      const est = calculateVendorEstimate(
        items.map((i) => ({
          product: i.product,
          quantity: i.quantity,
          duration: i.duration,
        })),
        fallbackRentalDays,
        vendor
      );
      groups.push({
        vendorId,
        vendor,
        items,
        itemsSubtotal: est.itemsSubtotal,
        ataServiceFee: est.ataServiceFee,
        estimatedTax: est.estimatedTax,
        estimatedTotal: est.estimatedTotal,
      });
    }
    return groups;
  }, [
    quoteBag,
    products,
    vendors,
    eventContext.startDate,
    eventContext.endDate,
    quoteRequests,
    fallbackRentalDays,
  ]);

  if (!isQuoteBagOpen) return null;

  const totalEquipmentSubtotal = groupedByVendor.reduce(
    (sum, g) => sum + g.itemsSubtotal,
    0
  );
  const totalEstimatedFeesAndVat = groupedByVendor.reduce(
    (sum, g) => sum + g.ataServiceFee + g.estimatedTax,
    0
  );
  const grandEstimatedTotal = groupedByVendor.reduce(
    (sum, g) => sum + g.estimatedTotal,
    0
  );

  const hasValidationIssue = groupedByVendor.some((g) =>
    g.items.some(
      (item) =>
        item.quantity > item.availableStock ||
        item.quantity < (item.product.minOrderQty ?? 1)
    )
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeQuoteBagDrawer();
      }}
    >
      <aside
        ref={drawerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-drawer-title"
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
                Event Quote Bag
              </span>
              {groupedByVendor.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-zinc-300">
                  <Building2 className="h-3 w-3 text-slate-500 dark:text-zinc-400" aria-hidden="true" />
                  {groupedByVendor.length}{' '}
                  {groupedByVendor.length === 1 ? 'supplier RFQ' : 'supplier RFQs'}
                </span>
              )}
            </div>
            <h2
              id="quote-drawer-title"
              className="mt-1 font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100"
            >
              Quote Bag ({totalBagCount} {totalBagCount === 1 ? 'unit' : 'units'})
            </h2>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
              <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {formatDateShort(eventContext.startDate)} – {formatDateShort(eventContext.endDate)}{' '}
                ({fallbackRentalDays} {fallbackRentalDays === 1 ? 'day' : 'days'})
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {quoteBag.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-zinc-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Clear
              </button>
            )}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeQuoteBagDrawer}
              aria-label="Close quote bag"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Two-step clear confirmation banner */}
        {confirmClear && quoteBag.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-b border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-5 py-2.5">
            <span className="text-xs font-medium text-rose-800 dark:text-rose-200">
              Remove all {quoteBag.length} catalog lines from your bag?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-md border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearBag();
                  setConfirmClear(false);
                }}
                className="rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirm clear
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {groupedByVendor.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-4 font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
                Your quote bag is empty
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                Add rental items from one or more suppliers to compare durations, verify stock for your event dates, and dispatch RFQs.
              </p>
            </div>
          ) : (
            groupedByVendor.map((group) => {
              const vendorUnitCount = group.items.reduce(
                (sum, i) => sum + i.quantity,
                0
              );
              return (
                <section
                  key={group.vendorId}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/60 overflow-hidden"
                >
                  {/* Supplier Group Header */}
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-100/80 dark:bg-zinc-800/60 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        {group.vendor?.name ?? 'Verified Supplier'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {group.vendor?.city ?? 'Nairobi'} · {group.items.length}{' '}
                        {group.items.length === 1 ? 'item' : 'items'} ({vendorUnitCount} units)
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        Equipment
                      </p>
                      <p className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                        {formatCurrency(group.itemsSubtotal)}
                      </p>
                    </div>
                  </div>

                  {/* Line Items */}
                  <ul className="divide-y divide-slate-200 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                    {group.items.map(
                      ({
                        product,
                        quantity,
                        duration,
                        unitPrice,
                        lineTotal,
                        availableStock,
                      }) => {
                        const minOrder = product.minOrderQty ?? 1;
                        const exceedsStock = quantity > availableStock;
                        const belowMin = quantity < minOrder;

                        return (
                          <li key={product.id} className="p-3.5 space-y-3">
                            <div className="flex gap-3">
                              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-800">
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

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                                    {product.name}
                                  </p>
                                  <p className="shrink-0 font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                                    {formatCurrency(lineTotal)}
                                  </p>
                                </div>

                                <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                                  {formatCurrency(unitPrice)} / {getDurationMeta(duration).unitLabel}
                                </p>

                                {/* Stock & MOQ metadata */}
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium ${
                                      exceedsStock
                                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                    }`}
                                  >
                                    {exceedsStock && (
                                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                                    )}
                                    {availableStock} avail for dates
                                  </span>
                                  {minOrder > 1 && (
                                    <span
                                      className={`rounded px-1.5 py-0.5 font-medium ${
                                        belowMin
                                          ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                                      }`}
                                    >
                                      Min {minOrder}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Inline Duration Switcher + Quantity Stepper */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                              <div
                                role="group"
                                aria-label={`Rental duration for ${product.name}`}
                                className="inline-flex rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 p-0.5"
                              >
                                {RENTAL_DURATIONS.map((opt) => {
                                  const active = duration === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() => updateBagDuration(product.id, opt.id)}
                                      className={`rounded px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                                        active
                                          ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs'
                                          : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
                                  <button
                                    type="button"
                                    onClick={() => updateBagQuantity(product.id, quantity - 1)}
                                    aria-label={`Decrease ${product.name} quantity`}
                                    className="flex h-7 w-7 items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-l-md cursor-pointer"
                                  >
                                    <Minus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                                    {quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateBagQuantity(product.id, quantity + 1)}
                                    aria-label={`Increase ${product.name} quantity`}
                                    className="flex h-7 w-7 items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-r-md cursor-pointer"
                                  >
                                    <Plus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => removeFromBag(product.id)}
                                  aria-label={`Remove ${product.name} from bag`}
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-700 text-slate-400 dark:text-zinc-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </li>
                        );
                      }
                    )}
                  </ul>
                </section>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/80 px-5 py-4 space-y-3">
          {hasValidationIssue && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                One or more lines exceed available stock for these dates or sit below supplier minimum order quantity.
              </span>
            </div>
          )}

          {quoteBag.length > 0 && (
            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
                <span>Equipment subtotal</span>
                <span className="font-mono tabular-nums text-slate-700 dark:text-zinc-200">
                  {formatCurrency(totalEquipmentSubtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
                <span>Est. ATA service &amp; VAT</span>
                <span className="font-mono tabular-nums text-slate-700 dark:text-zinc-200">
                  {formatCurrency(totalEstimatedFeesAndVat)}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-slate-200 dark:border-zinc-800 pt-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                  Estimated total
                </span>
                <span className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {formatCurrency(grandEstimatedTotal)}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              onClick={openQuoteBagPage}
              disabled={quoteBag.length === 0}
              className="w-full rounded-lg bg-[#1E3A5F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#162D4A] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {groupedByVendor.length > 1
                ? `Review & Dispatch ${groupedByVendor.length} Supplier RFQs`
                : 'Review Full Quote'}
            </button>
            <button
              type="button"
              onClick={closeQuoteBagDrawer}
              className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Continue browsing
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
