import {
  BillingTransaction,
  ListingPlan,
  ListingPlanId,
  PlatformConfig,
  PlatformEmployee,
  PlatformPermission,
  PlatformRole,
  ProductCategory,
  QuoteRequest,
  RentalProduct,
  RfqFeeBreakdown,
  RfqPayment,
  Vendor,
} from '../types/rental';

export const PLATFORM_CONFIG_STORAGE_KEY = 'atelier_pavilion_platform_config_v1';
export const PLATFORM_ADMIN_TOKEN_KEY = 'atelier_pavilion_platform_admin_token_v1';

export type PlatformAction =
  | 'verify_rfq_payment'
  | 'fail_rfq_payment'
  | 'request_rfq_refund'
  | 'approve_approval'
  | 'reject_approval'
  | 'update_platform_config'
  | 'invite_employee'
  | 'update_employee';

export function getPlatformAdminToken(): string {
  try {
    return sessionStorage.getItem(PLATFORM_ADMIN_TOKEN_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setPlatformAdminToken(token: string): void {
  try {
    const trimmed = token.trim();
    if (trimmed) sessionStorage.setItem(PLATFORM_ADMIN_TOKEN_KEY, trimmed);
    else sessionStorage.removeItem(PLATFORM_ADMIN_TOKEN_KEY);
  } catch {
    // Session storage may be unavailable in private browsing modes.
  }
}

export function canViewRfqContacts(
  quote: Pick<QuoteRequest, 'id' | 'vendorId' | 'isUnlockedBySeller'>,
  payments: RfqPayment[]
): boolean {
  return (
    quote.isUnlockedBySeller === true &&
    payments.some(
      (payment) =>
        payment.quoteId === quote.id &&
        payment.vendorId === quote.vendorId &&
        payment.status === 'verified'
    )
  );
}

export async function authorizePlatformAction(input: {
  action: PlatformAction;
  entityType: string;
  entityId: string;
  details: string;
  actorName: string;
  department?: string;
}): Promise<{ authorized: boolean; message?: string }> {
  const token = getPlatformAdminToken();
  if (!token) {
    return {
      authorized: false,
      message: 'Enter the server admin token in Superadmin before performing this action.',
    };
  }
  try {
    const response = await fetch('/api/platform/authorize-action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-platform-admin-token': token,
      },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { message?: string };
      return {
        authorized: false,
        message: body.message ?? 'Server authorization was denied.',
      };
    }
    return { authorized: true };
  } catch {
    return { authorized: false, message: 'Unable to reach the platform authorization server.' };
  }
}

const DEFAULT_CATEGORY_FALLBACK_FEES: Record<ProductCategory, number> = {
  Tents: 150,
  'Furniture & Seating': 100,
  Tables: 100,
  'Audio Visual': 200,
  'Linens & Tableware': 80,
  'Lighting & Decor': 150,
  'Entertainment & Attractions': 200,
};

const DEFAULT_PLANS: ListingPlan[] = [
  {
    id: 'free',
    name: 'Free Entry',
    audience: 'New suppliers testing the marketplace',
    monthlyPriceKes: 0,
    maxActiveProducts: 3,
    rfqUnlockFeeKes: 50,
    maxStaffAccounts: 1,
    maxLocations: 1,
    features: [
      'Basic business profile',
      'Basic storefront',
      'Ordinary customer inquiries',
      'RFQ previews',
      'Unlock RFQs through individual payments',
    ],
    includedQuoteFormats: 3,
    prioritySupport: false,
    apiAccess: false,
    isActive: true,
  },
  {
    id: 'starter',
    name: 'Starter',
    audience: 'Small rental businesses',
    monthlyPriceKes: 1000,
    maxActiveProducts: 15,
    rfqUnlockFeeKes: 50,
    maxStaffAccounts: 1,
    maxLocations: 1,
    features: [
      'Business profile and storefront',
      'Product image uploads',
      'Rental descriptions and pricing',
      'Basic inventory management',
      'Booking management',
      'Customer messaging',
      'Basic analytics',
      'RFQ notifications',
      'Unlock RFQs separately',
    ],
    includedQuoteFormats: 3,
    prioritySupport: false,
    apiAccess: false,
    isActive: true,
  },
  {
    id: 'growth',
    name: 'Growth',
    audience: 'Growing rental businesses',
    monthlyPriceKes: 2500,
    maxActiveProducts: 75,
    rfqUnlockFeeKes: 50,
    maxStaffAccounts: 3,
    maxLocations: 1,
    features: [
      'Everything in Starter',
      'Advanced inventory management',
      'Availability calendar',
      'Up to 3 staff accounts',
      'Advanced analytics',
      'Booking history',
      'Quote management',
      'Performance insights',
      'Downloadable reports',
      'Listing performance statistics',
    ],
    includedQuoteFormats: 10,
    prioritySupport: false,
    apiAccess: false,
    isActive: true,
  },
  {
    id: 'enterprise',
    name: 'Business Pro',
    audience: 'Established and corporate suppliers',
    monthlyPriceKes: 4000,
    maxActiveProducts: 250,
    rfqUnlockFeeKes: 50,
    maxStaffAccounts: 10,
    maxLocations: 10,
    features: [
      'Everything in Growth',
      'Up to 10 staff accounts',
      'Multiple business locations',
      'Advanced business analytics',
      'Staff permissions',
      'Advanced booking management',
      'Customer relationship management tools',
      'Inventory performance reports',
      'Exportable reports',
      'Priority support',
      'API and integrations where available',
    ],
    includedQuoteFormats: 10,
    prioritySupport: true,
    apiAccess: true,
    isActive: true,
  },
];

export function createDefaultPlatformConfig(): PlatformConfig {
  return {
    version: 1,
    plans: DEFAULT_PLANS.map((plan) => ({ ...plan, features: [...plan.features] })),
    rfq: {
      rate: 0.005,
      minFeeKes: 50,
      maxFeeKes: 3000,
      fallbackByCategory: { ...DEFAULT_CATEGORY_FALLBACK_FEES },
      distributionLimit: 8,
      requireModerationApproval: true,
    },
    taxRatePercent: 0,
    paymentProviderChargesNote:
      'Provider charges, taxes and settlement fees are disclosed before payment where applicable.',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  };
}

function isPlatformConfig(value: unknown): value is PlatformConfig {
  if (!value || typeof value !== 'object') return false;
  const config = value as Partial<PlatformConfig>;
  return (
    Array.isArray(config.plans) &&
    Boolean(config.rfq) &&
    typeof config.rfq?.rate === 'number' &&
    typeof config.rfq?.minFeeKes === 'number' &&
    typeof config.rfq?.maxFeeKes === 'number'
  );
}

export const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  superadmin: 'Superadmin / Owner',
  executive: 'Executive',
  finance_manager: 'Finance Manager',
  finance_officer: 'Finance Officer',
  moderator_manager: 'Moderator Manager',
  moderator: 'Moderator',
  customer_care_manager: 'Customer Care Manager',
  customer_care_agent: 'Customer Care Agent',
  operations_manager: 'Operations Manager',
  technical_administrator: 'Technical Administrator',
};

export const PLATFORM_ROLE_PERMISSIONS: Record<PlatformRole, PlatformPermission[]> = {
  superadmin: ['view', 'create', 'edit', 'approve', 'reject', 'refund', 'export', 'delete', 'suspend', 'configure'],
  executive: ['view', 'export'],
  finance_manager: ['view', 'create', 'edit', 'approve', 'reject', 'refund', 'export'],
  finance_officer: ['view', 'create', 'edit', 'export'],
  moderator_manager: ['view', 'create', 'edit', 'approve', 'reject', 'suspend', 'export'],
  moderator: ['view', 'create', 'edit'],
  customer_care_manager: ['view', 'create', 'edit', 'approve', 'export'],
  customer_care_agent: ['view', 'create', 'edit'],
  operations_manager: ['view', 'create', 'edit', 'export', 'suspend'],
  technical_administrator: ['view', 'create', 'edit', 'configure', 'export'],
};

export function createDefaultPlatformEmployees(): PlatformEmployee[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'emp_owner',
      name: 'Atelier Administrator',
      email: 'owner@atelierpavilion.co.ke',
      department: 'Executive',
      role: 'superadmin',
      permissions: PLATFORM_ROLE_PERMISSIONS.superadmin,
      isActive: true,
      mfaEnabled: true,
      createdAt: now,
    },
    {
      id: 'emp_finance_manager',
      name: 'Finance Manager',
      email: 'finance@atelierpavilion.co.ke',
      department: 'Finance',
      role: 'finance_manager',
      managerId: 'emp_owner',
      permissions: PLATFORM_ROLE_PERMISSIONS.finance_manager,
      isActive: true,
      mfaEnabled: true,
      createdAt: now,
    },
    {
      id: 'emp_moderation_manager',
      name: 'Trust & Safety Manager',
      email: 'moderation@atelierpavilion.co.ke',
      department: 'Moderation',
      role: 'moderator_manager',
      managerId: 'emp_owner',
      permissions: PLATFORM_ROLE_PERMISSIONS.moderator_manager,
      isActive: true,
      mfaEnabled: true,
      createdAt: now,
    },
    {
      id: 'emp_support_manager',
      name: 'Customer Care Manager',
      email: 'support@atelierpavilion.co.ke',
      department: 'Customer Care',
      role: 'customer_care_manager',
      managerId: 'emp_owner',
      permissions: PLATFORM_ROLE_PERMISSIONS.customer_care_manager,
      isActive: true,
      mfaEnabled: true,
      createdAt: now,
    },
  ];
}

export function loadPlatformConfig(): PlatformConfig {
  const fallback = createDefaultPlatformConfig();
  try {
    const raw = localStorage.getItem(PLATFORM_CONFIG_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!isPlatformConfig(parsed)) return fallback;
    return {
      ...fallback,
      ...parsed,
      rfq: {
        ...fallback.rfq,
        ...parsed.rfq,
        fallbackByCategory: {
          ...fallback.rfq.fallbackByCategory,
          ...(parsed.rfq.fallbackByCategory ?? {}),
        },
      },
    };
  } catch {
    return fallback;
  }
}

export function savePlatformConfig(config: PlatformConfig): void {
  try {
    localStorage.setItem(PLATFORM_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors.
  }
}

export function getConfiguredPlan(
  config: PlatformConfig,
  planId?: ListingPlanId
): ListingPlan {
  return config.plans.find((plan) => plan.id === planId) ?? config.plans[0];
}

export interface RfqFeeInput {
  declaredBudgetKes?: number;
  budgetMinKes?: number;
  budgetMaxKes?: number;
  category?: ProductCategory;
}

export function calculateRfqUnlockFee(
  input: RfqFeeInput,
  config: PlatformConfig
): RfqFeeBreakdown {
  const declared = Number(input.declaredBudgetKes ?? 0);
  const min = Number(input.budgetMinKes ?? 0);
  const max = Number(input.budgetMaxKes ?? 0);
  const midpoint = min > 0 && max >= min ? (min + max) / 2 : 0;
  const basisValue = declared > 0 ? declared : midpoint;

  if (basisValue > 0) {
    const raw = basisValue * config.rfq.rate;
    const feeKes = Math.round(
      Math.min(Math.max(raw, config.rfq.minFeeKes), config.rfq.maxFeeKes)
    );
    const usedMidpoint = declared <= 0 && midpoint > 0;
    return {
      feeKes,
      declaredValueKes: Math.round(basisValue),
      basis: usedMidpoint ? 'budget_range_midpoint' : 'declared_budget',
      formula: usedMidpoint
        ? `0.5% of budget range midpoint (KES ${Math.round(midpoint).toLocaleString('en-KE')})`
        : `0.5% of declared estimated budget (KES ${Math.round(declared).toLocaleString('en-KE')})`,
      rangeMidpointUsed: usedMidpoint,
    };
  }

  const fallback =
    (input.category && config.rfq.fallbackByCategory[input.category]) ||
    config.rfq.minFeeKes;
  return {
    feeKes: Math.round(fallback),
    declaredValueKes: 0,
    basis: 'category_fallback',
    formula: `Predefined ${input.category ?? 'general'} category fee; no usable budget was supplied`,
    categoryFallbackKes: Math.round(fallback),
  };
}

export function validateRfqQuality(quote: QuoteRequest): {
  score: number;
  issues: string[];
  passed: boolean;
} {
  const issues: string[] = [];
  const ctx = quote.eventContext;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(quote.renterEmail.trim());
  const phoneOk = quote.renterPhone.replace(/\D/g, '').length >= 9;
  const budgetOk =
    (Number(quote.declaredBudgetKes ?? 0) > 0) ||
    (Number(quote.budgetMinKes ?? 0) > 0 && Number(quote.budgetMaxKes ?? 0) > 0);
  const quantityOk = quote.lineItems.every((item) => item.quantity > 0);

  if (!quote.renterName.trim()) issues.push('Customer name is missing');
  if (!emailOk) issues.push('Valid customer email is missing');
  if (!phoneOk) issues.push('Valid customer phone is missing');
  if (!ctx.eventName.trim()) issues.push('Event name is missing');
  if (!ctx.startDate) issues.push('Event date is missing');
  if (!ctx.venueAddress.trim()) issues.push('General event location is missing');
  if (!quote.lineItems.length) issues.push('Required rental categories are missing');
  if (!quantityOk) issues.push('Required quantities are missing');
  if (!budgetOk) issues.push('Estimated budget is missing');
  if (ctx.notes.trim().length < 12) issues.push('Event description is too brief');
  if (!ctx.guestCount || ctx.guestCount < 1) issues.push('Guest count is missing');

  const checks = 11;
  const score = Math.round(((checks - issues.length) / checks) * 100);
  return { score, issues, passed: issues.length === 0 };
}

export function findDuplicateRfq(
  candidate: QuoteRequest,
  existing: QuoteRequest[]
): QuoteRequest | undefined {
  const key = (quote: QuoteRequest) =>
    [
      quote.renterEmail.trim().toLowerCase(),
      quote.eventContext.eventName.trim().toLowerCase(),
      quote.eventContext.startDate,
      quote.estimateSummary.estimatedTotal,
    ].join('|');
  const candidateKey = key(candidate);
  return existing.find((quote) => quote.id !== candidate.id && key(quote) === candidateKey);
}

export function maskContactName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (!parts.length || !parts[0]) return 'Hidden until unlocked';
  return `${parts[0][0]}***`;
}

export function invoiceNumber(prefix: string, id: string): string {
  return `INV-${prefix}-${id.replace(/[^A-Za-z0-9]/g, '').slice(-8).toUpperCase()}`;
}

export function receiptNumber(prefix: string, id: string): string {
  return `RCP-${prefix}-${id.replace(/[^A-Za-z0-9]/g, '').slice(-8).toUpperCase()}`;
}

export function isSubscriptionActive(vendor: Vendor): boolean {
  const status = vendor.subscriptionStatus ?? vendor.stripeSubscriptionStatus ?? 'active';
  if (status === 'expired' || status === 'inactive') return false;
  if (!vendor.currentPeriodEnd) return true;
  return vendor.currentPeriodEnd >= new Date().toISOString().slice(0, 10);
}

export function effectiveSubscriptionStatus(vendor: Vendor): string {
  if (
    vendor.currentPeriodEnd &&
    vendor.currentPeriodEnd < new Date().toISOString().slice(0, 10) &&
    vendor.planId !== 'free'
  ) {
    return 'expired';
  }
  return vendor.subscriptionStatus ?? vendor.stripeSubscriptionStatus ?? 'active';
}

export function getDailyRfqSpend(
  transactions: BillingTransaction[],
  date = new Date().toISOString().slice(0, 10)
): number {
  return transactions
    .filter(
      (txn) =>
        txn.category === 'rfq' &&
        txn.status !== 'failed' &&
        txn.status !== 'refunded' &&
        txn.date === date
    )
    .reduce((sum, txn) => sum + Math.abs(txn.amountKes), 0);
}

export function getMonthlyRfqSpend(
  transactions: BillingTransaction[],
  month = new Date().toISOString().slice(0, 7)
): number {
  return transactions
    .filter(
      (txn) =>
        txn.category === 'rfq' &&
        txn.status !== 'failed' &&
        txn.status !== 'refunded' &&
        txn.date.startsWith(month)
    )
    .reduce((sum, txn) => sum + Math.abs(txn.amountKes), 0);
}

export interface PlatformAnalytics {
  suppliers: number;
  activeSuppliers: number;
  activeListings: number;
  rfqsReceived: number;
  rfqsUnlocked: number;
  subscriptionRevenue: number;
  rfqRevenue: number;
  refunds: number;
  averageUnlockFee: number;
  revenueByPlan: Record<ListingPlanId, number>;
  activeByPlan: Record<ListingPlanId, number>;
  monthlySeries: { month: string; subscription: number; rfq: number }[];
  paymentFailures: number;
  conversionRate: number;
}

export function derivePlatformAnalytics(
  vendors: Vendor[],
  products: RentalProduct[],
  quoteRequests: QuoteRequest[],
  config: PlatformConfig
): PlatformAnalytics {
  const revenueByPlan: Record<ListingPlanId, number> = {
    free: 0,
    starter: 0,
    growth: 0,
    enterprise: 0,
  };
  const activeByPlan: Record<ListingPlanId, number> = {
    free: 0,
    starter: 0,
    growth: 0,
    enterprise: 0,
  };
  const monthlySeries: PlatformAnalytics['monthlySeries'] = [];
  const now = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const month = date.toISOString().slice(0, 7);
    monthlySeries.push({
      month: new Intl.DateTimeFormat('en-KE', { month: 'short' }).format(date),
      subscription: 0,
      rfq: 0,
    });
    void month;
  }

  let subscriptionRevenue = 0;
  let rfqRevenue = 0;
  let refunds = 0;
  let paymentFailures = 0;
  let unlockCount = 0;
  const unlockFees: number[] = [];

  for (const vendor of vendors) {
    if (isSubscriptionActive(vendor)) activeByPlan[vendor.planId] += 1;
    for (const txn of vendor.billingTransactions ?? []) {
      const month = txn.date.slice(0, 7);
      const seriesEntry = monthlySeries.find((entry) => {
        const index = monthlySeries.indexOf(entry);
        const target = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
        return target.toISOString().slice(0, 7) === month;
      });
      const status = txn.status ?? 'verified';
      if (txn.category === 'subscription' || txn.type === 'plan_subscription' || txn.type === 'stripe_subscription') {
        const amount = Math.max(0, txn.amountKes);
        if (status === 'refunded') {
          refunds += amount;
        } else if (status !== 'failed' && status !== 'pending') {
          subscriptionRevenue += amount;
          if (txn.planId) revenueByPlan[txn.planId] += amount;
          else revenueByPlan[vendor.planId] += amount;
          if (seriesEntry) seriesEntry.subscription += amount;
        }
      } else if (txn.category === 'rfq' || txn.type === 'rfq_unlock') {
        const amount = Math.abs(txn.amountKes);
        if (status === 'refunded') {
          refunds += amount;
        } else if (status === 'verified') {
          rfqRevenue += amount;
          unlockFees.push(amount);
          unlockCount += 1;
          if (seriesEntry) seriesEntry.rfq += amount;
        }
      } else if (txn.category === 'refund' || txn.type === 'refund') {
        refunds += Math.abs(txn.amountKes);
      }
      if (txn.status === 'failed') paymentFailures += 1;
    }
  }

  const productList = Array.isArray(products) ? products : [];
  const unlockedQuotes = quoteRequests.filter((quote) => quote.isUnlockedBySeller).length;

  return {
    suppliers: vendors.length,
    activeSuppliers: vendors.filter((vendor) => isSubscriptionActive(vendor)).length,
    activeListings: productList.filter((item) => (item as { isActive?: boolean }).isActive).length,
    rfqsReceived: quoteRequests.length,
    rfqsUnlocked: Math.max(unlockedQuotes, unlockCount),
    subscriptionRevenue,
    rfqRevenue,
    refunds,
    averageUnlockFee: unlockFees.length
      ? Math.round(unlockFees.reduce((a, b) => a + b, 0) / unlockFees.length)
      : 0,
    revenueByPlan,
    activeByPlan,
    monthlySeries,
    paymentFailures,
    conversionRate: quoteRequests.length
      ? Math.round((unlockedQuotes / quoteRequests.length) * 100)
      : 0,
  };
}
