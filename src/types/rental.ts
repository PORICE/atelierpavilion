export type ProductCategory =
 | 'Tents'
 | 'Furniture & Seating'
 | 'Tables'
 | 'Audio Visual'
 | 'Linens & Tableware'
 | 'Lighting & Decor'
 | 'Entertainment & Attractions';

export type VisualPreset =
 | 'clearspan_pavilion'
 | 'bentwood_chair'
 | 'round_banquet'
 | 'festoon_lighting'
 | 'timber_stage'
 | 'velvet_lounge';

export type QuoteStatus =
 | 'estimate_requested'
 | 'quote_ready'
 | 'revision_requested'
 | 'accepted'
 | 'declined';

export type ActiveView =
 | 'home'
 | 'catalog'
 | 'product_detail'
 | 'vendor_profile'
 | 'create_shop'
 | 'quote_bag'
 | 'my_quotes'
 | 'quote_export'
 | 'seller_studio'
 | 'product_editor'
 | 'stripe_checkout'
 | 'superadmin'
 | 'terms'
 | 'privacy'
 | 'not_found';

export type RentalDuration = '1-day' | 'weekend' | 'weekly';

export type ListingPlanId = 'free' | 'starter' | 'growth' | 'enterprise';

export type SubscriptionStatus =
 | 'active'
 | 'canceling'
 | 'past_due'
 | 'expired'
 | 'inactive';

export type QuoteTemplateId =
 | 'atelier_classic'
 | 'nairobi_clean'
 | 'safari_linen'
 | 'savanna_editorial'
 | 'executive_slate'
 | 'botanical_conservatory'
 | 'terracotta_arch'
 | 'kensington_gold'
 | 'nordic_minimal'
 | 'royal_pavilion';

export type KycStatus = 'pending' | 'verified';

export type TeamRolePreset =
 | 'owner'
 | 'operations_manager'
 | 'sales_coordinator'
 | 'warehouse_lead'
 | 'accountant'
 | 'custom';

export type TeamCapability =
 | 'approve_quotes'
 | 'manage_inventory'
 | 'manage_dispatches'
 | 'manage_team'
 | 'manage_billing'
 | 'edit_shop_kyc';

export interface TeamMember {
 id: string;
 name: string;
 email: string;
 phone?: string;
 rolePreset: TeamRolePreset;
 capabilities: TeamCapability[];
 isActive: boolean;
 addedAt: string;
}

export type DispatchStatus =
 | 'scheduled'
 | 'out_on_site'
 | 'collection_due'
 | 'returned';

export interface DispatchLineItem {
 productId: string;
 productName: string;
 quantity: number;
}

export interface RentalDispatch {
 id: string;
 vendorId: string;
 source: 'quote_sync' | 'manual';
 quoteId?: string;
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
 createdAt: string;
 updatedAt: string;
}

export interface OperationalReminder {
 id: string;
 vendorId: string;
 title: string;
 dueDate: string;
 dueTime?: string;
 relatedDispatchId?: string;
 notes?: string;
 completed: boolean;
 createdAt: string;
}

export interface AlertStateEntry {
 snoozedUntil?: string;
 dismissed?: boolean;
}

export interface ListingPlan {
 id: ListingPlanId;
 name: string;
 audience: string;
 monthlyPriceKes: number;
 maxActiveProducts: number | null;
 /** Legacy display value retained for older screens; live fees use the central RFQ formula. */
 rfqUnlockFeeKes: number;
 maxStaffAccounts: number;
 maxLocations: number;
 features: string[];
 includedQuoteFormats: number;
 prioritySupport: boolean;
 apiAccess: boolean;
 isActive: boolean;
}

export interface VendorKycDetails {
 legalName: string;
 registrationNumber: string;
 kraPin: string;
 countyPermitNumber: string;
 directorName: string;
 directorNationalId: string;
 documentNames: string[];
 payoutMethod: 'M-Pesa Paybill / Till' | 'Bank Transfer';
 payoutAccount: string;
 submittedAt: string;
 verifiedAt?: string;
}

export interface ShopTerms {
 paymentTerms: string;
 cancellationPolicy: string;
 damagePolicy: string;
 annualRatePolicy: string;
}

export type BillingCategory = 'subscription' | 'rfq' | 'wallet' | 'refund' | 'credit';

export interface BillingTransaction {
 id: string;
 date: string;
 type: 'plan_subscription' | 'rfq_unlock' | 'wallet_topup' | 'stripe_subscription' | 'refund' | 'credit';
 description: string;
 amountKes: number;
 currency?: 'KES';
 category?: BillingCategory;
 status?: 'pending' | 'verified' | 'failed' | 'refunded';
 paymentMethod?: 'wallet' | 'card' | 'mpesa' | 'bank' | 'manual';
 reference?: string;
 planId?: ListingPlanId;
 quoteId?: string;
 invoiceId?: string;
 receiptId?: string;
 taxKes?: number;
 providerFeeKes?: number;
 feeBasis?: RfqFeeBreakdown;
 createdAt?: string;
}

export interface Vendor {
 id: string;
 name: string;
 logoDataUrl?: string;
 city: string;
 specialty: string;
 contactEmail: string;
 phone: string;
 defaultTaxRate: number;
 defaultDeliveryFee: number;
 quoteValidityDays: number;
 paymentTerms: string;
 kycStatus: KycStatus;
 kycDetails: VendorKycDetails;
 shopTerms: ShopTerms;
 planId: ListingPlanId;
 quoteTemplateId?: QuoteTemplateId;
 stripeCustomerId?: string;
 stripeSubscriptionId?: string;
 stripeSubscriptionStatus?: SubscriptionStatus;
 stripeCardBrand?: string;
 stripeCardLast4?: string;
 subscriptionStatus?: SubscriptionStatus;
 subscriptionStartedAt?: string;
 currentPeriodEnd?: string;
 cancelAtPeriodEnd?: boolean;
 savedPaymentMethods?: SavedPaymentMethod[];
 defaultPaymentMethodId?: string;
 autoPayRfqEnabled?: boolean;
 dailyRfqLimitKes?: number;
 monthlyRfqLimitKes?: number;
 walletBalance: number;
 billingTransactions: BillingTransaction[];
 teamMembers?: TeamMember[];
 activeMemberId?: string;
}

export interface RentalProduct {
 id: string;
 vendorId: string;
 name: string;
 category: ProductCategory;
 dailyRate: number;
 weekendRate: number;
 weeklyRate?: number;
 stockQty: number;
 minOrderQty: number;
 dimensions: string;
 material: string;
 description: string;
 imageUrl?: string;
 visualPreset: VisualPreset;
 isActive: boolean;
 isNew?: boolean;
}

export interface QuoteBagItem {
 productId: string;
 quantity: number;
 duration: RentalDuration;
}

export interface EventContext {
 eventName: string;
 eventType: string;
 startDate: string;
 endDate: string;
 guestCount: number;
 venueAddress: string;
 renterName: string;
 renterEmail: string;
 renterPhone: string;
 notes: string;
 estimatedBudgetKes?: number;
 budgetMinKes?: number;
 budgetMaxKes?: number;
}

export interface QuoteLineItem {
 productId: string;
 productName: string;
 category: ProductCategory;
 quantity: number;
 days: number;
 catalogRate: number;
 quotedRate: number;
 discountAmount: number;
}

export interface SavedClientSignature {
 clientKey: string;
 clientName: string;
 imageDataUrl: string;
 savedAt: string;
}

export interface EstimateSummary {
 itemsSubtotal: number;
 ataServiceRate: number;
 ataServiceFee: number;
 estimatedTax: number;
 estimatedTotal: number;
}

export interface SellerQuoteDetails {
  deliveryFee: number;
  setupLaborFee: number;
  damageWaiverRate: number;
  ataServiceRate: number;
  taxRate: number;
  securityDeposit: number;
  extraDiscount: number;
  validUntil: string;
  sellerNotes: string;
  termsText: string;
  paymentInstructions?: string;
  templateId?: QuoteTemplateId;
  sentAt?: string;
}

export interface RevisionMeta {
  requestedChanges?: string;
  targetBudgetKes?: number;
  referenceUrl?: string;
}

export interface QuoteRequest {
  id: string;
  vendorId: string;
  renterName: string;
  renterEmail: string;
  renterPhone: string;
  isUnlockedBySeller: boolean;
  eventContext: {
    eventName: string;
    eventType: string;
    startDate: string;
    endDate: string;
    guestCount: number;
    venueAddress: string;
    notes: string;
  };
  createdAt: string;
  updatedAt: string;
  status: QuoteStatus;
  lineItems: QuoteLineItem[];
  estimateSummary: EstimateSummary;
  sellerQuote: SellerQuoteDetails;
  revisionNote?: string;
  revisionMeta?: RevisionMeta;
  declaredBudgetKes?: number;
  budgetMinKes?: number;
  budgetMaxKes?: number;
  qualityStatus?: 'pending' | 'approved' | 'flagged' | 'rejected';
  qualityNotes?: string;
  duplicateOf?: string;
  materialUpdateAt?: string;
  distributionCount?: number;
}

export interface SavedPaymentMethod {
 id: string;
 brand: string;
 last4: string;
 tokenRef: string;
 isDefault: boolean;
 addedAt: string;
}

export interface RfqFeeBreakdown {
 feeKes: number;
 declaredValueKes: number;
 basis: 'declared_budget' | 'budget_range_midpoint' | 'category_fallback';
 formula: string;
 categoryFallbackKes?: number;
 rangeMidpointUsed?: boolean;
}

export interface PlatformRfqConfig {
 rate: number;
 minFeeKes: number;
 maxFeeKes: number;
 fallbackByCategory: Record<ProductCategory, number>;
 distributionLimit: number;
 requireModerationApproval: boolean;
}

export interface PlatformConfig {
 version: number;
 plans: ListingPlan[];
 rfq: PlatformRfqConfig;
 taxRatePercent: number;
 paymentProviderChargesNote: string;
 updatedAt: string;
 updatedBy: string;
}

export type PlatformRole =
 | 'superadmin'
 | 'executive'
 | 'finance_manager'
 | 'finance_officer'
 | 'moderator_manager'
 | 'moderator'
 | 'customer_care_manager'
 | 'customer_care_agent'
 | 'operations_manager'
 | 'technical_administrator';

export type PlatformPermission =
 | 'view'
 | 'create'
 | 'edit'
 | 'approve'
 | 'reject'
 | 'refund'
 | 'export'
 | 'delete'
 | 'suspend'
 | 'configure';

export interface PlatformEmployee {
 id: string;
 name: string;
 email: string;
 department: 'Executive' | 'Finance' | 'Moderation' | 'Customer Care' | 'Platform Operations';
 role: PlatformRole;
 managerId?: string;
 permissions: PlatformPermission[];
 isActive: boolean;
 mfaEnabled: boolean;
 createdAt: string;
 lastLoginAt?: string;
}

export interface ApprovalRequest {
 id: string;
 type: 'refund' | 'pricing_change' | 'account_suspension' | 'security_change' | 'other';
 subject: string;
 description: string;
 amountKes?: number;
 requestedBy: string;
 department: string;
 status: 'pending' | 'approved' | 'rejected';
 requiredApprovals: number;
 decisions: { employeeId: string; decision: 'approved' | 'rejected'; note?: string; at: string }[];
 createdAt: string;
 resolvedAt?: string;
}

export interface AuditLogEntry {
 id: string;
 at: string;
 actorId: string;
 actorName: string;
 action: string;
 entityType: string;
 entityId: string;
 details: string;
 immutable: true;
}

export interface SupportTicketMessage {
 id: string;
 at: string;
 author: string;
 body: string;
 isInternal: boolean;
}

export interface SupportTicket {
 id: string;
 subject: string;
 requesterName: string;
 requesterEmail: string;
 requesterType: 'customer' | 'supplier';
 category: string;
 priority: 'low' | 'normal' | 'high' | 'urgent';
 status: 'new' | 'assigned' | 'in_progress' | 'waiting_customer' | 'waiting_department' | 'escalated' | 'resolved' | 'closed';
 assignedTo?: string;
 department: 'Customer Care' | 'Finance' | 'Moderation' | 'Platform Operations';
 createdAt: string;
 updatedAt: string;
 messages: SupportTicketMessage[];
 resolutionNotes?: string;
 attachments: string[];
}

export interface ModerationCase {
 id: string;
 type: 'supplier_verification' | 'listing' | 'rfq' | 'user_report';
 subjectId: string;
 subjectLabel: string;
 submittedBy: string;
 status: 'pending' | 'in_review' | 'approved' | 'rejected' | 'escalated';
 risk: 'low' | 'medium' | 'high';
 assignedTo?: string;
 notes: string;
 createdAt: string;
 updatedAt: string;
 resolution?: string;
}

export interface RfqPayment {
 id: string;
 quoteId: string;
 vendorId: string;
 feeKes: number;
 method: 'manual' | 'card';
 status: 'pending_verification' | 'verified' | 'failed' | 'refunded';
 feeBasis: RfqFeeBreakdown;
 reference: string;
 requestedAt: string;
 verifiedAt?: string;
 failureReason?: string;
 invoiceId?: string;
 receiptId?: string;
}

export interface RefundRecord {
 id: string;
 paymentId?: string;
 vendorId?: string;
 amountKes: number;
 reason: string;
 status: 'requested' | 'approved' | 'rejected' | 'processed';
 requestedBy: string;
 approvedBy?: string;
 createdAt: string;
 processedAt?: string;
}

export interface InternalTask {
 id: string;
 title: string;
 department: string;
 assigneeId?: string;
 dueDate?: string;
 status: 'open' | 'in_progress' | 'done';
 createdBy: string;
 createdAt: string;
}

export interface Announcement {
 id: string;
 title: string;
 body: string;
 audience: string;
 createdBy: string;
 createdAt: string;
}

export interface PlatformNotification {
 id: string;
 title: string;
 message: string;
 department: string;
 severity: 'info' | 'warning' | 'critical';
 readBy: string[];
 createdAt: string;
 entityRef?: string;
}
