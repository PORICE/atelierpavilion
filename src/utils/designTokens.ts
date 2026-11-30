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
  primary: '#1E3A5F',
  primaryHover: '#162D4A',
  navy: '#1E3A5F',
  navyHover: '#162D4A',
  warning: '#FFC247',
  danger: '#D63838',
  background: '#F3F0EA',
  surface: '#FAF7F2',
  textPrimary: '#20232B',
  textSecondary: '#525C6E',
  border: '#CBD2DE',
} as const;

export const AP_SURFACES = {
  card: 'rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22]',
  cardInteractive:
    'rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] hover:border-[#1E3A5F] transition-colors',
  panel:
    'rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] dark:bg-[#111318]',
  input:
    'min-h-[44px] rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] dark:bg-[#111318] text-[#20232B] dark:text-[#F4F5F7] placeholder:text-[#525C6E] dark:placeholder:text-[#9CA3AF] focus:border-[#1E3A5F] focus:bg-[#FAF7F2] dark:focus:bg-[#181B22] focus:outline-none',
  btnPrimary:
    'bg-[#1E3A5F] text-white hover:bg-[#162D4A] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnSecondaryCoral:
    'bg-[#D63838] text-white hover:bg-[#B82D2D] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnHighlightYellow:
    'bg-[#FFC247] text-[#20232B] hover:bg-[#F5B432] font-bold transition-colors cursor-pointer disabled:opacity-50',
  btnSuccess:
    'bg-[#1E3A5F] text-white hover:bg-[#162D4A] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnTertiary:
    'border border-[#1E3A5F]/50 bg-[#FAF7F2] dark:bg-[#181B22] text-[#1E3A5F] dark:text-[#A8CCF5] hover:bg-[#1E3A5F]/8 hover:border-[#1E3A5F] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnDestructive:
    'border border-[#F05252]/55 bg-[#FAF7F2] dark:bg-[#181B22] text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#F05252]/10 hover:border-[#F05252] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnNeutral:
    'border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] hover:border-[#1E3A5F]/60 hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] font-medium transition-colors cursor-pointer disabled:opacity-50',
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
    accentHex: '#1E3A5F',
    activeClass:
      'bg-[#1E3A5F] text-white border-[#1E3A5F]',
    inactiveClass:
      'bg-[#FAF7F2] dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] border-[#CBD2DE] dark:border-[#272B36] hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5]',
    badgeClass:
      'bg-[#1E3A5F]/10 text-[#162D4A] dark:bg-[#1E3A5F]/25 dark:text-[#A8CCF5] border-[#1E3A5F]/25',
    iconBoxClass: 'bg-[#1E3A5F] text-white',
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
