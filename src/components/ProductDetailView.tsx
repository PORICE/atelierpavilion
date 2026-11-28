import React, { useMemo, useState } from 'react';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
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
    selectedProductId,
    setActiveView,
    openProductPage,
    openVendorProfile,
    addToBag,
    updateBagDuration,
    openQuoteBagPage,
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

  // Sync quantity default when switching to another product page
  React.useEffect(() => {
    if (product) {
      setQuantity(product.minOrderQty);
      setDuration(bagEntry?.duration ?? '1-day');
    }
  }, [product?.id]);

  const relatedByVendor = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.isActive && p.vendorId === product.vendorId && p.id !== product.id)
      .slice(0, 3);
  }, [products, product]);

  if (!product) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#1C1917]">
          Product not found
        </h1>
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className="mt-5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white cursor-pointer"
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

  const handleDurationChange = (next: RentalDuration) => {
    setDuration(next);
    if (bagEntry) {
      updateBagDuration(product.id, next);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center justify-between gap-4 border-b border-[#E4DDD3] pb-4 text-xs text-[#6B645C]"
      >
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#1C4532] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Catalog
          </button>
          <span aria-hidden="true">/</span>
          <span>{product.category}</span>
          <span aria-hidden="true">/</span>
          <span className="truncate text-[#1C1917]">{product.name}</span>
        </div>

        <span className="hidden sm:inline font-mono text-[11px] text-[#6B645C]">
          #{product.id}
        </span>
      </nav>

      {/* Main 2-Column Product Page */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Sticky Visual Showcase */}
        <div className="lg:col-span-7">
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-[#E4DDD3] bg-white">
            <ProductVisual
              imageUrl={product.imageUrl}
              visualPreset={product.visualPreset}
              name={product.name}
              category={product.category}
              dimensions={product.dimensions}
              className="h-full w-full"
            />
          </div>
        </div>

        {/* Right: Contiguous Purchase & Specification Module */}
        <div className="lg:col-span-5">
          <div className="rounded-lg border border-[#E4DDD3] bg-white p-7 space-y-6">
            <div>
              <p className="text-xs text-[#6B645C]">
                <span>{product.category}</span>
                <span aria-hidden="true"> · </span>
                <span>Supplied by </span>
                {vendor ? (
                  <button
                    type="button"
                    onClick={() => openVendorProfile(vendor.id)}
                    className="font-semibold text-[#1C4532] underline decoration-[#1C4532]/30 underline-offset-4 hover:decoration-[#1C4532] cursor-pointer"
                  >
                    {vendor.name}
                  </button>
                ) : (
                  <span className="font-semibold text-[#1C1917]">Partner Supplier</span>
                )}
              </p>

              <h1 className="mt-2 font-editorial text-3xl font-semibold leading-tight text-[#1C1917] text-balance md:text-4xl">
                {product.name}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-[#6B645C]">
                {product.description}
              </p>
            </div>

            {/* Key Specifications */}
            <dl className="space-y-2.5 border-y border-[#E4DDD3] py-4 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B645C]">Supplier Location</dt>
                <dd className="text-right font-medium text-[#1C1917]">
                  {vendor?.city ?? 'Nairobi'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B645C]">Dimensions</dt>
                <dd className="text-right font-medium text-[#1C1917]">
                  {product.dimensions}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B645C]">Materials</dt>
                <dd className="text-right font-medium text-[#1C1917]">
                  {product.material}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6B645C]">Available for Dates</dt>
                <dd className="text-right font-mono font-medium text-[#1C4532] tabular-nums">
                  {available} of {product.stockQty} units
                </dd>
              </div>
            </dl>

            {/* Rental Duration Selector */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#6B645C]">Rental Duration</span>
                <span className="font-mono text-[#1C1917] tabular-nums">
                  {formatCurrency(unitPackagePrice)} / {durationMeta.unitLabel}
                </span>
              </div>

              <div
                role="group"
                aria-label="Select rental duration"
                className="mt-2 grid grid-cols-3 gap-1 rounded-md bg-[#F2EFE9] p-1"
              >
                {RENTAL_DURATIONS.map((opt) => {
                  const active = duration === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleDurationChange(opt.id)}
                      className={`rounded px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#1C1917] shadow-xs'
                          : 'text-[#6B645C] hover:text-[#1C1917]'
                      }`}
                    >
                      {opt.label} ({opt.shortLabel})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Line Estimate */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-[#6B645C]">
                  Line Estimate ({durationMeta.label})
                </p>
                <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                  {formatCurrency(unitPackagePrice * quantity)}
                </p>
              </div>

              <div className="flex items-center rounded-md border border-[#E4DDD3] bg-[#FAF8F5]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() =>
                    setQuantity((q) => Math.max(product.minOrderQty, q - 1))
                  }
                  className="p-2.5 text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  min={product.minOrderQty}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(
                      Math.max(product.minOrderQty, Number(e.target.value) || 1)
                    )
                  }
                  className="w-14 bg-transparent text-center font-mono text-sm font-medium text-[#1C1917] tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="p-2.5 text-[#1C1917] hover:bg-[#F2EFE9] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={available === 0}
              onClick={() => {
                addToBag(product.id, quantity, duration);
                openQuoteBagPage();
              }}
              className="w-full rounded-md bg-[#1C4532] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#153526] disabled:cursor-not-allowed disabled:bg-[#E4DDD3] disabled:text-[#6B645C] cursor-pointer"
            >
              {available === 0
                ? 'Booked Out on Selected Dates'
                : bagEntry
                  ? 'Add More to Quote Bag'
                  : 'Add to Quote Bag'}
            </button>

            <p className="text-[11px] leading-relaxed text-[#6B645C]">
              Fulfilled by {vendor?.name ?? 'supplier'}. Final quotation includes
              supplier delivery/setup plus a 1% Ata service charge. Direct supplier
              contacts unlock upon booking confirmation.
            </p>
          </div>
        </div>
      </div>

      {/* More from this supplier */}
      {relatedByVendor.length > 0 && vendor && (
        <section className="mt-14 border-t border-[#E4DDD3] pt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              More from {vendor.name}
            </h2>
            <button
              type="button"
              onClick={() => openVendorProfile(vendor.id)}
              className="text-xs font-medium text-[#1C4532] underline underline-offset-4 cursor-pointer"
            >
              View all from {vendor.name}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {relatedByVendor.map((rel) => (
              <article
                key={rel.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-[#E4DDD3] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => openProductPage(rel.id)}
                  className="aspect-[4/3] w-full text-left cursor-pointer"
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
                  <p className="text-xs text-[#6B645C]">
                    <span>{rel.category} · Supplied by </span>
                    <button
                      type="button"
                      onClick={() => openVendorProfile(vendor.id)}
                      className="font-medium text-[#1C4532] underline decoration-[#1C4532]/30 underline-offset-4 hover:decoration-[#1C4532] cursor-pointer"
                    >
                      {vendor.name}
                    </button>
                  </p>
                  <button
                    type="button"
                    onClick={() => openProductPage(rel.id)}
                    className="mt-1 text-left text-sm font-semibold text-[#1C1917] hover:text-[#1C4532] cursor-pointer"
                  >
                    {rel.name}
                  </button>
                  <p className="mt-2 font-mono text-xs font-medium text-[#1C1917] tabular-nums">
                    {formatCurrency(rel.dailyRate)} / 1-day
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
