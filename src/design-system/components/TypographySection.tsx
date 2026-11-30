import React, { useState } from 'react';
import { Check, CheckCircle2, XCircle, HelpCircle, Sparkles } from 'lucide-react';
import { FONT_OPTIONS, SupportedFontFamily, SemanticColorSet } from '../tokens';
import { ApprovalsMap } from '../useDesignApproval';

interface TypographySectionProps {
  currentFont: SupportedFontFamily;
  onSelectFont: (font: SupportedFontFamily) => void;
  colors: SemanticColorSet;
  approvalStatus: boolean | null;
  onSetApproval: (dim: keyof ApprovalsMap, approved: boolean | null) => void;
}

export const TypographySection: React.FC<TypographySectionProps> = ({
  currentFont,
  onSelectFont,
  colors,
  approvalStatus,
  onSetApproval,
}) => {
  const [testWeight, setTestWeight] = useState<'400' | '500' | '600' | '700'>('500');
  const [customPhrase, setCustomPhrase] = useState('Atelier Pavilion — Curated Nairobi Event Rentals');

  const activeFontDef = FONT_OPTIONS[currentFont];

  return (
    <div className="space-y-10">
      {/* Header & Overview */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6" style={{ borderColor: colors.border }}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary, fontFamily: activeFontDef.cssFamily }}>
              Typography Exploration & Comparison
            </h2>
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: colors.primaryLight, color: colors.primary }}
            >
              Section 2 Directive
            </span>
          </div>
          <p className="mt-1 text-sm max-w-2xl" style={{ color: colors.textSecondary }}>
            Compare real typefaces installed via Google Fonts. No weight-faking; inspect geometric geometry, x-heights, tabular numerals, and real-world event rental contexts.
          </p>
        </div>

        {/* Approval Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium" style={{ color: colors.textMuted }}>Typography Approval:</span>
          <button
            type="button"
            onClick={() => onSetApproval('typography', true)}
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
            onClick={() => onSetApproval('typography', false)}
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
              onClick={() => onSetApproval('typography', null)}
              className="text-xs underline cursor-pointer"
              style={{ color: colors.textMuted }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Font Family Cards Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(Object.keys(FONT_OPTIONS) as SupportedFontFamily[]).map((fontKey) => {
          const font = FONT_OPTIONS[fontKey];
          const isSelected = fontKey === currentFont;
          return (
            <button
              key={fontKey}
              type="button"
              onClick={() => onSelectFont(fontKey)}
              className={`p-5 rounded-xl border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                isSelected ? 'ring-2 shadow-sm' : 'hover:border-opacity-80'
              }`}
              style={{
                backgroundColor: isSelected ? colors.surfaceElevated : colors.surface,
                borderColor: isSelected ? colors.primary : colors.border,
                boxShadow: isSelected ? `0 0 0 2px ${colors.primary}` : undefined,
              }}
            >
              {isSelected && (
                <span
                  className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: colors.primary }}
                >
                  <Check className="h-3 w-3" />
                </span>
              )}
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider block" style={{ color: colors.textMuted }}>
                  {font.category}
                </span>
                <h3
                  className="text-lg font-bold mt-1"
                  style={{ color: colors.textPrimary, fontFamily: font.cssFamily }}
                >
                  {font.name}
                </h3>
                <p className="text-xs mt-2 line-clamp-2" style={{ color: colors.textSecondary }}>
                  {font.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t flex items-center justify-between text-[11px]" style={{ borderColor: colors.borderSubtle }}>
                <span style={{ color: colors.textMuted }}>Readability:</span>
                <span className="font-semibold" style={{ color: colors.primary }}>
                  {font.readabilityScore}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Weight & Live Tester */}
      <div className="p-6 rounded-2xl border space-y-5" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold" style={{ color: colors.textPrimary, fontFamily: activeFontDef.cssFamily }}>
              Interactive Weight & Custom Specimen Sandbox
            </h3>
            <p className="text-xs" style={{ color: colors.textMuted }}>
              Currently inspecting: <strong style={{ color: colors.primary }}>{activeFontDef.name}</strong>
            </p>
          </div>

          {/* Weight segmented control */}
          <div className="flex items-center gap-1 p-1 rounded-lg border shrink-0" style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border }}>
            {(['400', '500', '600', '700'] as const).map((wt) => {
              const labelMap = { '400': '400 Regular', '500': '500 Medium', '600': '600 Semibold', '700': '700 Bold' };
              const isActive = testWeight === wt;
              return (
                <button
                  key={wt}
                  type="button"
                  onClick={() => setTestWeight(wt)}
                  className={`px-3 py-1.5 text-xs rounded-md transition-all cursor-pointer font-${wt === '400' ? 'normal' : wt === '500' ? 'medium' : wt === '600' ? 'semibold' : 'bold'}`}
                  style={{
                    backgroundColor: isActive ? colors.surface : 'transparent',
                    color: isActive ? colors.primary : colors.textSecondary,
                    boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  }}
                >
                  {labelMap[wt]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Input to test arbitrary strings */}
        <div className="relative">
          <input
            type="text"
            value={customPhrase}
            onChange={(e) => setCustomPhrase(e.target.value)}
            className="w-full px-4 py-3 text-lg rounded-xl border transition-all outline-none"
            style={{
              fontFamily: activeFontDef.cssFamily,
              fontWeight: Number(testWeight),
              backgroundColor: colors.background,
              borderColor: colors.border,
              color: colors.textPrimary,
            }}
            placeholder="Type your own headline to test..."
          />
          <span className="absolute right-3 top-3.5 text-xs font-mono" style={{ color: colors.textMuted }}>
            {testWeight} wt
          </span>
        </div>
      </div>

      {/* 12 Realistic Typographic Scenarios */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold" style={{ color: colors.textPrimary, fontFamily: activeFontDef.cssFamily }}>
            12 Concrete Application Hierarchy Scenarios
          </h3>
          <span className="text-xs font-mono" style={{ color: colors.textMuted }}>
            Target: {activeFontDef.name}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* 1. Large Hero Headline */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              01. Large Hero Headline
            </span>
            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight"
              style={{ fontFamily: activeFontDef.cssFamily, color: colors.textPrimary }}
            >
              Architectural Tents & Gala Furnishings for Kenya’s Premier Gatherings.
            </h1>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Size: clamp(1.75rem, 3vw, 2.5rem) · 700 Bold · -0.02em tracking
            </div>
          </div>

          {/* 2. Section Heading */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              02. Section Heading
            </span>
            <h2
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: activeFontDef.cssFamily, color: colors.textPrimary }}
            >
              Curated Event Inventory & Instant Quotations
            </h2>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Size: 20px / 1.25rem · 600 Semibold · -0.01em tracking
            </div>
          </div>

          {/* 3. Editorial Paragraph */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              03. Editorial Paragraph
            </span>
            <p
              className="text-sm leading-relaxed"
              style={{ fontFamily: activeFontDef.cssFamily, color: colors.textSecondary }}
            >
              Atelier Pavilion connects Nairobi’s discerning event producers with certified luxury suppliers. Every piece—from champagne Chiavari chairs to 200-seat clear-span marquees—is inspected, delivered on-time, and insured against transit wear.
            </p>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Size: 14px / 0.875rem · 400 Regular · 1.6 line-height · 65ch measure
            </div>
          </div>

          {/* 4. Product Card Title & Category */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              04. Product Card Title & Category
            </span>
            <div>
              <span className="text-xs uppercase font-medium tracking-wider" style={{ color: colors.textMuted }}>
                Tents & Marquees · Clear Span
              </span>
              <h4 className="text-base font-semibold mt-1" style={{ fontFamily: activeFontDef.cssFamily, color: colors.textPrimary }}>
                Alpine Crystal Clear 15m × 30m High-Peak Tent
              </h4>
            </div>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Size: 15px · 600 Semibold · leading-snug
            </div>
          </div>

          {/* 5. Product Description (Muted Copy) */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              05. Product Description Microcopy
            </span>
            <p className="text-xs leading-normal" style={{ fontFamily: activeFontDef.cssFamily, color: colors.textSecondary }}>
              Includes flame-retardant clear PVC sidewalls, ground anchoring stakes for turf/concrete, and structural wind rating certification up to 65 km/h.
            </p>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Size: 12.5px · 400 Regular · color: textSecondary
            </div>
          </div>

          {/* 6. Navigation Bar Link */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              06. Navigation Item
            </span>
            <div className="flex items-center gap-6">
              <span className="text-sm font-semibold underline decoration-2 underline-offset-4" style={{ fontFamily: activeFontDef.cssFamily, color: colors.primary }}>
                Marketplace
              </span>
              <span className="text-sm font-medium hover:opacity-80" style={{ fontFamily: activeFontDef.cssFamily, color: colors.textSecondary }}>
                Become a Supplier
              </span>
              <span className="text-sm font-medium hover:opacity-80" style={{ fontFamily: activeFontDef.cssFamily, color: colors.textSecondary }}>
                Seller Studio
              </span>
            </div>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Size: 14px · 500 Medium · single-line unboxed
            </div>
          </div>

          {/* 7. Button Label */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              07. Button Label
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-sm"
                style={{ backgroundColor: colors.primary, fontFamily: activeFontDef.cssFamily }}
              >
                Request Custom Quote
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-lg text-xs font-semibold border"
                style={{ borderColor: colors.border, color: colors.textPrimary, fontFamily: activeFontDef.cssFamily }}
              >
                View Inventory
              </button>
            </div>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Size: 13px · 600 Semibold · uppercase/title case
            </div>
          </div>

          {/* 8. Form Label */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              08. Form Label & Input
            </span>
            <div className="space-y-1">
              <label className="text-xs font-semibold block" style={{ fontFamily: activeFontDef.cssFamily, color: colors.textPrimary }}>
                Event Venue Location & Access Restrictions
              </label>
              <input
                type="text"
                readOnly
                value="Windsor Golf & Country Club, Gate 2"
                className="w-full px-3 py-1.5 text-xs rounded-lg border outline-none"
                style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary, fontFamily: activeFontDef.cssFamily }}
              />
            </div>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Label: 12px 600 wt · Input: 13px 400 wt
            </div>
          </div>

          {/* 9. Input Placeholder */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              09. Input Placeholder
            </span>
            <div className="space-y-1">
              <label className="text-xs font-semibold block" style={{ fontFamily: activeFontDef.cssFamily, color: colors.textPrimary }}>
                Special Rental Instructions
              </label>
              <input
                type="text"
                readOnly
                placeholder="e.g. Requires overnight security & setup by 8:00 AM..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border outline-none"
                style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.textMuted, fontFamily: activeFontDef.cssFamily }}
              />
            </div>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Placeholder: 13px · 400 Regular · color: textMuted
            </div>
          </div>

          {/* 10. Prices & Tabular Currency */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              10. Tabular Rental Pricing
            </span>
            <div className="space-y-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-medium" style={{ color: colors.textMuted }}>KES</span>
                <span className="text-2xl font-bold tabular-nums tracking-tight" style={{ fontFamily: activeFontDef.cssFamily, color: colors.textPrimary }}>
                  145,000
                </span>
                <span className="text-xs" style={{ color: colors.textSecondary }}>/ 3-day rental</span>
              </div>
              <div className="text-xs flex items-center gap-2" style={{ color: colors.textMuted }}>
                <span>Refundable deposit:</span>
                <span className="font-semibold tabular-nums" style={{ color: colors.textPrimary }}>KES 20,000</span>
              </div>
            </div>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Numbers: tabular-nums · 700 Bold · perfect vertical alignment
            </div>
          </div>

          {/* 11. Table Data Cell */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              11. Data Table Row
            </span>
            <div className="border rounded-lg p-2 text-xs divide-y" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
              <div className="flex justify-between py-1 font-semibold" style={{ color: colors.textMuted }}>
                <span>Item ID</span>
                <span>Qty</span>
                <span>Subtotal</span>
              </div>
              <div className="flex justify-between py-1.5 tabular-nums" style={{ color: colors.textPrimary, fontFamily: activeFontDef.cssFamily }}>
                <span>#AP-8842 (Gold Chiavari)</span>
                <span className="font-medium">250 units</span>
                <span className="font-semibold">KES 37,500</span>
              </div>
            </div>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Table cell: 12.5px · tabular-nums · left-align text, right-align KES
            </div>
          </div>

          {/* 12. Numeric Metric with Growth */}
          <div className="p-5 rounded-xl border flex flex-col justify-between" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-[11px] font-mono uppercase tracking-wider block mb-2" style={{ color: colors.textMuted }}>
              12. Dashboard Metric Card
            </span>
            <div>
              <span className="text-xs font-medium" style={{ color: colors.textSecondary }}>
                Confirmed Monthly Bookings
              </span>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-2xl font-bold tabular-nums" style={{ fontFamily: activeFontDef.cssFamily, color: colors.textPrimary }}>
                  KES 2,490,000
                </span>
                <span
                  className="text-xs font-bold px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: colors.successLight, color: colors.success }}
                >
                  +18.4% MoM
                </span>
              </div>
            </div>
            <div className="mt-4 pt-2 border-t text-[11px] font-mono" style={{ borderColor: colors.borderSubtle, color: colors.textMuted }}>
              Metric: 24px Bold · Growth Badge: emerald font-bold
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
