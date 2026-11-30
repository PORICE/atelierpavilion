import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  Download,
  Upload,
  RotateCcw,
  Check,
  FileCode,
  ShieldCheck,
  Save,
} from 'lucide-react';
import {
  SemanticColorSet,
  SupportedFontFamily,
  SupportedAccent,
  SupportedThemeMode,
  SupportedRadiusScale,
} from '../tokens';
import { ApprovalsMap } from '../useDesignApproval';

interface ApprovalReviewSectionProps {
  fontFamily: SupportedFontFamily;
  accent: SupportedAccent;
  themeMode: SupportedThemeMode;
  radiusScale: SupportedRadiusScale;
  iconStrokeWidth: number;
  approvals: ApprovalsMap;
  approvalStats: { total: number; approved: number; rejected: number; pending: number; percent: number };
  onSetApproval: (dim: keyof ApprovalsMap, approved: boolean | null) => void;
  onApproveAll: () => void;
  onRejectAll: () => void;
  onResetToDefaults: () => void;
  onExportJson: () => void;
  onImportJson: (json: string) => boolean;
  notes: string;
  onChangeNotes: (notes: string) => void;
  lastSaved: string | null;
  colors: SemanticColorSet;
  fontFamilyCss: string;
}

interface DimensionConfig {
  key: keyof ApprovalsMap;
  name: string;
  sectionCode: string;
  directive: string;
  governance: string;
}

const DIMENSIONS: DimensionConfig[] = [
  {
    key: 'typography',
    name: '1. Typography System',
    sectionCode: 'Section 2',
    directive: 'Inter, Geist, IBM Plex Sans, Plus Jakarta Sans comparison across 12 realistic hierarchy contexts.',
    governance: 'Enforces clean legibility, eliminates decorative display slop, mandates tabular numerals for financial figures.',
  },
  {
    key: 'color',
    name: '2. Semantic Colour System',
    sectionCode: 'Section 3',
    directive: '15 semantic roles across Teal, Violet, Amber, and Pink palettes in Light & Dark modes.',
    governance: 'Strict 60-30-10 distribution; verified WCAG AA (4.5:1+) and AAA contrast ratios.',
  },
  {
    key: 'buttons',
    name: '3. Button & Action System',
    sectionCode: 'Section 4',
    directive: '10 interactive variants across Small, Medium, Large sizes with visible focus rings and loading spinners.',
    governance: 'Standardized touch targets (>= 40px), horizontal padding ~ 2x vertical, accessible disabled states.',
  },
  {
    key: 'icons',
    name: '4. Iconography Standard',
    sectionCode: 'Section 5',
    directive: 'Lucide icon suite with 1.5px, 1.75px, 2.0px stroke width control and size scales (16–32px).',
    governance: 'Pure functional affordances; zero random decorative emojis in professional navigation.',
  },
  {
    key: 'components',
    name: '5. Component Library (31 Components)',
    sectionCode: 'Section 6',
    directive: 'Cards, inputs, tables, tabs, modals, confirmation dialogues, and state displays.',
    governance: 'Unboxed metadata discipline (· separator), single-elevation depth, zero-pill static tags.',
  },
  {
    key: 'spacing',
    name: '6. Spacing & Radius System',
    sectionCode: 'Section 7',
    directive: '4px-based spatial ruler (4px – 64px), container padding >= child gap, anti-bubble radius scales.',
    governance: 'Mathematical layout consistency preventing arbitrary margins and layout overflow.',
  },
  {
    key: 'overallDirection',
    name: '7. Overall Visual Direction',
    sectionCode: 'Comprehensive',
    directive: 'Harmonious synthesis of typography, colors, component density, and aesthetic restraint.',
    governance: 'Authorizes progressive rollout across live customer marketplace and administrative portals.',
  },
];

export const ApprovalReviewSection: React.FC<ApprovalReviewSectionProps> = ({
  fontFamily,
  accent,
  themeMode,
  radiusScale,
  iconStrokeWidth,
  approvals,
  approvalStats,
  onSetApproval,
  onApproveAll,
  onRejectAll,
  onResetToDefaults,
  onExportJson,
  onImportJson,
  notes,
  onChangeNotes,
  lastSaved,
  colors,
  fontFamilyCss,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = onImportJson(content);
        if (success) {
          setImportMessage('Tokens and approvals imported successfully!');
          setTimeout(() => setImportMessage(null), 3000);
        } else {
          setImportMessage('Failed to parse uploaded JSON file. Verify format.');
          setTimeout(() => setImportMessage(null), 3000);
        }
      }
    };
    reader.readAsText(file);
    // reset input
    e.target.value = '';
  };

  return (
    <div className="space-y-10">
      {/* Header & Overview */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6" style={{ borderColor: colors.border }}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
              Executive Approval & Token Governance
            </h2>
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: colors.primaryLight, color: colors.primary }}
            >
              Section 9 Directive
            </span>
          </div>
          <p className="mt-1 text-sm max-w-2xl" style={{ color: colors.textSecondary }}>
            Review and explicitly approve each system pillar. Decisions and token configurations persist automatically in your browser and can be exported as production JSON.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onApproveAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-white shadow-xs cursor-pointer hover:opacity-90"
            style={{ backgroundColor: colors.success }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approve All
          </button>
          <button
            type="button"
            onClick={onRejectAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-white shadow-xs cursor-pointer hover:opacity-90"
            style={{ backgroundColor: colors.danger }}
          >
            <XCircle className="h-3.5 w-3.5" />
            Reject All
          </button>
          <button
            type="button"
            onClick={onResetToDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
            style={{ borderColor: colors.border, color: colors.textSecondary }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
        </div>
      </div>

      {/* Progress & Live Configuration Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Progress Card */}
        <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <span className="text-xs font-mono uppercase tracking-wider block" style={{ color: colors.textMuted }}>
            Approval Progress
          </span>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-bold tabular-nums" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
              {approvalStats.percent}%
            </div>
            <span className="text-xs font-semibold" style={{ color: colors.primary }}>
              {approvalStats.approved} of {approvalStats.total} Pillars Approved
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: colors.background }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${approvalStats.percent}%`,
                backgroundColor: approvalStats.percent === 100 ? colors.success : colors.primary,
              }}
            />
          </div>

          <div className="flex items-center justify-between text-xs pt-1" style={{ color: colors.textMuted }}>
            <span>Approved: {approvalStats.approved}</span>
            <span>Rejected: {approvalStats.rejected}</span>
            <span>Pending: {approvalStats.pending}</span>
          </div>
        </div>

        {/* Current Active Tokens */}
        <div className="p-6 rounded-2xl border space-y-2 text-xs" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <span className="text-xs font-mono uppercase tracking-wider block" style={{ color: colors.textMuted }}>
            Active Token Profile
          </span>
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between">
              <span style={{ color: colors.textMuted }}>Typeface:</span>
              <span className="font-semibold" style={{ color: colors.primary }}>{fontFamily}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: colors.textMuted }}>Accent Theme:</span>
              <span className="font-semibold capitalize" style={{ color: colors.primary }}>{accent}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: colors.textMuted }}>Theme Mode:</span>
              <span className="font-semibold capitalize" style={{ color: colors.primary }}>{themeMode}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: colors.textMuted }}>Radius Scale:</span>
              <span className="font-semibold capitalize" style={{ color: colors.primary }}>{radiusScale}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: colors.textMuted }}>Icon Stroke:</span>
              <span className="font-semibold font-mono" style={{ color: colors.primary }}>{iconStrokeWidth}px</span>
            </div>
          </div>
        </div>

        {/* JSON Export & Persistence */}
        <div className="p-6 rounded-2xl border flex flex-col justify-between space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <span className="text-xs font-mono uppercase tracking-wider block" style={{ color: colors.textMuted }}>
              Token Persistence & Export
            </span>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>
              Download current configuration as JSON or load an existing token file.
            </p>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={onExportJson}
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg text-white cursor-pointer transition-all"
              style={{ backgroundColor: colors.primary }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Design Tokens (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg border cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-all"
              style={{ borderColor: colors.border, color: colors.textPrimary }}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Tokens from JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {importMessage && (
            <div className="text-[11px] font-semibold text-center py-1 rounded" style={{ backgroundColor: colors.primaryLight, color: colors.primary }}>
              {importMessage}
            </div>
          )}

          {lastSaved && (
            <div className="text-[10px] font-mono text-center" style={{ color: colors.textMuted }}>
              Last saved: {new Date(lastSaved).toLocaleTimeString()}
            </div>
          )}
        </div>
      </div>

      {/* Granular Dimension Approval Matrix */}
      <div className="space-y-4">
        <h3 className="text-base font-bold" style={{ color: colors.textPrimary }}>
          Granular Pillar Checklist (7 Approval Gates)
        </h3>

        <div className="space-y-3">
          {DIMENSIONS.map((dim) => {
            const status = approvals[dim.key];
            return (
              <div
                key={dim.key}
                className="p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: status === true ? colors.success : status === false ? colors.danger : colors.border,
                }}
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold" style={{ color: colors.textPrimary, fontFamily: fontFamilyCss }}>
                      {dim.name}
                    </h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ backgroundColor: colors.surfaceElevated, color: colors.textMuted }}>
                      {dim.sectionCode}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: colors.textSecondary }}>
                    {dim.directive}
                  </p>
                  <p className="text-[11px] italic" style={{ color: colors.textMuted }}>
                    Governance: {dim.governance}
                  </p>
                </div>

                {/* Status Switcher for this Dimension */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSetApproval(dim.key, true)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                      status === true ? 'ring-2 ring-emerald-500 shadow-xs' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: colors.successLight, color: colors.success }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetApproval(dim.key, false)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                      status === false ? 'ring-2 ring-red-500 shadow-xs' : 'opacity-70 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: colors.dangerLight, color: colors.danger }}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>

                  {status !== null && (
                    <button
                      type="button"
                      onClick={() => onSetApproval(dim.key, null)}
                      className="text-xs underline cursor-pointer px-2"
                      style={{ color: colors.textMuted }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Written Feedback & Directives Box */}
      <div className="p-6 rounded-2xl border space-y-3" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold" style={{ color: colors.textPrimary }}>
            Business Owner Notes & Specific Directives
          </h3>
          <span className="text-xs font-mono" style={{ color: colors.textMuted }}>Persisted Locally</span>
        </div>
        <p className="text-xs" style={{ color: colors.textSecondary }}>
          Record any specific tweaks, required custom tokens, or reservations before approving system-wide rollout.
        </p>
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder="e.g. Approve Geist and Teal. Ensure table row heights stay at 40px andChiavari gold remains distinct from amber warning status..."
          className="w-full p-3 text-xs rounded-xl border outline-none resize-none transition-all"
          style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.textPrimary }}
        />
      </div>
    </div>
  );
};
