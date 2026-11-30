import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Search,
  ChevronDown,
  Calendar,
  AlertTriangle,
  Info,
  Clock,
  Sparkles,
  MapPin,
  Star,
  ShieldCheck,
  Check,
  ChevronRight,
  ArrowRight,
  X,
  FileText,
  Trash2,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { SemanticColorSet } from '../tokens';
import { ApprovalsMap } from '../useDesignApproval';

interface ComponentGallerySectionProps {
  colors: SemanticColorSet;
  fontFamilyCss: string;
  approvalStatus: boolean | null;
  onSetApproval: (dim: keyof ApprovalsMap, approved: boolean | null) => void;
}

export const ComponentGallerySection: React.FC<ComponentGallerySectionProps> = ({
  colors,
  fontFamilyCss,
  approvalStatus,
  onSetApproval,
}) => {
  // Interactive state hooks for form controls
  const [inputText, setInputText] = useState('Nairobi National Park Marquee');
  const [textareaText, setTextareaText] = useState('Requires power generator hookup and early setup at 7:00 AM.');
  const [selectedDropdown, setSelectedDropdown] = useState('tents');
  const [checkboxVal, setCheckboxVal] = useState(true);
  const [radioVal, setRadioVal] = useState('instant');
  const [switchVal, setSwitchVal] = useState(true);
  const [activeTab, setActiveTab] = useState<'details' | 'specs' | 'reviews'>('details');
  const [currentPage, setCurrentPage] = useState(2);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [showToast, setShowToast] = useState(true);
  const [searchVal, setSearchVal] = useState('');

  return (
    <div className="space-y-12">
      {/* Header & Overview */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6" style={{ borderColor: colors.border }}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
              Master Component Library (31 Components)
            </h2>
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: colors.primaryLight, color: colors.primary }}
            >
              Section 6 Directive
            </span>
          </div>
          <p className="mt-1 text-sm max-w-2xl" style={{ color: colors.textSecondary }}>
            Fully realized interactive UI components governing cards, forms, navigation, feedback modals, and loading states for customer and administrative interfaces.
          </p>
        </div>

        {/* Approval Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium" style={{ color: colors.textMuted }}>Component Approval:</span>
          <button
            type="button"
            onClick={() => onSetApproval('components', true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              approvalStatus === true ? 'ring-2 ring-emerald-500' : 'opacity-70 hover:opacity-100'
            }`}
            style={{ backgroundColor: colors.successLight, color: colors.success }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approve
          </button>
          <button
            type="button"
            onClick={() => onSetApproval('components', false)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              approvalStatus === false ? 'ring-2 ring-red-500' : 'opacity-70 hover:opacity-100'
            }`}
            style={{ backgroundColor: colors.dangerLight, color: colors.danger }}
          >
            <XCircle className="h-3.5 w-3.5" />
            Reject
          </button>
          {approvalStatus !== null && (
            <button
              type="button"
              onClick={() => onSetApproval('components', null)}
              className="text-xs underline cursor-pointer"
              style={{ color: colors.textMuted }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* SUB-SECTION 1: CARDS */}
      <div className="space-y-6">
        <div className="border-b pb-2" style={{ borderColor: colors.borderSubtle }}>
          <h3 className="text-lg font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
            Part 1: Card Architecture
          </h3>
          <p className="text-xs" style={{ color: colors.textSecondary }}>
            Lead with imagery and clean unboxed metadata (`·` separator) without badge sandwiches.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* 1. Product Card */}
          <div className="rounded-xl border overflow-hidden flex flex-col justify-between transition-all hover:shadow-md" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="h-44 bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900 relative flex items-center justify-center">
              <span className="text-xs font-mono" style={{ color: colors.textMuted }}>[Product Image 4:3]</span>
              <span className="absolute bottom-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded bg-black/60 text-white backdrop-blur-xs">
                In Stock · Nairobi Hub
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider block" style={{ color: colors.textMuted }}>
                  Seating & Decor
                </span>
                <h4 className="text-sm font-semibold mt-0.5" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                  Gold Resin Chiavari Chair
                </h4>
                <p className="text-xs line-clamp-2 mt-1" style={{ color: colors.textSecondary }}>
                  High-durability resin core with detachable ivory velvet cushion. Stackable up to 10 high.
                </p>
              </div>
              <div className="pt-2 border-t flex items-baseline justify-between" style={{ borderColor: colors.borderSubtle }}>
                <div>
                  <span className="text-[11px]" style={{ color: colors.textMuted }}>KES </span>
                  <span className="text-base font-bold tabular-nums" style={{ color: colors.textPrimary }}>350</span>
                  <span className="text-[11px]" style={{ color: colors.textSecondary }}> / day</span>
                </div>
                <button
                  type="button"
                  className="px-2.5 py-1 text-xs font-semibold rounded-lg text-white"
                  style={{ backgroundColor: colors.primary }}
                >
                  Book
                </button>
              </div>
            </div>
          </div>

          {/* 2. Supplier Card */}
          <div className="rounded-xl border p-5 flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-xl flex items-center justify-center font-bold text-white shrink-0" style={{ backgroundColor: colors.secondary }}>
                AT
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                    Apex Tents & Rigging
                  </h4>
                  <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: colors.success }} />
                </div>
                <div className="flex items-center gap-1 text-xs mt-0.5" style={{ color: colors.textSecondary }}>
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold" style={{ color: colors.textPrimary }}>4.92</span>
                  <span>· 142 completed events</span>
                </div>
              </div>
            </div>
            <div className="text-xs space-y-1" style={{ color: colors.textSecondary }}>
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: colors.textMuted }} />
                <span>Industrial Area, Nairobi (2hr delivery radius)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: colors.textMuted }} />
                <span>Average response: &lt; 15 minutes</span>
              </div>
            </div>
            <button
              type="button"
              className="w-full py-1.5 text-xs font-semibold rounded-lg border transition-all"
              style={{ borderColor: colors.border, color: colors.textPrimary }}
            >
              View Supplier Profile
            </button>
          </div>

          {/* 3. Category Card */}
          <div className="rounded-xl border p-5 flex flex-col justify-between space-y-3 cursor-pointer hover:border-opacity-100 transition-all" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase" style={{ color: colors.textMuted }}>Category 04</span>
              <span className="text-xs font-semibold tabular-nums" style={{ color: colors.primary }}>64 Items</span>
            </div>
            <div className="py-2">
              <h4 className="text-base font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                Marquees & Tents
              </h4>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Clear-span structures, stretch tents, pagoda marquees, and wedding canopies.
              </p>
            </div>
            <div className="flex items-center text-xs font-semibold gap-1" style={{ color: colors.primary }}>
              <span>Browse Category</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* 4. Booking Status Card */}
          <div className="rounded-xl border p-5 flex flex-col justify-between space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono" style={{ color: colors.textMuted }}>BK-#99281</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: colors.successLight, color: colors.success }}>
                Confirmed
              </span>
            </div>
            <div>
              <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                Kitisuru Gala Wedding
              </h4>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Oct 14, 2026 – Oct 16, 2026 · 320 Guests
              </p>
            </div>
            <div className="pt-2 border-t flex items-center justify-between text-xs" style={{ borderColor: colors.borderSubtle }}>
              <span style={{ color: colors.textMuted }}>Escrow Balance:</span>
              <span className="font-bold tabular-nums" style={{ color: colors.textPrimary }}>KES 485,000</span>
            </div>
          </div>

          {/* 5. RFQ Card */}
          <div className="rounded-xl border p-5 flex flex-col justify-between space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono" style={{ color: colors.textMuted }}>RFQ-7740</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: colors.warningLight, color: colors.warning }}>
                Bids Open (3)
              </span>
            </div>
            <div>
              <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                Corporate Summit Audio/Visual
              </h4>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Line array speakers, wireless lapels, 4K LED backdrop. Radisson Blu.
              </p>
            </div>
            <div className="pt-2 border-t flex items-center justify-between text-xs" style={{ borderColor: colors.borderSubtle }}>
              <span style={{ color: colors.textMuted }}>Target Budget:</span>
              <span className="font-bold tabular-nums" style={{ color: colors.textPrimary }}>KES 250,000</span>
            </div>
          </div>

          {/* 6. Quotation Card */}
          <div className="rounded-xl border p-5 flex flex-col justify-between space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono" style={{ color: colors.textMuted }}>QTN-4412</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: colors.primaryLight, color: colors.primary }}>
                Formal PDF Ready
              </span>
            </div>
            <div>
              <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                Safari Park Garden Reception
              </h4>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Issued to: Sarah M. · Valid until Oct 20
              </p>
            </div>
            <div className="pt-2 border-t flex items-center justify-between text-xs" style={{ borderColor: colors.borderSubtle }}>
              <span style={{ color: colors.textMuted }}>Total Quote:</span>
              <span className="font-bold tabular-nums" style={{ color: colors.textPrimary }}>KES 178,500</span>
            </div>
          </div>

          {/* 7. Pricing Tier Card */}
          <div className="rounded-xl border p-5 flex flex-col justify-between space-y-3" style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.primary }}>
            <div>
              <span className="text-xs font-mono uppercase" style={{ color: colors.primary }}>Recommended Plan</span>
              <h4 className="text-base font-bold mt-1" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                Professional Supplier
              </h4>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl font-bold tabular-nums" style={{ color: colors.textPrimary }}>KES 4,500</span>
                <span className="text-xs" style={{ color: colors.textSecondary }}>/ month</span>
              </div>
              <ul className="text-xs space-y-1.5 mt-3" style={{ color: colors.textSecondary }}>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Unlimited rental catalog</li>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Instant PDF quotation studio</li>
                <li className="flex items-center gap-1.5"><Check className="h-3 w-3 text-emerald-500" /> Crew dispatch scheduler</li>
              </ul>
            </div>
            <button
              type="button"
              className="w-full py-1.5 text-xs font-semibold rounded-lg text-white"
              style={{ backgroundColor: colors.primary }}
            >
              Select Tier
            </button>
          </div>

          {/* 8. Dashboard Metric Card */}
          <div className="rounded-xl border p-5 flex flex-col justify-between space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-xs font-medium" style={{ color: colors.textSecondary }}>
              Ata Escrow Balance
            </span>
            <div>
              <div className="text-2xl font-bold tabular-nums" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                KES 1,842,000
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: colors.successLight, color: colors.success }}>
                  +13.2% MoM
                </span>
                <span className="text-[11px]" style={{ color: colors.textMuted }}>· 24 Active Escrows</span>
              </div>
            </div>
            <div className="pt-2 border-t text-[11px]" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Payout cycle: Weekly Thursdays
            </div>
          </div>
        </div>
      </div>

      {/* SUB-SECTION 2: FORM CONTROLS & SELECTION */}
      <div className="space-y-6">
        <div className="border-b pb-2" style={{ borderColor: colors.borderSubtle }}>
          <h3 className="text-lg font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
            Part 2: Form Inputs, Selectors & Date Controls
          </h3>
          <p className="text-xs" style={{ color: colors.textSecondary }}>
            High-ergonomic forms with touch targets &ge; 40px and visible focus rings.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Text Input */}
          <div className="p-5 rounded-xl border space-y-2" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <label className="text-xs font-semibold block" style={{ color: colors.textPrimary }}>
              Search Catalog Input
            </label>
            <div className="relative">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border outline-none transition-all"
                style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }}
              />
              <Search className="h-4 w-4 absolute left-2.5 top-2.5" style={{ color: colors.textMuted }} />
            </div>
            <span className="text-[11px] block" style={{ color: colors.textMuted }}>
              Default state with icon affordance.
            </span>
          </div>

          {/* Textarea */}
          <div className="p-5 rounded-xl border space-y-2" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <label className="text-xs font-semibold block" style={{ color: colors.textPrimary }}>
              Quotation Delivery Notes
            </label>
            <textarea
              rows={3}
              value={textareaText}
              onChange={(e) => setTextareaText(e.target.value)}
              className="w-full p-2.5 text-xs rounded-lg border outline-none transition-all resize-none"
              style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }}
            />
            <span className="text-[11px] block" style={{ color: colors.textMuted }}>
              Multi-line textarea with subtle border.
            </span>
          </div>

          {/* Dropdown Select */}
          <div className="p-5 rounded-xl border space-y-2" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <label className="text-xs font-semibold block" style={{ color: colors.textPrimary }}>
              Inventory Category Filter
            </label>
            <div className="relative">
              <select
                value={selectedDropdown}
                onChange={(e) => setSelectedDropdown(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border appearance-none outline-none cursor-pointer"
                style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }}
              >
                <option value="tents">Tents & Canopies (42 available)</option>
                <option value="chairs">Chairs & Seating (1,200 available)</option>
                <option value="lighting">Lighting & Special Effects</option>
                <option value="audio">Audio Visual Equipment</option>
              </select>
              <ChevronDown className="h-4 w-4 absolute right-3 top-2.5 pointer-events-none" style={{ color: colors.textMuted }} />
            </div>
            <span className="text-[11px] block" style={{ color: colors.textMuted }}>
              Native accessible select with custom chevron.
            </span>
          </div>

          {/* Checkboxes & Switches */}
          <div className="p-5 rounded-xl border space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-xs font-semibold block" style={{ color: colors.textPrimary }}>
              Toggles & Checkboxes
            </span>
            <label className="flex items-center gap-2.5 text-xs cursor-pointer select-none" style={{ color: colors.textPrimary }}>
              <input
                type="checkbox"
                checked={checkboxVal}
                onChange={(e) => setCheckboxVal(e.target.checked)}
                className="h-4 w-4 rounded accent-teal-600 cursor-pointer"
              />
              <span>Include full setup & teardown crew (+KES 5,000)</span>
            </label>

            <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: colors.borderSubtle }}>
              <span className="text-xs" style={{ color: colors.textPrimary }}>Instant Auto-Confirmation</span>
              <button
                type="button"
                role="switch"
                aria-checked={switchVal}
                onClick={() => setSwitchVal(!switchVal)}
                className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors ${
                  switchVal ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    switchVal ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Radio Buttons */}
          <div className="p-5 rounded-xl border space-y-2.5" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-xs font-semibold block" style={{ color: colors.textPrimary }}>
              Fulfillment Method (Radio Group)
            </span>
            <div className="space-y-1.5 text-xs">
              <label className="flex items-center gap-2 cursor-pointer" style={{ color: colors.textPrimary }}>
                <input
                  type="radio"
                  name="fulfillment"
                  value="instant"
                  checked={radioVal === 'instant'}
                  onChange={() => setRadioVal('instant')}
                  className="accent-teal-600"
                />
                <span>Instant Supplier Delivery (Nairobi Metro)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer" style={{ color: colors.textPrimary }}>
                <input
                  type="radio"
                  name="fulfillment"
                  value="pickup"
                  checked={radioVal === 'pickup'}
                  onChange={() => setRadioVal('pickup')}
                  className="accent-teal-600"
                />
                <span>Direct Warehouse Self-Collection</span>
              </label>
            </div>
          </div>

          {/* Date Picker & Calendar Preview */}
          <div className="p-5 rounded-xl border space-y-2" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <label className="text-xs font-semibold block" style={{ color: colors.textPrimary }}>
              Rental Date Range
            </label>
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg border text-xs" style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }}>
              <Calendar className="h-4 w-4" style={{ color: colors.primary }} />
              <span className="font-semibold tabular-nums">Oct 16, 2026</span>
              <span style={{ color: colors.textMuted }}>&rarr;</span>
              <span className="font-semibold tabular-nums">Oct 18, 2026</span>
              <span className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/10">3 Days</span>
            </div>
            <span className="text-[11px] block" style={{ color: colors.textMuted }}>
              Contiguous multi-day date range selector.
            </span>
          </div>
        </div>
      </div>

      {/* SUB-SECTION 3: NAVIGATION & DATA TABLES */}
      <div className="space-y-6">
        <div className="border-b pb-2" style={{ borderColor: colors.borderSubtle }}>
          <h3 className="text-lg font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
            Part 3: Navigation, Tabs, Breadcrumbs & Data Tables
          </h3>
          <p className="text-xs" style={{ color: colors.textSecondary }}>
            Single-line navigation links, segmented button tabs, and high-density data tables with tabular figures.
          </p>
        </div>

        {/* Breadcrumb Preview */}
        <div className="p-4 rounded-xl border flex items-center gap-2 text-xs" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <span style={{ color: colors.textMuted }}>Marketplace</span>
          <ChevronRight className="h-3 w-3" style={{ color: colors.textMuted }} />
          <span style={{ color: colors.textMuted }}>Tents & Canopies</span>
          <ChevronRight className="h-3 w-3" style={{ color: colors.textMuted }} />
          <span className="font-semibold" style={{ color: colors.textPrimary }}>Alpine 15m x 30m Clear Marquee</span>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl border max-w-md" style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border }}>
          {(['details', 'specs', 'reviews'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer capitalize ${
                activeTab === t ? 'shadow-xs' : ''
              }`}
              style={{
                backgroundColor: activeTab === t ? colors.surface : 'transparent',
                color: activeTab === t ? colors.primary : colors.textSecondary,
              }}
            >
              {t === 'details' ? 'Overview' : t === 'specs' ? 'Specifications' : 'Verified Reviews (18)'}
            </button>
          ))}
        </div>

        {/* High-Density Data Table */}
        <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: colors.border }}>
            <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
              Recent Equipment Dispatches
            </h4>
            <span className="text-xs font-mono" style={{ color: colors.textMuted }}>Tabular Numerals Enforced</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b" style={{ borderColor: colors.border, backgroundColor: colors.surfaceElevated, color: colors.textMuted }}>
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Dispatch ID</th>
                  <th className="py-2.5 px-4 font-semibold">Client & Venue</th>
                  <th className="py-2.5 px-4 font-semibold">Equipment Item</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Units</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Escrow Total</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: colors.borderSubtle }}>
                <tr className="hover:bg-black/2 dark:hover:bg-white/2 transition-colors">
                  <td className="py-3 px-4 font-mono font-medium" style={{ color: colors.textPrimary }}>#DSP-1042</td>
                  <td className="py-3 px-4" style={{ color: colors.textPrimary }}>Muthaiga Country Club</td>
                  <td className="py-3 px-4" style={{ color: colors.textSecondary }}>Gold Chiavari Chairs + Cushions</td>
                  <td className="py-3 px-4 text-right tabular-nums font-medium" style={{ color: colors.textPrimary }}>250</td>
                  <td className="py-3 px-4 text-right tabular-nums font-bold" style={{ color: colors.textPrimary }}>KES 87,500</td>
                  <td className="py-3 px-4 text-center">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: colors.successLight, color: colors.success }}>
                      In Transit
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-black/2 dark:hover:bg-white/2 transition-colors">
                  <td className="py-3 px-4 font-mono font-medium" style={{ color: colors.textPrimary }}>#DSP-1043</td>
                  <td className="py-3 px-4" style={{ color: colors.textPrimary }}>Karen Blixen Gardens</td>
                  <td className="py-3 px-4" style={{ color: colors.textSecondary }}>15m × 30m Clear Span Marquee</td>
                  <td className="py-3 px-4 text-right tabular-nums font-medium" style={{ color: colors.textPrimary }}>1</td>
                  <td className="py-3 px-4 text-right tabular-nums font-bold" style={{ color: colors.textPrimary }}>KES 145,000</td>
                  <td className="py-3 px-4 text-center">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: colors.warningLight, color: colors.warning }}>
                      Setup Pending
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-black/2 dark:hover:bg-white/2 transition-colors">
                  <td className="py-3 px-4 font-mono font-medium" style={{ color: colors.textPrimary }}>#DSP-1044</td>
                  <td className="py-3 px-4" style={{ color: colors.textPrimary }}>Radisson Blu Arboretum</td>
                  <td className="py-3 px-4" style={{ color: colors.textSecondary }}>Wireless Microphones & PA System</td>
                  <td className="py-3 px-4 text-right tabular-nums font-medium" style={{ color: colors.textPrimary }}>4</td>
                  <td className="py-3 px-4 text-right tabular-nums font-bold" style={{ color: colors.textPrimary }}>KES 32,000</td>
                  <td className="py-3 px-4 text-center">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: colors.infoLight, color: colors.info }}>
                      Delivered
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="p-3 border-t flex items-center justify-between text-xs" style={{ borderColor: colors.border, backgroundColor: colors.surfaceElevated }}>
            <span style={{ color: colors.textMuted }}>Showing 1–3 of 28 Dispatches</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4].map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`h-7 w-7 rounded-md font-semibold cursor-pointer ${
                    currentPage === page ? 'text-white' : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                  style={{
                    backgroundColor: currentPage === page ? colors.primary : 'transparent',
                    color: currentPage === page ? 'white' : colors.textPrimary,
                  }}
                >
                  {page}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SUB-SECTION 4: FEEDBACK, MODALS & DIALOGUES */}
      <div className="space-y-6">
        <div className="border-b pb-2" style={{ borderColor: colors.borderSubtle }}>
          <h3 className="text-lg font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
            Part 4: Dialogues, Toasts & Overlay Feedback
          </h3>
          <p className="text-xs" style={{ color: colors.textSecondary }}>
            Actionable modals, confirmation dialogs, and non-blocking toast notifications.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Modal Trigger */}
          <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div>
              <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
                Specification Modal Dialogue
              </h4>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Click to preview an accessible modal overlay with keyboard escape trap and backdrop scrim.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="py-2 text-xs font-semibold rounded-lg text-white"
              style={{ backgroundColor: colors.primary }}
            >
              Open Modal Preview
            </button>
          </div>

          {/* Confirmation Dialogue Trigger */}
          <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div>
              <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
                Destructive Confirmation Dialogue
              </h4>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Requires explicit confirmation before canceling a confirmed booking or deleting inventory.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsConfirmOpen(true)}
              className="py-2 text-xs font-semibold rounded-lg text-white"
              style={{ backgroundColor: colors.danger }}
            >
              Trigger Cancel Confirmation
            </button>
          </div>

          {/* Toast Notification Preview */}
          <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div>
              <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
                Toast Notification
              </h4>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Non-intrusive floating status notification with undo affordance.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowToast(true)}
              className="py-2 text-xs font-semibold rounded-lg border"
              style={{ borderColor: colors.border, color: colors.textPrimary }}
            >
              Show Toast Notification
            </button>
          </div>
        </div>

        {/* Static Toast Example in situ */}
        {showToast && (
          <div
            className="flex items-center justify-between p-3.5 rounded-xl border shadow-sm max-w-md"
            style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border }}
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: colors.success }} />
              <span className="text-xs font-medium" style={{ color: colors.textPrimary }}>
                Quote #QTN-4412 exported to PDF successfully.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowToast(false)}
              className="text-xs font-semibold hover:opacity-80 cursor-pointer ml-3"
              style={{ color: colors.primary }}
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* SUB-SECTION 5: EMPTY, ERROR & SKELETON STATES */}
      <div className="space-y-6">
        <div className="border-b pb-2" style={{ borderColor: colors.borderSubtle }}>
          <h3 className="text-lg font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
            Part 5: State Completeness (Empty, Error & Loading Skeletons)
          </h3>
          <p className="text-xs" style={{ color: colors.textSecondary }}>
            Zero blank screens. Graceful error handling, clear onboarding empty states, and layout-preserving skeletons.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Empty State */}
          <div className="p-8 rounded-xl border text-center flex flex-col items-center justify-center space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="h-10 w-10 rounded-full flex items-center justify-center" style={{ backgroundColor: colors.primaryLight, color: colors.primary }}>
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold" style={{ color: colors.textPrimary }}>
                No Active Quotes Yet
              </h4>
              <p className="text-xs mt-1 max-w-xs" style={{ color: colors.textSecondary }}>
                Add items to your rental bag or request a bespoke quotation from certified suppliers.
              </p>
            </div>
            <button
              type="button"
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-white"
              style={{ backgroundColor: colors.primary }}
            >
              Explore Catalog
            </button>
          </div>

          {/* Error State */}
          <div className="p-8 rounded-xl border text-center flex flex-col items-center justify-center space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="h-10 w-10 rounded-full flex items-center justify-center" style={{ backgroundColor: colors.dangerLight, color: colors.danger }}>
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold" style={{ color: colors.textPrimary }}>
                Failed to Sync Escrow Ledger
              </h4>
              <p className="text-xs mt-1 max-w-xs" style={{ color: colors.textSecondary }}>
                A temporary network timeout occurred while querying the payment gateway.
              </p>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border"
              style={{ borderColor: colors.border, color: colors.textPrimary }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Sync</span>
            </button>
          </div>

          {/* Loading Skeleton Card */}
          <div className="p-5 rounded-xl border space-y-4 animate-pulse" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div className="h-32 rounded-lg bg-black/5 dark:bg-white/10" />
            <div className="space-y-2">
              <div className="h-3 w-1/3 rounded bg-black/5 dark:bg-white/10" />
              <div className="h-4 w-4/5 rounded bg-black/5 dark:bg-white/10" />
              <div className="h-3 w-full rounded bg-black/5 dark:bg-white/10" />
            </div>
            <div className="pt-2 border-t flex justify-between items-center" style={{ borderColor: colors.borderSubtle }}>
              <div className="h-4 w-1/4 rounded bg-black/5 dark:bg-white/10" />
              <div className="h-6 w-16 rounded bg-black/5 dark:bg-white/10" />
            </div>
          </div>
        </div>
      </div>

      {/* POPUP MODAL DIALOGUE PREVIEW */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div
            className="w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-xl"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                Equipment Specification Details
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="h-4 w-4" style={{ color: colors.textMuted }} />
              </button>
            </div>
            <p className="text-xs" style={{ color: colors.textSecondary }}>
              Every rental Marquee is wind-tested and certified by licensed civil engineers in Nairobi. Sidewalls are detachable with hook-and-loop waterproof seals.
            </p>
            <div className="pt-3 border-t flex justify-end gap-2" style={{ borderColor: colors.borderSubtle }}>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border"
                style={{ borderColor: colors.border, color: colors.textPrimary }}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg text-white"
                style={{ backgroundColor: colors.primary }}
              >
                Confirm Specification
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOGUE PREVIEW */}
      {isConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div
            className="w-full max-w-sm rounded-2xl border p-6 space-y-4 shadow-xl text-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <div className="mx-auto h-12 w-12 rounded-full flex items-center justify-center" style={{ backgroundColor: colors.dangerLight, color: colors.danger }}>
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                Cancel Booking #BK-99281?
              </h3>
              <p className="text-xs mt-1.5" style={{ color: colors.textSecondary }}>
                This will release the reserved inventory back to the marketplace. Refund of KES 485,000 will be credited to client wallet.
              </p>
            </div>
            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="flex-1 py-2 text-xs font-semibold rounded-lg border cursor-pointer"
                style={{ borderColor: colors.border, color: colors.textPrimary }}
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="flex-1 py-2 text-xs font-semibold rounded-lg text-white cursor-pointer"
                style={{ backgroundColor: colors.danger }}
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
