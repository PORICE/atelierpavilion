import React from 'react';
import {
  Sparkles,
  Type,
  Palette,
  Square,
  Shapes,
  Layers,
  Ruler,
  Eye,
  CheckCircle,
  Sun,
  Moon,
  ArrowLeft,
  Download,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { useDesignApproval, DesignStudioTab } from './useDesignApproval';
import { TypographySection } from './components/TypographySection';
import { ColorSystemSection } from './components/ColorSystemSection';
import { ButtonSystemSection } from './components/ButtonSystemSection';
import { IconographySection } from './components/IconographySection';
import { ComponentGallerySection } from './components/ComponentGallerySection';
import { SpacingSystemSection } from './components/SpacingSystemSection';
import { RealisticAppPreviewsSection } from './components/RealisticAppPreviewsSection';
import { ApprovalReviewSection } from './components/ApprovalReviewSection';

interface DesignStudioProps {
  onReturnToMarketplace?: () => void;
}

export const DesignStudio: React.FC<DesignStudioProps> = ({ onReturnToMarketplace }) => {
  const {
    fontFamily,
    setFontFamily,
    accent,
    setAccent,
    themeMode,
    setThemeMode,
    radiusScale,
    setRadiusScale,
    iconStrokeWidth,
    setIconStrokeWidth,
    previewViewport,
    setPreviewViewport,
    activeTab,
    setActiveTab,
    notes,
    setNotes,
    approvals,
    setDimensionApproval,
    approveAll,
    rejectAll,
    resetToDefaults,
    exportTokensAsJson,
    importTokensFromJson,
    activeColors,
    activeFont,
    approvalStats,
    lastSaved,
  } = useDesignApproval();

  const navItems: { id: DesignStudioTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Executive Summary', icon: Sparkles },
    { id: 'typography', label: '1. Typography', icon: Type },
    { id: 'colors', label: '2. Colour System', icon: Palette },
    { id: 'buttons', label: '3. Buttons', icon: Square },
    { id: 'icons', label: '4. Iconography', icon: Shapes },
    { id: 'components', label: '5. Components (31)', icon: Layers },
    { id: 'spacing', label: '6. Spacing & Radius', icon: Ruler },
    { id: 'previews', label: '7. App Previews (A–J)', icon: Eye },
    { id: 'approval', label: '8. Approval & Export', icon: CheckCircle },
  ];

  const handleReturn = () => {
    if (onReturnToMarketplace) {
      onReturnToMarketplace();
    } else {
      window.location.assign('/');
    }
  };

  return (
    <div
      className="min-h-screen transition-colors duration-200"
      style={{
        backgroundColor: activeColors.background,
        color: activeColors.textPrimary,
        fontFamily: activeFont.cssFamily,
      }}
    >
      {/* Top Navigation Bar */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: `${activeColors.surface}F0`,
          borderColor: activeColors.border,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand & Studio Title */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReturn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-all"
              style={{ borderColor: activeColors.border, color: activeColors.textSecondary }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Marketplace</span>
            </button>
            <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-tight" style={{ color: activeColors.textPrimary }}>
                  Atelier Pavilion
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full" style={{ backgroundColor: activeColors.primaryLight, color: activeColors.primary }}>
                  Design Studio · /design
                </span>
              </div>
            </div>
          </div>

          {/* Quick Status and Theme Switcher */}
          <div className="flex items-center gap-3">
            {/* Approval Progress Pill */}
            <button
              type="button"
              onClick={() => setActiveTab('approval')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer hover:border-opacity-100 transition-all"
              style={{ backgroundColor: activeColors.surfaceElevated, borderColor: activeColors.border }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: approvalStats.percent === 100 ? activeColors.success : activeColors.warning }} />
              <span style={{ color: activeColors.textPrimary }}>
                Approval: <strong style={{ color: activeColors.primary }}>{approvalStats.approved}/7 Approved</strong>
              </span>
            </button>

            {/* Quick Export JSON */}
            <button
              type="button"
              onClick={exportTokensAsJson}
              title="Download token JSON"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white shadow-xs cursor-pointer hover:opacity-90 transition-all"
              style={{ backgroundColor: activeColors.primary }}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Export Tokens</span>
            </button>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => setThemeMode(themeMode === 'light' ? 'dark' : 'light')}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-all"
              style={{ borderColor: activeColors.border, color: activeColors.textSecondary }}
            >
              {themeMode === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-400" />}
            </button>
          </div>
        </div>

        {/* Studio Sub-Navigation Tabs */}
        <div className="border-t overflow-x-auto scrollbar-none" style={{ borderColor: activeColors.borderSubtle }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 py-1.5">
            {navItems.map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    isActive ? 'font-semibold shadow-xs' : 'hover:opacity-80'
                  }`}
                  style={{
                    backgroundColor: isActive ? activeColors.primaryLight : 'transparent',
                    color: isActive ? activeColors.primary : activeColors.textSecondary,
                  }}
                >
                  <IconComp className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Studio Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* OVERVIEW / EXECUTIVE SUMMARY TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-10">
            {/* Hero Executive Card */}
            <div className="p-8 sm:p-12 rounded-3xl border space-y-4" style={{ backgroundColor: activeColors.surface, borderColor: activeColors.border }}>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full" style={{ backgroundColor: activeColors.primaryLight, color: activeColors.primary }}>
                  Internal Design Approval Directive
                </span>
                <span className="text-xs" style={{ color: activeColors.textMuted }}>· Internal Admin Only</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight max-w-3xl" style={{ color: activeColors.textPrimary }}>
                Atelier Pavilion Design System & Visual Governance Studio
              </h1>
              <p className="text-sm sm:text-base leading-relaxed max-w-3xl" style={{ color: activeColors.textSecondary }}>
                This studio empowers you, the business owner, to inspect, compare, stress-test, and approve typography, color palettes, button variants, iconography standards, 31 application components, and 10 realistic customer & administrative interfaces before rolling them out globally across the marketplace.
              </p>
              <div className="pt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('typography')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-xs cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: activeColors.primary }}
                >
                  <span>Start Step 1: Typography Inspection</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('approval')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ borderColor: activeColors.border, color: activeColors.textPrimary }}
                >
                  <span>Go to Approval Checklist</span>
                </button>
              </div>
            </div>

            {/* 4 Architectural Tenets */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-2xl border space-y-2" style={{ backgroundColor: activeColors.surface, borderColor: activeColors.border }}>
                <span className="text-xs font-mono" style={{ color: activeColors.textMuted }}>Principle 01</span>
                <h3 className="text-base font-bold" style={{ color: activeColors.textPrimary }}>Zero Arbitrary Decisions</h3>
                <p className="text-xs leading-relaxed" style={{ color: activeColors.textSecondary }}>
                  No hardcoded, untracked CSS values. Every margin, padding, border, and color maps to a centralized token schema.
                </p>
              </div>
              <div className="p-6 rounded-2xl border space-y-2" style={{ backgroundColor: activeColors.surface, borderColor: activeColors.border }}>
                <span className="text-xs font-mono" style={{ color: activeColors.textMuted }}>Principle 02</span>
                <h3 className="text-base font-bold" style={{ color: activeColors.textPrimary }}>Anti-Slop Discipline</h3>
                <p className="text-xs leading-relaxed" style={{ color: activeColors.textSecondary }}>
                  Zero pill badges on static metadata, zero decorative pulsing dots, zero fake cockpits, and mandatory tabular numerals for finance.
                </p>
              </div>
              <div className="p-6 rounded-2xl border space-y-2" style={{ backgroundColor: activeColors.surface, borderColor: activeColors.border }}>
                <span className="text-xs font-mono" style={{ color: activeColors.textMuted }}>Principle 03</span>
                <h3 className="text-base font-bold" style={{ color: activeColors.textPrimary }}>WCAG Contrast Guarantee</h3>
                <p className="text-xs leading-relaxed" style={{ color: activeColors.textSecondary }}>
                  Every text pairing across all 4 accent themes and dark/light modes exceeds the 4.5:1 AA contrast ratio for scannability.
                </p>
              </div>
              <div className="p-6 rounded-2xl border space-y-2" style={{ backgroundColor: activeColors.surface, borderColor: activeColors.border }}>
                <span className="text-xs font-mono" style={{ color: activeColors.textMuted }}>Principle 04</span>
                <h3 className="text-base font-bold" style={{ color: activeColors.textPrimary }}>Preserved Production</h3>
                <p className="text-xs leading-relaxed" style={{ color: activeColors.textSecondary }}>
                  Your live customer marketplace and seller studio remain completely untouched until you grant explicit sign-off in this studio.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TYPOGRAPHY TAB */}
        {activeTab === 'typography' && (
          <TypographySection
            currentFont={fontFamily}
            onSelectFont={setFontFamily}
            colors={activeColors}
            approvalStatus={approvals.typography}
            onSetApproval={setDimensionApproval}
          />
        )}

        {/* COLORS TAB */}
        {activeTab === 'colors' && (
          <ColorSystemSection
            currentAccent={accent}
            onSelectAccent={setAccent}
            currentTheme={themeMode}
            onToggleTheme={() => setThemeMode(themeMode === 'light' ? 'dark' : 'light')}
            colors={activeColors}
            approvalStatus={approvals.color}
            onSetApproval={setDimensionApproval}
          />
        )}

        {/* BUTTONS TAB */}
        {activeTab === 'buttons' && (
          <ButtonSystemSection
            colors={activeColors}
            approvalStatus={approvals.buttons}
            onSetApproval={setDimensionApproval}
          />
        )}

        {/* ICONS TAB */}
        {activeTab === 'icons' && (
          <IconographySection
            colors={activeColors}
            strokeWidth={iconStrokeWidth}
            onChangeStrokeWidth={setIconStrokeWidth}
            approvalStatus={approvals.icons}
            onSetApproval={setDimensionApproval}
          />
        )}

        {/* COMPONENTS TAB */}
        {activeTab === 'components' && (
          <ComponentGallerySection
            colors={activeColors}
            fontFamilyCss={activeFont.cssFamily}
            approvalStatus={approvals.components}
            onSetApproval={setDimensionApproval}
          />
        )}

        {/* SPACING TAB */}
        {activeTab === 'spacing' && (
          <SpacingSystemSection
            colors={activeColors}
            currentRadiusScale={radiusScale}
            onSelectRadiusScale={setRadiusScale}
            approvalStatus={approvals.spacing}
            onSetApproval={setDimensionApproval}
          />
        )}

        {/* PREVIEWS TAB (A - J) */}
        {activeTab === 'previews' && (
          <RealisticAppPreviewsSection
            colors={activeColors}
            fontFamily={fontFamily}
            fontFamilyCss={activeFont.cssFamily}
            viewport={previewViewport}
            onChangeViewport={setPreviewViewport}
          />
        )}

        {/* APPROVAL TAB */}
        {activeTab === 'approval' && (
          <ApprovalReviewSection
            fontFamily={fontFamily}
            accent={accent}
            themeMode={themeMode}
            radiusScale={radiusScale}
            iconStrokeWidth={iconStrokeWidth}
            approvals={approvals}
            approvalStats={approvalStats}
            onSetApproval={setDimensionApproval}
            onApproveAll={approveAll}
            onRejectAll={rejectAll}
            onResetToDefaults={resetToDefaults}
            onExportJson={exportTokensAsJson}
            onImportJson={importTokensFromJson}
            notes={notes}
            onChangeNotes={setNotes}
            lastSaved={lastSaved}
            colors={activeColors}
            fontFamilyCss={activeFont.cssFamily}
          />
        )}
      </main>
    </div>
  );
};
