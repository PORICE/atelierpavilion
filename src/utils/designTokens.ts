import type { LucideIcon } from 'lucide-react';
import {
  Armchair,
  LayoutGrid,
  Lightbulb,
  Speaker,
  Table2,
  Tent,
  UtensilsCrossed,
} from 'lucide-react';
import { ProductCategory } from '../types/rental';

export const BRAND_TOKENS = {
  primary: '#3157E8',
  primaryHover: '#2545C7',
  coral: '#F05252',
  coralDeep: '#D63838',
  yellow: '#FFC247',
  green: '#16A36A',
  greenDeep: '#118053',
  purple: '#8055D9',
  background: '#F3F0EA',
  surface: '#FFFFFF',
  textPrimary: '#20232B',
  textSecondary: '#525C6E',
  border: '#CBD2DE',
  shadowCard: '0 2px 10px rgba(32, 35, 43, 0.08)',
} as const;

export const AP_SURFACES = {
  card: 'rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] shadow-[0_2px_10px_rgba(32,35,43,0.08)]',
  cardInteractive:
    'rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] shadow-[0_2px_10px_rgba(32,35,43,0.08)] hover:border-[#3157E8]/60 hover:shadow-[0_10px_24px_rgba(32,35,43,0.12)] transition-all',
  panel:
    'rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] dark:bg-[#111318]',
  input:
    'rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F8F7F3] dark:bg-[#111318] text-[#20232B] dark:text-[#F4F5F7] placeholder:text-[#525C6E] dark:placeholder:text-[#9CA3AF] focus:border-[#3157E8] focus:bg-white dark:focus:bg-[#181B22] focus:outline-none',
  btnPrimary:
    'bg-[#3157E8] text-white hover:bg-[#2545C7] shadow-[0_2px_8px_rgba(49,87,232,0.24)] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnSecondaryCoral:
    'bg-[#D63838] text-white hover:bg-[#B82D2D] shadow-[0_2px_8px_rgba(240,82,82,0.24)] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnHighlightYellow:
    'bg-[#FFC247] text-[#20232B] hover:bg-[#F5B432] shadow-[0_2px_8px_rgba(255,194,71,0.3)] font-bold transition-colors cursor-pointer disabled:opacity-50',
  btnSuccessGreen:
    'bg-[#118053] text-white hover:bg-[#0D6A44] shadow-[0_2px_8px_rgba(22,163,106,0.24)] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnTertiary:
    'border border-[#3157E8]/50 bg-white dark:bg-[#181B22] text-[#3157E8] dark:text-[#8BA3FF] hover:bg-[#3157E8]/8 hover:border-[#3157E8] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnDestructive:
    'border border-[#F05252]/55 bg-white dark:bg-[#181B22] text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#F05252]/10 hover:border-[#F05252] font-semibold transition-colors cursor-pointer disabled:opacity-50',
  btnNeutral:
    'border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/60 hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] font-medium transition-colors cursor-pointer disabled:opacity-50',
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

export const CATEGORY_DESIGN_TOKENS: Record<
  ProductCategory | 'All',
  CategoryDesignToken
> = {
  All: {
    icon: LayoutGrid,
    shortLabel: 'All',
    accentHex: '#3157E8',
    activeClass:
      'bg-[#3157E8] text-white border-[#3157E8] shadow-[0_2px_8px_rgba(49,87,232,0.28)]',
    inactiveClass:
      'bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] border-[#CBD2DE] dark:border-[#272B36] hover:border-[#3157E8]/50 hover:text-[#3157E8] dark:hover:text-[#9DB2FF]',
    badgeClass:
      'bg-[#3157E8]/10 text-[#2545C7] dark:bg-[#3157E8]/20 dark:text-[#9DB2FF] border-[#3157E8]/25',
    iconBoxClass: 'bg-[#3157E8] text-white',
  },
  'Furniture & Seating': {
    icon: Armchair,
    shortLabel: 'Furniture',
    accentHex: '#3157E8',
    activeClass:
      'bg-[#3157E8] text-white border-[#3157E8] shadow-[0_2px_8px_rgba(49,87,232,0.28)]',
    inactiveClass:
      'bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] border-[#CBD2DE] dark:border-[#272B36] hover:border-[#3157E8]/60 hover:bg-[#3157E8]/5',
    badgeClass:
      'bg-[#3157E8]/10 text-[#2545C7] dark:bg-[#3157E8]/20 dark:text-[#9DB2FF] border-[#3157E8]/25',
    iconBoxClass: 'bg-[#3157E8] text-white',
  },
  'Lighting & Decor': {
    icon: Lightbulb,
    shortLabel: 'Lighting',
    accentHex: '#F05252',
    activeClass:
      'bg-[#D63838] text-white border-[#F05252] shadow-[0_2px_8px_rgba(240,82,82,0.28)]',
    inactiveClass:
      'bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] border-[#CBD2DE] dark:border-[#272B36] hover:border-[#F05252]/60 hover:bg-[#F05252]/5',
    badgeClass:
      'bg-[#F05252]/12 text-[#B42318] dark:bg-[#F05252]/20 dark:text-[#FCA5A5] border-[#F05252]/30',
    iconBoxClass: 'bg-[#D63838] text-white',
  },
  Tents: {
    icon: Tent,
    shortLabel: 'Tents',
    accentHex: '#FFC247',
    activeClass:
      'bg-[#FFC247] text-[#20232B] border-[#EAB030] shadow-[0_2px_8px_rgba(255,194,71,0.34)]',
    inactiveClass:
      'bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] border-[#CBD2DE] dark:border-[#272B36] hover:border-[#FFC247] hover:bg-[#FFC247]/12',
    badgeClass:
      'bg-[#FFC247]/22 text-[#7A5100] dark:bg-[#FFC247]/20 dark:text-[#FFD67A] border-[#FFC247]/55',
    iconBoxClass: 'bg-[#FFC247] text-[#20232B]',
  },
  'Linens & Tableware': {
    icon: UtensilsCrossed,
    shortLabel: 'Tableware',
    accentHex: '#16A36A',
    activeClass:
      'bg-[#118053] text-white border-[#16A36A] shadow-[0_2px_8px_rgba(22,163,106,0.28)]',
    inactiveClass:
      'bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] border-[#CBD2DE] dark:border-[#272B36] hover:border-[#16A36A]/60 hover:bg-[#16A36A]/6',
    badgeClass:
      'bg-[#16A36A]/12 text-[#0D6E47] dark:bg-[#16A36A]/20 dark:text-[#6EE7B7] border-[#16A36A]/30',
    iconBoxClass: 'bg-[#118053] text-white',
  },
  'Audio Visual': {
    icon: Speaker,
    shortLabel: 'Audio',
    accentHex: '#8055D9',
    activeClass:
      'bg-[#8055D9] text-white border-[#8055D9] shadow-[0_2px_8px_rgba(128,85,217,0.28)]',
    inactiveClass:
      'bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] border-[#CBD2DE] dark:border-[#272B36] hover:border-[#8055D9]/60 hover:bg-[#8055D9]/6',
    badgeClass:
      'bg-[#8055D9]/12 text-[#5E35B1] dark:bg-[#8055D9]/22 dark:text-[#C5ADFF] border-[#8055D9]/30',
    iconBoxClass: 'bg-[#8055D9] text-white',
  },
  Tables: {
    icon: Table2,
    shortLabel: 'Tables',
    accentHex: '#20232B',
    activeClass:
      'bg-[#20232B] text-white border-[#20232B] dark:bg-[#F4F5F7] dark:text-[#20232B] dark:border-[#F4F5F7] shadow-[0_2px_8px_rgba(32,35,43,0.2)]',
    inactiveClass:
      'bg-white dark:bg-[#181B22] text-[#20232B] dark:text-[#F4F5F7] border-[#CBD2DE] dark:border-[#272B36] hover:border-[#20232B]/40 dark:hover:border-[#525C6E] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]',
    badgeClass:
      'bg-[#20232B]/8 text-[#20232B] dark:bg-[#F4F5F7]/15 dark:text-[#F4F5F7] border-[#20232B]/18 dark:border-[#F4F5F7]/20',
    iconBoxClass:
      'bg-[#20232B] text-white dark:bg-[#F4F5F7] dark:text-[#20232B]',
  },
};

export function getCategoryToken(category: string): CategoryDesignToken {
  return (
    CATEGORY_DESIGN_TOKENS[category as ProductCategory | 'All'] ??
    CATEGORY_DESIGN_TOKENS.All
  );
}
