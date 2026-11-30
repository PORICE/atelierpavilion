import React, {
 createContext,
 useCallback,
 useContext,
 useEffect,
 useMemo,
 useState,
} from 'react';
import { flushSync } from 'react-dom';
import {
 collection,
 deleteDoc,
 deleteField,
 doc,
 onSnapshot,
 query,
 serverTimestamp,
 setDoc,
 updateDoc,
 where,
 writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { sanitizeRentalProductPayload } from '../utils/firebaseValidation';
import { useAdminAuth } from './AdminAuthContext';
import { useFirebaseAuth } from './FirebaseAuthContext';
import { kesToMinor, minorToKes } from '../shared/finance';
import {
 DEFAULT_EVENT_CONTEXT,
 SEED_DISPATCHES,
 SEED_PRODUCTS,
 SEED_QUOTE_REQUESTS,
 SEED_REMINDERS,
 SEED_VENDORS,
} from '../data/seedData';
import {
 ActiveView,
 AlertStateEntry,
 Announcement,
 ApprovalRequest,
 AuditLogEntry,
 BillingTransaction,
 DispatchLineItem,
 DispatchStatus,
 EventContext,
 InternalTask,
 ListingPlanId,
 ModerationCase,
 OperationalReminder,
 PlatformConfig,
 PlatformEmployee,
 PlatformNotification,
 PlatformPermission,
  ProductCategory,
  QuoteBagItem,
  QuoteLineItem,
  QuoteRequest,
  QuoteTemplateId,
  RefundRecord,
  RentalDispatch,
  RentalDuration,
  RentalProduct,
  RevisionMeta,
  RfqFeeBreakdown,
  RfqPayment,
  SavedPaymentMethod,
  SellerQuoteDetails,
  ShopTerms,
  SupportTicket,
  TeamCapability,
  TeamRolePreset,
  Vendor,
  VendorKycDetails,
} from '../types/rental';
import {
 addDaysIso,
 ATA_SERVICE_CHARGE_RATE,
 calculateRentalDays,
 calculateSellerQuoteTotals,
 calculateVendorEstimate,
 formatCurrency,
 getDurationDays,
 getListingPlan,
 getProductDurationPrice,
} from '../utils/pricing';
import {
 authorizePlatformAction,
 calculateRfqUnlockFee,
 canViewRfqContacts,
 createDefaultPlatformConfig,
 createDefaultPlatformEmployees,
 derivePlatformAnalytics,
 findDuplicateRfq,
 getDailyRfqSpend,
 getMonthlyRfqSpend,
 getPlatformAdminToken,
 invoiceNumber,
 isSubscriptionActive,
 loadPlatformConfig,
 PLATFORM_ROLE_PERMISSIONS,
 PlatformAction,
 receiptNumber,
 savePlatformConfig,
 validateRfqQuality,
} from '../utils/monetization';
import {
 buildDefaultOwnerMember,
 deriveOperationalAlerts,
 getActiveTeamMember,
 getLocalTodayIso,
 getVendorTeamMembers,
 hasMemberCapability,
} from '../utils/operations';
import {
 getQuoteTemplate,
 isQuoteTemplateUnlocked,
} from '../utils/quoteTemplates';
import {
 cancelStripeSubscription,
 createStripeCheckoutSession,
 fetchStripeStatus,
 StripeStatusResponse,
 verifyStripeSession,
} from '../utils/stripeClient';

const STORAGE_KEY = 'atelier_pavilion_nairobi_v4';
const SEED_CATALOG_VERSION_KEY = 'atelier_pavilion_seed_catalog_version';
const SEED_CATALOG_VERSION = '2026-11-30-demo-data-restored-v2';
const DEMO_DATA_ENABLED =
 import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_DATA === 'true';

function permissionForPlatformAction(action: PlatformAction): PlatformPermission {
  if (action === 'update_platform_config') return 'configure';
  if (action === 'invite_employee' || action === 'update_employee') return 'edit';
  if (action === 'request_rfq_refund') return 'refund';
  if (action === 'fail_rfq_payment' || action === 'reject_approval') return 'reject';
  return 'approve';
}

interface ServerPlatformConfigPayload {
  version: number;
  plans: {
    id: string;
    name: string;
    monthlyPriceKes: number;
    maxActiveProducts: number | null;
    features: string[];
    includedQuoteFormats: number;
    isActive: boolean;
  }[];
  rfq: {
    rate: number;
    minFeeKes: number;
    maxFeeKes: number;
    distributionLimit: number;
    fallbackByCategory: Record<string, number>;
  };
  taxRatePercent: number;
  paymentProviderChargesNote: string;
  updatedAt: string;
  updatedBy: string;
}

interface ServerRfqFeeBasisPayload {
  feeMinor: number;
  declaredValueMinor: number;
  basis: RfqFeeBreakdown['basis'];
  formula: string;
  categoryFallbackMinor?: number;
  rangeMidpointUsed?: boolean;
}

interface ServerRfqPaymentPayload {
  id: string;
  quoteId: string;
  vendorId: string;
  amountMinor: number;
  method: 'manual' | 'card' | 'stripe_checkout';
  status: RfqPayment['status'];
  feeBasis: ServerRfqFeeBasisPayload;
  reference: string;
  providerReference: string | null;
  requestedAt: string;
  verifiedAt: string | null;
}

interface ServerRefundPayload {
  id: string;
  paymentId: string;
  vendorId: string;
  amountMinor: number;
  reason: string;
  status: RefundRecord['status'];
  requiredApprovals: number;
  requestedBy: string;
  processedAt: string | null;
  createdAt: string;
}

function serverRfqPaymentToLocal(payment: ServerRfqPaymentPayload): RfqPayment {
  return {
    id: payment.id,
    quoteId: payment.quoteId,
    vendorId: payment.vendorId,
    feeKes: minorToKes(payment.amountMinor),
    method: payment.method === 'manual' ? 'manual' : 'card',
    status: payment.status,
    feeBasis: {
      feeKes: minorToKes(payment.feeBasis.feeMinor),
      declaredValueKes: minorToKes(payment.feeBasis.declaredValueMinor),
      basis: payment.feeBasis.basis,
      formula: payment.feeBasis.formula,
      categoryFallbackKes:
        payment.feeBasis.categoryFallbackMinor == null
          ? undefined
          : minorToKes(payment.feeBasis.categoryFallbackMinor),
      rangeMidpointUsed: payment.feeBasis.rangeMidpointUsed,
    },
    reference: payment.providerReference ?? payment.reference,
    requestedAt: payment.requestedAt,
    verifiedAt: payment.verifiedAt ?? undefined,
    invoiceId: `INV-${payment.id.toUpperCase()}`,
    receiptId: payment.status === 'verified' ? `REC-${payment.id.toUpperCase()}` : undefined,
  };
}

function serverRefundToLocal(refund: ServerRefundPayload): RefundRecord {
  return {
    id: refund.id,
    paymentId: refund.paymentId,
    vendorId: refund.vendorId,
    amountKes: minorToKes(refund.amountMinor),
    reason: refund.reason,
    status: refund.status,
    requestedBy: refund.requestedBy,
    createdAt: refund.createdAt,
    processedAt: refund.processedAt ?? undefined,
  };
}

function newIdempotencyKey(prefix: string): string {
  const source =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${source.replace(/[^A-Za-z0-9_-]/g, '-')}`.slice(0, 120);
}

async function readApiPayload<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) {
    throw new Error(payload.message ?? 'The server rejected the request.');
  }
  return payload;
}

function toServerPlatformConfig(config: PlatformConfig): ServerPlatformConfigPayload {
  return {
    version: config.version,
    plans: config.plans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      monthlyPriceKes: plan.monthlyPriceKes,
      maxActiveProducts: plan.maxActiveProducts,
      features: plan.features,
      includedQuoteFormats: plan.includedQuoteFormats,
      isActive: plan.isActive,
    })),
    rfq: {
      rate: config.rfq.rate,
      minFeeKes: config.rfq.minFeeKes,
      maxFeeKes: config.rfq.maxFeeKes,
      distributionLimit: config.rfq.distributionLimit,
      fallbackByCategory: config.rfq.fallbackByCategory,
    },
    taxRatePercent: config.taxRatePercent,
    paymentProviderChargesNote: config.paymentProviderChargesNote,
    updatedAt: config.updatedAt,
    updatedBy: config.updatedBy,
  };
}

function fromServerPlatformConfig(
  payload: ServerPlatformConfigPayload,
  fallback: PlatformConfig
): PlatformConfig {
  const plans = payload.plans.map((serverPlan) => {
    const previous = fallback.plans.find((plan) => plan.id === serverPlan.id);
    return {
      id: serverPlan.id as ListingPlanId,
      name: serverPlan.name,
      audience: previous?.audience ?? '',
      monthlyPriceKes: serverPlan.monthlyPriceKes,
      maxActiveProducts: serverPlan.maxActiveProducts,
      rfqUnlockFeeKes: previous?.rfqUnlockFeeKes ?? 50,
      maxStaffAccounts: previous?.maxStaffAccounts ?? 1,
      maxLocations: previous?.maxLocations ?? 1,
      features: serverPlan.features,
      includedQuoteFormats: serverPlan.includedQuoteFormats,
      prioritySupport: previous?.prioritySupport ?? serverPlan.id === 'enterprise',
      apiAccess: previous?.apiAccess ?? serverPlan.id === 'enterprise',
      isActive: serverPlan.isActive,
    };
  });
  return {
    ...fallback,
    version: payload.version ?? fallback.version,
    plans: plans.length ? plans : fallback.plans,
    rfq: {
      ...fallback.rfq,
      rate: payload.rfq.rate,
      minFeeKes: payload.rfq.minFeeKes,
      maxFeeKes: payload.rfq.maxFeeKes,
      distributionLimit: payload.rfq.distributionLimit,
      fallbackByCategory: {
        ...fallback.rfq.fallbackByCategory,
        ...payload.rfq.fallbackByCategory,
      },
    },
    taxRatePercent: payload.taxRatePercent ?? fallback.taxRatePercent,
    paymentProviderChargesNote:
      payload.paymentProviderChargesNote ?? fallback.paymentProviderChargesNote,
    updatedAt: payload.updatedAt ?? fallback.updatedAt,
    updatedBy: payload.updatedBy ?? fallback.updatedBy,
  };
}

interface PersistedState {
 vendors: Vendor[];
 products: RentalProduct[];
 quoteBag: QuoteBagItem[];
 eventContext: EventContext;
 quoteRequests: QuoteRequest[];
 dispatches: RentalDispatch[];
 reminders: OperationalReminder[];
 alertStates: Record<string, AlertStateEntry>;
 activeVendorId: string;
 platformConfig: PlatformConfig;
 platformEmployees: PlatformEmployee[];
 activeEmployeeId: string;
 rfqPayments: RfqPayment[];
 refundRecords: RefundRecord[];
 supportTickets: SupportTicket[];
 moderationCases: ModerationCase[];
 approvalRequests: ApprovalRequest[];
 auditLogs: AuditLogEntry[];
 internalTasks: InternalTask[];
 announcements: Announcement[];
 platformNotifications: PlatformNotification[];
}

export type SellerStudioTab =
 | 'dashboard'
 | 'analytics'
 | 'requests'
 | 'builder'
 | 'formats'
 | 'inventory'
 | 'dispatches'
 | 'alerts'
 | 'team'
 | 'plans'
 | 'shop_kyc';

export interface CreateManualDispatchInput {
 vendorId: string;
 renterName: string;
 renterPhone: string;
 renterEmail?: string;
 eventName: string;
 venueAddress: string;
 setupDate: string;
 setupTime: string;
 collectionDate: string;
 collectionTime: string;
 quoteValueKes: number;
 items: DispatchLineItem[];
 status: DispatchStatus;
 assignedMemberName?: string;
 notes?: string;
}

export interface AddTeamMemberInput {
 name: string;
 email: string;
 phone?: string;
 rolePreset: TeamRolePreset;
 capabilities: TeamCapability[];
}

export interface CreateShopInput {
 name: string;
 logoDataUrl?: string;
 city: string;
 specialty: string;
 contactEmail: string;
 phone: string;
 defaultDeliveryFee: number;
 defaultTaxRate: number;
 quoteValidityDays: number;
 planId: ListingPlanId;
 initialWalletTopUpKes: number;
 kycDetails: Omit<VendorKycDetails, 'submittedAt' | 'verifiedAt'>;
 shopTerms: ShopTerms;
}

export interface UpdateShopPatch {
 name: string;
 logoDataUrl?: string;
 city: string;
 specialty: string;
 contactEmail: string;
 phone: string;
 defaultDeliveryFee: number;
 defaultTaxRate: number;
 quoteValidityDays: number;
 shopTerms: ShopTerms;
 kycDetails: VendorKycDetails;
}

export interface ToastPayload {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface MarketplaceContextValue {
  vendors: Vendor[];
  products: RentalProduct[];
  quoteBag: QuoteBagItem[];
  wishlistIds: string[];
  eventContext: EventContext;
  quoteRequests: QuoteRequest[];
  activeVendorId: string;
  activeView: ActiveView;
  sellerTab: SellerStudioTab;
  selectedProductId: string | null;
  selectedVendorProfileId: string | null;
  selectedQuoteId: string | null;
  editingProductId: string | null;
  exportingQuoteId: string | null;
  quoteExportAccess: 'renter' | 'seller';
  catalogVendorFilter: string;
  rentalDays: number;
  totalBagCount: number;
  toastMessage: string | null;
  toast: ToastPayload | null;
  dismissToast: () => void;
  setActiveView: (view: ActiveView) => void;
  setSellerTab: (tab: SellerStudioTab) => void;
  setSelectedQuoteId: (id: string | null) => void;
  setActiveVendorId: (id: string) => void;
  setCatalogVendorFilter: (vendorId: string) => void;
  openProductPage: (productId: string) => void;
  openVendorProfile: (vendorId: string) => void;
  openCatalogForVendor: (vendorId: string) => void;
  openCatalogSearch: (params?: {
    query?: string;
    city?: string;
    category?: ProductCategory | 'All';
    startDate?: string;
  }) => void;
  openQuoteBagPage: () => void;
  isQuoteBagOpen: boolean;
  openQuoteBagDrawer: () => void;
  closeQuoteBagDrawer: () => void;
  openQuoteExportPage: (quoteId: string, access?: 'renter' | 'seller') => boolean;
  canViewQuoteContacts: (quote: QuoteRequest) => boolean;
  openProductEditor: (productId: string | null) => void;
  showToast: (
    msg: string,
    undo?: { label?: string; onUndo: () => void }
  ) => void;
  toggleWishlist: (productId: string) => void;
  clearWishlist: () => void;
  updateEventContext: (patch: Partial<EventContext>) => void;
  addToBag: (productId: string, quantity?: number, duration?: RentalDuration) => void;
  updateBagQuantity: (productId: string, quantity: number) => void;
  updateBagDuration: (productId: string, duration: RentalDuration) => void;
  removeFromBag: (productId: string) => void;
  clearBag: () => void;
  submitQuoteRequests: (overrideContext?: Partial<EventContext>) => string[];
 addProduct: (product: Omit<RentalProduct, 'id'>) => Promise<boolean>;
 updateProduct: (id: string, patch: Partial<RentalProduct>) => Promise<boolean>;
 deleteProduct: (id: string) => Promise<boolean>;
 bulkUpdateProductsStatus: (ids: string[], isActive: boolean) => Promise<boolean>;
 bulkDeleteProducts: (ids: string[]) => Promise<boolean>;
 saveSellerQuote: (
 quoteId: string,
 lineItems: QuoteLineItem[],
 sellerQuote: SellerQuoteDetails,
 sendToRenter: boolean
 ) => void;
 unlockQuoteRequest: (quoteId: string) => Promise<boolean>;
 createShop: (input: CreateShopInput) => string;
 updateShopProfileAndTerms: (vendorId: string, patch: UpdateShopPatch) => void;
 updateVendorQuoteTemplate: (
 vendorId: string,
 templateId: QuoteTemplateId
 ) => boolean;
 switchVendorPlan: (
  vendorId: string,
  planId: ListingPlanId,
  deactivateProductIds?: string[]
 ) => boolean;
 topUpVendorWallet: (vendorId: string, amountKes: number) => void;
 stripeStatus: StripeStatusResponse;
 stripeBusy: boolean;
 pendingStripeCheckout: {
 sessionId: string;
 url: string;
 vendorId: string;
 planId: 'growth' | 'enterprise';
 } | null;
 clearPendingStripeCheckout: () => void;
 startStripeSubscriptionCheckout: (
 vendorId: string,
 planId: 'growth' | 'enterprise'
 ) => Promise<void>;
 verifyAndApplyStripeSession: (sessionId: string) => Promise<boolean>;
 cancelVendorStripeSubscription: (vendorId: string) => Promise<void>;
 dispatches: RentalDispatch[];
 reminders: OperationalReminder[];
 alertStates: Record<string, AlertStateEntry>;
 activeVendorAlertCount: number;
 preselectedDispatchProductId: string | null;
 setPreselectedDispatchProductId: (id: string | null) => void;
 openLogRentalForProduct: (productId: string) => void;
 canActiveMember: (vendorId: string, capability: TeamCapability) => boolean;
 createManualDispatch: (input: CreateManualDispatchInput) => boolean;
 updateDispatchStatus: (dispatchId: string, status: DispatchStatus) => void;
 deleteDispatch: (dispatchId: string) => void;
 addOperationalReminder: (input: {
 vendorId: string;
 title: string;
 dueDate: string;
 dueTime?: string;
 notes?: string;
 }) => boolean;
 completeOperationalReminder: (reminderId: string) => void;
 snoozeOperationalAlert: (alertId: string, days?: number) => void;
 dismissOperationalAlert: (alertId: string) => void;
 setActiveTeamMember: (vendorId: string, memberId: string) => void;
 addTeamMember: (vendorId: string, input: AddTeamMemberInput) => boolean;
 updateTeamMemberCapabilities: (
 vendorId: string,
 memberId: string,
 rolePreset: TeamRolePreset,
 capabilities: TeamCapability[]
 ) => boolean;
 removeTeamMember: (vendorId: string, memberId: string) => boolean;
  acceptQuote: (quoteId: string) => void;
  requestQuoteRevision: (
    quoteId: string,
    note: string,
    revisionMeta?: RevisionMeta
  ) => void;
  declineQuote: (quoteId: string) => void;
 platformConfig: PlatformConfig;
 platformEmployees: PlatformEmployee[];
 activeEmployeeId: string;
 rfqPayments: RfqPayment[];
 refundRecords: RefundRecord[];
 supportTickets: SupportTicket[];
 moderationCases: ModerationCase[];
 approvalRequests: ApprovalRequest[];
 auditLogs: AuditLogEntry[];
 internalTasks: InternalTask[];
 announcements: Announcement[];
 platformNotifications: PlatformNotification[];
 platformAnalytics: ReturnType<typeof derivePlatformAnalytics>;
 setActiveEmployeeId: (id: string) => void;
 hasPlatformPermission: (permission: PlatformPermission) => boolean;
 syncPlatformConfigFromServer: () => Promise<boolean>;
 updatePlatformConfig: (config: PlatformConfig) => Promise<boolean>;
 updatePlatformPlan: (id: ListingPlanId, patch: Partial<PlatformConfig['plans'][number]>) => Promise<boolean>;
 updateRfqConfig: (patch: Partial<PlatformConfig['rfq']>) => Promise<boolean>;
 invitePlatformEmployee: (input: {
  name: string;
  email: string;
  department: PlatformEmployee['department'];
  role: PlatformEmployee['role'];
  managerId?: string;
 }) => Promise<boolean>;
 updatePlatformEmployee: (
  id: string,
  patch: Partial<Pick<PlatformEmployee, 'permissions' | 'isActive' | 'mfaEnabled' | 'department' | 'role'>>
 ) => Promise<boolean>;
 createSupportTicket: (input: {
  subject: string;
  requesterName: string;
  requesterEmail: string;
  requesterType: SupportTicket['requesterType'];
  category: string;
  priority: SupportTicket['priority'];
  message: string;
 }) => string;
 updateSupportTicket: (id: string, patch: Partial<SupportTicket>) => void;
 addSupportTicketMessage: (id: string, body: string, isInternal: boolean) => void;
 createModerationCase: (input: {
  type: ModerationCase['type'];
  subjectId: string;
  subjectLabel: string;
  submittedBy: string;
  risk: ModerationCase['risk'];
  notes: string;
 }) => string;
 updateModerationCase: (id: string, patch: Partial<ModerationCase>) => void;
 initiateRfqUnlock: (quoteId: string, method: 'manual' | 'card') => Promise<boolean>;
 verifyRfqPayment: (paymentId: string, evidenceReference?: string) => Promise<boolean>;
 failRfqPayment: (paymentId: string, reason: string) => Promise<boolean>;
 requestRfqRefund: (paymentId: string, reason: string) => Promise<boolean>;
 createApprovalRequest: (input: {
  type: ApprovalRequest['type'];
  subject: string;
  description: string;
  amountKes?: number;
  department: string;
  requiredApprovals?: number;
 }) => Promise<boolean>;
 decideApprovalRequest: (
  id: string,
  decision: 'approved' | 'rejected',
  note?: string
 ) => Promise<boolean>;
 setVendorRfqSettings: (
  vendorId: string,
  settings: {
   autoPayRfqEnabled?: boolean;
   dailyRfqLimitKes?: number;
   monthlyRfqLimitKes?: number;
  }
 ) => void;
 addSavedPaymentMethod: (
  vendorId: string,
  method: { brand: string; last4: string; tokenRef: string }
 ) => void;
 removeSavedPaymentMethod: (vendorId: string, methodId: string) => void;
 setDefaultPaymentMethod: (vendorId: string, methodId: string) => void;
 createInternalTask: (input: {
  title: string;
  department: string;
  assigneeId?: string;
  dueDate?: string;
 }) => void;
 updateInternalTask: (id: string, patch: Partial<InternalTask>) => void;
 createAnnouncement: (input: { title: string; body: string; audience: string }) => void;
 appendAuditLog: (input: {
  action: string;
  entityType: string;
  entityId: string;
  details: string;
 }) => void;
 theme: 'light' | 'dark';
 toggleTheme: (event?: React.MouseEvent) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

function createDemoPlatformRecords() {
  return {
    supportTickets: [
      {
        id: 'TKT-DEMO-001',
        subject: 'Sailcloth quote delivery time',
        requesterName: 'Wanjiku Kamau',
        requesterEmail: 'wanjiku@karenplanning.example',
        requesterType: 'customer' as const,
        category: 'Quotation',
        priority: 'high' as const,
        status: 'in_progress' as const,
        assignedTo: 'emp_support_manager',
        department: 'Customer Care' as const,
        createdAt: '2026-11-27T09:15:00Z',
        updatedAt: '2026-11-29T14:20:00Z',
        messages: [
          {
            id: 'TKTMSG-DEMO-001',
            at: '2026-11-27T09:15:00Z',
            author: 'Wanjiku Kamau',
            body: 'Please confirm when the sailcloth marquee quotation can be released.',
            isInternal: false,
          },
          {
            id: 'TKTMSG-DEMO-002',
            at: '2026-11-29T14:20:00Z',
            author: 'Customer Care Manager',
            body: 'Supplier is finalising the rigging scope; update expected by tomorrow.',
            isInternal: true,
          },
        ],
        attachments: [],
      },
      {
        id: 'TKT-DEMO-002',
        subject: 'Payout account verification',
        requesterName: 'Grace Muthoni',
        requesterEmail: 'grace@starablounges.example',
        requesterType: 'supplier' as const,
        category: 'Finance',
        priority: 'normal' as const,
        status: 'waiting_department' as const,
        assignedTo: 'emp_finance_manager',
        department: 'Finance' as const,
        createdAt: '2026-11-28T11:00:00Z',
        updatedAt: '2026-11-30T08:30:00Z',
        messages: [
          {
            id: 'TKTMSG-DEMO-003',
            at: '2026-11-28T11:00:00Z',
            author: 'Grace Muthoni',
            body: 'Our M-Pesa till statement has been uploaded for payout verification.',
            isInternal: false,
          },
        ],
        attachments: ['KRA_Tax_Compliance.pdf'],
      },
    ] as SupportTicket[],
    moderationCases: [
      {
        id: 'MOD-DEMO-001',
        type: 'supplier_verification',
        subjectId: 'vendor-kensington',
        subjectLabel: 'Kensington Marquee & Timber',
        submittedBy: 'Samuel Njoroge',
        status: 'in_review',
        risk: 'medium',
        assignedTo: 'emp_moderation_manager',
        notes: 'County permit and CR12 uploaded; awaiting director ID cross-check.',
        createdAt: '2026-11-26T10:00:00Z',
        updatedAt: '2026-11-29T16:00:00Z',
      },
      {
        id: 'MOD-DEMO-002',
        type: 'listing',
        subjectId: 'prod-money-queen-act',
        subjectLabel: 'Money Queen Stilt Act',
        submittedBy: 'Faith Wambui',
        status: 'pending',
        risk: 'low',
        notes: 'Review entertainment listing copy and public image.',
        createdAt: '2026-11-29T12:30:00Z',
        updatedAt: '2026-11-29T12:30:00Z',
      },
    ] as ModerationCase[],
    approvalRequests: [
      {
        id: 'APR-DEMO-001',
        type: 'refund',
        subject: 'RFQ unlock refund · QT-2026-101',
        description: 'Customer changed event date before load-in; finance recommends refund.',
        amountKes: 450,
        requestedBy: 'emp_support_manager',
        department: 'Finance',
        status: 'pending',
        requiredApprovals: 2,
        decisions: [],
        createdAt: '2026-11-29T15:00:00Z',
      },
      {
        id: 'APR-DEMO-002',
        type: 'pricing_change',
        subject: 'Peak December marquee rates',
        description: 'Approve the 2026-2027 peak-season rate card for Kensington.',
        requestedBy: 'emp_owner',
        department: 'Platform Operations',
        status: 'approved',
        requiredApprovals: 1,
        decisions: [
          {
            employeeId: 'emp_owner',
            decision: 'approved',
            note: 'Aligned with seasonal policy.',
            at: '2026-11-28T09:00:00Z',
          },
        ],
        createdAt: '2026-11-27T08:00:00Z',
        resolvedAt: '2026-11-28T09:00:00Z',
      },
    ] as ApprovalRequest[],
    auditLogs: [
      {
        id: 'AUD-DEMO-001',
        at: '2026-11-29T15:00:00Z',
        actorId: 'emp_support_manager',
        actorName: 'Customer Care Manager',
        action: 'requested_rfq_refund',
        entityType: 'finance',
        entityId: 'QT-2026-101',
        details: 'Demo request created for finance review.',
        immutable: true,
      },
      {
        id: 'AUD-DEMO-002',
        at: '2026-11-28T09:00:00Z',
        actorId: 'emp_owner',
        actorName: 'Atelier Administrator',
        action: 'approved_pricing_change',
        entityType: 'platform_config',
        entityId: 'peak_december_rates',
        details: 'Demo seasonal rate card approved.',
        immutable: true,
      },
    ] as AuditLogEntry[],
    internalTasks: [
      {
        id: 'TSK-DEMO-001',
        title: 'Verify demo payout bank reference',
        department: 'Finance',
        assigneeId: 'emp_finance_manager',
        dueDate: '2026-12-02',
        status: 'open',
        createdBy: 'emp_owner',
        createdAt: '2026-11-30T07:00:00Z',
      },
      {
        id: 'TSK-DEMO-002',
        title: 'Complete Kensington director ID review',
        department: 'Moderation',
        assigneeId: 'emp_moderation_manager',
        dueDate: '2026-12-01',
        status: 'in_progress',
        createdBy: 'emp_owner',
        createdAt: '2026-11-29T10:00:00Z',
      },
    ] as InternalTask[],
    announcements: [
      {
        id: 'ANN-DEMO-001',
        title: 'Demo catalog restored',
        body: 'Use the one-tap admin role previews to inspect dashboards with seeded demo data.',
        audience: 'All staff',
        createdBy: 'emp_owner',
        createdAt: '2026-11-30T08:00:00Z',
      },
    ] as Announcement[],
    platformNotifications: [
      {
        id: 'NOT-DEMO-001',
        title: 'Demo refund awaiting approval',
        message: 'A KES 450 demo RFQ refund is pending finance review.',
        department: 'Finance',
        severity: 'warning',
        readBy: [],
        createdAt: '2026-11-29T15:05:00Z',
        entityRef: 'APR-DEMO-001',
      },
    ] as PlatformNotification[],
  };
}

function createDefaultPlatformState() {
  const employees = createDefaultPlatformEmployees();
  const demo = DEMO_DATA_ENABLED ? createDemoPlatformRecords() : null;
  return {
    platformConfig: createDefaultPlatformConfig(),
    platformEmployees: employees,
    activeEmployeeId: employees[0].id,
    rfqPayments: [] as RfqPayment[],
    refundRecords: [] as RefundRecord[],
    supportTickets: demo?.supportTickets ?? [] as SupportTicket[],
    moderationCases: demo?.moderationCases ?? [] as ModerationCase[],
    approvalRequests: demo?.approvalRequests ?? [] as ApprovalRequest[],
    auditLogs: demo?.auditLogs ?? [] as AuditLogEntry[],
    internalTasks: demo?.internalTasks ?? [] as InternalTask[],
    announcements: demo?.announcements ?? [] as Announcement[],
    platformNotifications: demo?.platformNotifications ?? [] as PlatformNotification[],
  };
}

function mergeSeedRecords<T extends { id: string }>(seed: T[], current: T[]): T[] {
 const byId = new Map(seed.map((item) => [item.id, item]));
 for (const item of current) byId.set(item.id, item);
 return Array.from(byId.values());
}

function restoreDemoRecords(parsed: Partial<PersistedState>): Partial<PersistedState> {
 if (!DEMO_DATA_ENABLED) return parsed;
 let shouldMerge = false;
 try {
  shouldMerge = localStorage.getItem(SEED_CATALOG_VERSION_KEY) !== SEED_CATALOG_VERSION;
  if (shouldMerge) {
   localStorage.setItem(SEED_CATALOG_VERSION_KEY, SEED_CATALOG_VERSION);
  }
 } catch {
  shouldMerge = true;
 }
 if (!shouldMerge) return parsed;
 const demoPlatform = createDemoPlatformRecords();
 return {
  ...parsed,
  products: mergeSeedRecords(SEED_PRODUCTS, parsed.products ?? []),
  quoteRequests: mergeSeedRecords(SEED_QUOTE_REQUESTS, parsed.quoteRequests ?? []),
  dispatches: mergeSeedRecords(SEED_DISPATCHES, parsed.dispatches ?? []),
  reminders: mergeSeedRecords(SEED_REMINDERS, parsed.reminders ?? []),
  supportTickets: mergeSeedRecords(demoPlatform.supportTickets, parsed.supportTickets ?? []),
  moderationCases: mergeSeedRecords(demoPlatform.moderationCases, parsed.moderationCases ?? []),
  approvalRequests: mergeSeedRecords(demoPlatform.approvalRequests, parsed.approvalRequests ?? []),
  auditLogs: mergeSeedRecords(demoPlatform.auditLogs, parsed.auditLogs ?? []),
  internalTasks: mergeSeedRecords(demoPlatform.internalTasks, parsed.internalTasks ?? []),
  announcements: mergeSeedRecords(demoPlatform.announcements, parsed.announcements ?? []),
  platformNotifications: mergeSeedRecords(
   demoPlatform.platformNotifications,
   parsed.platformNotifications ?? []
  ),
 };
}

function loadInitialState(): PersistedState {
 try {
 const raw = localStorage.getItem(STORAGE_KEY);
 if (raw) {
 const parsed = restoreDemoRecords(JSON.parse(raw) as Partial<PersistedState>);
 if (
 Array.isArray(parsed.vendors) &&
 Array.isArray(parsed.products) &&
 Array.isArray(parsed.quoteRequests) &&
 parsed.eventContext
 ) {
 const normalizedVendors = parsed.vendors.map((v) => {
 const members = getVendorTeamMembers(v);
 return {
 ...v,
 teamMembers: members,
 activeMemberId: v.activeMemberId ?? members[0]?.id,
 };
 });
 const validProductIds = new Set((parsed.products ?? []).map((p) => p.id));
 return {
 vendors: normalizedVendors,
 products: parsed.products ?? [],
 quoteBag: Array.isArray(parsed.quoteBag)
 ? parsed.quoteBag
   .filter((item) => validProductIds.has(item.productId))
   .map((item) => ({
 ...item,
 duration: item.duration ?? '1-day',
 }))
 : [],
 eventContext: parsed.eventContext,
 quoteRequests: parsed.quoteRequests,
 dispatches: Array.isArray(parsed.dispatches)
 ? parsed.dispatches
 : [],
 reminders: Array.isArray(parsed.reminders)
 ? parsed.reminders
 : [],
 alertStates:
 parsed.alertStates && typeof parsed.alertStates === 'object'
 ? parsed.alertStates
 : {},
 activeVendorId: parsed.activeVendorId || normalizedVendors[0]?.id || SEED_VENDORS[0].id,
 ...createDefaultPlatformState(),
 platformConfig: loadPlatformConfig(),
 platformEmployees:
  Array.isArray(parsed.platformEmployees) && parsed.platformEmployees.length
   ? parsed.platformEmployees
   : createDefaultPlatformEmployees(),
 activeEmployeeId: parsed.activeEmployeeId ?? 'emp_owner',
 rfqPayments: Array.isArray(parsed.rfqPayments) ? parsed.rfqPayments : [],
 refundRecords: Array.isArray(parsed.refundRecords) ? parsed.refundRecords : [],
 supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : [],
 moderationCases: Array.isArray(parsed.moderationCases) ? parsed.moderationCases : [],
 approvalRequests: Array.isArray(parsed.approvalRequests) ? parsed.approvalRequests : [],
 auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
 internalTasks: Array.isArray(parsed.internalTasks) ? parsed.internalTasks : [],
 announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
 platformNotifications: Array.isArray(parsed.platformNotifications)
  ? parsed.platformNotifications
  : [],
 };
 }
 }
 } catch {
 // Fallback to clean initial state if storage is unavailable
 }
 try {
  localStorage.setItem(SEED_CATALOG_VERSION_KEY, SEED_CATALOG_VERSION);
 } catch {
  // ignore
 }
 return {
 vendors: SEED_VENDORS,
 products: DEMO_DATA_ENABLED ? SEED_PRODUCTS : [],
 quoteBag: [],
 eventContext: DEFAULT_EVENT_CONTEXT,
 quoteRequests: DEMO_DATA_ENABLED ? SEED_QUOTE_REQUESTS : [],
 dispatches: DEMO_DATA_ENABLED ? SEED_DISPATCHES : [],
 reminders: DEMO_DATA_ENABLED ? SEED_REMINDERS : [],
 alertStates: {},
 activeVendorId: SEED_VENDORS[0].id,
 ...createDefaultPlatformState(),
 platformConfig: loadPlatformConfig(),
 };
}

function parseHashRoute(
 products: RentalProduct[],
 vendors: Vendor[],
 quoteRequests: QuoteRequest[]
): {
 view: ActiveView;
 productId: string | null;
 vendorId: string | null;
 quoteExportId: string | null;
 editingProductId: string | null;
} {
  const rawHash = window.location.hash || '';
  const hash = rawHash.split('?')[0];
  if (hash.startsWith('#/product/')) {
    const id = decodeURIComponent(hash.slice('#/product/'.length));
    if (products.some((p) => p.id === id)) {
      return {
        view: 'product_detail',
        productId: id,
        vendorId: null,
        quoteExportId: null,
        editingProductId: null,
      };
    }
  }
  if (hash.startsWith('#/vendor/')) {
    const id = decodeURIComponent(hash.slice('#/vendor/'.length));
    if (vendors.some((v) => v.id === id)) {
      return {
        view: 'vendor_profile',
        productId: null,
        vendorId: id,
        quoteExportId: null,
        editingProductId: null,
      };
    }
  }
  if (hash === '#/quote-bag') {
    return {
      view: 'quote_bag',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash.startsWith('#/quotes/') && hash.endsWith('/export')) {
    const rawId = hash.slice('#/quotes/'.length, -'/export'.length);
    const id = decodeURIComponent(rawId);
    if (quoteRequests.some((q) => q.id === id)) {
      return {
        view: 'quote_export',
        productId: null,
        vendorId: null,
        quoteExportId: id,
        editingProductId: null,
      };
    }
    return {
      view: 'my_quotes',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/seller/product/new') {
    return {
      view: 'product_editor',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash.startsWith('#/seller/product/') && hash.endsWith('/edit')) {
    const rawId = hash.slice('#/seller/product/'.length, -'/edit'.length);
    const id = decodeURIComponent(rawId);
    return {
      view: 'product_editor',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: products.some((p) => p.id === id) ? id : null,
    };
  }
  if (hash === '#/create-shop') {
    return {
      view: 'create_shop',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/quotes') {
    return {
      view: 'my_quotes',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/seller' || hash === '#/seller/dashboard') {
    return {
      view: 'seller_studio',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/superadmin') {
    return {
      view: 'superadmin',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/terms' || hash === '#/privacy') {
    return {
      view: hash === '#/terms' ? 'terms' : 'privacy',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  // Empty or root hash → dedicated Home landing view
  if (hash === '' || hash === '#/' || hash === '#') {
    return {
      view: 'home',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  if (hash === '#/catalog') {
    return {
      view: 'catalog',
      productId: null,
      vendorId: null,
      quoteExportId: null,
      editingProductId: null,
    };
  }
  return {
    view: 'not_found',
    productId: null,
    vendorId: null,
    quoteExportId: null,
    editingProductId: null,
  };
}

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({
 children,
}) => {
 const [state, setState] = useState<PersistedState>(() => loadInitialState());
 const adminAuth = useAdminAuth();
 const {
 user: firebaseUser,
 authReady: firebaseAuthReady,
 ensureAccountProfile,
 } = useFirebaseAuth();
 const initialRoute = useMemo(
 () => parseHashRoute(state.products, state.vendors, state.quoteRequests),
 []
 );
 const [activeView, setActiveViewState] = useState<ActiveView>(initialRoute.view);
 const [isQuoteBagOpen, setIsQuoteBagOpen] = useState(false);
 const [selectedProductId, setSelectedProductId] = useState<string | null>(
 initialRoute.productId
 );
 const [selectedVendorProfileId, setSelectedVendorProfileId] = useState<string | null>(
 initialRoute.vendorId
 );
 const [exportingQuoteId, setExportingQuoteId] = useState<string | null>(
 initialRoute.quoteExportId
 );
 const [quoteExportAccess, setQuoteExportAccess] = useState<'renter' | 'seller'>('seller');
 const [editingProductId, setEditingProductId] = useState<string | null>(
 initialRoute.editingProductId
 );
 const [sellerTab, setSellerTab] = useState<SellerStudioTab>('dashboard');
 const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(
 state.quoteRequests[0]?.id ?? null
 );
 const [catalogVendorFilter, setCatalogVendorFilter] = useState<string>('all');
  const [preselectedDispatchProductId, setPreselectedDispatchProductId] = useState<
    string | null
  >(null);
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const toastMessage = toast?.message ?? null;
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('atelier_wishlist') || '[]');
      return Array.isArray(stored) ? stored.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
 const [stripeStatus, setStripeStatus] = useState<StripeStatusResponse>({
 configured: false,
 mode: 'unconfigured',
 webhookConfigured: false,
 });
 const [stripeBusy, setStripeBusy] = useState(false);
 const [pendingStripeCheckout, setPendingStripeCheckout] = useState<{
 sessionId: string;
 url: string;
 vendorId: string;
 planId: 'growth' | 'enterprise';
 } | null>(null);

 const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
 try {
 const stored = localStorage.getItem('atelier_pavilion_theme');
 if (stored === 'dark' || stored === 'light') return stored;
 return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
 } catch {
 return 'light';
 }
 });

 useEffect(() => {
 try {
 localStorage.setItem('atelier_pavilion_theme', theme);
 if (theme === 'dark') {
 document.documentElement.classList.add('dark');
 } else {
 document.documentElement.classList.remove('dark');
 }
 } catch {}
 }, [theme]);

 const toggleTheme = useCallback((event?: React.MouseEvent) => {
 const nextTheme = theme === 'light' ? 'dark' : 'light';

 if (
 typeof document !== 'undefined' &&
 'startViewTransition' in document &&
 !window.matchMedia('(prefers-reduced-motion: reduce)').matches
 ) {
 let x = window.innerWidth - 60;
 let y = 35;

 if (event?.currentTarget && 'getBoundingClientRect' in event.currentTarget) {
 const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
 x = rect.left + rect.width / 2;
 y = rect.top + rect.height / 2;
 } else if (event?.clientX !== undefined && event?.clientY !== undefined) {
 x = event.clientX;
 y = event.clientY;
 }

 const endRadius = Math.hypot(
 Math.max(x, window.innerWidth - x),
 Math.max(y, window.innerHeight - y)
 );

 const transition = document.startViewTransition(() => {
 flushSync(() => {
 setThemeState(nextTheme);
 try {
 localStorage.setItem('atelier_pavilion_theme', nextTheme);
 if (nextTheme === 'dark') {
 document.documentElement.classList.add('dark');
 } else {
 document.documentElement.classList.remove('dark');
 }
 } catch {}
 });
 });

 transition.ready.then(() => {
 document.documentElement.animate(
 {
 clipPath: [
 `circle(0px at ${x}px ${y}px)`,
 `circle(${endRadius}px at ${x}px ${y}px)`,
 ],
 },
 {
 duration: 800,
 easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
 pseudoElement: '::view-transition-new(root)',
 }
 );
 }).catch(() => {});
 } else {
 setThemeState(nextTheme);
 try {
 localStorage.setItem('atelier_pavilion_theme', nextTheme);
 if (nextTheme === 'dark') {
 document.documentElement.classList.add('dark');
 } else {
 document.documentElement.classList.remove('dark');
 }
 } catch {}
 }
 }, [theme]);

 useEffect(() => {
  try {
   localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
   // Ignore quota errors
  }
 }, [state]);

 useEffect(() => {
  if (!firebaseAuthReady) return;

  const publicMap = new Map<string, RentalProduct>();
  const ownedMap = new Map<string, RentalProduct>();
  const demoProductIds = new Set(SEED_PRODUCTS.map((product) => product.id));

  const syncMergedProducts = () => {
   const merged = new Map<string, RentalProduct>(publicMap);
   for (const [id, item] of ownedMap.entries()) {
    merged.set(id, item);
   }
   setState((prev) => {
    if (DEMO_DATA_ENABLED) {
     for (const product of prev.products) {
      if (demoProductIds.has(product.id) && !merged.has(product.id)) {
       merged.set(product.id, product);
      }
     }
    }
    return {
     ...prev,
     products: Array.from(merged.values()),
    };
   });
  };

  const toProduct = (raw: Record<string, unknown>, docId: string): RentalProduct => ({
   id: typeof raw.id === 'string' ? raw.id : docId,
   ownerUid: typeof raw.ownerUid === 'string' ? raw.ownerUid : undefined,
   vendorId: String(raw.vendorId ?? ''),
   name: String(raw.name ?? ''),
   category: raw.category as ProductCategory,
   dailyRate: Number(raw.dailyRate ?? 0),
   weekendRate: Number(raw.weekendRate ?? 0),
   weeklyRate: raw.weeklyRate !== undefined ? Number(raw.weeklyRate) : undefined,
   stockQty: Number(raw.stockQty ?? 1),
   minOrderQty: Number(raw.minOrderQty ?? 1),
   dimensions: String(raw.dimensions ?? ''),
   material: String(raw.material ?? ''),
   description: String(raw.description ?? ''),
   imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : undefined,
   visualPreset: raw.visualPreset as RentalProduct['visualPreset'],
   isActive: Boolean(raw.isActive),
   isNew: raw.isNew !== undefined ? Boolean(raw.isNew) : undefined,
  });

  const publicQuery = query(
   collection(db, 'products'),
   where('isActive', '==', true)
  );
  const unsubPublic = onSnapshot(
   publicQuery,
   (snapshot) => {
    publicMap.clear();
    for (const d of snapshot.docs) {
     publicMap.set(d.id, toProduct(d.data() as Record<string, unknown>, d.id));
    }
    syncMergedProducts();
   },
   (error) => {
    handleFirestoreError(error, OperationType.LIST, 'products');
   }
  );

  let unsubOwned: (() => void) | undefined;
  if (firebaseUser) {
   const ownedQuery = query(
    collection(db, 'products'),
    where('ownerUid', '==', firebaseUser.uid)
   );
   unsubOwned = onSnapshot(
    ownedQuery,
    (snapshot) => {
     ownedMap.clear();
     for (const d of snapshot.docs) {
      ownedMap.set(d.id, toProduct(d.data() as Record<string, unknown>, d.id));
     }
     syncMergedProducts();
    },
    (error) => {
     handleFirestoreError(error, OperationType.LIST, 'products');
    }
   );
  }

  return () => {
   unsubPublic();
   if (unsubOwned) unsubOwned();
  };
 }, [firebaseAuthReady, firebaseUser?.uid]);

 useEffect(() => {
 const onHashChange = () => {
 const next = parseHashRoute(state.products, state.vendors, state.quoteRequests);
 setActiveViewState(next.view);
 setSelectedProductId(next.productId);
 setSelectedVendorProfileId(next.vendorId);
 setExportingQuoteId(next.quoteExportId);
 setEditingProductId(next.editingProductId);
 window.scrollTo({ top: 0, behavior: 'auto' });
 };
 window.addEventListener('hashchange', onHashChange);
 return () => window.removeEventListener('hashchange', onHashChange);
 }, [state.products, state.vendors, state.quoteRequests]);

 const setActiveView = useCallback((view: ActiveView) => {
 setActiveViewState(view);
 if (view === 'home') {
 window.location.hash = '#/';
 } else if (view === 'catalog') {
 window.location.hash = '#/catalog';
 } else if (view === 'create_shop') {
 window.location.hash = '#/create-shop';
 } else if (view === 'quote_bag') {
 window.location.hash = '#/quote-bag';
 } else if (view === 'my_quotes') {
 window.location.hash = '#/quotes';
 } else if (view === 'seller_studio') {
 window.location.hash = '#/seller';
 } else if (view === 'superadmin') {
 window.location.hash = '#/superadmin';
 } else if (view === 'terms') {
 window.location.hash = '#/terms';
 } else if (view === 'privacy') {
 window.location.hash = '#/privacy';
 }
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

 const openProductPage = useCallback((productId: string) => {
 setSelectedProductId(productId);
 setActiveViewState('product_detail');
 window.location.hash = `#/product/${encodeURIComponent(productId)}`;
 window.scrollTo({ top: 0, behavior: 'auto' });
 try {
 const key = 'atelier_recently_viewed';
 const prev = JSON.parse(localStorage.getItem(key) || '[]') as string[];
 const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
 localStorage.setItem(key, JSON.stringify(next));
 } catch {
 /* ignore */
 }
 }, []);

 const openVendorProfile = useCallback((vendorId: string) => {
 setSelectedVendorProfileId(vendorId);
 setActiveViewState('vendor_profile');
 window.location.hash = `#/vendor/${encodeURIComponent(vendorId)}`;
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

 const openCatalogForVendor = useCallback(
 (vendorId: string) => {
 setCatalogVendorFilter(vendorId);
 setActiveView('catalog');
 },
 [setActiveView]
 );

  const openCatalogSearch = useCallback(
    (params?: {
      query?: string;
      city?: string;
      category?: ProductCategory | 'All';
      startDate?: string;
    }) => {
      if (params?.startDate) {
        setState((prev) => {
          const nextStart = params.startDate!;
          const prevSpan = Math.max(
            0,
            calculateRentalDays(prev.eventContext.startDate, prev.eventContext.endDate) - 1
          );
          const nextEnd =
            prev.eventContext.endDate < nextStart
              ? addDaysIso(nextStart, prevSpan)
              : prev.eventContext.endDate;
          return {
            ...prev,
            eventContext: {
              ...prev.eventContext,
              startDate: nextStart,
              endDate: nextEnd,
            },
          };
        });
      }

      const sp = new URLSearchParams();
      if (params?.category && params.category !== 'All') {
        sp.set('cat', params.category);
      }
      if (params?.query?.trim()) {
        sp.set('q', params.query.trim());
      }
      if (params?.city?.trim()) {
        sp.set('city', params.city.trim());
      }
      const qs = sp.toString();
      setCatalogVendorFilter('all');
      window.location.hash = `#/catalog${qs ? `?${qs}` : ''}`;
      setActiveViewState('catalog');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

 const openQuoteBagPage = useCallback(() => {
 setIsQuoteBagOpen(false);
 setActiveViewState('quote_bag');
 window.location.hash = '#/quote-bag';
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

 const openQuoteBagDrawer = useCallback(() => setIsQuoteBagOpen(true), []);
 const closeQuoteBagDrawer = useCallback(() => setIsQuoteBagOpen(false), []);

 const openProductEditor = useCallback((productId: string | null) => {
 setEditingProductId(productId);
 setActiveViewState('product_editor');
 window.location.hash = productId
 ? `#/seller/product/${encodeURIComponent(productId)}/edit`
 : '#/seller/product/new';
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const showToast = useCallback(
    (msg: string, undo?: { label?: string; onUndo: () => void }) => {
      setToast({
        id: Date.now() + Math.floor(Math.random() * 1000),
        message: msg,
        undoLabel: undo ? undo.label ?? 'Undo' : undefined,
        onUndo: undo?.onUndo,
      });
    },
    []
  );

  const syncFinanceFromServer = useCallback(async () => {
    if (adminAuth.status !== 'authenticated') return;
    try {
      const [paymentsPayload, refundsPayload] = await Promise.all([
        adminAuth.authFetch<{ payments: ServerRfqPaymentPayload[] }>(
          '/api/finance/payments?limit=1000'
        ),
        adminAuth.authFetch<{ refunds: ServerRefundPayload[] }>(
          '/api/finance/refunds?limit=1000'
        ),
      ]);
      const payments = (paymentsPayload.payments ?? []).map(serverRfqPaymentToLocal);
      const refunds = (refundsPayload.refunds ?? []).map(serverRefundToLocal);
      setState((prev) => ({
        ...prev,
        rfqPayments: payments,
        refundRecords: refunds,
        quoteRequests: prev.quoteRequests.map((quote) => {
          const unlocked = payments.some(
            (payment) => payment.quoteId === quote.id && payment.status === 'verified'
          );
          return unlocked && !quote.isUnlockedBySeller
            ? { ...quote, isUnlockedBySeller: true }
            : quote;
        }),
      }));
    } catch {
      // Keep the local cache if the server cannot be reached.
    }
  }, [adminAuth.authFetch, adminAuth.status]);

  const syncSellerFinanceFromServer = useCallback(async () => {
    const vendorId = state.activeVendorId;
    if (!vendorId) return;
    try {
      const response = await fetch(
        `/api/finance/unlocks?vendorId=${encodeURIComponent(vendorId)}`,
        { cache: 'no-store' }
      );
      const payload = await readApiPayload<{ payments: ServerRfqPaymentPayload[] }>(response);
      const payments = payload.payments.map(serverRfqPaymentToLocal);
      setState((prev) => ({
        ...prev,
        rfqPayments: [
          ...payments,
          ...prev.rfqPayments.filter(
            (payment) =>
              payment.vendorId !== vendorId &&
              !payments.some((serverPayment) => serverPayment.id === payment.id)
          ),
        ],
        quoteRequests: prev.quoteRequests.map((quote) => {
          const unlocked = payments.some(
            (payment) => payment.quoteId === quote.id && payment.status === 'verified'
          );
          return unlocked && !quote.isUnlockedBySeller
            ? { ...quote, isUnlockedBySeller: true }
            : quote;
        }),
      }));
    } catch {
      // Keep local records if the server cannot be reached.
    }
  }, [state.activeVendorId]);

  useEffect(() => {
    if (adminAuth.status === 'authenticated') void syncFinanceFromServer();
    else void syncSellerFinanceFromServer();
  }, [adminAuth.status, syncFinanceFromServer, syncSellerFinanceFromServer]);

  const canViewQuoteContacts = useCallback(
   (quote: QuoteRequest) => canViewRfqContacts(quote, state.rfqPayments),
   [state.rfqPayments]
  );

  const openQuoteExportPage = useCallback(
   (quoteId: string, access: 'renter' | 'seller' = 'renter') => {
    const quote = state.quoteRequests.find((item) => item.id === quoteId);
    if (access === 'seller' && (!quote || !canViewRfqContacts(quote, state.rfqPayments))) {
     showToast('Verify the RFQ unlock payment before exporting client quotations.');
     return false;
    }
    setSelectedQuoteId(quoteId);
    setExportingQuoteId(quoteId);
    setQuoteExportAccess(access);
    setActiveViewState('quote_export');
    window.location.hash = `#/quotes/${encodeURIComponent(quoteId)}/export`;
    window.scrollTo({ top: 0, behavior: 'auto' });
    return true;
   },
   [showToast, state.quoteRequests, state.rfqPayments]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = state.products.find((p) => p.id === productId);
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists
          ? prev.filter((id) => id !== productId)
          : [productId, ...prev];
        try {
          localStorage.setItem('atelier_wishlist', JSON.stringify(next));
        } catch {
          /* ignore */
        }
        if (product) {
          showToast(
            exists
              ? `Removed ${product.name} from Saved Shortlist`
              : `Saved ${product.name} to Shortlist`
          );
        }
        return next;
      });
    },
    [state.products, showToast]
  );

  const clearWishlist = useCallback(() => {
    const previous = [...wishlistIds];
    setWishlistIds([]);
    try {
      localStorage.setItem('atelier_wishlist', '[]');
    } catch {
      /* ignore */
    }
    if (previous.length > 0) {
      showToast(`Cleared ${previous.length} saved items`, {
        onUndo: () => {
          setWishlistIds(previous);
          try {
            localStorage.setItem('atelier_wishlist', JSON.stringify(previous));
          } catch {
            /* ignore */
          }
        },
      });
    }
  }, [wishlistIds, showToast]);

 const canActiveMember = useCallback(
 (vendorId: string, capability: TeamCapability): boolean => {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const member = getActiveTeamMember(vendor);
 return hasMemberCapability(member, capability);
 },
 [state.vendors]
 );

 const requireCapability = useCallback(
 (
 vendorId: string,
 capability: TeamCapability,
 actionDescription: string
 ): boolean => {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const member = getActiveTeamMember(vendor);
 if (hasMemberCapability(member, capability)) return true;
 showToast(
 `${member.name} does not have permission to ${actionDescription}. Switch operator or grant capability in Team & Access.`
 );
 return false;
 },
 [state.vendors, showToast]
 );

 const activeVendorAlertCount = useMemo(() => {
 const activeVendor =
 state.vendors.find((v) => v.id === state.activeVendorId) ?? state.vendors[0];
 if (!activeVendor) return 0;
 const alerts = deriveOperationalAlerts({
 vendorId: activeVendor.id,
 dispatches: state.dispatches,
 reminders: state.reminders,
 alertStates: state.alertStates,
 });
 return alerts.filter((a) => !a.isSnoozed).length;
 }, [state.vendors, state.activeVendorId, state.dispatches, state.reminders, state.alertStates]);

 const openLogRentalForProduct = useCallback((productId: string) => {
 setPreselectedDispatchProductId(productId);
 setSellerTab('dispatches');
 setActiveViewState('seller_studio');
 window.location.hash = '#/seller';
 window.scrollTo({ top: 0, behavior: 'auto' });
 }, []);

  useEffect(() => {
    if (!toast) return;
    const duration = toast.onUndo ? 5500 : 3400;
    const timer = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

 const rentalDays = useMemo(
 () => calculateRentalDays(state.eventContext.startDate, state.eventContext.endDate),
 [state.eventContext.startDate, state.eventContext.endDate]
 );

 const totalBagCount = useMemo(
 () => state.quoteBag.reduce((acc, item) => acc + item.quantity, 0),
 [state.quoteBag]
 );

 const updateEventContext = useCallback((patch: Partial<EventContext>) => {
 setState((prev) => {
 const next = { ...prev.eventContext, ...patch };
 if (next.endDate < next.startDate) {
 next.endDate = next.startDate;
 }
 return { ...prev, eventContext: next };
 });
 }, []);

 const addToBag = useCallback(
 (productId: string, quantity?: number, duration: RentalDuration = '1-day') => {
 const product = state.products.find((p) => p.id === productId);
 if (!product) return;
 const addQty = quantity ?? product.minOrderQty ?? 1;

 setState((prev) => {
 const existing = prev.quoteBag.find((item) => item.productId === productId);
 if (existing) {
 return {
 ...prev,
 quoteBag: prev.quoteBag.map((item) =>
 item.productId === productId
 ? { ...item, quantity: item.quantity + addQty, duration }
 : item
 ),
 };
 }
 return {
 ...prev,
 quoteBag: [...prev.quoteBag, { productId, quantity: addQty, duration }],
 };
 });
 showToast(`Added ${addQty} × ${product.name} (${duration}) to Quote Bag`);
 },
 [state.products, showToast]
 );

 const updateBagQuantity = useCallback((productId: string, quantity: number) => {
 setState((prev) => {
 if (quantity <= 0) {
 return {
 ...prev,
 quoteBag: prev.quoteBag.filter((item) => item.productId !== productId),
 };
 }
 return {
 ...prev,
 quoteBag: prev.quoteBag.map((item) =>
 item.productId === productId ? { ...item, quantity } : item
 ),
 };
 });
 }, []);

 const updateBagDuration = useCallback(
 (productId: string, duration: RentalDuration) => {
 setState((prev) => ({
 ...prev,
 quoteBag: prev.quoteBag.map((item) =>
 item.productId === productId ? { ...item, duration } : item
 ),
 }));
 },
 []
 );

  const removeFromBag = useCallback(
    (productId: string) => {
      const removedItem = state.quoteBag.find((item) => item.productId === productId);
      const removedIndex = state.quoteBag.findIndex((item) => item.productId === productId);
      const product = state.products.find((p) => p.id === productId);

      setState((prev) => ({
        ...prev,
        quoteBag: prev.quoteBag.filter((item) => item.productId !== productId),
      }));

      if (removedItem) {
        showToast(`Removed ${product?.name ?? 'item'} from Quote Bag`, {
          onUndo: () => {
            setState((prev) => {
              if (prev.quoteBag.some((i) => i.productId === removedItem.productId)) {
                return prev;
              }
              const next = [...prev.quoteBag];
              next.splice(Math.min(removedIndex, next.length), 0, removedItem);
              return { ...prev, quoteBag: next };
            });
          },
        });
      }
    },
    [state.quoteBag, state.products, showToast]
  );

  const clearBag = useCallback(() => {
    const previousBag = [...state.quoteBag];
    setState((prev) => ({ ...prev, quoteBag: [] }));
    if (previousBag.length > 0) {
      showToast(`Cleared ${previousBag.length} items from Quote Bag`, {
        onUndo: () => {
          setState((prev) => ({
            ...prev,
            quoteBag: prev.quoteBag.length === 0 ? previousBag : prev.quoteBag,
          }));
        },
      });
    }
  }, [state.quoteBag, showToast]);

 const submitQuoteRequests = useCallback(
 (overrideContext?: Partial<EventContext>): string[] => {
 const ctx: EventContext = { ...state.eventContext, ...overrideContext };
 const fallbackDays = calculateRentalDays(ctx.startDate, ctx.endDate);

 const grouped = new Map<
 string,
 { product: RentalProduct; quantity: number; duration: RentalDuration }[]
 >();

 for (const bagItem of state.quoteBag) {
 const product = state.products.find((p) => p.id === bagItem.productId);
 if (!product) continue;
 const list = grouped.get(product.vendorId) ?? [];
 list.push({
 product,
 quantity: bagItem.quantity,
 duration: bagItem.duration ?? '1-day',
 });
 grouped.set(product.vendorId, list);
 }

 if (grouped.size === 0) return [];

 const createdIds: string[] = [];
 const nowIso = new Date().toISOString();
 const todayIso = nowIso.slice(0, 10);

 const newRequests: QuoteRequest[] = [];
 let sequenceBase = 104 + state.quoteRequests.length;

 const selectedGroups = Array.from(grouped.entries()).slice(
  0,
  state.platformConfig.rfq.distributionLimit
 );

 for (const [vendorId, vendorItems] of selectedGroups) {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 const quoteId = `QT-2026-${sequenceBase++}`;
 createdIds.push(quoteId);

 const lineItems: QuoteLineItem[] = vendorItems.map(
 ({ product, quantity, duration }) => {
 const itemDays = getDurationDays(duration);
 const packagePrice = getProductDurationPrice(product, duration);
 const effectiveRate = Number((packagePrice / itemDays).toFixed(4));
 return {
 productId: product.id,
 productName: product.name,
 category: product.category,
 quantity,
 days: itemDays,
 catalogRate: effectiveRate,
 quotedRate: effectiveRate,
 discountAmount: 0,
 };
 }
 );

 const estimateSummary = calculateVendorEstimate(
 vendorItems,
 fallbackDays,
 vendor
 );

 const draft: QuoteRequest = {
 id: quoteId,
 vendorId,
 renterName: ctx.renterName,
 renterEmail: ctx.renterEmail,
 renterPhone: ctx.renterPhone,
 isUnlockedBySeller: false,
 eventContext: {
 eventName: ctx.eventName,
 eventType: ctx.eventType,
 startDate: ctx.startDate,
 endDate: ctx.endDate,
 guestCount: ctx.guestCount,
 venueAddress: ctx.venueAddress,
 notes: ctx.notes,
 },
 createdAt: nowIso,
 updatedAt: nowIso,
 status: 'estimate_requested',
 lineItems,
 estimateSummary,
 sellerQuote: {
 deliveryFee: vendor?.defaultDeliveryFee ?? 8500,
 setupLaborFee: 0,
 damageWaiverRate: 4,
 ataServiceRate: ATA_SERVICE_CHARGE_RATE,
 taxRate: vendor?.defaultTaxRate ?? 16,
 securityDeposit: Math.round(estimateSummary.itemsSubtotal * 0.15),
 extraDiscount: 0,
 validUntil: addDaysIso(todayIso, vendor?.quoteValidityDays ?? 14),
 sellerNotes: '',
 termsText:
 vendor?.shopTerms?.paymentTerms ??
 vendor?.paymentTerms ??
 '40% deposit upon confirmation to lock event dates.',
 },
 };
 const quality = validateRfqQuality(draft);
 const duplicate = findDuplicateRfq(draft, [...newRequests, ...state.quoteRequests]);
 newRequests.push({
 ...draft,
 declaredBudgetKes: ctx.estimatedBudgetKes,
 budgetMinKes: ctx.budgetMinKes,
 budgetMaxKes: ctx.budgetMaxKes,
 qualityStatus: duplicate ? 'flagged' : quality.passed ? 'approved' : 'pending',
 qualityNotes: duplicate
  ? `Possible duplicate of ${duplicate.id}`
  : quality.issues.join('; ') || 'Quality checks passed',
 duplicateOf: duplicate?.id,
 distributionCount: 1,
 });
 }

 setState((prev) => ({
 ...prev,
 eventContext: ctx,
 quoteBag: [],
 quoteRequests: [...newRequests, ...prev.quoteRequests],
 }));

 setSelectedQuoteId(createdIds[0] ?? null);
 setActiveView('my_quotes');
 showToast(
 createdIds.length === 1
 ? `Quote request ${createdIds[0]} sent to supplier`
 : `${createdIds.length} supplier quote requests submitted`
 );

 return createdIds;
 },
 [
 state.eventContext,
 state.products,
 state.quoteBag,
 state.quoteRequests.length,
 state.vendors,
 setActiveView,
 showToast,
 ]
 );

 const addProduct = useCallback(
  async (productData: Omit<RentalProduct, 'id'>): Promise<boolean> => {
   if (!firebaseUser) {
    showToast('Sign in with your Firebase account to post rental products');
    return false;
   }
   if (!firebaseUser.emailVerified) {
    showToast('Verify your account email before posting rental products');
    return false;
   }
   if (!requireCapability(productData.vendorId, 'manage_inventory', 'add products')) {
    return false;
   }
   const vendor = state.vendors.find((v) => v.id === productData.vendorId);
   const plan = getListingPlan(vendor?.planId, state.platformConfig);
   const activeCount = state.products.filter(
    (p) => p.vendorId === productData.vendorId && p.isActive
   ).length;

   let shouldPublish = productData.isActive;
   let reasonMessage = shouldPublish
    ? `Published "${productData.name}" to catalog`
    : `Saved "${productData.name}" as draft`;

   if (vendor?.kycStatus !== 'verified') {
    shouldPublish = false;
    reasonMessage = `Saved "${productData.name}" as draft. Verify shop KYC to publish publicly`;
   } else if (vendor && !isSubscriptionActive(vendor)) {
    shouldPublish = false;
    reasonMessage = `Saved "${productData.name}" as draft. Subscription expired. Renew to publish again`;
   } else if (
    shouldPublish &&
    plan.maxActiveProducts !== null &&
    activeCount >= plan.maxActiveProducts
   ) {
    shouldPublish = false;
    reasonMessage = `Saved as draft. ${plan.name} limit (${plan.maxActiveProducts} active items) reached`;
   }

   const id = `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
   await ensureAccountProfile(firebaseUser);
   const sanitized = sanitizeRentalProductPayload(
    { ...productData, isActive: shouldPublish },
    id,
    firebaseUser.uid
   );

   const productPath = `products/${id}`;
   try {
    await setDoc(doc(db, 'products', id), {
     ...sanitized,
     createdAt: serverTimestamp(),
     updatedAt: serverTimestamp(),
    });
   } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, productPath);
   }

   setState((prev) => ({
    ...prev,
    products: prev.products.some((p) => p.id === id)
     ? prev.products
     : [{ ...sanitized }, ...prev.products],
   }));
   showToast(reasonMessage);
   return true;
  },
  [
   firebaseUser,
   ensureAccountProfile,
   requireCapability,
   state.vendors,
   state.products,
   state.platformConfig,
   showToast,
  ]
 );

 const updateProduct = useCallback(
  async (id: string, patch: Partial<RentalProduct>): Promise<boolean> => {
   if (!firebaseUser) {
    showToast('Sign in with your Firebase account to edit rental listings');
    return false;
   }
   const existing = state.products.find((p) => p.id === id);
   if (!existing) return false;
   if (existing.ownerUid && existing.ownerUid !== firebaseUser.uid) {
    showToast('Only the account that created this listing can edit it');
    return false;
   }
   if (!requireCapability(existing.vendorId, 'manage_inventory', 'edit products')) {
    return false;
   }

   if (patch.isActive === true && !existing.isActive) {
    const vendor = state.vendors.find((v) => v.id === existing.vendorId);
    if (vendor?.kycStatus !== 'verified') {
     showToast('Complete or approve Shop KYC before publishing items');
     return false;
    }
    if (!isSubscriptionActive(vendor)) {
     showToast('Subscription expired. Renew before publishing new listings');
     return false;
    }
    const plan = getListingPlan(vendor.planId, state.platformConfig);
    const activeCount = state.products.filter(
     (p) => p.vendorId === existing.vendorId && p.isActive
    ).length;
    if (plan.maxActiveProducts !== null && activeCount >= plan.maxActiveProducts) {
     showToast(
      `${plan.name} allows ${plan.maxActiveProducts} active products. Upgrade plan to publish more`
     );
     return false;
    }
   }

   const merged: Omit<RentalProduct, 'id'> = {
    ...existing,
    ...patch,
   };
   const sanitized = sanitizeRentalProductPayload(
    merged,
    id,
    existing.ownerUid ?? firebaseUser.uid
   );
   const updatePayload: Record<string, unknown> = {
    vendorId: sanitized.vendorId,
    name: sanitized.name,
    category: sanitized.category,
    dailyRate: sanitized.dailyRate,
    weekendRate: sanitized.weekendRate,
    stockQty: sanitized.stockQty,
    minOrderQty: sanitized.minOrderQty,
    dimensions: sanitized.dimensions,
    material: sanitized.material,
    description: sanitized.description,
    visualPreset: sanitized.visualPreset,
    isActive: sanitized.isActive,
    updatedAt: serverTimestamp(),
   };
   if (sanitized.weeklyRate !== undefined) {
    updatePayload.weeklyRate = sanitized.weeklyRate;
   }
   if (sanitized.imageUrl !== undefined) {
    updatePayload.imageUrl = sanitized.imageUrl;
   } else if ('imageUrl' in patch) {
    updatePayload.imageUrl = deleteField();
   }
   if (sanitized.isNew !== undefined) {
    updatePayload.isNew = sanitized.isNew;
   }

   const productPath = `products/${id}`;
   try {
    await updateDoc(doc(db, 'products', id), updatePayload);
   } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, productPath);
   }

   setState((prev) => ({
    ...prev,
    products: prev.products.map((p) => (p.id === id ? { ...p, ...sanitized } : p)),
   }));
   showToast('Updated inventory listing');
   return true;
  },
  [firebaseUser, requireCapability, state.products, state.vendors, state.platformConfig, showToast]
 );

 const deleteProduct = useCallback(
  async (id: string): Promise<boolean> => {
   if (!firebaseUser) {
    showToast('Sign in with your Firebase account to delete rental listings');
    return false;
   }
   const existing = state.products.find((p) => p.id === id);
   if (!existing) return false;
   if (existing.ownerUid && existing.ownerUid !== firebaseUser.uid) {
    showToast('Only the account that created this listing can delete it');
    return false;
   }
   if (!requireCapability(existing.vendorId, 'manage_inventory', 'delete products')) {
    return false;
   }

   const productPath = `products/${id}`;
   try {
    await deleteDoc(doc(db, 'products', id));
   } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, productPath);
   }

   setState((prev) => ({
    ...prev,
    products: prev.products.filter((p) => p.id !== id),
    quoteBag: prev.quoteBag.filter((item) => item.productId !== id),
   }));
   showToast('Removed listing from inventory');
   return true;
  },
  [firebaseUser, requireCapability, state.products, showToast]
 );

 const bulkUpdateProductsStatus = useCallback(
  async (ids: string[], isActive: boolean): Promise<boolean> => {
   if (!firebaseUser) {
    showToast('Sign in with your Firebase account to manage listings');
    return false;
   }
   const uniqueIds = Array.from(new Set(ids));
   if (uniqueIds.length === 0) return false;
   const targets = state.products.filter((p) => uniqueIds.includes(p.id));
   if (targets.length === 0) return false;

   const vendorId = targets[0].vendorId;
   if (
    !requireCapability(
     vendorId,
     'manage_inventory',
     isActive ? 'publish products' : 'archive products'
    )
   ) {
    return false;
   }

   const toChange = targets.filter((p) => p.isActive !== isActive);
   if (toChange.length === 0) {
    showToast(
     isActive
      ? 'Selected listings are already published'
      : 'Selected listings are already drafts'
    );
    return true;
   }

   if (isActive) {
    const vendor = state.vendors.find((v) => v.id === vendorId);
    if (vendor?.kycStatus !== 'verified') {
     showToast('Complete or approve Shop KYC before publishing items');
     return false;
    }
    const plan = getListingPlan(vendor.planId, state.platformConfig);
    const activeCount = state.products.filter(
     (p) => p.vendorId === vendorId && p.isActive
    ).length;
    if (
     plan.maxActiveProducts !== null &&
     activeCount + toChange.length > plan.maxActiveProducts
    ) {
     const remaining = Math.max(0, plan.maxActiveProducts - activeCount);
     showToast(
      `${plan.name} allows ${plan.maxActiveProducts} active products (${remaining} slot${remaining === 1 ? '' : 's'} left). Upgrade plan or select fewer items`
     );
     return false;
    }
   }

   const batch = writeBatch(db);
   for (const target of toChange) {
    batch.update(doc(db, 'products', target.id), {
     isActive,
     updatedAt: serverTimestamp(),
    });
   }
   try {
    await batch.commit();
   } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'products');
   }

   const changeSet = new Set(toChange.map((p) => p.id));
   setState((prev) => ({
    ...prev,
    products: prev.products.map((p) =>
     changeSet.has(p.id) ? { ...p, isActive } : p
    ),
   }));
   showToast(
    isActive
     ? `Published ${toChange.length} listing${toChange.length === 1 ? '' : 's'} to catalog`
     : `Moved ${toChange.length} listing${toChange.length === 1 ? '' : 's'} to drafts`
   );
   return true;
  },
  [firebaseUser, requireCapability, state.products, state.vendors, state.platformConfig, showToast]
 );

 const bulkDeleteProducts = useCallback(
  async (ids: string[]): Promise<boolean> => {
   if (!firebaseUser) {
    showToast('Sign in with your Firebase account to delete listings');
    return false;
   }
   const uniqueIds = Array.from(new Set(ids));
   if (uniqueIds.length === 0) return false;
   const targets = state.products.filter((p) => uniqueIds.includes(p.id));
   if (targets.length === 0) return false;

   const vendorId = targets[0].vendorId;
   if (!requireCapability(vendorId, 'manage_inventory', 'delete products')) {
    return false;
   }

   const batch = writeBatch(db);
   for (const target of targets) {
    batch.delete(doc(db, 'products', target.id));
   }
   try {
    await batch.commit();
   } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'products');
   }

   const idSet = new Set(targets.map((p) => p.id));
   setState((prev) => ({
    ...prev,
    products: prev.products.filter((p) => !idSet.has(p.id)),
    quoteBag: prev.quoteBag.filter((item) => !idSet.has(item.productId)),
   }));
   showToast(
    `Removed ${targets.length} listing${targets.length === 1 ? '' : 's'} from inventory`
   );
   return true;
  },
  [firebaseUser, requireCapability, state.products, showToast]
 );

 const saveSellerQuote = useCallback(
 (
 quoteId: string,
 lineItems: QuoteLineItem[],
 sellerQuote: SellerQuoteDetails,
 sendToRenter: boolean
 ) => {
 const targetQuote = state.quoteRequests.find((q) => q.id === quoteId);
 if (!targetQuote) return;
 if (!canViewRfqContacts(targetQuote, state.rfqPayments)) {
 showToast('Verify the RFQ unlock payment before preparing this quotation.');
 return;
 }
 if (
 !requireCapability(
 targetQuote.vendorId,
 'approve_quotes',
 sendToRenter ? 'approve and send quotes' : 'edit quotation drafts'
 )
 ) {
 return;
 }

 const vendor = state.vendors.find((v) => v.id === targetQuote.vendorId);
 const chosenTemplateId =
 sellerQuote.templateId ?? vendor?.quoteTemplateId ?? 'atelier_classic';

 if (vendor && !isQuoteTemplateUnlocked(chosenTemplateId, vendor.planId)) {
 const tplName = getQuoteTemplate(chosenTemplateId).name;
 showToast(
 `${tplName} requires Growth or Enterprise plan. Upgrade or choose a free format.`
 );
 return;
 }

 const nowIso = new Date().toISOString();
 setState((prev) => ({
 ...prev,
 quoteRequests: prev.quoteRequests.map((req) => {
 if (req.id !== quoteId) return req;
 return {
 ...req,
 lineItems,
 sellerQuote: {
 ...sellerQuote,
 templateId: chosenTemplateId,
 sentAt: sendToRenter ? nowIso : sellerQuote.sentAt,
 },
 status: sendToRenter ? 'quote_ready' : req.status,
 updatedAt: nowIso,
 };
 }),
 }));
 showToast(
 sendToRenter
 ? `Final quotation ${quoteId} sent to renter`
 : `Saved draft for ${quoteId}`
 );
 },
 [requireCapability, state.quoteRequests, state.rfqPayments, state.vendors, showToast]
 );

 const initiateRfqUnlock = useCallback(
  async (quoteId: string, method: 'manual' | 'card' = 'manual'): Promise<boolean> => {
   const quote = state.quoteRequests.find((q) => q.id === quoteId);
   if (!quote) return false;
   if (canViewRfqContacts(quote, state.rfqPayments)) {
    setSelectedQuoteId(quoteId);
    setSellerTab('builder');
    return true;
   }
   if (!requireCapability(quote.vendorId, 'approve_quotes', 'unlock RFQs')) {
    return false;
   }
   const vendor = state.vendors.find((v) => v.id === quote.vendorId);
   if (!vendor) return false;

   if (vendor.kycStatus !== 'verified') {
    showToast('Verify your shop KYC in Shop & KYC before unlocking RFQs');
    setSellerTab('shop_kyc');
    return false;
   }

   if (
    state.platformConfig.rfq.requireModerationApproval &&
    (quote.qualityStatus === 'flagged' ||
     quote.qualityStatus === 'rejected' ||
     quote.qualityStatus === 'pending')
   ) {
    showToast('This RFQ is awaiting quality approval before it can be offered as a paid opportunity.');
    return false;
   }

   const serverMethod = method === 'card' ? 'stripe_checkout' : 'manual';
   const idempotencyKey = `rfq-${quoteId}-${quote.vendorId}`
    .replace(/[^A-Za-z0-9_-]/g, '-')
    .slice(0, 120);

   try {
    const response = await fetch('/api/finance/rfq-payments', {
     method: 'POST',
     headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
     },
     body: JSON.stringify({
      quoteId,
      vendorId: quote.vendorId,
      method: serverMethod,
      declaredBudgetKes: quote.declaredBudgetKes,
      budgetMinKes: quote.budgetMinKes,
      budgetMaxKes: quote.budgetMaxKes,
      category: quote.lineItems[0]?.category,
      vendorEmail: vendor.contactEmail,
     }),
    });
    const payload = await readApiPayload<{
     payment: ServerRfqPaymentPayload;
     checkoutUrl: string | null;
     sessionId?: string;
     duplicate: boolean;
    }>(response);
    const payment = serverRfqPaymentToLocal(payload.payment);
    const todayIso = new Date().toISOString().slice(0, 10);
    const txn: BillingTransaction = {
     id: `TXN-${payment.id}`,
     date: todayIso,
     type: 'rfq_unlock',
     description: `RFQ Unlock · ${quote.id} (${payment.feeBasis.formula})`,
     amountKes: -payment.feeKes,
     currency: 'KES',
     category: 'rfq',
     status: 'pending',
     paymentMethod: payment.method,
     reference: payment.reference,
     planId: vendor.planId,
     quoteId,
     invoiceId: payment.invoiceId,
     receiptId: payment.receiptId,
     feeBasis: payment.feeBasis,
     createdAt: payment.requestedAt,
    };

    setState((prev) => ({
     ...prev,
     rfqPayments: [
      payment,
      ...prev.rfqPayments.filter((entry) => entry.id !== payment.id),
     ],
     platformNotifications: [
      {
       id: `NT-${payment.id}`,
       title: 'RFQ unlock awaiting verification',
       message: `${vendor.name} requested unlock for ${quote.id} (${formatCurrency(payment.feeKes)}).`,
       department: 'Finance',
       severity: 'info',
       readBy: [],
       createdAt: new Date().toISOString(),
       entityRef: payment.id,
      },
      ...prev.platformNotifications.filter((item) => item.entityRef !== payment.id),
     ],
     vendors: prev.vendors.map((v) =>
      v.id === vendor.id
       ? {
          ...v,
          billingTransactions: [
           txn,
           ...v.billingTransactions.filter((item) => item.reference !== payment.reference),
          ],
         }
       : v
     ),
    }));

    setSelectedQuoteId(quoteId);
    setSellerTab('requests');
    if (payload.checkoutUrl) {
     showToast('Hosted Stripe checkout opened. Contacts unlock only after the signed provider callback.');
     window.location.assign(payload.checkoutUrl);
    } else {
     showToast(
      `Unlock request submitted for ${formatCurrency(payment.feeKes)}. Contacts open after finance verification.`
     );
    }
    return true;
   } catch (error) {
    showToast(
     error instanceof Error ? error.message : 'The server could not create the unlock request.'
    );
    return false;
   }
  },
  [
   requireCapability,
   state.quoteRequests,
   state.vendors,
   state.rfqPayments,
   state.platformConfig,
   showToast,
  ]
 );

 const unlockQuoteRequest = useCallback(
 (quoteId: string): Promise<boolean> => initiateRfqUnlock(quoteId, 'manual'),
 [initiateRfqUnlock]
 );

 const createShop = useCallback(
 (input: CreateShopInput): string => {
 const nowIso = new Date().toISOString();
 const todayIso = nowIso.slice(0, 10);
 const plan = getListingPlan(input.planId, state.platformConfig);
 const topUp = Math.max(plan.monthlyPriceKes, input.initialWalletTopUpKes);
 const openingBalance = topUp - plan.monthlyPriceKes;
 const newVendorId = `vendor-${Date.now()}`;
 const periodEnd = new Date();
 periodEnd.setMonth(periodEnd.getMonth() + 1);
 const periodEndIso = periodEnd.toISOString().slice(0, 10);

 const newVendor: Vendor = {
 id: newVendorId,
 name: input.name.trim(),
 logoDataUrl: input.logoDataUrl,
 city: input.city.trim() || 'Nairobi',
 specialty: input.specialty.trim() || 'Event Furnishings & Rentals',
 contactEmail: input.contactEmail.trim(),
 phone: input.phone.trim(),
 defaultDeliveryFee: Math.max(0, input.defaultDeliveryFee),
 defaultTaxRate: Math.max(0, input.defaultTaxRate),
 quoteValidityDays: Math.max(1, input.quoteValidityDays),
 paymentTerms: input.shopTerms.paymentTerms,
 kycStatus: 'pending',
 kycDetails: {
 ...input.kycDetails,
 submittedAt: nowIso,
 },
 shopTerms: input.shopTerms,
 planId: input.planId,
 quoteTemplateId: 'atelier_classic',
 subscriptionStatus: 'active',
 subscriptionStartedAt: nowIso,
 currentPeriodEnd: periodEndIso,
 cancelAtPeriodEnd: false,
 autoPayRfqEnabled: false,
 dailyRfqLimitKes: 3000,
 monthlyRfqLimitKes: 30000,
 savedPaymentMethods: [],
 walletBalance: openingBalance,
 billingTransactions: [
 {
 id: `TXN-${Date.now() + 1}`,
 date: todayIso,
 type: 'plan_subscription',
 description: `${plan.name} Monthly Subscription`,
 amountKes: -plan.monthlyPriceKes,
 currency: 'KES',
 category: 'subscription',
 status: 'verified',
 planId: input.planId,
 invoiceId: invoiceNumber('PLAN', newVendorId),
 receiptId: receiptNumber('PLAN', newVendorId),
 createdAt: nowIso,
 },
 {
 id: `TXN-${Date.now()}`,
 date: todayIso,
 type: 'wallet_topup',
 description: 'Initial Ata Wallet Opening Deposit',
 amountKes: topUp,
 currency: 'KES',
 category: 'wallet',
 status: 'verified',
 createdAt: nowIso,
 },
 ],
 teamMembers: [
 buildDefaultOwnerMember({
 id: newVendorId,
 name: input.name.trim(),
 contactEmail: input.contactEmail.trim(),
 phone: input.phone.trim(),
 kycDetails: { directorName: input.kycDetails.directorName },
 }),
 ],
 activeMemberId: `member-${newVendorId}-owner`,
 };

 setState((prev) => ({
 ...prev,
 vendors: [newVendor, ...prev.vendors],
 activeVendorId: newVendorId,
 }));
 setSelectedQuoteId(null);
 setSellerTab('inventory');
 setActiveView('seller_studio');
 showToast(`Created "${newVendor.name}". Add products or verify KYC`);
 return newVendorId;
 },
 [setActiveView, showToast, state.platformConfig]
 );

 const updateShopProfileAndTerms = useCallback(
 (vendorId: string, patch: UpdateShopPatch) => {
 if (!requireCapability(vendorId, 'edit_shop_kyc', 'edit shop profile & KYC')) {
 return;
 }
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? {
 ...v,
 name: patch.name.trim() || v.name,
 logoDataUrl: patch.logoDataUrl,
 city: patch.city.trim() || v.city,
 specialty: patch.specialty.trim() || v.specialty,
 contactEmail: patch.contactEmail.trim() || v.contactEmail,
 phone: patch.phone.trim() || v.phone,
 defaultDeliveryFee: Math.max(0, patch.defaultDeliveryFee),
 defaultTaxRate: Math.max(0, patch.defaultTaxRate),
 quoteValidityDays: Math.max(1, patch.quoteValidityDays),
 paymentTerms: patch.shopTerms.paymentTerms,
 shopTerms: patch.shopTerms,
 kycDetails: patch.kycDetails,
 }
 : v
 ),
 }));
 showToast('Saved shop profile, logo, KYC details, and terms');
 },
 [requireCapability, showToast]
 );

 const updateVendorQuoteTemplate = useCallback(
 (vendorId: string, templateId: QuoteTemplateId): boolean => {
 if (!requireCapability(vendorId, 'edit_shop_kyc', 'change quotation format')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const tpl = getQuoteTemplate(templateId);

 if (!isQuoteTemplateUnlocked(templateId, vendor.planId)) {
 showToast(
 `${tpl.name} is a Premium format. Upgrade to Growth or Enterprise to activate it.`
 );
 return false;
 }

 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId ? { ...v, quoteTemplateId: templateId } : v
 ),
 }));
 showToast(`Activated "${tpl.name}" as ${vendor.name}'s quotation format`);
 return true;
 },
 [requireCapability, state.vendors, showToast]
 );

 const switchVendorPlan = useCallback(
 (
 vendorId: string,
 planId: ListingPlanId,
 deactivateProductIds: string[] = []
 ): boolean => {
 if (!requireCapability(vendorId, 'manage_billing', 'change subscription plan')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor || vendor.planId === planId) return false;
 const nextPlan = getListingPlan(planId, state.platformConfig);
 const deactivateSet = new Set(deactivateProductIds);
 const activeCount = state.products.filter(
 (p) =>
  p.vendorId === vendorId &&
  p.isActive &&
  !deactivateSet.has(p.id)
 ).length;

 if (
 nextPlan.maxActiveProducts !== null &&
 activeCount > nextPlan.maxActiveProducts
 ) {
 showToast(
 `Choose ${activeCount - nextPlan.maxActiveProducts} more active listing(s) to archive before downgrading to ${nextPlan.name}`
 );
 return false;
 }

 if (nextPlan.monthlyPriceKes > 0 && vendor.walletBalance < nextPlan.monthlyPriceKes) {
 showToast(
 `Top up Ata Wallet to at least ${formatCurrency(nextPlan.monthlyPriceKes)} to activate ${nextPlan.name}`
 );
 return false;
 }

 const nowIso = new Date().toISOString();
 const todayIso = nowIso.slice(0, 10);
 const periodEnd = new Date();
 periodEnd.setMonth(periodEnd.getMonth() + 1);
 const txn: BillingTransaction = {
 id: `TXN-${Date.now()}`,
 date: todayIso,
 type: 'plan_subscription',
 description: `${vendor.planId === 'free' ? 'Started' : 'Switched to'} ${nextPlan.name} (${nextPlan.maxActiveProducts === null ? 'Unlimited' : `Up to ${nextPlan.maxActiveProducts}`} products)`,
 amountKes: -nextPlan.monthlyPriceKes,
 currency: 'KES',
 category: 'subscription',
 status: 'verified',
 paymentMethod: nextPlan.monthlyPriceKes > 0 ? 'wallet' : 'manual',
 planId,
 invoiceId: invoiceNumber('PLAN', vendorId + Date.now()),
 receiptId: receiptNumber('PLAN', vendorId + Date.now()),
 createdAt: nowIso,
 };

 setState((prev) => ({
 ...prev,
 products: prev.products.map((product) =>
  deactivateSet.has(product.id) ? { ...product, isActive: false } : product
 ),
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? {
 ...v,
 planId,
 subscriptionStatus: 'active',
 subscriptionStartedAt: nowIso,
 currentPeriodEnd: periodEnd.toISOString().slice(0, 10),
 cancelAtPeriodEnd: false,
 quoteTemplateId: isQuoteTemplateUnlocked(
 v.quoteTemplateId ?? 'atelier_classic',
 planId
 )
 ? v.quoteTemplateId
 : 'atelier_classic',
 walletBalance:
  v.walletBalance - (nextPlan.monthlyPriceKes > 0 ? nextPlan.monthlyPriceKes : 0),
 billingTransactions: nextPlan.monthlyPriceKes > 0
  ? [txn, ...v.billingTransactions]
  : v.billingTransactions,
 }
 : v
 ),
 }));
 showToast(
 nextPlan.monthlyPriceKes > 0
  ? `Activated ${nextPlan.name} · renews ${periodEnd.toISOString().slice(0, 10)}`
  : `Moved to ${nextPlan.name}. Existing records were preserved`
 );
 return true;
 },
 [requireCapability, state.vendors, state.products, state.platformConfig, showToast]
 );

 const topUpVendorWallet = useCallback(
 (vendorId: string, amountKes: number) => {
 if (!requireCapability(vendorId, 'manage_billing', 'top up Ata Wallet')) {
 return;
 }
 if (amountKes <= 0) return;
 const todayIso = new Date().toISOString().slice(0, 10);
 const txn: BillingTransaction = {
 id: `TXN-${Date.now()}`,
 date: todayIso,
 type: 'wallet_topup',
 description: 'M-Pesa Ata Wallet Top-Up',
 amountKes,
 };
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? {
 ...v,
 walletBalance: v.walletBalance + amountKes,
 billingTransactions: [txn, ...v.billingTransactions],
 }
 : v
 ),
 }));
 showToast(`Credited ${formatCurrency(amountKes)} to Ata Wallet`);
 },
 [requireCapability, showToast]
 );

 const applyVerifiedStripeActivation = useCallback(
 (params: {
 vendorId: string;
 planId: 'growth' | 'enterprise';
 amountKes: number;
 sessionId: string;
 customerId?: string | null;
 subscriptionId?: string | null;
 }) => {
 const nextPlan = getListingPlan(params.planId);
 const todayIso = new Date().toISOString().slice(0, 10);
 const txnId = `STR-${params.sessionId.slice(-8).toUpperCase()}`;

 setState((prev) => ({
 ...prev,
 activeVendorId: params.vendorId,
 vendors: prev.vendors.map((v) => {
 if (v.id !== params.vendorId) return v;
 const alreadyLogged = v.billingTransactions.some((t) => t.id === txnId);
 const nextTxns: BillingTransaction[] = alreadyLogged
 ? v.billingTransactions
 : [
 {
 id: txnId,
 date: todayIso,
 type: 'stripe_subscription',
 description: `Stripe Monthly Subscription · ${nextPlan.name} (All 10 Quotation Formats Unlocked)`,
 amountKes: -params.amountKes,
 },
 ...v.billingTransactions,
 ];
 return {
 ...v,
 planId: params.planId,
 stripeCustomerId: params.customerId ?? v.stripeCustomerId,
 stripeSubscriptionId: params.subscriptionId ?? v.stripeSubscriptionId,
 stripeSubscriptionStatus: 'active',
 billingTransactions: nextTxns,
 };
 }),
 }));
 },
 []
 );

 const verifyAndApplyStripeSession = useCallback(
 async (sessionId: string): Promise<boolean> => {
 setStripeBusy(true);
 try {
 const result = await verifyStripeSession(sessionId);
 if (result.verified && result.vendorId && result.planId) {
 const plan = getListingPlan(result.planId);
 applyVerifiedStripeActivation({
 vendorId: result.vendorId,
 planId: result.planId,
 amountKes: result.amountKes ?? plan.monthlyPriceKes,
 sessionId: result.sessionId ?? sessionId,
 customerId: result.customerId,
 subscriptionId: result.subscriptionId,
 });
 setPendingStripeCheckout(null);
 setActiveViewState('seller_studio');
 setSellerTab('plans');
 showToast(
 `Stripe payment confirmed. ${plan.name} & all 10 quotation formats unlocked`
 );
 return true;
 }
 showToast(
 result.message || 'Stripe checkout payment has not been completed yet.'
 );
 return false;
 } catch (err) {
 showToast(
 err instanceof Error ? err.message : 'Unable to verify Stripe payment.'
 );
 return false;
 } finally {
 setStripeBusy(false);
 }
 },
 [applyVerifiedStripeActivation, showToast]
 );

 const startStripeSubscriptionCheckout = useCallback(
 async (vendorId: string, planId: 'growth' | 'enterprise') => {
 if (!requireCapability(vendorId, 'manage_billing', 'subscribe via Stripe')) {
 return;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return;

 if (!stripeStatus.configured) {
 showToast('Stripe billing is not configured on this server. Configure STRIPE_SECRET_KEY or switch plans using your Ata Wallet.');
 return;
 }

 setStripeBusy(true);
 try {
 const session = await createStripeCheckoutSession({
 planId,
 vendorId: vendor.id,
 vendorName: vendor.name,
 vendorEmail: vendor.contactEmail,
 });
 setPendingStripeCheckout({
 sessionId: session.sessionId,
 url: session.url,
 vendorId: vendor.id,
 planId,
 });
 showToast('Stripe Checkout ready. Click "Continue to Stripe Checkout" to complete payment.');
 } catch (err) {
 showToast(
 err instanceof Error
 ? err.message
 : 'Unable to start Stripe subscription checkout.'
 );
 } finally {
 setStripeBusy(false);
 }
 },
 [requireCapability, state.vendors, stripeStatus.configured, showToast]
 );

 const cancelVendorStripeSubscription = useCallback(
 async (vendorId: string) => {
 if (!requireCapability(vendorId, 'manage_billing', 'cancel Stripe subscription')) {
 return;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor?.stripeSubscriptionId) return;

 setStripeBusy(true);
 try {
 await cancelStripeSubscription(vendor.id, vendor.stripeSubscriptionId);
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId
 ? { ...v, stripeSubscriptionStatus: 'canceling' }
 : v
 ),
 }));
 showToast('Stripe subscription set to cancel at end of current billing period');
 } catch (err) {
 showToast(
 err instanceof Error
 ? err.message
 : 'Unable to cancel Stripe subscription.'
 );
 } finally {
 setStripeBusy(false);
 }
 },
 [requireCapability, state.vendors, showToast]
 );

 const clearPendingStripeCheckout = useCallback(() => {
 setPendingStripeCheckout(null);
 }, []);

 useEffect(() => {
 let active = true;
 fetchStripeStatus().then((status) => {
 if (active) setStripeStatus(status);
 });

 const params = new URLSearchParams(window.location.search);
 const sessionId = params.get('stripe_session_id');
 const cancelled = params.get('stripe_cancelled');

 if (sessionId) {
 verifyAndApplyStripeSession(sessionId).finally(() => {
 const cleanUrl = `${window.location.pathname}${window.location.hash || '#/seller'}`;
 window.history.replaceState({}, '', cleanUrl);
 });
 } else if (cancelled) {
 setActiveViewState('seller_studio');
 setSellerTab('plans');
 showToast('Stripe checkout was cancelled. No charge was made.');
 const cleanUrl = `${window.location.pathname}${window.location.hash || '#/seller'}`;
 window.history.replaceState({}, '', cleanUrl);
 }

 return () => {
 active = false;
 };
 }, []);

 const createManualDispatch = useCallback(
 (input: CreateManualDispatchInput): boolean => {
 if (!requireCapability(input.vendorId, 'manage_dispatches', 'log rental dispatches')) {
 return false;
 }
 if (!input.renterName.trim() || !input.eventName.trim() || !input.venueAddress.trim()) {
 showToast('Enter client name, event/booking title, and venue address');
 return false;
 }
 const validItems = input.items.filter((i) => i.quantity > 0);
 if (validItems.length === 0) {
 showToast('Select at least one rental product with quantity greater than 0');
 return false;
 }
 if (input.collectionDate < input.setupDate) {
 showToast('Collection date cannot be earlier than setup date');
 return false;
 }

 const nowIso = new Date().toISOString();
 const id = `DSP-${new Date().getFullYear()}-${String(
 state.dispatches.length + 10
 ).padStart(2, '0')}-${Math.floor(10 + Math.random() * 89)}`;

 const record: RentalDispatch = {
 id,
 vendorId: input.vendorId,
 source: 'manual',
 renterName: input.renterName.trim(),
 renterPhone: input.renterPhone.trim() || 'Not provided',
 renterEmail: input.renterEmail?.trim() || undefined,
 eventName: input.eventName.trim(),
 venueAddress: input.venueAddress.trim(),
 setupDate: input.setupDate,
 setupTime: input.setupTime || '08:00',
 collectionDate: input.collectionDate,
 collectionTime: input.collectionTime || '10:00',
 quoteValueKes: Math.max(0, Number(input.quoteValueKes) || 0),
 items: validItems,
 status: input.status,
 assignedMemberName: input.assignedMemberName?.trim() || undefined,
 notes: input.notes?.trim() || undefined,
 createdAt: nowIso,
 updatedAt: nowIso,
 };

 setState((prev) => ({
 ...prev,
 dispatches: [record, ...prev.dispatches],
 }));
 setPreselectedDispatchProductId(null);
 showToast(`Logged rental dispatch ${record.id} for ${record.renterName}`);
 return true;
 },
 [requireCapability, state.dispatches.length, showToast]
 );

 const updateDispatchStatus = useCallback(
 (dispatchId: string, status: DispatchStatus) => {
 const target = state.dispatches.find((d) => d.id === dispatchId);
 if (!target) return;
 if (!requireCapability(target.vendorId, 'manage_dispatches', 'update dispatch status')) {
 return;
 }
 const nowIso = new Date().toISOString();
 setState((prev) => ({
 ...prev,
 dispatches: prev.dispatches.map((d) =>
 d.id === dispatchId ? { ...d, status, updatedAt: nowIso } : d
 ),
 }));
 const statusText: Record<DispatchStatus, string> = {
 scheduled: 'Scheduled Setup',
 out_on_site: 'Out on Site (Setup Complete)',
 collection_due: 'Collection Due',
 returned: 'Returned to Warehouse',
 };
 showToast(`${target.eventName} marked as ${statusText[status]}`);
 },
 [requireCapability, state.dispatches, showToast]
 );

 const deleteDispatch = useCallback(
 (dispatchId: string) => {
 const target = state.dispatches.find((d) => d.id === dispatchId);
 if (!target) return;
 if (!requireCapability(target.vendorId, 'manage_dispatches', 'remove dispatches')) {
 return;
 }
 setState((prev) => ({
 ...prev,
 dispatches: prev.dispatches.filter((d) => d.id !== dispatchId),
 }));
 showToast(`Removed dispatch ${dispatchId}`);
 },
 [requireCapability, state.dispatches, showToast]
 );

 const addOperationalReminder = useCallback(
 (input: {
 vendorId: string;
 title: string;
 dueDate: string;
 dueTime?: string;
 notes?: string;
 }): boolean => {
 if (!requireCapability(input.vendorId, 'manage_dispatches', 'create operational reminders')) {
 return false;
 }
 if (!input.title.trim() || !input.dueDate) {
 showToast('Enter a reminder title and due date');
 return false;
 }
 const reminder: OperationalReminder = {
 id: `REM-${Date.now()}`,
 vendorId: input.vendorId,
 title: input.title.trim(),
 dueDate: input.dueDate,
 dueTime: input.dueTime?.trim() || undefined,
 notes: input.notes?.trim() || undefined,
 completed: false,
 createdAt: new Date().toISOString(),
 };
 setState((prev) => ({
 ...prev,
 reminders: [reminder, ...prev.reminders],
 }));
 showToast('Added shop reminder to Alerts & Schedule');
 return true;
 },
 [requireCapability, showToast]
 );

 const completeOperationalReminder = useCallback(
 (reminderId: string) => {
 const target = state.reminders.find((r) => r.id === reminderId);
 if (!target) return;
 if (
 !requireCapability(
 target.vendorId,
 'manage_dispatches',
 'complete operational reminders'
 )
 ) {
 return;
 }
 setState((prev) => ({
 ...prev,
 reminders: prev.reminders.map((r) =>
 r.id === reminderId ? { ...r, completed: true } : r
 ),
 }));
 showToast('Reminder marked complete');
 },
 [requireCapability, state.reminders, showToast]
 );

  const snoozeOperationalAlert = useCallback(
    (alertId: string, days = 1) => {
      const prevEntry = state.alertStates[alertId];
      const snoozedUntil = addDaysIso(getLocalTodayIso(), Math.max(1, days));
      setState((prev) => ({
        ...prev,
        alertStates: {
          ...prev.alertStates,
          [alertId]: { ...prev.alertStates[alertId], snoozedUntil },
        },
      }));
      showToast(`Snoozed alert until ${snoozedUntil}`, {
        onUndo: () => {
          setState((prev) => {
            const nextStates = { ...prev.alertStates };
            if (prevEntry) nextStates[alertId] = prevEntry;
            else delete nextStates[alertId];
            return { ...prev, alertStates: nextStates };
          });
        },
      });
    },
    [state.alertStates, showToast]
  );

  const dismissOperationalAlert = useCallback(
    (alertId: string) => {
      const prevEntry = state.alertStates[alertId];
      setState((prev) => ({
        ...prev,
        alertStates: {
          ...prev.alertStates,
          [alertId]: { ...prev.alertStates[alertId], dismissed: true },
        },
      }));
      showToast('Alert dismissed', {
        onUndo: () => {
          setState((prev) => {
            const nextStates = { ...prev.alertStates };
            if (prevEntry) nextStates[alertId] = prevEntry;
            else delete nextStates[alertId];
            return { ...prev, alertStates: nextStates };
          });
        },
      });
    },
    [state.alertStates, showToast]
  );

 const setActiveTeamMember = useCallback(
 (vendorId: string, memberId: string) => {
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return;
 const member = getVendorTeamMembers(vendor).find((m) => m.id === memberId);
 if (!member) return;
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) =>
 v.id === vendorId ? { ...v, activeMemberId: memberId } : v
 ),
 }));
 showToast(`Operating as ${member.name}`);
 },
 [state.vendors, showToast]
 );

 const addTeamMember = useCallback(
 (vendorId: string, input: AddTeamMemberInput): boolean => {
 if (!requireCapability(vendorId, 'manage_team', 'add team members')) {
 return false;
 }
 if (!input.name.trim() || !input.email.includes('@')) {
 showToast('Enter a valid team member name and email');
 return false;
 }
 const newMember = {
 id: `member-${Date.now()}`,
 name: input.name.trim(),
 email: input.email.trim(),
 phone: input.phone?.trim() || undefined,
 rolePreset: input.rolePreset,
 capabilities:
 input.rolePreset === 'owner'
 ? ([
 'approve_quotes',
 'manage_inventory',
 'manage_dispatches',
 'manage_team',
 'manage_billing',
 'edit_shop_kyc',
 ] as TeamCapability[])
 : [...input.capabilities],
 isActive: true,
 addedAt: new Date().toISOString(),
 };
 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) => {
 if (v.id !== vendorId) return v;
 const existing = getVendorTeamMembers(v);
 return {
 ...v,
 teamMembers: [...existing, newMember],
 };
 }),
 }));
 showToast(`Added ${newMember.name} to team`);
 return true;
 },
 [requireCapability, showToast]
 );

 const updateTeamMemberCapabilities = useCallback(
 (
 vendorId: string,
 memberId: string,
 rolePreset: TeamRolePreset,
 capabilities: TeamCapability[]
 ): boolean => {
 if (!requireCapability(vendorId, 'manage_team', 'update member permissions')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const members = getVendorTeamMembers(vendor);
 const target = members.find((m) => m.id === memberId);
 if (!target) return false;

 if (target.rolePreset === 'owner' && !capabilities.includes('manage_team')) {
 showToast('Primary shop owner must retain Team Management capability');
 return false;
 }

 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) => {
 if (v.id !== vendorId) return v;
 const currentMembers = getVendorTeamMembers(v);
 return {
 ...v,
 teamMembers: currentMembers.map((m) =>
 m.id === memberId
 ? {
 ...m,
 rolePreset,
 capabilities:
 rolePreset === 'owner'
 ? ([
 'approve_quotes',
 'manage_inventory',
 'manage_dispatches',
 'manage_team',
 'manage_billing',
 'edit_shop_kyc',
 ] as TeamCapability[])
 : [...capabilities],
 }
 : m
 ),
 };
 }),
 }));
 showToast(`Updated permissions for ${target.name}`);
 return true;
 },
 [requireCapability, state.vendors, showToast]
 );

 const removeTeamMember = useCallback(
 (vendorId: string, memberId: string): boolean => {
 if (!requireCapability(vendorId, 'manage_team', 'remove team members')) {
 return false;
 }
 const vendor = state.vendors.find((v) => v.id === vendorId);
 if (!vendor) return false;
 const members = getVendorTeamMembers(vendor);
 const target = members.find((m) => m.id === memberId);
 if (!target) return false;
 if (target.rolePreset === 'owner' || members.length <= 1) {
 showToast('Cannot remove the primary shop owner');
 return false;
 }

 setState((prev) => ({
 ...prev,
 vendors: prev.vendors.map((v) => {
 if (v.id !== vendorId) return v;
 const remaining = getVendorTeamMembers(v).filter(
 (m) => m.id !== memberId
 );
 return {
 ...v,
 teamMembers: remaining,
 activeMemberId:
 v.activeMemberId === memberId ? remaining[0]?.id : v.activeMemberId,
 };
 }),
 }));
 showToast(`Removed ${target.name} from team`);
 return true;
 },
 [requireCapability, state.vendors, showToast]
 );

 const acceptQuote = useCallback(
 (quoteId: string) => {
 const nowIso = new Date().toISOString();
 const targetQuote = state.quoteRequests.find((q) => q.id === quoteId);
 if (!targetQuote || !canViewRfqContacts(targetQuote, state.rfqPayments)) {
 showToast('Verify the RFQ unlock payment before confirming this booking.');
 return;
 }
 setState((prev) => {
 const nextQuotes = prev.quoteRequests.map((req) =>
 req.id === quoteId ? { ...req, status: 'accepted' as const, updatedAt: nowIso } : req
 );
 const alreadySynced = prev.dispatches.some((d) => d.quoteId === quoteId);
 let nextDispatches = prev.dispatches;

 if (targetQuote && !alreadySynced) {
 const totals = calculateSellerQuoteTotals(
 targetQuote.lineItems,
 targetQuote.sellerQuote
 );
 const syncedDispatch: RentalDispatch = {
 id: `DSP-${targetQuote.id}`,
 vendorId: targetQuote.vendorId,
 source: 'quote_sync',
 quoteId: targetQuote.id,
 renterName: targetQuote.renterName,
 renterPhone: targetQuote.renterPhone,
 renterEmail: targetQuote.renterEmail,
 eventName: targetQuote.eventContext.eventName,
 venueAddress: targetQuote.eventContext.venueAddress,
 setupDate: targetQuote.eventContext.startDate,
 setupTime: '08:30',
 collectionDate: targetQuote.eventContext.endDate,
 collectionTime: '10:30',
 quoteValueKes: totals.finalTotal,
 items: targetQuote.lineItems.map((li) => ({
 productId: li.productId,
 productName: li.productName,
 quantity: li.quantity,
 })),
 status: 'scheduled',
 notes: targetQuote.sellerQuote.sellerNotes || 'Auto-synced from accepted quotation.',
 createdAt: nowIso,
 updatedAt: nowIso,
 };
 nextDispatches = [syncedDispatch, ...prev.dispatches];
 }

 return {
 ...prev,
 quoteRequests: nextQuotes,
 dispatches: nextDispatches,
 };
 });
 showToast(
 `Booking confirmed for ${quoteId}. Contacts unlocked and scheduled in Dispatches`
 );
 },
 [state.quoteRequests, state.rfqPayments, showToast]
 );

  const requestQuoteRevision = useCallback(
    (quoteId: string, note: string, revisionMeta?: RevisionMeta) => {
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        quoteRequests: prev.quoteRequests.map((req) =>
          req.id === quoteId
            ? {
                ...req,
                status: 'revision_requested',
                revisionNote: note,
                revisionMeta:
                  revisionMeta &&
                  (revisionMeta.requestedChanges ||
                    revisionMeta.targetBudgetKes ||
                    revisionMeta.referenceUrl)
                    ? revisionMeta
                    : req.revisionMeta,
                updatedAt: nowIso,
              }
            : req
        ),
      }));
      showToast(`Revision note sent for ${quoteId}`);
    },
    [showToast]
  );

 const declineQuote = useCallback(
 (quoteId: string) => {
 const nowIso = new Date().toISOString();
 setState((prev) => ({
 ...prev,
 quoteRequests: prev.quoteRequests.map((req) =>
 req.id === quoteId ? { ...req, status: 'declined', updatedAt: nowIso } : req
 ),
 }));
 showToast(`Declined quotation ${quoteId}`);
 },
 [showToast]
 );

 const setActiveVendorId = useCallback((id: string) => {
 setState((prev) => ({ ...prev, activeVendorId: id }));
 }, []);

  const activeEmployee = useMemo(
  () =>
   state.platformEmployees.find((employee) => employee.id === state.activeEmployeeId) ??
   state.platformEmployees[0],
  [state.platformEmployees, state.activeEmployeeId]
  );

  const platformAnalytics = useMemo(
  () =>
   derivePlatformAnalytics(
    state.vendors,
    state.products,
    state.quoteRequests,
    state.platformConfig
   ),
  [state.vendors, state.products, state.quoteRequests, state.platformConfig]
  );

  const appendAuditLog = useCallback(
  (input: {
   action: string;
   entityType: string;
   entityId: string;
   details: string;
  }) => {
   const entry: AuditLogEntry = {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    actorId: activeEmployee?.id ?? 'system',
    actorName: activeEmployee?.name ?? 'System',
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    details: input.details,
    immutable: true,
   };
   setState((prev) => ({ ...prev, auditLogs: [entry, ...prev.auditLogs] }));
  },
  [activeEmployee]
  );

  const hasPlatformPermission = useCallback(
  (permission: PlatformPermission) =>
   Boolean(
    activeEmployee?.isActive &&
     activeEmployee.mfaEnabled &&
     activeEmployee.permissions.includes(permission)
   ),
  [activeEmployee]
  );

  const authorizeAction = useCallback(
  async (input: {
   action: PlatformAction;
   entityType: string;
   entityId: string;
   details: string;
   department?: string;
  }) => {
   const permission = permissionForPlatformAction(input.action);
   if (!hasPlatformPermission(permission)) {
    showToast(`Your administrator role does not have ${permission} permission.`);
    return false;
   }
   const result = await authorizePlatformAction({
    ...input,
    actorName: activeEmployee?.name ?? 'System',
   });
   if (!result.authorized) {
    showToast(result.message ?? 'Server authorization was denied.');
    return false;
   }
   return true;
  },
  [activeEmployee, hasPlatformPermission, showToast]
  );

  const syncPlatformConfigFromServer = useCallback(async () => {
   try {
    const response = await fetch('/api/platform/config');
    if (!response.ok) return false;
    const payload = (await response.json()) as ServerPlatformConfigPayload;
    if (!Array.isArray(payload.plans) || !payload.rfq) return false;
    const nextConfig = fromServerPlatformConfig(payload, state.platformConfig);
    savePlatformConfig(nextConfig);
    setState((prev) => ({ ...prev, platformConfig: nextConfig }));
    return true;
   } catch {
    return false;
   }
  }, [state.platformConfig]);

  useEffect(() => {
   void syncPlatformConfigFromServer();
  }, []);

  const setActiveEmployeeId = useCallback((id: string) => {
   setState((prev) => ({ ...prev, activeEmployeeId: id }));
  }, []);

  const updatePlatformConfig = useCallback(
  async (config: PlatformConfig) => {
   const authorized = await authorizeAction({
    action: 'update_platform_config',
    entityType: 'platform_config',
    entityId: 'main',
    details: `Plans: ${config.plans.length}; RFQ rate: ${config.rfq.rate}`,
   });
   if (!authorized) return false;
   const nextConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
    updatedBy: activeEmployee?.name ?? 'platform_administrator',
   };
   savePlatformConfig(nextConfig);
   setState((prev) => ({ ...prev, platformConfig: nextConfig }));
   try {
    const response = await fetch('/api/platform/config', {
     method: 'POST',
     headers: {
      'Content-Type': 'application/json',
      'x-platform-admin-token': getPlatformAdminToken(),
     },
     body: JSON.stringify(toServerPlatformConfig(nextConfig)),
    });
    if (!response.ok) {
     showToast('Saved locally, but the server rejected configuration synchronisation.');
    }
   } catch {
    showToast('Saved locally, but the server configuration could not be reached.');
   }
   appendAuditLog({
    action: 'Updated platform configuration',
    entityType: 'platform_config',
    entityId: 'main',
    details: `Plans: ${nextConfig.plans.length}; RFQ rate: ${nextConfig.rfq.rate}`,
   });
   showToast('Platform pricing configuration updated');
   return true;
  },
  [activeEmployee, appendAuditLog, authorizeAction, showToast]
  );

  const updatePlatformPlan = useCallback(
  async (id: ListingPlanId, patch: Partial<PlatformConfig['plans'][number]>) => {
   const nextConfig: PlatformConfig = {
    ...state.platformConfig,
    plans: state.platformConfig.plans.map((plan) =>
     plan.id === id ? { ...plan, ...patch } : plan
    ),
   };
   return updatePlatformConfig(nextConfig);
  },
  [state.platformConfig, updatePlatformConfig]
  );

  const updateRfqConfig = useCallback(
  async (patch: Partial<PlatformConfig['rfq']>) =>
   updatePlatformConfig({
    ...state.platformConfig,
    rfq: { ...state.platformConfig.rfq, ...patch },
   }),
  [state.platformConfig, updatePlatformConfig]
  );

  const invitePlatformEmployee = useCallback(
  async (input: {
   name: string;
   email: string;
   department: PlatformEmployee['department'];
   role: PlatformEmployee['role'];
   managerId?: string;
  }) => {
   if (!input.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    showToast('Enter a valid employee name and email');
    return false;
   }
   const authorized = await authorizeAction({
    action: 'invite_employee',
    entityType: 'employee',
    entityId: input.email.trim().toLowerCase(),
    details: `${input.name.trim()} · ${input.role}`,
    department: input.department,
   });
   if (!authorized) return false;
   const employee: PlatformEmployee = {
    id: `emp-${Date.now()}`,
    name: input.name.trim(),
    email: input.email.trim(),
    department: input.department,
    role: input.role,
    managerId: input.managerId,
    permissions: [...PLATFORM_ROLE_PERMISSIONS[input.role]],
    isActive: true,
    mfaEnabled: true,
    createdAt: new Date().toISOString(),
   };
   setState((prev) => ({
    ...prev,
    platformEmployees: [...prev.platformEmployees, employee],
    platformNotifications: [
     {
      id: `NT-${Date.now()}`,
      title: 'Employee invited',
      message: `${employee.name} joined ${employee.department}.`,
      department: 'Platform Operations',
      severity: 'info',
      readBy: [],
      createdAt: new Date().toISOString(),
      entityRef: employee.id,
     },
     ...prev.platformNotifications,
    ],
   }));
   appendAuditLog({
    action: 'Invited employee',
    entityType: 'employee',
    entityId: employee.id,
    details: `${employee.name} · ${employee.role}`,
   });
   showToast(`Invited ${employee.name}`);
   return true;
  },
  [appendAuditLog, authorizeAction, showToast]
  );

  const updatePlatformEmployee = useCallback(
  async (
   id: string,
   patch: Partial<
    Pick<
     PlatformEmployee,
     'permissions' | 'isActive' | 'mfaEnabled' | 'department' | 'role'
    >
   >
  ) => {
   const target = state.platformEmployees.find((employee) => employee.id === id);
   if (!target) return false;
   const authorized = await authorizeAction({
    action: 'update_employee',
    entityType: 'employee',
    entityId: id,
    details: patch.isActive === false ? 'Suspended employee' : 'Updated employee access',
    department: patch.department ?? target.department,
   });
   if (!authorized) return false;
   const normalizedPatch =
    patch.role && patch.permissions === undefined
     ? { ...patch, permissions: [...PLATFORM_ROLE_PERMISSIONS[patch.role]] }
     : patch;
   setState((prev) => ({
    ...prev,
    platformEmployees: prev.platformEmployees.map((employee) =>
     employee.id === id ? { ...employee, ...normalizedPatch } : employee
    ),
   }));
   appendAuditLog({
    action: normalizedPatch.isActive === false ? 'Suspended employee' : 'Updated employee access',
    entityType: 'employee',
    entityId: id,
    details: target.name,
   });
   return true;
  },
  [state.platformEmployees, appendAuditLog, authorizeAction]
  );

  const createSupportTicket = useCallback(
  (input: {
   subject: string;
   requesterName: string;
   requesterEmail: string;
   requesterType: SupportTicket['requesterType'];
   category: string;
   priority: SupportTicket['priority'];
   message: string;
  }) => {
   const id = `TKT-${Date.now().toString().slice(-6)}`;
   const nowIso = new Date().toISOString();
   const ticket: SupportTicket = {
    id,
    subject: input.subject,
    requesterName: input.requesterName,
    requesterEmail: input.requesterEmail,
    requesterType: input.requesterType,
    category: input.category,
    priority: input.priority,
    status: 'new',
    department: 'Customer Care',
    createdAt: nowIso,
    updatedAt: nowIso,
    messages: [
     {
      id: `MSG-${Date.now()}`,
      at: nowIso,
      author: input.requesterName,
      body: input.message,
      isInternal: false,
     },
    ],
    attachments: [],
   };
   setState((prev) => ({ ...prev, supportTickets: [ticket, ...prev.supportTickets] }));
   appendAuditLog({
    action: 'Created support ticket',
    entityType: 'support_ticket',
    entityId: id,
    details: input.subject,
   });
   return id;
  },
  [appendAuditLog]
  );

  const updateSupportTicket = useCallback(
  (id: string, patch: Partial<SupportTicket>) => {
   setState((prev) => ({
    ...prev,
    supportTickets: prev.supportTickets.map((ticket) =>
     ticket.id === id ? { ...ticket, ...patch, updatedAt: new Date().toISOString() } : ticket
    ),
   }));
   appendAuditLog({
    action: 'Updated support ticket',
    entityType: 'support_ticket',
    entityId: id,
    details: Object.keys(patch).join(', '),
   });
  },
  [appendAuditLog]
  );

  const addSupportTicketMessage = useCallback(
  (id: string, body: string, isInternal: boolean) => {
   if (!body.trim()) return;
   setState((prev) => ({
    ...prev,
    supportTickets: prev.supportTickets.map((ticket) =>
     ticket.id === id
      ? {
       ...ticket,
       updatedAt: new Date().toISOString(),
       messages: [
        ...ticket.messages,
        {
         id: `MSG-${Date.now()}`,
         at: new Date().toISOString(),
         author: activeEmployee?.name ?? 'Administrator',
         body: body.trim(),
         isInternal,
        },
       ],
      }
      : ticket
    ),
   }));
  },
  [activeEmployee]
  );

  const createModerationCase = useCallback(
  (input: {
   type: ModerationCase['type'];
   subjectId: string;
   subjectLabel: string;
   submittedBy: string;
   risk: ModerationCase['risk'];
   notes: string;
  }) => {
   const id = `MOD-${Date.now().toString().slice(-6)}`;
   const nowIso = new Date().toISOString();
   const moderationCase: ModerationCase = {
    id,
    ...input,
    status: 'pending',
    createdAt: nowIso,
    updatedAt: nowIso,
   };
   setState((prev) => ({
    ...prev,
    moderationCases: [moderationCase, ...prev.moderationCases],
   }));
   appendAuditLog({
    action: 'Created moderation case',
    entityType: 'moderation_case',
    entityId: id,
    details: input.subjectLabel,
   });
   return id;
  },
  [appendAuditLog]
  );

  const updateModerationCase = useCallback(
  (id: string, patch: Partial<ModerationCase>) => {
   setState((prev) => ({
    ...prev,
    moderationCases: prev.moderationCases.map((item) =>
     item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
    ),
   }));
   appendAuditLog({
    action: 'Updated moderation case',
    entityType: 'moderation_case',
    entityId: id,
    details: patch.status ?? 'case updated',
   });
  },
  [appendAuditLog]
  );

  const verifyRfqPayment = useCallback(
    async (paymentId: string, evidenceReference?: string): Promise<boolean> => {
      const payment = state.rfqPayments.find((item) => item.id === paymentId);
      if (
        !payment ||
        payment.method !== 'manual' ||
        payment.status !== 'pending_verification'
      ) {
        return false;
      }
      try {
        const payload = await adminAuth.authFetch<{ payment: ServerRfqPaymentPayload }>(
          `/api/finance/payments/${encodeURIComponent(paymentId)}/verify`,
          {
            method: 'POST',
            body: JSON.stringify({
              evidenceReference: evidenceReference?.trim() || payment.reference,
            }),
          }
        );
        const verified = serverRfqPaymentToLocal(payload.payment);
        setState((prev) => ({
          ...prev,
          rfqPayments: prev.rfqPayments.map((item) =>
            item.id === paymentId ? verified : item
          ),
          quoteRequests: prev.quoteRequests.map((quote) =>
            quote.id === payment.quoteId
              ? { ...quote, isUnlockedBySeller: true }
              : quote
          ),
          vendors: prev.vendors.map((vendor) =>
            vendor.id === payment.vendorId
              ? {
                  ...vendor,
                  billingTransactions: vendor.billingTransactions.map((txn) =>
                    txn.reference === payment.reference
                      ? { ...txn, status: 'verified' as const }
                      : txn
                  ),
                }
              : vendor
          ),
        }));
        showToast(`Payment verified. Full RFQ ${payment.quoteId} is now unlocked.`);
        return true;
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : 'The server could not verify the payment.'
        );
        return false;
      }
    },
    [adminAuth.authFetch, state.rfqPayments, showToast]
  );

  const failRfqPayment = useCallback(
    async (paymentId: string, reason: string): Promise<boolean> => {
      const payment = state.rfqPayments.find((item) => item.id === paymentId);
      if (!payment || payment.status !== 'pending_verification') return false;
      try {
        const payload = await adminAuth.authFetch<{ payment: ServerRfqPaymentPayload }>(
          `/api/finance/payments/${encodeURIComponent(paymentId)}/fail`,
          { method: 'POST', body: JSON.stringify({ reason }) }
        );
        const failed = serverRfqPaymentToLocal(payload.payment);
        setState((prev) => ({
          ...prev,
          rfqPayments: prev.rfqPayments.map((item) => (item.id === paymentId ? failed : item)),
          vendors: prev.vendors.map((vendor) =>
            vendor.id === payment.vendorId
              ? {
                  ...vendor,
                  billingTransactions: vendor.billingTransactions.map((txn) =>
                    txn.reference === payment.reference
                      ? { ...txn, status: 'failed' as const }
                      : txn
                  ),
                }
              : vendor
          ),
        }));
        return true;
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : 'The server could not fail the payment.'
        );
        return false;
      }
    },
    [adminAuth.authFetch, state.rfqPayments, showToast]
  );

  const createApprovalRequest = useCallback(
  async (input: {
   type: ApprovalRequest['type'];
   subject: string;
   description: string;
   amountKes?: number;
   department: string;
   requiredApprovals?: number;
  }) => {
   const approval: ApprovalRequest = {
    id: `APR-${Date.now().toString().slice(-6)}`,
    ...input,
    requestedBy: activeEmployee?.id ?? 'system',
    status: 'pending',
    requiredApprovals:
     input.requiredApprovals ?? ((input.amountKes ?? 0) >= 20000 ? 2 : 1),
    decisions: [],
    createdAt: new Date().toISOString(),
   };
   setState((prev) => ({
    ...prev,
    approvalRequests: [approval, ...prev.approvalRequests],
   }));
   showToast(`Approval request ${approval.id} created`);
   return true;
  },
  [activeEmployee, showToast]
  );

  const requestRfqRefund = useCallback(
    async (paymentId: string, reason: string): Promise<boolean> => {
      const payment = state.rfqPayments.find((item) => item.id === paymentId);
      if (!payment || payment.status !== 'verified') return false;
      const amountMinor = kesToMinor(payment.feeKes);
      if (amountMinor == null || amountMinor <= 0) return false;
      try {
        const payload = await adminAuth.authFetch<{ refund: ServerRefundPayload }>(
          '/api/finance/refunds',
          {
            method: 'POST',
            headers: { 'Idempotency-Key': newIdempotencyKey(`refund-${paymentId}`) },
            body: JSON.stringify({ paymentId, amountMinor, reason }),
          }
        );
        const refund = serverRefundToLocal(payload.refund);
        setState((prev) => ({
          ...prev,
          refundRecords: [
            refund,
            ...prev.refundRecords.filter((item) => item.id !== refund.id),
          ],
        }));
        await createApprovalRequest({
          type: 'refund',
          subject: `Refund ${formatCurrency(refund.amountKes)} for ${payment.quoteId}`,
          description: refund.id,
          amountKes: refund.amountKes,
          department: 'Finance',
          requiredApprovals: payload.refund.requiredApprovals,
        });
        return true;
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : 'The server could not request the refund.'
        );
        return false;
      }
    },
    [adminAuth.authFetch, createApprovalRequest, showToast, state.rfqPayments]
  );

  const decideApprovalRequest = useCallback(
    async (id: string, decision: 'approved' | 'rejected', note?: string): Promise<boolean> => {
      const request = state.approvalRequests.find((item) => item.id === id);
      if (!request || request.status !== 'pending') return false;

      if (request.type === 'refund') {
        const refundId = request.description;
        try {
          const endpoint = decision === 'approved' ? 'approve' : 'reject';
          const payload = await adminAuth.authFetch<{
            refund: ServerRefundPayload;
            processed?: boolean;
          }>(`/api/finance/refunds/${encodeURIComponent(refundId)}/${endpoint}`, {
            method: 'POST',
            body: JSON.stringify({ note }),
          });
          const refund = serverRefundToLocal(payload.refund);
          const at = new Date().toISOString();
          const resolved =
            decision === 'rejected' || refund.status === 'processed' || refund.status === 'rejected';
          setState((prev) => ({
            ...prev,
            approvalRequests: prev.approvalRequests.map((item) =>
              item.id === id
                ? {
                    ...item,
                    decisions: [
                      ...item.decisions,
                      {
                        employeeId: activeEmployee?.id ?? 'system',
                        decision,
                        note,
                        at,
                      },
                    ],
                    status: decision === 'rejected' ? 'rejected' : resolved ? 'approved' : 'pending',
                    resolvedAt: resolved ? at : undefined,
                  }
                : item
            ),
            refundRecords: prev.refundRecords.map((item) =>
              item.id === refund.id || item.id === refundId ? refund : item
            ),
            rfqPayments:
              decision === 'approved' && refund.status === 'processed'
                ? prev.rfqPayments.map((payment) =>
                    payment.id === refund.paymentId ? { ...payment, status: 'refunded' as const } : payment
                  )
                : prev.rfqPayments,
          }));
          appendAuditLog({
            action: `${decision === 'approved' ? 'Approved' : 'Rejected'} refund request`,
            entityType: 'refund',
            entityId: refundId,
            details: note ?? request.subject,
          });
          showToast(
            refund.status === 'processed'
              ? 'Refund processed and recorded in the finance ledger.'
              : refund.status === 'rejected'
                ? 'Refund rejected.'
                : 'Additional approval recorded for this refund.'
          );
          return true;
        } catch (error) {
          showToast(
            error instanceof Error ? error.message : 'The server could not decide the refund.'
          );
          return false;
        }
      }

      const authorized = await authorizeAction({
        action: decision === 'approved' ? 'approve_approval' : 'reject_approval',
        entityType: 'approval_request',
        entityId: id,
        details: `${request.type} · ${request.subject}`,
        department: request.department,
      });
      if (!authorized) return false;
      const decisions = [
        ...request.decisions,
        {
          employeeId: activeEmployee?.id ?? 'system',
          decision,
          note,
          at: new Date().toISOString(),
        },
      ];
      const isComplete = decisions.length >= request.requiredApprovals;
      setState((prev) => ({
        ...prev,
        approvalRequests: prev.approvalRequests.map((item) =>
          item.id === id
            ? {
                ...item,
                decisions,
                status: decision === 'rejected' ? 'rejected' : isComplete ? 'approved' : 'pending',
                resolvedAt: decision === 'rejected' || isComplete ? new Date().toISOString() : undefined,
              }
            : item
        ),
      }));
      appendAuditLog({
        action: `${decision === 'approved' ? 'Approved' : 'Rejected'} request`,
        entityType: 'approval_request',
        entityId: id,
        details: request.subject,
      });
      return true;
    },
    [
      activeEmployee,
      adminAuth.authFetch,
      appendAuditLog,
      authorizeAction,
      showToast,
      state.approvalRequests,
    ]
  );

  const setVendorRfqSettings = useCallback(
  (
   vendorId: string,
   settings: {
    autoPayRfqEnabled?: boolean;
    dailyRfqLimitKes?: number;
    monthlyRfqLimitKes?: number;
   }
  ) => {
   setState((prev) => ({
    ...prev,
    vendors: prev.vendors.map((vendor) =>
     vendor.id === vendorId ? { ...vendor, ...settings } : vendor
    ),
   }));
   appendAuditLog({
    action: 'Updated RFQ payment settings',
    entityType: 'vendor',
    entityId: vendorId,
    details: Object.keys(settings).join(', '),
   });
  },
  [appendAuditLog]
  );

  const addSavedPaymentMethod = useCallback(
  (
   vendorId: string,
   method: { brand: string; last4: string; tokenRef: string }
  ) => {
   const saved: SavedPaymentMethod = {
    id: `pm-${Date.now()}`,
    ...method,
    isDefault: true,
    addedAt: new Date().toISOString(),
   };
   setState((prev) => ({
    ...prev,
    vendors: prev.vendors.map((vendor) =>
     vendor.id === vendorId
      ? {
       ...vendor,
       savedPaymentMethods: [
        ...(vendor.savedPaymentMethods ?? []).map((item) => ({
         ...item,
         isDefault: false,
        })),
        saved,
       ],
       defaultPaymentMethodId: saved.id,
       stripeCardBrand: method.brand,
       stripeCardLast4: method.last4,
      }
      : vendor
    ),
   }));
   appendAuditLog({
    action: 'Added tokenised payment method',
    entityType: 'vendor',
    entityId: vendorId,
    details: `${method.brand} ending ${method.last4}`,
   });
   showToast('Payment card saved as a token. Raw card details were not stored.');
  },
  [appendAuditLog, showToast]
  );

  const removeSavedPaymentMethod = useCallback(
  (vendorId: string, methodId: string) => {
   setState((prev) => ({
    ...prev,
    vendors: prev.vendors.map((vendor) => {
     if (vendor.id !== vendorId) return vendor;
     const methods = (vendor.savedPaymentMethods ?? []).filter((item) => item.id !== methodId);
     return {
      ...vendor,
      savedPaymentMethods: methods,
      defaultPaymentMethodId:
       vendor.defaultPaymentMethodId === methodId ? methods[0]?.id : vendor.defaultPaymentMethodId,
      autoPayRfqEnabled: methods.length ? vendor.autoPayRfqEnabled : false,
      stripeCardBrand: methods[0]?.brand,
      stripeCardLast4: methods[0]?.last4,
     };
    }),
   }));
  },
  []
  );

  const setDefaultPaymentMethod = useCallback((vendorId: string, methodId: string) => {
  setState((prev) => ({
   ...prev,
   vendors: prev.vendors.map((vendor) =>
    vendor.id === vendorId
     ? {
      ...vendor,
      defaultPaymentMethodId: methodId,
      savedPaymentMethods: (vendor.savedPaymentMethods ?? []).map((item) => ({
       ...item,
       isDefault: item.id === methodId,
      })),
     }
     : vendor
   ),
  }));
  }, []);

  const createInternalTask = useCallback(
  (input: { title: string; department: string; assigneeId?: string; dueDate?: string }) => {
   const task: InternalTask = {
    id: `TSK-${Date.now().toString().slice(-6)}`,
    ...input,
    status: 'open',
    createdBy: activeEmployee?.id ?? 'system',
    createdAt: new Date().toISOString(),
   };
   setState((prev) => ({ ...prev, internalTasks: [task, ...prev.internalTasks] }));
  },
  [activeEmployee]
  );

  const updateInternalTask = useCallback((id: string, patch: Partial<InternalTask>) => {
  setState((prev) => ({
   ...prev,
   internalTasks: prev.internalTasks.map((task) =>
    task.id === id ? { ...task, ...patch } : task
   ),
  }));
  }, []);

  const createAnnouncement = useCallback(
  (input: { title: string; body: string; audience: string }) => {
   const announcement: Announcement = {
    id: `ANN-${Date.now().toString().slice(-6)}`,
    ...input,
    createdBy: activeEmployee?.name ?? 'Administrator',
    createdAt: new Date().toISOString(),
   };
   setState((prev) => ({
    ...prev,
    announcements: [announcement, ...prev.announcements],
   }));
  },
  [activeEmployee]
  );

  const value: MarketplaceContextValue = {
    vendors: state.vendors,
    products: state.products,
    quoteBag: state.quoteBag,
    wishlistIds,
    eventContext: state.eventContext,
    quoteRequests: state.quoteRequests,
    dispatches: state.dispatches,
    reminders: state.reminders,
    alertStates: state.alertStates,
    activeVendorAlertCount,
    preselectedDispatchProductId,
    setPreselectedDispatchProductId,
    openLogRentalForProduct,
    activeVendorId: state.activeVendorId,
    activeView,
    sellerTab,
    selectedProductId,
    selectedVendorProfileId,
    selectedQuoteId,
    editingProductId,
    exportingQuoteId,
    quoteExportAccess,
    catalogVendorFilter,
    rentalDays,
    totalBagCount,
    toastMessage,
    toast,
    dismissToast,
    setActiveView,
    setSellerTab,
    setSelectedQuoteId,
    setActiveVendorId,
    setCatalogVendorFilter,
    openProductPage,
    openVendorProfile,
    openCatalogForVendor,
    openCatalogSearch,
    openQuoteBagPage,
    isQuoteBagOpen,
    openQuoteBagDrawer,
    closeQuoteBagDrawer,
    openQuoteExportPage,
    canViewQuoteContacts,
    openProductEditor,
    showToast,
    toggleWishlist,
    clearWishlist,
    canActiveMember,
 updateEventContext,
 addToBag,
 updateBagQuantity,
 updateBagDuration,
 removeFromBag,
 clearBag,
 submitQuoteRequests,
 addProduct,
 updateProduct,
 deleteProduct,
 bulkUpdateProductsStatus,
 bulkDeleteProducts,
 saveSellerQuote,
 unlockQuoteRequest,
 createShop,
 updateShopProfileAndTerms,
 updateVendorQuoteTemplate,
 switchVendorPlan,
 topUpVendorWallet,
 stripeStatus,
 stripeBusy,
 pendingStripeCheckout,
 clearPendingStripeCheckout,
 startStripeSubscriptionCheckout,
 verifyAndApplyStripeSession,
 cancelVendorStripeSubscription,
 createManualDispatch,
 updateDispatchStatus,
 deleteDispatch,
 addOperationalReminder,
 completeOperationalReminder,
 snoozeOperationalAlert,
 dismissOperationalAlert,
 setActiveTeamMember,
 addTeamMember,
 updateTeamMemberCapabilities,
 removeTeamMember,
 acceptQuote,
 requestQuoteRevision,
 declineQuote,
 platformConfig: state.platformConfig,
 platformEmployees: state.platformEmployees,
 activeEmployeeId: state.activeEmployeeId,
 rfqPayments: state.rfqPayments,
 refundRecords: state.refundRecords,
 supportTickets: state.supportTickets,
 moderationCases: state.moderationCases,
 approvalRequests: state.approvalRequests,
 auditLogs: state.auditLogs,
 internalTasks: state.internalTasks,
 announcements: state.announcements,
 platformNotifications: state.platformNotifications,
 platformAnalytics,
 setActiveEmployeeId,
 hasPlatformPermission,
 syncPlatformConfigFromServer,
 updatePlatformConfig,
 updatePlatformPlan,
 updateRfqConfig,
 invitePlatformEmployee,
 updatePlatformEmployee,
 createSupportTicket,
 updateSupportTicket,
 addSupportTicketMessage,
 createModerationCase,
 updateModerationCase,
 initiateRfqUnlock,
 verifyRfqPayment,
 failRfqPayment,
 requestRfqRefund,
 createApprovalRequest,
 decideApprovalRequest,
 setVendorRfqSettings,
 addSavedPaymentMethod,
 removeSavedPaymentMethod,
 setDefaultPaymentMethod,
 createInternalTask,
 updateInternalTask,
 createAnnouncement,
 appendAuditLog,
 theme,
 toggleTheme,
 };

 return (
 <MarketplaceContext.Provider value={value}>
 {children}
 </MarketplaceContext.Provider>
 );
};

export function useMarketplace(): MarketplaceContextValue {
 const ctx = useContext(MarketplaceContext);
 if (!ctx) {
 throw new Error('useMarketplace must be used inside MarketplaceProvider');
 }
 return ctx;
}
