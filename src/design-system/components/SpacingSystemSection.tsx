import React from 'react';
import { CheckCircle2, XCircle, LayoutGrid, Maximize2 } from 'lucide-react';
import {
  SPACING_TOKENS,
  RADIUS_TOKENS,
  SupportedRadiusScale,
  SemanticColorSet,
} from '../tokens';
import { ApprovalsMap } from '../useDesignApproval';

interface SpacingSystemSectionProps {
  colors: SemanticColorSet;
  currentRadiusScale: SupportedRadiusScale;
  onSelectRadiusScale: (scale: SupportedRadiusScale) => void;
  approvalStatus: boolean | null;
  onSetApproval: (dim: keyof ApprovalsMap, approved: boolean | null) => void;
}

export const SpacingSystemSection: React.FC<SpacingSystemSectionProps> = ({
  colors,
  currentRadiusScale,
  onSelectRadiusScale,
  approvalStatus,
  onSetApproval,
}) => {
  const activeRadiusTokens = RADIUS_TOKENS[currentRadiusScale];

  return (
    <div className="space-y-10">
      {/* Header & Overview */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6" style={{ borderColor: colors.border }}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary }}>
              Spacing, Layout & Radius Scale
            </h2>
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: colors.primaryLight, color: colors.primary }}
            >
              Section 7 Directive
            </span>
          </div>
          <p className="mt-1 text-sm max-w-2xl" style={{ color: colors.textSecondary }}>
            Consistent 4px-based rhythm. Mathematical hierarchy enforcing container padding &ge; child gap, button padding proportions, and disciplined border-radius geometry.
          </p>
        </div>

        {/* Approval Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium" style={{ color: colors.textMuted }}>Spacing Approval:</span>
          <button
            type="button"
            onClick={() => onSetApproval('spacing', true)}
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
            onClick={() => onSetApproval('spacing', false)}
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
              onClick={() => onSetApproval('spacing', null)}
              className="text-xs underline cursor-pointer"
              style={{ color: colors.textMuted }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Radius Scale Selector */}
      <div className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <div>
          <span className="text-xs font-mono uppercase tracking-wider block" style={{ color: colors.textMuted }}>
            Border Radius Governance (Anti-Bubble Discipline)
          </span>
          <h3 className="text-base font-bold mt-1" style={{ color: colors.textPrimary }}>
            Select Active Radius Scale
          </h3>
          <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
            Avoid excessively round components everywhere. Choose between architectural sharp edges or refined subtle rounding.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {(Object.keys(RADIUS_TOKENS) as SupportedRadiusScale[]).map((scaleKey) => {
            const rad = RADIUS_TOKENS[scaleKey];
            const isSelected = scaleKey === currentRadiusScale;
            return (
              <button
                key={scaleKey}
                type="button"
                onClick={() => onSelectRadiusScale(scaleKey)}
                className={`p-4 text-left border rounded-xl transition-all cursor-pointer ${
                  isSelected ? 'ring-2 shadow-sm' : 'hover:border-opacity-80'
                }`}
                style={{
                  backgroundColor: isSelected ? colors.surfaceElevated : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                  boxShadow: isSelected ? `0 0 0 2px ${colors.primary}` : undefined,
                }}
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold" style={{ color: isSelected ? colors.primary : colors.textPrimary }}>
                    {rad.label}
                  </h4>
                  {isSelected && <span className="text-xs font-bold" style={{ color: colors.primary }}>Active</span>}
                </div>
                <p className="text-xs mt-1 leading-snug" style={{ color: colors.textSecondary }}>
                  {rad.description}
                </p>
                <div className="mt-3 flex items-center gap-2 text-[11px] font-mono" style={{ color: colors.textMuted }}>
                  <span>sm: {rad.sm}</span>
                  <span>·</span>
                  <span>md: {rad.md}</span>
                  <span>·</span>
                  <span>lg: {rad.lg}</span>
                  <span>·</span>
                  <span>xl: {rad.xl}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Visual Spacing Token Ruler */}
      <div className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>
          Visual Spacing Scale (4px – 64px)
        </h3>
        <p className="text-xs" style={{ color: colors.textSecondary }}>
          Every spacing token has an assigned functional role preventing arbitrary layout margins.
        </p>

        <div className="space-y-3 pt-2">
          {SPACING_TOKENS.map((token) => (
            <div
              key={token.token}
              className="flex items-center gap-4 p-2.5 rounded-lg border text-xs"
              style={{ backgroundColor: colors.background, borderColor: colors.border }}
            >
              <div className="w-16 font-mono font-bold shrink-0" style={{ color: colors.textPrimary }}>
                {token.token}
              </div>
              <div className="w-16 font-mono text-[11px] shrink-0" style={{ color: colors.textMuted }}>
                {token.rem}
              </div>

              {/* Visual Bar Indicator */}
              <div className="w-48 shrink-0 flex items-center">
                <div
                  className="h-4 rounded-xs shrink-0"
                  style={{
                    width: `${Math.min(token.pixels * 3, 192)}px`,
                    backgroundColor: colors.primary,
                    opacity: 0.8,
                  }}
                />
              </div>

              <div className="flex-1 text-xs truncate" style={{ color: colors.textSecondary }}>
                {token.usageRole}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Concrete Spacing In-Situ Demonstrations */}
      <div className="space-y-4">
        <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>
          Concrete Layout & Spatial Demonstrations
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card Padding Demonstration */}
          <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-xs font-mono uppercase tracking-wider block" style={{ color: colors.textMuted }}>
              1. Card Container Padding (16px – 24px)
            </span>
            <div
              className="p-5 border rounded-xl"
              style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border }}
            >
              <h4 className="text-sm font-semibold" style={{ color: colors.textPrimary }}>
                Outer Container Padding = 20px
              </h4>
              <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
                Child elements maintain 8px internal gaps, satisfying the golden layout rule: Container Padding &ge; Child Gap.
              </p>
              <div className="mt-3 flex gap-2">
                <div className="h-7 px-3 flex items-center text-xs font-medium rounded-lg text-white" style={{ backgroundColor: colors.primary }}>
                  Action 1
                </div>
                <div className="h-7 px-3 flex items-center text-xs font-medium rounded-lg border" style={{ borderColor: colors.border, color: colors.textPrimary }}>
                  Action 2
                </div>
              </div>
            </div>
          </div>

          {/* Button Padding Ratio Demonstration */}
          <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <span className="text-xs font-mono uppercase tracking-wider block" style={{ color: colors.textMuted }}>
              2. Button Padding Ratio (Horizontal &asymp; 2x Vertical)
            </span>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                className="px-4 py-2 text-xs font-semibold rounded-lg text-white"
                style={{ backgroundColor: colors.primary }}
              >
                py-2 px-4 (8px × 16px)
              </button>
              <button
                type="button"
                className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white"
                style={{ backgroundColor: colors.secondary }}
              >
                py-2.5 px-5 (10px × 20px)
              </button>
              <button
                type="button"
                className="px-6 py-3 text-base font-semibold rounded-xl text-white"
                style={{ backgroundColor: colors.primary }}
              >
                py-3 px-6 (12px × 24px)
              </button>
            </div>
            <p className="text-xs mt-2" style={{ color: colors.textSecondary }}>
              Ergonomic horizontal breathing room creates stable tactile touch targets without awkward vertical ballooning.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
