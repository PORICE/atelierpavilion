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
 Moon,
 Package,
 PanelLeftClose,
 PanelLeftOpen,
 Pencil,
 Plus,
 Printer,
 Search,
 Send,
 ShieldCheck,
 Store,
 Sun,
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
 calculateRentalDays,
 calculateSellerQuoteTotals,
 formatCurrency,
 formatDateShort,
 getEffectiveUnitRate,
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
 estimate_requested: { text: 'New Request', tone: 'text-sky-700 dark:text-sky-400' },
 quote_ready: { text: 'Quote Sent', tone: 'text-[#1E3A5F]' },
 revision_requested: { text: 'Revision Requested', tone: 'text-indigo-700 dark:text-indigo-400' },
 accepted: { text: 'Confirmed', tone: 'text-emerald-700 dark:text-emerald-400' },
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
 bulkUpdateProductsStatus,
 bulkDeleteProducts,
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
 theme,
 toggleTheme,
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

 const [rfqSearchQuery, setRfqSearchQuery] = useState('');
 const [rfqStatusFilter, setRfqStatusFilter] = useState<'all' | QuoteRequest['status']>('all');

 const rfqStatusCounts = useMemo(() => {
 const counts: Record<'all' | QuoteRequest['status'], number> = {
 all: vendorQuotes.length,
 estimate_requested: 0,
 quote_ready: 0,
 revision_requested: 0,
 accepted: 0,
 declined: 0,
 };
 for (const q of vendorQuotes) {
 counts[q.status] = (counts[q.status] ?? 0) + 1;
 }
 return counts;
 }, [vendorQuotes]);

 const filteredVendorQuotes = useMemo(() => {
 const query = rfqSearchQuery.trim().toLowerCase();
 return vendorQuotes.filter((q) => {
 if (rfqStatusFilter !== 'all' && q.status !== rfqStatusFilter) return false;
 if (!query) return true;
 const unlocked = q.isUnlockedBySeller !== false;
 const haystack = [
 q.id,
 q.eventContext.eventName,
 q.eventContext.venueAddress,
 ...(unlocked ? [q.renterName, q.renterEmail] : []),
 ]
 .join(' ')
 .toLowerCase();
 return haystack.includes(query);
 });
 }, [vendorQuotes, rfqStatusFilter, rfqSearchQuery]);

 const [inventorySearchQuery, setInventorySearchQuery] = useState('');
 const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState<string>('all');
 const [inventoryStatusFilter, setInventoryStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
 const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
 const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
 const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

 useEffect(() => {
 setSelectedProductIds([]);
 setConfirmBulkDelete(false);
 }, [activeVendor.id]);

 useEffect(() => {
 const validIds = new Set(vendorProducts.map((p) => p.id));
 setSelectedProductIds((prev) => {
 const next = prev.filter((id) => validIds.has(id));
 return next.length === prev.length ? prev : next;
 });
 }, [vendorProducts]);

 useEffect(() => {
 setConfirmBulkDelete(false);
 }, [selectedProductIds.length]);

 const filteredVendorProducts = useMemo(() => {
 const query = inventorySearchQuery.trim().toLowerCase();
 return vendorProducts.filter((product) => {
 if (inventoryStatusFilter === 'published' && !product.isActive) return false;
 if (inventoryStatusFilter === 'draft' && product.isActive) return false;
 if (inventoryCategoryFilter !== 'all' && product.category !== inventoryCategoryFilter) {
 return false;
 }
 if (!query) return true;
 return (
 product.name.toLowerCase().includes(query) ||
 product.category.toLowerCase().includes(query) ||
 (product.material ?? '').toLowerCase().includes(query)
 );
 });
 }, [vendorProducts, inventorySearchQuery, inventoryCategoryFilter, inventoryStatusFilter]);

 const selectedProductSet = useMemo(
 () => new Set(selectedProductIds),
 [selectedProductIds]
 );

 const allFilteredSelected =
 filteredVendorProducts.length > 0 &&
 filteredVendorProducts.every((p) => selectedProductSet.has(p.id));

 const selectedStatusSummary = useMemo(() => {
 let published = 0;
 let draft = 0;
 for (const p of vendorProducts) {
 if (!selectedProductSet.has(p.id)) continue;
 if (p.isActive) published += 1;
 else draft += 1;
 }
 return { published, draft };
 }, [vendorProducts, selectedProductSet]);

 const toggleProductSelected = (productId: string) => {
 setSelectedProductIds((prev) =>
 prev.includes(productId)
 ? prev.filter((id) => id !== productId)
 : [...prev, productId]
 );
 };

 const toggleSelectAllFiltered = () => {
 const filteredIds = filteredVendorProducts.map((p) => p.id);
 if (allFilteredSelected) {
 const filteredSet = new Set(filteredIds);
 setSelectedProductIds((prev) => prev.filter((id) => !filteredSet.has(id)));
 } else {
 setSelectedProductIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
 }
 };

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
 const [estimatedMonthlyRfqs, setEstimatedMonthlyRfqs] = useState<number>(12);
 const [customTopUpKes, setCustomTopUpKes] = useState<number>(3000);
 const [ledgerTypeFilter, setLedgerTypeFilter] = useState<
 'all' | 'wallet_topup' | 'rfq_unlock' | 'subscriptions'
 >('all');
 const [ledgerSearchQuery, setLedgerSearchQuery] = useState<string>('');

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

 const resetShopSettings = () => {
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
 };

 const shopSettingsDirty = useMemo(() => {
 if (shopName !== activeVendor.name) return true;
 if (shopLogoDataUrl !== activeVendor.logoDataUrl) return true;
 if (shopCity !== activeVendor.city) return true;
 if (shopSpecialty !== activeVendor.specialty) return true;
 if (shopEmail !== activeVendor.contactEmail) return true;
 if (shopPhone !== activeVendor.phone) return true;
 if (shopDeliveryFee !== activeVendor.defaultDeliveryFee) return true;
 if (shopTaxRate !== activeVendor.defaultTaxRate) return true;
 if (shopValidityDays !== activeVendor.quoteValidityDays) return true;
 if (JSON.stringify(kycForm) !== JSON.stringify(activeVendor.kycDetails)) {
 return true;
 }
 if (JSON.stringify(termsForm) !== JSON.stringify(activeVendor.shopTerms)) {
 return true;
 }
 return false;
 }, [
 shopName,
 shopLogoDataUrl,
 shopCity,
 shopSpecialty,
 shopEmail,
 shopPhone,
 shopDeliveryFee,
 shopTaxRate,
 shopValidityDays,
 kycForm,
 termsForm,
 activeVendor,
 ]);

 const handleAttachKycDocuments = (e: React.ChangeEvent<HTMLInputElement>) => {
 const files = e.target.files;
 if (!files || files.length === 0) return;
 const newNames = Array.from(files).map((f) => f.name);
 setKycForm((prev) => ({
 ...prev,
 documentNames: Array.from(new Set([...prev.documentNames, ...newNames])),
 }));
 e.target.value = '';
 };

 const removeKycDocument = (docName: string) => {
 setKycForm((prev) => ({
 ...prev,
 documentNames: prev.documentNames.filter((d) => d !== docName),
 }));
 };

 const applyStandardNairobiTerms = () => {
 setTermsForm({
 paymentTerms:
 '50% commitment deposit upon quote approval to lock inventory; remaining 50% due 48 hours prior to dispatch via M-Pesa Paybill or EFT.',
 cancellationPolicy:
 'Full deposit refund for cancellations 14+ days before setup; 50% credit toward a rescheduled date within 90 days for 7–13 day notices.',
 damagePolicy:
 'Client assumes responsibility for equipment from delivery sign-off until collection. Minor wear is covered by the damage waiver; structural loss is billed at replacement cost.',
 annualRatePolicy:
 'Multi-day bookings qualify for 3-day weekend and 7-day weekly package tiers. Corporate retainers and quarterly series receive 10–15% standing volume pricing.',
 });
 };

 const kycChecklist = useMemo(
 () => [
 {
 id: 'cr12',
 label: 'Legal Entity & CR12',
 ok: Boolean(kycForm.legalName.trim() && kycForm.registrationNumber.trim()),
 },
 {
 id: 'kra',
 label: 'KRA PIN',
 ok: Boolean(kycForm.kraPin.trim()),
 },
 {
 id: 'permit',
 label: 'County Permit',
 ok: Boolean(kycForm.countyPermitNumber.trim()),
 },
 {
 id: 'director',
 label: 'Director ID',
 ok: Boolean(kycForm.directorName.trim() && kycForm.directorNationalId.trim()),
 },
 {
 id: 'payout',
 label: 'Payout Account',
 ok: Boolean(kycForm.payoutAccount.trim()),
 },
 {
 id: 'docs',
 label: `${kycForm.documentNames.length} Supporting Doc${kycForm.documentNames.length === 1 ? '' : 's'}`,
 ok: kycForm.documentNames.length > 0,
 },
 ],
 [kycForm]
 );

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

 const addDraftLineItem = (productId: string) => {
 const prod = vendorProducts.find((p) => p.id === productId);
 if (!prod || !activeBuilderQuote) return;
 if (draftItems.some((item) => item.productId === prod.id)) return;
 const rentalDays =
 draftItems[0]?.days ??
 calculateRentalDays(
 activeBuilderQuote.eventContext.startDate,
 activeBuilderQuote.eventContext.endDate
 );
 const unitRate = getEffectiveUnitRate(prod, rentalDays);
 setDraftItems((prev) => [
 ...prev,
 {
 productId: prod.id,
 productName: prod.name,
 category: prod.category,
 quantity: Math.max(1, prod.minOrderQty || 1),
 days: rentalDays,
 catalogRate: unitRate,
 quotedRate: unitRate,
 discountAmount: 0,
 },
 ]);
 };

 const removeDraftLineItem = (productId: string) => {
 setDraftItems((prev) => prev.filter((item) => item.productId !== productId));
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
 <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-[#09090B]">
 {/* Seller Sidebar */}
 <aside
 className={`no-print sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-r border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111114]/95 backdrop-blur-xl transition-[width] duration-200 lg:flex ${
 sidebarCollapsed ? 'w-[72px]' : 'w-[250px]'
 }`}
 >
 {/* Sidebar Header & Shop Profile */}
 <div className={`p-3 border-b border-slate-200 dark:border-zinc-800 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'}`}>
 {!sidebarCollapsed && (
 <div className="flex items-center gap-2.5 min-w-0">
 {activeVendor.logoDataUrl ? (
 <img
 src={activeVendor.logoDataUrl}
 alt={`${activeVendor.name} logo`}
 referrerPolicy="no-referrer"
 className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] object-contain p-0.5 shadow-xs"
 />
 ) : (
 <div className="h-8 w-8 shrink-0 rounded-lg bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 flex items-center justify-center font-serif text-sm font-semibold shadow-xs">
 {activeVendor.name.charAt(0)}
 </div>
 )}
 <div className="min-w-0">
 <p className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
 {activeVendor.name}
 </p>
 <p className="truncate text-[10px] text-slate-500 dark:text-zinc-400">
 {activeVendor.kycStatus === 'verified' ? 'Verified' : 'Pending KYC'} · {activePlan.name}
 </p>
 </div>
 </div>
 )}
 <button
 type="button"
 onClick={() => setSidebarCollapsed((v) => !v)}
 aria-label={sidebarCollapsed ? 'Expand seller navigation' : 'Collapse seller navigation'}
 aria-expanded={!sidebarCollapsed}
 aria-controls="seller-studio-nav"
 title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
 className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-[#F2EEE7] cursor-pointer transition-colors"
 >
 {sidebarCollapsed
 ? <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
 : <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />}
 </button>
 </div>

 {/* Shop & Operator Switcher */}
 {!sidebarCollapsed && (
 <div className="px-3 py-3 space-y-2.5 border-b border-slate-200 dark:border-zinc-800">
 <div>
 <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 dark:text-zinc-400 block mb-1">
 Rental House
 </label>
 <div className="relative">
 <select
 aria-label="Active shop"
 value={activeVendor.id}
 onChange={(e) => {
 setActiveVendorId(e.target.value);
 setSelectedQuoteId(null);
 }}
 className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900 px-2.5 py-1.5 pr-7 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-[#1E3A5F] dark:focus:border-sky-400 cursor-pointer appearance-none truncate transition-colors"
 >
 {vendors.map((v) => (
 <option key={v.id} value={v.id}>{v.name}</option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
 </div>
 </div>
 <div>
 <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 dark:text-zinc-400 block mb-1">
 Active Operator
 </label>
 <div className="relative">
 <select
 aria-label="Active operator"
 value={activeMember.id}
 onChange={(e) => setActiveTeamMember(activeVendor.id, e.target.value)}
 className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900 px-2.5 py-1.5 pr-7 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-[#1E3A5F] dark:focus:border-sky-400 cursor-pointer appearance-none truncate transition-colors"
 >
 {teamMembers.map((m) => (
 <option key={m.id} value={m.id}>{m.name} ({ROLE_PRESET_INFO[m.rolePreset]?.label ?? m.rolePreset})</option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
 </div>
 </div>
 </div>
 )}

 {/* Navigation Items */}
 <nav id="seller-studio-nav" aria-label="Seller Studio sections" className="mt-3 flex flex-1 flex-col gap-1 overflow-y-auto px-2.5 scrollbar-none">
 {sellerNavItems.map(({ id, label, Icon }) => {
 const active = sellerTab === id;
 const badge =
 id === 'requests' && vendorQuotes.filter(q => q.status === 'estimate_requested').length > 0
 ? vendorQuotes.filter(q => q.status === 'estimate_requested').length
 : id === 'alerts' && activeVendorAlertCount > 0
 ? activeVendorAlertCount
 : id === 'dispatches' && vendorDispatches.filter((d) => d.status !== 'returned').length > 0
 ? vendorDispatches.filter((d) => d.status !== 'returned').length
 : null;
 return (
 <button
 key={id}
 type="button"
 onClick={() => setSellerTab(id as any)}
 title={sidebarCollapsed ? label : undefined}
 aria-label={sidebarCollapsed ? label : undefined}
 aria-current={active ? 'page' : undefined}
 className={`flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
 active
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
 : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-[#F2EEE7]'
 } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
 >
 <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
 {!sidebarCollapsed && (
 <>
 <span className="truncate flex-1 text-left">{label}</span>
 {badge !== null && (
 <span className={`ml-auto rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${
 active
 ? 'bg-white/20 text-white dark:bg-black/20 dark:text-zinc-950'
 : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
 }`}>
 {badge}
 </span>
 )}
 </>
 )}
 </button>
 );
 })}
 </nav>

 {/* Footer Controls: Dim Mode Toggle & Back to Storefront */}
 <div className="border-t border-slate-200 dark:border-zinc-800 p-2.5 space-y-1">
 <button
 type="button"
 onClick={(e) => toggleTheme(e)}
 title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dim mode'}
 aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dim mode'}
 className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors ${
 sidebarCollapsed ? 'justify-center px-0' : ''
 }`}
 >
 <span className="flex items-center gap-3 min-w-0">
 {theme === 'dark' ? (
 <Sun className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
 ) : (
 <Moon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
 )}
 {!sidebarCollapsed && <span className="truncate">Dim Mode</span>}
 </span>
 {!sidebarCollapsed && (
 <span
 aria-hidden="true"
 className={`inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors ${
 theme === 'dark' ? 'bg-sky-500' : 'bg-slate-300'
 }`}
 >
 <span
 className={`h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
 theme === 'dark' ? 'translate-x-3' : 'translate-x-0'
 }`}
 />
 </span>
 )}
 </button>
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 title={sidebarCollapsed ? 'Back to site' : undefined}
 aria-label="Back to site"
 className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors ${
 sidebarCollapsed ? 'justify-center px-0' : ''
 }`}
 >
 <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
 {!sidebarCollapsed && <span className="truncate font-semibold">Back to Storefront</span>}
 </button>
 </div>
 </aside>

 {/* Main content */}
 <div className="min-w-0 flex-1 px-5 py-8 lg:px-10 bg-[#F8FAFC] dark:bg-[#09090B]">
 {/* Page heading */}
 <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 pb-5">
 <div>
 <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#1E3A5F] dark:text-sky-400 mb-1">
 <span>Seller Studio</span>
 <span>•</span>
 <span className="truncate max-w-[200px]">{activeVendor.name}</span>
 </div>
 <h1 className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 dark:text-zinc-100">
 {currentSection?.label}
 </h1>
 </div>
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-800 bg-white/80 dark:bg-[#18181B] px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 dark:hover:border-zinc-600 cursor-pointer lg:hidden"
 >
 <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
 Back to site
 </button>
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-800 bg-white/80 dark:bg-[#18181B] px-3.5 text-xs font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-[#F2EEE7] hover:border-slate-400 dark:hover:border-zinc-600 cursor-pointer transition-colors"
 >
 <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
 Storefront
 </button>
 {canManageInventory && (
 <button
 type="button"
 onClick={() => openProductEditor(null)}
 className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 px-4 text-xs font-medium hover:bg-black dark:hover:bg-white transition-all cursor-pointer shadow-xs"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 Add Product
 </button>
 )}
 <button
 type="button"
 onClick={(e) => toggleTheme(e)}
 aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dim mode'}
 title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dim mode'}
 className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] text-slate-700 dark:text-zinc-200 hover:border-slate-400 cursor-pointer transition-colors"
 >
 {theme === 'dark' ? (
 <Sun className="h-4 w-4 text-sky-400" aria-hidden="true" />
 ) : (
 <Moon className="h-4 w-4" aria-hidden="true" />
 )}
 </button>
 <div className="relative" ref={actionsRef}>
 <button
 type="button"
 onClick={() => setActionsOpen((v) => !v)}
 aria-haspopup="menu"
 aria-expanded={actionsOpen}
 className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-800 bg-white/80 dark:bg-[#18181B] px-3 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 dark:hover:border-zinc-600 cursor-pointer"
 >
 Actions
 <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 {actionsOpen && (
 <div
 role="menu"
 className="absolute right-0 top-full z-30 mt-1 w-48 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-1.5 shadow-lg"
 >
 <button
 type="button"
 role="menuitem"
 disabled={!canManageInventory}
 onClick={() => { setActionsOpen(false); openProductEditor(null); }}
 className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-900 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
 >
 <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
 Add product
 </button>
 <button
 type="button"
 role="menuitem"
 onClick={() => { setActionsOpen(false); setActiveView('catalog'); }}
 className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-900 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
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
 <div className="relative min-w-0 flex-1">
 <select
 aria-label="Active shop"
 value={activeVendor.id}
 onChange={(e) => { setActiveVendorId(e.target.value); setSelectedQuoteId(null); }}
 className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-3 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none appearance-none"
 >
 {vendors.map((v) => (<option key={v.id} value={v.id}>{v.name}</option>))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
 </div>
 <div className="relative min-w-0 flex-1">
 <select
 aria-label="Active operator"
 value={activeMember.id}
 onChange={(e) => setActiveTeamMember(activeVendor.id, e.target.value)}
 className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-3 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none appearance-none"
 >
 {teamMembers.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
 </div>
 </div>

 {/* Pending KYC Warning Banner */}
 {activeVendor.kycStatus === 'pending' && (
 <div className="no-print mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
 <div className="text-xs text-slate-900 dark:text-zinc-100">
 <p className="font-semibold text-[#1E3A5F] dark:text-sky-400">
 KYC Verification Pending for {activeVendor.name}
 </p>
 <p className="mt-0.5 text-slate-600 dark:text-zinc-400">
 You can save product drafts and edit terms now. Public catalog publishing
 and RFQ unlocking activate once KYC is verified.
 </p>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <button
 type="button"
 onClick={() => setSellerTab('shop_kyc')}
 className="rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-zinc-100 cursor-pointer"
 >
 Review KYC
 </button>
 <button
 type="button"
 disabled={!canEditShopKyc}
 onClick={() => approveDemoKyc(activeVendor.id)}
 className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 dark:bg-zinc-100 px-3.5 py-1.5 text-xs font-medium text-white dark:text-zinc-950 hover:bg-black dark:hover:bg-white disabled:opacity-50 cursor-pointer shadow-xs"
 >
 <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Approve Demo KYC
 </button>
 </div>
 </div>
 )}

 {/* Mobile Sub-Navigation Pill Strip */}
 <div className="lg:hidden no-print mb-6 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none" role="tablist" aria-label="Seller Studio sections">
 {sellerNavItems.map(({ id, label, Icon }) => {
 const active = sellerTab === id;
 const badge =
 id === 'requests' && vendorQuotes.filter(q => q.status === 'estimate_requested').length > 0
 ? vendorQuotes.filter(q => q.status === 'estimate_requested').length
 : id === 'alerts' && activeVendorAlertCount > 0
 ? activeVendorAlertCount
 : id === 'dispatches' && vendorDispatches.filter((d) => d.status !== 'returned').length > 0
 ? vendorDispatches.filter((d) => d.status !== 'returned').length
 : null;
 return (
 <button
 key={id}
 type="button"
 role="tab"
 aria-selected={active}
 onClick={() => setSellerTab(id as any)}
 className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
 : 'border border-slate-200 dark:border-zinc-800 bg-white/80 dark:bg-[#18181B] text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-[#F2EEE7]'
 }`}
 >
 <Icon className="h-3.5 w-3.5" aria-hidden="true" />
 <span>{label}</span>
 {badge !== null && (
 <span className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold ${
 active ? 'bg-white/20 text-white dark:bg-black/20 dark:text-zinc-950' : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
 }`}>
 {badge}
 </span>
 )}
 </button>
 );
 })}
 </div>
 {/* TAB 0: DASHBOARD ANALYTICS */}
 {sellerTab === 'dashboard' && (
 <section className="mt-6 space-y-6">
 {/* Onboarding progress */}
 {!onboardingDismissed && (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 sm:p-5 backdrop-blur-xs shadow-xs">
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => setOnboardingExpanded((v) => !v)}
 aria-expanded={onboardingExpanded}
 className="flex flex-1 items-center gap-2 text-left cursor-pointer"
 >
 <span className="font-editorial text-lg font-semibold text-slate-900 dark:text-zinc-100">
 Getting started
 </span>
 <span className="font-mono text-[11px] font-medium text-slate-600 dark:text-zinc-400 tabular-nums">
 {[
 !!activeVendor,
 activeVendor?.kycStatus === 'verified',
 vendorProducts.length > 0,
 !!activeVendor?.quoteTemplateId,
 vendorDispatches.length > 0,
 ].filter(Boolean).length} of 5 done
 </span>
 <ChevronDown
 className={`h-3.5 w-3.5 text-slate-500 dark:text-zinc-400 transition-transform ${onboardingExpanded ? 'rotate-180' : ''}`}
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
 className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </div>
 <div className="mt-3 h-1 rounded-full bg-slate-200 dark:bg-zinc-800">
 <div
 className="h-full rounded-full bg-[#1E3A5F] dark:bg-sky-400 transition-all"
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
 ? 'bg-[#1E3A5F] text-white dark:bg-sky-500 dark:text-zinc-950'
 : 'border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400'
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
 ? 'text-slate-600 dark:text-zinc-400 line-through'
 : 'text-slate-900 dark:text-zinc-100'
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
 {/* Card 1: Total Earnings */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 backdrop-blur-xs shadow-xs hover:shadow-md transition-shadow">
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
 Total Earnings
 </p>
 <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-[#1E3A5F] dark:text-sky-400">
 <CreditCard className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <p className="mt-2 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(studioStats.confirmedRevenue)}
 </p>
 <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
 <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-[#1E3A5F] dark:text-sky-400">
 {studioStats.acceptedCount} confirmed
 </span>
 <span className="truncate">· {formatCurrency(studioStats.quotedPipelineKes)} pending</span>
 </div>
 </div>

 {/* Card 2: Pending RFQs */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 backdrop-blur-xs shadow-xs hover:shadow-md transition-shadow">
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
 Pending RFQs
 </p>
 <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
 studioStats.pending > 0
 ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
 : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400'
 }`}>
 <Inbox className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <p className="mt-2 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-slate-900 dark:text-zinc-100 tabular-nums">
 {studioStats.pending}
 </p>
 <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
 {studioStats.lockedPending > 0 ? (
 <span className="inline-flex items-center rounded-full bg-sky-500/10 dark:bg-sky-500/20 px-2 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300">
 {studioStats.lockedPending} locked · {formatCurrency(activePlan.rfqUnlockFeeKes)} fee
 </span>
 ) : (
 <span className="truncate">{vendorQuotes.length} total received</span>
 )}
 </div>
 </div>

 {/* Card 3: Active Listings */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 backdrop-blur-xs shadow-xs hover:shadow-md transition-shadow">
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
 Catalog Inventory
 </p>
 <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-500 dark:text-zinc-400">
 <Package className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <div className="mt-2 flex items-baseline gap-1.5">
 <p className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-slate-900 dark:text-zinc-100 tabular-nums">
 {studioStats.activeSkus}
 </p>
 <span className="text-xs text-slate-500 dark:text-zinc-400">
 / {activePlan.maxActiveProducts ?? '∞'} cap
 </span>
 </div>
 <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
 <span className="truncate">{studioStats.totalStockUnits.toLocaleString('en-KE')} items on shelf</span>
 </div>
 </div>

 {/* Card 4: Wallet Balance */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 backdrop-blur-xs shadow-xs hover:shadow-md transition-shadow">
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
 Ata Wallet
 </p>
 <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-[#1E3A5F] dark:text-sky-400">
 <ShieldCheck className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <p className="mt-2 font-serif text-2xl sm:text-3xl font-medium tracking-tight text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(activeVendor.walletBalance)}
 </p>
 <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
 <span className="truncate">
 Covers {activePlan.rfqUnlockFeeKes > 0 ? Math.floor(activeVendor.walletBalance / activePlan.rfqUnlockFeeKes) : 0} unlocks ({activePlan.name})
 </span>
 </div>
 </div>
 </div>

 {/* 2-Column Analytical & Operational Grid */}
 <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
 {/* Left: Revenue Pipeline & Actionable RFQ Queue */}
 <div className="space-y-6 lg:col-span-7">
 {/* Revenue & Quotation Pipeline */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs backdrop-blur-xs">
 <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 pb-4">
 <div>
 <h2 className="font-serif text-xl sm:text-2xl font-medium text-slate-900 dark:text-zinc-100">
 Revenue & Quotation Pipeline
 </h2>
 <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
 Total pipeline: <span className="font-semibold text-slate-900 dark:text-zinc-100">{formatCurrency(studioStats.confirmedRevenue + studioStats.quotedPipelineKes + studioStats.incomingBaselineKes)}</span>
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('requests')}
 className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline cursor-pointer"
 >
 <span>Manage RFQs</span>
 <ArrowUpRight className="h-3.5 w-3.5" />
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
 dotClass: 'bg-slate-900 dark:bg-zinc-100',
 barClass: 'bg-slate-900 dark:bg-zinc-100',
 },
 {
 label: 'Issued Quotes Awaiting Client',
 count: studioStats.ready,
 amount: studioStats.quotedPipelineKes,
 dotClass: 'bg-[#1E3A5F] dark:bg-sky-400',
 barClass: 'bg-[#1E3A5F] dark:bg-sky-400',
 },
 {
 label: 'Open RFQ Baseline',
 count: studioStats.pending,
 amount: studioStats.incomingBaselineKes,
 dotClass: 'bg-sky-500 dark:bg-sky-400',
 barClass: 'bg-sky-500 dark:bg-sky-400',
 },
 ];
 return (
 <div className="mt-5 space-y-4">
 {/* Segmented multi-colored pipeline bar */}
 <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800 flex gap-0.5 p-0.5">
 {stages.map((stage) => {
 const pct = (stage.amount / totalPipeline) * 100;
 if (stage.amount <= 0) return null;
 return (
 <div
 key={stage.label}
 title={`${stage.label}: ${formatCurrency(stage.amount)} (${Math.round(pct)}%)`}
 className={`h-full rounded-full transition-all duration-300 ${stage.barClass}`}
 style={{ width: `${Math.max(3, pct)}%` }}
 />
 );
 })}
 </div>

 {/* Stage details cards */}
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
 {stages.map((stage) => {
 const pct = Math.round((stage.amount / totalPipeline) * 100);
 return (
 <div key={stage.label} className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#111114] p-3">
 <div className="flex items-center gap-1.5 mb-1.5">
 <span className={`h-2 w-2 rounded-full ${stage.dotClass}`} />
 <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
 {stage.label}
 </span>
 </div>
 <p className="font-serif text-lg font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(stage.amount)}
 </p>
 <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
 {stage.count} {stage.count === 1 ? 'order' : 'orders'} · {pct}% of pipeline
 </p>
 </div>
 );
 })}
 </div>
 </div>
 );
 })()}
 </div>
 {/* Recent RFQs & Bookings Table */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden shadow-xs">
 <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#141417] px-5 py-3.5">
 <h2 className="text-xs font-semibold tracking-wide text-[#1E3A5F] dark:text-sky-400">
 Recent RFQs & Confirmed Bookings
 </h2>
 <button
 type="button"
 onClick={() => setSellerTab('requests')}
 className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline cursor-pointer"
 >
 Manage All ({vendorQuotes.length})
 </button>
 </div>

 {vendorQuotes.length === 0 ? (
 <div className="p-8 text-center">
 <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
 No quote requests received yet
 </p>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 Verify your shop KYC and publish listings so event planners can
 request quotes from {activeVendor.name}.
 </p>
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Recent vendor quotes</caption>
 <thead>
 <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400">
 <th scope="col" className="py-2.5 px-5 font-medium">Event</th>
 <th scope="col" className="py-2.5 px-3 font-medium">Status</th>
 <th scope="col" className="py-2.5 px-3 text-right font-medium">
 Value (KES)
 </th>
 <th scope="col" className="py-2.5 px-5 text-right font-medium">Next</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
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
 <tr key={q.id} className="hover:bg-slate-50 dark:bg-zinc-800/50">
 <td className="py-3 px-5">
 <p className="font-medium text-slate-900 dark:text-zinc-100">
 {q.eventContext.eventName}
 </p>
 <p className="text-[11px] text-slate-600 dark:text-zinc-400 tabular-nums">
 {q.id} · {formatDateShort(q.eventContext.startDate)}
 </p>
 </td>
 <td className="py-3 px-3">
 <span className={`font-semibold ${statusMeta.tone}`}>
 {statusMeta.text}
 </span>
 </td>
 <td className="py-3 px-3 text-right font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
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
 className="font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline whitespace-nowrap cursor-pointer"
 >
 Open Builder
 </button>
 ) : (
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(q.id)}
 className="font-medium text-[#1E3A5F] dark:text-sky-400 hover:text-[#1E3A5F] disabled:opacity-45 whitespace-nowrap cursor-pointer"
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
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs">
 <div className="flex items-baseline justify-between gap-3">
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 Inventory by Category
 </h2>
 <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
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
 <div className="mt-5 border-t border-slate-200 dark:border-zinc-800 pt-5 text-center">
 <p className="text-xs text-slate-600 dark:text-zinc-400">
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
 <dl className="mt-4 divide-y divide-slate-200 dark:divide-zinc-800 text-xs">
 {categoryBreakdown.map((row) => (
 <div
 key={row.category}
 className="flex items-center justify-between gap-3 py-2.5"
 >
 <div>
 <dt className="font-medium text-slate-900 dark:text-zinc-100">{row.category}</dt>
 <dd className="text-[11px] text-slate-600 dark:text-zinc-400 tabular-nums">
 {row.activeCount}{' '}
 {row.activeCount === 1 ? 'listing' : 'listings'} ·{' '}
 {row.totalUnits.toLocaleString('en-KE')} units
 </dd>
 </div>
 <span className="font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 Avg {formatCurrency(Math.round(row.rateSum / row.activeCount))}/d
 </span>
 </div>
 ))}
 </dl>
 )}
 </div>

 {/* Upcoming Setups & Active Dispatches */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <div className="flex items-baseline justify-between gap-3">
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 Upcoming Setups & Collections
 </h2>
 <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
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
 <p className="text-xs text-slate-600 dark:text-zinc-400">
 No active rental dispatches yet. Accepted quotes or manual
 bookings appear here automatically.
 </p>
 ) : (
 <div className="divide-y divide-slate-200 dark:divide-zinc-800 text-xs">
 {vendorDispatches
 .filter((d) => d.status !== 'returned')
 .slice(0, 4)
 .map((d) => (
 <div
 key={d.id}
 className="flex items-start justify-between gap-3 py-2.5"
 >
 <div className="min-w-0">
 <p className="font-medium text-slate-900 dark:text-zinc-100 truncate">
 {d.eventName}
 </p>
 <p className="text-[11px] text-slate-600 dark:text-zinc-400 tabular-nums">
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
 className="rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/80 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] cursor-pointer"
 >
 Manage Dispatches
 </button>
 <button
 type="button"
 onClick={() => openVendorProfile(activeVendor.id)}
 className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/80 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] cursor-pointer"
 >
 <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
 View Storefront
 </button>
 </div>
 </div>

 {/* Storefront Operations & Quick Links */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 Storefront & Account Controls
 </h2>

 <dl className="divide-y divide-slate-200 dark:divide-zinc-800 text-xs">
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-slate-600 dark:text-zinc-400">KYC Verification</dt>
 <dd
 className={`font-semibold ${
 activeVendor.kycStatus === 'verified'
 ? 'text-[#1E3A5F]'
 : 'text-[#1E3A5F] dark:text-sky-400'
 }`}
 >
 {activeVendor.kycStatus === 'verified'
 ? 'Verified Partner'
 : 'Pending Review'}
 </dd>
 </div>
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-slate-600 dark:text-zinc-400">Monthly Listing Plan</dt>
 <dd className="font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 {activePlan.name} ({formatCurrency(activePlan.monthlyPriceKes)}/mo)
 </dd>
 </div>
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-slate-600 dark:text-zinc-400">Active Operator</dt>
 <dd className="font-medium text-slate-900 dark:text-zinc-100">
 {activeMember.name} · {ROLE_PRESET_INFO[activeMember.rolePreset].label}
 </dd>
 </div>
 </dl>

 <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
 <button
 type="button"
 onClick={() => setSellerTab('team')}
 className="rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/80 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] cursor-pointer"
 >
 Team & Permissions
 </button>
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className="rounded-md border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/80 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] cursor-pointer"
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
 <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-5 py-3.5 text-xs text-slate-600 dark:text-zinc-400">
 <strong className="text-slate-900 dark:text-zinc-100">{activeMember.name}</strong> has
 view-only RFQ access. Unlocking RFQs and approving or sending final
 quotations requires the{' '}
 <strong className="text-slate-900 dark:text-zinc-100">Approve & Send Quotes</strong>{' '}
 capability.
 </div>
 )}

 {vendorQuotes.length > 0 && (
 <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
 <div
 role="tablist"
 aria-label="Filter quote requests by status"
 className="flex flex-wrap items-center gap-1.5"
 >
 {(
 [
 { id: 'all', label: 'All' },
 { id: 'estimate_requested', label: 'New Requests' },
 { id: 'quote_ready', label: 'Quote Sent' },
 ...(rfqStatusCounts.revision_requested > 0
 ? [{ id: 'revision_requested' as const, label: 'Revisions' }]
 : []),
 { id: 'accepted', label: 'Confirmed' },
 ...(rfqStatusCounts.declined > 0
 ? [{ id: 'declined' as const, label: 'Declined' }]
 : []),
 ] as const
 ).map((tab) => {
 const active = rfqStatusFilter === tab.id;
 const count = rfqStatusCounts[tab.id];
 return (
 <button
 key={tab.id}
 type="button"
 role="tab"
 aria-selected={active}
 onClick={() => setRfqStatusFilter(tab.id)}
 className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
 active
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
 : 'border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700 hover:text-slate-900 dark:hover:text-zinc-100'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/75 dark:text-zinc-950/75' : 'text-slate-400 dark:text-zinc-500'
 }`}
 >
 {count}
 </span>
 </button>
 );
 })}
 </div>

 <div className="flex items-center gap-2">
 <div className="relative flex-1 sm:w-64 sm:flex-initial">
 <Search
 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500"
 aria-hidden="true"
 />
 <input
 type="text"
 value={rfqSearchQuery}
 onChange={(e) => setRfqSearchQuery(e.target.value)}
 placeholder="Search event, client, or ID..."
 aria-label="Search quote requests"
 className="h-9 w-full rounded-full border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 pl-8 pr-8 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 {rfqSearchQuery && (
 <button
 type="button"
 aria-label="Clear quote search"
 onClick={() => setRfqSearchQuery('')}
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100 cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 <button
 type="button"
 onClick={handleDownloadOrders}
 className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-700 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors"
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 <span className="hidden sm:inline">Export CSV</span>
 </button>
 </div>
 </div>
 )}

 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden shadow-xs">
 {vendorQuotes.length === 0 ? (
 <div className="p-12 text-center">
 <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 No quote requests yet for {activeVendor.name}
 </h2>
 <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
 When planners submit their Quote Bag with your items, RFQs appear here
 ready to unlock and quote.
 </p>
 </div>
 ) : filteredVendorQuotes.length === 0 ? (
 <div className="p-12 text-center space-y-3">
 <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
 No quote requests match your current filter
 </p>
 <p className="text-xs text-slate-500 dark:text-zinc-400">
 Try clearing your search query or switching to All status tabs.
 </p>
 <button
 type="button"
 onClick={() => {
 setRfqStatusFilter('all');
 setRfqSearchQuery('');
 }}
 className="inline-flex items-center rounded-full border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-4 py-1.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer"
 >
 Clear filters
 </button>
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-sm">
 <caption className="sr-only">Vendor quote requests</caption>
 <thead>
 <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 text-xs font-medium text-slate-600 dark:text-zinc-400">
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
 <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
 {filteredVendorQuotes.map((q) => {
 const totals = calculateSellerQuoteTotals(
 q.lineItems,
 q.sellerQuote
 );
 const statusMeta = QUOTE_STATUS_LABEL[q.status];
 const unlocked = q.isUnlockedBySeller !== false;
 const statusPillClass =
 q.status === 'accepted'
 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
 : q.status === 'quote_ready'
 ? 'bg-[#1E3A5F]/10 text-[#1E3A5F] dark:bg-sky-500/15 dark:text-sky-300 border-[#1E3A5F]/20 dark:border-sky-400/20'
 : q.status === 'revision_requested'
 ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20'
 : q.status === 'declined'
 ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20'
 : 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20';
 return (
 <tr key={q.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
 <td className="py-3.5 px-5 font-mono text-xs font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 {q.id}
 </td>
 <td className="py-3.5 px-4">
 <p className="font-medium text-slate-900 dark:text-zinc-100">
 {q.eventContext.eventName}
 </p>
 <p className="text-xs text-slate-500 dark:text-zinc-400">
 {unlocked
 ? `${q.renterName} · ${q.renterEmail} · ${q.lineItems.length} items`
 : `${q.eventContext.venueAddress} · Contacts masked until unlocked`}
 </p>
 </td>
 <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-zinc-400 tabular-nums whitespace-nowrap">
 {formatDateShort(q.eventContext.startDate)}
 </td>
 <td className="py-3.5 px-4">
 <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${statusPillClass}`}>
 {statusMeta.text}
 </span>
 </td>
 <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
 {formatCurrency(q.estimateSummary.estimatedTotal)}
 </td>
 <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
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
 className="rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 py-1.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:border-sky-400 dark:hover:text-sky-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
 >
 {q.status === 'estimate_requested' ? 'Prepare Quote' : 'Open Quote'}
 </button>
 ) : (
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(q.id)}
 className="inline-flex items-center gap-1.5 rounded-full bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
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
 <section className="mt-6 space-y-5">
 {!activeBuilderQuote || !draftQuote ? (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-12 text-center shadow-xs">
 <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 Select or receive a quote request to prepare
 </h2>
 <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
 This shop has no incoming requests yet. Switch shops or submit items
 from the catalog to build a quotation.
 </p>
 </div>
 ) : activeBuilderQuote.isUnlockedBySeller === false ? (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-10 text-center max-w-xl mx-auto space-y-4 shadow-xs">
 <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-zinc-800 text-[#1E3A5F] dark:text-sky-400">
 <Lock className="h-5 w-5" aria-hidden="true" />
 </div>
 <p className="font-mono text-xs text-[#1E3A5F] dark:text-sky-400">{activeBuilderQuote.id}</p>
 <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 Unlock RFQ to Access Planner Contacts & Quote Builder
 </h2>
 <p className="text-sm text-slate-600 dark:text-zinc-400">
 {activeBuilderQuote.eventContext.eventName} ·{' '}
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} ·{' '}
 {activeBuilderQuote.eventContext.guestCount} guests · Baseline{' '}
 <span className="font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(activeBuilderQuote.estimateSummary.estimatedTotal)}
 </span>
 </p>
 {!canApproveQuotes && (
 <p className="rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/80 px-3.5 py-2.5 text-xs text-slate-600 dark:text-zinc-400">
 <strong className="text-slate-900 dark:text-zinc-100">{activeMember.name}</strong> does
 not have permission to unlock RFQs or approve quotes.
 </p>
 )}
 <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(activeBuilderQuote.id)}
 className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer transition-colors"
 >
 <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
 Unlock RFQ ({formatCurrency(activePlan.rfqUnlockFeeKes)})
 </button>
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/80 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer transition-colors"
 >
 Wallet: {formatCurrency(activeVendor.walletBalance)}
 </button>
 </div>
 </div>
 ) : (
 <>
 {(() => {
 const liveTotals = calculateSellerQuoteTotals(draftItems, draftQuote);
 const baseline = activeBuilderQuote.estimateSummary.estimatedTotal;
 const delta = liveTotals.finalTotal - baseline;
 const statusMeta = QUOTE_STATUS_LABEL[activeBuilderQuote.status];
 const feesAndTax =
 liveTotals.logisticsSubtotal +
 liveTotals.damageWaiverAmount +
 liveTotals.taxAmount +
 liveTotals.ataServiceFee;

 return (
 <div className="no-print rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 sm:p-5 shadow-xs">
 <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
 <div className="min-w-0 space-y-1">
 <div className="flex flex-wrap items-center gap-2">
 <span className="font-mono text-xs font-semibold text-[#1E3A5F] dark:text-sky-400">
 {activeBuilderQuote.id}
 </span>
 <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:text-zinc-300">
 {statusMeta.text}
 </span>
 <span className="text-xs text-slate-500 dark:text-zinc-400">
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} · {activeBuilderQuote.eventContext.guestCount} guests
 </span>
 </div>
 <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
 {activeBuilderQuote.eventContext.eventName} ·{' '}
 <span className="font-normal text-slate-600 dark:text-zinc-400">
 {activeBuilderQuote.renterName} ({activeBuilderQuote.renterEmail})
 </span>
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-3 sm:gap-5">
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-slate-500 dark:text-zinc-400">Equipment</p>
 <p className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(liveTotals.itemsNet)}
 </p>
 </div>
 <div className="h-7 w-px bg-slate-200 dark:bg-zinc-800 hidden sm:block" aria-hidden="true" />
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-slate-500 dark:text-zinc-400">Fees & Tax</p>
 <p className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(feesAndTax)}
 </p>
 </div>
 <div className="h-7 w-px bg-slate-200 dark:bg-zinc-800 hidden sm:block" aria-hidden="true" />
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-slate-500 dark:text-zinc-400">Final Quote</p>
 <p className="font-mono text-sm font-bold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
 {formatCurrency(liveTotals.finalTotal)}
 {delta !== 0 && (
 <span className={`ml-1.5 text-[11px] font-medium ${delta > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-zinc-400'}`}>
 ({delta > 0 ? '+' : ''}{formatCurrency(delta)} vs est.)
 </span>
 )}
 </p>
 </div>
 <div className="relative">
 <select
 aria-label="Select quote request to edit"
 value={activeBuilderQuote.id}
 onChange={(e) => setSelectedQuoteId(e.target.value)}
 className="h-9 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 pl-3.5 pr-8 font-mono text-xs text-slate-900 dark:text-zinc-100 appearance-none cursor-pointer focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 >
 {vendorQuotes.map((q) => (
 <option key={q.id} value={q.id}>
 {q.id}: {q.eventContext.eventName}
 </option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
 </div>
 </div>
 </div>
 </div>
 );
 })()}

 <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
 {/* Left Workbench Controls */}
 <div className="no-print space-y-5 xl:col-span-5">
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 space-y-5 shadow-xs">
 <div className="flex items-center justify-between gap-3">
 <div>
 <h2 className="font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
 Quotation Workbench
 </h2>
 <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
 Adjust line rates, logistics fees, and payment terms.
 </p>
 </div>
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
 <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-3.5 space-y-2.5">
 <div className="flex items-center justify-between gap-2">
 <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-zinc-100">
 <LayoutTemplate className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" aria-hidden="true" />
 Quotation Format
 </span>
 <button
 type="button"
 onClick={() => {
 setPreviewTemplateId(selectedFmtId);
 setSellerTab('formats');
 }}
 className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400 underline underline-offset-4 hover:text-[#162D4A] cursor-pointer"
 >
 Browse 10 Formats
 </button>
 </div>

 <div className="relative">
 <select
 aria-label="Select quotation format"
 value={selectedFmtId}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 templateId: e.target.value as QuoteTemplateId,
 })
 }
 className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] pl-3 pr-8 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none appearance-none cursor-pointer"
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
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
 </div>

 {!isFmtUnlocked && (
 <div className="flex flex-col gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] p-2.5 text-xs">
 <p className="text-[#1E3A5F] dark:text-sky-400 font-medium">
 Previewing {selectedFmt.name} (Paywalled). Upgrade to Growth
 or Enterprise to issue quotes in this format.
 </p>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className="rounded-full bg-[#1E3A5F] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#162D4A] cursor-pointer"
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
 className="rounded-full border border-slate-200 dark:border-zinc-700 px-3 py-1 text-[11px] font-medium text-slate-900 dark:text-zinc-100 cursor-pointer"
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
 <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-3 text-xs text-indigo-700 dark:text-indigo-300">
 <span className="font-semibold">Renter Revision Request:</span>{' '}
 {activeBuilderQuote.revisionNote}
 </div>
 )}

 {activeBuilderQuote.eventContext.notes && (
 <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60 p-3 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
 <span className="font-semibold text-slate-900 dark:text-zinc-100">
 Planner Site Note:
 </span>{' '}
 {activeBuilderQuote.eventContext.notes}
 </div>
 )}

 {/* Line Items Editor */}
 <div className="space-y-3 border-t border-slate-200 dark:border-zinc-800 pt-4">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <h3 className="text-xs font-semibold tracking-wide text-[#1E3A5F] dark:text-sky-400">
 Line-Item Rates & Discounts
 </h3>
 <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
 {draftItems.length} item{draftItems.length === 1 ? '' : 's'}
 </span>
 </div>

 {/* Inline Add Catalog Item Selector */}
 {(() => {
 const addableProducts = vendorProducts.filter(
 (p) => !draftItems.some((item) => item.productId === p.id)
 );
 const defaultDays =
 draftItems[0]?.days ??
 calculateRentalDays(
 activeBuilderQuote.eventContext.startDate,
 activeBuilderQuote.eventContext.endDate
 );
 return (
 <div className="relative">
 <select
 aria-label="Add catalog product to quotation"
 value=""
 disabled={addableProducts.length === 0}
 onChange={(e) => {
 if (e.target.value) addDraftLineItem(e.target.value);
 }}
 className="w-full rounded-lg border border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 pl-3 pr-8 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none appearance-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
 >
 <option value="">
 {addableProducts.length > 0
 ? `+ Add catalog item to quote (${addableProducts.length} available · ${defaultDays}d rate)...`
 : 'All shop catalog items are already in this quote'}
 </option>
 {addableProducts.map((p) => (
 <option key={p.id} value={p.id}>
 {p.name} · {formatCurrency(getEffectiveUnitRate(p, defaultDays))}/d ({p.stockQty} in stock)
 </option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
 </div>
 );
 })()}

 {draftItems.length === 0 ? (
 <div className="rounded-xl border border-dashed border-amber-300 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-center text-xs text-amber-800 dark:text-amber-300">
 No items left in this quote. Use the selector above to add at least one product before saving or sending.
 </div>
 ) : (
 draftItems.map((item, idx) => {
 const lineNet = Math.max(
 0,
 item.quantity * item.quotedRate * item.days - item.discountAmount
 );
 return (
 <div
 key={item.productId}
 className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-3.5 space-y-2.5"
 >
 <div className="flex items-start justify-between gap-2">
 <div className="min-w-0">
 <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
 {item.productName}
 </p>
 <p className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
 Catalog {formatCurrency(item.catalogRate)}/d · {item.days}d
 </p>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <span className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(lineNet)}
 </span>
 <button
 type="button"
 onClick={() => removeDraftLineItem(item.productId)}
 aria-label={`Remove ${item.productName} from quote`}
 title="Remove line item"
 className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer transition-colors"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </div>
 </div>

 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
 <label className="block">
 <span className="text-[11px] text-slate-600 dark:text-zinc-400">Qty</span>
 <input
 type="number"
 min={1}
 value={item.quantity}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 quantity: Math.max(1, Number(e.target.value) || 1),
 })
 }
 className="mt-0.5 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-[11px] text-slate-600 dark:text-zinc-400">Days</span>
 <input
 type="number"
 min={1}
 value={item.days}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 days: Math.max(1, Number(e.target.value) || 1),
 })
 }
 className="mt-0.5 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-[11px] text-slate-600 dark:text-zinc-400">
 Quoted Rate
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
 className="mt-0.5 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-[11px] text-slate-600 dark:text-zinc-400">
 Line Disc.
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
 className="mt-0.5 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 </div>
 </div>
 );
 })
 )}
 </div>

 {/* Logistics, Fees & Terms */}
 <div className="space-y-3 border-t border-slate-200 dark:border-zinc-800 pt-4">
 <h3 className="text-xs font-semibold tracking-wide text-[#1E3A5F] dark:text-sky-400">
 Logistics, Fees & Validity
 </h3>

 <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 px-3.5 py-2.5 text-xs">
 <span className="text-slate-600 dark:text-zinc-400">
 Ata Service Charge ({draftQuote.ataServiceRate ?? ATA_SERVICE_CHARGE_RATE}% on subtotal)
 </span>
 <span className="font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(
 calculateSellerQuoteTotals(draftItems, draftQuote).ataServiceFee
 )}
 </span>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">VAT Rate (%)</span>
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <div className="col-span-2 sm:col-span-1">
 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 <div className="mt-1.5 flex flex-wrap items-center gap-1">
 {[5, 10, 15].map((pct) => (
 <button
 key={pct}
 type="button"
 onClick={() => {
 const net = calculateSellerQuoteTotals(draftItems, draftQuote).itemsNet;
 setDraftQuote({
 ...draftQuote,
 extraDiscount: Math.round((net * pct) / 100),
 });
 }}
 className="rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:text-zinc-300 hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer transition-colors"
 >
 -{pct}%
 </button>
 ))}
 {draftQuote.extraDiscount > 0 && (
 <button
 type="button"
 onClick={() => setDraftQuote({ ...draftQuote, extraDiscount: 0 })}
 className="rounded-md px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
 >
 Clear
 </button>
 )}
 </div>
 </div>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 </div>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Quote Valid Until</span>
 <input
 type="date"
 value={draftQuote.validUntil}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, validUntil: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-1.5 font-mono text-xs tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">
 Vendor Notes to Client
 </span>
 <textarea
 rows={2}
 value={draftQuote.sellerNotes}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, sellerNotes: e.target.value })
 }
 placeholder="Add rigging notes, delivery window, or complimentary inclusions..."
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">
 Deposit & Cancellation Terms
 </span>
 <textarea
 rows={2}
 value={draftQuote.termsText}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, termsText: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 </div>

 {!canApproveQuotes && (
 <div className="rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/80 p-3 text-xs text-slate-600 dark:text-zinc-400">
 <strong className="text-slate-900 dark:text-zinc-100">{activeMember.name}</strong>{' '}
 does not have permission to approve or send quotes. Switch
 operator or update capabilities in Team & Access.
 </div>
 )}

 {/* Builder Actions */}
 <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 dark:border-zinc-800 pt-4">
 <button
 type="button"
 disabled={!canApproveQuotes || draftItems.length === 0}
 onClick={() =>
 saveSellerQuote(
 activeBuilderQuote.id,
 draftItems,
 draftQuote,
 false
 )
 }
 className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 dark:hover:border-zinc-500 disabled:opacity-50 cursor-pointer transition-colors"
 >
 Save Draft
 </button>
 <button
 type="button"
 onClick={() => window.print()}
 className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 dark:hover:border-zinc-500 cursor-pointer transition-colors"
 >
 <Printer className="h-3.5 w-3.5" aria-hidden="true" />
 Print
 </button>
 <button
 type="button"
 disabled={!canApproveQuotes || draftItems.length === 0}
 onClick={() =>
 saveSellerQuote(
 activeBuilderQuote.id,
 draftItems,
 draftQuote,
 true
 )
 }
 className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer shadow-xs transition-colors"
 >
 <Send className="h-3.5 w-3.5" aria-hidden="true" />
 Send Final Quote
 </button>
 </div>
 </div>
 </div>

 {/* Right Live Synchronized Quotation Preview */}
 <div className="xl:col-span-7 xl:sticky xl:top-6">
 <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-4 py-2.5 text-xs text-slate-600 dark:text-zinc-400 shadow-xs">
 <span className="inline-flex items-center gap-2 font-medium text-slate-900 dark:text-zinc-100">
 <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
 Live Preview ·{' '}
 {
 getQuoteTemplate(
 draftQuote.templateId ??
 activeVendor.quoteTemplateId ??
 'atelier_classic'
 ).name
 }
 </span>
 <span className="font-mono tabular-nums text-slate-500 dark:text-zinc-400">
 Baseline Est.:{' '}
 <strong className="text-slate-900 dark:text-zinc-100">
 {formatCurrency(activeBuilderQuote.estimateSummary.estimatedTotal)}
 </strong>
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
 </>
 )}
 </section>
 )}

 {/* TAB: QUOTE FORMATS GALLERY (10 FORMATS: 3 FREE + 7 GROWTH/ENTERPRISE PAYWALL) */}
 {sellerTab === 'formats' && (
 <section className="mt-6 space-y-6">
 <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs md:flex-row md:items-center md:justify-between">
 <div>
 <p className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400">
 Quotation Stationery & Brand Presentation
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 10 Quotation Formats · 3 Free, 7 Growth & Enterprise
 </h2>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 Every format frames your uploaded shop logo, or displays a bespoke
 monogram crest until you upload one in Shop & KYC.
 </p>
 </div>

 <div
 role="tablist"
 aria-label="Filter quotation formats"
 className="flex flex-wrap items-center gap-1.5 shrink-0"
 >
 {[
 { id: 'all', label: 'All (10)' },
 { id: 'free', label: 'Free (3)' },
 { id: 'premium', label: 'Premium (7)' },
 ].map((item) => {
 const active = templateFilter === item.id;
 return (
 <button
 key={item.id}
 type="button"
 role="tab"
 aria-selected={active}
 onClick={() =>
 setTemplateFilter(item.id as 'all' | 'free' | 'premium')
 }
 className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
 : 'border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700 hover:text-slate-900 dark:hover:text-zinc-100'
 }`}
 >
 {item.label}
 </button>
 );
 })}
 </div>
 </div>

 <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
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
 className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer shadow-xs ${
 isSelected
 ? 'border-[#1E3A5F] ring-2 ring-[#1E3A5F]/15 bg-white dark:border-sky-400 dark:ring-sky-400/15 dark:bg-[#18181B]'
 : 'border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-[#18181B]/80 hover:border-slate-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-[#18181B]'
 }`}
 >
 <div className="flex items-start justify-between gap-3">
 <div className="flex items-start gap-3 min-w-0">
 {/* Mini Color Swatch */}
 <div
 aria-hidden="true"
 className="mt-0.5 flex h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-zinc-700 shadow-xs"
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
 <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
 {tpl.name}
 </p>
 <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400 line-clamp-2">
 {tpl.tagline}
 </p>
 <p className="mt-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
 <span>{tpl.tier === 'free' ? 'Free Tier' : 'Growth & Enterprise'}</span>
 <span aria-hidden="true"> · </span>
 <span>{tpl.fontLabel}</span>
 </p>
 </div>
 </div>

 <div className="shrink-0 text-right">
 {isActiveDefault ? (
 <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
 <Check className="h-3 w-3" aria-hidden="true" />
 Active
 </span>
 ) : unlocked ? (
 <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
 isSelected
 ? 'border-[#1E3A5F]/20 bg-[#1E3A5F]/10 text-[#1E3A5F] dark:border-sky-400/20 dark:bg-sky-500/15 dark:text-sky-300'
 : 'border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400'
 }`}>
 {isSelected ? 'Previewing' : 'Included'}
 </span>
 ) : (
 <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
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
 <div className="space-y-4 xl:col-span-7 xl:sticky xl:top-6">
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
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 shadow-xs">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400">
 {selectedTemplate.tier === 'free'
 ? 'Free Format · Included on all plans'
 : isUnlocked
 ? `Premium Format · Unlocked via ${activePlan.name}`
 : 'Premium Format · Growth & Enterprise Paywall'}
 </p>
 <h3 className="mt-0.5 font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 {selectedTemplate.name}
 </h3>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 {activeVendor.logoDataUrl
 ? 'Displaying your uploaded shop logo in the letterhead.'
 : 'Using styled monogram crest ·'}
 {!activeVendor.logoDataUrl && (
 <button
 type="button"
 onClick={() => setSellerTab('shop_kyc')}
 className="ml-1 font-medium text-[#1E3A5F] dark:text-sky-400 underline underline-offset-4 hover:text-[#162D4A] cursor-pointer"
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
 className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
 isDefault
 ? 'border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 cursor-default'
 : 'bg-[#1E3A5F] text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer shadow-xs'
 }`}
 >
 {isDefault && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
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
 className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer shadow-xs transition-colors"
 >
 <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
 Unlock on Growth (KES 6,500/mo)
 </button>
 )}
 </div>
 </div>
 {((isUnlocked && !isDefault && !canEditShopKyc) ||
 (!isUnlocked && !canManageBilling)) && (
 <p className="mt-3 border-t border-slate-200 dark:border-zinc-800 pt-2.5 text-xs text-slate-600 dark:text-zinc-400">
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
 <section className={`mt-6 space-y-5 ${selectedProductIds.length > 0 ? 'pb-20' : ''}`}>
 {/* Unified Slot Meter & Collapsible Bulk Upload Header */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 shadow-xs space-y-4">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="flex-1 min-w-0 space-y-1.5">
 <div className="flex flex-wrap items-center gap-2 text-xs">
 <span className="font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
 {studioStats.activeSkus} / {activePlan.maxActiveProducts ?? '∞'} active slots used
 </span>
 <span className="text-slate-300 dark:text-zinc-700">·</span>
 <span className="text-slate-600 dark:text-zinc-400 tabular-nums">
 {studioStats.availableUnits.toLocaleString('en-KE')} available
 </span>
 {studioStats.outOnSiteUnits > 0 && (
 <>
 <span className="text-slate-300 dark:text-zinc-700">·</span>
 <span className="text-sky-600 dark:text-sky-400 font-medium tabular-nums">
 {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out on site
 </span>
 </>
 )}
 </div>
 {activePlan.maxActiveProducts && (
 <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
 <div
 className={`h-full rounded-full transition-all ${
 atSlotLimit ? 'bg-rose-500' : 'bg-[#1E3A5F] dark:bg-sky-400'
 }`}
 style={{
 width: `${Math.min(100, Math.round((studioStats.activeSkus / activePlan.maxActiveProducts) * 100))}%`,
 }}
 />
 </div>
 )}
 <p className="text-xs text-slate-500 dark:text-zinc-400">
 {!canManageInventory
 ? `Operating as ${activeMember.name} (View-only inventory; Add/Edit products restricted).`
 : activeVendor.kycStatus !== 'verified'
 ? 'Verify KYC to publish draft listings to the marketplace.'
 : atSlotLimit
 ? 'Slot limit reached. Upgrade your monthly plan or archive an existing item to publish another.'
 : 'Live available stock updates automatically as equipment is dispatched and returned.'}
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2 shrink-0">
 <button
 type="button"
 onClick={() => setBulkUploadOpen((v) => !v)}
 aria-expanded={bulkUploadOpen}
 className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
 bulkUploadOpen
 ? 'border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
 : 'border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:border-slate-400'
 }`}
 >
 <Upload className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Bulk CSV</span>
 <ChevronDown className={`h-3.5 w-3.5 transition-transform ${bulkUploadOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
 </button>
 {canManageInventory && (
 <button
 type="button"
 onClick={() => openProductEditor(null)}
 className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer shadow-xs transition-colors"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Add Product</span>
 </button>
 )}
 </div>
 </div>

 {bulkUploadOpen && (
 <div className="flex flex-col gap-3 border-t border-slate-200 dark:border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
 Bulk product spreadsheet import
 </p>
 <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
 Download the CSV template, add one product per row, then upload it here.
 </p>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={handleDownloadProductTemplate}
 className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] cursor-pointer"
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Download template
 </button>
 <label className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-3.5 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer">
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
 )}
 </div>

 {/* Filter & Search Bar */}
 {vendorProducts.length > 0 && (
 <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
 <div
 role="tablist"
 aria-label="Filter inventory by listing status"
 className="flex flex-wrap items-center gap-1.5"
 >
 {(
 [
 { id: 'all', label: 'All', count: vendorProducts.length },
 { id: 'published', label: 'Published', count: studioStats.activeSkus },
 { id: 'draft', label: 'Drafts', count: studioStats.draftSkus },
 ] as const
 ).map((tab) => {
 const active = inventoryStatusFilter === tab.id;
 return (
 <button
 key={tab.id}
 type="button"
 role="tab"
 aria-selected={active}
 onClick={() => setInventoryStatusFilter(tab.id)}
 className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
 active
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
 : 'border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700 hover:text-slate-900 dark:hover:text-zinc-100'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/75 dark:text-zinc-950/75' : 'text-slate-400 dark:text-zinc-500'
 }`}
 >
 {tab.count}
 </span>
 </button>
 );
 })}
 </div>

 <div className="flex flex-wrap items-center gap-2">
 {filteredVendorProducts.length > 0 && canManageInventory && (
 <label className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer select-none">
 <input
 type="checkbox"
 checked={allFilteredSelected}
 onChange={toggleSelectAllFiltered}
 aria-label="Select all visible inventory products"
 className="h-3.5 w-3.5 rounded border-slate-300 dark:border-zinc-600 accent-[#1E3A5F] dark:accent-sky-400 cursor-pointer"
 />
 <span>Select all</span>
 </label>
 )}

 <div className="relative">
 <select
 aria-label="Filter inventory by category"
 value={inventoryCategoryFilter}
 onChange={(e) => setInventoryCategoryFilter(e.target.value)}
 className="h-9 rounded-full border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 pl-3.5 pr-8 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none appearance-none cursor-pointer"
 >
 <option value="all">All Categories</option>
 {PRODUCT_CATEGORIES.map((cat) => (
 <option key={cat} value={cat}>{cat}</option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
 </div>

 <div className="relative flex-1 sm:w-56 sm:flex-initial">
 <Search
 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500"
 aria-hidden="true"
 />
 <input
 type="text"
 value={inventorySearchQuery}
 onChange={(e) => setInventorySearchQuery(e.target.value)}
 placeholder="Search inventory..."
 aria-label="Search inventory products"
 className="h-9 w-full rounded-full border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 pl-8 pr-8 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 {inventorySearchQuery && (
 <button
 type="button"
 aria-label="Clear inventory search"
 onClick={() => setInventorySearchQuery('')}
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100 cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 </div>
 </div>
 )}

 {vendorProducts.length === 0 ? (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-12 text-center shadow-xs">
 <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 No rental products posted yet
 </h2>
 <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
 Add chairs, tents, tables, or AV packages with your 1-day, weekend, and
 weekly KES rates.
 </p>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(null)}
 className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#1E3A5F] px-5 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 Post First Product
 </button>
 </div>
 ) : filteredVendorProducts.length === 0 ? (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-12 text-center space-y-3 shadow-xs">
 <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
 No products match your filter
 </p>
 <p className="text-xs text-slate-500 dark:text-zinc-400">
 Try clearing your search query or changing the category/status filter.
 </p>
 <button
 type="button"
 onClick={() => {
 setInventorySearchQuery('');
 setInventoryCategoryFilter('all');
 setInventoryStatusFilter('all');
 }}
 className="inline-flex items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 py-1.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer"
 >
 Clear filters
 </button>
 </div>
 ) : (
 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
 {filteredVendorProducts.map((product) => {
 const alloc = getProductStockAllocation(product, dispatches);
 const availablePct = alloc.totalQty > 0
 ? Math.round((alloc.availableQty / alloc.totalQty) * 100)
 : 0;
 const isSelected = selectedProductSet.has(product.id);
 return (
 <article
 key={product.id}
 className={`group flex flex-col overflow-hidden rounded-2xl border bg-white dark:bg-[#18181B] shadow-xs hover:shadow-md transition-all ${
 isSelected
 ? 'border-[#1E3A5F] ring-2 ring-[#1E3A5F]/20 dark:border-sky-400 dark:ring-sky-400/20'
 : 'border-slate-200 dark:border-zinc-800'
 }`}
 >
 <div className="relative aspect-[4/3] bg-slate-100 dark:bg-zinc-900 overflow-hidden">
 <ProductVisual
 imageUrl={product.imageUrl}
 visualPreset={product.visualPreset}
 name={product.name}
 category={product.category}
 dimensions={product.dimensions}
 className="h-full w-full"
 />
 <label
 className={`absolute top-2.5 left-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-lg border shadow-sm transition-all ${
 !canManageInventory
 ? 'cursor-not-allowed opacity-50 bg-white/80 dark:bg-zinc-900/80 border-slate-300 dark:border-zinc-700'
 : isSelected
 ? 'cursor-pointer bg-[#1E3A5F] border-[#1E3A5F] text-white dark:bg-sky-500 dark:border-sky-500 dark:text-zinc-950'
 : 'cursor-pointer bg-white/95 dark:bg-zinc-900/95 border-slate-300 dark:border-zinc-600 text-transparent hover:border-[#1E3A5F] dark:hover:border-sky-400 backdrop-blur-xs'
 }`}
 title={canManageInventory ? `Select ${product.name}` : 'View-only inventory'}
 >
 <input
 type="checkbox"
 checked={isSelected}
 disabled={!canManageInventory}
 onChange={() => toggleProductSelected(product.id)}
 aria-label={`Select ${product.name}`}
 className="sr-only"
 />
 <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
 </label>
 <div className="absolute top-2.5 right-2.5">
 <StatusBadge
 status={product.isActive ? 'active' : 'pending'}
 label={product.isActive ? 'Published' : 'Draft'}
 />
 </div>
 </div>

 <div className="flex flex-1 flex-col justify-between p-4">
 <div>
 <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
 {product.category}
 </p>
 <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-zinc-100 line-clamp-1">
 {product.name}
 </h3>
 <div className="mt-2 flex items-baseline gap-1.5 font-mono text-xs tabular-nums">
 <span className="font-semibold text-slate-900 dark:text-zinc-100">
 {formatCurrency(product.dailyRate)}/d
 </span>
 <span className="text-[11px] text-slate-500 dark:text-zinc-400">
 · {formatCurrency(product.weekendRate)} wknd
 </span>
 </div>

 {/* Stock Utilization Meter */}
 <div className="mt-3 space-y-1.5 rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-2.5 text-[11px] tabular-nums">
 <div className="flex items-center justify-between gap-2">
 <span className="font-medium text-emerald-700 dark:text-emerald-400">
 {alloc.availableQty} avail
 </span>
 {alloc.outOnSiteQty > 0 && (
 <span className="font-medium text-sky-700 dark:text-sky-400">
 {alloc.outOnSiteQty} out
 </span>
 )}
 <span className="text-slate-500 dark:text-zinc-400">
 {alloc.totalQty} total
 </span>
 </div>
 <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
 <div
 className={`h-full rounded-full transition-all ${
 alloc.availableQty > 0 ? 'bg-emerald-500' : 'bg-sky-500'
 }`}
 style={{ width: `${availablePct}%` }}
 />
 </div>
 </div>
 </div>

 <div className="mt-3.5 space-y-2 border-t border-slate-200 dark:border-zinc-800 pt-3 text-xs">
 <div className="flex items-center justify-between">
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() =>
 updateProduct(product.id, { isActive: !product.isActive })
 }
 className="text-[11px] font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
 >
 {product.isActive ? 'Archive' : 'Publish'}
 </button>

 <div className="flex items-center gap-2.5">
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(product.id)}
 className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-900 dark:text-zinc-100 hover:text-[#1E3A5F] dark:hover:text-sky-400 disabled:opacity-40 cursor-pointer"
 >
 <Pencil className="h-3 w-3" aria-hidden="true" />
 Edit
 </button>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => deleteProduct(product.id)}
 className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-40 cursor-pointer"
 >
 <Trash2 className="h-3 w-3" aria-hidden="true" />
 Delete
 </button>
 </div>
 </div>

 {canManageDispatches && (
 <button
 type="button"
 onClick={() => openLogRentalForProduct(product.id)}
 className="w-full rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 py-1.5 text-[11px] font-medium text-[#1E3A5F] dark:text-sky-400 hover:border-[#1E3A5F] dark:hover:border-sky-400 cursor-pointer transition-colors"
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

 {/* Floating Bulk Action Toolbar */}
 {selectedProductIds.length > 0 && canManageInventory && (
 <div
 role="region"
 aria-label="Bulk inventory actions"
 className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-slate-700/80 dark:border-zinc-700 bg-slate-900/95 dark:bg-zinc-900/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md"
 >
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-2.5">
 <span className="inline-flex items-center rounded-full bg-sky-500/20 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-300 tabular-nums">
 {selectedProductIds.length} selected
 </span>
 {!allFilteredSelected && filteredVendorProducts.length > 1 && (
 <button
 type="button"
 onClick={toggleSelectAllFiltered}
 className="text-xs font-medium text-slate-300 hover:text-white underline underline-offset-2 cursor-pointer"
 >
 Select all ({filteredVendorProducts.length})
 </button>
 )}
 <button
 type="button"
 onClick={() => setSelectedProductIds([])}
 className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
 aria-label="Clear selection"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Clear</span>
 </button>
 </div>

 <div className="flex flex-wrap items-center gap-2">
 {confirmBulkDelete ? (
 <>
 <span className="text-xs font-medium text-rose-300">
 Delete {selectedProductIds.length} item{selectedProductIds.length === 1 ? '' : 's'}?
 </span>
 <button
 type="button"
 onClick={() => {
 const ok = bulkDeleteProducts(selectedProductIds);
 if (ok) {
 setSelectedProductIds([]);
 setConfirmBulkDelete(false);
 }
 }}
 className="inline-flex h-8 items-center gap-1.5 rounded-full bg-rose-600 px-3.5 text-xs font-medium text-white hover:bg-rose-500 cursor-pointer transition-colors"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Confirm Delete
 </button>
 <button
 type="button"
 onClick={() => setConfirmBulkDelete(false)}
 className="inline-flex h-8 items-center rounded-full border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer transition-colors"
 >
 Cancel
 </button>
 </>
 ) : (
 <>
 {selectedStatusSummary.draft > 0 && (
 <button
 type="button"
 onClick={() => {
 const ok = bulkUpdateProductsStatus(selectedProductIds, true);
 if (ok) setSelectedProductIds([]);
 }}
 className="inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-medium text-white hover:bg-emerald-500 cursor-pointer transition-colors"
 >
 <Check className="h-3.5 w-3.5" aria-hidden="true" />
 Publish{selectedStatusSummary.draft < selectedProductIds.length ? ` (${selectedStatusSummary.draft})` : ''}
 </button>
 )}
 {selectedStatusSummary.published > 0 && (
 <button
 type="button"
 onClick={() => {
 const ok = bulkUpdateProductsStatus(selectedProductIds, false);
 if (ok) setSelectedProductIds([]);
 }}
 className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-3.5 text-xs font-medium text-slate-100 hover:bg-slate-700 cursor-pointer transition-colors"
 >
 Move to Draft{selectedStatusSummary.published < selectedProductIds.length ? ` (${selectedStatusSummary.published})` : ''}
 </button>
 )}
 <button
 type="button"
 onClick={() => setConfirmBulkDelete(true)}
 className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3.5 text-xs font-medium text-rose-300 hover:bg-rose-500/25 hover:text-rose-200 cursor-pointer transition-colors"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Delete
 </button>
 </>
 )}
 </div>
 </div>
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
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-5 py-3.5 text-xs text-slate-600 dark:text-zinc-400 shadow-xs">
 <strong className="text-slate-900 dark:text-zinc-100">{activeMember.name}</strong> has
 view-only billing access. Topping up the Ata Wallet or changing Stripe
 subscription tiers requires the{' '}
 <strong className="text-slate-900 dark:text-zinc-100">Billing & Subscriptions</strong>{' '}
 capability.
 </div>
 )}

 {/* Stripe Subscription Checkout Status & Pending Session */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-sky-400">
 <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
 Stripe Monthly Subscriptions
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 {stripeStatus.configured
 ? `Stripe Billing Connected (${stripeStatus.mode === 'live' ? 'Live Mode' : 'Test Mode'})`
 : 'Sample Card Checkout Ready (Visa · Mastercard · Amex)'}
 </h2>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 {stripeStatus.configured
 ? 'Growth (KES 6,500/mo) and Enterprise (KES 15,000/mo) subscriptions bill monthly in KES via Stripe Checkout and unlock all 7 premium quotation formats.'
 : 'Test Growth (KES 6,500/mo) and Enterprise (KES 15,000/mo) subscriptions right now using Visa, Mastercard, or Amex sample cards to unlock all 7 premium quotation formats. Live Stripe Checkout activates automatically once STRIPE_SECRET_KEY is added in Settings -> Secrets.'}
 </p>
 </div>

 {activeVendor.stripeSubscriptionId && (
 <div className="shrink-0 text-left sm:text-right text-xs">
 <p className="font-semibold text-[#1E3A5F] dark:text-sky-400">
 {activeVendor.stripeSubscriptionStatus === 'canceling'
 ? 'Cancels at period end'
 : activeVendor.stripeSubscriptionId.startsWith('sub_sample_')
 ? 'Active Sample Stripe Subscription'
 : 'Active Stripe Subscription'}
 </p>
 {activeVendor.stripeCardBrand && activeVendor.stripeCardLast4 && (
 <p className="mt-0.5 font-mono text-[11px] font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 {activeVendor.stripeCardBrand} •••• {activeVendor.stripeCardLast4}
 </p>
 )}
 <p className="mt-0.5 font-mono text-[11px] text-slate-600 dark:text-zinc-400">
 {activeVendor.stripeSubscriptionId}
 </p>
 {activeVendor.stripeSubscriptionStatus !== 'canceling' && (
 <button
 type="button"
 disabled={stripeBusy || !canManageBilling}
 onClick={() => cancelVendorStripeSubscription(activeVendor.id)}
 className="mt-2 rounded-lg border border-slate-200 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:border-rose-400 disabled:opacity-50 cursor-pointer transition-colors"
 >
 Cancel at Period End
 </button>
 )}
 </div>
 )}
 </div>

 {pendingStripeCheckout &&
 pendingStripeCheckout.vendorId === activeVendor.id && (
 <div className="flex flex-col gap-3 rounded-xl border border-[#1E3A5F]/30 dark:border-sky-500/30 bg-slate-50 dark:bg-zinc-900/70 p-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="text-xs">
 <p className="font-semibold text-[#1E3A5F] dark:text-sky-400">
 Stripe Checkout Session Ready for{' '}
 {getListingPlan(pendingStripeCheckout.planId).name}
 </p>
 <p className="mt-0.5 text-slate-600 dark:text-zinc-400">
 Complete payment in Stripe Checkout, then click Verify & Activate if
 you opened Checkout in a new tab.
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2 shrink-0">
 <a
 href={pendingStripeCheckout.url}
 target="_blank"
 rel="noopener noreferrer"
 className="inline-flex items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] whitespace-nowrap"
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
 className="rounded-full border border-[#1E3A5F] dark:border-sky-400 bg-white dark:bg-[#18181B] px-3.5 py-2 text-xs font-medium text-[#1E3A5F] dark:text-sky-400 hover:bg-[#1E3A5F]/5 whitespace-nowrap cursor-pointer"
 >
 Verify & Activate
 </button>
 <button
 type="button"
 onClick={clearPendingStripeCheckout}
 className="rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-3 py-2 text-xs font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
 >
 Dismiss
 </button>
 </div>
 </div>
 )}
 </div>

 {/* Ata Wallet Balance & Instant Top-Up */}
 {(() => {
 const unlocksCovered =
 activePlan.rfqUnlockFeeKes > 0
 ? Math.floor(activeVendor.walletBalance / activePlan.rfqUnlockFeeKes)
 : 0;
 return (
 <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
 <div>
 <div className="flex flex-wrap items-center gap-2">
 <p className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400">
 Ata Wallet & RFQ Lead Credits
 </p>
 <span className="inline-flex items-center rounded-full border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
 Covers {unlocksCovered} RFQ unlock{unlocksCovered === 1 ? '' : 's'}
 </span>
 </div>
 <p className="mt-1 font-mono text-3xl font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(activeVendor.walletBalance)}
 </p>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 Current unlock fee: {formatCurrency(activePlan.rfqUnlockFeeKes)} per
 RFQ on {activePlan.name} · 1% Ata service fee on confirmed quotes
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2">
 {[2500, 5000, 10000].map((amt) => (
 <button
 key={amt}
 type="button"
 disabled={!canManageBilling}
 onClick={() => topUpVendorWallet(activeVendor.id, amt)}
 className="h-9 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 font-mono text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 disabled:opacity-50 tabular-nums cursor-pointer transition-colors"
 >
 + {formatCurrency(amt)}
 </button>
 ))}
 <div className="flex items-center gap-1.5">
 <input
 type="number"
 min={500}
 step={500}
 aria-label="Custom wallet top-up amount in KES"
 value={customTopUpKes}
 onChange={(e) =>
 setCustomTopUpKes(Math.max(500, Number(e.target.value) || 500))
 }
 className="h-9 w-24 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 font-mono text-xs text-slate-900 dark:text-zinc-100 tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 <button
 type="button"
 disabled={!canManageBilling}
 onClick={() => topUpVendorWallet(activeVendor.id, customTopUpKes)}
 className="h-9 rounded-full bg-[#1E3A5F] px-3.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer transition-colors"
 >
 Top Up
 </button>
 </div>
 </div>
 </div>
 );
 })()}

 {/* Monthly Listing Tiers + Interactive RFQ Break-Even Estimator */}
 {(() => {
 const eligiblePlans = LISTING_PLANS.filter(
 (p) => p.maxActiveProducts === null || studioStats.activeSkus <= p.maxActiveProducts
 );
 const candidatePool = eligiblePlans.length > 0 ? eligiblePlans : LISTING_PLANS;
 const bestPlan = candidatePool.reduce((best, p) => {
 const bestCost = best.monthlyPriceKes + estimatedMonthlyRfqs * best.rfqUnlockFeeKes;
 const currCost = p.monthlyPriceKes + estimatedMonthlyRfqs * p.rfqUnlockFeeKes;
 return currCost < bestCost ? p : best;
 }, candidatePool[0]);

 return (
 <div className="space-y-4">
 <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
 <div>
 <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 Monthly Listing Tiers & Cost Estimator
 </h2>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 Slide your expected monthly RFQ unlocks to compare total monthly cost (subscription + unlocks) for {studioStats.activeSkus} active SKU{studioStats.activeSkus === 1 ? '' : 's'}.
 </p>
 </div>

 <div className="flex flex-col gap-2 min-w-[260px] rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 px-4 py-3">
 <div className="flex items-center justify-between gap-4 text-xs">
 <label htmlFor="rfq-volume-slider" className="font-medium text-slate-700 dark:text-zinc-200">
 Monthly RFQ Unlocks
 </label>
 <span className="font-mono font-semibold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
 {estimatedMonthlyRfqs} RFQs / mo
 </span>
 </div>
 <input
 id="rfq-volume-slider"
 type="range"
 min={0}
 max={60}
 step={1}
 value={estimatedMonthlyRfqs}
 onChange={(e) => setEstimatedMonthlyRfqs(Number(e.target.value))}
 className="w-full accent-[#1E3A5F] dark:accent-sky-400 cursor-pointer"
 />
 <p className="text-[11px] text-slate-500 dark:text-zinc-400">
 Best fit: <strong className="text-slate-900 dark:text-zinc-100">{bestPlan.name}</strong> ({formatCurrency(bestPlan.monthlyPriceKes + estimatedMonthlyRfqs * bestPlan.rfqUnlockFeeKes)}/mo est.)
 </p>
 </div>
 </div>

 <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
 {LISTING_PLANS.map((plan) => {
 const isCurrent = activeVendor.planId === plan.id;
 const isRecommended = bestPlan.id === plan.id;
 const isPaidTier = plan.id === 'growth' || plan.id === 'enterprise';
 const projectedTotal =
 plan.monthlyPriceKes + estimatedMonthlyRfqs * plan.rfqUnlockFeeKes;
 const exceedsSkuCap =
 plan.maxActiveProducts !== null &&
 studioStats.activeSkus > plan.maxActiveProducts;

 return (
 <div
 key={plan.id}
 className={`flex flex-col justify-between rounded-2xl border p-6 shadow-xs transition-all ${
 isCurrent
 ? 'border-[#1E3A5F] dark:border-sky-400 bg-white dark:bg-[#18181B] ring-1 ring-[#1E3A5F]/15 dark:ring-sky-400/20'
 : isRecommended
 ? 'border-emerald-400 dark:border-emerald-600 bg-white dark:bg-[#18181B]'
 : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B]'
 }`}
 >
 <div>
 <div className="flex flex-wrap items-center justify-between gap-2">
 <p className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400">
 {plan.audience}
 </p>
 <div className="flex items-center gap-1.5">
 {isRecommended && (
 <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
 Best Value
 </span>
 )}
 {isCurrent && (
 <span className="inline-flex items-center rounded-full bg-[#1E3A5F]/10 dark:bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-[#1E3A5F] dark:text-sky-300">
 Current
 </span>
 )}
 </div>
 </div>

 <h3 className="mt-1 font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 {plan.name}
 </h3>
 <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(plan.monthlyPriceKes)}
 <span className="text-xs font-normal text-slate-600 dark:text-zinc-400">
 {' '}
 / month
 </span>
 </p>

 <div className="mt-3 rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-xs">
 <div className="flex items-center justify-between gap-2">
 <span className="text-slate-500 dark:text-zinc-400">
 Est. at {estimatedMonthlyRfqs} RFQs
 </span>
 <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
 {formatCurrency(projectedTotal)}/mo
 </span>
 </div>
 {exceedsSkuCap && (
 <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
 Exceeded: you have {studioStats.activeSkus} live SKUs (cap {plan.maxActiveProducts})
 </p>
 )}
 </div>

 <dl className="mt-4 space-y-2 border-t border-slate-200 dark:border-zinc-800 pt-4 text-xs">
 <div className="flex justify-between">
 <dt className="text-slate-600 dark:text-zinc-400">Active Product Limit</dt>
 <dd className="font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 {plan.maxActiveProducts ?? 'Unlimited'}
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-slate-600 dark:text-zinc-400">Per-RFQ Unlock Fee</dt>
 <dd className="font-mono font-medium text-[#1E3A5F] dark:text-sky-400 tabular-nums">
 {formatCurrency(plan.rfqUnlockFeeKes)}
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-slate-600 dark:text-zinc-400">Ata Quotation Fee</dt>
 <dd className="font-mono font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
 1%
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-slate-600 dark:text-zinc-400">Quotation Formats</dt>
 <dd className="font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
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
 className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
 isCurrent && activeVendor.stripeSubscriptionId
 ? 'border border-[#1E3A5F]/30 dark:border-sky-500/30 bg-slate-50 dark:bg-zinc-900 text-[#1E3A5F] dark:text-sky-400 cursor-default'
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
 className="w-full rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 disabled:opacity-50 cursor-pointer transition-colors"
 >
 Test Sample Card (Visa / Mastercard)
 </button>
 )}

 {!isCurrent && (
 <button
 type="button"
 disabled={!canManageBilling}
 onClick={() => switchVendorPlan(activeVendor.id, plan.id)}
 className="w-full rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 disabled:opacity-50 cursor-pointer transition-colors"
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
 className={`w-full rounded-full px-4 py-2 text-xs font-medium transition-colors ${
 isCurrent
 ? 'border border-[#1E3A5F]/30 dark:border-sky-500/30 bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 cursor-default'
 : 'border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 disabled:opacity-50 cursor-pointer transition-colors'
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
 );
 })()}

 {/* Reports */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 shadow-xs">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <h3 className="font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
 Reports & CSV Exports
 </h3>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 Download your spending ledger or order history as a spreadsheet.
 </p>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={handleDownloadBillingLedger}
 className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 cursor-pointer transition-colors"
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Billing ledger
 </button>
 <button
 type="button"
 onClick={handleDownloadOrders}
 className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 cursor-pointer transition-colors"
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Orders
 </button>
 </div>
 </div>
 </div>

 {/* Filterable & Searchable Billing Ledger */}
 {(() => {
 const txns = activeVendor.billingTransactions;
 const typeCounts = {
 all: txns.length,
 wallet_topup: txns.filter((t) => t.type === 'wallet_topup').length,
 rfq_unlock: txns.filter((t) => t.type === 'rfq_unlock').length,
 subscriptions: txns.filter(
 (t) => t.type === 'plan_subscription' || t.type === 'stripe_subscription'
 ).length,
 };
 const q = ledgerSearchQuery.trim().toLowerCase();
 const filteredTxns = txns.filter((t) => {
 if (ledgerTypeFilter === 'wallet_topup' && t.type !== 'wallet_topup') return false;
 if (ledgerTypeFilter === 'rfq_unlock' && t.type !== 'rfq_unlock') return false;
 if (
 ledgerTypeFilter === 'subscriptions' &&
 t.type !== 'plan_subscription' &&
 t.type !== 'stripe_subscription'
 ) {
 return false;
 }
 if (!q) return true;
 return (
 t.description.toLowerCase().includes(q) ||
 t.id.toLowerCase().includes(q) ||
 t.date.toLowerCase().includes(q)
 );
 });

 return (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden shadow-xs">
 <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#141417] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
 <div className="flex flex-wrap items-center gap-1.5">
 {(
 [
 { id: 'all', label: 'All Entries' },
 { id: 'wallet_topup', label: 'Top-Ups' },
 { id: 'rfq_unlock', label: 'RFQ Unlocks' },
 { id: 'subscriptions', label: 'Subscriptions' },
 ] as const
 ).map((tab) => {
 const active = ledgerTypeFilter === tab.id;
 return (
 <button
 key={tab.id}
 type="button"
 onClick={() => setLedgerTypeFilter(tab.id)}
 className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
 active
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
 : 'border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:border-slate-300'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/75 dark:text-zinc-950/75' : 'text-slate-400 dark:text-zinc-500'
 }`}
 >
 {typeCounts[tab.id]}
 </span>
 </button>
 );
 })}
 </div>

 <div className="relative w-full sm:w-64">
 <Search
 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
 aria-hidden="true"
 />
 <input
 type="text"
 value={ledgerSearchQuery}
 onChange={(e) => setLedgerSearchQuery(e.target.value)}
 placeholder="Search reference or description..."
 aria-label="Search billing ledger"
 className="h-8 w-full rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-8 pr-8 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 {ledgerSearchQuery && (
 <button
 type="button"
 aria-label="Clear billing search"
 onClick={() => setLedgerSearchQuery('')}
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 dark:hover:text-zinc-200 cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 </div>

 {filteredTxns.length === 0 ? (
 <div className="p-8 text-center text-xs text-slate-500 dark:text-zinc-400">
 No billing transactions match this filter.
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Billing and RFQ unlock ledger</caption>
 <thead>
 <tr className="border-b border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400">
 <th scope="col" className="py-2.5 px-5 font-medium">Reference</th>
 <th scope="col" className="py-2.5 px-4 font-medium">Date</th>
 <th scope="col" className="py-2.5 px-4 font-medium">Description</th>
 <th scope="col" className="py-2.5 px-5 text-right font-medium">Amount</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
 {filteredTxns.map((txn) => (
 <tr
 key={txn.id}
 className="hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors"
 >
 <td className="py-3 px-5 font-mono text-slate-600 dark:text-zinc-400 tabular-nums">
 {txn.id}
 </td>
 <td className="py-3 px-4 text-slate-600 dark:text-zinc-400 tabular-nums">
 {formatDateShort(txn.date)}
 </td>
 <td className="py-3 px-4 font-medium text-slate-900 dark:text-zinc-100">
 {txn.description}
 </td>
 <td
 className={`py-3 px-5 text-right font-mono font-semibold tabular-nums ${
 txn.amountKes >= 0
 ? 'text-emerald-700 dark:text-emerald-400'
 : 'text-slate-900 dark:text-zinc-100'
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
 )}
 </div>
 );
 })()}
 </section>
 )}

 {/* TAB 5: SHOP PROFILE, KYC & TERMS */}
 {sellerTab === 'shop_kyc' && (
 <form onSubmit={handleSaveShopSettings} className="mt-6 space-y-6 pb-16">
 {/* KYC Verification Status & Readiness Checklist Header */}
 {(() => {
 const completedChecks = kycChecklist.filter((c) => c.ok).length;
 return (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <div className="flex flex-wrap items-center gap-2">
 <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F] dark:text-sky-400">
 Business Verification Status
 </p>
 <span
 className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
 activeVendor.kycStatus === 'verified'
 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
 : 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
 }`}
 >
 {completedChecks}/{kycChecklist.length} checks complete
 </span>
 </div>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 {activeVendor.kycStatus === 'verified'
 ? 'Verified Nairobi Rental Partner'
 : 'Pending KYC Approval'}
 </h2>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
 CR12: {kycForm.registrationNumber || 'Missing'} · KRA PIN:{' '}
 {kycForm.kraPin || 'Missing'} ·{' '}
 {kycForm.documentNames.length} document
 {kycForm.documentNames.length === 1 ? '' : 's'} attached
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2.5">
 {activeVendor.kycStatus === 'pending' && (
 <button
 type="button"
 disabled={!canEditShopKyc || completedChecks < kycChecklist.length}
 onClick={() => approveDemoKyc(activeVendor.id)}
 title={
 completedChecks < kycChecklist.length
 ? 'Complete all 6 KYC checks before verifying'
 : 'Approve demo verification'
 }
 className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 shrink-0 cursor-pointer transition-colors"
 >
 <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Approve Demo KYC
 </button>
 )}
 </div>
 </div>

 <div className="grid grid-cols-2 gap-2 border-t border-slate-100 dark:border-zinc-800 pt-4 sm:grid-cols-3 lg:grid-cols-6">
 {kycChecklist.map((check) => (
 <div
 key={check.id}
 className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
 check.ok
 ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
 : 'border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
 }`}
 >
 {check.ok ? (
 <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
 ) : (
 <X className="h-3 w-3 shrink-0" aria-hidden="true" />
 )}
 <span className="truncate">{check.label}</span>
 </div>
 ))}
 </div>
 </div>
 );
 })()}

 <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
 {/* Shop Identity & Protected Contacts */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <h3 className="font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
 Shop Identity & Quote Defaults
 </h3>

 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
 <div className="sm:col-span-2 rounded-xl border border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 p-3.5">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-3">
 {shopLogoDataUrl ? (
 <img
 src={shopLogoDataUrl}
 alt={`${shopName} logo`}
 referrerPolicy="no-referrer"
 className="h-12 w-12 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] object-contain p-1 shrink-0"
 />
 ) : (
 <div
 aria-hidden="true"
 className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] font-editorial text-base font-semibold text-slate-600 dark:text-zinc-400"
 >
 {(shopName || 'AP').slice(0, 2).toUpperCase()}
 </div>
 )}
 <div>
 <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
 Shop Logo (Storefront & PDF Quotations)
 </p>
 <p className="text-[11px] text-slate-500 dark:text-zinc-400">
 Upload an image file from your device.
 </p>
 </div>
 </div>

 <div className="flex items-center gap-2">
 <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] cursor-pointer transition-colors">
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
 className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-2.5 py-1.5 text-xs text-slate-600 dark:text-zinc-400 hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Remove
 </button>
 )}
 </div>
 </div>
 </div>

 <label className="block sm:col-span-2">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Shop Name</span>
 <input
 type="text"
 required
 value={shopName}
 onChange={(e) => setShopName(e.target.value)}
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">City / District</span>
 <input
 type="text"
 value={shopCity}
 onChange={(e) => setShopCity(e.target.value)}
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block sm:col-span-2">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Specialty</span>
 <input
 type="text"
 value={shopSpecialty}
 onChange={(e) => setShopSpecialty(e.target.value)}
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
 Protected Email (Released on Booking)
 </span>
 <input
 type="email"
 value={shopEmail}
 onChange={(e) => setShopEmail(e.target.value)}
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
 Protected Phone (Released on Booking)
 </span>
 <input
 type="tel"
 value={shopPhone}
 onChange={(e) => setShopPhone(e.target.value)}
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Default VAT (%)</span>
 <input
 type="number"
 min={0}
 max={25}
 value={shopTaxRate}
 onChange={(e) =>
 setShopTaxRate(Math.max(0, Number(e.target.value) || 0))
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 tabular-nums focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 </div>
 </div>

 {/* KYC Registration Details & Supporting Documents */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <h3 className="font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
 Business KYC & Settlement Account
 </h3>

 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
 <label className="block sm:col-span-2">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Legal Entity Name</span>
 <input
 type="text"
 value={kycForm.legalName}
 onChange={(e) =>
 setKycForm({ ...kycForm, legalName: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
 CR12 / Registration No.
 </span>
 <input
 type="text"
 value={kycForm.registrationNumber}
 onChange={(e) =>
 setKycForm({ ...kycForm, registrationNumber: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">KRA PIN</span>
 <input
 type="text"
 value={kycForm.kraPin}
 onChange={(e) =>
 setKycForm({ ...kycForm, kraPin: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 font-mono text-sm uppercase text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">County Permit Ref</span>
 <input
 type="text"
 value={kycForm.countyPermitNumber}
 onChange={(e) =>
 setKycForm({ ...kycForm, countyPermitNumber: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Director Name</span>
 <input
 type="text"
 value={kycForm.directorName}
 onChange={(e) =>
 setKycForm({ ...kycForm, directorName: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Director ID No.</span>
 <input
 type="text"
 value={kycForm.directorNationalId}
 onChange={(e) =>
 setKycForm({ ...kycForm, directorNationalId: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Payout Method</span>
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 >
 <option value="M-Pesa Paybill / Till">M-Pesa Paybill / Till</option>
 <option value="Bank Transfer">Bank Transfer</option>
 </select>
 </label>

 <label className="block sm:col-span-2">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Payout Account</span>
 <input
 type="text"
 value={kycForm.payoutAccount}
 onChange={(e) =>
 setKycForm({ ...kycForm, payoutAccount: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 {/* Supporting KYC Documents */}
 <div className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-3.5 space-y-2.5">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <div>
 <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
 Supporting KYC Documents
 </p>
 <p className="text-[11px] text-slate-500 dark:text-zinc-400">
 Attach CR12, KRA PIN certificate, or Nairobi County business permit (PDF/Image).
 </p>
 </div>
 <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] cursor-pointer transition-colors">
 <Upload className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" aria-hidden="true" />
 Attach Files
 <input
 type="file"
 multiple
 accept=".pdf,.png,.jpg,.jpeg,.webp"
 onChange={handleAttachKycDocuments}
 className="hidden"
 />
 </label>
 </div>

 {kycForm.documentNames.length === 0 ? (
 <p className="rounded-lg border border-dashed border-amber-300 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
 No compliance documents attached yet. Attach at least one certificate to complete KYC readiness.
 </p>
 ) : (
 <div className="flex flex-wrap gap-2">
 {kycForm.documentNames.map((doc) => (
 <span
 key={doc}
 className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-zinc-200"
 >
 <FileText className="h-3 w-3 text-[#1E3A5F] dark:text-sky-400 shrink-0" aria-hidden="true" />
 <span className="max-w-[200px] truncate">{doc}</span>
 {canEditShopKyc && (
 <button
 type="button"
 onClick={() => removeKycDocument(doc)}
 aria-label={`Remove ${doc}`}
 className="ml-0.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
 >
 <X className="h-3 w-3" aria-hidden="true" />
 </button>
 )}
 </span>
 ))}
 </div>
 )}
 </div>
 </div>
 </div>
 </div>

 {/* Shop Terms & Conditions */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <h3 className="font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
 Shop Terms & Conditions
 </h3>
 <button
 type="button"
 disabled={!canEditShopKyc}
 onClick={applyStandardNairobiTerms}
 className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:border-[#1E3A5F] dark:hover:border-sky-400 disabled:opacity-50 cursor-pointer transition-colors"
 >
 Apply Standard Nairobi Rental Terms
 </button>
 </div>

 <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
 Deposit & Payment Terms
 </span>
 <textarea
 rows={2}
 value={termsForm.paymentTerms}
 onChange={(e) =>
 setTermsForm({ ...termsForm, paymentTerms: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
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
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">Damage & Loss Policy</span>
 <textarea
 rows={2}
 value={termsForm.damagePolicy}
 onChange={(e) =>
 setTermsForm({ ...termsForm, damagePolicy: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
 Annual / Multi-Day Rate Policy
 </span>
 <textarea
 rows={2}
 value={termsForm.annualRatePolicy}
 onChange={(e) =>
 setTermsForm({ ...termsForm, annualRatePolicy: e.target.value })
 }
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 </div>

 <div className="flex items-center justify-between gap-4 border-t border-slate-200 dark:border-zinc-800 pt-4">
 {!canEditShopKyc ? (
 <span className="text-xs text-rose-600 dark:text-rose-400">
 {activeMember.name} does not have Shop Profile & KYC edit permission.
 </span>
 ) : (
 <span className="text-xs text-slate-500 dark:text-zinc-400">
 {shopSettingsDirty
 ? 'You have unsaved changes ready to save.'
 : 'All shop profile, KYC, and terms are up to date.'}
 </span>
 )}
 <button
 type="submit"
 disabled={!canEditShopKyc}
 className="rounded-full bg-[#1E3A5F] px-5 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer transition-colors"
 >
 Save Shop, KYC & Terms
 </button>
 </div>
 </div>

 {/* Sticky Unsaved Changes Bar */}
 {shopSettingsDirty && canEditShopKyc && (
 <div
 role="region"
 aria-label="Unsaved shop settings"
 className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-2xl border border-slate-700/80 dark:border-zinc-700 bg-slate-900/95 dark:bg-zinc-900/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md"
 >
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-2">
 <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
 <span className="text-xs font-medium">
 Unsaved Shop & KYC changes
 </span>
 </div>
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={resetShopSettings}
 className="inline-flex h-8 items-center rounded-full border border-slate-700 bg-slate-800 px-3.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer transition-colors"
 >
 Discard
 </button>
 <button
 type="submit"
 className="inline-flex h-8 items-center rounded-full bg-sky-500 px-4 text-xs font-semibold text-zinc-950 hover:bg-sky-400 cursor-pointer transition-colors"
 >
 Save Changes
 </button>
 </div>
 </div>
 </div>
 )}
 </form>
 )}

 </div>
 </div>
 );
};
