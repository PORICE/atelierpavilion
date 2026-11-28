import { ListingPlanId, QuoteRequest, QuoteTemplateId, Vendor } from '../types/rental';

export type QuoteLayoutVariant =
  | 'classic'
  | 'banner'
  | 'centered'
  | 'split_rail'
  | 'editorial_frame';

export interface QuoteTemplatePalette {
  pageBg: string;
  surfaceBg: string;
  headerBg: string;
  headerText: string;
  headerSubtext: string;
  primary: string;
  secondary: string;
  ink: string;
  muted: string;
  border: string;
  crestBg: string;
  crestText: string;
  crestBorder: string;
  totalBandBg: string;
  totalBandText: string;
}

export interface QuoteTemplateDefinition {
  id: QuoteTemplateId;
  name: string;
  tagline: string;
  tier: 'free' | 'premium';
  layoutVariant: QuoteLayoutVariant;
  fontLabel: string;
  displayFont: string;
  bodyFont: string;
  pdfHeadingFont: 'times' | 'helvetica';
  pdfBodyFont: 'times' | 'helvetica';
  palette: QuoteTemplatePalette;
}

export const QUOTE_TEMPLATES: QuoteTemplateDefinition[] = [
  // ── 3 FREE FORMATS (Included on Starter, Growth & Enterprise) ────────────────
  {
    id: 'atelier_classic',
    name: 'Atelier Classic',
    tagline: 'Warm ivory stationery with forest emerald accents and serif letterhead',
    tier: 'free',
    layoutVariant: 'classic',
    fontLabel: 'Cormorant Garamond · Plus Jakarta Sans',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    pdfHeadingFont: 'times',
    pdfBodyFont: 'helvetica',
    palette: {
      pageBg: '#FFFFFF',
      surfaceBg: '#FAF8F5',
      headerBg: '#FFFFFF',
      headerText: '#1C1917',
      headerSubtext: '#6B645C',
      primary: '#1C4532',
      secondary: '#9A7B4F',
      ink: '#1C1917',
      muted: '#6B645C',
      border: '#E4DDD3',
      crestBg: '#FAF8F5',
      crestText: '#1C4532',
      crestBorder: '#9A7B4F',
      totalBandBg: '#FAF8F5',
      totalBandText: '#1C1917',
    },
  },
  {
    id: 'nairobi_clean',
    name: 'Nairobi Clean',
    tagline: 'Crisp geometric corporate layout with cool slate hierarchy and tabular grid',
    tier: 'free',
    layoutVariant: 'split_rail',
    fontLabel: 'Plus Jakarta Sans · IBM Plex Mono',
    displayFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    pdfHeadingFont: 'helvetica',
    pdfBodyFont: 'helvetica',
    palette: {
      pageBg: '#FFFFFF',
      surfaceBg: '#F8FAFC',
      headerBg: '#F8FAFC',
      headerText: '#0F172A',
      headerSubtext: '#475569',
      primary: '#0F172A',
      secondary: '#3B82F6',
      ink: '#0F172A',
      muted: '#475569',
      border: '#E2E8F0',
      crestBg: '#0F172A',
      crestText: '#FFFFFF',
      crestBorder: '#CBD5E1',
      totalBandBg: '#F1F5F9',
      totalBandText: '#0F172A',
    },
  },
  {
    id: 'safari_linen',
    name: 'Safari Linen',
    tagline: 'Sunlit sandstone tones with warm antique brass headings and gentle contrast',
    tier: 'free',
    layoutVariant: 'classic',
    fontLabel: 'Lora · Plus Jakarta Sans',
    displayFont: '"Lora", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    pdfHeadingFont: 'times',
    pdfBodyFont: 'helvetica',
    palette: {
      pageBg: '#FFFDF9',
      surfaceBg: '#F7F1E7',
      headerBg: '#FFFDF9',
      headerText: '#292018',
      headerSubtext: '#6E5D4F',
      primary: '#8C6239',
      secondary: '#B48A5A',
      ink: '#292018',
      muted: '#6E5D4F',
      border: '#E6DAC8',
      crestBg: '#F7F1E7',
      crestText: '#8C6239',
      crestBorder: '#C9B191',
      totalBandBg: '#F7F1E7',
      totalBandText: '#292018',
    },
  },

  // ── 7 PREMIUM FORMATS (Exclusive to Growth & Enterprise Plans) ───────────────
  {
    id: 'savanna_editorial',
    name: 'Savanna Editorial',
    tagline: 'Full-bleed forest emerald header banner with champagne gold crest & highlights',
    tier: 'premium',
    layoutVariant: 'banner',
    fontLabel: 'Cormorant Garamond · Plus Jakarta Sans',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    pdfHeadingFont: 'times',
    pdfBodyFont: 'helvetica',
    palette: {
      pageBg: '#FFFFFF',
      surfaceBg: '#F4F7F5',
      headerBg: '#1C4532',
      headerText: '#FFFFFF',
      headerSubtext: '#D8E6DF',
      primary: '#1C4532',
      secondary: '#D4AF6A',
      ink: '#17231C',
      muted: '#53635A',
      border: '#D6E0DA',
      crestBg: '#133123',
      crestText: '#E8CC8E',
      crestBorder: '#D4AF6A',
      totalBandBg: '#1C4532',
      totalBandText: '#FFFFFF',
    },
  },
  {
    id: 'executive_slate',
    name: 'Executive Slate',
    tagline: 'Midnight navy boardroom proposal with silver rulework and shaded ledger',
    tier: 'premium',
    layoutVariant: 'banner',
    fontLabel: 'Manrope · IBM Plex Mono',
    displayFont: '"Manrope", -apple-system, BlinkMacSystemFont, sans-serif',
    bodyFont: '"Manrope", -apple-system, BlinkMacSystemFont, sans-serif',
    pdfHeadingFont: 'helvetica',
    pdfBodyFont: 'helvetica',
    palette: {
      pageBg: '#FFFFFF',
      surfaceBg: '#F1F5F9',
      headerBg: '#0F172A',
      headerText: '#F8FAFC',
      headerSubtext: '#CBD5E1',
      primary: '#1E293B',
      secondary: '#0284C7',
      ink: '#0F172A',
      muted: '#475569',
      border: '#CBD5E1',
      crestBg: '#1E293B',
      crestText: '#F8FAFC',
      crestBorder: '#64748B',
      totalBandBg: '#0F172A',
      totalBandText: '#F8FAFC',
    },
  },
  {
    id: 'botanical_conservatory',
    name: 'Botanical Conservatory',
    tagline: 'Centered garden-estate crest with symmetrical double-rule conservatory frame',
    tier: 'premium',
    layoutVariant: 'centered',
    fontLabel: 'Playfair Display · Lora',
    displayFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"Lora", Georgia, serif',
    pdfHeadingFont: 'times',
    pdfBodyFont: 'times',
    palette: {
      pageBg: '#FCFDFB',
      surfaceBg: '#EFF4F0',
      headerBg: '#EFF4F0',
      headerText: '#1F362D',
      headerSubtext: '#4D655B',
      primary: '#2D4A3E',
      secondary: '#7C9A82',
      ink: '#1F362D',
      muted: '#4D655B',
      border: '#C9D8CE',
      crestBg: '#2D4A3E',
      crestText: '#F7FAF8',
      crestBorder: '#7C9A82',
      totalBandBg: '#2D4A3E',
      totalBandText: '#FFFFFF',
    },
  },
  {
    id: 'terracotta_arch',
    name: 'Terracotta Arch',
    tagline: 'Warm clay studio letterhead with terracotta accents and tactile warmth',
    tier: 'premium',
    layoutVariant: 'banner',
    fontLabel: 'Lora · Plus Jakarta Sans',
    displayFont: '"Lora", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    pdfHeadingFont: 'times',
    pdfBodyFont: 'helvetica',
    palette: {
      pageBg: '#FFFDFB',
      surfaceBg: '#FBF3EE',
      headerBg: '#8C3F2B',
      headerText: '#FFFFFF',
      headerSubtext: '#F7DDD4',
      primary: '#8C3F2B',
      secondary: '#D98A6C',
      ink: '#2B1B16',
      muted: '#6E554D',
      border: '#EAD6CC',
      crestBg: '#6F2F1E',
      crestText: '#FBE8E0',
      crestBorder: '#E7A991',
      totalBandBg: '#8C3F2B',
      totalBandText: '#FFFFFF',
    },
  },
  {
    id: 'kensington_gold',
    name: 'Kensington Gold',
    tagline: 'Obsidian black-tie gala proposal framed in burnished gold seal work',
    tier: 'premium',
    layoutVariant: 'editorial_frame',
    fontLabel: 'Playfair Display · Plus Jakarta Sans',
    displayFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    pdfHeadingFont: 'times',
    pdfBodyFont: 'helvetica',
    palette: {
      pageBg: '#FFFFFF',
      surfaceBg: '#FAF7F0',
      headerBg: '#18181B',
      headerText: '#FAF7F0',
      headerSubtext: '#D4C39B',
      primary: '#18181B',
      secondary: '#B68D40',
      ink: '#18181B',
      muted: '#52525B',
      border: '#DFD2B5',
      crestBg: '#18181B',
      crestText: '#E7C882',
      crestBorder: '#B68D40',
      totalBandBg: '#18181B',
      totalBandText: '#F5E7C4',
    },
  },
  {
    id: 'nordic_minimal',
    name: 'Nordic Minimal',
    tagline: 'Airy Swiss architectural grid with structured metadata rail and crisp spacing',
    tier: 'premium',
    layoutVariant: 'split_rail',
    fontLabel: 'Manrope · IBM Plex Mono',
    displayFont: '"Manrope", -apple-system, BlinkMacSystemFont, sans-serif',
    bodyFont: '"Manrope", -apple-system, BlinkMacSystemFont, sans-serif',
    pdfHeadingFont: 'helvetica',
    pdfBodyFont: 'helvetica',
    palette: {
      pageBg: '#FFFFFF',
      surfaceBg: '#F4F4F5',
      headerBg: '#FFFFFF',
      headerText: '#18181B',
      headerSubtext: '#71717A',
      primary: '#18181B',
      secondary: '#52525B',
      ink: '#18181B',
      muted: '#52525B',
      border: '#D4D4D8',
      crestBg: '#F4F4F5',
      crestText: '#18181B',
      crestBorder: '#18181B',
      totalBandBg: '#18181B',
      totalBandText: '#FFFFFF',
    },
  },
  {
    id: 'royal_pavilion',
    name: 'Royal Pavilion',
    tagline: 'Ceremonial burgundy plum & cream banquet sheet with signature seal',
    tier: 'premium',
    layoutVariant: 'centered',
    fontLabel: 'Cormorant Garamond · Lora',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Lora", Georgia, serif',
    pdfHeadingFont: 'times',
    pdfBodyFont: 'times',
    palette: {
      pageBg: '#FFFCFA',
      surfaceBg: '#F9F0F3',
      headerBg: '#4A1C2E',
      headerText: '#FFF8FA',
      headerSubtext: '#ECCCD8',
      primary: '#4A1C2E',
      secondary: '#C19A5B',
      ink: '#27121A',
      muted: '#664854',
      border: '#E2CDD5',
      crestBg: '#361321',
      crestText: '#F5DEC2',
      crestBorder: '#C19A5B',
      totalBandBg: '#4A1C2E',
      totalBandText: '#FFF8FA',
    },
  },
];

export function getQuoteTemplate(id?: QuoteTemplateId): QuoteTemplateDefinition {
  return QUOTE_TEMPLATES.find((t) => t.id === id) ?? QUOTE_TEMPLATES[0];
}

export function isQuoteTemplateUnlocked(
  templateId: QuoteTemplateId,
  planId?: ListingPlanId
): boolean {
  const tpl = getQuoteTemplate(templateId);
  if (tpl.tier === 'free') return true;
  return planId === 'growth' || planId === 'enterprise';
}

export function resolveQuoteTemplateId(
  vendor?: Vendor,
  quote?: QuoteRequest,
  overrideTemplateId?: QuoteTemplateId
): QuoteTemplateId {
  if (overrideTemplateId) return overrideTemplateId;
  if (quote?.sellerQuote?.templateId) return quote.sellerQuote.templateId;
  if (vendor?.quoteTemplateId) return vendor.quoteTemplateId;
  return 'atelier_classic';
}

export function getVendorInitials(name?: string): string {
  const cleaned = (name ?? 'Atelier Pavilion')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  if (!cleaned) return 'AP';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return words[0].slice(0, 2).toUpperCase();
}

export function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '').trim();
  if (normalized.length !== 6) return [28, 25, 23];
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return [28, 25, 23];
  return [r, g, b];
}
