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
 pageBg: '#FAF7F2',
 surfaceBg: '#F1EBE1',
 headerBg: '#FAF7F2',
 headerText: '#191714',
 headerSubtext: '#635B50',
 primary: '#1E3A5F',
 secondary: '#7A5D34',
 ink: '#191714',
 muted: '#635B50',
 border: '#DCD3C6',
 crestBg: '#EDE7DC',
 crestText: '#1E3A5F',
 crestBorder: '#7A5D34',
 totalBandBg: '#EDE7DC',
 totalBandText: '#191714',
 ...overrides,
});

const FONTS = {
 serifSans: {
 fontLabel: 'Cormorant Garamond · Plus Jakarta Sans',
 displayFont: '"Cormorant Garamond", Georgia, serif',
 bodyFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
 pdfHeadingFont: 'times' as const,
 pdfBodyFont: 'helvetica' as const,
 },
 sansMono: {
 fontLabel: 'Plus Jakarta Sans · IBM Plex Mono',
 displayFont: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
 bodyFont: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
 pdfHeadingFont: 'helvetica' as const,
 pdfBodyFont: 'helvetica' as const,
 },
 serifMono: {
 fontLabel: 'Cormorant Garamond · IBM Plex Mono',
 displayFont: '"Cormorant Garamond", Georgia, serif',
 bodyFont: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
 pdfHeadingFont: 'times' as const,
 pdfBodyFont: 'helvetica' as const,
 },
};

const NAVY_HEADER = {
 headerBg: '#1E3A5F',
 headerText: '#F2EEE7',
 headerSubtext: '#DCD3C6',
 crestBg: '#162D4A',
 crestText: '#F2EEE7',
 totalBandBg: '#1E3A5F',
 totalBandText: '#F2EEE7',
};

export const QUOTE_TEMPLATES: QuoteTemplateDefinition[] = [
 // 3 free formats, included on every plan
 {
 id: 'atelier_classic',
 name: 'Atelier Classic',
 tagline: 'Warm paper letterhead with a navy rule and restrained serif headings',
 tier: 'free',
 layoutVariant: 'classic',
 ...FONTS.serifSans,
 palette: paperPalette(),
 },
 {
 id: 'nairobi_clean',
 name: 'Nairobi Grid',
 tagline: 'Tabular layout with mono figures and a quiet navy hierarchy',
 tier: 'free',
 layoutVariant: 'split_rail',
 ...FONTS.sansMono,
 palette: paperPalette({ surfaceBg: '#F6F2EC', totalBandBg: '#EDE7DC' }),
 },
 {
 id: 'safari_linen',
 name: 'Linen Letter',
 tagline: 'Layered ivory panels with brass details and generous margins',
 tier: 'free',
 layoutVariant: 'classic',
 ...FONTS.serifSans,
 palette: paperPalette({
 pageBg: '#F6F2EC',
 surfaceBg: '#EDE7DC',
 border: '#C9BFB2',
 crestBg: '#F1EBE1',
 totalBandBg: '#EDE7DC',
 }),
 },

 // 10 quotation formats, unlocked on Growth and Business Pro
 {
 id: 'savanna_editorial',
 name: 'Editorial Banner',
 tagline: 'Editorial masthead with a navy banner and paper-toned body',
 tier: 'premium',
 layoutVariant: 'banner',
 ...FONTS.serifSans,
 palette: paperPalette(NAVY_HEADER),
 },
 {
 id: 'executive_slate',
 name: 'Boardroom Rail',
 tagline: 'Structured side rail with mono totals and navy accents',
 tier: 'premium',
 layoutVariant: 'banner',
 ...FONTS.sansMono,
 palette: paperPalette({
 ...NAVY_HEADER,
 headerBg: '#162D4A',
 crestBg: '#1E3A5F',
 totalBandBg: '#EDE7DC',
 totalBandText: '#191714',
 }),
 },
 {
 id: 'botanical_conservatory',
 name: 'Conservatory Crest',
 tagline: 'Centered crest layout with a double hairline frame',
 tier: 'premium',
 layoutVariant: 'centered',
 ...FONTS.serifSans,
 palette: paperPalette({
 pageBg: '#F6F2EC',
 surfaceBg: '#EDE7DC',
 crestBg: '#1E3A5F',
 crestText: '#F2EEE7',
 totalBandBg: '#1E3A5F',
 totalBandText: '#F2EEE7',
 }),
 },
 {
 id: 'terracotta_arch',
 name: 'Studio Arch',
 tagline: 'Warm arched letterhead with brass labels and paper panels',
 tier: 'premium',
 layoutVariant: 'banner',
 ...FONTS.serifSans,
 palette: paperPalette({
 pageBg: '#F6F2EC',
 surfaceBg: '#F1EBE1',
 primary: '#7A5D34',
 crestText: '#7A5D34',
 totalBandBg: '#EDE7DC',
 }),
 },
 {
 id: 'kensington_gold',
 name: 'Formal Seal',
 tagline: 'Deep navy seal and brass rules for formal client proposals',
 tier: 'premium',
 layoutVariant: 'editorial_frame',
 ...FONTS.serifMono,
 palette: paperPalette({
 ...NAVY_HEADER,
 secondary: '#7A5D34',
 crestBorder: '#7A5D34',
 border: '#C9BFB2',
 }),
 },
 {
 id: 'nordic_minimal',
 name: 'Nordic Grid',
 tagline: 'Spacious grid with mono metadata and thin hairline rules',
 tier: 'premium',
 layoutVariant: 'split_rail',
 ...FONTS.sansMono,
 palette: paperPalette({
 pageBg: '#F6F2EC',
 surfaceBg: '#FAF7F2',
 crestBg: '#191714',
 crestText: '#F2EEE7',
 crestBorder: '#191714',
 totalBandBg: '#191714',
 totalBandText: '#F2EEE7',
 }),
 },
 {
 id: 'royal_pavilion',
 name: 'Ceremonial Sheet',
 tagline: 'Centered ceremonial layout with navy and brass detailing',
 tier: 'premium',
 layoutVariant: 'centered',
 ...FONTS.serifSans,
 palette: paperPalette({
 ...NAVY_HEADER,
 pageBg: '#F6F2EC',
 surfaceBg: '#F1EBE1',
 secondary: '#7A5D34',
 crestBorder: '#7A5D34',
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
 if (normalized.length !== 6) return [28, 25, 23];
 const r = parseInt(normalized.slice(0, 2), 16);
 const g = parseInt(normalized.slice(2, 4), 16);
 const b = parseInt(normalized.slice(4, 6), 16);
 if ([r, g, b].some((v) => Number.isNaN(v))) return [28, 25, 23];
 return [r, g, b];
}

export function getHeaderAccent(palette: QuoteTemplatePalette): string {
 const [r, g, b] = hexToRgb(palette.headerBg);
 const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
 return luminance < 0.55 ? palette.headerSubtext : palette.secondary;
}
