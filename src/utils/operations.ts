import {
  AlertStateEntry,
  OperationalReminder,
  QuoteLineItem,
  QuoteRequest,
  RentalDispatch,
  RentalProduct,
  TeamCapability,
  TeamMember,
  TeamRolePreset,
  Vendor,
} from '../types/rental';
import { datesOverlap } from './pricing';

export const TEAM_CAPABILITY_LIST: {
 id: TeamCapability;
 label: string;
 description: string;
}[] = [
 {
 id: 'approve_quotes',
 label: 'Approve & Send Quotes',
 description: 'Unlock RFQs, adjust rates, and send final quotations to planners',
 },
 {
 id: 'manage_inventory',
 label: 'Add & Edit Products',
 description: 'Create catalog listings, update stock totals, and publish/archive items',
 },
 {
 id: 'manage_dispatches',
 label: 'Log Rentals & Dispatches',
 description: 'Record outgoing bookings, setup schedules, and mark equipment returned',
 },
 {
 id: 'manage_team',
 label: 'Manage Team & Permissions',
 description: 'Add staff members and assign or revoke administrative capabilities',
 },
 {
 id: 'manage_billing',
 label: 'Plans, Stripe & Wallet',
 description: 'Manage monthly subscriptions, Stripe cards, and Ata Wallet top-ups',
 },
 {
 id: 'edit_shop_kyc',
 label: 'Shop Profile & KYC',
 description: 'Update company logo, quotation stationery, terms, and KYC details',
 },
];

export const ROLE_PRESET_INFO: Record<
 TeamRolePreset,
 { label: string; summary: string; capabilities: TeamCapability[] }
> = {
 owner: {
 label: 'Owner / Director',
 summary: 'Full administrative control across quotes, inventory, dispatches, team, and billing',
 capabilities: [
 'approve_quotes',
 'manage_inventory',
 'manage_dispatches',
 'manage_team',
 'manage_billing',
 'edit_shop_kyc',
 ],
 },
 operations_manager: {
 label: 'Operations Manager',
 summary: 'Approves quotes, manages inventory & dispatches, and coordinates team members',
 capabilities: [
 'approve_quotes',
 'manage_inventory',
 'manage_dispatches',
 'manage_team',
 ],
 },
 sales_coordinator: {
 label: 'Sales & Quote Coordinator',
 summary: 'Approves/sends quotations and logs customer rental dispatches',
 capabilities: ['approve_quotes', 'manage_dispatches'],
 },
 warehouse_lead: {
 label: 'Warehouse & Dispatch Lead',
 summary: 'Adds products, logs outgoing gear, and marks setups and returns',
 capabilities: ['manage_inventory', 'manage_dispatches'],
 },
 accountant: {
 label: 'Billing & Finance',
 summary: 'Manages Stripe subscriptions, wallet credits, and reviews billing',
 capabilities: ['manage_billing'],
 },
 custom: {
 label: 'Custom Role',
 summary: 'Tailored mix of selected administrative capabilities',
 capabilities: ['manage_dispatches'],
 },
};

export function buildDefaultOwnerMember(vendor: {
 id: string;
 name: string;
 contactEmail: string;
 phone: string;
 kycDetails?: { directorName?: string };
}): TeamMember {
 return {
 id: `member-${vendor.id}-owner`,
 name: vendor.kycDetails?.directorName?.trim() || `${vendor.name} Owner`,
 email: vendor.contactEmail,
 phone: vendor.phone,
 rolePreset: 'owner',
 capabilities: [...ROLE_PRESET_INFO.owner.capabilities],
 isActive: true,
 addedAt: '2026-01-15T09:00:00Z',
 };
}

export function getVendorTeamMembers(vendor: Vendor): TeamMember[] {
 if (vendor.teamMembers && vendor.teamMembers.length > 0) {
 return vendor.teamMembers;
 }
 return [buildDefaultOwnerMember(vendor)];
}

export function getActiveTeamMember(vendor: Vendor): TeamMember {
 const members = getVendorTeamMembers(vendor);
 const found = members.find((m) => m.id === vendor.activeMemberId && m.isActive);
 return found ?? members.find((m) => m.isActive) ?? members[0];
}

export function hasMemberCapability(
 member: TeamMember | undefined,
 capability: TeamCapability
): boolean {
 if (!member || !member.isActive) return false;
 if (member.rolePreset === 'owner') return true;
 return member.capabilities.includes(capability);
}

export function getLocalTodayIso(): string {
 const now = new Date();
 const y = now.getFullYear();
 const m = String(now.getMonth() + 1).padStart(2, '0');
 const d = String(now.getDate()).padStart(2, '0');
 return `${y}-${m}-${d}`;
}

export function diffDaysBetweenIso(fromIso: string, toIso: string): number {
 const from = new Date(`${fromIso}T00:00:00`);
 const to = new Date(`${toIso}T00:00:00`);
 if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
 return Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

export interface ProductStockAllocation {
 totalQty: number;
 outOnSiteQty: number;
 scheduledQty: number;
 availableQty: number;
}

export function getProductStockAllocation(
 product: RentalProduct,
 dispatches: RentalDispatch[]
): ProductStockAllocation {
 let outOnSiteQty = 0;
 let scheduledQty = 0;

 for (const dispatch of dispatches) {
 if (dispatch.vendorId !== product.vendorId) continue;
 if (dispatch.status === 'returned') continue;

 for (const item of dispatch.items) {
 if (item.productId !== product.id) continue;
 if (
 dispatch.status === 'out_on_site' ||
 dispatch.status === 'collection_due'
 ) {
 outOnSiteQty += item.quantity;
 } else if (dispatch.status === 'scheduled') {
 scheduledQty += item.quantity;
 }
 }
 }

 return {
 totalQty: product.stockQty,
 outOnSiteQty,
 scheduledQty,
 availableQty: Math.max(0, product.stockQty - outOnSiteQty),
 };
}

export type AlertUrgency =
 | 'overdue_collection'
 | 'collection_today'
 | 'setup_today'
 | 'upcoming_setup'
 | 'custom_reminder';

export interface DerivedOperationalAlert {
 id: string;
 vendorId: string;
 urgency: AlertUrgency;
 urgencyRank: number;
 title: string;
 subtitle: string;
 dueDate: string;
 dueTime?: string;
 renterName?: string;
 renterPhone?: string;
 venueAddress?: string;
 quoteValueKes?: number;
 itemSummary?: string;
 dispatch?: RentalDispatch;
 reminder?: OperationalReminder;
 isSnoozed: boolean;
}

export function deriveOperationalAlerts(params: {
 vendorId: string;
 dispatches: RentalDispatch[];
 reminders: OperationalReminder[];
 alertStates: Record<string, AlertStateEntry>;
 todayIso?: string;
}): DerivedOperationalAlert[] {
 const todayIso = params.todayIso ?? getLocalTodayIso();
 const alerts: DerivedOperationalAlert[] = [];

 for (const dispatch of params.dispatches) {
 if (dispatch.vendorId !== params.vendorId) continue;
 if (dispatch.status === 'returned') continue;

 const itemSummary = dispatch.items
 .map((i) => `${i.quantity} × ${i.productName}`)
 .join(', ');

 // 1. Setup alerts for scheduled dispatches
 if (dispatch.status === 'scheduled') {
 const daysUntilSetup = diffDaysBetweenIso(todayIso, dispatch.setupDate);
 if (daysUntilSetup <= 2) {
 const alertId = `setup:${dispatch.id}`;
 const state = params.alertStates[alertId];
 if (state?.dismissed) continue;
 const isSnoozed = Boolean(
 state?.snoozedUntil && state.snoozedUntil > todayIso
 );
 const isTodayOrPast = daysUntilSetup <= 0;

 alerts.push({
 id: alertId,
 vendorId: dispatch.vendorId,
 urgency: isTodayOrPast ? 'setup_today' : 'upcoming_setup',
 urgencyRank: isTodayOrPast ? 2 : 3,
 title:
 daysUntilSetup < 0
 ? `Setup Overdue (${Math.abs(daysUntilSetup)}d): ${dispatch.eventName}`
 : daysUntilSetup === 0
 ? `Setup Today at ${dispatch.setupTime}: ${dispatch.eventName}`
 : `Upcoming Setup in ${daysUntilSetup}d (${dispatch.setupDate}): ${dispatch.eventName}`,
 subtitle: `Deliver & set up at ${dispatch.venueAddress} for ${dispatch.renterName}`,
 dueDate: dispatch.setupDate,
 dueTime: dispatch.setupTime,
 renterName: dispatch.renterName,
 renterPhone: dispatch.renterPhone,
 venueAddress: dispatch.venueAddress,
 quoteValueKes: dispatch.quoteValueKes,
 itemSummary,
 dispatch,
 isSnoozed,
 });
 }
 }

 // 2. Collection alerts for active out_on_site or collection_due dispatches
 if (
 dispatch.status === 'out_on_site' ||
 dispatch.status === 'collection_due'
 ) {
 const daysUntilCollection = diffDaysBetweenIso(
 todayIso,
 dispatch.collectionDate
 );

 if (daysUntilCollection <= 1 || dispatch.status === 'collection_due') {
 const alertId = `collect:${dispatch.id}`;
 const state = params.alertStates[alertId];
 if (state?.dismissed) continue;
 const isSnoozed = Boolean(
 state?.snoozedUntil && state.snoozedUntil > todayIso
 );

 const isOverdue = daysUntilCollection < 0;
 const isToday = daysUntilCollection === 0;

 alerts.push({
 id: alertId,
 vendorId: dispatch.vendorId,
 urgency: isOverdue
 ? 'overdue_collection'
 : isToday
 ? 'collection_today'
 : 'upcoming_setup',
 urgencyRank: isOverdue ? 0 : isToday ? 1 : 3,
 title: isOverdue
 ? `Overdue Collection (${Math.abs(daysUntilCollection)}d late): ${dispatch.eventName}`
 : isToday
 ? `Collection Due Today at ${dispatch.collectionTime}: ${dispatch.eventName}`
 : `Collection Tomorrow (${dispatch.collectionTime}): ${dispatch.eventName}`,
 subtitle: `Pick up from ${dispatch.venueAddress} · Client ${dispatch.renterName}`,
 dueDate: dispatch.collectionDate,
 dueTime: dispatch.collectionTime,
 renterName: dispatch.renterName,
 renterPhone: dispatch.renterPhone,
 venueAddress: dispatch.venueAddress,
 quoteValueKes: dispatch.quoteValueKes,
 itemSummary,
 dispatch,
 isSnoozed,
 });
 }
 }
 }

 for (const reminder of params.reminders) {
 if (reminder.vendorId !== params.vendorId || reminder.completed) continue;
 const state = params.alertStates[reminder.id];
 if (state?.dismissed) continue;
 const isSnoozed = Boolean(
 state?.snoozedUntil && state.snoozedUntil > todayIso
 );
 const daysAway = diffDaysBetweenIso(todayIso, reminder.dueDate);

 alerts.push({
 id: reminder.id,
 vendorId: reminder.vendorId,
 urgency: 'custom_reminder',
 urgencyRank: daysAway < 0 ? 1 : daysAway === 0 ? 2 : 4,
 title: reminder.title,
 subtitle: reminder.notes || 'Custom operational shop reminder',
 dueDate: reminder.dueDate,
 dueTime: reminder.dueTime,
 reminder,
 isSnoozed,
 });
 }

  return alerts.sort((a, b) => {
    if (a.isSnoozed !== b.isSnoozed) return a.isSnoozed ? 1 : -1;
    if (a.urgencyRank !== b.urgencyRank) return a.urgencyRank - b.urgencyRank;
    return a.dueDate.localeCompare(b.dueDate);
  });
}

export interface QuoteItemStockConflict {
  productId: string;
  productName: string;
  requestedQty: number;
  stockQty: number;
  committedQty: number;
  remainingBeforeQuote: number;
  shortfall: number;
  overlappingEvents: string[];
}

export function getCommittedStockConflictForQuote(params: {
  quoteId: string;
  vendorId: string;
  startDate: string;
  endDate: string;
  draftItems: QuoteLineItem[];
  products: RentalProduct[];
  dispatches: RentalDispatch[];
  quoteRequests: QuoteRequest[];
}): Record<string, QuoteItemStockConflict> {
  const result: Record<string, QuoteItemStockConflict> = {};
  const {
    quoteId,
    vendorId,
    startDate,
    endDate,
    draftItems,
    products,
    dispatches,
    quoteRequests,
  } = params;

  if (!startDate || !endDate) return result;

  const productMap = new Map<string, RentalProduct>();
  for (const p of products) productMap.set(p.id, p);

  // Track committed quantities per product from overlapping non-returned dispatches
  // and overlapping accepted quotes (deduplicating dispatches that originated from a quoteId).
  const committedByProduct = new Map<
    string,
    { qty: number; sources: Set<string> }
  >();
  const syncedQuoteIds = new Set<string>();

  for (const d of dispatches) {
    if (d.vendorId !== vendorId) continue;
    if (d.status === 'returned') continue;
    if (d.quoteId === quoteId) continue;
    if (!datesOverlap(startDate, endDate, d.setupDate, d.collectionDate)) continue;
    if (d.quoteId) syncedQuoteIds.add(d.quoteId);

    for (const item of d.items) {
      const entry = committedByProduct.get(item.productId) ?? {
        qty: 0,
        sources: new Set<string>(),
      };
      entry.qty += item.quantity;
      entry.sources.add(`${d.eventName} (${d.id})`);
      committedByProduct.set(item.productId, entry);
    }
  }

  for (const q of quoteRequests) {
    if (q.vendorId !== vendorId) continue;
    if (q.id === quoteId) continue;
    if (q.status !== 'accepted') continue;
    if (syncedQuoteIds.has(q.id)) continue;
    if (!datesOverlap(startDate, endDate, q.eventContext.startDate, q.eventContext.endDate)) {
      continue;
    }
    for (const item of q.lineItems) {
      const entry = committedByProduct.get(item.productId) ?? {
        qty: 0,
        sources: new Set<string>(),
      };
      entry.qty += item.quantity;
      entry.sources.add(`${q.eventContext.eventName} (${q.id})`);
      committedByProduct.set(item.productId, entry);
    }
  }

  for (const item of draftItems) {
    const product = productMap.get(item.productId);
    if (!product) continue;
    const committed = committedByProduct.get(item.productId);
    const committedQty = committed?.qty ?? 0;
    const remainingBeforeQuote = Math.max(0, product.stockQty - committedQty);
    const totalNeeded = item.quantity + committedQty;

    if (totalNeeded > product.stockQty) {
      result[item.productId] = {
        productId: item.productId,
        productName: item.productName,
        requestedQty: item.quantity,
        stockQty: product.stockQty,
        committedQty,
        remainingBeforeQuote,
        shortfall: totalNeeded - product.stockQty,
        overlappingEvents: committed ? Array.from(committed.sources) : [],
      };
    }
  }

  return result;
}
