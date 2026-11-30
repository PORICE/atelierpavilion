import {
  COLOR_PALETTES,
  DesignSystemSnapshot,
  FONT_OPTIONS,
  RADIUS_TOKENS,
  SupportedAccent,
  SupportedFontFamily,
  SupportedRadiusScale,
} from './tokens';

export const DESIGN_STORAGE_KEY = 'atelier_design_system_approval_v1';

export function applyApprovedDesignTokens(): void {
  if (typeof document === 'undefined') return;

  let fontFamily: SupportedFontFamily = 'Geist';
  let accent: SupportedAccent = 'teal';
  let radiusScale: SupportedRadiusScale = 'subtle';

  try {
    const raw = localStorage.getItem(DESIGN_STORAGE_KEY);
    if (raw) {
      const parsed: Partial<DesignSystemSnapshot> = JSON.parse(raw);
      if (parsed.fontFamily && FONT_OPTIONS[parsed.fontFamily]) {
        fontFamily = parsed.fontFamily;
      }
      if (parsed.accent && COLOR_PALETTES[parsed.accent]) {
        accent = parsed.accent;
      }
      if (parsed.radiusScale && RADIUS_TOKENS[parsed.radiusScale]) {
        radiusScale = parsed.radiusScale;
      }
    }
  } catch {
    // Fall back to approved defaults (Geist + Teal + Subtle)
  }

  const isDark = document.documentElement.classList.contains('dark');
  const mode = isDark ? 'dark' : 'light';
  const colors = COLOR_PALETTES[accent][mode];
  const font = FONT_OPTIONS[fontFamily];
  const radius = RADIUS_TOKENS[radiusScale];

  const root = document.documentElement;
  root.style.setProperty('--font-sans', font.cssFamily);
  root.style.setProperty('--font-display', font.cssFamily);

  root.style.setProperty('--ap-primary', colors.primary);
  root.style.setProperty('--ap-primary-hover', colors.primaryHover);
  root.style.setProperty('--ap-primary-light', colors.primaryLight);
  root.style.setProperty('--ap-secondary', colors.secondary);
  root.style.setProperty('--ap-accent', colors.accent);
  root.style.setProperty('--ap-accent-light', colors.accentLight);

  root.style.setProperty('--ap-bg', colors.background);
  root.style.setProperty('--ap-surface', colors.surface);
  root.style.setProperty('--ap-surface-elevated', colors.surfaceElevated);
  root.style.setProperty('--ap-border', colors.border);
  root.style.setProperty('--ap-border-subtle', colors.borderSubtle);

  root.style.setProperty('--ap-text', colors.textPrimary);
  root.style.setProperty('--ap-text-secondary', colors.textSecondary);
  root.style.setProperty('--ap-text-muted', colors.textMuted);

  root.style.setProperty('--ap-success', colors.success);
  root.style.setProperty('--ap-warning', colors.warning);
  root.style.setProperty('--ap-danger', colors.danger);
  root.style.setProperty('--ap-info', colors.info);

  root.style.setProperty('--ap-radius-sm', radius.sm);
  root.style.setProperty('--ap-radius-md', radius.md);
  root.style.setProperty('--ap-radius-lg', radius.lg);
  root.style.setProperty('--ap-radius-xl', radius.xl);
}
