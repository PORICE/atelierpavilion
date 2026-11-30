import {
 EventContext,
 OperationalReminder,
 ProductCategory,
 QuoteRequest,
 RentalDispatch,
 RentalProduct,
 Vendor,
} from '../types/rental';
import { ROLE_PRESET_INFO } from '../utils/operations';

export const HERO_IMAGE_URL =
 '/src/assets/images/hero_sailcloth_marquee_1795818237776.jpg';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
 'Tents',
 'Furniture & Seating',
 'Tables',
 'Audio Visual',
 'Linens & Tableware',
 'Lighting & Decor',
 'Entertainment & Attractions',
];

export const SEED_VENDORS: Vendor[] = [
 {
 id: 'vendor-starab',
 name: 'Starab Lounges',
 city: 'Karen, Nairobi',
 specialty: 'Modular event lounges, dining chairs & cocktail seating',
 contactEmail: 'bookings@starablounges.example',
 phone: '+254 722 418 900',
 defaultTaxRate: 16,
 defaultDeliveryFee: 8500,
 quoteValidityDays: 14,
 paymentTerms:
 '40% deposit on confirmation to lock dates. Balance and refundable security deposit due 5 days before load-in within Nairobi.',
 kycStatus: 'verified',
 kycDetails: {
 legalName: 'Starab Event Furnishings Ltd',
 registrationNumber: 'PVT-2021-88412',
 kraPin: 'P051948201K',
 countyPermitNumber: 'NCC-BP-2026-4410',
 directorName: 'Grace Muthoni',
 directorNationalId: '28419022',
 documentNames: ['CR12_Starab_2026.pdf', 'KRA_Tax_Compliance.pdf'],
 payoutMethod: 'M-Pesa Paybill / Till',
 payoutAccount: 'Till 5428910 · Starab Event Furnishings',
 submittedAt: '2026-01-10T09:00:00Z',
 verifiedAt: '2026-01-11T14:20:00Z',
 },
 shopTerms: {
 paymentTerms:
 '40% deposit on confirmation to lock dates. Balance and refundable security deposit due 5 days before load-in within Nairobi.',
 cancellationPolicy:
 'Full deposit refund up to 14 days before load-in; 50% credit towards rescheduled dates within 7–13 days.',
 damagePolicy:
 'Normal event wear is covered by the 4% waiver. Burn marks, structural breakage, or missing cushions billed at replacement cost.',
 annualRatePolicy:
 'Published KES rates cover standard 2026 calendar seasons with multi-day weekend and 7-day packages automatically discounted.',
 },
 planId: 'growth',
 quoteTemplateId: 'savanna_editorial',
 subscriptionStatus: 'active',
 stripeCardBrand: 'Visa',
 stripeCardLast4: '4242',
 walletBalance: 4500,
 billingTransactions: [
 {
 id: 'TXN-1001',
 date: '2026-11-01',
 type: 'wallet_topup',
 description: 'M-Pesa Ata Wallet Top-Up',
 amountKes: 11900,
 },
 {
 id: 'STR-4242GR',
 date: '2026-11-01',
 type: 'stripe_subscription',
 description: 'Stripe Subscription (Visa •••• 4242) · Growth Plan (Up to 10 products)',
 amountKes: -6500,
 },
 {
 id: 'TXN-1003',
 date: '2026-11-20',
 type: 'rfq_unlock',
 description: 'RFQ Unlock · QT-2026-103 (Lavington Private Dinner)',
 amountKes: -450,
 },
 {
 id: 'TXN-1004',
 date: '2026-11-24',
 type: 'rfq_unlock',
 description: 'RFQ Unlock · QT-2026-101 (Karen Garden Reception)',
 amountKes: -450,
 },
 ],
 activeMemberId: 'member-starab-owner',
 teamMembers: [
 {
 id: 'member-starab-owner',
 name: 'Grace Muthoni',
 email: 'grace@starablounges.example',
 phone: '+254 722 418 900',
 rolePreset: 'owner',
 capabilities: [...ROLE_PRESET_INFO.owner.capabilities],
 isActive: true,
 addedAt: '2026-01-10T09:00:00Z',
 },
 {
 id: 'member-starab-sales',
 name: 'Peter Kamau',
 email: 'peter.quotes@starablounges.example',
 phone: '+254 721 884 120',
 rolePreset: 'sales_coordinator',
 capabilities: [...ROLE_PRESET_INFO.sales_coordinator.capabilities],
 isActive: true,
 addedAt: '2026-03-04T09:00:00Z',
 },
 {
 id: 'member-starab-warehouse',
 name: 'Dennis Kiprop',
 email: 'warehouse@starablounges.example',
 phone: '+254 714 552 090',
 rolePreset: 'warehouse_lead',
 capabilities: [...ROLE_PRESET_INFO.warehouse_lead.capabilities],
 isActive: true,
 addedAt: '2026-04-18T09:00:00Z',
 },
 ],
 },
 {
 id: 'vendor-kensington',
 name: 'Kensington Marquee & Timber',
 city: 'Runda, Nairobi',
 specialty: 'Sailcloth tents, clear-span pavilions & oak banquet tables',
 contactEmail: 'quotes@kensingtonnairobi.example',
 phone: '+254 733 604 210',
 defaultTaxRate: 16,
 defaultDeliveryFee: 18000,
 quoteValidityDays: 14,
 paymentTerms:
 '50% booking retainer upon acceptance. Ground-stake survey included for Karen, Runda, and Muthaiga garden venues.',
 kycStatus: 'verified',
 kycDetails: {
 legalName: 'Kensington Marquee & Timber Kenya Ltd',
 registrationNumber: 'CPR-2019-33108',
 kraPin: 'P051622094M',
 countyPermitNumber: 'NCC-BP-2026-1198',
 directorName: 'Samuel Njoroge',
 directorNationalId: '24901345',
 documentNames: ['CR12_Kensington_2026.pdf', 'County_Permit_2026.pdf'],
 payoutMethod: 'Bank Transfer',
 payoutAccount: 'NCBA Westlands · Acc 0192837465',
 submittedAt: '2026-01-14T11:00:00Z',
 verifiedAt: '2026-01-15T10:15:00Z',
 },
 shopTerms: {
 paymentTerms:
 '50% booking retainer upon acceptance. Ground-stake survey included for Karen, Runda, and Muthaiga garden venues.',
 cancellationPolicy:
 'Retainer is transferable to a new date within 6 months if notice is given 21 days prior to rigging.',
 damagePolicy:
 'Client ensures clear underground utility markings prior to staking; weighted ballast incurs extra rigging fee.',
 annualRatePolicy:
 '2026–2027 corporate and peak December rates locked upon quote confirmation.',
 },
 planId: 'growth',
 quoteTemplateId: 'kensington_gold',
 subscriptionStatus: 'active',
 stripeCardBrand: 'Mastercard',
 stripeCardLast4: '4444',
 walletBalance: 6000,
 billingTransactions: [
 {
 id: 'TXN-2001',
 date: '2026-11-02',
 type: 'wallet_topup',
 description: 'Bank Settlement Ata Wallet Top-Up',
 amountKes: 12500,
 },
 {
 id: 'STR-4444MC',
 date: '2026-11-02',
 type: 'stripe_subscription',
 description: 'Stripe Subscription (Mastercard •••• 4444) · Growth Plan (Up to 10 products)',
 amountKes: -6500,
 },
 ],
 activeMemberId: 'member-kens-owner',
 teamMembers: [
 {
 id: 'member-kens-owner',
 name: 'Samuel Njoroge',
 email: 'samuel@kensingtonnairobi.example',
 phone: '+254 733 604 210',
 rolePreset: 'owner',
 capabilities: [...ROLE_PRESET_INFO.owner.capabilities],
 isActive: true,
 addedAt: '2026-01-14T11:00:00Z',
 },
 {
 id: 'member-kens-ops',
 name: 'Alice Wanjiru',
 email: 'alice.ops@kensingtonnairobi.example',
 phone: '+254 720 912 405',
 rolePreset: 'operations_manager',
 capabilities: [...ROLE_PRESET_INFO.operations_manager.capabilities],
 isActive: true,
 addedAt: '2026-02-20T09:00:00Z',
 },
 ],
 },
 {
 id: 'vendor-nairobi-av',
 name: 'Nairobi Sound & Stage',
 city: 'Westlands, Nairobi',
 specialty: 'Modular staging, line-array PA systems & event lighting',
 contactEmail: 'production@nairobisound.example',
 phone: '+254 711 890 340',
 defaultTaxRate: 16,
 defaultDeliveryFee: 12000,
 quoteValidityDays: 10,
 paymentTerms:
 '50% deposit upon confirmation. Certified audio technician included for load-in and soundcheck.',
 kycStatus: 'verified',
 kycDetails: {
 legalName: 'Nairobi Sound & Stage Productions Ltd',
 registrationNumber: 'PVT-2022-51209',
 kraPin: 'P052011874X',
 countyPermitNumber: 'NCC-BP-2026-7821',
 directorName: 'Brian Otieno',
 directorNationalId: '30118294',
 documentNames: ['CR12_NairobiSound.pdf', 'KRA_PIN_Cert.pdf'],
 payoutMethod: 'M-Pesa Paybill / Till',
 payoutAccount: 'Paybill 4092811 · Acc NBO-AV',
 submittedAt: '2026-02-01T08:30:00Z',
 verifiedAt: '2026-02-02T09:45:00Z',
 },
 shopTerms: {
 paymentTerms:
 '50% deposit upon confirmation. Certified audio technician included for load-in and soundcheck.',
 cancellationPolicy:
 'Full refund less 10% admin fee if cancelled at least 10 days before event date.',
 damagePolicy:
 'Dedicated 3-phase or stabilized generator power must be supplied at venue to protect audio amps.',
 annualRatePolicy:
 'Standard 2026 technical production rates apply across Nairobi Metro venues.',
 },
 planId: 'starter',
 quoteTemplateId: 'nairobi_clean',
 walletBalance: 3200,
 billingTransactions: [
 {
 id: 'TXN-3001',
 date: '2026-11-05',
 type: 'wallet_topup',
 description: 'M-Pesa Ata Wallet Top-Up',
 amountKes: 5700,
 },
 {
 id: 'TXN-3002',
 date: '2026-11-05',
 type: 'plan_subscription',
 description: 'Starter Plan Monthly Subscription (Up to 3 products)',
 amountKes: -2500,
 },
 ],
 activeMemberId: 'member-av-owner',
 teamMembers: [
 {
 id: 'member-av-owner',
 name: 'Brian Otieno',
 email: 'brian@nairobisound.example',
 phone: '+254 711 890 340',
 rolePreset: 'owner',
 capabilities: [...ROLE_PRESET_INFO.owner.capabilities],
 isActive: true,
 addedAt: '2026-02-01T08:30:00Z',
 },
 ],
 },
 {
 id: 'vendor-savanna',
 name: 'Savanna Linen & Table',
 city: 'Kilimani, Nairobi',
 specialty: 'Belgian flax linens, stoneware & brass tableware',
 contactEmail: 'orders@savannatable.example',
 phone: '+254 720 335 712',
 defaultTaxRate: 16,
 defaultDeliveryFee: 4500,
 quoteValidityDays: 10,
 paymentTerms:
 '30% deposit on booking. Laundering and crate sanitization included; scraped plates required on collection.',
 kycStatus: 'verified',
 kycDetails: {
 legalName: 'Savanna Tableware Atelier Ltd',
 registrationNumber: 'PVT-2023-19044',
 kraPin: 'P052144920Z',
 countyPermitNumber: 'NCC-BP-2026-6305',
 directorName: 'Faith Wambui',
 directorNationalId: '31440281',
 documentNames: ['CR12_SavannaTable.pdf', 'Business_Permit_2026.pdf'],
 payoutMethod: 'M-Pesa Paybill / Till',
 payoutAccount: 'Till 8821044 · Savanna Atelier',
 submittedAt: '2026-02-12T10:00:00Z',
 verifiedAt: '2026-02-12T16:10:00Z',
 },
 shopTerms: {
 paymentTerms:
 '30% deposit on booking. Laundering and crate sanitization included; scraped plates required on collection.',
 cancellationPolicy:
 'Quantity adjustments of up to 15% accepted 72 hours prior to dispatch.',
 damagePolicy:
 'Broken crystal or missing brass cutlery billed per piece at standard Nairobi replacement schedule.',
 annualRatePolicy:
 'Annual pricing valid through December 2026 with weekend and weekly tier savings.',
 },
 planId: 'starter',
 walletBalance: 2400,
 billingTransactions: [
 {
 id: 'TXN-4001',
 date: '2026-11-06',
 type: 'wallet_topup',
 description: 'M-Pesa Ata Wallet Top-Up',
 amountKes: 4900,
 },
 {
 id: 'TXN-4002',
 date: '2026-11-06',
 type: 'plan_subscription',
 description: 'Starter Plan Monthly Subscription (Up to 3 products)',
 amountKes: -2500,
 },
 ],
 activeMemberId: 'member-savanna-owner',
 teamMembers: [
 {
 id: 'member-savanna-owner',
 name: 'Faith Wambui',
 email: 'faith@savannatable.example',
 phone: '+254 720 335 712',
 rolePreset: 'owner',
 capabilities: [...ROLE_PRESET_INFO.owner.capabilities],
 isActive: true,
 addedAt: '2026-02-12T10:00:00Z',
 },
 ],
 },
];

export const SEED_PRODUCTS: RentalProduct[] = [];

export const DEFAULT_EVENT_CONTEXT: EventContext = {
 eventName: 'Karen Garden Reception',
 eventType: 'Wedding Reception',
 startDate: '2026-12-12',
 endDate: '2026-12-13',
 guestCount: 120,
 venueAddress: 'Karen Hardy Road, Nairobi',
 renterName: 'Wanjiku Kamau',
 renterEmail: 'wanjiku@karenplanning.example',
 renterPhone: '+254 712 345 678',
 notes: 'Flat lawn access from 8:00 AM; truck turnaround near main gate.',
};

export const SEED_QUOTE_REQUESTS: QuoteRequest[] = [];

export const SEED_DISPATCHES: RentalDispatch[] = [];

export const SEED_REMINDERS: OperationalReminder[] = [];

