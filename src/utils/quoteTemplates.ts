import { ListingPlanId, QuoteRequest, QuoteTemplateId, Vendor } from '../types/rental';
import { getConfiguredPlan, loadPlatformConfig } from './monetization';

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

const paperPalette = (
 overrides: Partial<QuoteTemplatePalette> = {}
): QuoteTemplatePalette => ({
 pageBg: '#FFFFFF',
 surfaceBg: '#F8FAFC',
 headerBg: '#FFFFFF',
 headerText: '#0F172A',
 headerSubtext: '#475569',
 primary: '#0F766E',
 secondary: '#0D9488',
 ink: '#0F172A',
 muted: '#475569',
 border: '#E2E8F0',
 crestBg: '#F0FDFA',
 crestText: '#0F766E',
 crestBorder: '#0F766E',
 totalBandBg: '#F1F5F9',
 totalBandText: '#0F172A',
 ...overrides,
});

const FONTS = {
 geistSans: {
  fontLabel: 'Geist Sans · IBM Plex Mono',
  displayFont: '"Geist", -apple-system, BlinkMacSystemFont, sans-serif',
  bodyFont: '"Geist", -apple-system, BlinkMacSystemFont, sans-serif',
  pdfHeadingFont: 'helvetica' as const,
  pdfBodyFont: 'helvetica' as const,
 },
 sansMono: {
  fontLabel: 'Geist · IBM Plex Mono',
  displayFont: '"Geist", -apple-system, BlinkMacSystemFont, sans-serif',
  bodyFont: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
  pdfHeadingFont: 'helvetica' as const,
  pdfBodyFont: 'helvetica' as const,
 },
 interSans: {
  fontLabel: 'Inter · IBM Plex Mono',
  displayFont: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  bodyFont: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
  pdfHeadingFont: 'helvetica' as const,
  pdfBodyFont: 'helvetica' as const,
 },
};

const TEAL_HEADER = {
 headerBg: '#0F766E',
 headerText: '#FFFFFF',
 headerSubtext: '#CCFBF1',
 crestBg: '#115E59',
 crestText: '#FFFFFF',
 totalBandBg: '#0F766E',
 totalBandText: '#FFFFFF',
};

export const QUOTE_TEMPLATES: QuoteTemplateDefinition[] = [
 // 3 free formats, included on every plan
 {
 id: 'atelier_classic',
 name: 'Atelier Classic',
 tagline: 'Clean letterhead with teal accent rule',
 tier: 'free',
 layoutVariant: 'classic',
 ...FONTS.geistSans,
 palette: paperPalette(),
 },
 {
 id: 'nairobi_clean',
 name: 'Nairobi Grid',
 tagline: 'Structured grid with mono pricing',
 tier: 'free',
 layoutVariant: 'split_rail',
 ...FONTS.sansMono,
 palette: paperPalette({ surfaceBg: '#F8FAFC', totalBandBg: '#F1F5F9' }),
 },
 {
 id: 'safari_linen',
 name: 'Slate Letter',
 tagline: 'Soft slate panels and crisp margins',
 tier: 'free',
 layoutVariant: 'classic',
 ...FONTS.geistSans,
 palette: paperPalette({
  pageBg: '#F8FAFC',
  surfaceBg: '#F1F5F9',
  border: '#CBD5E1',
  crestBg: '#FFFFFF',
  totalBandBg: '#F1F5F9',
 }),
 },

 // Premium quotation formats
 {
 id: 'savanna_editorial',
 name: 'Teal Banner',
 tagline: 'Bold teal masthead with crisp white body',
 tier: 'premium',
 layoutVariant: 'banner',
 ...FONTS.geistSans,
 palette: paperPalette(TEAL_HEADER),
 },
 {
 id: 'executive_slate',
 name: 'Boardroom Rail',
 tagline: 'Structured rail with mono totals',
 tier: 'premium',
 layoutVariant: 'banner',
 ...FONTS.sansMono,
 palette: paperPalette({
  ...TEAL_HEADER,
  headerBg: '#1E293B',
  crestBg: '#0F766E',
  totalBandBg: '#F1F5F9',
  totalBandText: '#0F172A',
 }),
 },
 {
 id: 'botanical_conservatory',
 name: 'Conservatory Crest',
 tagline: 'Centered crest with double border',
 tier: 'premium',
 layoutVariant: 'centered',
 ...FONTS.geistSans,
 palette: paperPalette({
  pageBg: '#F8FAFC',
  surfaceBg: '#F1F5F9',
  crestBg: '#0F766E',
  crestText: '#FFFFFF',
  totalBandBg: '#0F766E',
  totalBandText: '#FFFFFF',
 }),
 },
 {
 id: 'terracotta_arch',
 name: 'Studio Arch',
 tagline: 'Teal arched header with warm amber tags',
 tier: 'premium',
 layoutVariant: 'banner',
 ...FONTS.geistSans,
 palette: paperPalette({
  pageBg: '#FFFFFF',
  surfaceBg: '#F8FAFC',
  primary: '#0F766E',
  secondary: '#D97706',
  crestText: '#0F766E',
  totalBandBg: '#F1F5F9',
 }),
 },
 {
 id: 'kensington_gold',
 name: 'Formal Seal',
 tagline: 'Deep slate seal for formal proposals',
 tier: 'premium',
 layoutVariant: 'editorial_frame',
 ...FONTS.interSans,
 palette: paperPalette({
  ...TEAL_HEADER,
  secondary: '#0D9488',
  crestBorder: '#2DD4BF',
  border: '#CBD5E1',
 }),
 },
 {
 id: 'nordic_minimal',
 name: 'Nordic Grid',
 tagline: 'Minimalist grid with hairline rules',
 tier: 'premium',
 layoutVariant: 'split_rail',
 ...FONTS.sansMono,
 palette: paperPalette({
  pageBg: '#FFFFFF',
  surfaceBg: '#F8FAFC',
  crestBg: '#0F172A',
  crestText: '#FFFFFF',
  crestBorder: '#0F172A',
  totalBandBg: '#0F172A',
  totalBandText: '#FFFFFF',
 }),
 },
 {
 id: 'royal_pavilion',
 name: 'Ceremonial Sheet',
 tagline: 'Centered layout with teal framing',
 tier: 'premium',
 layoutVariant: 'centered',
 ...FONTS.geistSans,
 palette: paperPalette({
  ...TEAL_HEADER,
  pageBg: '#F8FAFC',
  surfaceBg: '#FFFFFF',
  secondary: '#0D9488',
  crestBorder: '#CCFBF1',
 }),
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
 const plan = getConfiguredPlan(loadPlatformConfig(), planId);
 return plan.includedQuoteFormats >= QUOTE_TEMPLATES.length;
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
 if (normalized.length !== 6) return [15, 23, 42];
 const r = parseInt(normalized.slice(0, 2), 16);
 const g = parseInt(normalized.slice(2, 4), 16);
 const b = parseInt(normalized.slice(4, 6), 16);
 if ([r, g, b].some((v) => Number.isNaN(v))) return [15, 23, 42];
 return [r, g, b];
}

export function getHeaderAccent(palette: QuoteTemplatePalette): string {
 const [r, g, b] = hexToRgb(palette.headerBg);
 const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
 return luminance < 0.55 ? palette.headerSubtext : palette.secondary;
}
