import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  EyeOff,
  Globe,
  LogIn,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { useFirebaseAuth } from '../context/FirebaseAuthContext';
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
    user: firebaseUser,
    authReady,
    signingIn,
    authError,
    signInWithGoogle,
    clearAuthError,
  } = useFirebaseAuth();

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!firebaseUser || !firebaseUser.emailVerified) {
      setSubmitError('Please sign in with a verified Google account to post rentals.');
      return;
    }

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
    setIsSubmitting(true);
    try {
      const ok = existingProduct
        ? await updateProduct(existingProduct.id, payload)
        : await addProduct(payload);

      if (ok) {
        returnToInventory();
      } else {
        setSubmitError('Unable to save listing. Check your account status and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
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
        className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4 text-xs text-[#475569] dark:text-[#94A3B8]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={returnToInventory}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Inventory
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate max-w-[260px] sm:max-w-none">
            {existingProduct ? `Edit · ${existingProduct.name}` : 'New Listing'}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {targetVendor.name}
          </span>
          <span>·</span>
          <span className="font-mono tabular-nums">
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
          <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
            Inventory Composer
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {existingProduct ? 'Edit Rental Listing' : 'Post New Rental'}
          </h1>
        </div>

        <button
          type="button"
          onClick={applyCategorySpecPreset}
          className={`inline-flex items-center gap-1.5 self-start sm:self-auto rounded-[var(--ap-radius-md,8px)] px-3.5 py-2 text-xs ${AP_SURFACES.btnTertiary}`}
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          Fill {category} specs
        </button>
      </div>

      {!canManageInventory && (
        <div className="mt-5 rounded-[var(--ap-radius-lg,10px)] border border-[#DC2626]/30 bg-[#FEF2F2] dark:border-[#DC2626]/40 dark:bg-[#450A0A]/50 px-4 py-3 text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
          Your active role lacks Add & Edit Products permission.
        </div>
      )}

      {!canPublishLive && (
        <div className="mt-5 flex items-center gap-2 rounded-[var(--ap-radius-lg,10px)] border border-[#D97706]/35 bg-[#FFFBEB] dark:border-[#D97706]/40 dark:bg-[#451A03]/50 px-4 py-3 text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {targetVendor.kycStatus !== 'verified'
              ? `KYC pending for ${targetVendor.name}: saving as draft until verified.`
              : `Plan cap (${activeSkus}/${activePlan.maxActiveProducts}) reached: saving as draft.`}
          </span>
        </div>
      )}

      {authReady && (!firebaseUser || !firebaseUser.emailVerified) ? (
        <div className={`${AP_SURFACES.card} mt-8 mx-auto max-w-lg p-6 sm:p-8 text-center space-y-4`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--ap-radius-lg,10px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:border-[#14B8A6]/35 dark:bg-[#134E4A]/40 text-[#0F766E] dark:text-[#2DD4BF]">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Account Required to Post Rentals
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {!firebaseUser
                ? 'Sign in with Google to create an account and publish rental equipment.'
                : 'A verified account email is required to post rental listings.'}
            </p>
          </div>
          {authError && (
            <div className="rounded-[var(--ap-radius-md,8px)] border border-[#DC2626]/30 bg-[#FEF2F2] dark:border-[#DC2626]/40 dark:bg-[#450A0A]/50 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
              {authError}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => {
                clearAuthError();
                void signInWithGoogle();
              }}
              className={`inline-flex items-center gap-2 rounded-[var(--ap-radius-md,8px)] px-5 py-2.5 text-xs disabled:opacity-60 ${AP_SURFACES.btnPrimary}`}
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className={`rounded-[var(--ap-radius-md,8px)] px-4 py-2.5 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Back to Catalog
            </button>
          </div>
        </div>
      ) : (
        /* 2-Column Editor & Live Preview */
        <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <form
            noValidate
            onSubmit={handleSubmit}
            className={`${AP_SURFACES.card} p-5 sm:p-7 space-y-6 lg:col-span-7`}
          >
            {submitError && (
              <div className="rounded-[var(--ap-radius-md,8px)] border border-[#DC2626]/30 bg-[#FEF2F2] dark:border-[#DC2626]/40 dark:bg-[#450A0A]/50 px-4 py-3 text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
                {submitError}
              </div>
            )}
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
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] pb-2.5">
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                1. Listing Details
              </h2>
              <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Required
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
                  <p id="product-err-name" className="mt-1 text-[11px] font-medium text-[#DC2626] dark:text-[#F87171]">
                    {fieldErrors.name}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Visual Preset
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
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Catalog Status
                </span>
                <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!canPublishLive}
                    onClick={() => setIsActive(true)}
                    className={`flex items-start gap-2.5 rounded-[var(--ap-radius-lg,10px)] border p-3 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isActive && canPublishLive
                        ? 'border-[#0F766E] bg-[#F0FDFA] dark:border-[#14B8A6] dark:bg-[#134E4A]/35'
                        : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] hover:border-[#0F766E]/45'
                    }`}
                  >
                    <Globe
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isActive && canPublishLive
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Publish Live
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {canPublishLive
                          ? 'Visible in catalog for quotes.'
                          : 'Locked until KYC verified or slot opens.'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsActive(false)}
                    className={`flex items-start gap-2.5 rounded-[var(--ap-radius-lg,10px)] border p-3 text-left transition-colors cursor-pointer ${
                      !isActive || !canPublishLive
                        ? 'border-[#0F766E] bg-[#F0FDFA] dark:border-[#14B8A6] dark:bg-[#134E4A]/35'
                        : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] hover:border-[#0F766E]/45'
                    }`}
                  >
                    <EyeOff
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        !isActive || !canPublishLive
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        Save as Draft
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        Private in Inventory · 0 slots used.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Package Pricing & Auto-Calculator */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-2.5">
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                2. Package Pricing (KES)
              </h2>
              <button
                type="button"
                onClick={applyRecommendedBundleRates}
                className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 py-1.5 text-xs ${AP_SURFACES.btnTertiary}`}
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                Auto-calc 20% / 35%
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
                {fieldErrors.dailyRate && (
                  <p id="product-err-dailyRate" className="mt-1 text-[11px] font-medium text-[#DC2626] dark:text-[#F87171]">
                    {fieldErrors.dailyRate}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
                  className={`mt-1 font-mono tabular-nums text-[11px] font-medium ${
                    weekendOverpriced
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : 'text-[#0F766E] dark:text-[#2DD4BF]'
                  }`}
                >
                  {weekendOverpriced
                    ? `> 3× daily (${formatCurrency(weekendBaseline)})`
                    : `${formatCurrency(weekendPerDay)}/d · -${Math.max(0, weekendSavingsPct)}%`}
                </p>
                {fieldErrors.weekendRate && (
                  <p id="product-err-weekendRate" className="mt-1 text-[11px] font-medium text-[#DC2626] dark:text-[#F87171]">
                    {fieldErrors.weekendRate}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
                  className={`mt-1 font-mono tabular-nums text-[11px] font-medium ${
                    weeklyOverpriced || weeklyBelowWeekend
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : 'text-[#0F766E] dark:text-[#2DD4BF]'
                  }`}
                >
                  {weeklyBelowWeekend
                    ? '< 3-day rate'
                    : weeklyOverpriced
                      ? `> 7× daily (${formatCurrency(weeklyBaseline)})`
                      : `${formatCurrency(weeklyPerDay)}/d · -${Math.max(0, weeklySavingsPct)}%`}
                </p>
                {fieldErrors.weeklyRate && (
                  <p id="product-err-weeklyRate" className="mt-1 text-[11px] font-medium text-[#DC2626] dark:text-[#F87171]">
                    {fieldErrors.weeklyRate}
                  </p>
                )}
              </label>
            </div>

            {(weekendOverpriced || weeklyOverpriced || weeklyBelowWeekend) && (
              <div className="flex items-center justify-between gap-3 rounded-[var(--ap-radius-md,8px)] border border-[#D97706]/35 bg-[#FFFBEB] dark:border-[#D97706]/40 dark:bg-[#451A03]/50 px-3.5 py-2.5 text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Bundle pricing is higher or inverted vs. daily rate.
                </span>
                <button
                  type="button"
                  onClick={applyRecommendedBundleRates}
                  className="shrink-0 font-bold underline hover:no-underline cursor-pointer"
                >
                  Auto-fix
                </button>
              </div>
            )}
          </div>

          {/* Section 3: Stock, Specifications & Media */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] pb-2.5">
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                3. Stock, Specs & Media
              </h2>
              <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {maxOrdersFromStock >= 1
                  ? `${maxOrdersFromStock} min orders`
                  : 'Min > stock'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Warehouse Stock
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
                  <p id="product-err-stockQty" className="mt-1 text-[11px] font-medium text-[#DC2626] dark:text-[#F87171]">
                    {fieldErrors.stockQty}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
                  <p id="product-err-minOrderQty" className="mt-1 text-[11px] font-medium text-[#DC2626] dark:text-[#F87171]">
                    {fieldErrors.minOrderQty}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
                className={`sm:col-span-2 rounded-[var(--ap-radius-lg,10px)] border border-dashed p-4 transition-colors ${
                  isDraggingPhoto
                    ? 'border-[#0F766E] bg-[#F0FDFA] dark:border-[#14B8A6] dark:bg-[#134E4A]/30'
                    : 'border-[#CBD5E1] dark:border-[#334155] bg-[#F1F5F9] dark:bg-[#090D16]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt="Uploaded rental preview"
                        className="h-12 w-12 rounded-[var(--ap-radius-md,8px)] object-cover border border-[#E2E8F0] dark:border-[#1F2937]"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-[var(--ap-radius-md,8px)] bg-[#E2E8F0] dark:bg-[#1F2937] text-[#64748B] dark:text-[#94A3B8]">
                        <Upload className="h-5 w-5" aria-hidden="true" />
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        Product Photo
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        PNG, JPG, WebP (or sketch fallback).
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}>
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {imageUrl ? 'Replace' : 'Browse'}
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
                        className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] px-2.5 py-1.5 text-xs ${AP_SURFACES.btnDestructive}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                {uploadError && (
                  <p className="mt-2 text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
                    {uploadError}
                  </p>
                )}
              </div>

              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Description
                </span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Styling context, venue fit, and handling notes..."
                  className={inputClass}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={returnToInventory}
                className={`rounded-[var(--ap-radius-md,8px)] px-4 py-2.5 text-xs ${AP_SURFACES.btnNeutral}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canManageInventory || isSubmitting || !authReady}
                className={`rounded-[var(--ap-radius-md,8px)] px-6 py-2.5 text-xs disabled:opacity-50 ${AP_SURFACES.btnPrimary}`}
              >
                {isSubmitting
                  ? 'Saving...'
                  : existingProduct
                    ? isActive && canPublishLive && !existingProduct.isActive
                      ? 'Save & Publish'
                      : 'Save Changes'
                    : isActive && canPublishLive
                      ? 'Publish Listing'
                      : 'Save Draft'}
              </button>
            </div>
          </div>
        </form>

        {/* Right Interactive Sticky Storefront Card Preview */}
        <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Storefront Preview
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-sm,4px)] border px-2.5 py-0.5 text-[11px] font-semibold ${
                isActive && canPublishLive
                  ? 'border-[#0F766E]/30 bg-[#F0FDFA] text-[#0F766E] dark:border-[#14B8A6]/35 dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                  : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              {isActive && canPublishLive ? (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3 w-3" aria-hidden="true" />
              )}
              {isActive && canPublishLive ? 'Live' : 'Draft'}
            </span>
          </div>

          <article className={`${AP_SURFACES.card} overflow-hidden`}>
            <div className="aspect-[4/3] w-full bg-[#F1F5F9] dark:bg-[#090D16]">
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
              <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-sm,4px)] border px-2.5 py-0.5 text-[11px] font-semibold ${categoryToken.badgeClass}`}
                >
                  <CategoryIcon className="h-3 w-3" aria-hidden="true" />
                  {categoryToken.shortLabel}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-[#0F766E] dark:text-[#2DD4BF] font-medium tabular-nums">
                  {safeStock} in stock
                </span>
              </div>

              <h2 className="mt-2 text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                {name.trim() || 'Untitled Rental Product'}
              </h2>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                  {targetVendor.name}
                </span>{' '}
                · Min. {safeMinOrder} unit{safeMinOrder === 1 ? '' : 's'}
              </p>

              {/* Interactive Tier Selector to test all 3 package rates */}
              <div
                role="tablist"
                aria-label="Preview rental rate tier"
                className="mt-4 grid grid-cols-3 gap-1 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-1 text-center text-[11px] font-semibold"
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
                    className={`rounded-[var(--ap-radius-md,8px)] px-2 py-1.5 transition-colors cursor-pointer ${
                      previewTier === tab.id
                        ? 'bg-[#0F766E] text-white'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
                <div>
                  <span className="font-mono text-base font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                    {formatCurrency(previewRate)}
                  </span>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {previewRateLabel}
                  </span>
                </div>
                <span className="rounded-[var(--ap-radius-md,8px)] bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white">
                  Add to Quote
                </span>
              </div>
            </div>
          </article>

          <div className={`${AP_SURFACES.card} p-5 text-xs text-[#475569] dark:text-[#94A3B8] space-y-2`}>
            <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Rate Breakdown
            </p>
            <div className="flex justify-between">
              <span>1-Day</span>
              <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {formatCurrency(safeDaily)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>3-Day ({formatCurrency(weekendPerDay)}/d)</span>
              <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {formatCurrency(safeWeekend)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>7-Day ({formatCurrency(weeklyPerDay)}/d)</span>
              <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {formatCurrency(safeWeekly)}
              </span>
            </div>
          </div>
        </aside>
      </div>
      )}
    </div>
  );
};
