export type SupportedFontFamily =
  | 'Geist'
  | 'Inter'
  | 'IBM Plex Sans'
  | 'Plus Jakarta Sans';

export type SupportedAccent = 'teal' | 'violet' | 'amber' | 'pink';

export type SupportedThemeMode = 'light' | 'dark';

export type SupportedRadiusScale = 'sharp' | 'subtle' | 'rounded';

export interface FontFamilyDefinition {
  id: SupportedFontFamily;
  name: string;
  cssFamily: string;
  category: 'Geometric Neo-Grotesque' | 'Neutral Grotesque' | 'Industrial Humanist' | 'Modern High-Readability';
  description: string;
  recommendedFor: string;
  readabilityScore: 'Exceptional (99/100)' | 'Industry Standard (98/100)' | 'Technical Clarity (97/100)' | 'Warm Editorial (96/100)';
}

export const FONT_OPTIONS: Record<SupportedFontFamily, FontFamilyDefinition> = {
  Geist: {
    id: 'Geist',
    name: 'Geist Sans',
    cssFamily: '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    category: 'Modern High-Readability',
    description: 'Engineered by Vercel for high-precision density, razor-sharp geometric terminals, and immaculate digital UI scannability.',
    recommendedFor: 'Modern dashboards, high-volume equipment matrices, financial numbers, and restrained editorial rental commerce.',
    readabilityScore: 'Exceptional (99/100)',
  },
  Inter: {
    id: 'Inter',
    name: 'Inter',
    cssFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    category: 'Neutral Grotesque',
    description: 'The global benchmark for web applications. High x-height, wide apertures, and flawless letter distinction even at 11px micro-copy.',
    recommendedFor: 'General customer marketplace, booking checkout, customer care tickets, and dense operational tables.',
    readabilityScore: 'Industry Standard (98/100)',
  },
  'IBM Plex Sans': {
    id: 'IBM Plex Sans',
    name: 'IBM Plex Sans',
    cssFamily: '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    category: 'Industrial Humanist',
    description: 'Corporate yet warm, with engineered mechanical rhythm and distinctive curves that evoke architectural precision and logistics trust.',
    recommendedFor: 'Equipment logistics, warehouse dispatch schedules, RFQ specification sheets, and formal quote PDFs.',
    readabilityScore: 'Technical Clarity (97/100)',
  },
  'Plus Jakarta Sans': {
    id: 'Plus Jakarta Sans',
    name: 'Plus Jakarta Sans',
    cssFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    category: 'Geometric Neo-Grotesque',
    description: 'Contemporary geometric sans with warm humanist proportions. Conveys modern luxury, friendliness, and high-end hospitality.',
    recommendedFor: 'Luxury wedding & gala rentals, supplier storefronts, catalog presentation, and brand storytelling.',
    readabilityScore: 'Warm Editorial (96/100)',
  },
};

export interface SemanticColorSet {
  primary: string;
  primaryHover: string;
  primaryLight: string;
  secondary: string;
  secondaryHover: string;
  accent: string;
  accentHover: string;
  accentLight: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  danger: string;
  dangerLight: string;
  info: string;
  infoLight: string;
  disabled: string;
  disabledText: string;
}

export const COLOR_PALETTES: Record<SupportedAccent, { light: SemanticColorSet; dark: SemanticColorSet; label: string; mood: string }> = {
  teal: {
    label: 'Modern Precision Teal',
    mood: 'Cool, architectural, understated luxury and operational precision.',
    light: {
      primary: '#0F766E', // teal-700
      primaryHover: '#115E59', // teal-800
      primaryLight: '#F0FDFA', // teal-50
      secondary: '#1E293B', // slate-800
      secondaryHover: '#0F172A',
      accent: '#0D9488', // teal-600
      accentHover: '#0F766E',
      accentLight: '#CCFBF1', // teal-100
      background: '#F8FAFC', // slate-50
      surface: '#FFFFFF',
      surfaceElevated: '#F1F5F9', // slate-100
      border: '#E2E8F0', // slate-200
      borderSubtle: '#F1F5F9',
      textPrimary: '#0F172A', // slate-900
      textSecondary: '#475569', // slate-600
      textMuted: '#94A3B8', // slate-400
      success: '#059669', // emerald-600
      successLight: '#ECFDF5',
      warning: '#D97706', // amber-600
      warningLight: '#FFFBEB',
      danger: '#DC2626', // red-600
      dangerLight: '#FEF2F2',
      info: '#0284C7', // sky-600
      infoLight: '#F0F9FF',
      disabled: '#E2E8F0',
      disabledText: '#94A3B8',
    },
    dark: {
      primary: '#14B8A6', // teal-500
      primaryHover: '#2DD4BF', // teal-400
      primaryLight: '#134E4A',
      secondary: '#E2E8F0',
      secondaryHover: '#FFFFFF',
      accent: '#2DD4BF',
      accentHover: '#5EEAD4',
      accentLight: '#042F2E',
      background: '#090D16', // deep midnight
      surface: '#111827', // gray-900
      surfaceElevated: '#1F2937', // gray-800
      border: '#1F2937',
      borderSubtle: '#161F2E',
      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      textMuted: '#64748B',
      success: '#34D399',
      successLight: '#064E3B',
      warning: '#FBBF24',
      warningLight: '#451A03',
      danger: '#F87171',
      dangerLight: '#450A0A',
      info: '#38BDF8',
      infoLight: '#082F49',
      disabled: '#1F2937',
      disabledText: '#64748B',
    },
  },
  violet: {
    label: 'Atelier Regal Violet',
    mood: 'Artistic, refined, prestigious gala and premier private event curation.',
    light: {
      primary: '#6D28D9', // violet-700
      primaryHover: '#5B21B6',
      primaryLight: '#F5F3FF',
      secondary: '#1E293B',
      secondaryHover: '#0F172A',
      accent: '#7C3AED',
      accentHover: '#6D28D9',
      accentLight: '#EDE9FE',
      background: '#FAF9FC',
      surface: '#FFFFFF',
      surfaceElevated: '#F5F3FF',
      border: '#E4E0EC',
      borderSubtle: '#F1EFF8',
      textPrimary: '#1E1B2E',
      textSecondary: '#524F64',
      textMuted: '#9A96AA',
      success: '#059669',
      successLight: '#ECFDF5',
      warning: '#D97706',
      warningLight: '#FFFBEB',
      danger: '#DC2626',
      dangerLight: '#FEF2F2',
      info: '#6366F1',
      infoLight: '#EEF2FF',
      disabled: '#E5E7EB',
      disabledText: '#9CA3AF',
    },
    dark: {
      primary: '#A78BFA',
      primaryHover: '#C4B5FD',
      primaryLight: '#2E1065',
      secondary: '#F1F5F9',
      secondaryHover: '#FFFFFF',
      accent: '#8B5CF6',
      accentHover: '#A78BFA',
      accentLight: '#1E1B4B',
      background: '#0B0914',
      surface: '#151324',
      surfaceElevated: '#211D38',
      border: '#2A2445',
      borderSubtle: '#1C1930',
      textPrimary: '#FAF5FF',
      textSecondary: '#A7A3B8',
      textMuted: '#716C85',
      success: '#34D399',
      successLight: '#064E3B',
      warning: '#FBBF24',
      warningLight: '#451A03',
      danger: '#F87171',
      dangerLight: '#450A0A',
      info: '#818CF8',
      infoLight: '#1E1B4B',
      disabled: '#211D38',
      disabledText: '#716C85',
    },
  },
  amber: {
    label: 'Artisanal Warm Amber',
    mood: 'Warm champagne, luxury pavilion tents, heirloom woods and celebratory gold.',
    light: {
      primary: '#B45309', // amber-700
      primaryHover: '#92400E',
      primaryLight: '#FFFBEB',
      secondary: '#1C1917', // warm stone-900
      secondaryHover: '#0C0A09',
      accent: '#D97706',
      accentHover: '#B45309',
      accentLight: '#FEF3C7',
      background: '#FAF8F5',
      surface: '#FFFFFF',
      surfaceElevated: '#F5F1EB',
      border: '#E8E2D8',
      borderSubtle: '#F2EDE4',
      textPrimary: '#292524',
      textSecondary: '#57534E',
      textMuted: '#A8A29E',
      success: '#15803D',
      successLight: '#F0FDF4',
      warning: '#D97706',
      warningLight: '#FFFBEB',
      danger: '#B91C1C',
      dangerLight: '#FEF2F2',
      info: '#0369A1',
      infoLight: '#F0F9FF',
      disabled: '#E7E5E4',
      disabledText: '#A8A29E',
    },
    dark: {
      primary: '#FBBF24',
      primaryHover: '#FDE68A',
      primaryLight: '#451A03',
      secondary: '#FAFAF9',
      secondaryHover: '#FFFFFF',
      accent: '#F59E0B',
      accentHover: '#FBBF24',
      accentLight: '#291804',
      background: '#0C0A09',
      surface: '#171412',
      surfaceElevated: '#24201D',
      border: '#332C27',
      borderSubtle: '#211C18',
      textPrimary: '#FAFAF9',
      textSecondary: '#A8A29E',
      textMuted: '#78716C',
      success: '#4ADE80',
      successLight: '#052E16',
      warning: '#FCD34D',
      warningLight: '#3D1D02',
      danger: '#F87171',
      dangerLight: '#3B0A0A',
      info: '#38BDF8',
      infoLight: '#082F49',
      disabled: '#24201D',
      disabledText: '#78716C',
    },
  },
  pink: {
    label: 'Couture Celebration Pink',
    mood: 'Vibrant couture, festival excitement, romantic florals, and modern banquet energy.',
    light: {
      primary: '#BE185D', // pink-700
      primaryHover: '#9D174D',
      primaryLight: '#FDF2F8',
      secondary: '#18181B',
      secondaryHover: '#09090B',
      accent: '#DB2777',
      accentHover: '#BE185D',
      accentLight: '#FCE7F3',
      background: '#FAFAFB',
      surface: '#FFFFFF',
      surfaceElevated: '#FDF2F8',
      border: '#E8DFE5',
      borderSubtle: '#F4EEF2',
      textPrimary: '#1F1219',
      textSecondary: '#5A4652',
      textMuted: '#A08E99',
      success: '#059669',
      successLight: '#ECFDF5',
      warning: '#D97706',
      warningLight: '#FFFBEB',
      danger: '#DC2626',
      dangerLight: '#FEF2F2',
      info: '#6366F1',
      infoLight: '#EEF2FF',
      disabled: '#E5E7EB',
      disabledText: '#9CA3AF',
    },
    dark: {
      primary: '#F472B6',
      primaryHover: '#FBCFE8',
      primaryLight: '#500724',
      secondary: '#FAFAFA',
      secondaryHover: '#FFFFFF',
      accent: '#EC4899',
      accentHover: '#F472B6',
      accentLight: '#3A051A',
      background: '#0D080B',
      surface: '#1A1016',
      surfaceElevated: '#281722',
      border: '#381F2F',
      borderSubtle: '#24141E',
      textPrimary: '#FDF2F8',
      textSecondary: '#A8929E',
      textMuted: '#786570',
      success: '#34D399',
      successLight: '#064E3B',
      warning: '#FBBF24',
      warningLight: '#451A03',
      danger: '#F87171',
      dangerLight: '#450A0A',
      info: '#818CF8',
      infoLight: '#1E1B4B',
      disabled: '#281722',
      disabledText: '#786570',
    },
  },
};

export interface SpacingToken {
  token: string;
  pixels: number;
  rem: string;
  usageRole: string;
}

export const SPACING_TOKENS: SpacingToken[] = [
  { token: '4px', pixels: 4, rem: '0.25rem', usageRole: 'Compact inline tags, badge icon margins, nested element gaps' },
  { token: '8px', pixels: 8, rem: '0.5rem', usageRole: 'Form control internal gaps, button icon spacing, item stack separation' },
  { token: '12px', pixels: 12, rem: '0.75rem', usageRole: 'Button horizontal padding (sm), card interior compact headers' },
  { token: '16px', pixels: 16, rem: '1.0rem', usageRole: 'Standard card interior padding, input field padding, table cell padding' },
  { token: '20px', pixels: 20, rem: '1.25rem', usageRole: 'Spacious card interior padding, primary button horizontal padding (lg)' },
  { token: '24px', pixels: 24, rem: '1.5rem', usageRole: 'Grid gap between cards, dashboard widget margins, modal interior padding' },
  { token: '32px', pixels: 32, rem: '2.0rem', usageRole: 'Section header-to-content spacing, container outer margins' },
  { token: '40px', pixels: 40, rem: '2.5rem', usageRole: 'Major section vertical separation, hero component spacing' },
  { token: '48px', pixels: 48, rem: '3.0rem', usageRole: 'Page header-to-body margin, large landing page segment breaks' },
  { token: '64px', pixels: 64, rem: '4.0rem', usageRole: 'Hero vertical breathing room, footer top separation on desktop' },
];

export const RADIUS_TOKENS: Record<SupportedRadiusScale, { sm: string; md: string; lg: string; xl: string; full: string; label: string; description: string }> = {
  sharp: {
    label: 'Sharp Architectural (0px – 6px)',
    description: 'Disciplined, Swiss minimalist, architectural and engineered industrial feel.',
    sm: '2px',
    md: '4px',
    lg: '6px',
    xl: '8px',
    full: '9999px',
  },
  subtle: {
    label: 'Subtle Restraint (4px – 10px) — Recommended',
    description: 'Balanced modern software. Clean geometry without child-like bubble shapes.',
    sm: '4px',
    md: '8px',
    lg: '10px',
    xl: '12px',
    full: '9999px',
  },
  rounded: {
    label: 'Soft Hospitality (8px – 16px)',
    description: 'Warm, approachable, friendly hospitality and lifestyle rental aesthetic.',
    sm: '6px',
    md: '12px',
    lg: '16px',
    xl: '20px',
    full: '9999px',
  },
};

export interface DesignSystemSnapshot {
  version: string;
  fontFamily: SupportedFontFamily;
  accent: SupportedAccent;
  themeMode: SupportedThemeMode;
  radiusScale: SupportedRadiusScale;
  iconStrokeWidth: number;
  approvedDimensions: {
    typography: boolean | null;
    color: boolean | null;
    buttons: boolean | null;
    icons: boolean | null;
    components: boolean | null;
    spacing: boolean | null;
    overallDirection: boolean | null;
  };
  notes: string;
  updatedAt: string;
}
