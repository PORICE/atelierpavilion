import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CreditCard,
  ExternalLink,
  LayoutTemplate,
  Lock,
  Pencil,
  Plus,
  Printer,
  Send,
  ShieldCheck,
  Store,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  QuoteLineItem,
  QuoteRequest,
  QuoteTemplateId,
  SellerQuoteDetails,
  ShopTerms,
  VendorKycDetails,
} from '../types/rental';
import { readAndResizeLogoFile } from '../utils/imageUpload';
import {
  addDaysIso,
  ATA_SERVICE_CHARGE_RATE,
  calculateSellerQuoteTotals,
  formatCurrency,
  formatDateShort,
  getListingPlan,
  getWeeklyRate,
  LISTING_PLANS,
} from '../utils/pricing';
import {
  getQuoteTemplate,
  isQuoteTemplateUnlocked,
  QUOTE_TEMPLATES,
} from '../utils/quoteTemplates';
import {
  getActiveTeamMember,
  getProductStockAllocation,
  getVendorTeamMembers,
  hasMemberCapability,
  ROLE_PRESET_INFO,
} from '../utils/operations';
import { FormalQuoteSheet } from './FormalQuoteSheet';
import { ProductVisual } from './ProductVisual';
import { SellerAlertsTab } from './SellerAlertsTab';
import { SellerDispatchTab } from './SellerDispatchTab';
import { SellerTeamTab } from './SellerTeamTab';
import { StatusBadge } from './StatusBadge';

const QUOTE_STATUS_LABEL: Record<QuoteRequest['status'], { text: string; tone: string }> = {
  estimate_requested: { text: 'New Request', tone: 'text-[#9A7B4F]' },
  quote_ready: { text: 'Quote Sent', tone: 'text-[#1C4532]' },
  revision_requested: { text: 'Revision Requested', tone: 'text-[#B45309]' },
  accepted: { text: 'Confirmed', tone: 'text-[#1C4532]' },
  declined: { text: 'Declined', tone: 'text-[#991B1B]' },
};

export const SellerStudioView: React.FC = () => {
  const {
    vendors,
    products,
    quoteRequests,
    activeVendorId,
    setActiveVendorId,
    sellerTab,
    setSellerTab,
    selectedQuoteId,
    setSelectedQuoteId,
    setActiveView,
    openVendorProfile,
    openProductEditor,
    updateProduct,
    deleteProduct,
    saveSellerQuote,
    unlockQuoteRequest,
    approveDemoKyc,
    updateShopProfileAndTerms,
    updateVendorQuoteTemplate,
    switchVendorPlan,
    topUpVendorWallet,
    stripeStatus,
    stripeBusy,
    pendingStripeCheckout,
    clearPendingStripeCheckout,
    openStripeSampleCheckout,
    startStripeSubscriptionCheckout,
    verifyAndApplyStripeSession,
    cancelVendorStripeSubscription,
    dispatches,
    activeVendorAlertCount,
    openLogRentalForProduct,
    setActiveTeamMember,
    showToast,
  } = useMarketplace();

  const activeVendor = useMemo(
    () => vendors.find((v) => v.id === activeVendorId) ?? vendors[0],
    [vendors, activeVendorId]
  );

  const teamMembers = useMemo(
    () => getVendorTeamMembers(activeVendor),
    [activeVendor]
  );
  const activeMember = useMemo(
    () => getActiveTeamMember(activeVendor),
    [activeVendor]
  );

  const canApproveQuotes = hasMemberCapability(activeMember, 'approve_quotes');
  const canManageInventory = hasMemberCapability(activeMember, 'manage_inventory');
  const canManageDispatches = hasMemberCapability(activeMember, 'manage_dispatches');
  const canManageTeam = hasMemberCapability(activeMember, 'manage_team');
  const canManageBilling = hasMemberCapability(activeMember, 'manage_billing');
  const canEditShopKyc = hasMemberCapability(activeMember, 'edit_shop_kyc');

  const activePlan = useMemo(
    () => getListingPlan(activeVendor.planId),
    [activeVendor.planId]
  );

  const vendorProducts = useMemo(
    () => products.filter((p) => p.vendorId === activeVendor.id),
    [products, activeVendor.id]
  );

  const vendorDispatches = useMemo(
    () => dispatches.filter((d) => d.vendorId === activeVendor.id),
    [dispatches, activeVendor.id]
  );

  const vendorQuotes = useMemo(
    () => quoteRequests.filter((q) => q.vendorId === activeVendor.id),
    [quoteRequests, activeVendor.id]
  );

  const activeBuilderQuote = useMemo(() => {
    return (
      vendorQuotes.find((q) => q.id === selectedQuoteId) ??
      vendorQuotes[0] ??
      null
    );
  }, [vendorQuotes, selectedQuoteId]);

  const [draftItems, setDraftItems] = useState<QuoteLineItem[]>([]);
  const [draftQuote, setDraftQuote] = useState<SellerQuoteDetails | null>(null);

  const [previewTemplateId, setPreviewTemplateId] = useState<QuoteTemplateId>(
    activeVendor.quoteTemplateId ?? 'atelier_classic'
  );
  const [templateFilter, setTemplateFilter] = useState<'all' | 'free' | 'premium'>('all');

  useEffect(() => {
    setPreviewTemplateId(activeVendor.quoteTemplateId ?? 'atelier_classic');
  }, [activeVendor.id, activeVendor.quoteTemplateId]);

  useEffect(() => {
    if (activeBuilderQuote) {
      setDraftItems(activeBuilderQuote.lineItems.map((li) => ({ ...li })));
      setDraftQuote({
        ...activeBuilderQuote.sellerQuote,
        templateId:
          activeBuilderQuote.sellerQuote.templateId ??
          activeVendor.quoteTemplateId ??
          'atelier_classic',
        ataServiceRate:
          activeBuilderQuote.sellerQuote.ataServiceRate ?? ATA_SERVICE_CHARGE_RATE,
      });
    } else {
      setDraftItems([]);
      setDraftQuote(null);
    }
  }, [activeBuilderQuote, activeVendor.quoteTemplateId]);

  // Shop Profile, Logo, KYC & Terms Editor State
  const [shopName, setShopName] = useState(activeVendor.name);
  const [shopLogoDataUrl, setShopLogoDataUrl] = useState<string | undefined>(
    activeVendor.logoDataUrl
  );
  const [shopCity, setShopCity] = useState(activeVendor.city);
  const [shopSpecialty, setShopSpecialty] = useState(activeVendor.specialty);
  const [shopEmail, setShopEmail] = useState(activeVendor.contactEmail);
  const [shopPhone, setShopPhone] = useState(activeVendor.phone);
  const [shopDeliveryFee, setShopDeliveryFee] = useState(activeVendor.defaultDeliveryFee);
  const [shopTaxRate, setShopTaxRate] = useState(activeVendor.defaultTaxRate);
  const [shopValidityDays, setShopValidityDays] = useState(activeVendor.quoteValidityDays);
  const [kycForm, setKycForm] = useState<VendorKycDetails>(activeVendor.kycDetails);
  const [termsForm, setTermsForm] = useState<ShopTerms>(activeVendor.shopTerms);

  useEffect(() => {
    setShopName(activeVendor.name);
    setShopLogoDataUrl(activeVendor.logoDataUrl);
    setShopCity(activeVendor.city);
    setShopSpecialty(activeVendor.specialty);
    setShopEmail(activeVendor.contactEmail);
    setShopPhone(activeVendor.phone);
    setShopDeliveryFee(activeVendor.defaultDeliveryFee);
    setShopTaxRate(activeVendor.defaultTaxRate);
    setShopValidityDays(activeVendor.quoteValidityDays);
    setKycForm({ ...activeVendor.kycDetails });
    setTermsForm({ ...activeVendor.shopTerms });
  }, [activeVendor]);

  const studioStats = useMemo(() => {
    let pending = 0;
    let lockedPending = 0;
    let ready = 0;
    let confirmedRevenue = 0;
    let quotedPipelineKes = 0;
    let incomingBaselineKes = 0;
    let acceptedCount = 0;

    for (const q of vendorQuotes) {
      const totals = calculateSellerQuoteTotals(q.lineItems, q.sellerQuote);
      if (q.status === 'estimate_requested' || q.status === 'revision_requested') {
        pending += 1;
        if (q.isUnlockedBySeller === false) lockedPending += 1;
        incomingBaselineKes += q.estimateSummary.estimatedTotal;
      } else if (q.status === 'quote_ready') {
        ready += 1;
        quotedPipelineKes += totals.finalTotal;
      } else if (q.status === 'accepted') {
        acceptedCount += 1;
        confirmedRevenue += totals.finalTotal;
      }
    }

    const activeItems = vendorProducts.filter((p) => p.isActive);
    const totalStockUnits = activeItems.reduce((sum, p) => sum + p.stockQty, 0);
    const outOnSiteUnits = vendorDispatches
      .filter((d) => d.status === 'out_on_site' || d.status === 'collection_due')
      .reduce(
        (sum, d) => sum + d.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0
      );

    return {
      pending,
      lockedPending,
      ready,
      acceptedCount,
      confirmedRevenue,
      quotedPipelineKes,
      incomingBaselineKes,
      activeSkus: activeItems.length,
      draftSkus: vendorProducts.length - activeItems.length,
      totalStockUnits,
      outOnSiteUnits,
      availableUnits: Math.max(0, totalStockUnits - outOnSiteUnits),
    };
  }, [vendorQuotes, vendorProducts, vendorDispatches]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { category: string; activeCount: number; totalUnits: number; rateSum: number }
    >();
    for (const p of vendorProducts) {
      if (!p.isActive) continue;
      const existing = map.get(p.category) ?? {
        category: p.category,
        activeCount: 0,
        totalUnits: 0,
        rateSum: 0,
      };
      existing.activeCount += 1;
      existing.totalUnits += p.stockQty;
      existing.rateSum += p.dailyRate;
      map.set(p.category, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.activeCount - a.activeCount);
  }, [vendorProducts]);

  const atSlotLimit =
    activePlan.maxActiveProducts !== null &&
    studioStats.activeSkus >= activePlan.maxActiveProducts;

  const handleShopLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndResizeLogoFile(file);
      setShopLogoDataUrl(dataUrl);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to process shop logo image.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveShopSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateShopProfileAndTerms(activeVendor.id, {
      name: shopName,
      logoDataUrl: shopLogoDataUrl,
      city: shopCity,
      specialty: shopSpecialty,
      contactEmail: shopEmail,
      phone: shopPhone,
      defaultDeliveryFee: shopDeliveryFee,
      defaultTaxRate: shopTaxRate,
      quoteValidityDays: shopValidityDays,
      shopTerms: termsForm,
      kycDetails: kycForm,
    });
  };

  const samplePreviewQuote = useMemo<QuoteRequest>(() => {
    if (vendorQuotes.length > 0) {
      return vendorQuotes[0];
    }
    const baseProducts = vendorProducts.slice(0, 3);
    const lineItems: QuoteLineItem[] =
      baseProducts.length > 0
        ? baseProducts.map((p) => ({
            productId: p.id,
            productName: p.name,
            category: p.category,
            quantity: Math.max(p.minOrderQty, 1),
            days: 3,
            catalogRate: p.dailyRate,
            quotedRate: p.dailyRate,
            discountAmount: 0,
          }))
        : [
            {
              productId: 'sample-marquee',
              productName: '10m × 20m Sailcloth Garden Pavilion',
              category: 'Tents',
              quantity: 1,
              days: 3,
              catalogRate: 48000,
              quotedRate: 45000,
              discountAmount: 0,
            },
            {
              productId: 'sample-seating',
              productName: 'Oak Cross-Back Banquet Chairs',
              category: 'Furniture & Seating',
              quantity: 120,
              days: 3,
              catalogRate: 450,
              quotedRate: 420,
              discountAmount: 3600,
            },
          ];

    const todayIso = new Date().toISOString().slice(0, 10);
    return {
      id: 'QT-PREVIEW-01',
      vendorId: activeVendor.id,
      renterName: 'Wanjiku Kamau Events',
      renterEmail: 'wanjiku@karenweddings.example',
      renterPhone: '+254 712 340 890',
      isUnlockedBySeller: true,
      eventContext: {
        eventName: 'Karen Conservatory Garden Reception',
        eventType: 'Wedding Reception',
        startDate: addDaysIso(todayIso, 21),
        endDate: addDaysIso(todayIso, 23),
        guestCount: 150,
        venueAddress: 'Marula Lane Gardens, Karen, Nairobi',
        notes: 'Ground-stake rigging and afternoon load-in access.',
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'quote_ready',
      lineItems,
      estimateSummary: {
        itemsSubtotal: 282600,
        ataServiceRate: ATA_SERVICE_CHARGE_RATE,
        ataServiceFee: 2826,
        estimatedTax: 45668,
        estimatedTotal: 331094,
      },
      sellerQuote: {
        deliveryFee: activeVendor.defaultDeliveryFee,
        setupLaborFee: 12000,
        damageWaiverRate: 4,
        ataServiceRate: ATA_SERVICE_CHARGE_RATE,
        taxRate: activeVendor.defaultTaxRate,
        securityDeposit: 35000,
        extraDiscount: 5000,
        validUntil: addDaysIso(todayIso, activeVendor.quoteValidityDays),
        sellerNotes:
          'Includes full on-site assembly crew and next-morning collection.',
        termsText: activeVendor.shopTerms.paymentTerms,
      },
    };
  }, [vendorQuotes, vendorProducts, activeVendor]);

  const filteredTemplates = useMemo(() => {
    if (templateFilter === 'all') return QUOTE_TEMPLATES;
    return QUOTE_TEMPLATES.filter((t) => t.tier === templateFilter);
  }, [templateFilter]);

  const updateDraftLineItem = (idx: number, patch: Partial<QuoteLineItem>) => {
    setDraftItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10">
      {/* Seller Workspace Header & Vendor Switcher */}
      <div className="no-print flex flex-col gap-5 border-b border-[#E4DDD3] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-4">
          {activeVendor.logoDataUrl && (
            <img
              src={activeVendor.logoDataUrl}
              alt={`${activeVendor.name} logo`}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-md border border-[#E4DDD3] bg-white object-contain p-1 shrink-0"
            />
          )}
          <div>
            <p className="text-xs font-medium text-[#9A7B4F]">
              {activeVendor.kycStatus === 'verified'
                ? 'Verified KYC Partner'
                : 'Pending KYC Verification'}{' '}
              · {activePlan.name}
            </p>
            <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1917]">
              {activeVendor.name}
            </h1>
            <p className="mt-1 text-sm text-[#6B645C]">
              {activeVendor.city} · {activeVendor.specialty}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#6B645C]">
            <span>Active Shop</span>
            <select
              aria-label="Switch rental company"
              value={activeVendor.id}
              onChange={(e) => {
                setActiveVendorId(e.target.value);
                setSelectedQuoteId(null);
              }}
              className="rounded-md border border-[#E4DDD3] bg-white px-3 py-2 text-sm font-medium text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
            >
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-[#6B645C]">
            <span>Operator</span>
            <select
              aria-label="Switch active team member"
              value={activeMember.id}
              onChange={(e) => setActiveTeamMember(activeVendor.id, e.target.value)}
              className="rounded-md border border-[#E4DDD3] bg-white px-3 py-2 text-xs font-medium text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
            >
              {teamMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({ROLE_PRESET_INFO[m.rolePreset].label})
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setActiveView('create_shop')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4DDD3] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Store className="h-3.5 w-3.5" aria-hidden="true" />
            Create Shop
          </button>

          <button
            type="button"
            disabled={!canManageInventory}
            onClick={() => openProductEditor(null)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Post Rental Product
          </button>
        </div>
      </div>

      {/* Pending KYC Warning Banner */}
      {activeVendor.kycStatus === 'pending' && (
        <div className="no-print mt-5 flex flex-col gap-3 rounded-lg border border-[#9A7B4F]/40 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-[#1C1917]">
            <p className="font-semibold text-[#9A7B4F]">
              KYC Verification Pending for {activeVendor.name}
            </p>
            <p className="mt-0.5 text-[#6B645C]">
              You can save product drafts and edit terms now. Public catalog publishing
              and RFQ unlocking activate once KYC is verified.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSellerTab('shop_kyc')}
              className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] cursor-pointer"
            >
              Review KYC
            </button>
            <button
              type="button"
              disabled={!canEditShopKyc}
              onClick={() => approveDemoKyc(activeVendor.id)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Approve Demo KYC
            </button>
          </div>
        </div>
      )}

      {/* Summary Strip */}
      <div className="no-print mt-6 grid grid-cols-2 gap-4 rounded-lg border border-[#E4DDD3] bg-white p-5 sm:grid-cols-6">
        <div>
          <p className="text-xs text-[#6B645C]">Requests Needing Quote</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {studioStats.pending}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B645C]">Units Out on Site</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#9A7B4F] tabular-nums">
            {studioStats.outOnSiteUnits.toLocaleString('en-KE')}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B645C]">Active Alerts</p>
          <p
            className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
              activeVendorAlertCount > 0 ? 'text-[#991B1B]' : 'text-[#1C4532]'
            }`}
          >
            {activeVendorAlertCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B645C]">Confirmed Bookings</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#1C4532] tabular-nums">
            {formatCurrency(studioStats.confirmedRevenue)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B645C]">Published Slots</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {studioStats.activeSkus} / {activePlan.maxActiveProducts ?? '∞'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B645C]">Ata Wallet</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#1C4532] tabular-nums">
            {formatCurrency(activeVendor.walletBalance)}
          </p>
        </div>
      </div>

      {/* Studio Sub-Navigation */}
      <div className="no-print mt-6 flex items-center justify-between gap-4 overflow-x-auto">
        <div
          role="tablist"
          aria-label="Seller Studio sections"
          className="inline-flex items-center gap-1 rounded-lg bg-[#F2EFE9] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'dashboard'}
            onClick={() => setSellerTab('dashboard')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'dashboard'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'requests'}
            onClick={() => setSellerTab('requests')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'requests'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Quote Requests ({vendorQuotes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'builder'}
            onClick={() => setSellerTab('builder')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'builder'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Quote Builder
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'formats'}
            onClick={() => setSellerTab('formats')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'formats'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Formats (10)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'inventory'}
            onClick={() => setSellerTab('inventory')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'inventory'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Inventory ({vendorProducts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'dispatches'}
            onClick={() => setSellerTab('dispatches')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'dispatches'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Dispatches ({vendorDispatches.filter((d) => d.status !== 'returned').length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'alerts'}
            onClick={() => setSellerTab('alerts')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'alerts'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Alerts
            {activeVendorAlertCount > 0 && (
              <span className="ml-1 font-mono font-semibold text-[#991B1B] tabular-nums">
                ({activeVendorAlertCount})
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'team'}
            onClick={() => setSellerTab('team')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'team'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Team ({teamMembers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'plans'}
            onClick={() => setSellerTab('plans')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'plans'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Plans & Billing
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sellerTab === 'shop_kyc'}
            onClick={() => setSellerTab('shop_kyc')}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sellerTab === 'shop_kyc'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#6B645C] hover:text-[#1C1917]'
            }`}
          >
            Shop & KYC
          </button>
        </div>
      </div>

      {/* TAB 0: DASHBOARD ANALYTICS */}
      {sellerTab === 'dashboard' && (
        <section className="mt-6 space-y-6">
          {/* High-Level Business KPI Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
              <p className="text-xs font-medium text-[#6B645C]">Total Earnings (KES)</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#1C4532] tabular-nums">
                {formatCurrency(studioStats.confirmedRevenue)}
              </p>
              <p className="mt-1.5 text-xs text-[#6B645C] tabular-nums">
                {studioStats.acceptedCount} confirmed{' '}
                {studioStats.acceptedCount === 1 ? 'booking' : 'bookings'} ·{' '}
                {formatCurrency(studioStats.quotedPipelineKes)} pending approval
              </p>
            </div>

            <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
              <p className="text-xs font-medium text-[#6B645C]">Pending RFQs</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                {studioStats.pending}
              </p>
              <p className="mt-1.5 text-xs text-[#6B645C] tabular-nums">
                {studioStats.lockedPending > 0
                  ? `${studioStats.lockedPending} locked · ${formatCurrency(activePlan.rfqUnlockFeeKes)} to unlock`
                  : `${vendorQuotes.length} total RFQs received`}
              </p>
            </div>

            <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
              <p className="text-xs font-medium text-[#6B645C]">Active Listings</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                {studioStats.activeSkus}{' '}
                <span className="text-sm font-normal text-[#6B645C]">
                  / {activePlan.maxActiveProducts ?? '∞'}
                </span>
              </p>
              <p className="mt-1.5 text-xs text-[#6B645C] tabular-nums">
                {studioStats.totalStockUnits.toLocaleString('en-KE')} stock units ·{' '}
                {studioStats.draftSkus} drafts
              </p>
            </div>

            <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
              <p className="text-xs font-medium text-[#6B645C]">Ata Wallet Balance</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                {formatCurrency(activeVendor.walletBalance)}
              </p>
              <p className="mt-1.5 text-xs text-[#6B645C] tabular-nums">
                Covers{' '}
                {activePlan.rfqUnlockFeeKes > 0
                  ? Math.floor(activeVendor.walletBalance / activePlan.rfqUnlockFeeKes)
                  : 0}{' '}
                RFQ unlocks on {activePlan.name}
              </p>
            </div>
          </div>

          {/* 2-Column Analytical & Operational Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Revenue Pipeline & Actionable RFQ Queue */}
            <div className="space-y-6 lg:col-span-7">
              {/* Revenue & Quotation Pipeline */}
              <div className="rounded-lg border border-[#E4DDD3] bg-white p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                      Revenue & Quotation Pipeline
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6B645C]">
                      KES breakdown across confirmed rentals, issued quotes, and open
                      RFQs
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSellerTab('requests')}
                    className="text-xs font-medium text-[#1C4532] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    All RFQs →
                  </button>
                </div>

                {(() => {
                  const totalPipeline = Math.max(
                    1,
                    studioStats.confirmedRevenue +
                      studioStats.quotedPipelineKes +
                      studioStats.incomingBaselineKes
                  );
                  const stages = [
                    {
                      label: 'Confirmed Earnings',
                      count: studioStats.acceptedCount,
                      amount: studioStats.confirmedRevenue,
                      barClass: 'bg-[#1C4532]',
                    },
                    {
                      label: 'Issued Quotes Awaiting Client',
                      count: studioStats.ready,
                      amount: studioStats.quotedPipelineKes,
                      barClass: 'bg-[#9A7B4F]',
                    },
                    {
                      label: 'Open RFQ Baseline Value',
                      count: studioStats.pending,
                      amount: studioStats.incomingBaselineKes,
                      barClass: 'bg-[#6B645C]',
                    },
                  ];
                  return (
                    <div className="mt-5 space-y-4">
                      {stages.map((stage) => {
                        const pct = Math.min(
                          100,
                          Math.round((stage.amount / totalPipeline) * 100)
                        );
                        return (
                          <div key={stage.label}>
                            <div className="flex items-baseline justify-between gap-3 text-xs">
                              <span className="font-medium text-[#1C1917]">
                                {stage.label}{' '}
                                <span className="font-mono text-[#6B645C] tabular-nums">
                                  ({stage.count})
                                </span>
                              </span>
                              <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                                {formatCurrency(stage.amount)}
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F2EFE9]">
                              <div
                                className={`h-full rounded-full ${stage.barClass}`}
                                style={{ width: `${stage.amount > 0 ? Math.max(4, pct) : 0}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Recent RFQs & Bookings Table */}
              <div className="rounded-lg border border-[#E4DDD3] bg-white overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E4DDD3] bg-[#FAF8F5] px-5 py-3.5">
                  <h2 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                    Recent RFQs & Confirmed Bookings
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSellerTab('requests')}
                    className="text-xs font-medium text-[#1C4532] hover:underline cursor-pointer"
                  >
                    Manage All ({vendorQuotes.length})
                  </button>
                </div>

                {vendorQuotes.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm font-medium text-[#1C1917]">
                      No quote requests received yet
                    </p>
                    <p className="mt-1 text-xs text-[#6B645C]">
                      Verify your shop KYC and publish listings so event planners can
                      request quotes from {activeVendor.name}.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E4DDD3] text-[#6B645C]">
                          <th className="py-2.5 px-5 font-medium">Event</th>
                          <th className="py-2.5 px-3 font-medium">Status</th>
                          <th className="py-2.5 px-3 text-right font-medium">
                            Value (KES)
                          </th>
                          <th className="py-2.5 px-5 text-right font-medium">Next</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F2EFE9]">
                        {vendorQuotes.slice(0, 5).map((q) => {
                          const totals = calculateSellerQuoteTotals(
                            q.lineItems,
                            q.sellerQuote
                          );
                          const statusMeta = QUOTE_STATUS_LABEL[q.status];
                          const unlocked = q.isUnlockedBySeller !== false;
                          const displayAmount =
                            q.status === 'estimate_requested' && !unlocked
                              ? q.estimateSummary.estimatedTotal
                              : totals.finalTotal;
                          return (
                            <tr key={q.id} className="hover:bg-[#FAF8F5]/70">
                              <td className="py-3 px-5">
                                <p className="font-medium text-[#1C1917]">
                                  {q.eventContext.eventName}
                                </p>
                                <p className="text-[11px] text-[#6B645C] tabular-nums">
                                  {q.id} · {formatDateShort(q.eventContext.startDate)}
                                </p>
                              </td>
                              <td className="py-3 px-3">
                                <span className={`font-semibold ${statusMeta.tone}`}>
                                  {statusMeta.text}
                                </span>
                              </td>
                              <td className="py-3 px-3 text-right font-mono font-medium text-[#1C1917] tabular-nums">
                                {formatCurrency(displayAmount)}
                              </td>
                              <td className="py-3 px-5 text-right">
                                {unlocked ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedQuoteId(q.id);
                                      setSellerTab('builder');
                                    }}
                                    className="font-medium text-[#1C4532] hover:underline whitespace-nowrap cursor-pointer"
                                  >
                                    Open Builder
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!canApproveQuotes}
                                    onClick={() => unlockQuoteRequest(q.id)}
                                    className="font-medium text-[#9A7B4F] hover:text-[#1C4532] disabled:opacity-45 whitespace-nowrap cursor-pointer"
                                  >
                                    Unlock ({formatCurrency(activePlan.rfqUnlockFeeKes)})
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Inventory Mix & Storefront Operations */}
            <div className="space-y-6 lg:col-span-5">
              {/* Inventory Mix by Category */}
              <div className="rounded-lg border border-[#E4DDD3] bg-white p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                      Inventory by Category
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6B645C]">
                      Active listings and average 1-day KES rates
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSellerTab('inventory')}
                    className="text-xs font-medium text-[#1C4532] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Inventory →
                  </button>
                </div>

                {categoryBreakdown.length === 0 ? (
                  <div className="mt-5 border-t border-[#F2EFE9] pt-5 text-center">
                    <p className="text-xs text-[#6B645C]">
                      No active catalog listings yet for {activeVendor.name}.
                    </p>
                    <button
                      type="button"
                      disabled={!canManageInventory}
                      onClick={() => openProductEditor(null)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Post First Product
                    </button>
                  </div>
                ) : (
                  <dl className="mt-4 divide-y divide-[#F2EFE9] text-xs">
                    {categoryBreakdown.map((row) => (
                      <div
                        key={row.category}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div>
                          <dt className="font-medium text-[#1C1917]">{row.category}</dt>
                          <dd className="text-[11px] text-[#6B645C] tabular-nums">
                            {row.activeCount}{' '}
                            {row.activeCount === 1 ? 'listing' : 'listings'} ·{' '}
                            {row.totalUnits.toLocaleString('en-KE')} units
                          </dd>
                        </div>
                        <span className="font-mono font-medium text-[#1C1917] tabular-nums">
                          Avg {formatCurrency(Math.round(row.rateSum / row.activeCount))}/d
                        </span>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              {/* Upcoming Setups & Active Dispatches */}
              <div className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                      Upcoming Setups & Collections
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6B645C] tabular-nums">
                      {studioStats.availableUnits.toLocaleString('en-KE')} available ·{' '}
                      {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out on site
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSellerTab('alerts')}
                    className="text-xs font-medium text-[#1C4532] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Alerts ({activeVendorAlertCount}) →
                  </button>
                </div>

                {vendorDispatches.filter((d) => d.status !== 'returned').length ===
                0 ? (
                  <p className="text-xs text-[#6B645C]">
                    No active rental dispatches yet. Accepted quotes or manual
                    bookings appear here automatically.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F2EFE9] text-xs">
                    {vendorDispatches
                      .filter((d) => d.status !== 'returned')
                      .slice(0, 4)
                      .map((d) => (
                        <div
                          key={d.id}
                          className="flex items-start justify-between gap-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-[#1C1917] truncate">
                              {d.eventName}
                            </p>
                            <p className="text-[11px] text-[#6B645C] tabular-nums">
                              {d.renterName} · Collect{' '}
                              {formatDateShort(d.collectionDate)}
                            </p>
                          </div>
                          <span className="font-mono font-semibold text-[#1C4532] tabular-nums shrink-0">
                            {formatCurrency(d.quoteValueKes)}
                          </span>
                        </div>
                      ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setSellerTab('dispatches')}
                    className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] cursor-pointer"
                  >
                    Manage Dispatches
                  </button>
                  <button
                    type="button"
                    onClick={() => openVendorProfile(activeVendor.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] cursor-pointer"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    View Storefront
                  </button>
                </div>
              </div>

              {/* Storefront Operations & Quick Links */}
              <div className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-4">
                <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                  Storefront & Account Controls
                </h2>

                <dl className="divide-y divide-[#F2EFE9] text-xs">
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-[#6B645C]">KYC Verification</dt>
                    <dd
                      className={`font-semibold ${
                        activeVendor.kycStatus === 'verified'
                          ? 'text-[#1C4532]'
                          : 'text-[#9A7B4F]'
                      }`}
                    >
                      {activeVendor.kycStatus === 'verified'
                        ? 'Verified Partner'
                        : 'Pending Review'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-[#6B645C]">Monthly Listing Plan</dt>
                    <dd className="font-mono font-medium text-[#1C1917] tabular-nums">
                      {activePlan.name} ({formatCurrency(activePlan.monthlyPriceKes)}/mo)
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-[#6B645C]">Active Operator</dt>
                    <dd className="font-medium text-[#1C1917]">
                      {activeMember.name} · {ROLE_PRESET_INFO[activeMember.rolePreset].label}
                    </dd>
                  </div>
                </dl>

                <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setSellerTab('team')}
                    className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] cursor-pointer"
                  >
                    Team & Permissions
                  </button>
                  <button
                    type="button"
                    onClick={() => setSellerTab('plans')}
                    className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] cursor-pointer"
                  >
                    Manage Plan & Wallet
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 1: QUOTE REQUESTS TABLE */}
      {sellerTab === 'requests' && (
        <section className="mt-6 space-y-4">
          {!canApproveQuotes && (
            <div className="rounded-lg border border-[#9A7B4F]/40 bg-white px-5 py-3.5 text-xs text-[#6B645C]">
              <strong className="text-[#1C1917]">{activeMember.name}</strong> has
              view-only RFQ access. Unlocking RFQs and approving or sending final
              quotations requires the{' '}
              <strong className="text-[#1C1917]">Approve & Send Quotes</strong>{' '}
              capability.
            </div>
          )}

          <div className="rounded-lg border border-[#E4DDD3] bg-white overflow-hidden">
          {vendorQuotes.length === 0 ? (
            <div className="p-12 text-center">
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                No quote requests yet for {activeVendor.name}
              </h2>
              <p className="mt-2 text-sm text-[#6B645C]">
                When planners submit their Quote Bag with your items, RFQs appear here
                ready to unlock and quote.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E4DDD3] bg-[#FAF8F5] text-xs font-medium text-[#6B645C]">
                    <th className="py-3 px-5 font-medium">Quote ID</th>
                    <th className="py-3 px-4 font-medium">Event & Planner</th>
                    <th className="py-3 px-4 font-medium">Dates</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 text-right font-medium">
                      Baseline Est.
                    </th>
                    <th className="py-3 px-4 text-right font-medium">
                      Final Quote
                    </th>
                    <th className="py-3 px-5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFE9]">
                  {vendorQuotes.map((q) => {
                    const totals = calculateSellerQuoteTotals(
                      q.lineItems,
                      q.sellerQuote
                    );
                    const statusMeta = QUOTE_STATUS_LABEL[q.status];
                    const unlocked = q.isUnlockedBySeller !== false;
                    return (
                      <tr key={q.id} className="hover:bg-[#FAF8F5]/70">
                        <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#1C1917] tabular-nums">
                          {q.id}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#1C1917]">
                            {q.eventContext.eventName}
                          </p>
                          <p className="text-xs text-[#6B645C]">
                            {unlocked
                              ? `${q.renterName} · ${q.renterEmail} · ${q.lineItems.length} items`
                              : `${q.eventContext.venueAddress} · Contacts masked until unlocked`}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#6B645C] tabular-nums">
                          {formatDateShort(q.eventContext.startDate)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`text-xs font-semibold ${statusMeta.tone}`}>
                            {statusMeta.text}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-[#6B645C] tabular-nums">
                          {formatCurrency(q.estimateSummary.estimatedTotal)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#1C1917] tabular-nums">
                          {unlocked ? formatCurrency(totals.finalTotal) : 'Locked'}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedQuoteId(q.id);
                                setSellerTab('builder');
                              }}
                              className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] hover:text-[#1C4532] whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Prepare Quote
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canApproveQuotes}
                              onClick={() => unlockQuoteRequest(q.id)}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Unlock className="h-3 w-3" aria-hidden="true" />
                              Unlock RFQ ({formatCurrency(activePlan.rfqUnlockFeeKes)})
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          </div>
        </section>
      )}

      {/* TAB 2: QUOTATION BUILDER + LIVE FORMAL SHEET */}
      {sellerTab === 'builder' && (
        <section className="mt-6">
          {!activeBuilderQuote || !draftQuote ? (
            <div className="rounded-lg border border-[#E4DDD3] bg-white p-12 text-center">
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                Select or receive a quote request to prepare
              </h2>
              <p className="mt-2 text-sm text-[#6B645C]">
                This shop has no incoming requests yet. Switch shops or submit items
                from the catalog to build a quotation.
              </p>
            </div>
          ) : activeBuilderQuote.isUnlockedBySeller === false ? (
            <div className="rounded-lg border border-[#E4DDD3] bg-white p-10 text-center max-w-xl mx-auto space-y-4">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F2EFE9] text-[#9A7B4F]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="font-mono text-xs text-[#9A7B4F]">{activeBuilderQuote.id}</p>
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                Unlock RFQ to Access Planner Contacts & Quote Builder
              </h2>
              <p className="text-sm text-[#6B645C]">
                {activeBuilderQuote.eventContext.eventName} ·{' '}
                {formatDateShort(activeBuilderQuote.eventContext.startDate)} ·{' '}
                {activeBuilderQuote.eventContext.guestCount} guests · Baseline{' '}
                <span className="font-mono font-medium text-[#1C1917] tabular-nums">
                  {formatCurrency(activeBuilderQuote.estimateSummary.estimatedTotal)}
                </span>
              </p>
              {!canApproveQuotes && (
                <p className="rounded-md border border-[#9A7B4F]/40 bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#6B645C]">
                  <strong className="text-[#1C1917]">{activeMember.name}</strong> does
                  not have permission to unlock RFQs or approve quotes.
                </p>
              )}
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={!canApproveQuotes}
                  onClick={() => unlockQuoteRequest(activeBuilderQuote.id)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer"
                >
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  Unlock RFQ ({formatCurrency(activePlan.rfqUnlockFeeKes)})
                </button>
                <button
                  type="button"
                  onClick={() => setSellerTab('plans')}
                  className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-4 py-2.5 text-xs font-medium text-[#1C1917] cursor-pointer"
                >
                  Wallet: {formatCurrency(activeVendor.walletBalance)}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
              {/* Left Workbench Controls */}
              <div className="no-print space-y-6 xl:col-span-5">
                <div className="rounded-lg border border-[#E4DDD3] bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                      Quotation Workbench
                    </h2>
                    <select
                      aria-label="Select quote request to edit"
                      value={activeBuilderQuote.id}
                      onChange={(e) => setSelectedQuoteId(e.target.value)}
                      className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-2.5 py-1.5 font-mono text-xs text-[#1C1917]"
                    >
                      {vendorQuotes.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.id} — {q.eventContext.eventName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quotation Format Picker inside Builder */}
                  {(() => {
                    const selectedFmtId: QuoteTemplateId =
                      draftQuote.templateId ??
                      activeVendor.quoteTemplateId ??
                      'atelier_classic';
                    const selectedFmt = getQuoteTemplate(selectedFmtId);
                    const isFmtUnlocked = isQuoteTemplateUnlocked(
                      selectedFmtId,
                      activeVendor.planId
                    );

                    return (
                      <div className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                            <LayoutTemplate className="h-3.5 w-3.5 text-[#9A7B4F]" aria-hidden="true" />
                            Quotation Format
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewTemplateId(selectedFmtId);
                              setSellerTab('formats');
                            }}
                            className="text-xs font-medium text-[#1C4532] underline underline-offset-4 hover:text-[#153526] cursor-pointer"
                          >
                            Browse 10 Formats
                          </button>
                        </div>

                        <select
                          aria-label="Select quotation format"
                          value={selectedFmtId}
                          onChange={(e) =>
                            setDraftQuote({
                              ...draftQuote,
                              templateId: e.target.value as QuoteTemplateId,
                            })
                          }
                          className="w-full rounded-md border border-[#E4DDD3] bg-white px-3 py-2 text-xs font-medium text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                        >
                          <optgroup label="Free Formats (All Plans)">
                            {QUOTE_TEMPLATES.filter((t) => t.tier === 'free').map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name} — Free
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Premium Formats (Growth & Enterprise)">
                            {QUOTE_TEMPLATES.filter((t) => t.tier === 'premium').map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}{' '}
                                {isQuoteTemplateUnlocked(t.id, activeVendor.planId)
                                  ? '— Unlocked'
                                  : '— Locked (Growth/Enterprise)'}
                              </option>
                            ))}
                          </optgroup>
                        </select>

                        {!isFmtUnlocked && (
                          <div className="flex flex-col gap-2 rounded border border-[#9A7B4F]/40 bg-white p-2.5 text-xs">
                            <p className="text-[#9A7B4F] font-medium">
                              Previewing {selectedFmt.name} (Paywalled). Upgrade to Growth
                              or Enterprise to issue quotes in this format.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSellerTab('plans')}
                                className="rounded bg-[#1C4532] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#153526] cursor-pointer"
                              >
                                Upgrade Plan
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftQuote({
                                    ...draftQuote,
                                    templateId: 'atelier_classic',
                                  })
                                }
                                className="rounded border border-[#E4DDD3] px-2.5 py-1 text-[11px] font-medium text-[#1C1917] cursor-pointer"
                              >
                                Switch to Free Format
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {activeBuilderQuote.revisionNote && (
                    <div className="rounded-md bg-[#B45309]/10 p-3 text-xs text-[#92400E]">
                      <span className="font-semibold">Renter Revision Request:</span>{' '}
                      {activeBuilderQuote.revisionNote}
                    </div>
                  )}

                  {activeBuilderQuote.eventContext.notes && (
                    <p className="text-xs leading-relaxed text-[#6B645C]">
                      <span className="font-semibold text-[#1C1917]">
                        Planner Site Note:
                      </span>{' '}
                      {activeBuilderQuote.eventContext.notes}
                    </p>
                  )}

                  {/* Line Items Editor */}
                  <div className="space-y-3 border-t border-[#E4DDD3] pt-4">
                    <h3 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                      Line-Item Rates & Discounts
                    </h3>
                    {draftItems.map((item, idx) => (
                      <div
                        key={item.productId}
                        className="rounded-md border border-[#F2EFE9] bg-[#FAF8F5] p-3 space-y-2.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-xs font-semibold text-[#1C1917]">
                            {item.productName}
                          </p>
                          <span className="font-mono text-[11px] text-[#6B645C] tabular-nums shrink-0">
                            Catalog {formatCurrency(item.catalogRate)}/d
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <label className="block">
                            <span className="text-[11px] text-[#6B645C]">Qty</span>
                            <input
                              type="number"
                              min={1}
                              value={item.quantity}
                              onChange={(e) =>
                                updateDraftLineItem(idx, {
                                  quantity: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="mt-0.5 w-full rounded border border-[#E4DDD3] bg-white px-2 py-1 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-[11px] text-[#6B645C]">
                              Quoted Rate (KES)
                            </span>
                            <input
                              type="number"
                              min={0}
                              step="50"
                              value={item.quotedRate}
                              onChange={(e) =>
                                updateDraftLineItem(idx, {
                                  quotedRate: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="mt-0.5 w-full rounded border border-[#E4DDD3] bg-white px-2 py-1 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-[11px] text-[#6B645C]">
                              Line Disc. (KES)
                            </span>
                            <input
                              type="number"
                              min={0}
                              step="100"
                              value={item.discountAmount}
                              onChange={(e) =>
                                updateDraftLineItem(idx, {
                                  discountAmount: Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  ),
                                })
                              }
                              className="mt-0.5 w-full rounded border border-[#E4DDD3] bg-white px-2 py-1 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Logistics, Fees & Terms */}
                  <div className="space-y-3 border-t border-[#E4DDD3] pt-4">
                    <h3 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                      Logistics, Fees & Validity
                    </h3>

                    <div className="flex items-center justify-between rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs">
                      <span className="text-[#6B645C]">
                        Ata Service Charge ({draftQuote.ataServiceRate ?? ATA_SERVICE_CHARGE_RATE}% on subtotal)
                      </span>
                      <span className="font-mono font-medium text-[#1C1917] tabular-nums">
                        {formatCurrency(
                          calculateSellerQuoteTotals(draftItems, draftQuote).ataServiceFee
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs text-[#6B645C]">
                          Delivery & Pickup (KES)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="500"
                          value={draftQuote.deliveryFee}
                          onChange={(e) =>
                            setDraftQuote({
                              ...draftQuote,
                              deliveryFee: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs text-[#6B645C]">
                          Setup & Rigging Labor (KES)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="500"
                          value={draftQuote.setupLaborFee}
                          onChange={(e) =>
                            setDraftQuote({
                              ...draftQuote,
                              setupLaborFee: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs text-[#6B645C]">
                          Damage Waiver (%)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={25}
                          step="0.5"
                          value={draftQuote.damageWaiverRate}
                          onChange={(e) =>
                            setDraftQuote({
                              ...draftQuote,
                              damageWaiverRate: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs text-[#6B645C]">VAT Rate (%)</span>
                        <input
                          type="number"
                          min={0}
                          max={25}
                          step="0.5"
                          value={draftQuote.taxRate}
                          onChange={(e) =>
                            setDraftQuote({
                              ...draftQuote,
                              taxRate: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs text-[#6B645C]">
                          Package Discount (KES)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="500"
                          value={draftQuote.extraDiscount}
                          onChange={(e) =>
                            setDraftQuote({
                              ...draftQuote,
                              extraDiscount: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs text-[#6B645C]">
                          Security Deposit (KES)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="1000"
                          value={draftQuote.securityDeposit}
                          onChange={(e) =>
                            setDraftQuote({
                              ...draftQuote,
                              securityDeposit: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="text-xs text-[#6B645C]">Quote Valid Until</span>
                      <input
                        type="date"
                        value={draftQuote.validUntil}
                        onChange={(e) =>
                          setDraftQuote({ ...draftQuote, validUntil: e.target.value })
                        }
                        className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs text-[#6B645C]">
                        Vendor Notes to Client
                      </span>
                      <textarea
                        rows={2}
                        value={draftQuote.sellerNotes}
                        onChange={(e) =>
                          setDraftQuote({ ...draftQuote, sellerNotes: e.target.value })
                        }
                        placeholder="Add rigging notes, delivery window, or complimentary inclusions..."
                        className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs text-[#6B645C]">
                        Deposit & Cancellation Terms
                      </span>
                      <textarea
                        rows={2}
                        value={draftQuote.termsText}
                        onChange={(e) =>
                          setDraftQuote({ ...draftQuote, termsText: e.target.value })
                        }
                        className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                      />
                    </label>
                  </div>

                  {!canApproveQuotes && (
                    <div className="rounded-md border border-[#9A7B4F]/40 bg-[#FAF8F5] p-3 text-xs text-[#6B645C]">
                      <strong className="text-[#1C1917]">{activeMember.name}</strong>{' '}
                      does not have permission to approve or send quotes. Switch
                      operator or update capabilities in Team & Access.
                    </div>
                  )}

                  {/* Builder Actions */}
                  <div className="flex flex-wrap items-center gap-2.5 border-t border-[#E4DDD3] pt-4">
                    <button
                      type="button"
                      disabled={!canApproveQuotes}
                      onClick={() =>
                        saveSellerQuote(
                          activeBuilderQuote.id,
                          draftItems,
                          draftQuote,
                          false
                        )
                      }
                      className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] disabled:opacity-50 cursor-pointer"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Print
                    </button>
                    <button
                      type="button"
                      disabled={!canApproveQuotes}
                      onClick={() =>
                        saveSellerQuote(
                          activeBuilderQuote.id,
                          draftItems,
                          draftQuote,
                          true
                        )
                      }
                      className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Send Final Quote
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Live Synchronized Quotation Preview */}
              <div className="xl:col-span-7">
                <div className="no-print mb-3 flex items-center justify-between text-xs text-[#6B645C]">
                  <span>
                    Live Preview ·{' '}
                    {
                      getQuoteTemplate(
                        draftQuote.templateId ??
                          activeVendor.quoteTemplateId ??
                          'atelier_classic'
                      ).name
                    }
                  </span>
                  <span className="font-mono tabular-nums">
                    Baseline Estimate:{' '}
                    {formatCurrency(activeBuilderQuote.estimateSummary.estimatedTotal)}
                  </span>
                </div>
                <FormalQuoteSheet
                  quote={activeBuilderQuote}
                  vendor={activeVendor}
                  overrideLineItems={draftItems}
                  overrideSellerQuote={draftQuote}
                  overrideTemplateId={
                    draftQuote.templateId ??
                    activeVendor.quoteTemplateId ??
                    'atelier_classic'
                  }
                />
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB: QUOTE FORMATS GALLERY (10 FORMATS: 3 FREE + 7 GROWTH/ENTERPRISE PAYWALL) */}
      {sellerTab === 'formats' && (
        <section className="mt-6 space-y-6">
          <div className="flex flex-col gap-4 rounded-lg border border-[#E4DDD3] bg-white p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-medium text-[#9A7B4F]">
                Quotation Stationery & Brand Presentation
              </p>
              <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#1C1917]">
                10 Quotation Formats · 3 Free, 7 Growth & Enterprise
              </h2>
              <p className="mt-1 text-xs text-[#6B645C]">
                Every format frames your uploaded shop logo—or displays a bespoke
                monogram crest until you upload one in Shop & KYC.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter quotation formats"
              className="inline-flex items-center gap-1 rounded-lg bg-[#F2EFE9] p-1 shrink-0"
            >
              {[
                { id: 'all', label: 'All (10)' },
                { id: 'free', label: 'Free (3)' },
                { id: 'premium', label: 'Premium (7)' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={templateFilter === item.id}
                  onClick={() =>
                    setTemplateFilter(item.id as 'all' | 'free' | 'premium')
                  }
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    templateFilter === item.id
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#6B645C] hover:text-[#1C1917]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
            {/* Left Format Selector List */}
            <div className="space-y-3 xl:col-span-5">
              {filteredTemplates.map((tpl) => {
                const isSelected = previewTemplateId === tpl.id;
                const isActiveDefault =
                  (activeVendor.quoteTemplateId ?? 'atelier_classic') === tpl.id;
                const unlocked = isQuoteTemplateUnlocked(tpl.id, activeVendor.planId);

                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setPreviewTemplateId(tpl.id)}
                    className={`w-full rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#1C4532] bg-white shadow-xs'
                        : 'border-[#E4DDD3] bg-white/80 hover:border-[#1C1917]/40 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {/* Mini Color Swatch */}
                        <div
                          aria-hidden="true"
                          className="mt-0.5 flex h-9 w-9 shrink-0 overflow-hidden rounded border border-[#E4DDD3]"
                        >
                          <span
                            className="h-full w-1/2"
                            style={{ backgroundColor: tpl.palette.headerBg }}
                          />
                          <span
                            className="h-full w-1/4"
                            style={{ backgroundColor: tpl.palette.primary }}
                          />
                          <span
                            className="h-full w-1/4"
                            style={{ backgroundColor: tpl.palette.secondary }}
                          />
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1C1917]">
                            {tpl.name}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6B645C] line-clamp-2">
                            {tpl.tagline}
                          </p>
                          <p className="mt-1.5 text-[11px] text-[#6B645C]">
                            <span>{tpl.tier === 'free' ? 'Free Tier' : 'Growth & Enterprise'}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{tpl.fontLabel}</span>
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {isActiveDefault ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C4532]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Active
                          </span>
                        ) : unlocked ? (
                          <span className="text-xs font-medium text-[#6B645C]">
                            {isSelected ? 'Previewing' : 'Included'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A7B4F]">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Locked
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Live Format Preview & Activation / Paywall Bar */}
            <div className="space-y-4 xl:col-span-7">
              {(() => {
                const selectedTemplate = getQuoteTemplate(previewTemplateId);
                const isUnlocked = isQuoteTemplateUnlocked(
                  previewTemplateId,
                  activeVendor.planId
                );
                const isDefault =
                  (activeVendor.quoteTemplateId ?? 'atelier_classic') ===
                  previewTemplateId;

                return (
                  <>
                    <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs font-medium text-[#9A7B4F]">
                            {selectedTemplate.tier === 'free'
                              ? 'Free Format · Included on all plans'
                              : isUnlocked
                                ? `Premium Format · Unlocked via ${activePlan.name}`
                                : 'Premium Format · Growth & Enterprise Paywall'}
                          </p>
                          <h3 className="mt-0.5 font-editorial text-2xl font-semibold text-[#1C1917]">
                            {selectedTemplate.name}
                          </h3>
                          <p className="mt-1 text-xs text-[#6B645C]">
                            {activeVendor.logoDataUrl
                              ? 'Displaying your uploaded shop logo in the letterhead.'
                              : 'Using styled monogram crest — '}
                            {!activeVendor.logoDataUrl && (
                              <button
                                type="button"
                                onClick={() => setSellerTab('shop_kyc')}
                                className="font-medium text-[#1C4532] underline underline-offset-4 cursor-pointer"
                              >
                                upload custom logo
                              </button>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          {isUnlocked ? (
                            <button
                              type="button"
                              disabled={isDefault || !canEditShopKyc}
                              onClick={() =>
                                updateVendorQuoteTemplate(
                                  activeVendor.id,
                                  previewTemplateId
                                )
                              }
                              className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                                isDefault
                                  ? 'border border-[#1C4532]/30 bg-[#FAF8F5] text-[#1C4532] cursor-default'
                                  : 'bg-[#1C4532] text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer'
                              }`}
                            >
                              {isDefault
                                ? 'Active Shop Format'
                                : 'Set as Shop Default'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={stripeBusy || !canManageBilling}
                              onClick={() => {
                                if (!stripeStatus.configured) {
                                  openStripeSampleCheckout(activeVendor.id, 'growth');
                                  return;
                                }
                                setSellerTab('plans');
                                void startStripeSubscriptionCheckout(
                                  activeVendor.id,
                                  'growth'
                                );
                              }}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                              Unlock on Growth (KES 6,500/mo)
                            </button>
                          )}
                        </div>
                      </div>
                      {((isUnlocked && !isDefault && !canEditShopKyc) ||
                        (!isUnlocked && !canManageBilling)) && (
                        <p className="mt-3 border-t border-[#F2EFE9] pt-2.5 text-xs text-[#6B645C]">
                          {isUnlocked && !canEditShopKyc
                            ? `${activeMember.name} does not have Shop Profile & KYC permission to change the default format.`
                            : `${activeMember.name} does not have Billing & Subscriptions permission to upgrade plans.`}
                        </p>
                      )}
                    </div>

                    <FormalQuoteSheet
                      quote={samplePreviewQuote}
                      vendor={activeVendor}
                      overrideTemplateId={previewTemplateId}
                      showSignatureBlock
                    />
                  </>
                );
              })()}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: INVENTORY MANAGER WITH LIVE AVAILABLE / OUT-ON-SITE UNITS */}
      {sellerTab === 'inventory' && (
        <section className="mt-6 space-y-5">
          {/* Slot Usage & Live Stock Meter */}
          <div className="flex flex-col gap-3 rounded-lg border border-[#E4DDD3] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs">
              <p className="font-semibold text-[#1C1917] tabular-nums">
                {studioStats.activeSkus} of{' '}
                {activePlan.maxActiveProducts ?? 'Unlimited'} active product slots
                used · {studioStats.availableUnits.toLocaleString('en-KE')} available /{' '}
                {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out on site
              </p>
              <p className="mt-0.5 text-[#6B645C]">
                {!canManageInventory
                  ? `Operating as ${activeMember.name} (View-only inventory; Add/Edit products restricted).`
                  : activeVendor.kycStatus !== 'verified'
                    ? 'Verify KYC to publish draft listings to the marketplace.'
                    : atSlotLimit
                      ? 'Slot limit reached. Upgrade your monthly plan or archive an existing item to publish another.'
                      : 'Live available stock updates automatically as equipment is dispatched and returned.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSellerTab('dispatches')}
                className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Dispatches
              </button>
              <button
                type="button"
                onClick={() => setSellerTab('plans')}
                className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage Plan
              </button>
            </div>
          </div>

          {vendorProducts.length === 0 ? (
            <div className="rounded-lg border border-[#E4DDD3] bg-white p-12 text-center">
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                No rental products posted yet
              </h2>
              <p className="mt-2 text-sm text-[#6B645C]">
                Add chairs, tents, tables, or AV packages with your 1-day, weekend, and
                weekly KES rates.
              </p>
              <button
                type="button"
                disabled={!canManageInventory}
                onClick={() => openProductEditor(null)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Post First Product
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {vendorProducts.map((product) => {
                const alloc = getProductStockAllocation(product, dispatches);
                return (
                  <article
                    key={product.id}
                    className="flex flex-col overflow-hidden rounded-lg border border-[#E4DDD3] bg-white"
                  >
                    <div className="aspect-[4/3]">
                      <ProductVisual
                        imageUrl={product.imageUrl}
                        visualPreset={product.visualPreset}
                        name={product.name}
                        category={product.category}
                        dimensions={product.dimensions}
                        className="h-full w-full"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#6B645C]">
                          <span>{product.category}</span>
                          <StatusBadge
                            status={product.isActive ? 'active' : 'pending'}
                            label={product.isActive ? 'Published' : 'Draft / Archived'}
                          />
                        </div>
                        <h3 className="mt-1.5 text-base font-semibold text-[#1C1917]">
                          {product.name}
                        </h3>
                        <p className="mt-1 font-mono text-xs text-[#6B645C] tabular-nums">
                          {formatCurrency(product.dailyRate)}/day ·{' '}
                          {formatCurrency(product.weekendRate)}/wknd ·{' '}
                          {formatCurrency(getWeeklyRate(product))}/wk
                        </p>

                        {/* Live Available vs Out on Site */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#F2EFE9] bg-[#FAF8F5] px-3 py-2 text-[11px] tabular-nums">
                          <StatusBadge
                            status={alloc.availableQty > 0 ? 'available' : 'out_on_site'}
                            label={`${alloc.availableQty} Available`}
                          />
                          <StatusBadge
                            status={alloc.outOnSiteQty > 0 ? 'out_on_site' : 'neutral'}
                            label={`${alloc.outOnSiteQty} Out on Site`}
                          />
                          <span className="text-[#6B645C]">
                            Total: <strong className="font-mono text-[#1C1917]">{alloc.totalQty}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2.5 border-t border-[#F2EFE9] pt-3.5 text-xs">
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            disabled={!canManageInventory}
                            onClick={() =>
                              updateProduct(product.id, { isActive: !product.isActive })
                            }
                            className="font-medium text-[#6B645C] hover:text-[#1C1917] disabled:opacity-40 cursor-pointer"
                          >
                            {product.isActive ? 'Archive' : 'Publish'}
                          </button>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              disabled={!canManageInventory}
                              onClick={() => openProductEditor(product.id)}
                              className="inline-flex items-center gap-1 font-medium text-[#1C1917] hover:text-[#1C4532] disabled:opacity-40 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={!canManageInventory}
                              onClick={() => deleteProduct(product.id)}
                              className="inline-flex items-center gap-1 font-medium text-[#6B645C] hover:text-[#991B1B] disabled:opacity-40 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </div>

                        {canManageDispatches && (
                          <button
                            type="button"
                            onClick={() => openLogRentalForProduct(product.id)}
                            className="w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] py-1.5 text-[11px] font-medium text-[#1C4532] hover:border-[#1C4532] cursor-pointer"
                          >
                            Log Rental Out →
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: DISPATCHES & RENTALS OUT */}
      {sellerTab === 'dispatches' && (
        <SellerDispatchTab
          activeVendor={activeVendor}
          vendorProducts={vendorProducts}
          canManageDispatches={canManageDispatches}
        />
      )}

      {/* TAB: ALERTS & REMINDERS */}
      {sellerTab === 'alerts' && (
        <SellerAlertsTab
          activeVendor={activeVendor}
          canManageDispatches={canManageDispatches}
          onJumpToDispatches={() => setSellerTab('dispatches')}
        />
      )}

      {/* TAB: TEAM & ACCESS */}
      {sellerTab === 'team' && (
        <SellerTeamTab
          activeVendor={activeVendor}
          canManageTeam={canManageTeam}
        />
      )}

      {/* TAB 4: PLANS & BILLING (STRIPE SUBSCRIPTIONS + ATA WALLET + LEDGER) */}
      {sellerTab === 'plans' && (
        <section className="mt-6 space-y-7">
          {!canManageBilling && (
            <div className="rounded-lg border border-[#9A7B4F]/40 bg-white px-5 py-3.5 text-xs text-[#6B645C]">
              <strong className="text-[#1C1917]">{activeMember.name}</strong> has
              view-only billing access. Topping up the Ata Wallet or changing Stripe
              subscription tiers requires the{' '}
              <strong className="text-[#1C1917]">Billing & Subscriptions</strong>{' '}
              capability.
            </div>
          )}

          {/* Stripe Subscription Checkout Status & Pending Session */}
          <div className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A7B4F]">
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  Stripe Monthly Subscriptions
                </p>
                <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#1C1917]">
                  {stripeStatus.configured
                    ? `Stripe Billing Connected (${stripeStatus.mode === 'live' ? 'Live Mode' : 'Test Mode'})`
                    : 'Sample Card Checkout Ready (Visa · Mastercard · Amex)'}
                </h2>
                <p className="mt-1 text-xs text-[#6B645C]">
                  {stripeStatus.configured
                    ? 'Growth (KES 6,500/mo) and Enterprise (KES 15,000/mo) subscriptions bill monthly in KES via Stripe Checkout and unlock all 7 premium quotation formats.'
                    : 'Test Growth (KES 6,500/mo) and Enterprise (KES 15,000/mo) subscriptions right now using Visa, Mastercard, or Amex sample cards to unlock all 7 premium quotation formats. Live Stripe Checkout activates automatically once STRIPE_SECRET_KEY is added in Settings -> Secrets.'}
                </p>
              </div>

              {activeVendor.stripeSubscriptionId && (
                <div className="shrink-0 text-left sm:text-right text-xs">
                  <p className="font-semibold text-[#1C4532]">
                    {activeVendor.stripeSubscriptionStatus === 'canceling'
                      ? 'Cancels at period end'
                      : activeVendor.stripeSubscriptionId.startsWith('sub_sample_')
                        ? 'Active Sample Stripe Subscription'
                        : 'Active Stripe Subscription'}
                  </p>
                  {activeVendor.stripeCardBrand && activeVendor.stripeCardLast4 && (
                    <p className="mt-0.5 font-mono text-[11px] font-medium text-[#1C1917] tabular-nums">
                      {activeVendor.stripeCardBrand} •••• {activeVendor.stripeCardLast4}
                    </p>
                  )}
                  <p className="mt-0.5 font-mono text-[11px] text-[#6B645C]">
                    {activeVendor.stripeSubscriptionId}
                  </p>
                  {activeVendor.stripeSubscriptionStatus !== 'canceling' && (
                    <button
                      type="button"
                      disabled={stripeBusy || !canManageBilling}
                      onClick={() => cancelVendorStripeSubscription(activeVendor.id)}
                      className="mt-2 rounded border border-[#E4DDD3] px-2.5 py-1 text-[11px] font-medium text-[#991B1B] hover:border-[#991B1B] disabled:opacity-50 cursor-pointer"
                    >
                      Cancel at Period End
                    </button>
                  )}
                </div>
              )}
            </div>

            {pendingStripeCheckout &&
              pendingStripeCheckout.vendorId === activeVendor.id && (
                <div className="flex flex-col gap-3 rounded-md border border-[#1C4532]/30 bg-[#FAF8F5] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs">
                    <p className="font-semibold text-[#1C4532]">
                      Stripe Checkout Session Ready for{' '}
                      {getListingPlan(pendingStripeCheckout.planId).name}
                    </p>
                    <p className="mt-0.5 text-[#6B645C]">
                      Complete payment in Stripe Checkout, then click Verify & Activate if
                      you opened Checkout in a new tab.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={pendingStripeCheckout.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] whitespace-nowrap"
                    >
                      Continue to Stripe Checkout
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      disabled={stripeBusy}
                      onClick={() =>
                        void verifyAndApplyStripeSession(pendingStripeCheckout.sessionId)
                      }
                      className="rounded-md border border-[#1C4532] bg-white px-3.5 py-2 text-xs font-medium text-[#1C4532] hover:bg-[#1C4532]/5 whitespace-nowrap cursor-pointer"
                    >
                      Verify & Activate
                    </button>
                    <button
                      type="button"
                      onClick={clearPendingStripeCheckout}
                      className="rounded-md border border-[#E4DDD3] bg-white px-3 py-2 text-xs font-medium text-[#6B645C] hover:text-[#1C1917] cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}
          </div>

          {/* Ata Wallet Balance & Instant Top-Up */}
          <div className="flex flex-col gap-5 rounded-lg border border-[#E4DDD3] bg-white p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-medium text-[#9A7B4F]">
                Ata Wallet & RFQ Lead Credits
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold text-[#1C1917] tabular-nums">
                {formatCurrency(activeVendor.walletBalance)}
              </p>
              <p className="mt-1 text-xs text-[#6B645C]">
                Current unlock fee: {formatCurrency(activePlan.rfqUnlockFeeKes)} per
                RFQ on {activePlan.name} · 1% Ata service fee on confirmed quotes
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {[2500, 5000, 10000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={!canManageBilling}
                  onClick={() => topUpVendorWallet(activeVendor.id, amt)}
                  className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 font-mono text-xs font-medium text-[#1C1917] hover:border-[#1C4532] hover:text-[#1C4532] disabled:opacity-50 tabular-nums cursor-pointer"
                >
                  + {formatCurrency(amt)}
                </button>
              ))}
            </div>
          </div>

          {/* Monthly Listing Plan Cards */}
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Monthly Listing Tiers (KES)
            </h2>
            <p className="mt-1 text-xs text-[#6B645C]">
              Subscribe monthly via Stripe to unlock higher product limits, lower RFQ
              unlock costs, and all 7 premium quotation formats.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
              {LISTING_PLANS.map((plan) => {
                const isCurrent = activeVendor.planId === plan.id;
                const isPaidTier = plan.id === 'growth' || plan.id === 'enterprise';
                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col justify-between rounded-lg border p-6 ${
                      isCurrent
                        ? 'border-[#1C4532] bg-white'
                        : 'border-[#E4DDD3] bg-white'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-medium text-[#9A7B4F]">
                        {plan.audience}
                      </p>
                      <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#1C1917]">
                        {plan.name}
                      </h3>
                      <p className="mt-3 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
                        {formatCurrency(plan.monthlyPriceKes)}
                        <span className="text-xs font-normal text-[#6B645C]">
                          {' '}
                          / month
                        </span>
                      </p>

                      <dl className="mt-4 space-y-2 border-t border-[#F2EFE9] pt-4 text-xs">
                        <div className="flex justify-between">
                          <dt className="text-[#6B645C]">Active Product Limit</dt>
                          <dd className="font-mono font-medium text-[#1C1917] tabular-nums">
                            {plan.maxActiveProducts ?? 'Unlimited'}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-[#6B645C]">Per-RFQ Unlock Fee</dt>
                          <dd className="font-mono font-medium text-[#1C4532] tabular-nums">
                            {formatCurrency(plan.rfqUnlockFeeKes)}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-[#6B645C]">Ata Quotation Fee</dt>
                          <dd className="font-mono font-medium text-[#1C1917] tabular-nums">
                            1%
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-[#6B645C]">Quotation Formats</dt>
                          <dd className="font-medium text-[#1C1917] tabular-nums">
                            {plan.id === 'starter'
                              ? '3 Free Formats'
                              : 'All 10 Formats (7 Premium)'}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-6 space-y-2">
                      {isPaidTier ? (
                        <>
                          <button
                            type="button"
                            disabled={
                              stripeBusy ||
                              !canManageBilling ||
                              (isCurrent && Boolean(activeVendor.stripeSubscriptionId))
                            }
                            onClick={() =>
                              void startStripeSubscriptionCheckout(
                                activeVendor.id,
                                plan.id as 'growth' | 'enterprise'
                              )
                            }
                            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium transition-colors ${
                              isCurrent && activeVendor.stripeSubscriptionId
                                ? 'border border-[#1C4532]/30 bg-[#FAF8F5] text-[#1C4532] cursor-default'
                                : 'bg-[#1C4532] text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer'
                            }`}
                          >
                            <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                            {isCurrent && activeVendor.stripeSubscriptionId
                              ? activeVendor.stripeCardBrand &&
                                activeVendor.stripeCardLast4
                                ? `Active (${activeVendor.stripeCardBrand} •••• ${activeVendor.stripeCardLast4})`
                                : 'Active via Stripe'
                              : !stripeStatus.configured
                                ? 'Pay with Sample Card (Visa / MC)'
                                : isCurrent
                                  ? `Link Stripe (${formatCurrency(plan.monthlyPriceKes)}/mo)`
                                  : 'Subscribe via Stripe'}
                          </button>

                          {stripeStatus.configured &&
                            !(isCurrent && activeVendor.stripeSubscriptionId) && (
                              <button
                                type="button"
                                disabled={!canManageBilling}
                                onClick={() =>
                                  openStripeSampleCheckout(
                                    activeVendor.id,
                                    plan.id as 'growth' | 'enterprise'
                                  )
                                }
                                className="w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] disabled:opacity-50 cursor-pointer"
                              >
                                Test Sample Card (Visa / Mastercard)
                              </button>
                            )}

                          {!isCurrent && (
                            <button
                              type="button"
                              disabled={!canManageBilling}
                              onClick={() => switchVendorPlan(activeVendor.id, plan.id)}
                              className="w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] disabled:opacity-50 cursor-pointer"
                            >
                              Or switch with Ata Wallet
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isCurrent || !canManageBilling}
                          onClick={() => switchVendorPlan(activeVendor.id, plan.id)}
                          className={`w-full rounded-md px-4 py-2 text-xs font-medium transition-colors ${
                            isCurrent
                              ? 'border border-[#1C4532]/30 bg-[#FAF8F5] text-[#1C1917] cursor-default'
                              : 'border border-[#E4DDD3] bg-[#FAF8F5] text-[#1C1917] hover:border-[#1C4532] disabled:opacity-50 cursor-pointer'
                          }`}
                        >
                          {isCurrent ? 'Current Active Plan' : `Switch to ${plan.name}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Billing Ledger */}
          <div className="rounded-lg border border-[#E4DDD3] bg-white overflow-hidden">
            <div className="border-b border-[#E4DDD3] bg-[#FAF8F5] px-5 py-3.5">
              <h3 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                Billing & RFQ Unlock Ledger
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E4DDD3] text-[#6B645C]">
                    <th className="py-2.5 px-5 font-medium">Reference</th>
                    <th className="py-2.5 px-4 font-medium">Date</th>
                    <th className="py-2.5 px-4 font-medium">Description</th>
                    <th className="py-2.5 px-5 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFE9]">
                  {activeVendor.billingTransactions.map((txn) => (
                    <tr key={txn.id}>
                      <td className="py-3 px-5 font-mono text-[#6B645C] tabular-nums">
                        {txn.id}
                      </td>
                      <td className="py-3 px-4 text-[#6B645C] tabular-nums">
                        {formatDateShort(txn.date)}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#1C1917]">
                        {txn.description}
                      </td>
                      <td
                        className={`py-3 px-5 text-right font-mono font-semibold tabular-nums ${
                          txn.amountKes >= 0 ? 'text-[#1C4532]' : 'text-[#1C1917]'
                        }`}
                      >
                        {txn.amountKes >= 0
                          ? `+${formatCurrency(txn.amountKes)}`
                          : `-${formatCurrency(Math.abs(txn.amountKes))}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: SHOP PROFILE, KYC & TERMS */}
      {sellerTab === 'shop_kyc' && (
        <form onSubmit={handleSaveShopSettings} className="mt-6 space-y-6">
          {/* KYC Verification Status Header */}
          <div className="flex flex-col gap-4 rounded-lg border border-[#E4DDD3] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#9A7B4F]">
                Business Verification Status
              </p>
              <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#1C1917]">
                {activeVendor.kycStatus === 'verified'
                  ? 'Verified Nairobi Rental Partner'
                  : 'Pending KYC Approval'}
              </h2>
              <p className="mt-1 text-xs text-[#6B645C]">
                CR12: {kycForm.registrationNumber} · KRA PIN: {kycForm.kraPin} ·
                Documents: {kycForm.documentNames.join(', ') || 'Submitted'}
              </p>
            </div>
            {activeVendor.kycStatus === 'pending' && (
              <button
                type="button"
                disabled={!canEditShopKyc}
                onClick={() => approveDemoKyc(activeVendor.id)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Approve Demo KYC
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Shop Identity & Protected Contacts */}
            <div className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-4">
              <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
                Shop Identity & Quote Defaults
              </h3>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2 rounded-md border border-dashed border-[#E4DDD3] bg-[#FAF8F5] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {shopLogoDataUrl ? (
                        <img
                          src={shopLogoDataUrl}
                          alt={`${shopName} logo`}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 rounded border border-[#E4DDD3] bg-white object-contain p-1 shrink-0"
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#E4DDD3] bg-white font-editorial text-base font-semibold text-[#6B645C]"
                        >
                          {(shopName || 'AP').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-semibold text-[#1C1917]">
                          Shop Logo (Storefront & PDF Quotations)
                        </p>
                        <p className="text-[11px] text-[#6B645C]">
                          Upload an image file from your device.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-md border border-[#E4DDD3] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] cursor-pointer">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        {shopLogoDataUrl ? 'Replace Logo' : 'Upload Logo'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleShopLogoUpload}
                          className="hidden"
                        />
                      </label>
                      {shopLogoDataUrl && (
                        <button
                          type="button"
                          onClick={() => setShopLogoDataUrl(undefined)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E4DDD3] bg-white px-2.5 py-1.5 text-xs text-[#6B645C] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <label className="block sm:col-span-2">
                  <span className="text-xs text-[#6B645C]">Shop Name</span>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">City / District</span>
                  <input
                    type="text"
                    value={shopCity}
                    onChange={(e) => setShopCity(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">
                    Default Delivery (KES)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={shopDeliveryFee}
                    onChange={(e) =>
                      setShopDeliveryFee(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs text-[#6B645C]">Specialty</span>
                  <input
                    type="text"
                    value={shopSpecialty}
                    onChange={(e) => setShopSpecialty(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">
                    Protected Email (Released on Booking)
                  </span>
                  <input
                    type="email"
                    value={shopEmail}
                    onChange={(e) => setShopEmail(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">
                    Protected Phone (Released on Booking)
                  </span>
                  <input
                    type="tel"
                    value={shopPhone}
                    onChange={(e) => setShopPhone(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">Default VAT (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    value={shopTaxRate}
                    onChange={(e) =>
                      setShopTaxRate(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">
                    Quote Validity (Days)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={shopValidityDays}
                    onChange={(e) =>
                      setShopValidityDays(Math.max(1, Number(e.target.value) || 14))
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {/* KYC Registration Details */}
            <div className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-4">
              <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
                Business KYC & Settlement Account
              </h3>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs text-[#6B645C]">Legal Entity Name</span>
                  <input
                    type="text"
                    value={kycForm.legalName}
                    onChange={(e) =>
                      setKycForm({ ...kycForm, legalName: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">
                    CR12 / Registration No.
                  </span>
                  <input
                    type="text"
                    value={kycForm.registrationNumber}
                    onChange={(e) =>
                      setKycForm({ ...kycForm, registrationNumber: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">KRA PIN</span>
                  <input
                    type="text"
                    value={kycForm.kraPin}
                    onChange={(e) =>
                      setKycForm({ ...kycForm, kraPin: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm uppercase text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">County Permit Ref</span>
                  <input
                    type="text"
                    value={kycForm.countyPermitNumber}
                    onChange={(e) =>
                      setKycForm({ ...kycForm, countyPermitNumber: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">Director Name</span>
                  <input
                    type="text"
                    value={kycForm.directorName}
                    onChange={(e) =>
                      setKycForm({ ...kycForm, directorName: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">Director ID No.</span>
                  <input
                    type="text"
                    value={kycForm.directorNationalId}
                    onChange={(e) =>
                      setKycForm({ ...kycForm, directorNationalId: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[#6B645C]">Payout Method</span>
                  <select
                    value={kycForm.payoutMethod}
                    onChange={(e) =>
                      setKycForm({
                        ...kycForm,
                        payoutMethod: e.target.value as
                          | 'M-Pesa Paybill / Till'
                          | 'Bank Transfer',
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  >
                    <option value="M-Pesa Paybill / Till">M-Pesa Paybill / Till</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs text-[#6B645C]">Payout Account</span>
                  <input
                    type="text"
                    value={kycForm.payoutAccount}
                    onChange={(e) =>
                      setKycForm({ ...kycForm, payoutAccount: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Shop Terms & Conditions */}
          <div className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-4">
            <h3 className="font-editorial text-xl font-semibold text-[#1C1917]">
              Shop Terms & Conditions
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-xs text-[#6B645C]">
                  Deposit & Payment Terms
                </span>
                <textarea
                  rows={2}
                  value={termsForm.paymentTerms}
                  onChange={(e) =>
                    setTermsForm({ ...termsForm, paymentTerms: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs leading-relaxed text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs text-[#6B645C]">
                  Cancellation & Rescheduling Policy
                </span>
                <textarea
                  rows={2}
                  value={termsForm.cancellationPolicy}
                  onChange={(e) =>
                    setTermsForm({
                      ...termsForm,
                      cancellationPolicy: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs leading-relaxed text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs text-[#6B645C]">Damage & Loss Policy</span>
                <textarea
                  rows={2}
                  value={termsForm.damagePolicy}
                  onChange={(e) =>
                    setTermsForm({ ...termsForm, damagePolicy: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs leading-relaxed text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs text-[#6B645C]">
                  Annual / Multi-Day Rate Policy
                </span>
                <textarea
                  rows={2}
                  value={termsForm.annualRatePolicy}
                  onChange={(e) =>
                    setTermsForm({ ...termsForm, annualRatePolicy: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs leading-relaxed text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#E4DDD3] pt-4">
              {!canEditShopKyc ? (
                <span className="text-xs text-[#991B1B]">
                  {activeMember.name} does not have Shop Profile & KYC edit permission.
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={!canEditShopKyc}
                className="rounded-md bg-[#1C4532] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 cursor-pointer"
              >
                Save Shop, KYC & Terms
              </button>
            </div>
          </div>
        </form>
      )}

    </div>
  );
};
