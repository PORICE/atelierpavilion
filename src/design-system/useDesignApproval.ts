import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  SupportedFontFamily,
  SupportedAccent,
  SupportedThemeMode,
  SupportedRadiusScale,
  COLOR_PALETTES,
  FONT_OPTIONS,
  RADIUS_TOKENS,
  DesignSystemSnapshot,
} from './tokens';
import { applyApprovedDesignTokens, DESIGN_STORAGE_KEY } from './applyTokensToDom';

export type DesignStudioTab =
  | 'overview'
  | 'typography'
  | 'colors'
  | 'buttons'
  | 'icons'
  | 'components'
  | 'spacing'
  | 'previews'
  | 'approval';

export type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

export interface ApprovalsMap {
  typography: boolean | null;
  color: boolean | null;
  buttons: boolean | null;
  icons: boolean | null;
  components: boolean | null;
  spacing: boolean | null;
  overallDirection: boolean | null;
}

const STORAGE_KEY = DESIGN_STORAGE_KEY;

const DEFAULT_APPROVALS: ApprovalsMap = {
  typography: null,
  color: null,
  buttons: null,
  icons: null,
  components: null,
  spacing: null,
  overallDirection: null,
};

export function useDesignApproval() {
  const [fontFamily, setFontFamily] = useState<SupportedFontFamily>('Geist');
  const [accent, setAccent] = useState<SupportedAccent>('teal');
  const [themeMode, setThemeMode] = useState<SupportedThemeMode>('light');
  const [radiusScale, setRadiusScale] = useState<SupportedRadiusScale>('subtle');
  const [iconStrokeWidth, setIconStrokeWidth] = useState<number>(1.75);
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('desktop');
  const [activeTab, setActiveTab] = useState<DesignStudioTab>('overview');
  const [notes, setNotes] = useState<string>('');
  const [approvals, setApprovals] = useState<ApprovalsMap>(DEFAULT_APPROVALS);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  // Load from local storage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: DesignSystemSnapshot = JSON.parse(stored);
        if (parsed.fontFamily && FONT_OPTIONS[parsed.fontFamily]) setFontFamily(parsed.fontFamily);
        if (parsed.accent && COLOR_PALETTES[parsed.accent]) setAccent(parsed.accent);
        if (parsed.themeMode) setThemeMode(parsed.themeMode);
        if (parsed.radiusScale && RADIUS_TOKENS[parsed.radiusScale]) setRadiusScale(parsed.radiusScale);
        if (parsed.iconStrokeWidth) setIconStrokeWidth(parsed.iconStrokeWidth);
        if (parsed.approvedDimensions) setApprovals(parsed.approvedDimensions);
        if (parsed.notes) setNotes(parsed.notes);
        if (parsed.updatedAt) setLastSaved(parsed.updatedAt);
      }
    } catch (e) {
      console.warn('Failed to parse stored design approval state', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save to local storage whenever state changes (after load)
  useEffect(() => {
    if (!isLoaded) return;
    const now = new Date().toISOString();
    const snapshot: DesignSystemSnapshot = {
      version: '1.0.0',
      fontFamily,
      accent,
      themeMode,
      radiusScale,
      iconStrokeWidth,
      approvedDimensions: approvals,
      notes,
      updatedAt: now,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      setLastSaved(now);
      applyApprovedDesignTokens();
    } catch (e) {
      console.warn('Failed to save design approval to local storage', e);
    }
  }, [fontFamily, accent, themeMode, radiusScale, iconStrokeWidth, approvals, notes, isLoaded]);

  const setDimensionApproval = useCallback((dimension: keyof ApprovalsMap, approved: boolean | null) => {
    setApprovals((prev) => ({ ...prev, [dimension]: approved }));
  }, []);

  const approveAll = useCallback(() => {
    setApprovals({
      typography: true,
      color: true,
      buttons: true,
      icons: true,
      components: true,
      spacing: true,
      overallDirection: true,
    });
  }, []);

  const rejectAll = useCallback(() => {
    setApprovals({
      typography: false,
      color: false,
      buttons: false,
      icons: false,
      components: false,
      spacing: false,
      overallDirection: false,
    });
  }, []);

  const resetToDefaults = useCallback(() => {
    setFontFamily('Geist');
    setAccent('teal');
    setThemeMode('light');
    setRadiusScale('subtle');
    setIconStrokeWidth(1.75);
    setPreviewViewport('desktop');
    setApprovals(DEFAULT_APPROVALS);
    setNotes('');
    try {
      localStorage.removeItem(STORAGE_KEY);
      setLastSaved(null);
      applyApprovedDesignTokens();
    } catch (e) {
      /* ignore */
    }
  }, []);

  const exportTokensAsJson = useCallback(() => {
    const snapshot: DesignSystemSnapshot = {
      version: '1.0.0',
      fontFamily,
      accent,
      themeMode,
      radiusScale,
      iconStrokeWidth,
      approvedDimensions: approvals,
      notes,
      updatedAt: new Date().toISOString(),
    };
    const jsonStr = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atelier-pavilion-design-tokens-${accent}-${themeMode}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [fontFamily, accent, themeMode, radiusScale, iconStrokeWidth, approvals, notes]);

  const importTokensFromJson = useCallback((jsonString: string): boolean => {
    try {
      const parsed: DesignSystemSnapshot = JSON.parse(jsonString);
      if (parsed.fontFamily && FONT_OPTIONS[parsed.fontFamily]) setFontFamily(parsed.fontFamily);
      if (parsed.accent && COLOR_PALETTES[parsed.accent]) setAccent(parsed.accent);
      if (parsed.themeMode) setThemeMode(parsed.themeMode);
      if (parsed.radiusScale && RADIUS_TOKENS[parsed.radiusScale]) setRadiusScale(parsed.radiusScale);
      if (parsed.iconStrokeWidth) setIconStrokeWidth(parsed.iconStrokeWidth);
      if (parsed.approvedDimensions) setApprovals(parsed.approvedDimensions);
      if (parsed.notes) setNotes(parsed.notes);
      return true;
    } catch (e) {
      console.error('Failed to import design tokens', e);
      return false;
    }
  }, []);

  const activeColors = useMemo(() => COLOR_PALETTES[accent][themeMode], [accent, themeMode]);
  const activeFont = useMemo(() => FONT_OPTIONS[fontFamily], [fontFamily]);
  const activeRadius = useMemo(() => RADIUS_TOKENS[radiusScale], [radiusScale]);

  const approvalStats = useMemo(() => {
    const total = 7;
    const values = Object.values(approvals);
    const approved = values.filter((v) => v === true).length;
    const rejected = values.filter((v) => v === false).length;
    const pending = values.filter((v) => v === null).length;
    const percent = Math.round((approved / total) * 100);
    return { total, approved, rejected, pending, percent };
  }, [approvals]);

  return {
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
    activeRadius,
    approvalStats,
    lastSaved,
  };
}
