import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Tent,
  Armchair,
  Lightbulb,
  UtensilsCrossed,
  Speaker,
  Table2,
  Music2,
  Sparkles,
  Compass,
  Search,
  Menu,
  Filter,
  ArrowRight,
  Receipt,
  CreditCard,
  Wallet,
  FileText,
  Truck,
  Calendar,
  Clock,
  AlertTriangle,
  ShieldCheck,
  MapPin,
  Sliders,
  Check,
} from 'lucide-react';
import { SemanticColorSet } from '../tokens';
import { ApprovalsMap } from '../useDesignApproval';

interface IconographySectionProps {
  colors: SemanticColorSet;
  strokeWidth: number;
  onChangeStrokeWidth: (sw: number) => void;
  approvalStatus: boolean | null;
  onSetApproval: (dim: keyof ApprovalsMap, approved: boolean | null) => void;
}

export const IconographySection: React.FC<IconographySectionProps> = ({
  colors,
  strokeWidth,
  onChangeStrokeWidth,
  approvalStatus,
  onSetApproval,
}) => {
  const [selectedSize, setSelectedSize] = useState<number>(20);

  const iconCategories = [
    {
      title: 'Event Inventory & Equipment',
      description: 'Tactile representations of rental inventory categories.',
      icons: [
        { icon: Tent, name: 'Tent / Marquee' },
        { icon: Armchair, name: 'Seating & Lounges' },
        { icon: Lightbulb, name: 'Illumination & Rigging' },
        { icon: UtensilsCrossed, name: 'Tableware & Cutlery' },
        { icon: Speaker, name: 'Audio & Acoustics' },
        { icon: Table2, name: 'Banquet & Cocktail Tables' },
        { icon: Music2, name: 'Entertainment & DJs' },
        { icon: Sparkles, name: 'Special Effects & Sparklers' },
      ],
    },
    {
      title: 'Navigation & Affordances',
      description: 'Directional, filtering, and structural wayfinding symbols.',
      icons: [
        { icon: Compass, name: 'Discovery' },
        { icon: Search, name: 'Search Catalog' },
        { icon: Filter, name: 'Filter Inventory' },
        { icon: Menu, name: 'Menu' },
        { icon: ArrowRight, name: 'Continue' },
        { icon: Sliders, name: 'Preferences' },
      ],
    },
    {
      title: 'Quotations & Financials',
      description: 'Commercial agreements, invoices, deposits, and payments.',
      icons: [
        { icon: Receipt, name: 'Instant Quote' },
        { icon: CreditCard, name: 'M-Pesa / Card' },
        { icon: Wallet, name: 'Ata Escrow Wallet' },
        { icon: FileText, name: 'Legal Agreement' },
        { icon: ShieldCheck, name: 'Insured Guarantee' },
      ],
    },
    {
      title: 'Operations & Logistics',
      description: 'Delivery dispatches, crew schedules, and overdue monitors.',
      icons: [
        { icon: Truck, name: 'Fleet Dispatch' },
        { icon: Calendar, name: 'Rental Period' },
        { icon: Clock, name: 'Crew Arrival SLA' },
        { icon: AlertTriangle, name: 'Overdue Alert' },
        { icon: MapPin, name: 'Venue Coordinates' },
      ],
    },
  ];

  return (
    <div className="space-y-10">
      {/* Header & Overview */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6" style={{ borderColor: colors.border }}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary }}>
              Iconography & Affordance Standard
            </h2>
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: colors.primaryLight, color: colors.primary }}
            >
              Section 5 Directive
            </span>
          </div>
          <p className="mt-1 text-sm max-w-2xl" style={{ color: colors.textSecondary }}>
            Standardized Lucide icon suite. Governed by unified stroke geometry, balanced optical weight, and anti-slop rules (zero decorative emojis in professional navigation).
          </p>
        </div>

        {/* Approval Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium" style={{ color: colors.textMuted }}>Icon Approval:</span>
          <button
            type="button"
            onClick={() => onSetApproval('icons', true)}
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
            onClick={() => onSetApproval('icons', false)}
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
              onClick={() => onSetApproval('icons', null)}
              className="text-xs underline cursor-pointer"
              style={{ color: colors.textMuted }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Interactive Controls Bar */}
      <div className="p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-6" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        {/* Stroke Width Selector */}
        <div className="space-y-1.5">
          <span className="text-xs font-semibold block" style={{ color: colors.textPrimary }}>
            Stroke Width Weight:
          </span>
          <div className="flex items-center gap-2">
            {[1.5, 1.75, 2.0].map((sw) => {
              const isSelected = strokeWidth === sw;
              return (
                <button
                  key={sw}
                  type="button"
                  onClick={() => onChangeStrokeWidth(sw)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    isSelected ? 'shadow-xs' : 'hover:border-opacity-80'
                  }`}
                  style={{
                    backgroundColor: isSelected ? colors.primaryLight : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    color: isSelected ? colors.primary : colors.textSecondary,
                  }}
                >
                  {sw === 1.75 ? `${sw}px (Recommended)` : `${sw}px`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Size Scale Selector */}
        <div className="space-y-1.5">
          <span className="text-xs font-semibold block" style={{ color: colors.textPrimary }}>
            Inspect Icon Size:
          </span>
          <div className="flex items-center gap-2">
            {[16, 20, 24, 32].map((sz) => {
              const isSelected = selectedSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    isSelected ? 'shadow-xs' : 'hover:border-opacity-80'
                  }`}
                  style={{
                    backgroundColor: isSelected ? colors.primaryLight : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    color: isSelected ? colors.primary : colors.textSecondary,
                  }}
                >
                  {sz}px {sz === 20 ? '(Standard)' : sz === 16 ? '(Micro)' : sz === 24 ? '(Nav)' : '(Hero)'}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active vs Inactive State Preview */}
      <div className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <h3 className="text-sm font-bold" style={{ color: colors.textPrimary }}>
          Interactive Active vs Inactive State Standard
        </h3>
        <p className="text-xs" style={{ color: colors.textSecondary }}>
          Active navigation or category items highlight with the primary token, while inactive items remain subdued neutral with 40% optical presence.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          {/* Active item */}
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border"
            style={{ backgroundColor: colors.primaryLight, borderColor: colors.primary, color: colors.primary }}
          >
            <Tent style={{ width: selectedSize, height: selectedSize }} strokeWidth={strokeWidth} />
            <span>Active Selected Category</span>
            <Check className="h-3.5 w-3.5" />
          </div>

          {/* Inactive item */}
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border"
            style={{ backgroundColor: colors.surface, borderColor: colors.border, color: colors.textSecondary }}
          >
            <Armchair style={{ width: selectedSize, height: selectedSize }} strokeWidth={strokeWidth} />
            <span>Inactive Unselected Category</span>
          </div>

          {/* Muted Disabled item */}
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border opacity-50"
            style={{ backgroundColor: colors.disabled, borderColor: colors.border, color: colors.disabledText }}
          >
            <Speaker style={{ width: selectedSize, height: selectedSize }} strokeWidth={strokeWidth} />
            <span>Disabled / Out of Stock</span>
          </div>
        </div>
      </div>

      {/* Categorized Icon Showcases */}
      <div className="space-y-6">
        {iconCategories.map((cat) => (
          <div key={cat.title} className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <div>
              <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>
                {cat.title}
              </h3>
              <p className="text-xs mt-0.5" style={{ color: colors.textSecondary }}>
                {cat.description}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {cat.icons.map((item) => {
                const IconComponent = item.icon;
                return (
                  <div
                    key={item.name}
                    className="p-3.5 rounded-xl border flex flex-col items-center justify-center text-center gap-2 transition-all hover:border-opacity-100"
                    style={{ backgroundColor: colors.background, borderColor: colors.border }}
                  >
                    <div
                      className="flex items-center justify-center p-2 rounded-lg"
                      style={{ color: colors.primary }}
                    >
                      <IconComponent
                        style={{ width: selectedSize, height: selectedSize }}
                        strokeWidth={strokeWidth}
                      />
                    </div>
                    <span className="text-[11px] font-medium leading-tight line-clamp-1" style={{ color: colors.textPrimary }}>
                      {item.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
