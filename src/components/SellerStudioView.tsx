import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
 ArrowLeft,
 ArrowUpRight,
 Bell,
 ChevronDown,
 Check,
 CreditCard,
 Download,
 ExternalLink,
 FileText,
 Inbox,
 LayoutDashboard,
 LayoutTemplate,
 Lock,
 Package,
 PanelLeftClose,
 PanelLeftOpen,
 Pencil,
 Plus,
 Printer,
 Send,
 ShieldCheck,
 Store,
 Trash2,
 Truck,
 Unlock,
 Upload,
 Users,
 X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
 QuoteLineItem,
 QuoteRequest,
 QuoteTemplateId,
 RentalProduct,
 SellerQuoteDetails,
 ShopTerms,
 VendorKycDetails,
 VisualPreset,
} from '../types/rental';
import { PRODUCT_CATEGORIES } from '../data/seedData';
import { readAndResizeLogoFile } from '../utils/imageUpload';
import { downloadCsv, parseCsv } from '../utils/spreadsheets';
import {
 addDaysIso,
 ATA_SERVICE_CHARGE_RATE,
 calculateSellerQuoteTotals,
 formatCurrency,
 formatDateShort,
 getListingPlan,
 getWeeklyRate,
 LISTING_PLANS,
} from '../utils/pricing';
import {
 getQuoteTemplate,
 isQuoteTemplateUnlocked,
 QUOTE_TEMPLATES,
} from '../utils/quoteTemplates';
import {
 getActiveTeamMember,
 getProductStockAllocation,
 getVendorTeamMembers,
 hasMemberCapability,
 ROLE_PRESET_INFO,
} from '../utils/operations';
import { FormalQuoteSheet } from './FormalQuoteSheet';
import { ProductVisual } from './ProductVisual';
import { SellerAlertsTab } from './SellerAlertsTab';
import { SellerDispatchTab } from './SellerDispatchTab';
import { SellerTeamTab } from './SellerTeamTab';
import { StatusBadge } from './StatusBadge';

const BULK_PRODUCT_HEADERS = [
 'name',
 'category',
 'dailyRate',
 'weekendRate',
 'weeklyRate',
 'stockQty',
 'minOrderQty',
 'dimensions',
 'material',
 'description',
 'imageUrl',
 'visualPreset',
 'isActive',
] as const;

const BULK_PRODUCT_PRESETS: VisualPreset[] = [
 'clearspan_pavilion',
 'bentwood_chair',
 'round_banquet',
 'festoon_lighting',
 'timber_stage',
 'velvet_lounge',
];

const BULK_PRODUCT_EXAMPLE = [
 'European Oak Cross-Back Chair',
 'Furniture & Seating',
 '850',
 '1100',
 '3200',
 '40',
 '5',
 '44 × 83 cm',
 'European oak',
 'Cross-back dining chair for banquet and wedding receptions.',
 '',
 'bentwood_chair',
 'true',
];

const QUOTE_STATUS_LABEL: Record<QuoteRequest['status'], { text: string; tone: string }> = {
 estimate_requested: { text: 'New Request', tone: 'text-[#7A5D34] dark:text-[#D4B27C]' },
 quote_ready: { text: 'Quote Sent', tone: 'text-[#1E3A5F]' },
 revision_requested: { text: 'Revision Requested', tone: 'text-[#B45309]' },
 accepted: { text: 'Confirmed', tone: 'text-[#1E3A5F]' },
 declined: { text: 'Declined', tone: 'text-[#991B1B]' },
};

export const SellerStudioView: React.FC = () => {
 const {
 vendors,
 products,
 quoteRequests,
 activeVendorId,
 setActiveVendorId,
 sellerTab,
 setSellerTab,
 selectedQuoteId,
 setSelectedQuoteId,
 setActiveView,
 openVendorProfile,
 openProductEditor,
 addProduct,
 updateProduct,
 deleteProduct,
 saveSellerQuote,
 unlockQuoteRequest,
 approveDemoKyc,
 updateShopProfileAndTerms,
 updateVendorQuoteTemplate,
 switchVendorPlan,
 topUpVendorWallet,
 stripeStatus,
 stripeBusy,
 pendingStripeCheckout,
 clearPendingStripeCheckout,
 openStripeSampleCheckout,
 startStripeSubscriptionCheckout,
 verifyAndApplyStripeSession,
 cancelVendorStripeSubscription,
 dispatches,
 activeVendorAlertCount,
 openLogRentalForProduct,
 setActiveTeamMember,
 showToast,
 } = useMarketplace();

 const activeVendor = useMemo(
 () => vendors.find((v) => v.id === activeVendorId) ?? vendors[0],
 [vendors, activeVendorId]
 );

 const vendorOrders = useMemo(
 () => quoteRequests.filter((q) => q.vendorId === activeVendor.id),
 [quoteRequests, activeVendor.id]
 );

 const teamMembers = useMemo(
 () => getVendorTeamMembers(activeVendor),
 [activeVendor]
 );
 const activeMember = useMemo(
 () => getActiveTeamMember(activeVendor),
 [activeVendor]
 );

 const canApproveQuotes = hasMemberCapability(activeMember, 'approve_quotes');
 const canManageInventory = hasMemberCapability(activeMember, 'manage_inventory');
 const canManageDispatches = hasMemberCapability(activeMember, 'manage_dispatches');
 const canManageTeam = hasMemberCapability(activeMember, 'manage_team');
 const canManageBilling = hasMemberCapability(activeMember, 'manage_billing');
 const canEditShopKyc = hasMemberCapability(activeMember, 'edit_shop_kyc');

 const activePlan = useMemo(
 () => getListingPlan(activeVendor.planId),
 [activeVendor.planId]
 );

 const vendorProducts = useMemo(
 () => products.filter((p) => p.vendorId === activeVendor.id),
 [products, activeVendor.id]
 );

 const vendorDispatches = useMemo(
 () => dispatches.filter((d) => d.vendorId === activeVendor.id),
 [dispatches, activeVendor.id]
 );

 const vendorQuotes = useMemo(
 () => quoteRequests.filter((q) => q.vendorId === activeVendor.id),
 [quoteRequests, activeVendor.id]
 );

 const activeBuilderQuote = useMemo(() => {
 return (
 vendorQuotes.find((q) => q.id === selectedQuoteId) ??
 vendorQuotes[0] ??
 null
 );
 }, [vendorQuotes, selectedQuoteId]);

 const [draftItems, setDraftItems] = useState<QuoteLineItem[]>([]);
 const [draftQuote, setDraftQuote] = useState<SellerQuoteDetails | null>(null);

 const [previewTemplateId, setPreviewTemplateId] = useState<QuoteTemplateId>(
 activeVendor.quoteTemplateId ?? 'atelier_classic'
 );
 const [templateFilter, setTemplateFilter] = useState<'all' | 'free' | 'premium'>('all');

 useEffect(() => {
 setPreviewTemplateId(activeVendor.quoteTemplateId ?? 'atelier_classic');
 }, [activeVendor.id, activeVendor.quoteTemplateId]);

 useEffect(() => {
 if (activeBuilderQuote) {
 setDraftItems(activeBuilderQuote.lineItems.map((li) => ({ ...li })));
 setDraftQuote({
 ...activeBuilderQuote.sellerQuote,
 templateId:
 activeBuilderQuote.sellerQuote.templateId ??
 activeVendor.quoteTemplateId ??
 'atelier_classic',
 ataServiceRate:
 activeBuilderQuote.sellerQuote.ataServiceRate ?? ATA_SERVICE_CHARGE_RATE,
 });
 } else {
 setDraftItems([]);
 setDraftQuote(null);
 }
 }, [activeBuilderQuote, activeVendor.quoteTemplateId]);

 // Shop Profile, Logo, KYC & Terms Editor State
 const [shopName, setShopName] = useState(activeVendor.name);
 const [shopLogoDataUrl, setShopLogoDataUrl] = useState<string | undefined>(
 activeVendor.logoDataUrl
 );
 const [shopCity, setShopCity] = useState(activeVendor.city);
 const [shopSpecialty, setShopSpecialty] = useState(activeVendor.specialty);
 const [shopEmail, setShopEmail] = useState(activeVendor.contactEmail);
 const [shopPhone, setShopPhone] = useState(activeVendor.phone);
 const [shopDeliveryFee, setShopDeliveryFee] = useState(activeVendor.defaultDeliveryFee);
 const [shopTaxRate, setShopTaxRate] = useState(activeVendor.defaultTaxRate);
 const [shopValidityDays, setShopValidityDays] = useState(activeVendor.quoteValidityDays);
 const [kycForm, setKycForm] = useState<VendorKycDetails>(activeVendor.kycDetails);
 const [termsForm, setTermsForm] = useState<ShopTerms>(activeVendor.shopTerms);

 useEffect(() => {
 setShopName(activeVendor.name);
 setShopLogoDataUrl(activeVendor.logoDataUrl);
 setShopCity(activeVendor.city);
 setShopSpecialty(activeVendor.specialty);
 setShopEmail(activeVendor.contactEmail);
 setShopPhone(activeVendor.phone);
 setShopDeliveryFee(activeVendor.defaultDeliveryFee);
 setShopTaxRate(activeVendor.defaultTaxRate);
 setShopValidityDays(activeVendor.quoteValidityDays);
 setKycForm({ ...activeVendor.kycDetails });
 setTermsForm({ ...activeVendor.shopTerms });
 }, [activeVendor]);

 const studioStats = useMemo(() => {
 let pending = 0;
 let lockedPending = 0;
 let ready = 0;
 let confirmedRevenue = 0;
 let quotedPipelineKes = 0;
 let incomingBaselineKes = 0;
 let acceptedCount = 0;

 for (const q of vendorQuotes) {
 const totals = calculateSellerQuoteTotals(q.lineItems, q.sellerQuote);
 if (q.status === 'estimate_requested' || q.status === 'revision_requested') {
 pending += 1;
 if (q.isUnlockedBySeller === false) lockedPending += 1;
 incomingBaselineKes += q.estimateSummary.estimatedTotal;
 } else if (q.status === 'quote_ready') {
 ready += 1;
 quotedPipelineKes += totals.finalTotal;
 } else if (q.status === 'accepted') {
 acceptedCount += 1;
 confirmedRevenue += totals.finalTotal;
 }
 }

 const activeItems = vendorProducts.filter((p) => p.isActive);
 const totalStockUnits = activeItems.reduce((sum, p) => sum + p.stockQty, 0);
 const outOnSiteUnits = vendorDispatches
 .filter((d) => d.status === 'out_on_site' || d.status === 'collection_due')
 .reduce(
 (sum, d) => sum + d.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
 0
 );

 return {
 pending,
 lockedPending,
 ready,
 acceptedCount,
 confirmedRevenue,
 quotedPipelineKes,
 incomingBaselineKes,
 activeSkus: activeItems.length,
 draftSkus: vendorProducts.length - activeItems.length,
 totalStockUnits,
 outOnSiteUnits,
 availableUnits: Math.max(0, totalStockUnits - outOnSiteUnits),
 };
 }, [vendorQuotes, vendorProducts, vendorDispatches]);

 const categoryBreakdown = useMemo(() => {
 const map = new Map<
 string,
 { category: string; activeCount: number; totalUnits: number; rateSum: number }
 >();
 for (const p of vendorProducts) {
 if (!p.isActive) continue;
 const existing = map.get(p.category) ?? {
 category: p.category,
 activeCount: 0,
 totalUnits: 0,
 rateSum: 0,
 };
 existing.activeCount += 1;
 existing.totalUnits += p.stockQty;
 existing.rateSum += p.dailyRate;
 map.set(p.category, existing);
 }
 return Array.from(map.values()).sort((a, b) => b.activeCount - a.activeCount);
 }, [vendorProducts]);

 const atSlotLimit =
 activePlan.maxActiveProducts !== null &&
 studioStats.activeSkus >= activePlan.maxActiveProducts;

 const todayIso = new Date().toISOString().slice(0, 10);

 const handleDownloadBillingLedger = () => {
 const rows: unknown[][] = [
 ['Atelier Pavilion - Billing & RFQ Ledger'],
 ['Supplier', activeVendor.name],
 ['Generated', todayIso],
 [],
 [
 'Reference',
 'Date',
 'Type',
 'Payment method',
 'Description',
 'Amount (KES)',
 'Wallet balance (KES)',
 ],
 ['Stripe card payments are recorded here but are not deducted from the Ata Wallet.'],
 ];
 const typeLabels: Record<(typeof activeVendor.billingTransactions)[number]['type'], string> = {
 plan_subscription: 'Plan subscription',
 rfq_unlock: 'RFQ unlock',
 wallet_topup: 'Wallet top-up',
 stripe_subscription: 'Stripe subscription',
 };
 let runningBalance = 0;
 const chronological = [...activeVendor.billingTransactions].sort((a, b) =>
 a.date.localeCompare(b.date)
 );
 for (const txn of chronological) {
 const isCardPayment = txn.type === 'stripe_subscription';
 if (!isCardPayment) runningBalance += txn.amountKes;
 rows.push([
 txn.id,
 txn.date,
 typeLabels[txn.type] ?? txn.type,
 isCardPayment ? 'Card' : 'Ata Wallet',
 txn.description,
 txn.amountKes,
 runningBalance,
 ]);
 }
 rows.push([]);
 rows.push([
 'Total spent (KES)',
 chronological
 .filter((t) => t.amountKes < 0)
 .reduce((sum, t) => sum + Math.abs(t.amountKes), 0),
 ]);
 rows.push([
 'Card payments (KES)',
 chronological
 .filter((t) => t.type === 'stripe_subscription' && t.amountKes < 0)
 .reduce((sum, t) => sum + Math.abs(t.amountKes), 0),
 ]);
 rows.push([
 'Wallet spend (KES)',
 chronological
 .filter((t) => t.type !== 'stripe_subscription' && t.amountKes < 0)
 .reduce((sum, t) => sum + Math.abs(t.amountKes), 0),
 ]);
 rows.push([
 'Total credits (KES)',
 chronological
 .filter((t) => t.amountKes > 0)
 .reduce((sum, t) => sum + t.amountKes, 0),
 ]);
 rows.push(['Closing wallet balance (KES)', activeVendor.walletBalance]);
 downloadCsv(`atelier-billing-ledger-${todayIso}.csv`, rows);
 showToast('Billing ledger downloaded as a spreadsheet');
 };

 const handleDownloadOrders = () => {
 const rows: unknown[][] = [
 ['Atelier Pavilion - Supplier Orders'],
 ['Supplier', activeVendor.name],
 ['Generated', todayIso],
 ['Order count', vendorOrders.length],
 [],
 [
 'RFQ ID',
 'Created',
 'Status',
 'Customer',
 'Email',
 'Phone',
 'Event name',
 'Event type',
 'Event start',
 'Event end',
 'Guests',
 'Venue',
 'Line items',
 'Items subtotal (KES)',
 'Ata service fee (KES)',
 'Tax (KES)',
 'Estimated total (KES)',
 'Quoted total (KES)',
 'RFQ unlocked',
 'Quote sent',
 ],
 ];
 for (const order of vendorOrders) {
 const totals = calculateSellerQuoteTotals(order.lineItems, order.sellerQuote);
 rows.push([
 order.id,
 order.createdAt,
 QUOTE_STATUS_LABEL[order.status]?.text ?? order.status,
 order.renterName,
 order.renterEmail,
 order.renterPhone,
 order.eventContext.eventName,
 order.eventContext.eventType,
 order.eventContext.startDate,
 order.eventContext.endDate,
 order.eventContext.guestCount,
 order.eventContext.venueAddress,
 order.lineItems
 .map((item) => `${item.quantity} x ${item.productName} @ ${item.quotedRate}`)
 .join('; '),
 order.estimateSummary.itemsSubtotal,
 order.estimateSummary.ataServiceFee,
 order.estimateSummary.estimatedTax,
 order.estimateSummary.estimatedTotal,
 totals.finalTotal,
 order.isUnlockedBySeller ? 'Yes' : 'No',
 order.sellerQuote.sentAt ?? '',
 ]);
 }
 rows.push([]);
 rows.push([
 'Total quoted value (KES)',
 vendorOrders.reduce(
 (sum, order) =>
 sum + calculateSellerQuoteTotals(order.lineItems, order.sellerQuote).finalTotal,
 0
 ),
 ]);
 downloadCsv(`atelier-orders-${todayIso}.csv`, rows);
 showToast('Orders downloaded as a spreadsheet');
 };

 const handleDownloadProductTemplate = () => {
 const rows: unknown[][] = [
 ['Atelier Pavilion - Bulk Product Upload Template'],
 ['Fill one product per row. Keep the header row unchanged.'],
 [`category options: ${PRODUCT_CATEGORIES.join(', ')}`],
 [`visualPreset options: ${BULK_PRODUCT_PRESETS.join(', ')}`],
 ['isActive: true to publish, false to save as a draft. KYC must be verified to publish.'],
 [],
 [...BULK_PRODUCT_HEADERS],
 [...BULK_PRODUCT_EXAMPLE],
 ];
 downloadCsv('atelier-bulk-product-template.csv', rows);
 showToast('Product upload template downloaded');
 };

 const handleBulkProductUpload = async (
 e: React.ChangeEvent<HTMLInputElement>
 ) => {
 const file = e.target.files?.[0];
 if (!file) return;
 try {
 const text = await file.text();
 const parsed = parseCsv(text);
 const headerIndex = parsed.findIndex(
 (row) => row[0]?.trim().toLowerCase() === 'name'
 );
 if (headerIndex === -1) {
 showToast('No product header row found. Use the downloaded template.');
 return;
 }
 const headers = parsed[headerIndex].map((h) => h.trim());
 const readCell = (row: string[], key: string) => {
 const index = headers.findIndex((h) => h.toLowerCase() === key.toLowerCase());
 return index === -1 ? '' : (row[index] ?? '').trim();
 };
 const readNumber = (row: string[], key: string) => {
 const value = readCell(row, key).replace(/[,\s]/g, '');
 const num = Number(value);
 return Number.isFinite(num) && num >= 0 ? num : 0;
 };

 let imported = 0;
 let skipped = 0;
 for (const row of parsed.slice(headerIndex + 1).slice(0, 200)) {
 const name = readCell(row, 'name');
 if (!name) continue;
 const category = readCell(row, 'category') as RentalProduct['category'];
 const preset = (readCell(row, 'visualPreset') ||
 'bentwood_chair') as VisualPreset;
 if (!PRODUCT_CATEGORIES.includes(category) || !BULK_PRODUCT_PRESETS.includes(preset)) {
 skipped += 1;
 continue;
 }
 addProduct({
 vendorId: activeVendor.id,
 name,
 category,
 dailyRate: readNumber(row, 'dailyRate'),
 weekendRate: readNumber(row, 'weekendRate'),
 weeklyRate: readCell(row, 'weeklyRate')
 ? readNumber(row, 'weeklyRate')
 : undefined,
 stockQty: readNumber(row, 'stockQty'),
 minOrderQty: Math.max(1, readNumber(row, 'minOrderQty')),
 dimensions: readCell(row, 'dimensions'),
 material: readCell(row, 'material'),
 description: readCell(row, 'description'),
 imageUrl: readCell(row, 'imageUrl') || undefined,
 visualPreset: preset,
 isActive: readCell(row, 'isActive').toLowerCase() === 'true',
 });
 imported += 1;
 }
 showToast(
 imported
 ? `${imported} product${imported === 1 ? '' : 's'} imported${skipped ? `, ${skipped} skipped` : ''}`
 : 'No products imported. Check the template format.'
 );
 } catch {
 showToast('Unable to read that spreadsheet. Use the downloaded template.');
 } finally {
 e.target.value = '';
 }
 };

 const handleShopLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (!file) return;
 try {
 const dataUrl = await readAndResizeLogoFile(file);
 setShopLogoDataUrl(dataUrl);
 } catch (err) {
 showToast(
 err instanceof Error ? err.message : 'Unable to process shop logo image.'
 );
 } finally {
 e.target.value = '';
 }
 };

 const handleSaveShopSettings = (e: React.FormEvent) => {
 e.preventDefault();
 updateShopProfileAndTerms(activeVendor.id, {
 name: shopName,
 logoDataUrl: shopLogoDataUrl,
 city: shopCity,
 specialty: shopSpecialty,
 contactEmail: shopEmail,
 phone: shopPhone,
 defaultDeliveryFee: shopDeliveryFee,
 defaultTaxRate: shopTaxRate,
 quoteValidityDays: shopValidityDays,
 shopTerms: termsForm,
 kycDetails: kycForm,
 });
 };

 const samplePreviewQuote = useMemo<QuoteRequest>(() => {
 if (vendorQuotes.length > 0) {
 return vendorQuotes[0];
 }
 const baseProducts = vendorProducts.slice(0, 3);
 const lineItems: QuoteLineItem[] =
 baseProducts.length > 0
 ? baseProducts.map((p) => ({
 productId: p.id,
 productName: p.name,
 category: p.category,
 quantity: Math.max(p.minOrderQty, 1),
 days: 3,
 catalogRate: p.dailyRate,
 quotedRate: p.dailyRate,
 discountAmount: 0,
 }))
 : [
 {
 productId: 'sample-marquee',
 productName: '10m × 20m Sailcloth Garden Pavilion',
 category: 'Tents',
 quantity: 1,
 days: 3,
 catalogRate: 48000,
 quotedRate: 45000,
 discountAmount: 0,
 },
 {
 productId: 'sample-seating',
 productName: 'Oak Cross-Back Banquet Chairs',
 category: 'Furniture & Seating',
 quantity: 120,
 days: 3,
 catalogRate: 450,
 quotedRate: 420,
 discountAmount: 3600,
 },
 ];

 const todayIso = new Date().toISOString().slice(0, 10);
 return {
 id: 'QT-PREVIEW-01',
 vendorId: activeVendor.id,
 renterName: 'Wanjiku Kamau Events',
 renterEmail: 'wanjiku@karenweddings.example',
 renterPhone: '+254 712 340 890',
 isUnlockedBySeller: true,
 eventContext: {
 eventName: 'Karen Conservatory Garden Reception',
 eventType: 'Wedding Reception',
 startDate: addDaysIso(todayIso, 21),
 endDate: addDaysIso(todayIso, 23),
 guestCount: 150,
 venueAddress: 'Marula Lane Gardens, Karen, Nairobi',
 notes: 'Ground-stake rigging and afternoon load-in access.',
 },
 createdAt: new Date().toISOString(),
 updatedAt: new Date().toISOString(),
 status: 'quote_ready',
 lineItems,
 estimateSummary: {
 itemsSubtotal: 282600,
 ataServiceRate: ATA_SERVICE_CHARGE_RATE,
 ataServiceFee: 2826,
 estimatedTax: 45668,
 estimatedTotal: 331094,
 },
 sellerQuote: {
 deliveryFee: activeVendor.defaultDeliveryFee,
 setupLaborFee: 12000,
 damageWaiverRate: 4,
 ataServiceRate: ATA_SERVICE_CHARGE_RATE,
 taxRate: activeVendor.defaultTaxRate,
 securityDeposit: 35000,
 extraDiscount: 5000,
 validUntil: addDaysIso(todayIso, activeVendor.quoteValidityDays),
 sellerNotes:
 'Includes full on-site assembly crew and next-morning collection.',
 termsText: activeVendor.shopTerms.paymentTerms,
 },
 };
 }, [vendorQuotes, vendorProducts, activeVendor]);

 const filteredTemplates = useMemo(() => {
 if (templateFilter === 'all') return QUOTE_TEMPLATES;
 return QUOTE_TEMPLATES.filter((t) => t.tier === templateFilter);
 }, [templateFilter]);

 const updateDraftLineItem = (idx: number, patch: Partial<QuoteLineItem>) => {
 setDraftItems((prev) =>
 prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
 );
 };

 const sellerNavItems = [
 { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
 { id: 'requests', label: 'RFQs', Icon: Inbox },
 { id: 'builder', label: 'Quote Builder', Icon: FileText },
 { id: 'formats', label: 'Formats', Icon: LayoutTemplate },
 { id: 'inventory', label: 'Inventory', Icon: Package },
 { id: 'dispatches', label: 'Dispatches', Icon: Truck },
 { id: 'alerts', label: 'Alerts', Icon: Bell },
 { id: 'team', label: 'Team', Icon: Users },
 { id: 'plans', label: 'Plans & Billing', Icon: CreditCard },
 { id: 'shop_kyc', label: 'Shop & KYC', Icon: Store },
 ];
 const currentSection = sellerNavItems.find((n) => n.id === sellerTab);
 const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
 const [onboardingDismissed, setOnboardingDismissed] = useState(() => {
 try {
 return localStorage.getItem('atelier_seller_onboarding_dismissed') === '1';
 } catch {
 return false;
 }
 });
 const [onboardingExpanded, setOnboardingExpanded] = useState(false);
 const [actionsOpen, setActionsOpen] = useState(false);
 const actionsRef = useRef<HTMLDivElement>(null);

 useEffect(() => {
 if (!actionsOpen) return;
 const onPointerDown = (e: MouseEvent) => {
 if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
 setActionsOpen(false);
 }
 };
 const onKeyDown = (e: KeyboardEvent) => {
 if (e.key === 'Escape') setActionsOpen(false);
 };
 document.addEventListener('mousedown', onPointerDown);
 document.addEventListener('keydown', onKeyDown);
 return () => {
 document.removeEventListener('mousedown', onPointerDown);
 document.removeEventListener('keydown', onKeyDown);
 };
 }, [actionsOpen]);

 return (
 <div className="flex min-h-screen">
 {/* Seller Sidebar */}
 <aside
 className={`no-print sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-r border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] transition-[width] duration-200 lg:flex ${
 sidebarCollapsed ? 'w-[68px]' : 'w-[228px]'
 }`}
 >
 <div className={`px-2 pt-3 ${sidebarCollapsed ? 'flex justify-center' : 'flex justify-end'}`}>
 <button
 type="button"
 onClick={() => setSidebarCollapsed((v) => !v)}
 aria-label={sidebarCollapsed ? 'Expand seller navigation' : 'Collapse seller navigation'}
 aria-expanded={!sidebarCollapsed}
 aria-controls="seller-studio-nav"
 title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
 className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#DCD3C6] dark:border-[#37332E] text-[#635B50] dark:text-[#B3A89A] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] cursor-pointer"
 >
 {sidebarCollapsed
 ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
 : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
 </button>
 </div>

 <div className={`px-3 pt-2 ${sidebarCollapsed ? 'flex flex-col items-center' : ''}`}>
 <div className="flex items-center gap-2.5">
 {activeVendor.logoDataUrl && (
 <img
 src={activeVendor.logoDataUrl}
 alt={`${activeVendor.name} logo`}
 referrerPolicy="no-referrer"
 className="h-9 w-9 shrink-0 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] object-contain p-1"
 />
 )}
 {!sidebarCollapsed && (
 <div className="min-w-0">
 <p className="truncate text-sm font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {activeVendor.name}
 </p>
 <p className="truncate text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 {activeVendor.kycStatus === 'verified' ? 'Verified' : 'Pending KYC'} · {activePlan.name}
 </p>
 </div>
 )}
 </div>
 {!sidebarCollapsed && (
 <div className="mt-5 space-y-2">
 <select
 aria-label="Active shop"
 value={activeVendor.id}
 onChange={(e) => {
 setActiveVendorId(e.target.value);
 setSelectedQuoteId(null);
 }}
 className="w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-2.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 >
 {vendors.map((v) => (
 <option key={v.id} value={v.id}>{v.name}</option>
 ))}
 </select>
 <select
 aria-label="Active operator"
 value={activeMember.id}
 onChange={(e) => setActiveTeamMember(activeVendor.id, e.target.value)}
 className="w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-2.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 >
 {teamMembers.map((m) => (
 <option key={m.id} value={m.id}>{m.name}</option>
 ))}
 </select>
 </div>
 )}
 </div>

 <nav id="seller-studio-nav" aria-label="Seller Studio sections" className="mt-4 flex flex-1 flex-col gap-0.5 overflow-hidden px-2">
 {sellerNavItems.map(({ id, label, Icon }) => (
 <button
 key={id}
 type="button"
 onClick={() => setSellerTab(id as any)}
 title={sidebarCollapsed ? label : undefined}
 aria-label={sidebarCollapsed ? label : undefined}
 aria-current={sellerTab === id ? 'page' : undefined}
 className={`flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
 sellerTab === id
 ? 'bg-[#1E3A5F] text-white'
 : 'text-[#635B50] dark:text-[#B3A89A] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] hover:text-[#191714] dark:hover:text-[#F2EEE7]'
 }`}
 >
 <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
 {!sidebarCollapsed && <span className="truncate">{label}</span>}
 </button>
 ))}
 </nav>

 <div className="border-t border-[#DCD3C6] dark:border-[#37332E] p-2">
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 title={sidebarCollapsed ? 'Back to site' : undefined}
 aria-label="Back to site"
 className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-xs font-medium text-[#635B50] dark:text-[#B3A89A] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] hover:text-[#191714] dark:hover:text-[#F2EEE7] cursor-pointer ${
 sidebarCollapsed ? 'justify-center' : ''
 }`}
 >
 <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
 {!sidebarCollapsed && <span className="truncate">Back to site</span>}
 </button>
 </div>
 </aside>

 {/* Main content */}
 <div className="min-w-0 flex-1 px-5 py-8 lg:px-10">
 {/* Page heading */}
 <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
 <div>
 <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A5D34] dark:text-[#D4B27C]">
 Seller Studio
 </p>
 <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {currentSection?.label}
 </h1>
 </div>
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 text-xs font-semibold text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer lg:hidden"
 >
 <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
 Back to site
 </button>
 <div className="relative" ref={actionsRef}>
 <button
 type="button"
 onClick={() => setActionsOpen((v) => !v)}
 aria-haspopup="menu"
 aria-expanded={actionsOpen}
 className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-2 text-xs font-semibold text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 Actions
 <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 {actionsOpen && (
 <div
 role="menu"
 className="absolute right-0 top-full z-30 mt-1 w-48 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-1"
 >
 <button
 type="button"
 role="menuitem"
 disabled={!canManageInventory}
 onClick={() => { setActionsOpen(false); openProductEditor(null); }}
 className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] disabled:opacity-50 cursor-pointer"
 >
 <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
 Add product
 </button>
 <button
 type="button"
 role="menuitem"
 onClick={() => { setActionsOpen(false); setActiveView('catalog'); }}
 className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] cursor-pointer"
 >
 <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
 View storefront
 </button>
 </div>
 )}
 </div>
 </div>
 </div>

 {/* Mobile account controls */}
 <div className="mb-5 flex flex-wrap gap-2 lg:hidden">
 <select
 aria-label="Active shop"
 value={activeVendor.id}
 onChange={(e) => { setActiveVendorId(e.target.value); setSelectedQuoteId(null); }}
 className="min-w-0 flex-1 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 >
 {vendors.map((v) => (<option key={v.id} value={v.id}>{v.name}</option>))}
 </select>
 <select
 aria-label="Active operator"
 value={activeMember.id}
 onChange={(e) => setActiveTeamMember(activeVendor.id, e.target.value)}
 className="min-w-0 flex-1 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 >
 {teamMembers.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
 </select>
 </div>

 {/* Pending KYC Warning Banner */}
 {activeVendor.kycStatus === 'pending' && (
 <div className="no-print mt-5 flex flex-col gap-3 rounded-sm border border-[#7A5D34]/40 bg-[#FAF7F2] dark:bg-[#1C1A18] p-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="text-xs text-[#191714] dark:text-[#F2EEE7]">
 <p className="font-semibold text-[#7A5D34] dark:text-[#D4B27C]">
 KYC Verification Pending for {activeVendor.name}
 </p>
 <p className="mt-0.5 text-[#635B50] dark:text-[#B3A89A]">
 You can save product drafts and edit terms now. Public catalog publishing
 and RFQ unlocking activate once KYC is verified.
 </p>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <button
 type="button"
 onClick={() => setSellerTab('shop_kyc')}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] cursor-pointer"
 >
 Review KYC
 </button>
 <button
 type="button"
 disabled={!canEditShopKyc}
 onClick={() => approveDemoKyc(activeVendor.id)}
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Approve Demo KYC
 </button>
 </div>
 </div>
 )}

 {/* Studio Sub-Navigation */}
 <div className="no-print lg:hidden mt-6 flex items-center gap-4 bg-[#F6F2EC] px-0 py-2 dark:bg-[#161412]">
 <select
   aria-label="Seller Studio section"
   value={sellerTab}
   onChange={(e) => setSellerTab(e.target.value as any)}
   className="lg:hidden w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 >
   <option value="dashboard">Dashboard</option>
   <option value="requests">Quote Requests</option>
   <option value="builder">Quote Builder</option>
   <option value="formats">Formats (10)</option>
   <option value="inventory">Inventory</option>
   <option value="dispatches">Dispatches</option>
   <option value="alerts">Alerts</option>
   <option value="team">Team</option>
   <option value="plans">Plans & Billing</option>
   <option value="shop_kyc">Shop & KYC</option>
 </select>
 <div
 role="tablist"
 aria-label="Seller Studio sections"
 className="hidden lg:inline-flex items-center gap-1 rounded-sm bg-[#EDE7DC] dark:bg-[#26231F] p-1"
 >
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'dashboard'}
 onClick={() => setSellerTab('dashboard')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'dashboard'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Dashboard
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'requests'}
 onClick={() => setSellerTab('requests')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'requests'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Quote Requests ({vendorQuotes.length})
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'builder'}
 onClick={() => setSellerTab('builder')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'builder'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Quote Builder
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'formats'}
 onClick={() => setSellerTab('formats')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'formats'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Formats (10)
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'inventory'}
 onClick={() => setSellerTab('inventory')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'inventory'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Inventory ({vendorProducts.length})
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'dispatches'}
 onClick={() => setSellerTab('dispatches')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'dispatches'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Dispatches ({vendorDispatches.filter((d) => d.status !== 'returned').length})
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'alerts'}
 onClick={() => setSellerTab('alerts')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'alerts'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Alerts
 {activeVendorAlertCount > 0 && (
 <span className="ml-1 font-mono font-semibold text-[#991B1B] tabular-nums">
 ({activeVendorAlertCount})
 </span>
 )}
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'team'}
 onClick={() => setSellerTab('team')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'team'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Team ({teamMembers.length})
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'plans'}
 onClick={() => setSellerTab('plans')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'plans'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Plans & Billing
 </button>
 <button
 type="button"
 role="tab"
 aria-selected={sellerTab === 'shop_kyc'}
 onClick={() => setSellerTab('shop_kyc')}
 className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 sellerTab === 'shop_kyc'
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 Shop & KYC
 </button>
 </div>
 </div>

 {/* TAB 0: DASHBOARD ANALYTICS */}
 {sellerTab === 'dashboard' && (
 <section className="mt-6 space-y-6">
 {/* Onboarding progress */}
 {!onboardingDismissed && (
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-4">
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => setOnboardingExpanded((v) => !v)}
 aria-expanded={onboardingExpanded}
 className="flex flex-1 items-center gap-2 text-left cursor-pointer"
 >
 <span className="font-editorial text-lg font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Getting started
 </span>
 <span className="font-mono text-[11px] font-medium text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {[
 !!activeVendor,
 activeVendor?.kycStatus === 'verified',
 vendorProducts.length > 0,
 !!activeVendor?.quoteTemplateId,
 vendorDispatches.length > 0,
 ].filter(Boolean).length} of 5 done
 </span>
 <ChevronDown
 className={`h-3.5 w-3.5 text-[#7E7367] transition-transform ${onboardingExpanded ? 'rotate-180' : ''}`}
 aria-hidden="true"
 />
 </button>
 <button
 type="button"
 onClick={() => {
 setOnboardingDismissed(true);
 try {
 localStorage.setItem('atelier_seller_onboarding_dismissed', '1');
 } catch {
 /* ignore */
 }
 }}
 aria-label="Dismiss getting started"
 className="flex h-7 w-7 items-center justify-center rounded-md text-[#7E7367] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </div>
 <div className="mt-3 h-1 rounded-full bg-[#EDE7DC] dark:bg-[#37332E]">
 <div
 className="h-full rounded-full bg-[#1E3A5F] transition-all"
 style={{
 width: `${
 ([
 !!activeVendor,
 activeVendor?.kycStatus === 'verified',
 vendorProducts.length > 0,
 !!activeVendor?.quoteTemplateId,
 vendorDispatches.length > 0,
 ].filter(Boolean).length / 5) * 100
 }%`,
 }}
 />
 </div>
 {onboardingExpanded && (
 <ul className="mt-3 space-y-2">
 {[
 { label: 'Create your shop profile', done: !!activeVendor },
 { label: 'Complete KYC verification', done: activeVendor?.kycStatus === 'verified' },
 { label: 'Add your first product', done: vendorProducts.length > 0 },
 { label: 'Set up a quotation format', done: !!activeVendor?.quoteTemplateId },
 { label: 'Log your first dispatch', done: vendorDispatches.length > 0 },
 ].map((step) => (
 <li key={step.label} className="flex items-center gap-2 text-sm">
 <span
 className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
 step.done
 ? 'bg-[#1E3A5F] text-white'
 : 'border border-[#DCD3C6] dark:border-[#37332E] text-[#635B50] dark:text-[#B3A89A]'
 }`}
 >
 {step.done ? (
 <Check className="h-3 w-3" aria-hidden="true" />
 ) : (
 <span className="block h-1 w-1 rounded-full bg-current" aria-hidden="true" />
 )}
 </span>
 <span
 className={
 step.done
 ? 'text-[#635B50] dark:text-[#B3A89A] line-through'
 : 'text-[#191714] dark:text-[#F2EEE7]'
 }
 >
 {step.label}
 </span>
 </li>
 ))}
 </ul>
 )}
 </div>
 )}

 {/* High-Level Business KPI Grid */}
 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-5">
 <p className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">Total Earnings (KES)</p>
 <p className="mt-2 font-mono text-2xl font-semibold text-[#1E3A5F] tabular-nums">
 {formatCurrency(studioStats.confirmedRevenue)}
 </p>
 <p className="mt-1.5 text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {studioStats.acceptedCount} confirmed{' '}
 {studioStats.acceptedCount === 1 ? 'booking' : 'bookings'} ·{' '}
 {formatCurrency(studioStats.quotedPipelineKes)} pending approval
 </p>
 </div>

 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-5">
 <p className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">Pending RFQs</p>
 <p className="mt-2 font-mono text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {studioStats.pending}
 </p>
 <p className="mt-1.5 text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {studioStats.lockedPending > 0
 ? `${studioStats.lockedPending} locked · ${formatCurrency(activePlan.rfqUnlockFeeKes)} to unlock`
 : `${vendorQuotes.length} total RFQs received`}
 </p>
 </div>

 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-5">
 <p className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">Active Listings</p>
 <p className="mt-2 font-mono text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {studioStats.activeSkus}{' '}
 <span className="text-sm font-normal text-[#635B50] dark:text-[#B3A89A]">
 / {activePlan.maxActiveProducts ?? '∞'}
 </span>
 </p>
 <p className="mt-1.5 text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {studioStats.totalStockUnits.toLocaleString('en-KE')} stock units ·{' '}
 {studioStats.draftSkus} drafts
 </p>
 </div>

 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-5">
 <p className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">Ata Wallet Balance</p>
 <p className="mt-2 font-mono text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(activeVendor.walletBalance)}
 </p>
 <p className="mt-1.5 text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 Covers{' '}
 {activePlan.rfqUnlockFeeKes > 0
 ? Math.floor(activeVendor.walletBalance / activePlan.rfqUnlockFeeKes)
 : 0}{' '}
 RFQ unlocks on {activePlan.name}
 </p>
 </div>
 </div>

 {/* 2-Column Analytical & Operational Grid */}
 <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
 {/* Left: Revenue Pipeline & Actionable RFQ Queue */}
 <div className="space-y-6 lg:col-span-7">
 {/* Revenue & Quotation Pipeline */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6">
 <div className="flex items-baseline justify-between gap-4">
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Revenue & Quotation Pipeline
 </h2>
 <p className="mt-0.5 text-xs text-[#635B50] dark:text-[#B3A89A]">
 KES breakdown across confirmed rentals, issued quotes, and open
 RFQs
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('requests')}
 className="text-xs font-medium text-[#1E3A5F] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
 >
 All RFQs →
 </button>
 </div>

 {(() => {
 const totalPipeline = Math.max(
 1,
 studioStats.confirmedRevenue +
 studioStats.quotedPipelineKes +
 studioStats.incomingBaselineKes
 );
 const stages = [
 {
 label: 'Confirmed Earnings',
 count: studioStats.acceptedCount,
 amount: studioStats.confirmedRevenue,
 barClass: 'bg-[#1E3A5F]',
 },
 {
 label: 'Issued Quotes Awaiting Client',
 count: studioStats.ready,
 amount: studioStats.quotedPipelineKes,
 barClass: 'bg-[#7A5D34]',
 },
 {
 label: 'Open RFQ Baseline Value',
 count: studioStats.pending,
 amount: studioStats.incomingBaselineKes,
 barClass: 'bg-[#635B50]',
 },
 ];
 return (
 <div className="mt-5 space-y-4">
 {stages.map((stage) => {
 const pct = Math.min(
 100,
 Math.round((stage.amount / totalPipeline) * 100)
 );
 return (
 <div key={stage.label}>
 <div className="flex items-baseline justify-between gap-3 text-xs">
 <span className="font-medium text-[#191714] dark:text-[#F2EEE7]">
 {stage.label}{' '}
 <span className="font-mono text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 ({stage.count})
 </span>
 </span>
 <span className="font-mono font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(stage.amount)}
 </span>
 </div>
 <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EDE7DC] dark:bg-[#26231F]">
 <div
 className={`h-full rounded-full ${stage.barClass}`}
 style={{ width: `${stage.amount > 0 ? Math.max(4, pct) : 0}%` }}
 />
 </div>
 </div>
 );
 })}
 </div>
 );
 })()}
 </div>

 {/* Recent RFQs & Bookings Table */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] overflow-hidden">
 <div className="flex items-center justify-between border-b border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-5 py-3.5">
 <h2 className="text-xs font-semibold tracking-wide text-[#7A5D34] dark:text-[#D4B27C]">
 Recent RFQs & Confirmed Bookings
 </h2>
 <button
 type="button"
 onClick={() => setSellerTab('requests')}
 className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
 >
 Manage All ({vendorQuotes.length})
 </button>
 </div>

 {vendorQuotes.length === 0 ? (
 <div className="p-8 text-center">
 <p className="text-sm font-medium text-[#191714] dark:text-[#F2EEE7]">
 No quote requests received yet
 </p>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Verify your shop KYC and publish listings so event planners can
 request quotes from {activeVendor.name}.
 </p>
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Recent vendor quotes</caption>
 <thead>
 <tr className="border-b border-[#DCD3C6] dark:border-[#37332E] text-[#635B50] dark:text-[#B3A89A]">
 <th scope="col" className="py-2.5 px-5 font-medium">Event</th>
 <th scope="col" className="py-2.5 px-3 font-medium">Status</th>
 <th scope="col" className="py-2.5 px-3 text-right font-medium">
 Value (KES)
 </th>
 <th scope="col" className="py-2.5 px-5 text-right font-medium">Next</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-[#EDE7DC]">
 {vendorQuotes.slice(0, 5).map((q) => {
 const totals = calculateSellerQuoteTotals(
 q.lineItems,
 q.sellerQuote
 );
 const statusMeta = QUOTE_STATUS_LABEL[q.status];
 const unlocked = q.isUnlockedBySeller !== false;
 const displayAmount =
 q.status === 'estimate_requested' && !unlocked
 ? q.estimateSummary.estimatedTotal
 : totals.finalTotal;
 return (
 <tr key={q.id} className="hover:bg-[#F6F2EC] dark:bg-[#26231F]/70">
 <td className="py-3 px-5">
 <p className="font-medium text-[#191714] dark:text-[#F2EEE7]">
 {q.eventContext.eventName}
 </p>
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {q.id} · {formatDateShort(q.eventContext.startDate)}
 </p>
 </td>
 <td className="py-3 px-3">
 <span className={`font-semibold ${statusMeta.tone}`}>
 {statusMeta.text}
 </span>
 </td>
 <td className="py-3 px-3 text-right font-mono font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(displayAmount)}
 </td>
 <td className="py-3 px-5 text-right">
 {unlocked ? (
 <button
 type="button"
 onClick={() => {
 setSelectedQuoteId(q.id);
 setSellerTab('builder');
 }}
 className="font-medium text-[#1E3A5F] hover:underline whitespace-nowrap cursor-pointer"
 >
 Open Builder
 </button>
 ) : (
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(q.id)}
 className="font-medium text-[#7A5D34] dark:text-[#D4B27C] hover:text-[#1E3A5F] disabled:opacity-45 whitespace-nowrap cursor-pointer"
 >
 Unlock ({formatCurrency(activePlan.rfqUnlockFeeKes)})
 </button>
 )}
 </td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>
 )}
 </div>
 </div>

 {/* Right: Inventory Mix & Storefront Operations */}
 <div className="space-y-6 lg:col-span-5">
 {/* Inventory Mix by Category */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6">
 <div className="flex items-baseline justify-between gap-3">
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Inventory by Category
 </h2>
 <p className="mt-0.5 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Active listings and average 1-day KES rates
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('inventory')}
 className="text-xs font-medium text-[#1E3A5F] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
 >
 Inventory →
 </button>
 </div>

 {categoryBreakdown.length === 0 ? (
 <div className="mt-5 border-t border-[#EDE7DC] pt-5 text-center">
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 No active catalog listings yet for {activeVendor.name}.
 </p>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(null)}
 className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 Post First Product
 </button>
 </div>
 ) : (
 <dl className="mt-4 divide-y divide-[#EDE7DC] text-xs">
 {categoryBreakdown.map((row) => (
 <div
 key={row.category}
 className="flex items-center justify-between gap-3 py-2.5"
 >
 <div>
 <dt className="font-medium text-[#191714] dark:text-[#F2EEE7]">{row.category}</dt>
 <dd className="text-[11px] text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {row.activeCount}{' '}
 {row.activeCount === 1 ? 'listing' : 'listings'} ·{' '}
 {row.totalUnits.toLocaleString('en-KE')} units
 </dd>
 </div>
 <span className="font-mono font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 Avg {formatCurrency(Math.round(row.rateSum / row.activeCount))}/d
 </span>
 </div>
 ))}
 </dl>
 )}
 </div>

 {/* Upcoming Setups & Active Dispatches */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-4">
 <div className="flex items-baseline justify-between gap-3">
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Upcoming Setups & Collections
 </h2>
 <p className="mt-0.5 text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {studioStats.availableUnits.toLocaleString('en-KE')} available ·{' '}
 {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out on site
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('alerts')}
 className="text-xs font-medium text-[#1E3A5F] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
 >
 Alerts ({activeVendorAlertCount}) →
 </button>
 </div>

 {vendorDispatches.filter((d) => d.status !== 'returned').length ===
 0 ? (
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 No active rental dispatches yet. Accepted quotes or manual
 bookings appear here automatically.
 </p>
 ) : (
 <div className="divide-y divide-[#EDE7DC] text-xs">
 {vendorDispatches
 .filter((d) => d.status !== 'returned')
 .slice(0, 4)
 .map((d) => (
 <div
 key={d.id}
 className="flex items-start justify-between gap-3 py-2.5"
 >
 <div className="min-w-0">
 <p className="font-medium text-[#191714] dark:text-[#F2EEE7] truncate">
 {d.eventName}
 </p>
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {d.renterName} · Collect{' '}
 {formatDateShort(d.collectionDate)}
 </p>
 </div>
 <span className="font-mono font-semibold text-[#1E3A5F] tabular-nums shrink-0">
 {formatCurrency(d.quoteValueKes)}
 </span>
 </div>
 ))}
 </div>
 )}

 <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
 <button
 type="button"
 onClick={() => setSellerTab('dispatches')}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 Manage Dispatches
 </button>
 <button
 type="button"
 onClick={() => openVendorProfile(activeVendor.id)}
 className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
 View Storefront
 </button>
 </div>
 </div>

 {/* Storefront Operations & Quick Links */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-4">
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Storefront & Account Controls
 </h2>

 <dl className="divide-y divide-[#EDE7DC] text-xs">
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">KYC Verification</dt>
 <dd
 className={`font-semibold ${
 activeVendor.kycStatus === 'verified'
 ? 'text-[#1E3A5F]'
 : 'text-[#7A5D34] dark:text-[#D4B27C]'
 }`}
 >
 {activeVendor.kycStatus === 'verified'
 ? 'Verified Partner'
 : 'Pending Review'}
 </dd>
 </div>
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Monthly Listing Plan</dt>
 <dd className="font-mono font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {activePlan.name} ({formatCurrency(activePlan.monthlyPriceKes)}/mo)
 </dd>
 </div>
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Active Operator</dt>
 <dd className="font-medium text-[#191714] dark:text-[#F2EEE7]">
 {activeMember.name} · {ROLE_PRESET_INFO[activeMember.rolePreset].label}
 </dd>
 </div>
 </dl>

 <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
 <button
 type="button"
 onClick={() => setSellerTab('team')}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 Team & Permissions
 </button>
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 Manage Plan & Wallet
 </button>
 </div>
 </div>
 </div>
 </div>
 </section>
 )}

 {/* TAB 1: QUOTE REQUESTS TABLE */}
 {sellerTab === 'requests' && (
 <section className="mt-6 space-y-4">
 {!canApproveQuotes && (
 <div className="rounded-sm border border-[#7A5D34]/40 bg-[#FAF7F2] dark:bg-[#1C1A18] px-5 py-3.5 text-xs text-[#635B50] dark:text-[#B3A89A]">
 <strong className="text-[#191714] dark:text-[#F2EEE7]">{activeMember.name}</strong> has
 view-only RFQ access. Unlocking RFQs and approving or sending final
 quotations requires the{' '}
 <strong className="text-[#191714] dark:text-[#F2EEE7]">Approve & Send Quotes</strong>{' '}
 capability.
 </div>
 )}

 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] overflow-hidden">
 {vendorQuotes.length === 0 ? (
 <div className="p-12 text-center">
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 No quote requests yet for {activeVendor.name}
 </h2>
 <p className="mt-2 text-sm text-[#635B50] dark:text-[#B3A89A]">
 When planners submit their Quote Bag with your items, RFQs appear here
 ready to unlock and quote.
 </p>
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-sm">
 <caption className="sr-only">Vendor quote requests</caption>
 <thead>
 <tr className="border-b border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 <th scope="col" className="py-3 px-5 font-medium">Quote ID</th>
 <th scope="col" className="py-3 px-4 font-medium">Event & Planner</th>
 <th scope="col" className="py-3 px-4 font-medium">Dates</th>
 <th scope="col" className="py-3 px-4 font-medium">Status</th>
 <th scope="col" className="py-3 px-4 text-right font-medium">
 Baseline Est.
 </th>
 <th scope="col" className="py-3 px-4 text-right font-medium">
 Final Quote
 </th>
 <th scope="col" className="py-3 px-5 text-right font-medium">Action</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-[#EDE7DC]">
 {vendorQuotes.map((q) => {
 const totals = calculateSellerQuoteTotals(
 q.lineItems,
 q.sellerQuote
 );
 const statusMeta = QUOTE_STATUS_LABEL[q.status];
 const unlocked = q.isUnlockedBySeller !== false;
 return (
 <tr key={q.id} className="hover:bg-[#F6F2EC] dark:bg-[#26231F]/70">
 <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {q.id}
 </td>
 <td className="py-3.5 px-4">
 <p className="font-medium text-[#191714] dark:text-[#F2EEE7]">
 {q.eventContext.eventName}
 </p>
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 {unlocked
 ? `${q.renterName} · ${q.renterEmail} · ${q.lineItems.length} items`
 : `${q.eventContext.venueAddress} · Contacts masked until unlocked`}
 </p>
 </td>
 <td className="py-3.5 px-4 text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {formatDateShort(q.eventContext.startDate)}
 </td>
 <td className="py-3.5 px-4">
 <span className={`text-xs font-semibold ${statusMeta.tone}`}>
 {statusMeta.text}
 </span>
 </td>
 <td className="py-3.5 px-4 text-right font-mono text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {formatCurrency(q.estimateSummary.estimatedTotal)}
 </td>
 <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {unlocked ? formatCurrency(totals.finalTotal) : 'Locked'}
 </td>
 <td className="py-3.5 px-5 text-right">
 {unlocked ? (
 <button
 type="button"
 onClick={() => {
 setSelectedQuoteId(q.id);
 setSellerTab('builder');
 }}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] hover:text-[#1E3A5F] whitespace-nowrap shrink-0 cursor-pointer"
 >
 Prepare Quote
 </button>
 ) : (
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(q.id)}
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
 >
 <Unlock className="h-3 w-3" aria-hidden="true" />
 Unlock RFQ ({formatCurrency(activePlan.rfqUnlockFeeKes)})
 </button>
 )}
 </td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>
 )}
 </div>
 </section>
 )}

 {/* TAB 2: QUOTATION BUILDER + LIVE FORMAL SHEET */}
 {sellerTab === 'builder' && (
 <section className="mt-6">
 {!activeBuilderQuote || !draftQuote ? (
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-12 text-center">
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Select or receive a quote request to prepare
 </h2>
 <p className="mt-2 text-sm text-[#635B50] dark:text-[#B3A89A]">
 This shop has no incoming requests yet. Switch shops or submit items
 from the catalog to build a quotation.
 </p>
 </div>
 ) : activeBuilderQuote.isUnlockedBySeller === false ? (
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-10 text-center max-w-xl mx-auto space-y-4">
 <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EDE7DC] dark:bg-[#26231F] text-[#7A5D34] dark:text-[#D4B27C]">
 <Lock className="h-5 w-5" aria-hidden="true" />
 </div>
 <p className="font-mono text-xs text-[#7A5D34] dark:text-[#D4B27C]">{activeBuilderQuote.id}</p>
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Unlock RFQ to Access Planner Contacts & Quote Builder
 </h2>
 <p className="text-sm text-[#635B50] dark:text-[#B3A89A]">
 {activeBuilderQuote.eventContext.eventName} ·{' '}
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} ·{' '}
 {activeBuilderQuote.eventContext.guestCount} guests · Baseline{' '}
 <span className="font-mono font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(activeBuilderQuote.estimateSummary.estimatedTotal)}
 </span>
 </p>
 {!canApproveQuotes && (
 <p className="rounded-md border border-[#7A5D34]/40 bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-2.5 text-xs text-[#635B50] dark:text-[#B3A89A]">
 <strong className="text-[#191714] dark:text-[#F2EEE7]">{activeMember.name}</strong> does
 not have permission to unlock RFQs or approve quotes.
 </p>
 )}
 <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(activeBuilderQuote.id)}
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
 Unlock RFQ ({formatCurrency(activePlan.rfqUnlockFeeKes)})
 </button>
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-4 py-2.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] cursor-pointer"
 >
 Wallet: {formatCurrency(activeVendor.walletBalance)}
 </button>
 </div>
 </div>
 ) : (
 <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
 {/* Left Workbench Controls */}
 <div className="no-print space-y-6 xl:col-span-5">
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-5 space-y-4">
 <div className="flex items-center justify-between gap-3">
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Quotation Workbench
 </h2>
 <select
 aria-label="Select quote request to edit"
 value={activeBuilderQuote.id}
 onChange={(e) => setSelectedQuoteId(e.target.value)}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-2.5 py-1.5 font-mono text-xs text-[#191714] dark:text-[#F2EEE7]"
 >
 {vendorQuotes.map((q) => (
 <option key={q.id} value={q.id}>
 {q.id}: {q.eventContext.eventName}
 </option>
 ))}
 </select>
 </div>

 {/* Quotation Format Picker inside Builder */}
 {(() => {
 const selectedFmtId: QuoteTemplateId =
 draftQuote.templateId ??
 activeVendor.quoteTemplateId ??
 'atelier_classic';
 const selectedFmt = getQuoteTemplate(selectedFmtId);
 const isFmtUnlocked = isQuoteTemplateUnlocked(
 selectedFmtId,
 activeVendor.planId
 );

 return (
 <div className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] p-3.5 space-y-2.5">
 <div className="flex items-center justify-between gap-2">
 <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
 <LayoutTemplate className="h-3.5 w-3.5 text-[#7A5D34] dark:text-[#D4B27C]" aria-hidden="true" />
 Quotation Format
 </span>
 <button
 type="button"
 onClick={() => {
 setPreviewTemplateId(selectedFmtId);
 setSellerTab('formats');
 }}
 className="text-xs font-medium text-[#1E3A5F] underline underline-offset-4 hover:text-[#162D4A] cursor-pointer"
 >
 Browse 10 Formats
 </button>
 </div>

 <select
 aria-label="Select quotation format"
 value={selectedFmtId}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 templateId: e.target.value as QuoteTemplateId,
 })
 }
 className="w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 >
 <optgroup label="Free Formats (All Plans)">
 {QUOTE_TEMPLATES.filter((t) => t.tier === 'free').map((t) => (
 <option key={t.id} value={t.id}>
 {t.name}: Free
 </option>
 ))}
 </optgroup>
 <optgroup label="Premium Formats (Growth & Enterprise)">
 {QUOTE_TEMPLATES.filter((t) => t.tier === 'premium').map((t) => (
 <option key={t.id} value={t.id}>
 {t.name}{' '}
 {isQuoteTemplateUnlocked(t.id, activeVendor.planId)
 ? 'Unlocked'
 : 'Locked (Growth/Enterprise)'}
 </option>
 ))}
 </optgroup>
 </select>

 {!isFmtUnlocked && (
 <div className="flex flex-col gap-2 rounded border border-[#7A5D34]/40 bg-[#FAF7F2] dark:bg-[#1C1A18] p-2.5 text-xs">
 <p className="text-[#7A5D34] dark:text-[#D4B27C] font-medium">
 Previewing {selectedFmt.name} (Paywalled). Upgrade to Growth
 or Enterprise to issue quotes in this format.
 </p>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className="rounded bg-[#1E3A5F] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Upgrade Plan
 </button>
 <button
 type="button"
 onClick={() =>
 setDraftQuote({
 ...draftQuote,
 templateId: 'atelier_classic',
 })
 }
 className="rounded border border-[#DCD3C6] dark:border-[#37332E] px-2.5 py-1 text-[11px] font-medium text-[#191714] dark:text-[#F2EEE7] cursor-pointer"
 >
 Switch to Free Format
 </button>
 </div>
 </div>
 )}
 </div>
 );
 })()}

 {activeBuilderQuote.revisionNote && (
 <div className="rounded-md bg-[#B45309]/10 p-3 text-xs text-[#92400E]">
 <span className="font-semibold">Renter Revision Request:</span>{' '}
 {activeBuilderQuote.revisionNote}
 </div>
 )}

 {activeBuilderQuote.eventContext.notes && (
 <p className="text-xs leading-relaxed text-[#635B50] dark:text-[#B3A89A]">
 <span className="font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Planner Site Note:
 </span>{' '}
 {activeBuilderQuote.eventContext.notes}
 </p>
 )}

 {/* Line Items Editor */}
 <div className="space-y-3 border-t border-[#DCD3C6] dark:border-[#37332E] pt-4">
 <h3 className="text-xs font-semibold tracking-wide text-[#7A5D34] dark:text-[#D4B27C]">
 Line-Item Rates & Discounts
 </h3>
 {draftItems.map((item, idx) => (
 <div
 key={item.productId}
 className="rounded-md border border-[#EDE7DC] bg-[#F6F2EC] dark:bg-[#26231F] p-3 space-y-2.5"
 >
 <div className="flex items-baseline justify-between gap-2">
 <p className="text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {item.productName}
 </p>
 <span className="font-mono text-[11px] text-[#635B50] dark:text-[#B3A89A] tabular-nums shrink-0">
 Catalog {formatCurrency(item.catalogRate)}/d
 </span>
 </div>

 <div className="grid grid-cols-3 gap-2">
 <label className="block">
 <span className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">Qty</span>
 <input
 type="number"
 min={1}
 value={item.quantity}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 quantity: Math.max(1, Number(e.target.value) || 1),
 })
 }
 className="mt-0.5 w-full rounded border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2 py-1 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Quoted Rate (KES)
 </span>
 <input
 type="number"
 min={0}
 step="50"
 value={item.quotedRate}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 quotedRate: Math.max(0, Number(e.target.value) || 0),
 })
 }
 className="mt-0.5 w-full rounded border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2 py-1 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Line Disc. (KES)
 </span>
 <input
 type="number"
 min={0}
 step="100"
 value={item.discountAmount}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 discountAmount: Math.max(
 0,
 Number(e.target.value) || 0
 ),
 })
 }
 className="mt-0.5 w-full rounded border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2 py-1 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>
 </div>
 ))}
 </div>

 {/* Logistics, Fees & Terms */}
 <div className="space-y-3 border-t border-[#DCD3C6] dark:border-[#37332E] pt-4">
 <h3 className="text-xs font-semibold tracking-wide text-[#7A5D34] dark:text-[#D4B27C]">
 Logistics, Fees & Validity
 </h3>

 <div className="flex items-center justify-between rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs">
 <span className="text-[#635B50] dark:text-[#B3A89A]">
 Ata Service Charge ({draftQuote.ataServiceRate ?? ATA_SERVICE_CHARGE_RATE}% on subtotal)
 </span>
 <span className="font-mono font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(
 calculateSellerQuoteTotals(draftItems, draftQuote).ataServiceFee
 )}
 </span>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Delivery & Pickup (KES)
 </span>
 <input
 type="number"
 min={0}
 step="500"
 value={draftQuote.deliveryFee}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 deliveryFee: Math.max(0, Number(e.target.value) || 0),
 })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Setup & Rigging Labor (KES)
 </span>
 <input
 type="number"
 min={0}
 step="500"
 value={draftQuote.setupLaborFee}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 setupLaborFee: Math.max(0, Number(e.target.value) || 0),
 })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Damage Waiver (%)
 </span>
 <input
 type="number"
 min={0}
 max={25}
 step="0.5"
 value={draftQuote.damageWaiverRate}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 damageWaiverRate: Math.max(
 0,
 Number(e.target.value) || 0
 ),
 })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">VAT Rate (%)</span>
 <input
 type="number"
 min={0}
 max={25}
 step="0.5"
 value={draftQuote.taxRate}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 taxRate: Math.max(0, Number(e.target.value) || 0),
 })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Package Discount (KES)
 </span>
 <input
 type="number"
 min={0}
 step="500"
 value={draftQuote.extraDiscount}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 extraDiscount: Math.max(0, Number(e.target.value) || 0),
 })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Security Deposit (KES)
 </span>
 <input
 type="number"
 min={0}
 step="1000"
 value={draftQuote.securityDeposit}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 securityDeposit: Math.max(
 0,
 Number(e.target.value) || 0
 ),
 })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Quote Valid Until</span>
 <input
 type="date"
 value={draftQuote.validUntil}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, validUntil: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Vendor Notes to Client
 </span>
 <textarea
 rows={2}
 value={draftQuote.sellerNotes}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, sellerNotes: e.target.value })
 }
 placeholder="Add rigging notes, delivery window, or complimentary inclusions..."
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Deposit & Cancellation Terms
 </span>
 <textarea
 rows={2}
 value={draftQuote.termsText}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, termsText: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>

 {!canApproveQuotes && (
 <div className="rounded-md border border-[#7A5D34]/40 bg-[#F6F2EC] dark:bg-[#26231F] p-3 text-xs text-[#635B50] dark:text-[#B3A89A]">
 <strong className="text-[#191714] dark:text-[#F2EEE7]">{activeMember.name}</strong>{' '}
 does not have permission to approve or send quotes. Switch
 operator or update capabilities in Team & Access.
 </div>
 )}

 {/* Builder Actions */}
 <div className="flex flex-wrap items-center gap-2.5 border-t border-[#DCD3C6] dark:border-[#37332E] pt-4">
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() =>
 saveSellerQuote(
 activeBuilderQuote.id,
 draftItems,
 draftQuote,
 false
 )
 }
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-4 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#191714] disabled:opacity-50 cursor-pointer"
 >
 Save Draft
 </button>
 <button
 type="button"
 onClick={() => window.print()}
 className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#191714] cursor-pointer"
 >
 <Printer className="h-3.5 w-3.5" aria-hidden="true" />
 Print
 </button>
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() =>
 saveSellerQuote(
 activeBuilderQuote.id,
 draftItems,
 draftQuote,
 true
 )
 }
 className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 <Send className="h-3.5 w-3.5" aria-hidden="true" />
 Send Final Quote
 </button>
 </div>
 </div>
 </div>

 {/* Right Live Synchronized Quotation Preview */}
 <div className="xl:col-span-7">
 <div className="no-print mb-3 flex items-center justify-between text-xs text-[#635B50] dark:text-[#B3A89A]">
 <span>
 Live Preview ·{' '}
 {
 getQuoteTemplate(
 draftQuote.templateId ??
 activeVendor.quoteTemplateId ??
 'atelier_classic'
 ).name
 }
 </span>
 <span className="font-mono tabular-nums">
 Baseline Estimate:{' '}
 {formatCurrency(activeBuilderQuote.estimateSummary.estimatedTotal)}
 </span>
 </div>
 <FormalQuoteSheet
 quote={activeBuilderQuote}
 vendor={activeVendor}
 overrideLineItems={draftItems}
 overrideSellerQuote={draftQuote}
 overrideTemplateId={
 draftQuote.templateId ??
 activeVendor.quoteTemplateId ??
 'atelier_classic'
 }
 />
 </div>
 </div>
 )}
 </section>
 )}

 {/* TAB: QUOTE FORMATS GALLERY (10 FORMATS: 3 FREE + 7 GROWTH/ENTERPRISE PAYWALL) */}
 {sellerTab === 'formats' && (
 <section className="mt-6 space-y-6">
 <div className="flex flex-col gap-4 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 md:flex-row md:items-center md:justify-between">
 <div>
 <p className="text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">
 Quotation Stationery & Brand Presentation
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 10 Quotation Formats · 3 Free, 7 Growth & Enterprise
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Every format frames your uploaded shop logo, or displays a bespoke
 monogram crest until you upload one in Shop & KYC.
 </p>
 </div>

 <div
 role="tablist"
 aria-label="Filter quotation formats"
 className="inline-flex items-center gap-1 rounded-sm bg-[#EDE7DC] dark:bg-[#26231F] p-1 shrink-0"
 >
 {[
 { id: 'all', label: 'All (10)' },
 { id: 'free', label: 'Free (3)' },
 { id: 'premium', label: 'Premium (7)' },
 ].map((item) => (
 <button
 key={item.id}
 type="button"
 role="tab"
 aria-selected={templateFilter === item.id}
 onClick={() =>
 setTemplateFilter(item.id as 'all' | 'free' | 'premium')
 }
 className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 templateFilter === item.id
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 {item.label}
 </button>
 ))}
 </div>
 </div>

 <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
 {/* Left Format Selector List */}
 <div className="space-y-3 xl:col-span-5">
 {filteredTemplates.map((tpl) => {
 const isSelected = previewTemplateId === tpl.id;
 const isActiveDefault =
 (activeVendor.quoteTemplateId ?? 'atelier_classic') === tpl.id;
 const unlocked = isQuoteTemplateUnlocked(tpl.id, activeVendor.planId);

 return (
 <button
 key={tpl.id}
 type="button"
 onClick={() => setPreviewTemplateId(tpl.id)}
 className={`w-full rounded-sm border p-4 text-left transition-colors cursor-pointer ${
 isSelected
 ? 'border-[#1E3A5F] bg-[#FAF7F2] dark:bg-[#1C1A18] '
 : 'border-[#DCD3C6] dark:border-[#37332E] bg-white/80 hover:border-[#191714]/40 hover:bg-[#FAF7F2] dark:bg-[#1C1A18]'
 }`}
 >
 <div className="flex items-start justify-between gap-3">
 <div className="flex items-start gap-3 min-w-0">
 {/* Mini Color Swatch */}
 <div
 aria-hidden="true"
 className="mt-0.5 flex h-9 w-9 shrink-0 overflow-hidden rounded border border-[#DCD3C6] dark:border-[#37332E]"
 >
 <span
 className="h-full w-1/2"
 style={{ backgroundColor: tpl.palette.headerBg }}
 />
 <span
 className="h-full w-1/4"
 style={{ backgroundColor: tpl.palette.primary }}
 />
 <span
 className="h-full w-1/4"
 style={{ backgroundColor: tpl.palette.secondary }}
 />
 </div>

 <div className="min-w-0">
 <p className="text-sm font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {tpl.name}
 </p>
 <p className="mt-0.5 text-xs text-[#635B50] dark:text-[#B3A89A] line-clamp-2">
 {tpl.tagline}
 </p>
 <p className="mt-1.5 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 <span>{tpl.tier === 'free' ? 'Free Tier' : 'Growth & Enterprise'}</span>
 <span aria-hidden="true"> · </span>
 <span>{tpl.fontLabel}</span>
 </p>
 </div>
 </div>

 <div className="shrink-0 text-right">
 {isActiveDefault ? (
 <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F]">
 <Check className="h-3.5 w-3.5" aria-hidden="true" />
 Active
 </span>
 ) : unlocked ? (
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
 {isSelected ? 'Previewing' : 'Included'}
 </span>
 ) : (
 <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A5D34] dark:text-[#D4B27C]">
 <Lock className="h-3 w-3" aria-hidden="true" />
 Locked
 </span>
 )}
 </div>
 </div>
 </button>
 );
 })}
 </div>

 {/* Right Live Format Preview & Activation / Paywall Bar */}
 <div className="space-y-4 xl:col-span-7">
 {(() => {
 const selectedTemplate = getQuoteTemplate(previewTemplateId);
 const isUnlocked = isQuoteTemplateUnlocked(
 previewTemplateId,
 activeVendor.planId
 );
 const isDefault =
 (activeVendor.quoteTemplateId ?? 'atelier_classic') ===
 previewTemplateId;

 return (
 <>
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-5">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">
 {selectedTemplate.tier === 'free'
 ? 'Free Format · Included on all plans'
 : isUnlocked
 ? `Premium Format · Unlocked via ${activePlan.name}`
 : 'Premium Format · Growth & Enterprise Paywall'}
 </p>
 <h3 className="mt-0.5 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {selectedTemplate.name}
 </h3>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 {activeVendor.logoDataUrl
 ? 'Displaying your uploaded shop logo in the letterhead.'
 : 'Using styled monogram crest'}
 {!activeVendor.logoDataUrl && (
 <button
 type="button"
 onClick={() => setSellerTab('shop_kyc')}
 className="font-medium text-[#1E3A5F] underline underline-offset-4 cursor-pointer"
 >
 upload custom logo
 </button>
 )}
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2.5 shrink-0">
 {isUnlocked ? (
 <button
 type="button"
 disabled={isDefault || !canEditShopKyc}
 onClick={() =>
 updateVendorQuoteTemplate(
 activeVendor.id,
 previewTemplateId
 )
 }
 className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
 isDefault
 ? 'border border-[#1E3A5F]/30 bg-[#F6F2EC] dark:bg-[#26231F] text-[#1E3A5F] cursor-default'
 : 'bg-[#1E3A5F] text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer'
 }`}
 >
 {isDefault
 ? 'Active Shop Format'
 : 'Set as Shop Default'}
 </button>
 ) : (
 <button
 type="button"
 disabled={stripeBusy || !canManageBilling}
 onClick={() => {
 if (!stripeStatus.configured) {
 openStripeSampleCheckout(activeVendor.id, 'growth');
 return;
 }
 setSellerTab('plans');
 void startStripeSubscriptionCheckout(
 activeVendor.id,
 'growth'
 );
 }}
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
 >
 <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
 Unlock on Growth (KES 6,500/mo)
 </button>
 )}
 </div>
 </div>
 {((isUnlocked && !isDefault && !canEditShopKyc) ||
 (!isUnlocked && !canManageBilling)) && (
 <p className="mt-3 border-t border-[#EDE7DC] pt-2.5 text-xs text-[#635B50] dark:text-[#B3A89A]">
 {isUnlocked && !canEditShopKyc
 ? `${activeMember.name} does not have Shop Profile & KYC permission to change the default format.`
 : `${activeMember.name} does not have Billing & Subscriptions permission to upgrade plans.`}
 </p>
 )}
 </div>

 <FormalQuoteSheet
 quote={samplePreviewQuote}
 vendor={activeVendor}
 overrideTemplateId={previewTemplateId}
 showSignatureBlock
 />
 </>
 );
 })()}
 </div>
 </div>
 </section>
 )}

 {/* TAB 3: INVENTORY MANAGER WITH LIVE AVAILABLE / OUT-ON-SITE UNITS */}
 {sellerTab === 'inventory' && (
 <section className="mt-6 space-y-5">
 {/* Slot Usage & Live Stock Meter */}
 <div className="flex flex-col gap-3 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="text-xs">
 <p className="font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {studioStats.activeSkus} of{' '}
 {activePlan.maxActiveProducts ?? 'Unlimited'} active product slots
 used · {studioStats.availableUnits.toLocaleString('en-KE')} available /{' '}
 {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out on site
 </p>
 <p className="mt-0.5 text-[#635B50] dark:text-[#B3A89A]">
 {!canManageInventory
 ? `Operating as ${activeMember.name} (View-only inventory; Add/Edit products restricted).`
 : activeVendor.kycStatus !== 'verified'
 ? 'Verify KYC to publish draft listings to the marketplace.'
 : atSlotLimit
 ? 'Slot limit reached. Upgrade your monthly plan or archive an existing item to publish another.'
 : 'Live available stock updates automatically as equipment is dispatched and returned.'}
 </p>
 </div>
 </div>

 <div className="flex flex-col gap-3 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="font-editorial text-lg font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Bulk product upload
 </p>
 <p className="mt-0.5 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Download the format, add one product per row, then upload it here.
 </p>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={handleDownloadProductTemplate}
 className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Download format
 </button>
 <label className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3 py-2 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer">
 <Upload className="h-3.5 w-3.5" aria-hidden="true" />
 Upload CSV
 <input
 type="file"
 accept=".csv,text/csv"
 onChange={handleBulkProductUpload}
 className="sr-only"
 aria-label="Upload product spreadsheet"
 />
 </label>
 </div>
 </div>

 {vendorProducts.length === 0 ? (
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-12 text-center">
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 No rental products posted yet
 </h2>
 <p className="mt-2 text-sm text-[#635B50] dark:text-[#B3A89A]">
 Add chairs, tents, tables, or AV packages with your 1-day, weekend, and
 weekly KES rates.
 </p>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(null)}
 className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 Post First Product
 </button>
 </div>
 ) : (
 <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
 {vendorProducts.map((product) => {
 const alloc = getProductStockAllocation(product, dispatches);
 return (
 <article
 key={product.id}
 className="flex flex-col overflow-hidden rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18]"
 >
 <div className="aspect-[4/3]">
 <ProductVisual
 imageUrl={product.imageUrl}
 visualPreset={product.visualPreset}
 name={product.name}
 category={product.category}
 dimensions={product.dimensions}
 className="h-full w-full"
 />
 </div>

 <div className="flex flex-1 flex-col justify-between p-5">
 <div>
 <div className="flex items-center justify-between text-xs text-[#635B50] dark:text-[#B3A89A]">
 <span>{product.category}</span>
 <StatusBadge
 status={product.isActive ? 'active' : 'pending'}
 label={product.isActive ? 'Published' : 'Draft / Archived'}
 />
 </div>
 <h3 className="mt-1.5 text-base font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {product.name}
 </h3>
 <p className="mt-1 font-mono text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {formatCurrency(product.dailyRate)}/day ·{' '}
 {formatCurrency(product.weekendRate)}/wknd ·{' '}
 {formatCurrency(getWeeklyRate(product))}/wk
 </p>

 {/* Live Available vs Out on Site */}
 <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#EDE7DC] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-[11px] tabular-nums">
 <StatusBadge
 status={alloc.availableQty > 0 ? 'available' : 'out_on_site'}
 label={`${alloc.availableQty} Available`}
 />
 <StatusBadge
 status={alloc.outOnSiteQty > 0 ? 'out_on_site' : 'neutral'}
 label={`${alloc.outOnSiteQty} Out on Site`}
 />
 <span className="text-[#635B50] dark:text-[#B3A89A]">
 Total: <strong className="font-mono text-[#191714] dark:text-[#F2EEE7]">{alloc.totalQty}</strong>
 </span>
 </div>
 </div>

 <div className="mt-4 space-y-2.5 border-t border-[#EDE7DC] pt-3.5 text-xs">
 <div className="flex items-center justify-between">
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() =>
 updateProduct(product.id, { isActive: !product.isActive })
 }
 className="font-medium text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7] disabled:opacity-40 cursor-pointer"
 >
 {product.isActive ? 'Archive' : 'Publish'}
 </button>

 <div className="flex items-center gap-3">
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(product.id)}
 className="inline-flex items-center gap-1 font-medium text-[#191714] dark:text-[#F2EEE7] hover:text-[#1E3A5F] disabled:opacity-40 cursor-pointer"
 >
 <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
 Edit
 </button>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => deleteProduct(product.id)}
 className="inline-flex items-center gap-1 font-medium text-[#635B50] dark:text-[#B3A89A] hover:text-[#991B1B] disabled:opacity-40 cursor-pointer"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Delete
 </button>
 </div>
 </div>

 {canManageDispatches && (
 <button
 type="button"
 onClick={() => openLogRentalForProduct(product.id)}
 className="w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] py-1.5 text-[11px] font-medium text-[#1E3A5F] hover:border-[#1E3A5F] cursor-pointer"
 >
 Log Rental Out →
 </button>
 )}
 </div>
 </div>
 </article>
 );
 })}
 </div>
 )}
 </section>
 )}

 {/* TAB: DISPATCHES & RENTALS OUT */}
 {sellerTab === 'dispatches' && (
 <SellerDispatchTab
 activeVendor={activeVendor}
 vendorProducts={vendorProducts}
 canManageDispatches={canManageDispatches}
 />
 )}

 {/* TAB: ALERTS & REMINDERS */}
 {sellerTab === 'alerts' && (
 <SellerAlertsTab
 activeVendor={activeVendor}
 canManageDispatches={canManageDispatches}
 onJumpToDispatches={() => setSellerTab('dispatches')}
 />
 )}

 {/* TAB: TEAM & ACCESS */}
 {sellerTab === 'team' && (
 <SellerTeamTab
 activeVendor={activeVendor}
 canManageTeam={canManageTeam}
 />
 )}

 {/* TAB 4: PLANS & BILLING (STRIPE SUBSCRIPTIONS + ATA WALLET + LEDGER) */}
 {sellerTab === 'plans' && (
 <section className="mt-6 space-y-7">
 {!canManageBilling && (
 <div className="rounded-sm border border-[#7A5D34]/40 bg-[#FAF7F2] dark:bg-[#1C1A18] px-5 py-3.5 text-xs text-[#635B50] dark:text-[#B3A89A]">
 <strong className="text-[#191714] dark:text-[#F2EEE7]">{activeMember.name}</strong> has
 view-only billing access. Topping up the Ata Wallet or changing Stripe
 subscription tiers requires the{' '}
 <strong className="text-[#191714] dark:text-[#F2EEE7]">Billing & Subscriptions</strong>{' '}
 capability.
 </div>
 )}

 {/* Stripe Subscription Checkout Status & Pending Session */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-4">
 <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">
 <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
 Stripe Monthly Subscriptions
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {stripeStatus.configured
 ? `Stripe Billing Connected (${stripeStatus.mode === 'live' ? 'Live Mode' : 'Test Mode'})`
 : 'Sample Card Checkout Ready (Visa · Mastercard · Amex)'}
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 {stripeStatus.configured
 ? 'Growth (KES 6,500/mo) and Enterprise (KES 15,000/mo) subscriptions bill monthly in KES via Stripe Checkout and unlock all 7 premium quotation formats.'
 : 'Test Growth (KES 6,500/mo) and Enterprise (KES 15,000/mo) subscriptions right now using Visa, Mastercard, or Amex sample cards to unlock all 7 premium quotation formats. Live Stripe Checkout activates automatically once STRIPE_SECRET_KEY is added in Settings -> Secrets.'}
 </p>
 </div>

 {activeVendor.stripeSubscriptionId && (
 <div className="shrink-0 text-left sm:text-right text-xs">
 <p className="font-semibold text-[#1E3A5F]">
 {activeVendor.stripeSubscriptionStatus === 'canceling'
 ? 'Cancels at period end'
 : activeVendor.stripeSubscriptionId.startsWith('sub_sample_')
 ? 'Active Sample Stripe Subscription'
 : 'Active Stripe Subscription'}
 </p>
 {activeVendor.stripeCardBrand && activeVendor.stripeCardLast4 && (
 <p className="mt-0.5 font-mono text-[11px] font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {activeVendor.stripeCardBrand} •••• {activeVendor.stripeCardLast4}
 </p>
 )}
 <p className="mt-0.5 font-mono text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 {activeVendor.stripeSubscriptionId}
 </p>
 {activeVendor.stripeSubscriptionStatus !== 'canceling' && (
 <button
 type="button"
 disabled={stripeBusy || !canManageBilling}
 onClick={() => cancelVendorStripeSubscription(activeVendor.id)}
 className="mt-2 rounded border border-[#DCD3C6] dark:border-[#37332E] px-2.5 py-1 text-[11px] font-medium text-[#991B1B] hover:border-[#991B1B] disabled:opacity-50 cursor-pointer"
 >
 Cancel at Period End
 </button>
 )}
 </div>
 )}
 </div>

 {pendingStripeCheckout &&
 pendingStripeCheckout.vendorId === activeVendor.id && (
 <div className="flex flex-col gap-3 rounded-md border border-[#1E3A5F]/30 bg-[#F6F2EC] dark:bg-[#26231F] p-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="text-xs">
 <p className="font-semibold text-[#1E3A5F]">
 Stripe Checkout Session Ready for{' '}
 {getListingPlan(pendingStripeCheckout.planId).name}
 </p>
 <p className="mt-0.5 text-[#635B50] dark:text-[#B3A89A]">
 Complete payment in Stripe Checkout, then click Verify & Activate if
 you opened Checkout in a new tab.
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2 shrink-0">
 <a
 href={pendingStripeCheckout.url}
 target="_blank"
 rel="noopener noreferrer"
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] whitespace-nowrap"
 >
 Continue to Stripe Checkout
 <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
 </a>
 <button
 type="button"
 disabled={stripeBusy}
 onClick={() =>
 void verifyAndApplyStripeSession(pendingStripeCheckout.sessionId)
 }
 className="rounded-md border border-[#1E3A5F] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3.5 py-2 text-xs font-medium text-[#1E3A5F] hover:bg-[#1E3A5F]/5 whitespace-nowrap cursor-pointer"
 >
 Verify & Activate
 </button>
 <button
 type="button"
 onClick={clearPendingStripeCheckout}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-2 text-xs font-medium text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7] cursor-pointer"
 >
 Dismiss
 </button>
 </div>
 </div>
 )}
 </div>

 {/* Ata Wallet Balance & Instant Top-Up */}
 <div className="flex flex-col gap-5 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 md:flex-row md:items-center md:justify-between">
 <div>
 <p className="text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">
 Ata Wallet & RFQ Lead Credits
 </p>
 <p className="mt-1 font-mono text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(activeVendor.walletBalance)}
 </p>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Current unlock fee: {formatCurrency(activePlan.rfqUnlockFeeKes)} per
 RFQ on {activePlan.name} · 1% Ata service fee on confirmed quotes
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2.5">
 {[2500, 5000, 10000].map((amt) => (
 <button
 key={amt}
 type="button"
 disabled={!canManageBilling}
 onClick={() => topUpVendorWallet(activeVendor.id, amt)}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-2 font-mono text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] hover:text-[#1E3A5F] disabled:opacity-50 tabular-nums cursor-pointer"
 >
 + {formatCurrency(amt)}
 </button>
 ))}
 </div>
 </div>

 {/* Monthly Listing Plan Cards */}
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Monthly Listing Tiers (KES)
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Subscribe monthly via Stripe to unlock higher product limits, lower RFQ
 unlock costs, and all 7 premium quotation formats.
 </p>

 <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
 {LISTING_PLANS.map((plan) => {
 const isCurrent = activeVendor.planId === plan.id;
 const isPaidTier = plan.id === 'growth' || plan.id === 'enterprise';
 return (
 <div
 key={plan.id}
 className={`flex flex-col justify-between rounded-sm border p-6 ${
 isCurrent
 ? 'border-[#1E3A5F] bg-[#FAF7F2] dark:bg-[#1C1A18]'
 : 'border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18]'
 }`}
 >
 <div>
 <p className="text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">
 {plan.audience}
 </p>
 <h3 className="mt-1 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {plan.name}
 </h3>
 <p className="mt-3 font-mono text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(plan.monthlyPriceKes)}
 <span className="text-xs font-normal text-[#635B50] dark:text-[#B3A89A]">
 {' '}
 / month
 </span>
 </p>

 <dl className="mt-4 space-y-2 border-t border-[#EDE7DC] pt-4 text-xs">
 <div className="flex justify-between">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Active Product Limit</dt>
 <dd className="font-mono font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {plan.maxActiveProducts ?? 'Unlimited'}
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Per-RFQ Unlock Fee</dt>
 <dd className="font-mono font-medium text-[#1E3A5F] tabular-nums">
 {formatCurrency(plan.rfqUnlockFeeKes)}
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Ata Quotation Fee</dt>
 <dd className="font-mono font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 1%
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Quotation Formats</dt>
 <dd className="font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {plan.id === 'starter'
 ? '3 Free Formats'
 : 'All 10 Formats (7 Premium)'}
 </dd>
 </div>
 </dl>
 </div>

 <div className="mt-6 space-y-2">
 {isPaidTier ? (
 <>
 <button
 type="button"
 disabled={
 stripeBusy ||
 !canManageBilling ||
 (isCurrent && Boolean(activeVendor.stripeSubscriptionId))
 }
 onClick={() =>
 void startStripeSubscriptionCheckout(
 activeVendor.id,
 plan.id as 'growth' | 'enterprise'
 )
 }
 className={`inline-flex w-full items-center justify-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium transition-colors ${
 isCurrent && activeVendor.stripeSubscriptionId
 ? 'border border-[#1E3A5F]/30 bg-[#F6F2EC] dark:bg-[#26231F] text-[#1E3A5F] cursor-default'
 : 'bg-[#1E3A5F] text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer'
 }`}
 >
 <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
 {isCurrent && activeVendor.stripeSubscriptionId
 ? activeVendor.stripeCardBrand &&
 activeVendor.stripeCardLast4
 ? `Active (${activeVendor.stripeCardBrand} •••• ${activeVendor.stripeCardLast4})`
 : 'Active via Stripe'
 : !stripeStatus.configured
 ? 'Pay with Sample Card (Visa / MC)'
 : isCurrent
 ? `Link Stripe (${formatCurrency(plan.monthlyPriceKes)}/mo)`
 : 'Subscribe via Stripe'}
 </button>

 {stripeStatus.configured &&
 !(isCurrent && activeVendor.stripeSubscriptionId) && (
 <button
 type="button"
 disabled={!canManageBilling}
 onClick={() =>
 openStripeSampleCheckout(
 activeVendor.id,
 plan.id as 'growth' | 'enterprise'
 )
 }
 className="w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-4 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] disabled:opacity-50 cursor-pointer"
 >
 Test Sample Card (Visa / Mastercard)
 </button>
 )}

 {!isCurrent && (
 <button
 type="button"
 disabled={!canManageBilling}
 onClick={() => switchVendorPlan(activeVendor.id, plan.id)}
 className="w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-4 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] disabled:opacity-50 cursor-pointer"
 >
 Or switch with Ata Wallet
 </button>
 )}
 </>
 ) : (
 <button
 type="button"
 disabled={isCurrent || !canManageBilling}
 onClick={() => switchVendorPlan(activeVendor.id, plan.id)}
 className={`w-full rounded-md px-4 py-2 text-xs font-medium transition-colors ${
 isCurrent
 ? 'border border-[#1E3A5F]/30 bg-[#F6F2EC] dark:bg-[#26231F] text-[#191714] dark:text-[#F2EEE7] cursor-default'
 : 'border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] disabled:opacity-50 cursor-pointer'
 }`}
 >
 {isCurrent ? 'Current Active Plan' : `Switch to ${plan.name}`}
 </button>
 )}
 </div>
 </div>
 );
 })}
 </div>
 </div>

 {/* Reports */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-5">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
 <div>
 <h3 className="font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Reports
 </h3>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Download your spending ledger or order history as a spreadsheet.
 </p>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={handleDownloadBillingLedger}
 className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Billing ledger
 </button>
 <button
 type="button"
 onClick={handleDownloadOrders}
 className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Orders
 </button>
 </div>
 </div>
 </div>

 {/* Billing Ledger */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] overflow-hidden">
 <div className="border-b border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-5 py-3.5">
 <h3 className="text-xs font-semibold tracking-wide text-[#7A5D34] dark:text-[#D4B27C]">
 Billing & RFQ Unlock Ledger
 </h3>
 </div>
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Billing and RFQ unlock ledger</caption>
 <thead>
 <tr className="border-b border-[#DCD3C6] dark:border-[#37332E] text-[#635B50] dark:text-[#B3A89A]">
 <th scope="col" className="py-2.5 px-5 font-medium">Reference</th>
 <th scope="col" className="py-2.5 px-4 font-medium">Date</th>
 <th scope="col" className="py-2.5 px-4 font-medium">Description</th>
 <th scope="col" className="py-2.5 px-5 text-right font-medium">Amount</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-[#EDE7DC]">
 {activeVendor.billingTransactions.map((txn) => (
 <tr key={txn.id}>
 <td className="py-3 px-5 font-mono text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {txn.id}
 </td>
 <td className="py-3 px-4 text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {formatDateShort(txn.date)}
 </td>
 <td className="py-3 px-4 font-medium text-[#191714] dark:text-[#F2EEE7]">
 {txn.description}
 </td>
 <td
 className={`py-3 px-5 text-right font-mono font-semibold tabular-nums ${
 txn.amountKes >= 0 ? 'text-[#1E3A5F]' : 'text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 {txn.amountKes >= 0
 ? `+${formatCurrency(txn.amountKes)}`
 : `-${formatCurrency(Math.abs(txn.amountKes))}`}
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 </section>
 )}

 {/* TAB 5: SHOP PROFILE, KYC & TERMS */}
 {sellerTab === 'shop_kyc' && (
 <form onSubmit={handleSaveShopSettings} className="mt-6 space-y-6">
 {/* KYC Verification Status Header */}
 <div className="flex flex-col gap-4 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">
 Business Verification Status
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {activeVendor.kycStatus === 'verified'
 ? 'Verified Nairobi Rental Partner'
 : 'Pending KYC Approval'}
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 CR12: {kycForm.registrationNumber} · KRA PIN: {kycForm.kraPin} ·
 Documents: {kycForm.documentNames.join(', ') || 'Submitted'}
 </p>
 </div>
 {activeVendor.kycStatus === 'pending' && (
 <button
 type="button"
 disabled={!canEditShopKyc}
 onClick={() => approveDemoKyc(activeVendor.id)}
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 shrink-0 cursor-pointer"
 >
 <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Approve Demo KYC
 </button>
 )}
 </div>

 <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
 {/* Shop Identity & Protected Contacts */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-4">
 <h3 className="font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Shop Identity & Quote Defaults
 </h3>

 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
 <div className="sm:col-span-2 rounded-md border border-dashed border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] p-3.5">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-3">
 {shopLogoDataUrl ? (
 <img
 src={shopLogoDataUrl}
 alt={`${shopName} logo`}
 referrerPolicy="no-referrer"
 className="h-12 w-12 rounded border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] object-contain p-1 shrink-0"
 />
 ) : (
 <div
 aria-hidden="true"
 className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] font-editorial text-base font-semibold text-[#635B50] dark:text-[#B3A89A]"
 >
 {(shopName || 'AP').slice(0, 2).toUpperCase()}
 </div>
 )}
 <div>
 <p className="text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Shop Logo (Storefront & PDF Quotations)
 </p>
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Upload an image file from your device.
 </p>
 </div>
 </div>

 <div className="flex items-center gap-2">
 <label className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-1.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer">
 <Upload className="h-3.5 w-3.5" aria-hidden="true" />
 {shopLogoDataUrl ? 'Replace Logo' : 'Upload Logo'}
 <input
 type="file"
 accept="image/*"
 onChange={handleShopLogoUpload}
 className="hidden"
 />
 </label>
 {shopLogoDataUrl && (
 <button
 type="button"
 onClick={() => setShopLogoDataUrl(undefined)}
 className="inline-flex items-center gap-1 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2.5 py-1.5 text-xs text-[#635B50] dark:text-[#B3A89A] hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Remove
 </button>
 )}
 </div>
 </div>
 </div>

 <label className="block sm:col-span-2">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Shop Name</span>
 <input
 type="text"
 required
 value={shopName}
 onChange={(e) => setShopName(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">City / District</span>
 <input
 type="text"
 value={shopCity}
 onChange={(e) => setShopCity(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Default Delivery (KES)
 </span>
 <input
 type="number"
 min={0}
 step={500}
 value={shopDeliveryFee}
 onChange={(e) =>
 setShopDeliveryFee(Math.max(0, Number(e.target.value) || 0))
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block sm:col-span-2">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Specialty</span>
 <input
 type="text"
 value={shopSpecialty}
 onChange={(e) => setShopSpecialty(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Protected Email (Released on Booking)
 </span>
 <input
 type="email"
 value={shopEmail}
 onChange={(e) => setShopEmail(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Protected Phone (Released on Booking)
 </span>
 <input
 type="tel"
 value={shopPhone}
 onChange={(e) => setShopPhone(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Default VAT (%)</span>
 <input
 type="number"
 min={0}
 max={25}
 value={shopTaxRate}
 onChange={(e) =>
 setShopTaxRate(Math.max(0, Number(e.target.value) || 0))
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Quote Validity (Days)
 </span>
 <input
 type="number"
 min={1}
 max={90}
 value={shopValidityDays}
 onChange={(e) =>
 setShopValidityDays(Math.max(1, Number(e.target.value) || 14))
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>
 </div>

 {/* KYC Registration Details */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-4">
 <h3 className="font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Business KYC & Settlement Account
 </h3>

 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
 <label className="block sm:col-span-2">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Legal Entity Name</span>
 <input
 type="text"
 value={kycForm.legalName}
 onChange={(e) =>
 setKycForm({ ...kycForm, legalName: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 CR12 / Registration No.
 </span>
 <input
 type="text"
 value={kycForm.registrationNumber}
 onChange={(e) =>
 setKycForm({ ...kycForm, registrationNumber: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">KRA PIN</span>
 <input
 type="text"
 value={kycForm.kraPin}
 onChange={(e) =>
 setKycForm({ ...kycForm, kraPin: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm uppercase text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">County Permit Ref</span>
 <input
 type="text"
 value={kycForm.countyPermitNumber}
 onChange={(e) =>
 setKycForm({ ...kycForm, countyPermitNumber: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Director Name</span>
 <input
 type="text"
 value={kycForm.directorName}
 onChange={(e) =>
 setKycForm({ ...kycForm, directorName: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Director ID No.</span>
 <input
 type="text"
 value={kycForm.directorNationalId}
 onChange={(e) =>
 setKycForm({ ...kycForm, directorNationalId: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Payout Method</span>
 <select
 value={kycForm.payoutMethod}
 onChange={(e) =>
 setKycForm({
 ...kycForm,
 payoutMethod: e.target.value as
 | 'M-Pesa Paybill / Till'
 | 'Bank Transfer',
 })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 >
 <option value="M-Pesa Paybill / Till">M-Pesa Paybill / Till</option>
 <option value="Bank Transfer">Bank Transfer</option>
 </select>
 </label>

 <label className="block sm:col-span-2">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Payout Account</span>
 <input
 type="text"
 value={kycForm.payoutAccount}
 onChange={(e) =>
 setKycForm({ ...kycForm, payoutAccount: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>
 </div>
 </div>

 {/* Shop Terms & Conditions */}
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-4">
 <h3 className="font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Shop Terms & Conditions
 </h3>

 <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Deposit & Payment Terms
 </span>
 <textarea
 rows={2}
 value={termsForm.paymentTerms}
 onChange={(e) =>
 setTermsForm({ ...termsForm, paymentTerms: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Cancellation & Rescheduling Policy
 </span>
 <textarea
 rows={2}
 value={termsForm.cancellationPolicy}
 onChange={(e) =>
 setTermsForm({
 ...termsForm,
 cancellationPolicy: e.target.value,
 })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Damage & Loss Policy</span>
 <textarea
 rows={2}
 value={termsForm.damagePolicy}
 onChange={(e) =>
 setTermsForm({ ...termsForm, damagePolicy: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Annual / Multi-Day Rate Policy
 </span>
 <textarea
 rows={2}
 value={termsForm.annualRatePolicy}
 onChange={(e) =>
 setTermsForm({ ...termsForm, annualRatePolicy: e.target.value })
 }
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>

 <div className="flex items-center justify-between gap-4 border-t border-[#DCD3C6] dark:border-[#37332E] pt-4">
 {!canEditShopKyc ? (
 <span className="text-xs text-[#991B1B]">
 {activeMember.name} does not have Shop Profile & KYC edit permission.
 </span>
 ) : (
 <span />
 )}
 <button
 type="submit"
 disabled={!canEditShopKyc}
 className="rounded-md bg-[#1E3A5F] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 Save Shop, KYC & Terms
 </button>
 </div>
 </div>
 </form>
 )}

 </div>
 </div>
 );
};
