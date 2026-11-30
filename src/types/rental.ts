export type ProductCategory =
 | 'Tents'
 | 'Furniture & Seating'
 | 'Tables'
 | 'Audio Visual'
 | 'Linens & Tableware'
 | 'Lighting & Decor';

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
 | 'not_found';

export type RentalDuration = '1-day' | 'weekend' | 'weekly';

export type ListingPlanId = 'starter' | 'growth' | 'enterprise';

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
 rfqUnlockFeeKes: number;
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

export interface BillingTransaction {
 id: string;
 date: string;
 type: 'plan_subscription' | 'rfq_unlock' | 'wallet_topup' | 'stripe_subscription';
 description: string;
 amountKes: number;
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
 stripeSubscriptionStatus?: 'active' | 'canceling' | 'inactive';
 stripeCardBrand?: string;
 stripeCardLast4?: string;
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
}
