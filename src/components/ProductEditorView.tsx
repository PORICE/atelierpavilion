import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Trash2, Upload } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { PRODUCT_CATEGORIES } from '../data/seedData';
import { ProductCategory, VisualPreset } from '../types/rental';
import { readAndResizeProductImageFile } from '../utils/imageUpload';
import { formatCurrency, getListingPlan, getWeeklyRate } from '../utils/pricing';
import { ProductVisual } from './ProductVisual';

const VISUAL_PRESETS: { id: VisualPreset; label: string }[] = [
  { id: 'clearspan_pavilion', label: 'Pavilion / Marquee' },
  { id: 'bentwood_chair', label: 'Dining Seating' },
  { id: 'round_banquet', label: 'Tables & Linens' },
  { id: 'festoon_lighting', label: 'Lighting & Decor' },
  { id: 'timber_stage', label: 'Staging & AV' },
  { id: 'velvet_lounge', label: 'Lounge Furniture' },
];

export const ProductEditorView: React.FC = () => {
  const {
    vendors,
    products,
    activeVendorId,
    editingProductId,
    setActiveView,
    setSellerTab,
    addProduct,
    updateProduct,
    canActiveMember,
  } = useMarketplace();

  const existingProduct = useMemo(
    () => (editingProductId ? products.find((p) => p.id === editingProductId) : undefined),
    [products, editingProductId]
  );

  const targetVendor = useMemo(() => {
    const vid = existingProduct?.vendorId ?? activeVendorId;
    return vendors.find((v) => v.id === vid) ?? vendors[0];
  }, [vendors, existingProduct, activeVendorId]);

  const canManageInventory = canActiveMember(targetVendor.id, 'manage_inventory');

  const activePlan = useMemo(
    () => getListingPlan(targetVendor.planId),
    [targetVendor.planId]
  );

  const activeSkus = useMemo(
    () => products.filter((p) => p.vendorId === targetVendor.id && p.isActive).length,
    [products, targetVendor.id]
  );

  const atSlotLimit =
    activePlan.maxActiveProducts !== null && activeSkus >= activePlan.maxActiveProducts;

  const [name, setName] = useState(existingProduct?.name ?? '');
  const [category, setCategory] = useState<ProductCategory>(
    existingProduct?.category ?? 'Furniture & Seating'
  );
  const [visualPreset, setVisualPreset] = useState<VisualPreset>(
    existingProduct?.visualPreset ?? 'bentwood_chair'
  );
  const [dailyRate, setDailyRate] = useState(existingProduct?.dailyRate ?? 1200);
  const [weekendRate, setWeekendRate] = useState(existingProduct?.weekendRate ?? 2800);
  const [weeklyRate, setWeeklyRate] = useState(
    existingProduct ? getWeeklyRate(existingProduct) : 5400
  );
  const [stockQty, setStockQty] = useState(existingProduct?.stockQty ?? 100);
  const [minOrderQty, setMinOrderQty] = useState(existingProduct?.minOrderQty ?? 10);
  const [dimensions, setDimensions] = useState(existingProduct?.dimensions ?? '');
  const [material, setMaterial] = useState(existingProduct?.material ?? '');
  const [imageUrl, setImageUrl] = useState(existingProduct?.imageUrl ?? '');
  const [description, setDescription] = useState(existingProduct?.description ?? '');
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (existingProduct) {
      setName(existingProduct.name);
      setCategory(existingProduct.category);
      setVisualPreset(existingProduct.visualPreset);
      setDailyRate(existingProduct.dailyRate);
      setWeekendRate(existingProduct.weekendRate);
      setWeeklyRate(getWeeklyRate(existingProduct));
      setStockQty(existingProduct.stockQty);
      setMinOrderQty(existingProduct.minOrderQty);
      setDimensions(existingProduct.dimensions);
      setMaterial(existingProduct.material);
      setImageUrl(existingProduct.imageUrl ?? '');
      setDescription(existingProduct.description);
    } else {
      setName('');
      setCategory('Furniture & Seating');
      setVisualPreset('bentwood_chair');
      setDailyRate(1200);
      setWeekendRate(2800);
      setWeeklyRate(5400);
      setStockQty(100);
      setMinOrderQty(10);
      setDimensions('');
      setMaterial('');
      setImageUrl('');
      setDescription('');
    }
    setUploadError(null);
  }, [existingProduct?.id]);

  const returnToInventory = () => {
    setSellerTab('inventory');
    setActiveView('seller_studio');
  };

  const handleProductPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndResizeProductImageFile(file);
      setImageUrl(dataUrl);
      setUploadError(null);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to process image file.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      vendorId: targetVendor.id,
      name: name.trim(),
      category,
      dailyRate: Math.max(1, Number(dailyRate) || 1),
      weekendRate: Math.max(1, Number(weekendRate) || 1),
      weeklyRate: Math.max(1, Number(weeklyRate) || 1),
      stockQty: Math.max(1, Number(stockQty) || 1),
      minOrderQty: Math.max(1, Number(minOrderQty) || 1),
      dimensions: dimensions.trim() || 'Standard commercial spec',
      material: material.trim() || 'Event-grade finish',
      description:
        description.trim() ||
        'Available for multi-day event rentals with optional delivery and setup.',
      imageUrl: imageUrl.trim() || undefined,
      visualPreset,
      isActive: true,
    };

    if (existingProduct) {
      updateProduct(existingProduct.id, {
        ...payload,
        isActive: existingProduct.isActive,
      });
    } else {
      addProduct(payload);
    }

    returnToInventory();
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center justify-between gap-4 border-b border-[#E4DDD3] pb-4 text-xs text-[#6B645C]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={returnToInventory}
            className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#1C4532] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Inventory
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#1C1917]">
            {existingProduct ? `Edit · ${existingProduct.name}` : 'Post Rental Product'}
          </span>
        </div>

        <span className="hidden sm:inline text-xs text-[#6B645C]">
          {targetVendor.name} · {activePlan.name}
        </span>
      </nav>

      {/* Page Heading */}
      <div className="mt-7">
        <p className="text-xs font-medium tracking-wide text-[#9A7B4F]">
          Storefront Inventory Composer
        </p>
        <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1917]">
          {existingProduct ? 'Edit Rental Listing' : 'Post New Rental Product'}
        </h1>
        <p className="mt-1 text-sm text-[#6B645C]">
          Set your 1-day, 3-day weekend, and 7-day weekly KES rates, inventory stock,
          and optional product photography.
        </p>
      </div>

      {!canManageInventory && (
        <div className="mt-6 rounded-lg border border-[#991B1B]/30 bg-white px-5 py-3.5 text-xs text-[#991B1B]">
          Your active team role does not have Add & Edit Products permission. Switch
          operator or grant this capability in Seller Studio → Team & Access.
        </div>
      )}

      {!existingProduct && (targetVendor.kycStatus !== 'verified' || atSlotLimit) && (
        <div className="mt-6 rounded-lg border border-[#9A7B4F]/40 bg-white px-5 py-3.5 text-xs text-[#6B645C]">
          {targetVendor.kycStatus !== 'verified'
            ? `KYC is pending for ${targetVendor.name} — this item will save as a draft until your shop is verified.`
            : `${activePlan.name} active slot cap (${activePlan.maxActiveProducts}) reached — this item will save as a draft until you upgrade or archive another product.`}
        </div>
      )}

      {/* 2-Column Editor & Live Preview */}
      <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-[#E4DDD3] bg-white p-6 md:p-7 space-y-5 lg:col-span-7"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#6B645C]">Product Title</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Champagne Velvet Lounge Sofa"
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#6B645C]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#6B645C]">
                Architectural Sketch Fallback
              </span>
              <select
                value={visualPreset}
                onChange={(e) => setVisualPreset(e.target.value as VisualPreset)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              >
                {VISUAL_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#6B645C]">Daily Rate (KES)</span>
              <input
                type="number"
                min={1}
                required
                value={dailyRate}
                onChange={(e) => setDailyRate(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#6B645C]">
                3-Day Weekend Rate (KES)
              </span>
              <input
                type="number"
                min={1}
                required
                value={weekendRate}
                onChange={(e) => setWeekendRate(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#6B645C]">
                7-Day Weekly Rate (KES)
              </span>
              <input
                type="number"
                min={1}
                required
                value={weeklyRate}
                onChange={(e) => setWeeklyRate(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#6B645C]">
                Total Warehouse Stock
              </span>
              <input
                type="number"
                min={1}
                required
                value={stockQty}
                onChange={(e) => setStockQty(Number(e.target.value) || 1)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#6B645C]">
                Minimum Order Qty
              </span>
              <input
                type="number"
                min={1}
                required
                value={minOrderQty}
                onChange={(e) => setMinOrderQty(Number(e.target.value) || 1)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#6B645C]">
                Dimensions & Capacity
              </span>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="e.g. 210 × 90 cm · Seats 3"
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#6B645C]">Materials</span>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g. European oak · Belgian linen"
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <div className="sm:col-span-2 rounded-md border border-dashed border-[#E4DDD3] bg-[#FAF8F5] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#1C1917]">
                    Product Photo (Optional Image Upload)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6B645C]">
                    Upload PNG, JPG, or WebP from your device, or leave blank to display
                    the architectural drawing.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-md border border-[#E4DDD3] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] cursor-pointer">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {imageUrl ? 'Replace Photo' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProductPhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E4DDD3] bg-white px-2.5 py-1.5 text-xs text-[#6B645C] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
              {uploadError && (
                <p className="mt-2 text-xs font-medium text-[#991B1B]">{uploadError}</p>
              )}
            </div>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#6B645C]">
                Product Description
              </span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe styling context, indoor/outdoor suitability, and handling notes..."
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm focus:border-[#1C4532] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-[#E4DDD3] pt-5">
            <button
              type="button"
              onClick={returnToInventory}
              className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-4 py-2.5 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canManageInventory}
              className="rounded-md bg-[#1C4532] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer"
            >
              {existingProduct ? 'Save Changes' : 'Save Rental Listing'}
            </button>
          </div>
        </form>

        {/* Right Live Storefront Card Preview */}
        <aside className="lg:col-span-5 space-y-4">
          <p className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
            Live Catalog Card Preview
          </p>

          <article className="overflow-hidden rounded-lg border border-[#E4DDD3] bg-white">
            <div className="aspect-[4/3] w-full">
              <ProductVisual
                imageUrl={imageUrl || undefined}
                visualPreset={visualPreset}
                name={name.trim() || 'Untitled Rental Product'}
                category={category}
                dimensions={dimensions || 'Standard commercial spec'}
                className="h-full w-full"
              />
            </div>

            <div className="p-5">
              <p className="text-xs text-[#6B645C]">
                Supplied by{' '}
                <span className="font-medium text-[#1C4532]">{targetVendor.name}</span> ·{' '}
                {category}
              </p>

              <h2 className="mt-1.5 text-base font-semibold text-[#1C1917]">
                {name.trim() || 'Untitled Rental Product'}
              </h2>

              <div className="mt-3.5 grid grid-cols-3 gap-1 rounded-md bg-[#F2EFE9] p-1 text-center text-[11px] font-medium">
                <div className="rounded bg-white px-2 py-1.5 text-[#1C1917] shadow-xs">
                  1-Day
                </div>
                <div className="px-2 py-1.5 text-[#6B645C]">Weekend</div>
                <div className="px-2 py-1.5 text-[#6B645C]">Weekly</div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#F2EFE9] pt-4">
                <div>
                  <span className="font-mono text-[15px] font-medium text-[#1C1917] tabular-nums">
                    {formatCurrency(Math.max(1, Number(dailyRate) || 1))}
                  </span>
                  <span className="text-xs text-[#6B645C]"> / day</span>
                </div>
                <span className="rounded-md bg-[#1C4532] px-3.5 py-2 text-xs font-medium text-white">
                  Add to Quote
                </span>
              </div>
            </div>
          </article>

          <div className="rounded-lg border border-[#E4DDD3] bg-white p-5 text-xs text-[#6B645C] space-y-1.5">
            <p className="font-semibold text-[#1C1917]">Package Pricing Summary</p>
            <div className="flex justify-between">
              <span>1-Day Rate</span>
              <span className="font-mono text-[#1C1917] tabular-nums">
                {formatCurrency(Math.max(1, Number(dailyRate) || 1))}
              </span>
            </div>
            <div className="flex justify-between">
              <span>3-Day Weekend Package</span>
              <span className="font-mono text-[#1C1917] tabular-nums">
                {formatCurrency(Math.max(1, Number(weekendRate) || 1))}
              </span>
            </div>
            <div className="flex justify-between">
              <span>7-Day Weekly Package</span>
              <span className="font-mono text-[#1C1917] tabular-nums">
                {formatCurrency(Math.max(1, Number(weeklyRate) || 1))}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
