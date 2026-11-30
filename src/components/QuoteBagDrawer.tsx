import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { RentalDuration, RentalProduct, Vendor } from '../types/rental';
import { AP_SURFACES } from '../utils/designTokens';
import { useFocusTrap } from '../utils/focusTrap';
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
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#20232B]/55"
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
        className="flex h-full w-full max-w-lg flex-col border-l border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1E3A5F] dark:text-[#A8CCF5]">
                Event Quote Bag
              </span>
              {groupedByVendor.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#1E3A5F]/10 px-2 py-0.5 text-[11px] font-semibold text-[#162D4A] dark:text-[#A8CCF5]">
                  <Building2 className="h-3 w-3" aria-hidden="true" />
                  {groupedByVendor.length}{' '}
                  {groupedByVendor.length === 1 ? 'supplier RFQ' : 'supplier RFQs'}
                </span>
              )}
            </div>
            <h2
              id="quote-drawer-title"
              className="mt-1 text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]"
            >
              Quote Bag ({totalBagCount} {totalBagCount === 1 ? 'unit' : 'units'})
            </h2>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
              <Calendar className="h-3 w-3 shrink-0 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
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
                className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] ${AP_SURFACES.btnDestructive}`}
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
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Two-step clear confirmation banner */}
        {confirmClear && quoteBag.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-b border-[#F05252]/30 bg-[#F05252]/10 px-5 py-2.5">
            <span className="text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
              Remove all {quoteBag.length} catalog lines from your bag?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className={`min-h-[44px] rounded-lg px-2.5 py-1 text-[11px] ${AP_SURFACES.btnNeutral}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearBag();
                  setConfirmClear(false);
                }}
                className={`min-h-[44px] rounded-lg px-2.5 py-1 text-[11px] ${AP_SURFACES.btnSecondaryCoral}`}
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
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E3A5F]/10 text-[#1E3A5F] dark:text-[#A8CCF5]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-4 text-lg font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                Your quote bag is empty
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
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
                  className="rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] overflow-hidden"
                >
                  {/* Supplier Group Header */}
                  <div className="flex items-center justify-between gap-3 border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#1F242D] px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                        {group.vendor?.name ?? 'Verified Supplier'}
                      </p>
                      <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                        {group.vendor?.city ?? 'Nairobi'} · {group.items.length}{' '}
                        {group.items.length === 1 ? 'item' : 'items'} ({vendorUnitCount} units)
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
                        Equipment
                      </p>
                      <p className="font-mono text-xs font-bold tabular-nums text-[#1E3A5F] dark:text-[#A8CCF5]">
                        {formatCurrency(group.itemsSubtotal)}
                      </p>
                    </div>
                  </div>

                  {/* Line Items */}
                  <ul className="divide-y divide-[#CBD2DE] dark:divide-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22]">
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
                          <li key={product.id} className="p-4 space-y-3">
                            <div className="flex gap-3">
                              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318]">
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
                                  <p className="truncate text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                                    {product.name}
                                  </p>
                                  <p className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#1E3A5F] dark:text-[#A8CCF5]">
                                    {formatCurrency(lineTotal)}
                                  </p>
                                </div>

                                <p className="mt-0.5 font-mono text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                                  {formatCurrency(unitPrice)} / {getDurationMeta(duration).unitLabel}
                                </p>

                                {/* Stock & MOQ metadata */}
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold ${
                                      exceedsStock
                                        ? 'border border-[#F05252]/30 bg-[#F05252]/12 text-[#B42318] dark:text-[#FCA5A5]'
                                        : 'bg-[#1E3A5F]/12 text-[#162D4A] dark:text-[#A8CCF5]'
                                    }`}
                                  >
                                    {exceedsStock ? (
                                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                                    ) : (
                                      <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                                    )}
                                    {availableStock} avail for dates
                                  </span>
                                  {minOrder > 1 && (
                                    <span
                                      className={`rounded-md px-1.5 py-0.5 font-semibold ${
                                        belowMin
                                          ? 'border border-[#FFC247]/55 bg-[#FFC247]/22 text-[#7A5100] dark:text-[#FFD67A]'
                                          : 'bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF]'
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
                                className="inline-flex rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-0.5"
                              >
                                {RENTAL_DURATIONS.map((opt) => {
                                  const active = duration === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() => updateBagDuration(product.id, opt.id)}
                                      className={`min-h-[44px] rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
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

                              <div className="flex items-center gap-2">
                                <div className="inline-flex items-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22]">
                                  <button
                                    type="button"
                                    onClick={() => updateBagQuantity(product.id, quantity - 1)}
                                    aria-label={`Decrease ${product.name} quantity`}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[#20232B] dark:text-[#F4F5F7] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] rounded-l-xl cursor-pointer"
                                  >
                                    <Minus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <span className="w-8 text-center font-mono text-xs font-bold tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                                    {quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateBagQuantity(product.id, quantity + 1)}
                                    aria-label={`Increase ${product.name} quantity`}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[#20232B] dark:text-[#F4F5F7] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] rounded-r-xl cursor-pointer"
                                  >
                                    <Plus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => removeFromBag(product.id)}
                                  aria-label={`Remove ${product.name} from bag`}
                                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#F05252] hover:bg-[#F05252]/10 hover:text-[#B42318] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer"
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
        <div className="border-t border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-5 py-4 space-y-3">
          {hasValidationIssue && (
            <div className="flex items-start gap-2 rounded-xl border border-[#FFC247]/55 bg-[#FFC247]/20 px-3 py-2 text-[11px] font-medium text-[#7A5100] dark:text-[#FFD67A]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                One or more lines exceed available stock for these dates or sit below supplier minimum order quantity.
              </span>
            </div>
          )}

          {quoteBag.length > 0 && (
            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between text-[#525C6E] dark:text-[#9CA3AF]">
                <span>Equipment subtotal</span>
                <span className="font-mono tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                  {formatCurrency(totalEquipmentSubtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#525C6E] dark:text-[#9CA3AF]">
                <span>Est. ATA service &amp; VAT</span>
                <span className="font-mono tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                  {formatCurrency(totalEstimatedFeesAndVat)}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-[#CBD2DE] dark:border-[#272B36] pt-2">
                <span className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                  Estimated total
                </span>
                <span className="font-mono text-xl font-bold tabular-nums text-[#1E3A5F] dark:text-[#A8CCF5]">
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
              className={`w-full rounded-xl px-4 py-2.5 text-xs ${AP_SURFACES.btnPrimary} disabled:cursor-not-allowed`}
            >
              {groupedByVendor.length > 1
                ? `Review & Dispatch ${groupedByVendor.length} Supplier RFQs`
                : 'Review Full Quote'}
            </button>
            <button
              type="button"
              onClick={closeQuoteBagDrawer}
              className={`w-full rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Continue browsing
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
