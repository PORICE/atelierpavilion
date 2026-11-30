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
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#0F172A]/60"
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
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0F766E] dark:text-[#2DD4BF]">
                Quote Bag
              </span>
              {groupedByVendor.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                  <Building2 className="h-3 w-3" aria-hidden="true" />
                  {groupedByVendor.length}{' '}
                  {groupedByVendor.length === 1 ? 'supplier' : 'suppliers'}
                </span>
              )}
            </div>
            <h2
              id="quote-drawer-title"
              className="mt-1 text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Quote Bag ({totalBagCount} {totalBagCount === 1 ? 'unit' : 'units'})
            </h2>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              <Calendar className="h-3 w-3 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
              <span>
                {formatDateShort(eventContext.startDate)} – {formatDateShort(eventContext.endDate)}{' '}
                ({fallbackRentalDays}d)
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {quoteBag.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className={`inline-flex min-h-[44px] items-center gap-1 rounded-[var(--ap-radius-md,8px)] px-2.5 py-1.5 text-[11px] ${AP_SURFACES.btnDestructive}`}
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
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Two-step clear confirmation banner */}
        {confirmClear && quoteBag.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-b border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-[#450A0A]/40 px-5 py-2.5">
            <span className="text-xs font-semibold text-[#DC2626] dark:text-[#F87171]">
              Clear all {quoteBag.length} items?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className={`min-h-[44px] rounded-[var(--ap-radius-md,8px)] px-2.5 py-1 text-[11px] ${AP_SURFACES.btnNeutral}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearBag();
                  setConfirmClear(false);
                }}
                className={`min-h-[44px] rounded-[var(--ap-radius-md,8px)] px-2.5 py-1 text-[11px] ${AP_SURFACES.btnSecondaryCoral}`}
              >
                Confirm
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {groupedByVendor.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-[var(--ap-radius-lg,10px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 text-[#0F766E] dark:text-[#2DD4BF]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-4 text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Quote bag is empty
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
                  className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] overflow-hidden"
                >
                  {/* Supplier Group Header */}
                  <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#1F2937] px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {group.vendor?.name ?? 'Verified Supplier'}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {group.vendor?.city ?? 'Nairobi'} · {group.items.length}{' '}
                        {group.items.length === 1 ? 'item' : 'items'} ({vendorUnitCount} units)
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Subtotal
                      </p>
                      <p className="font-mono text-xs font-bold tabular-nums text-[#0F766E] dark:text-[#2DD4BF]">
                        {formatCurrency(group.itemsSubtotal)}
                      </p>
                    </div>
                  </div>

                  {/* Line Items */}
                  <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] bg-white dark:bg-[#111827]">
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
                              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16]">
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
                                  <p className="truncate text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                                    {product.name}
                                  </p>
                                  <p className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#0F766E] dark:text-[#2DD4BF]">
                                    {formatCurrency(lineTotal)}
                                  </p>
                                </div>

                                <p className="mt-0.5 font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                                  {formatCurrency(unitPrice)} / {getDurationMeta(duration).unitLabel}
                                </p>

                                {/* Stock & MOQ metadata */}
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] px-1.5 py-0.5 font-semibold ${
                                      exceedsStock
                                        ? 'border border-[#DC2626]/30 bg-[#FEF2F2] text-[#DC2626] dark:bg-[#450A0A]/60 dark:text-[#F87171]'
                                        : 'bg-[#ECFDF5] text-[#059669] dark:bg-[#064E3B]/50 dark:text-[#34D399]'
                                    }`}
                                  >
                                    {exceedsStock ? (
                                      <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                                    ) : (
                                      <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                                    )}
                                    {availableStock} avail
                                  </span>
                                  {minOrder > 1 && (
                                    <span
                                      className={`rounded-[var(--ap-radius-sm,4px)] px-1.5 py-0.5 font-semibold ${
                                        belowMin
                                          ? 'border border-[#D97706]/40 bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
                                          : 'bg-[#F1F5F9] dark:bg-[#090D16] text-[#64748B] dark:text-[#94A3B8]'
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
                                className="inline-flex rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-0.5"
                              >
                                {RENTAL_DURATIONS.map((opt) => {
                                  const active = duration === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() => updateBagDuration(product.id, opt.id)}
                                      className={`min-h-[44px] rounded-[var(--ap-radius-sm,4px)] px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                        active
                                          ? 'bg-white dark:bg-[#111827] text-[#0F766E] dark:text-[#2DD4BF] shadow-xs'
                                          : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="inline-flex items-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
                                  <button
                                    type="button"
                                    onClick={() => updateBagQuantity(product.id, quantity - 1)}
                                    aria-label={`Decrease ${product.name} quantity`}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] rounded-l-[var(--ap-radius-md,8px)] cursor-pointer"
                                  >
                                    <Minus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <span className="w-8 text-center font-mono text-xs font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                                    {quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateBagQuantity(product.id, quantity + 1)}
                                    aria-label={`Increase ${product.name} quantity`}
                                    className="flex min-h-[44px] min-w-[44px] items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] rounded-r-[var(--ap-radius-md,8px)] cursor-pointer"
                                  >
                                    <Plus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => removeFromBag(product.id)}
                                  aria-label={`Remove ${product.name} from bag`}
                                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#64748B] dark:text-[#94A3B8] hover:border-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626] dark:hover:bg-[#450A0A]/40 dark:hover:text-[#F87171] transition-colors cursor-pointer"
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
        <div className="border-t border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-5 py-4 space-y-3">
          {hasValidationIssue && (
            <div className="flex items-start gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#D97706]/40 bg-[#FFFBEB] dark:bg-[#451A03]/50 px-3 py-2 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Adjust stock or minimum order lines.
              </span>
            </div>
          )}

          {quoteBag.length > 0 && (
            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {formatCurrency(totalEquipmentSubtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8]">
                <span>Fees &amp; VAT</span>
                <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {formatCurrency(totalEstimatedFeesAndVat)}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-[#E2E8F0] dark:border-[#1F2937] pt-2">
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Estimated total
                </span>
                <span className="font-mono text-xl font-bold tabular-nums text-[#0F766E] dark:text-[#2DD4BF]">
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
              className={`w-full rounded-[var(--ap-radius-md,8px)] px-4 py-2.5 text-xs ${AP_SURFACES.btnPrimary} disabled:cursor-not-allowed`}
            >
              {groupedByVendor.length > 1
                ? `Review ${groupedByVendor.length} RFQs`
                : 'Review Quote'}
            </button>
            <button
              type="button"
              onClick={closeQuoteBagDrawer}
              className={`w-full rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Keep browsing
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
