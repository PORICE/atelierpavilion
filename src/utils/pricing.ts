import {
 ListingPlan,
 ListingPlanId,
 QuoteLineItem,
 QuoteRequest,
 QuoteStatus,
 RentalDuration,
 RentalProduct,
 SellerQuoteDetails,
 Vendor,
} from '../types/rental';

export const ATA_SERVICE_CHARGE_RATE = 1;

export const LISTING_PLANS: ListingPlan[] = [
 {
 id: 'starter',
 name: 'Starter Plan',
 audience: 'For boutique suppliers',
 monthlyPriceKes: 2500,
 maxActiveProducts: 3,
 rfqUnlockFeeKes: 600,
 },
 {
 id: 'growth',
 name: 'Growth Plan',
 audience: 'For scaling rental houses',
 monthlyPriceKes: 6500,
 maxActiveProducts: 10,
 rfqUnlockFeeKes: 450,
 },
 {
 id: 'enterprise',
 name: 'Enterprise Plan',
 audience: 'For full-service production houses',
 monthlyPriceKes: 15000,
 maxActiveProducts: null,
 rfqUnlockFeeKes: 300,
 },
];

export function getListingPlan(planId?: ListingPlanId): ListingPlan {
 return LISTING_PLANS.find((p) => p.id === planId) ?? LISTING_PLANS[0];
}

export function canRevealSupplierContacts(status: QuoteStatus): boolean {
 return status === 'accepted';
}

export const RENTAL_DURATIONS: {
 id: RentalDuration;
 label: string;
 shortLabel: string;
 days: number;
 unitLabel: string;
}[] = [
 { id: '1-day', label: '1-Day', shortLabel: '1d', days: 1, unitLabel: '1-day' },
 { id: 'weekend', label: 'Weekend', shortLabel: '3d', days: 3, unitLabel: 'weekend' },
 { id: 'weekly', label: 'Weekly', shortLabel: '7d', days: 7, unitLabel: 'week' },
];

export function getDurationMeta(duration: RentalDuration) {
 return RENTAL_DURATIONS.find((d) => d.id === duration) ?? RENTAL_DURATIONS[0];
}

export function getDurationDays(duration: RentalDuration): number {
 return getDurationMeta(duration).days;
}

export function getWeeklyRate(product: RentalProduct): number {
 if (typeof product.weeklyRate === 'number' && product.weeklyRate > 0) {
 return product.weeklyRate;
 }
 return Math.round(product.dailyRate * 4.5);
}

export function getProductDurationPrice(
 product: RentalProduct,
 duration: RentalDuration
): number {
 switch (duration) {
 case 'weekend':
 return product.weekendRate;
 case 'weekly':
 return getWeeklyRate(product);
 case '1-day':
 default:
 return product.dailyRate;
 }
}

export function calculateRentalDays(startDate: string, endDate: string): number {
 if (!startDate || !endDate) return 1;
 const start = new Date(`${startDate}T00:00:00`);
 const end = new Date(`${endDate}T00:00:00`);
 if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
 const diffMs = end.getTime() - start.getTime();
 const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
 return Math.max(1, diffDays);
}

export function getEffectiveUnitRate(product: RentalProduct, rentalDays: number): number {
 if (rentalDays >= 7) {
 return Number((getWeeklyRate(product) / 7).toFixed(2));
 }
 if (rentalDays >= 3) {
 return Number((product.weekendRate / 3).toFixed(2));
 }
 return product.dailyRate;
}

export function datesOverlap(
 aStart: string,
 aEnd: string,
 bStart: string,
 bEnd: string
): boolean {
 if (!aStart || !aEnd || !bStart || !bEnd) return false;
 return aStart <= bEnd && bStart <= aEnd;
}

export function getAvailableStockForDates(
 product: RentalProduct,
 startDate: string,
 endDate: string,
 quoteRequests: QuoteRequest[],
 excludeQuoteId?: string
): number {
 let reserved = 0;
 for (const req of quoteRequests) {
 if (req.id === excludeQuoteId) continue;
 if (req.status !== 'accepted') continue;
 if (
 datesOverlap(
 startDate,
 endDate,
 req.eventContext.startDate,
 req.eventContext.endDate
 )
 ) {
 const match = req.lineItems.find((li) => li.productId === product.id);
 if (match) {
 reserved += match.quantity;
 }
 }
 }
 return Math.max(0, product.stockQty - reserved);
}

export interface CalculatedSellerTotals {
 itemsGross: number;
 lineDiscounts: number;
 itemsNet: number;
 ataServiceRate: number;
 ataServiceFee: number;
 damageWaiverAmount: number;
 logisticsSubtotal: number;
 extraDiscount: number;
 taxableSubtotal: number;
 taxAmount: number;
 finalTotal: number;
 depositDue: number;
}

export function calculateSellerQuoteTotals(
 lineItems: QuoteLineItem[],
 sellerQuote: SellerQuoteDetails
): CalculatedSellerTotals {
 let itemsGross = 0;
 let lineDiscounts = 0;

 for (const item of lineItems) {
 itemsGross += item.quotedRate * item.quantity * item.days;
 lineDiscounts += Math.max(0, item.discountAmount);
 }

 const itemsNet = Math.max(0, itemsGross - lineDiscounts);
 const ataServiceRate =
 typeof sellerQuote.ataServiceRate === 'number'
 ? sellerQuote.ataServiceRate
 : ATA_SERVICE_CHARGE_RATE;
 const ataServiceFee = itemsNet * (ataServiceRate / 100);
 const damageWaiverAmount = itemsNet * (sellerQuote.damageWaiverRate / 100);
 const logisticsSubtotal =
 Math.max(0, sellerQuote.deliveryFee) + Math.max(0, sellerQuote.setupLaborFee);
 const extraDiscount = Math.max(0, sellerQuote.extraDiscount);
 const taxableSubtotal = Math.max(
 0,
 itemsNet + ataServiceFee + damageWaiverAmount + logisticsSubtotal - extraDiscount
 );
 const taxAmount = taxableSubtotal * (sellerQuote.taxRate / 100);
 const finalTotal = taxableSubtotal + taxAmount;
 const depositDue = Math.max(0, sellerQuote.securityDeposit);

 return {
 itemsGross,
 lineDiscounts,
 itemsNet,
 ataServiceRate,
 ataServiceFee,
 damageWaiverAmount,
 logisticsSubtotal,
 extraDiscount,
 taxableSubtotal,
 taxAmount,
 finalTotal,
 depositDue,
 };
}

export function calculateVendorEstimate(
 items: { product: RentalProduct; quantity: number; duration?: RentalDuration }[],
 fallbackRentalDays: number,
 vendor?: Vendor
) {
 let itemsSubtotal = 0;
 for (const { product, quantity, duration } of items) {
 if (duration) {
 itemsSubtotal += getProductDurationPrice(product, duration) * quantity;
 } else {
 const rate = getEffectiveUnitRate(product, fallbackRentalDays);
 itemsSubtotal += rate * quantity * fallbackRentalDays;
 }
 }
 const ataServiceRate = ATA_SERVICE_CHARGE_RATE;
 const ataServiceFee = itemsSubtotal * (ataServiceRate / 100);
 const taxRate = vendor ? vendor.defaultTaxRate : 16;
 const estimatedTax = (itemsSubtotal + ataServiceFee) * (taxRate / 100);
 const estimatedTotal = itemsSubtotal + ataServiceFee + estimatedTax;
 return {
 itemsSubtotal,
 ataServiceRate,
 ataServiceFee,
 estimatedTax,
 estimatedTotal,
 };
}

export function formatCurrency(amount: number): string {
 const rounded = Math.round(amount * 100) / 100;
 const hasDecimals = Math.abs(rounded % 1) > 0.001;
 const formatted = new Intl.NumberFormat('en-KE', {
 minimumFractionDigits: hasDecimals ? 2 : 0,
 maximumFractionDigits: hasDecimals ? 2 : 0,
 }).format(rounded);
 return `KES ${formatted}`;
}

export function formatDateShort(dateStr: string): string {
 if (!dateStr) return 'N/A';
 const parsed = new Date(`${dateStr}T00:00:00`);
 if (Number.isNaN(parsed.getTime())) return dateStr;
 return new Intl.DateTimeFormat('en-GB', {
 day: 'numeric',
 month: 'short',
 year: 'numeric',
 }).format(parsed);
}

export function addDaysIso(baseDate: string, days: number): string {
  const date = new Date(`${baseDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return baseDate;
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export interface GuestCapacityHint {
  recommendedQty: number;
  label: string;
}

export function getGuestCapacitySuggestion(
  product: RentalProduct,
  guestCount: number
): GuestCapacityHint | null {
  if (!guestCount || guestCount <= 0) return null;
  const minQty = Math.max(1, product.minOrderQty || 1);

  if (product.category === 'Furniture & Seating') {
    const isLounge = /sofa|lounge|set|couch|loveseat/i.test(product.name);
    const seatsPerUnit = isLounge ? 3 : 1;
    const raw = Math.ceil(guestCount / seatsPerUnit);
    const recommendedQty = Math.max(minQty, raw);
    return {
      recommendedQty,
      label: isLounge
        ? `~${recommendedQty} sets for ${guestCount} guests`
        : `Fits ${guestCount} guests (${recommendedQty} seats)`,
    };
  }

  if (product.category === 'Tables') {
    const isCocktail = /cocktail|highboy|bar/i.test(product.name);
    const seatsPerTable = isCocktail ? 4 : 8;
    const recommendedQty = Math.max(minQty, Math.ceil(guestCount / seatsPerTable));
    return {
      recommendedQty,
      label: `~${recommendedQty} tables for ${guestCount} guests`,
    };
  }

  if (product.category === 'Linens & Tableware') {
    const isLinen = /cloth|runner|napkin|overlay/i.test(product.name);
    const isNapkin = /napkin|plate|cutlery|glass|charger/i.test(product.name);
    const recommendedQty = isNapkin
      ? Math.max(minQty, guestCount)
      : isLinen
        ? Math.max(minQty, Math.ceil(guestCount / 8))
        : Math.max(minQty, Math.ceil(guestCount / 10));
    return {
      recommendedQty,
      label: `${recommendedQty} recommended for ${guestCount} guests`,
    };
  }

  if (product.category === 'Tents') {
    const capMatch = product.dimensions.match(/(\d+)\s*[x×]\s*(\d+)\s*m/i);
    const areaSqm = capMatch ? Number(capMatch[1]) * Number(capMatch[2]) : 100;
    const banquetGuestsPerTent = Math.max(20, Math.floor(areaSqm / 1.5));
    const recommendedQty = Math.max(1, Math.ceil(guestCount / banquetGuestsPerTent));
    return {
      recommendedQty,
      label:
        recommendedQty === 1
          ? `1 unit fits up to ~${banquetGuestsPerTent} banquet guests`
          : `${recommendedQty} bays recommended for ${guestCount} guests`,
    };
  }

  return null;
}

export function getValidityCountdownLabel(validUntilIso: string): {
  text: string;
  tone: 'neutral' | 'warning' | 'expired';
} {
  if (!validUntilIso) return { text: 'Valid dates pending', tone: 'neutral' };
  const target = new Date(`${validUntilIso}T23:59:59`);
  if (Number.isNaN(target.getTime())) {
    return { text: `Valid until ${validUntilIso}`, tone: 'neutral' };
  }
  const now = new Date();
  const diffDays = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return {
      text: `Expired ${Math.abs(diffDays)}d ago`,
      tone: 'expired',
    };
  }
  if (diffDays === 0) {
    return { text: 'Expires today', tone: 'warning' };
  }
  if (diffDays <= 4) {
    return { text: `Expires in ${diffDays}d`, tone: 'warning' };
  }
  return { text: `${diffDays}d validity left`, tone: 'neutral' };
}
