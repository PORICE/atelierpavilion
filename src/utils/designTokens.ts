import type { LucideIcon } from 'lucide-react';
import {
  Armchair,
  LayoutGrid,
  Lightbulb,
  Music2,
  Speaker,
  Table2,
  Tent,
  UtensilsCrossed,
} from 'lucide-react';
import { ProductCategory } from '../types/rental';

export const BRAND_TOKENS = {
  primary: '#0F766E',
  primaryHover: '#115E59',
  accent: '#0D9488',
  success: '#059669',
  warning: '#D97706',
  danger: '#DC2626',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceElevated: '#F1F5F9',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
} as const;

export const AP_SURFACES = {
  card: 'rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827]',
  cardInteractive:
    'rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:border-[var(--ap-primary,#0F766E)] transition-colors',
  panel:
    'rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16]',
  input:
    'min-h-[42px] rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#090D16] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:border-[var(--ap-primary,#0F766E)] focus:outline-none',
  btnPrimary:
    'rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] text-white hover:bg-[var(--ap-primary-hover,#115E59)] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnSecondaryCoral:
    'rounded-[var(--ap-radius-md,8px)] bg-[#DC2626] text-white hover:bg-[#B91C1C] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnHighlightYellow:
    'rounded-[var(--ap-radius-md,8px)] bg-[#D97706] text-white hover:bg-[#B45309] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnSuccess:
    'rounded-[var(--ap-radius-md,8px)] bg-[#059669] text-white hover:bg-[#047857] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnTertiary:
    'rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/40 dark:border-[#14B8A6]/40 bg-white dark:bg-[#111827] text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#F0FDFA] dark:hover:bg-[#134E4A]/40 font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnDestructive:
    'rounded-[var(--ap-radius-md,8px)] border border-[#DC2626]/40 bg-white dark:bg-[#111827] text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/50 font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnNeutral:
    'rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[var(--ap-primary,#0F766E)]/60 hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] font-medium transition-colors cursor-pointer disabled:opacity-50',
} as const;

export interface CategoryDesignToken {
  icon: LucideIcon;
  shortLabel: string;
  accentHex: string;
  activeClass: string;
  inactiveClass: string;
  badgeClass: string;
  iconBoxClass: string;
}

function makeCategoryToken(
  icon: LucideIcon,
  shortLabel: string
): CategoryDesignToken {
  return {
    icon,
    shortLabel,
    accentHex: '#0F766E',
    activeClass:
      'bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-[#042F2E] border-[#0F766E] dark:border-[#14B8A6]',
    inactiveClass:
      'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC] border-[#E2E8F0] dark:border-[#1F2937] hover:border-[#0F766E] dark:hover:border-[#14B8A6] hover:text-[#0F766E] dark:hover:text-[#2DD4BF]',
    badgeClass:
      'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/60 dark:text-[#2DD4BF] border-[#0F766E]/25 dark:border-[#14B8A6]/30',
    iconBoxClass: 'bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-[#042F2E]',
  };
}

export const CATEGORY_DESIGN_TOKENS: Record<
  ProductCategory | 'All',
  CategoryDesignToken
> = {
  All: makeCategoryToken(LayoutGrid, 'All'),
  'Furniture & Seating': makeCategoryToken(Armchair, 'Furniture'),
  'Lighting & Decor': makeCategoryToken(Lightbulb, 'Lighting'),
  Tents: makeCategoryToken(Tent, 'Tents'),
  'Linens & Tableware': makeCategoryToken(UtensilsCrossed, 'Tableware'),
  'Audio Visual': makeCategoryToken(Speaker, 'Audio'),
  Tables: makeCategoryToken(Table2, 'Tables'),
  'Entertainment & Attractions': makeCategoryToken(Music2, 'Entertainment'),
};

export function getCategoryToken(category: string): CategoryDesignToken {
  return (
    CATEGORY_DESIGN_TOKENS[category as ProductCategory | 'All'] ??
    CATEGORY_DESIGN_TOKENS.All
  );
}
