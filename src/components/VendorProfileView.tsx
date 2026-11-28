import React, { useMemo, useState } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ProductCategory, RentalDuration } from '../types/rental';
import {
  formatCurrency,
  getAvailableStockForDates,
  getDurationMeta,
  getProductDurationPrice,
  RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';

export const VendorProfileView: React.FC = () => {
  const {
    vendors,
    products,
    quoteBag,
    quoteRequests,
    eventContext,
    rentalDays,
    selectedVendorProfileId,
    setActiveView,
    openProductPage,
    openVendorProfile,
    addToBag,
    updateBagDuration,
  } = useMarketplace();

  const vendor = useMemo(
    () =>
      vendors.find((v) => v.id === selectedVendorProfileId) ?? vendors[0] ?? null,
    [vendors, selectedVendorProfileId]
  );

  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [cardDurations, setCardDurations] = useState<Record<string, RentalDuration>>({});

  // Reset category tab when switching between suppliers
  React.useEffect(() => {
    setSelectedCategory('All');
  }, [vendor?.id]);

  const bagItemMap = useMemo(() => {
    const map = new Map<string, (typeof quoteBag)[number]>();
    for (const item of quoteBag) map.set(item.productId, item);
    return map;
  }, [quoteBag]);

  const defaultDuration: RentalDuration =
    rentalDays >= 7 ? 'weekly' : rentalDays >= 3 ? 'weekend' : '1-day';

  const getSelectedDuration = (productId: string): RentalDuration => {
    const bagEntry = bagItemMap.get(productId);
    if (bagEntry) return bagEntry.duration;
    return cardDurations[productId] ?? defaultDuration;
  };

  const handleSelectDuration = (productId: string, duration: RentalDuration) => {
    setCardDurations((prev) => ({ ...prev, [productId]: duration }));
    if (bagItemMap.has(productId)) {
      updateBagDuration(productId, duration);
    }
  };

  const vendorProducts = useMemo(() => {
    if (!vendor) return [];
    return products.filter((p) => p.isActive && p.vendorId === vendor.id);
  }, [products, vendor]);

  const vendorCategories = useMemo(() => {
    const unique = new Set<ProductCategory>();
    for (const p of vendorProducts) unique.add(p.category);
    return Array.from(unique);
  }, [vendorProducts]);

  const displayedProducts = useMemo(() => {
    if (selectedCategory === 'All') return vendorProducts;
    return vendorProducts.filter((p) => p.category === selectedCategory);
  }, [vendorProducts, selectedCategory]);

  const otherVendors = useMemo(() => {
    if (!vendor) return vendors;
    return vendors.filter((v) => v.id !== vendor.id);
  }, [vendors, vendor]);

  if (!vendor) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#1C1917]">
          Supplier not found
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
          <span>Supplier Profile</span>
          <span aria-hidden="true">/</span>
          <span className="truncate text-[#1C1917]">{vendor.name}</span>
        </div>

        <span className="hidden sm:inline font-mono text-[11px] text-[#6B645C] tabular-nums">
          {vendorProducts.length} active {vendorProducts.length === 1 ? 'item' : 'items'}
        </span>
      </nav>

      {/* Supplier Profile Header */}
      <section className="mt-7 rounded-lg border border-[#E4DDD3] bg-white p-7 md:p-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <div className="flex items-start gap-4">
              {vendor.logoDataUrl ? (
                <img
                  src={vendor.logoDataUrl}
                  alt={`${vendor.name} logo`}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-md border border-[#E4DDD3] bg-white object-contain p-1.5 shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-[#E4DDD3] bg-[#FAF8F5] font-editorial text-2xl font-semibold text-[#1C4532]"
                >
                  {vendor.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <p className="text-xs font-medium tracking-wide text-[#9A7B4F]">
                  {vendor.kycStatus === 'verified'
                    ? 'Verified Nairobi Supplier'
                    : 'KYC Pending Review'}
                </p>
                <h1 className="mt-1 font-editorial text-3xl font-semibold leading-tight text-[#1C1917] md:text-4xl">
                  {vendor.name}
                </h1>
                <p className="mt-1.5 text-sm text-[#6B645C]">{vendor.specialty}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#6B645C]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#9A7B4F]" aria-hidden="true" />
                {vendor.city}
              </span>
              <span className="text-[#1C4532] font-medium">
                Direct phone & email shared via Ata once booking is confirmed
              </span>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 border-t border-[#E4DDD3] pt-5 text-xs lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-7 lg:pt-0">
            <div>
              <dt className="text-[#6B645C]">Standard Delivery</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-[#1C1917] tabular-nums">
                {formatCurrency(vendor.defaultDeliveryFee)}
              </dd>
            </div>
            <div>
              <dt className="text-[#6B645C]">Quote Validity</dt>
              <dd className="mt-1 font-mono text-sm font-medium text-[#1C1917] tabular-nums">
                {vendor.quoteValidityDays} days
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#6B645C]">Payment Terms</dt>
              <dd className="mt-1 text-xs font-medium leading-relaxed text-[#1C1917]">
                {vendor.shopTerms?.paymentTerms ?? vendor.paymentTerms}
              </dd>
            </div>
          </dl>
        </div>

        {vendor.shopTerms && (
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#F2EFE9] pt-5 text-xs md:grid-cols-3">
            <div>
              <p className="font-semibold text-[#1C1917]">Cancellation Policy</p>
              <p className="mt-1 leading-relaxed text-[#6B645C]">
                {vendor.shopTerms.cancellationPolicy}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#1C1917]">Damage & Waiver Policy</p>
              <p className="mt-1 leading-relaxed text-[#6B645C]">
                {vendor.shopTerms.damagePolicy}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#1C1917]">Rate & Season Terms</p>
              <p className="mt-1 leading-relaxed text-[#6B645C]">
                {vendor.shopTerms.annualRatePolicy}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Supplied Inventory Section */}
      <section className="mt-9">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Items Supplied by {vendor.name}
            </h2>
            <p className="mt-0.5 text-xs text-[#6B645C] tabular-nums">
              Showing {displayedProducts.length} of {vendorProducts.length} rental
              products
            </p>
          </div>

          {vendorCategories.length > 1 && (
            <div
              role="tablist"
              aria-label={`Filter ${vendor.name} inventory by category`}
              className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#F2EFE9] p-1"
            >
              {(['All', ...vendorCategories] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#6B645C] hover:text-[#1C1917]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {displayedProducts.length === 0 ? (
          <div className="mt-6 rounded-lg border border-[#E4DDD3] bg-white p-12 text-center">
            <p className="font-editorial text-2xl font-semibold text-[#1C1917]">
              No active items listed by {vendor.name}
            </p>
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="mt-4 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] cursor-pointer"
            >
              Browse Full Catalog
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {displayedProducts.map((product) => {
              const available = getAvailableStockForDates(
                product,
                eventContext.startDate,
                eventContext.endDate,
                quoteRequests
              );
              const selectedDuration = getSelectedDuration(product.id);
              const durationMeta = getDurationMeta(selectedDuration);
              const durationPrice = getProductDurationPrice(
                product,
                selectedDuration
              );
              const inBag = bagItemMap.get(product.id);

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-lg border border-[#E4DDD3] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => openProductPage(product.id)}
                    className="aspect-[4/3] w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1C4532]"
                  >
                    <ProductVisual
                      imageUrl={product.imageUrl}
                      visualPreset={product.visualPreset}
                      name={product.name}
                      category={product.category}
                      dimensions={product.dimensions}
                      className="h-full w-full"
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6B645C]">
                        <span>{product.category}</span>
                        <span className="font-mono tabular-nums">
                          {available} available
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-base font-semibold leading-snug text-[#1C1917]">
                        <button
                          type="button"
                          onClick={() => openProductPage(product.id)}
                          className="text-left hover:text-[#1C4532] cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>

                      {/* Rental Duration Selector */}
                      <div
                        role="group"
                        aria-label={`Rental duration for ${product.name}`}
                        className="mt-3.5 grid grid-cols-3 gap-1 rounded-md bg-[#F2EFE9] p-1"
                      >
                        {RENTAL_DURATIONS.map((opt) => {
                          const isSelected = selectedDuration === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => handleSelectDuration(product.id, opt.id)}
                              className={`rounded px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isSelected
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

                    <div className="mt-4 flex items-center justify-between border-t border-[#F2EFE9] pt-4">
                      <div>
                        <span className="font-mono text-[15px] font-medium text-[#1C1917] tabular-nums">
                          {formatCurrency(durationPrice)}
                        </span>
                        <span className="text-xs text-[#6B645C]">
                          {' '}
                          / {durationMeta.unitLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={available === 0}
                        onClick={() =>
                          addToBag(product.id, product.minOrderQty, selectedDuration)
                        }
                        className="rounded-md bg-[#1C4532] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#153526] disabled:cursor-not-allowed disabled:bg-[#E4DDD3] disabled:text-[#6B645C] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {available === 0
                          ? 'Booked Out'
                          : inBag
                            ? `In Bag (${inBag.quantity})`
                            : 'Add to Quote'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Other Nairobi Suppliers */}
      {otherVendors.length > 0 && (
        <section className="mt-14 border-t border-[#E4DDD3] pt-9">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            Other Nairobi Suppliers
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {otherVendors.map((other) => {
              const count = products.filter(
                (p) => p.isActive && p.vendorId === other.id
              ).length;
              return (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => openVendorProfile(other.id)}
                  className="rounded-lg border border-[#E4DDD3] bg-white p-5 text-left transition-colors hover:border-[#1C4532] cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[#1C1917]">
                    {other.name}
                  </p>
                  <p className="mt-1 text-xs text-[#6B645C]">{other.specialty}</p>
                  <p className="mt-3 font-mono text-xs font-medium text-[#1C4532] tabular-nums">
                    {count} {count === 1 ? 'listing' : 'listings'} →
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
