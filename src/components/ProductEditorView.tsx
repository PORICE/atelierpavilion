import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  EyeOff,
  Globe,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { PRODUCT_CATEGORIES } from '../data/seedData';
import { ProductCategory, VisualPreset } from '../types/rental';
import { readAndResizeProductImageFile } from '../utils/imageUpload';
import { formatCurrency, getListingPlan, getWeeklyRate } from '../utils/pricing';
import { ProductVisual } from './ProductVisual';
import { FormErrorSummary } from './FormErrorSummary';
import { AP_SURFACES, getCategoryToken } from '../utils/designTokens';

const VISUAL_PRESETS: { id: VisualPreset; label: string }[] = [
  { id: 'clearspan_pavilion', label: 'Pavilion / Marquee' },
  { id: 'bentwood_chair', label: 'Dining Seating' },
  { id: 'round_banquet', label: 'Tables & Linens' },
  { id: 'festoon_lighting', label: 'Lighting & Decor' },
  { id: 'timber_stage', label: 'Staging & AV' },
  { id: 'velvet_lounge', label: 'Lounge Furniture' },
];

const CATEGORY_DEFAULTS: Record<
  ProductCategory,
  {
    preset: VisualPreset;
    dimensions: string;
    material: string;
    description: string;
  }
> = {
  Tents: {
    preset: 'clearspan_pavilion',
    dimensions: '10m × 15m · Seats 120 banquet',
    material: 'Anodized aluminum frame · UV-stabilized PVC canopy',
    description:
      'Weather-rated marquee structure engineered for garden receptions and corporate pavilions, including side-wall rigging.',
  },
  'Furniture & Seating': {
    preset: 'bentwood_chair',
    dimensions: '46 × 48 × 89 cm · Stackable',
    material: 'Solid bentwood frame · Upholstered linen seat pad',
    description:
      'Commercial banquet seating stacked in protective transport racks for indoor or manicured lawn setups.',
  },
  Tables: {
    preset: 'round_banquet',
    dimensions: '180 cm Ø × 76 cm H · Seats 8–10',
    material: 'Marine-grade birch ply top · Folding powder-coated steel legs',
    description:
      'Heavy-duty folding banquet table designed for crisp linen draping and rapid venue turnaround.',
  },
  'Audio Visual': {
    preset: 'timber_stage',
    dimensions: '2.4m × 1.2m modular deck · Adjustable height',
    material: 'Non-slip phenolic deck · Galvanized steel truss legs',
    description:
      'Modular staging and PA-ready event infrastructure delivered with leveling feet and black skirting.',
  },
  'Linens & Tableware': {
    preset: 'round_banquet',
    dimensions: '300 cm round drop · Full-length drape',
    material: 'Heavyweight Belgian weave poly-linen · Stain-treated',
    description:
      'Pressed, hanger-packed event linens inspected before dispatch and collected post-event without client laundering.',
  },
  'Lighting & Decor': {
    preset: 'festoon_lighting',
    dimensions: '25m weatherproof strand · Warm 2700K LED',
    material: 'IP65 rubberized cabling · Shatterproof filament globes',
    description:
      'Warm ambient festoon and architectural accent lighting ready for canopy rigging or perimeter poles.',
  },
  'Entertainment & Attractions': {
    preset: 'timber_stage',
    dimensions: '4 m × 3 m performance zone · 2x wireless mics',
    material: 'Portable stage deck · PA feed · LED-lit booth',
    description:
      'DJ, performer, inflatable, and guest activity packages delivered with setup notes and a named event contact.',
  },
};

type PreviewTier = 'daily' | 'weekend' | 'weekly';

function roundToNearest50(amount: number): number {
  return Math.max(50, Math.round(amount / 50) * 50);
}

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

  const canPublishLive =
    targetVendor.kycStatus === 'verified' &&
    (!atSlotLimit || Boolean(existingProduct?.isActive));

  const [name, setName] = useState(existingProduct?.name ?? '');
  const [category, setCategory] = useState<ProductCategory>(
    existingProduct?.category ?? 'Furniture & Seating'
  );
  const [visualPreset, setVisualPreset] = useState<VisualPreset>(
    existingProduct?.visualPreset ?? 'bentwood_chair'
  );
  const [presetCustomized, setPresetCustomized] = useState(Boolean(existingProduct));
  const [dailyRate, setDailyRate] = useState(existingProduct?.dailyRate ?? 1200);
  const [weekendRate, setWeekendRate] = useState(existingProduct?.weekendRate ?? 2850);
  const [weeklyRate, setWeeklyRate] = useState(
    existingProduct ? getWeeklyRate(existingProduct) : 5450
  );
  const [stockQty, setStockQty] = useState(existingProduct?.stockQty ?? 100);
  const [minOrderQty, setMinOrderQty] = useState(existingProduct?.minOrderQty ?? 10);
  const [dimensions, setDimensions] = useState(existingProduct?.dimensions ?? '');
  const [material, setMaterial] = useState(existingProduct?.material ?? '');
  const [imageUrl, setImageUrl] = useState(existingProduct?.imageUrl ?? '');
  const [description, setDescription] = useState(existingProduct?.description ?? '');
  const [isActive, setIsActive] = useState<boolean>(
    existingProduct ? existingProduct.isActive : canPublishLive
  );
  const [previewTier, setPreviewTier] = useState<PreviewTier>('daily');
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existingProduct) {
      setName(existingProduct.name);
      setCategory(existingProduct.category);
      setVisualPreset(existingProduct.visualPreset);
      setPresetCustomized(true);
      setDailyRate(existingProduct.dailyRate);
      setWeekendRate(existingProduct.weekendRate);
      setWeeklyRate(getWeeklyRate(existingProduct));
      setStockQty(existingProduct.stockQty);
      setMinOrderQty(existingProduct.minOrderQty);
      setDimensions(existingProduct.dimensions);
      setMaterial(existingProduct.material);
      setImageUrl(existingProduct.imageUrl ?? '');
      setDescription(existingProduct.description);
      setIsActive(existingProduct.isActive);
    } else {
      setName('');
      setCategory('Furniture & Seating');
      setVisualPreset('bentwood_chair');
      setPresetCustomized(false);
      setDailyRate(1200);
      setWeekendRate(2900);
      setWeeklyRate(5450);
      setStockQty(100);
      setMinOrderQty(10);
      setDimensions('');
      setMaterial('');
      setImageUrl('');
      setDescription('');
      setIsActive(canPublishLive);
    }
    setPreviewTier('daily');
    setUploadError(null);
    setFieldErrors({});
  }, [existingProduct?.id, canPublishLive]);

  const safeDaily = Math.max(1, Number(dailyRate) || 1);
  const safeWeekend = Math.max(1, Number(weekendRate) || 1);
  const safeWeekly = Math.max(1, Number(weeklyRate) || 1);
  const safeStock = Math.max(1, Number(stockQty) || 1);
  const safeMinOrder = Math.max(1, Number(minOrderQty) || 1);

  // Live bundle discount & per-day metrics
  const weekendBaseline = safeDaily * 3;
  const weekendSavingsPct = Math.round(((weekendBaseline - safeWeekend) / weekendBaseline) * 100);
  const weekendPerDay = Math.round(safeWeekend / 3);

  const weeklyBaseline = safeDaily * 7;
  const weeklySavingsPct = Math.round(((weeklyBaseline - safeWeekly) / weeklyBaseline) * 100);
  const weeklyPerDay = Math.round(safeWeekly / 7);

  const weekendOverpriced = safeWeekend > weekendBaseline;
  const weeklyOverpriced = safeWeekly > weeklyBaseline;
  const weeklyBelowWeekend = safeWeekly < safeWeekend;

  const maxOrdersFromStock = Math.floor(safeStock / safeMinOrder);

  const applyRecommendedBundleRates = () => {
    const base = Math.max(1, Number(dailyRate) || 1);
    setWeekendRate(roundToNearest50(base * 3 * 0.8)); // ~20% 3-day bundle savings
    setWeeklyRate(roundToNearest50(base * 7 * 0.65)); // ~35% 7-day bundle savings
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.weekendRate;
      delete next.weeklyRate;
      return next;
    });
  };

  const handleCategoryChange = (nextCategory: ProductCategory) => {
    setCategory(nextCategory);
    if (!presetCustomized) {
      setVisualPreset(CATEGORY_DEFAULTS[nextCategory].preset);
    }
  };

  const applyCategorySpecPreset = () => {
    const preset = CATEGORY_DEFAULTS[category];
    setDimensions(preset.dimensions);
    setMaterial(preset.material);
    if (!description.trim()) {
      setDescription(preset.description);
    }
  };

  const returnToInventory = () => {
    setSellerTab('inventory');
    setActiveView('seller_studio');
  };

  const processPhotoFile = async (file: File) => {
    try {
      const dataUrl = await readAndResizeProductImageFile(file);
      setImageUrl(dataUrl);
      setUploadError(null);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to process image file.'
      );
    }
  };

  const handleProductPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processPhotoFile(file);
    e.target.value = '';
  };

  const handlePhotoDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await processPhotoFile(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Product title is required.';
    if (!(Number(dailyRate) > 0)) errs.dailyRate = 'Daily rate must be greater than zero.';
    if (!(Number(weekendRate) > 0))
      errs.weekendRate = 'Weekend rate must be greater than zero.';
    if (!(Number(weeklyRate) > 0)) errs.weeklyRate = 'Weekly rate must be greater than zero.';
    if (!(Number(stockQty) > 0)) errs.stockQty = 'Stock quantity must be at least 1.';
    if (!(Number(minOrderQty) > 0)) {
      errs.minOrderQty = 'Minimum order quantity must be at least 1.';
    } else if (Number(minOrderQty) > Number(stockQty)) {
      errs.minOrderQty = `Minimum order (${minOrderQty}) cannot exceed total warehouse stock (${stockQty}).`;
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const effectivePublish = isActive && canPublishLive;

    const payload = {
      vendorId: targetVendor.id,
      name: name.trim(),
      category,
      dailyRate: safeDaily,
      weekendRate: safeWeekend,
      weeklyRate: safeWeekly,
      stockQty: safeStock,
      minOrderQty: safeMinOrder,
      dimensions: dimensions.trim() || 'Standard commercial spec',
      material: material.trim() || 'Event-grade finish',
      description:
        description.trim() ||
        'Available for multi-day event rentals with optional delivery and setup.',
      imageUrl: imageUrl.trim() || undefined,
      visualPreset,
      isActive: effectivePublish,
    };

    setFieldErrors({});

    if (existingProduct) {
      updateProduct(existingProduct.id, payload);
    } else {
      addProduct(payload);
    }

    returnToInventory();
  };

  const previewRate =
    previewTier === 'daily'
      ? safeDaily
      : previewTier === 'weekend'
        ? safeWeekend
        : safeWeekly;

  const previewRateLabel =
    previewTier === 'daily'
      ? ' / day'
      : previewTier === 'weekend'
        ? ' / 3-day weekend'
        : ' / 7-day week';

  const inputClass = `mt-1.5 w-full px-3 py-2 text-sm transition-colors ${AP_SURFACES.input}`;

  const monoInputClass = `${inputClass} font-mono tabular-nums`;
  const categoryToken = getCategoryToken(category);
  const CategoryIcon = categoryToken.icon;

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4 text-xs text-[#525C6E] dark:text-[#9CA3AF]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={returnToInventory}
            className="inline-flex items-center gap-1.5 font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Inventory
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-[#20232B] dark:text-[#F4F5F7] truncate max-w-[260px] sm:max-w-none">
            {existingProduct ? `Edit · ${existingProduct.name}` : 'New Rental Listing'}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
          <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
            {targetVendor.name}
          </span>
          <span>·</span>
          <span>
            {activePlan.name} (
            {activePlan.maxActiveProducts !== null
              ? `${activeSkus}/${activePlan.maxActiveProducts} live`
              : `${activeSkus} live`}
            )
          </span>
        </div>
      </nav>

      {/* Page Heading */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1E3A5F] dark:text-[#A8CCF5]">
            Inventory Composer
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            {existingProduct ? 'Edit Rental Listing' : 'Post New Rental Product'}
          </h1>
          <p className="mt-1 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
            Configure multi-day KES package pricing, fulfillment limits, and storefront visibility.
          </p>
        </div>

        <button
          type="button"
          onClick={applyCategorySpecPreset}
          className={`inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl px-3.5 py-2 text-xs ${AP_SURFACES.btnTertiary}`}
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          Fill typical {category} specs
        </button>
      </div>

      {!canManageInventory && (
        <div className="mt-5 rounded-xl border border-[#F05252]/35 bg-[#F05252]/10 px-4 py-3 text-xs font-medium text-[#B42318] dark:text-[#FCA5A5]">
          Your active team role does not have Add & Edit Products permission. Switch
          operator or grant this capability in Seller Studio → Team & Access.
        </div>
      )}

      {!canPublishLive && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-[#FFC247]/55 bg-[#FFC247]/20 px-4 py-3 text-xs font-medium text-[#7A5100] dark:text-[#FFD67A]">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {targetVendor.kycStatus !== 'verified'
              ? `Shop KYC is pending for ${targetVendor.name}: listings can be prepared now as drafts and published once verified.`
              : `${activePlan.name} active slot cap (${activeSkus}/${activePlan.maxActiveProducts}) reached: new listings will save as drafts until you archive an item or upgrade your plan.`}
          </span>
        </div>
      )}

      {/* 2-Column Editor & Live Preview */}
      <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <form
          noValidate
          onSubmit={handleSubmit}
          className={`${AP_SURFACES.card} p-5 sm:p-7 space-y-6 lg:col-span-7`}
        >
          <FormErrorSummary
            errors={fieldErrors}
            fieldIdPrefix="product-"
            labels={{
              name: 'Product title',
              dailyRate: 'Daily rate',
              weekendRate: 'Weekend rate',
              weeklyRate: 'Weekly rate',
              stockQty: 'Stock quantity',
              minOrderQty: 'Minimum order quantity',
            }}
          />

          {/* Section 1: Core Identity & Visibility */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#CBD2DE] dark:border-[#272B36] pb-2.5">
              <h2 className="text-sm font-bold text-[#20232B] dark:text-[#F4F5F7]">
                1. Listing Details & Visibility
              </h2>
              <span className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                Required fields
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Product Title
                </span>
                <input
                  id="product-name"
                  type="text"
                  required
                  aria-invalid={!!fieldErrors.name}
                  aria-describedby={fieldErrors.name ? 'product-err-name' : undefined}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Champagne Velvet Lounge Sofa"
                  className={inputClass}
                />
                {fieldErrors.name && (
                  <p id="product-err-name" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                    {fieldErrors.name}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Category
                </span>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value as ProductCategory)}
                  className={inputClass}
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Architectural Sketch Fallback
                </span>
                <select
                  value={visualPreset}
                  onChange={(e) => {
                    setVisualPreset(e.target.value as VisualPreset);
                    setPresetCustomized(true);
                  }}
                  className={inputClass}
                >
                  {VISUAL_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              {/* Explicit Publish vs Draft Status Selector */}
              <div className="sm:col-span-2">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Catalog Status
                </span>
                <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!canPublishLive}
                    onClick={() => setIsActive(true)}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isActive && canPublishLive
                        ? 'border-[#1E3A5F] bg-[#1E3A5F]/10 dark:bg-[#1E3A5F]/15'
                        : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] hover:border-[#1E3A5F]/50'
                    }`}
                  >
                    <Globe
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isActive && canPublishLive
                          ? 'text-[#162D4A] dark:text-[#A8CCF5]'
                          : 'text-[#525C6E] dark:text-[#9CA3AF]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                        Publish Live
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                        {canPublishLive
                          ? 'Visible in the Nairobi catalog for planner quote requests.'
                          : 'Locked until Shop KYC is verified or a slot opens.'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsActive(false)}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      !isActive || !canPublishLive
                        ? 'border-[#1E3A5F] bg-[#1E3A5F]/8 dark:bg-[#1E3A5F]/15'
                        : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] hover:border-[#1E3A5F]/40'
                    }`}
                  >
                    <EyeOff
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        !isActive || !canPublishLive
                          ? 'text-[#1E3A5F] dark:text-[#A8CCF5]'
                          : 'text-[#525C6E] dark:text-[#9CA3AF]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                        Save as Draft
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                        Stored privately in Seller Studio without using an active slot.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Package Pricing & Auto-Calculator */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD2DE] dark:border-[#272B36] pb-2.5">
              <div>
                <h2 className="text-sm font-bold text-[#20232B] dark:text-[#F4F5F7]">
                  2. Rental Package Pricing (KES)
                </h2>
                <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                  Multi-day discounts incentivize full-weekend and week-long bookings.
                </p>
              </div>
              <button
                type="button"
                onClick={applyRecommendedBundleRates}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnTertiary}`}
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                Auto-calc 20% / 35% tiers
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  1-Day Rate (KES)
                </span>
                <input
                  id="product-dailyRate"
                  type="number"
                  min={1}
                  required
                  aria-invalid={!!fieldErrors.dailyRate}
                  aria-describedby={fieldErrors.dailyRate ? 'product-err-dailyRate' : undefined}
                  value={dailyRate}
                  onChange={(e) => setDailyRate(Number(e.target.value) || 0)}
                  className={monoInputClass}
                />
                <p className="mt-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                  Baseline single-day rate
                </p>
                {fieldErrors.dailyRate && (
                  <p id="product-err-dailyRate" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                    {fieldErrors.dailyRate}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  3-Day Weekend (KES)
                </span>
                <input
                  id="product-weekendRate"
                  type="number"
                  min={1}
                  required
                  aria-invalid={!!fieldErrors.weekendRate}
                  aria-describedby={fieldErrors.weekendRate ? 'product-err-weekendRate' : undefined}
                  value={weekendRate}
                  onChange={(e) => setWeekendRate(Number(e.target.value) || 0)}
                  className={monoInputClass}
                />
                <p
                  className={`mt-1 text-[11px] font-medium ${
                    weekendOverpriced
                      ? 'text-[#7A5100] dark:text-[#FFD67A]'
                      : 'text-[#162D4A] dark:text-[#A8CCF5]'
                  }`}
                >
                  {weekendOverpriced
                    ? `Higher than 3× daily (${formatCurrency(weekendBaseline)})`
                    : `${formatCurrency(weekendPerDay)}/day · Saves ${Math.max(0, weekendSavingsPct)}%`}
                </p>
                {fieldErrors.weekendRate && (
                  <p id="product-err-weekendRate" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                    {fieldErrors.weekendRate}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  7-Day Weekly (KES)
                </span>
                <input
                  id="product-weeklyRate"
                  type="number"
                  min={1}
                  required
                  aria-invalid={!!fieldErrors.weeklyRate}
                  aria-describedby={fieldErrors.weeklyRate ? 'product-err-weeklyRate' : undefined}
                  value={weeklyRate}
                  onChange={(e) => setWeeklyRate(Number(e.target.value) || 0)}
                  className={monoInputClass}
                />
                <p
                  className={`mt-1 text-[11px] font-medium ${
                    weeklyOverpriced || weeklyBelowWeekend
                      ? 'text-[#7A5100] dark:text-[#FFD67A]'
                      : 'text-[#162D4A] dark:text-[#A8CCF5]'
                  }`}
                >
                  {weeklyBelowWeekend
                    ? 'Lower than 3-day weekend rate'
                    : weeklyOverpriced
                      ? `Higher than 7× daily (${formatCurrency(weeklyBaseline)})`
                      : `${formatCurrency(weeklyPerDay)}/day · Saves ${Math.max(0, weeklySavingsPct)}%`}
                </p>
                {fieldErrors.weeklyRate && (
                  <p id="product-err-weeklyRate" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                    {fieldErrors.weeklyRate}
                  </p>
                )}
              </label>
            </div>

            {(weekendOverpriced || weeklyOverpriced || weeklyBelowWeekend) && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FFC247]/55 bg-[#FFC247]/20 px-3.5 py-2.5 text-xs font-medium text-[#7A5100] dark:text-[#FFD67A]">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Package pricing appears inconsistent relative to your 1-day rate.
                </span>
                <button
                  type="button"
                  onClick={applyRecommendedBundleRates}
                  className="shrink-0 font-bold underline hover:no-underline cursor-pointer"
                >
                  Fix automatically
                </button>
              </div>
            )}
          </div>

          {/* Section 3: Stock, Specifications & Media */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#CBD2DE] dark:border-[#272B36] pb-2.5">
              <h2 className="text-sm font-bold text-[#20232B] dark:text-[#F4F5F7]">
                3. Fulfillment Capacity, Specs & Photography
              </h2>
              <span className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                {maxOrdersFromStock >= 1
                  ? `Supports ${maxOrdersFromStock} min-size order${maxOrdersFromStock === 1 ? '' : 's'}`
                  : 'Min order exceeds stock'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Total Warehouse Stock
                </span>
                <input
                  id="product-stockQty"
                  type="number"
                  min={1}
                  required
                  aria-invalid={!!fieldErrors.stockQty}
                  aria-describedby={fieldErrors.stockQty ? 'product-err-stockQty' : undefined}
                  value={stockQty}
                  onChange={(e) => setStockQty(Number(e.target.value) || 1)}
                  className={monoInputClass}
                />
                {fieldErrors.stockQty && (
                  <p id="product-err-stockQty" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                    {fieldErrors.stockQty}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Minimum Order Qty
                </span>
                <input
                  id="product-minOrderQty"
                  type="number"
                  min={1}
                  required
                  aria-invalid={!!fieldErrors.minOrderQty}
                  aria-describedby={fieldErrors.minOrderQty ? 'product-err-minOrderQty' : undefined}
                  value={minOrderQty}
                  onChange={(e) => setMinOrderQty(Number(e.target.value) || 1)}
                  className={monoInputClass}
                />
                {fieldErrors.minOrderQty && (
                  <p id="product-err-minOrderQty" className="mt-1 text-[11px] font-medium text-[#B42318] dark:text-[#FCA5A5]">
                    {fieldErrors.minOrderQty}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Dimensions & Capacity
                </span>
                <input
                  type="text"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  placeholder="e.g. 210 × 90 cm · Seats 3"
                  className={inputClass}
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Materials & Finish
                </span>
                <input
                  type="text"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="e.g. European oak · Belgian linen"
                  className={inputClass}
                />
              </label>

              {/* Drag-and-drop Photo Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingPhoto(true);
                }}
                onDragLeave={() => setIsDraggingPhoto(false)}
                onDrop={handlePhotoDrop}
                className={`sm:col-span-2 rounded-xl border border-dashed p-4 transition-colors ${
                  isDraggingPhoto
                    ? 'border-[#1E3A5F] bg-[#1E3A5F]/8'
                    : 'border-[#DDE1EA] dark:border-[#363B49] bg-[#F3F0EA] dark:bg-[#111318]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt="Uploaded rental preview"
                        className="h-12 w-12 rounded-xl object-cover border border-[#CBD2DE] dark:border-[#272B36]"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#CBD2DE] dark:bg-[#272B36] text-[#525C6E] dark:text-[#9CA3AF]">
                        <Upload className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                        Product Photo (Drag & drop or upload)
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                        PNG, JPG, or WebP. Leave blank to display the architectural sketch.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}>
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {imageUrl ? 'Replace Photo' : 'Browse Photo'}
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
                        className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs ${AP_SURFACES.btnDestructive}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                {uploadError && (
                  <p className="mt-2 text-xs font-medium text-[#B42318] dark:text-[#FCA5A5]">
                    {uploadError}
                  </p>
                )}
              </div>

              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Product Description
                </span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe styling context, indoor/outdoor suitability, and handling notes..."
                  className={inputClass}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-5">
            <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF] inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
              {isActive && canPublishLive
                ? 'Will appear live in the marketplace immediately on save.'
                : 'Will remain private as a draft in your Inventory tab.'}
            </p>
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={returnToInventory}
                className={`rounded-xl px-4 py-2.5 text-xs ${AP_SURFACES.btnNeutral}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canManageInventory}
                className={`rounded-xl px-6 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
              >
                {existingProduct
                  ? isActive && canPublishLive && !existingProduct.isActive
                    ? 'Save & Publish'
                    : 'Save Changes'
                  : isActive && canPublishLive
                    ? 'Publish Listing'
                    : 'Save as Draft'}
              </button>
            </div>
          </div>
        </form>

        {/* Right Interactive Sticky Storefront Card Preview */}
        <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
              Interactive Storefront Preview
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                isActive && canPublishLive
                  ? 'border-[#1E3A5F]/30 bg-[#1E3A5F]/12 text-[#162D4A] dark:bg-[#1E3A5F]/20 dark:text-[#A8CCF5]'
                  : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF]'
              }`}
            >
              {isActive && canPublishLive ? (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3 w-3" aria-hidden="true" />
              )}
              {isActive && canPublishLive ? 'Live on Catalog' : 'Draft Preview'}
            </span>
          </div>

          <article className={`${AP_SURFACES.card} overflow-hidden`}>
            <div className="aspect-[4/3] w-full bg-[#F3F0EA] dark:bg-[#111318]">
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
              <div className="flex items-center justify-between gap-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${categoryToken.badgeClass}`}
                >
                  <CategoryIcon className="h-3 w-3" aria-hidden="true" />
                  {categoryToken.shortLabel}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-[#162D4A] dark:text-[#A8CCF5] font-medium">
                  {safeStock} in stock
                </span>
              </div>

              <h2 className="mt-2 text-base font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                {name.trim() || 'Untitled Rental Product'}
              </h2>
              <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                by{' '}
                <span className="font-semibold text-[#1E3A5F] dark:text-[#A8CCF5]">
                  {targetVendor.name}
                </span>{' '}
                · Min. {safeMinOrder} unit{safeMinOrder === 1 ? '' : 's'}
              </p>

              {/* Interactive Tier Selector to test all 3 package rates */}
              <div
                role="tablist"
                aria-label="Preview rental rate tier"
                className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-1 text-center text-[11px] font-semibold"
              >
                {(
                  [
                    { id: 'daily', label: '1-Day' },
                    { id: 'weekend', label: 'Weekend (3d)' },
                    { id: 'weekly', label: 'Weekly (7d)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={previewTier === tab.id}
                    onClick={() => setPreviewTier(tab.id)}
                    className={`rounded-lg px-2 py-1.5 transition-colors cursor-pointer ${
                      previewTier === tab.id
                        ? 'bg-[#1E3A5F] text-white'
                        : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
                <div>
                  <span className="font-mono text-base font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                    {formatCurrency(previewRate)}
                  </span>
                  <span className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                    {previewRateLabel}
                  </span>
                </div>
                <span className="rounded-xl bg-[#1E3A5F] px-3.5 py-2 text-xs font-semibold text-white">
                  Add to Quote
                </span>
              </div>
            </div>
          </article>

          <div className={`${AP_SURFACES.card} p-5 text-xs text-[#525C6E] dark:text-[#9CA3AF] space-y-2`}>
            <p className="font-bold text-[#20232B] dark:text-[#F4F5F7]">
              Package Pricing Breakdown
            </p>
            <div className="flex justify-between">
              <span>1-Day Rate</span>
              <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                {formatCurrency(safeDaily)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>3-Day Weekend ({formatCurrency(weekendPerDay)}/day)</span>
              <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                {formatCurrency(safeWeekend)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>7-Day Weekly ({formatCurrency(weeklyPerDay)}/day)</span>
              <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                {formatCurrency(safeWeekly)}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
