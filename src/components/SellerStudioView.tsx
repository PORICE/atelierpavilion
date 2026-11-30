import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
 AlertTriangle,
 ArrowLeft,
 ArrowUpRight,
 BarChart3,
 Bell,
 ChevronDown,
 Check,
 CheckCircle2,
 Clock,
 CreditCard,
 Download,
 ExternalLink,
  Eye,
  EyeOff,
 FileDown,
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
 Pin,
 Plus,
 Printer,
 Search,
 Send,
 ShieldCheck,
 Store,
 Sun,
 Trash2,
 TrendingUp,
 Truck,
 Unlock,
 Upload,
 UserCheck,
 Users,
 X,
} from 'lucide-react';
import { SellerStudioTab, useMarketplace } from '../context/MarketplaceContext';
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
 getCommittedStockConflictForQuote,
 getProductStockAllocation,
 getVendorTeamMembers,
 hasMemberCapability,
 ROLE_PRESET_INFO,
} from '../utils/operations';
import { AP_SURFACES, getCategoryToken } from '../utils/designTokens';
import { AtelierBrandMark } from './AtelierBrandMark';
import { FormalQuoteSheet } from './FormalQuoteSheet';
import { ProductVisual } from './ProductVisual';
import { buildAnalyticsExportRows, SellerAnalyticsTab } from './SellerAnalyticsTab';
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
 estimate_requested: { text: 'New Request', tone: 'text-[#7A5100] dark:text-[#FFD67A]' },
 quote_ready: { text: 'Quote Sent', tone: 'text-[#2545C7] dark:text-[#9DB2FF]' },
 revision_requested: { text: 'Revision Requested', tone: 'text-[#5E35B1] dark:text-[#C5ADFF]' },
 accepted: { text: 'Confirmed', tone: 'text-[#0D6E47] dark:text-[#6EE7B7]' },
 declined: { text: 'Declined', tone: 'text-[#B42318] dark:text-[#FCA5A5]' },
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
 openQuoteExportPage,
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

 const sellerNavItems: { id: SellerStudioTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
 { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
 { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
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

 // Auto-collapse wide workspaces (with manual pin override)
 const WIDE_SELLER_TABS: SellerStudioTab[] = ['builder', 'formats', 'analytics', 'dispatches'];
 const [sidebarPinMode, setSidebarPinMode] = useState<'auto' | 'pinned_open' | 'pinned_collapsed'>('auto');
 const isWideTab = WIDE_SELLER_TABS.includes(sellerTab);
 const sidebarCollapsed =
 sidebarPinMode === 'pinned_collapsed'
 ? true
 : sidebarPinMode === 'pinned_open'
 ? false
 : isWideTab;

 const handleToggleSidebarPin = () => {
 if (sidebarCollapsed) {
 setSidebarPinMode('pinned_open');
 } else if (isWideTab) {
 setSidebarPinMode('auto');
 } else {
 setSidebarPinMode('pinned_collapsed');
 }
 };

 // In-Studio navigation history for the Back button
 const [tabHistory, setTabHistory] = useState<SellerStudioTab[]>([sellerTab]);
 const isNavigatingBackRef = useRef(false);

 useEffect(() => {
 if (isNavigatingBackRef.current) {
 isNavigatingBackRef.current = false;
 return;
 }
 setTabHistory((prev) =>
 prev[prev.length - 1] === sellerTab ? prev : [...prev.slice(-11), sellerTab]
 );
 }, [sellerTab]);

 const handleGoBack = () => {
 if (tabHistory.length > 1) {
 const nextHistory = tabHistory.slice(0, -1);
 const prevTab = nextHistory[nextHistory.length - 1];
 isNavigatingBackRef.current = true;
 setTabHistory(nextHistory);
 setSellerTab(prevTab);
 } else {
 setActiveView('catalog');
 }
 };

 const [dispatchComposerSignal, setDispatchComposerSignal] = useState(0);
 const [teamAddMemberSignal, setTeamAddMemberSignal] = useState(0);
 const [plansSubTab, setPlansSubTab] = useState<'tiers' | 'wallet' | 'ledger'>('tiers');
  const [builderSectionFolder, setBuilderSectionFolder] = useState<'items' | 'fees' | 'format' | 'terms'>('items');
  const [isQuotePreviewExpanded, setIsQuotePreviewExpanded] = useState(true);
  const [showQuotePreviewDrawer, setShowQuotePreviewDrawer] = useState(false);
  const [selectedRfqDetail, setSelectedRfqDetail] = useState<QuoteRequest | null>(null);
  const [shopKycSubTab, setShopKycSubTab] = useState<'identity' | 'kyc' | 'terms'>('identity');

 const [onboardingDismissed, setOnboardingDismissed] = useState(() => {
 try {
 return localStorage.getItem('atelier_seller_onboarding_dismissed') === '1';
 } catch {
 return false;
 }
 });
 const [onboardingExpanded, setOnboardingExpanded] = useState(false);

 const handleExportAnalyticsReport = () => {
 const rows = buildAnalyticsExportRows(
 activeVendor,
 [
 { id: 'm1', label: 'Jul', revenue: Math.round(Math.max(studioStats.confirmedRevenue, 180000) * 0.64), bookings: 3 },
 { id: 'm2', label: 'Aug', revenue: Math.round(Math.max(studioStats.confirmedRevenue, 180000) * 0.72), bookings: 4 },
 { id: 'm3', label: 'Sep', revenue: Math.round(Math.max(studioStats.confirmedRevenue, 180000) * 0.69), bookings: 4 },
 { id: 'm4', label: 'Oct', revenue: Math.round(Math.max(studioStats.confirmedRevenue, 180000) * 0.81), bookings: 5 },
 { id: 'm5', label: 'Nov', revenue: Math.round(Math.max(studioStats.confirmedRevenue, 180000) * 0.885), bookings: 6 },
 { id: 'm6', label: 'Dec', revenue: Math.max(studioStats.confirmedRevenue, 180000), bookings: Math.max(1, studioStats.acceptedCount) },
 ],
 vendorProducts.slice(0, 6).map((p) => ({
 name: p.name,
 category: p.category,
 bookedUnits: Math.min(p.stockQty, Math.max(p.minOrderQty, Math.round(p.stockQty * 0.35))),
 stockQty: p.stockQty,
 utilizationPct: 35,
 revenueKes: p.dailyRate * Math.max(p.minOrderQty, 2),
 })),
 [
 { label: 'RFQs Received', count: vendorQuotes.length, valueKes: studioStats.incomingBaselineKes + studioStats.quotedPipelineKes + studioStats.confirmedRevenue, ratePct: 100 },
 { label: 'Confirmed Bookings', count: studioStats.acceptedCount, valueKes: studioStats.confirmedRevenue, ratePct: vendorQuotes.length ? Math.round((studioStats.acceptedCount / vendorQuotes.length) * 100) : 0 },
 ]
 );
 downloadCsv(`atelier-analytics-${activeVendor.id}-${todayIso}.csv`, rows);
 showToast('Company analytics report downloaded');
 };

 const contextualAction = useMemo(() => {
 switch (sellerTab) {
 case 'dashboard':
 return {
 label: 'View Analytics',
 Icon: BarChart3,
 disabled: false,
 onClick: () => setSellerTab('analytics'),
 };
 case 'analytics':
 return {
 label: 'Export Report',
 Icon: Download,
 disabled: false,
 onClick: handleExportAnalyticsReport,
 };
 case 'requests': {
 const targetQuote =
 vendorQuotes.find((q) => q.status === 'estimate_requested' || q.status === 'revision_requested') ??
 vendorQuotes[0];
 return {
 label: targetQuote ? 'Open Quote Builder' : 'Export RFQs CSV',
 Icon: targetQuote ? FileText : Download,
 disabled: false,
 onClick: () => {
 if (targetQuote) {
 setSelectedQuoteId(targetQuote.id);
 setSellerTab('builder');
 } else {
 handleDownloadOrders();
 }
 },
 };
 }
 case 'builder':
 return {
 label: activeBuilderQuote ? 'Export Quote PDF' : 'Browse RFQs',
 Icon: activeBuilderQuote ? FileDown : Inbox,
 disabled: false,
 onClick: () => {
 if (activeBuilderQuote) {
 openQuoteExportPage(activeBuilderQuote.id);
 } else {
 setSellerTab('requests');
 }
 },
 };
 case 'formats':
 return {
 label: 'Preview in Builder',
 Icon: FileText,
 disabled: false,
 onClick: () => setSellerTab('builder'),
 };
 case 'inventory':
 return {
 label: 'Add Product',
 Icon: Plus,
 disabled: !canManageInventory,
 onClick: () => openProductEditor(null),
 };
 case 'dispatches':
 return {
 label: 'Log Dispatch',
 Icon: Truck,
 disabled: !canManageDispatches,
 onClick: () => setDispatchComposerSignal((c) => c + 1),
 };
 case 'alerts':
 return {
 label: 'Open Dispatches',
 Icon: Truck,
 disabled: false,
 onClick: () => setSellerTab('dispatches'),
 };
 case 'team':
 return {
 label: 'Add Team Member',
 Icon: Users,
 disabled: !canManageTeam,
 onClick: () => setTeamAddMemberSignal((c) => c + 1),
 };
 case 'plans':
 return {
 label: canManageBilling ? 'Top Up KES 3,000' : 'Export Ledger',
 Icon: canManageBilling ? CreditCard : Download,
 disabled: false,
 onClick: () => {
 if (canManageBilling) {
 topUpVendorWallet(activeVendor.id, 3000);
 } else {
 handleDownloadBillingLedger();
 }
 },
 };
 case 'shop_kyc':
 return {
 label: 'Public Storefront',
 Icon: ExternalLink,
 disabled: false,
 onClick: () => openVendorProfile(activeVendor.id),
 };
 default:
 return {
 label: 'Add Product',
 Icon: Plus,
 disabled: !canManageInventory,
 onClick: () => openProductEditor(null),
 };
 }
 }, [
 sellerTab,
 vendorQuotes,
 activeBuilderQuote,
 canManageInventory,
 canManageDispatches,
 canManageTeam,
 canManageBilling,
 activeVendor.id,
 ]);

 const ContextualIcon = contextualAction.Icon;

 return (
 <div className="flex min-h-screen bg-transparent">
 {/* Pinned Floating Pill Sidebar */}
 <aside
 aria-label="Seller Studio sidebar"
 className={`no-print sticky top-4 hidden h-[calc(100vh-2rem)] my-4 ml-4 shrink-0 flex-col rounded-[28px] border border-[#CBD2DE] dark:border-[#272B36] bg-white/95 dark:bg-[#181B22]/95 backdrop-blur-xl shadow-[0_14px_40px_rgba(32,35,43,0.10)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.48)] transition-[width] duration-200 z-30 lg:flex ${
 sidebarCollapsed ? 'w-[74px]' : 'w-[244px]'
 }`}
 >
 {/* Sidebar Header: Brand Mark & Pin/Collapse Toggle */}
 <div className={`px-3.5 pt-4 pb-3 border-b border-[#CBD2DE]/75 dark:border-[#272B36] flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'}`}>
 {!sidebarCollapsed && (
 <div className="flex items-center gap-2.5 min-w-0">
 {activeVendor.logoDataUrl ? (
 <img
 src={activeVendor.logoDataUrl}
 alt={`${activeVendor.name} logo`}
 referrerPolicy="no-referrer"
 className="h-9 w-9 shrink-0 rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] object-contain p-0.5 shadow-xs"
 />
 ) : (
 <div className="h-9 w-9 shrink-0 rounded-2xl bg-[#3157E8] text-white flex items-center justify-center text-sm font-bold shadow-[0_2px_8px_rgba(49,87,232,0.24)]">
 {activeVendor.name.charAt(0)}
 </div>
 )}
 <div className="min-w-0">
 <p className="truncate text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
 {activeVendor.name}
 </p>
 <p className={`truncate text-[11px] font-medium flex items-center gap-1 ${
 activeVendor.kycStatus === 'verified'
 ? 'text-[#0D6E47] dark:text-[#6EE7B7]'
 : 'text-[#7A5100] dark:text-[#FFD67A]'
 }`}>
 {activeVendor.kycStatus === 'verified' ? (
 <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
 ) : (
 <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
 )}
 <span className="truncate">
 {activeVendor.kycStatus === 'verified' ? 'Verified' : 'Pending KYC'} · {activePlan.name}
 </span>
 </p>
 </div>
 </div>
 )}
 <button
 type="button"
 onClick={handleToggleSidebarPin}
 aria-label={sidebarCollapsed ? 'Pin sidebar open' : 'Collapse sidebar'}
 aria-expanded={!sidebarCollapsed}
 aria-controls="seller-studio-nav"
 title={
 sidebarCollapsed
 ? 'Pin sidebar open (auto-collapsed for wide views)'
 : isWideTab
 ? 'Unpin to restore auto-collapse'
 : 'Collapse sidebar'
 }
 className="group relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#20232B] dark:hover:text-[#F4F5F7] cursor-pointer transition-colors"
 >
 {sidebarCollapsed ? (
 <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
 ) : isWideTab && sidebarPinMode === 'pinned_open' ? (
 <Pin className="h-3.5 w-3.5 text-[#3157E8] dark:text-[#8BA3FF]" aria-hidden="true" />
 ) : (
 <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
 )}
 </button>
 </div>

 {/* Navigation Items inside Pinned Pill */}
 <nav
 id="seller-studio-nav"
 aria-label="Seller Studio sections"
 className={`flex flex-1 flex-col gap-1 px-2.5 py-3 ${sidebarCollapsed ? 'overflow-visible' : 'overflow-y-auto scrollbar-none'}`}
 >
 {sellerNavItems.map(({ id, label, Icon }) => {
 const active = sellerTab === id;
 const badge =
 id === 'requests' && vendorQuotes.filter((q) => q.status === 'estimate_requested').length > 0
 ? vendorQuotes.filter((q) => q.status === 'estimate_requested').length
 : id === 'alerts' && activeVendorAlertCount > 0
 ? activeVendorAlertCount
 : id === 'dispatches' && vendorDispatches.filter((d) => d.status !== 'returned').length > 0
 ? vendorDispatches.filter((d) => d.status !== 'returned').length
 : null;
 return (
 <button
 key={id}
 type="button"
 onClick={() => setSellerTab(id)}
 aria-label={sidebarCollapsed ? label : undefined}
 aria-current={active ? 'page' : undefined}
 className={`group relative flex items-center gap-3 rounded-full px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
 active
 ? 'bg-[#3157E8] text-white shadow-[0_3px_10px_rgba(49,87,232,0.26)]'
 : 'text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
 } ${sidebarCollapsed ? 'justify-center px-0 h-10 w-10 mx-auto' : ''}`}
 >
 <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
 {!sidebarCollapsed ? (
 <>
 <span className="truncate flex-1 text-left">{label}</span>
 {badge !== null && (
 <span
 className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums ${
 active
 ? 'bg-white/20 text-white'
 : id === 'alerts'
 ? 'bg-[#F05252]/12 text-[#B42318] dark:bg-[#F05252]/20 dark:text-[#FCA5A5]'
 : 'bg-[#3157E8]/12 text-[#2545C7] dark:bg-[#3157E8]/20 dark:text-[#9DB2FF]'
 }`}
 >
 {badge}
 </span>
 )}
 </>
 ) : (
 <>
 {badge !== null && (
 <span
 aria-hidden="true"
 className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${
 id === 'alerts' ? 'bg-[#F05252]' : 'bg-[#FFC247]'
 }`}
 />
 )}
 <span
 role="tooltip"
 className="pointer-events-none absolute left-full top-1/2 z-50 ml-3.5 -translate-y-1/2 inline-flex items-center gap-2 rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-[#20232B] dark:bg-[#F4F5F7] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#20232B] shadow-[0_6px_18px_rgba(0,0,0,0.22)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150 whitespace-nowrap"
 >
 <span>{label}</span>
 {badge !== null && (
 <span className="font-mono text-[10px] opacity-80 tabular-nums">
 ({badge})
 </span>
 )}
 </span>
 </>
 )}
 </button>
 );
 })}
 </nav>

 {/* Subtle Auto-Collapse Pin Status Footer */}
 <div className="border-t border-[#CBD2DE]/75 dark:border-[#272B36] px-3 py-3 flex items-center justify-center">
 {sidebarCollapsed ? (
 <button
 type="button"
 onClick={() => setSidebarPinMode('pinned_open')}
 title={isWideTab ? 'Auto-collapsed for wide view · Click to pin open' : 'Sidebar collapsed · Click to expand'}
 aria-label="Pin sidebar open"
 className="group relative flex h-8 w-8 items-center justify-center rounded-full text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#3157E8] dark:hover:text-[#8BA3FF] cursor-pointer transition-colors"
 >
 <Pin className="h-3.5 w-3.5" aria-hidden="true" />
 <span
 role="tooltip"
 className="pointer-events-none absolute left-full top-1/2 z-50 ml-3.5 -translate-y-1/2 rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-[#20232B] dark:bg-[#F4F5F7] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#20232B] shadow-[0_6px_18px_rgba(0,0,0,0.22)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 whitespace-nowrap"
 >
 {isWideTab ? 'Wide view · Pin open' : 'Expand sidebar'}
 </span>
 </button>
 ) : (
 <button
 type="button"
 onClick={() => setSidebarPinMode(sidebarPinMode === 'pinned_open' ? 'auto' : 'pinned_open')}
 className="flex w-full items-center justify-between gap-2 rounded-full bg-[#F3F0EA] dark:bg-[#111318] px-3 py-1.5 text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7] cursor-pointer transition-colors"
 >
 <span className="flex items-center gap-1.5 truncate">
 <Pin className={`h-3 w-3 shrink-0 ${sidebarPinMode === 'pinned_open' ? 'text-[#3157E8] dark:text-[#8BA3FF]' : ''}`} aria-hidden="true" />
 <span className="truncate">
 {sidebarPinMode === 'pinned_open' ? 'Pinned Open' : 'Auto-Collapse Wide'}
 </span>
 </span>
 <span className="font-mono text-[10px] uppercase opacity-75">
 {sidebarPinMode === 'pinned_open' ? 'On' : 'Auto'}
 </span>
 </button>
 )}
 </div>
 </aside>

 {/* Main content */}
 <div className="min-w-0 flex-1 px-4 sm:px-6 py-6 lg:px-8 bg-transparent">
 {/* Top Header Bar with Shop Switcher, Role Switcher & Direct Action Buttons */}
 <header className="no-print mb-6 flex flex-col gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-5 xl:flex-row xl:items-center xl:justify-between">
 <div className="flex flex-wrap items-center gap-4 min-w-0">
 <div className="min-w-0">
 <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#3157E8] dark:text-[#8BA3FF] mb-0.5">
 <AtelierBrandMark className="h-4 w-4 shrink-0" />
 <span>Seller Studio</span>
 <span aria-hidden="true">·</span>
 <span className="truncate max-w-[180px] text-[#525C6E] dark:text-[#9CA3AF]">{activeVendor.city}</span>
 </div>
 <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 {currentSection?.label}
 </h1>
 </div>

 {/* Header-Mounted Shop & Role Switcher Pills */}
 <div className="flex flex-wrap items-center gap-2">
 <div className="relative inline-flex items-center rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] pl-3 pr-7 h-9 shadow-xs focus-within:border-[#3157E8]">
 <Store className="h-3.5 w-3.5 shrink-0 text-[#3157E8] dark:text-[#8BA3FF]" aria-hidden="true" />
 <select
 aria-label="Active shop"
 value={activeVendor.id}
 onChange={(e) => {
 setActiveVendorId(e.target.value);
 setSelectedQuoteId(null);
 }}
 className="h-full appearance-none bg-transparent pl-2 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] focus:outline-none cursor-pointer max-w-[180px] truncate"
 >
 {vendors.map((v) => (
 <option key={v.id} value={v.id}>
 {v.name}
 </option>
 ))}
 </select>
 <ChevronDown
 className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]"
 aria-hidden="true"
 />
 </div>

 <div className="relative inline-flex items-center rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] pl-3 pr-7 h-9 shadow-xs focus-within:border-[#3157E8]">
 <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#8055D9] dark:text-[#C5ADFF]" aria-hidden="true" />
 <select
 aria-label="Active operator"
 value={activeMember.id}
 onChange={(e) => setActiveTeamMember(activeVendor.id, e.target.value)}
 className="h-full appearance-none bg-transparent pl-2 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] focus:outline-none cursor-pointer max-w-[200px] truncate"
 >
 {teamMembers.map((m) => (
 <option key={m.id} value={m.id}>
 {m.name} ({ROLE_PRESET_INFO[m.rolePreset]?.label ?? m.rolePreset})
 </option>
 ))}
 </select>
 <ChevronDown
 className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]"
 aria-hidden="true"
 />
 </div>
 </div>
 </div>

 {/* Direct Header Controls: Back · Storefront · Theme · Page-Specific Action */}
 <div className="flex flex-wrap items-center gap-2 shrink-0">
 <button
 type="button"
 onClick={handleGoBack}
 className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
 >
 <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Back</span>
 </button>

 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
 >
 <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Storefront</span>
 </button>

 <button
 type="button"
 onClick={(e) => toggleTheme(e)}
 aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dim mode'}
 title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dim mode'}
 className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
 >
 {theme === 'dark' ? (
 <Sun className="h-3.5 w-3.5 text-[#FFC247]" aria-hidden="true" />
 ) : (
 <Moon className="h-3.5 w-3.5 text-[#525C6E]" aria-hidden="true" />
 )}
 <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dim'}</span>
 </button>

 <button
 type="button"
 disabled={contextualAction.disabled}
 onClick={contextualAction.onClick}
 className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs whitespace-nowrap shrink-0 disabled:opacity-50 ${AP_SURFACES.btnPrimary}`}
 >
 <ContextualIcon className="h-3.5 w-3.5" aria-hidden="true" />
 <span>{contextualAction.label}</span>
 </button>
 </div>
 </header>

 {/* Pending KYC Warning Banner */}
 {activeVendor.kycStatus === 'pending' && (
 <div className="no-print mb-6 flex flex-col gap-3 rounded-2xl border border-[#FFC247]/65 bg-[#FFC247]/14 dark:border-[#FFC247]/40 dark:bg-[#FFC247]/10 p-4 sm:flex-row sm:items-center sm:justify-between shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
 <div className="flex items-start gap-3 text-xs text-[#20232B] dark:text-[#F4F5F7]">
 <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B27400] dark:text-[#FFC247]" aria-hidden="true" />
 <div>
 <p className="font-bold text-[#7A5100] dark:text-[#FFD67A]">
 KYC Verification Pending for {activeVendor.name}
 </p>
 <p className="mt-0.5 text-[#20232B]/85 dark:text-[#F4F5F7]/85">
 You can save product drafts and edit terms now. Public catalog publishing
 and RFQ unlocking activate once KYC is verified.
 </p>
 </div>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <button
 type="button"
 onClick={() => setSellerTab('shop_kyc')}
 className={`rounded-xl px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Review KYC
 </button>
 <button
 type="button"
 disabled={!canEditShopKyc}
 onClick={() => approveDemoKyc(activeVendor.id)}
 className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnSuccessGreen}`}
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
 className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
 : 'border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
 }`}
 >
 <Icon className="h-3.5 w-3.5" aria-hidden="true" />
 <span>{label}</span>
 {badge !== null && (
 <span className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums ${
 active
 ? 'bg-white/20 text-white'
 : id === 'alerts'
 ? 'bg-[#F05252]/12 text-[#B42318] dark:text-[#FCA5A5]'
 : 'bg-[#3157E8]/12 text-[#2545C7] dark:text-[#9DB2FF]'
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
 <div className={`p-4 sm:p-5 ${AP_SURFACES.card}`}>
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => setOnboardingExpanded((v) => !v)}
 aria-expanded={onboardingExpanded}
 className="flex flex-1 items-center gap-2 text-left cursor-pointer"
 >
 <span className="text-base sm:text-lg font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Getting started
 </span>
 <span className="font-mono text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {[
 !!activeVendor,
 activeVendor?.kycStatus === 'verified',
 vendorProducts.length > 0,
 !!activeVendor?.quoteTemplateId,
 vendorDispatches.length > 0,
 ].filter(Boolean).length} of 5 done
 </span>
 <ChevronDown
 className={`h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF] transition-transform ${onboardingExpanded ? 'rotate-180' : ''}`}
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
 className="flex h-7 w-7 items-center justify-center rounded-lg text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </div>
 <div className="mt-3 h-1.5 rounded-full bg-[#CBD2DE] dark:bg-[#272B36]">
 <div
 className="h-full rounded-full bg-[#3157E8] transition-all"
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
 ? 'bg-[#16A36A] text-white'
 : 'border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF]'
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
 ? 'text-[#525C6E] dark:text-[#9CA3AF] line-through'
 : 'text-[#20232B] dark:text-[#F4F5F7]'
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

 {/* High-Level Business KPI Grid (Uncluttered Executive Metrics) */}
 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
 {/* Card 1: Total Earnings */}
 <div className={`p-5 transition-shadow hover:shadow-[0_6px_18px_rgba(49,87,232,0.08)] ${AP_SURFACES.card}`}>
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
 Total Earnings
 </p>
 <div className="h-9 w-9 rounded-xl bg-[#16A36A]/12 dark:bg-[#16A36A]/20 flex items-center justify-center text-[#0D6E47] dark:text-[#6EE7B7]">
 <CreditCard className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(studioStats.confirmedRevenue)}
 </p>
 <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E47] dark:text-[#6EE7B7]">
 <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
 <span>+13% from last month</span>
 </p>
 </div>

 {/* Card 2: Pending RFQs */}
 <div className={`p-5 transition-shadow hover:shadow-[0_6px_18px_rgba(49,87,232,0.08)] ${AP_SURFACES.card}`}>
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
 Pending RFQs
 </p>
 <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${
 studioStats.pending > 0
 ? 'bg-[#FFC247]/22 text-[#7A5100] dark:bg-[#FFC247]/20 dark:text-[#FFD67A]'
 : 'bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF]'
 }`}>
 <Inbox className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {studioStats.pending}
 </p>
 <p className="mt-2.5 truncate text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {studioStats.lockedPending > 0
 ? `${studioStats.lockedPending} awaiting unlock · ${formatCurrency(activePlan.rfqUnlockFeeKes)} fee`
 : `${vendorQuotes.length} total RFQs received`}
 </p>
 </div>

 {/* Card 3: Active Listings */}
 <div className={`p-5 transition-shadow hover:shadow-[0_6px_18px_rgba(49,87,232,0.08)] ${AP_SURFACES.card}`}>
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
 Catalog Inventory
 </p>
 <div className="h-9 w-9 rounded-xl bg-[#8055D9]/12 dark:bg-[#8055D9]/22 flex items-center justify-center text-[#5E35B1] dark:text-[#C5ADFF]">
 <Package className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <div className="mt-2 flex items-baseline gap-1.5">
 <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {studioStats.activeSkus}
 </p>
 <span className="text-xs font-mono text-[#525C6E] dark:text-[#9CA3AF]">
 / {activePlan.maxActiveProducts ?? '∞'} cap
 </span>
 </div>
 <p className="mt-2.5 truncate text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {studioStats.totalStockUnits.toLocaleString('en-KE')} items on shelf
 </p>
 </div>

 {/* Card 4: Wallet Balance */}
 <div className={`p-5 transition-shadow hover:shadow-[0_6px_18px_rgba(49,87,232,0.08)] ${AP_SURFACES.card}`}>
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
 Ata Wallet
 </p>
 <div className="h-9 w-9 rounded-xl bg-[#3157E8]/12 dark:bg-[#3157E8]/20 flex items-center justify-center text-[#2545C7] dark:text-[#9DB2FF]">
 <ShieldCheck className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(activeVendor.walletBalance)}
 </p>
 <p className="mt-2.5 truncate text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 Covers {activePlan.rfqUnlockFeeKes > 0 ? Math.floor(activeVendor.walletBalance / activePlan.rfqUnlockFeeKes) : 0} RFQ unlocks ({activePlan.name})
 </p>
 </div>
 </div>

 {/* 2-Column Analytical & Operational Grid */}
 <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
 {/* Left: Revenue Pipeline & Actionable RFQ Queue */}
 <div className="space-y-6 lg:col-span-7">
 {/* Revenue & Quotation Pipeline */}
 <div className={`p-6 ${AP_SURFACES.card}`}>
 <div className="flex items-baseline justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4">
 <div>
 <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Revenue & Quotation Pipeline
 </h2>
 <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Total pipeline:{' '}
 <span className="font-mono font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(studioStats.confirmedRevenue + studioStats.quotedPipelineKes + studioStats.incomingBaselineKes)}
 </span>
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('requests')}
 className="inline-flex items-center gap-1 text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline cursor-pointer"
 >
 <span>Manage RFQs</span>
 <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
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
 dotClass: 'bg-[#16A36A]',
 barClass: 'bg-[#16A36A]',
 },
 {
 label: 'Issued Quotes Awaiting Client',
 count: studioStats.ready,
 amount: studioStats.quotedPipelineKes,
 dotClass: 'bg-[#3157E8]',
 barClass: 'bg-[#3157E8]',
 },
 {
 label: 'Open RFQ Baseline',
 count: studioStats.pending,
 amount: studioStats.incomingBaselineKes,
 dotClass: 'bg-[#FFC247]',
 barClass: 'bg-[#FFC247]',
 },
 ];
 return (
 <div className="mt-5 space-y-4">
 {/* Segmented multi-colored pipeline bar */}
 <div className="h-3 w-full overflow-hidden rounded-full bg-[#F3F0EA] dark:bg-[#111318] border border-[#CBD2DE] dark:border-[#272B36] flex gap-0.5 p-0.5">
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
 <div key={stage.label} className={`p-3 ${AP_SURFACES.panel}`}>
 <div className="flex items-center gap-1.5 mb-1.5">
 <span className={`h-2.5 w-2.5 rounded-full ${stage.dotClass}`} />
 <span className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF] truncate">
 {stage.label}
 </span>
 </div>
 <p className="text-lg font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(stage.amount)}
 </p>
 <p className="text-[11px] font-mono text-[#525C6E] dark:text-[#9CA3AF] mt-0.5 tabular-nums">
 {stage.count} {stage.count === 1 ? 'order' : 'orders'} · {pct}%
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
 <div className={`overflow-hidden ${AP_SURFACES.card}`}>
 <div className="flex items-center justify-between border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-5 py-3.5">
 <h2 className="text-xs font-bold tracking-wide text-[#20232B] dark:text-[#F4F5F7]">
 Recent RFQs & Confirmed Bookings
 </h2>
 <button
 type="button"
 onClick={() => setSellerTab('requests')}
 className="text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline cursor-pointer"
 >
 Manage All ({vendorQuotes.length})
 </button>
 </div>

 {vendorQuotes.length === 0 ? (
 <div className="p-8 text-center">
 <p className="text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 No quote requests received yet
 </p>
 <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Verify your shop KYC and publish listings so event planners can
 request quotes from {activeVendor.name}.
 </p>
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Recent vendor quotes</caption>
 <thead>
 <tr className="border-b border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF]">
 <th scope="col" className="py-2.5 px-5 font-semibold">Event</th>
 <th scope="col" className="py-2.5 px-3 font-semibold">Status</th>
 <th scope="col" className="py-2.5 px-3 text-right font-semibold">
 Value (KES)
 </th>
 <th scope="col" className="py-2.5 px-5 text-right font-semibold">Next</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-[#CBD2DE] dark:divide-[#272B36]">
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
 <tr key={q.id} className="hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]/60 transition-colors">
 <td className="py-3 px-5">
 <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 {q.eventContext.eventName}
 </p>
 <p className="text-[11px] font-mono text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {q.id} · {formatDateShort(q.eventContext.startDate)}
 </p>
 </td>
 <td className="py-3 px-3">
 <StatusBadge status={q.status} label={statusMeta.text} />
 </td>
 <td className="py-3 px-3 text-right font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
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
 className="font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline whitespace-nowrap cursor-pointer"
 >
 Open Builder
 </button>
 ) : (
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(q.id)}
 className="font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline disabled:opacity-45 whitespace-nowrap cursor-pointer"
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
 <div className={`p-6 ${AP_SURFACES.card}`}>
 <div className="flex items-baseline justify-between gap-3">
 <div>
 <h2 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Inventory by Category
 </h2>
 <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Active listings and average 1-day KES rates
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('inventory')}
 className="text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
 >
 Inventory →
 </button>
 </div>

 {categoryBreakdown.length === 0 ? (
 <div className="mt-5 border-t border-[#CBD2DE] dark:border-[#272B36] pt-5 text-center">
 <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 No active catalog listings yet for {activeVendor.name}.
 </p>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(null)}
 className={`mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 Post First Product
 </button>
 </div>
 ) : (
 <dl className="mt-4 divide-y divide-[#CBD2DE] dark:divide-[#272B36] text-xs">
 {categoryBreakdown.map((row) => {
 const catToken = getCategoryToken(row.category);
 const CatIcon = catToken.icon;
 return (
 <div
 key={row.category}
 className="flex items-center justify-between gap-3 py-2.5"
 >
 <div className="flex items-center gap-2.5 min-w-0">
 <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${catToken.iconBoxClass}`}>
 <CatIcon className="h-4 w-4" aria-hidden="true" />
 </span>
 <div className="min-w-0">
 <dt className="truncate font-semibold text-[#20232B] dark:text-[#F4F5F7]">{row.category}</dt>
 <dd className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {row.activeCount}{' '}
 {row.activeCount === 1 ? 'listing' : 'listings'} ·{' '}
 {row.totalUnits.toLocaleString('en-KE')} units
 </dd>
 </div>
 </div>
 <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums shrink-0">
 Avg {formatCurrency(Math.round(row.rateSum / row.activeCount))}/d
 </span>
 </div>
 );
 })}
 </dl>
 )}
 </div>

 {/* Upcoming Setups & Active Dispatches */}
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <div className="flex items-baseline justify-between gap-3">
 <div>
 <h2 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Upcoming Setups & Collections
 </h2>
 <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 <span className="font-semibold text-[#0D6E47] dark:text-[#6EE7B7]">
 {studioStats.availableUnits.toLocaleString('en-KE')} available
 </span>{' '}
 · {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out on site
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('alerts')}
 className="text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
 >
 Alerts ({activeVendorAlertCount}) →
 </button>
 </div>

 {vendorDispatches.filter((d) => d.status !== 'returned').length ===
 0 ? (
 <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 No active rental dispatches yet. Accepted quotes or manual
 bookings appear here automatically.
 </p>
 ) : (
 <div className="divide-y divide-[#CBD2DE] dark:divide-[#272B36] text-xs">
 {vendorDispatches
 .filter((d) => d.status !== 'returned')
 .slice(0, 4)
 .map((d) => (
 <div
 key={d.id}
 className="flex items-start justify-between gap-3 py-2.5"
 >
 <div className="min-w-0">
 <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7] truncate">
 {d.eventName}
 </p>
 <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {d.renterName} · Collect{' '}
 {formatDateShort(d.collectionDate)}
 </p>
 </div>
 <span className="font-mono font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums shrink-0">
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
 className={`rounded-xl px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Manage Dispatches
 </button>
 <button
 type="button"
 onClick={() => openVendorProfile(activeVendor.id)}
 className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
 View Storefront
 </button>
 </div>
 </div>

 {/* Storefront Operations & Quick Links */}
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <h2 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Storefront & Account Controls
 </h2>

 <dl className="divide-y divide-[#CBD2DE] dark:divide-[#272B36] text-xs">
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#525C6E] dark:text-[#9CA3AF]">KYC Verification</dt>
 <dd>
 <StatusBadge
 status={activeVendor.kycStatus === 'verified' ? 'verified' : 'pending'}
 label={activeVendor.kycStatus === 'verified' ? 'Verified Partner' : 'Pending Review'}
 />
 </dd>
 </div>
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Monthly Listing Plan</dt>
 <dd className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {activePlan.name} ({formatCurrency(activePlan.monthlyPriceKes)}/mo)
 </dd>
 </div>
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Active Operator</dt>
 <dd className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 {activeMember.name} · {ROLE_PRESET_INFO[activeMember.rolePreset].label}
 </dd>
 </div>
 </dl>

 <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
 <button
 type="button"
 onClick={() => setSellerTab('team')}
 className={`rounded-xl px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Team & Permissions
 </button>
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className={`rounded-xl px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Manage Plan & Wallet
 </button>
 </div>
 </div>
 </div>
 </div>
 </section>
 )}

 {/* TAB: COMPANY ANALYTICS */}
 {sellerTab === 'analytics' && (
 <SellerAnalyticsTab
 activeVendor={activeVendor}
 vendorQuotes={vendorQuotes}
 vendorProducts={vendorProducts}
 vendorDispatches={vendorDispatches}
 onOpenInventory={() => setSellerTab('inventory')}
 onOpenRfqs={() => setSellerTab('requests')}
 onExportToast={(msg) => showToast(msg)}
 />
 )}

 {/* TAB 1: QUOTE REQUESTS TABLE */}
 {sellerTab === 'requests' && (
 <section className="mt-6 space-y-4">
 {!canApproveQuotes && (
 <div className={`flex items-center gap-2.5 px-5 py-3.5 text-xs text-[#525C6E] dark:text-[#9CA3AF] ${AP_SURFACES.card}`}>
 <Lock className="h-4 w-4 shrink-0 text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true" />
 <p>
 <strong className="text-[#20232B] dark:text-[#F4F5F7]">{activeMember.name}</strong> has
 view-only RFQ access. Unlocking RFQs and approving or sending final
 quotations requires the{' '}
 <strong className="text-[#20232B] dark:text-[#F4F5F7]">Approve & Send Quotes</strong>{' '}
 capability.
 </p>
 </div>
 )}

 {vendorQuotes.length > 0 && (
 <div className={`flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between ${AP_SURFACES.card}`}>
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
 className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
 active
 ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
 : 'border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#3157E8]/40 hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/80' : 'text-[#525C6E] dark:text-[#9CA3AF]'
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
 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]"
 aria-hidden="true"
 />
 <input
 type="text"
 value={rfqSearchQuery}
 onChange={(e) => setRfqSearchQuery(e.target.value)}
 placeholder="Search event, client, or ID..."
 aria-label="Search quote requests"
 className={`h-9 w-full pl-8 pr-8 text-xs ${AP_SURFACES.input}`}
 />
 {rfqSearchQuery && (
 <button
 type="button"
 aria-label="Clear quote search"
 onClick={() => setRfqSearchQuery('')}
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#525C6E] hover:text-[#20232B] dark:text-[#9CA3AF] dark:hover:text-[#F4F5F7] cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 <button
 type="button"
 onClick={handleDownloadOrders}
 className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 <span className="hidden sm:inline">Export CSV</span>
 </button>
 </div>
 </div>
 )}

 <div className={`overflow-hidden ${AP_SURFACES.card}`}>
 {vendorQuotes.length === 0 ? (
 <div className="p-12 text-center">
 <h2 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 No quote requests yet for {activeVendor.name}
 </h2>
 <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
 When planners submit their Quote Bag with your items, RFQs appear here
 ready to unlock and quote.
 </p>
 </div>
 ) : filteredVendorQuotes.length === 0 ? (
 <div className="p-12 text-center space-y-3">
 <p className="text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 No quote requests match your current filter
 </p>
 <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Try clearing your search query or switching to All status tabs.
 </p>
 <button
 type="button"
 onClick={() => {
 setRfqStatusFilter('all');
 setRfqSearchQuery('');
 }}
 className={`inline-flex items-center rounded-xl px-4 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Clear filters
 </button>
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-sm">
 <caption className="sr-only">Vendor quote requests</caption>
 <thead>
 <tr className="border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
 <th scope="col" className="py-3 px-5">Quote ID</th>
 <th scope="col" className="py-3 px-4">Event & Planner</th>
 <th scope="col" className="py-3 px-4">Dates</th>
 <th scope="col" className="py-3 px-4">Status</th>
 <th scope="col" className="py-3 px-4 text-right">
 Baseline Est.
 </th>
 <th scope="col" className="py-3 px-4 text-right">
 Final Quote
 </th>
 <th scope="col" className="py-3 px-5 text-right">Action</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-[#CBD2DE] dark:divide-[#272B36]">
 {filteredVendorQuotes.map((q) => {
 const totals = calculateSellerQuoteTotals(
 q.lineItems,
 q.sellerQuote
 );
 const statusMeta = QUOTE_STATUS_LABEL[q.status];
 const unlocked = q.isUnlockedBySeller !== false;
 const syncedDispatch =
 q.status === 'accepted'
 ? dispatches.find((d) => d.quoteId === q.id)
 : undefined;
 return (
 <tr key={q.id} className="hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]/60 transition-colors">
 <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {q.id}
 </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedRfqDetail(q)}
                              className="font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#3157E8] dark:hover:text-[#8BA3FF] text-left cursor-pointer transition-colors"
                            >
                              {q.eventContext.eventName}
                            </button>
                            <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                              {unlocked
                                ? `${q.renterName} · ${q.lineItems.length} items`
                                : `${q.eventContext.venueAddress} · Contacts masked`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedRfqDetail(q)}
                            className="text-[11px] font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline whitespace-nowrap cursor-pointer shrink-0"
                          >
                            Details →
                          </button>
                        </div>
                      </td>
 <td className="py-3.5 px-4 text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums whitespace-nowrap">
 {formatDateShort(q.eventContext.startDate)}
 </td>
 <td className="py-3.5 px-4">
 <div className="flex flex-col items-start gap-1">
 <StatusBadge status={q.status} label={statusMeta.text} />
 {syncedDispatch && (
 <span className="font-mono text-[10px] font-semibold text-[#0D6E47] dark:text-[#6EE7B7]">
 Synced {syncedDispatch.id}
 </span>
 )}
 </div>
 </td>
 <td className="py-3.5 px-4 text-right font-mono text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {formatCurrency(q.estimateSummary.estimatedTotal)}
 </td>
 <td className="py-3.5 px-4 text-right font-mono text-xs font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {unlocked ? formatCurrency(totals.finalTotal) : 'Locked'}
 </td>
 <td className="py-3.5 px-5 text-right">
 {unlocked ? (
 <div className="inline-flex items-center justify-end gap-1.5">
 {syncedDispatch && (
 <button
 type="button"
 onClick={() => setSellerTab('dispatches')}
 className="inline-flex items-center gap-1 rounded-xl border border-[#16A36A]/35 bg-[#16A36A]/12 px-2.5 py-1.5 text-[11px] font-semibold text-[#0D6E47] dark:text-[#6EE7B7] hover:bg-[#16A36A]/20 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
 >
 <Truck className="h-3 w-3" aria-hidden="true" />
 View Dispatch
 </button>
 )}
 <button
 type="button"
 onClick={() => {
 setSelectedQuoteId(q.id);
 setSellerTab('builder');
 }}
 className={`rounded-xl px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnTertiary}`}
 >
 {q.status === 'estimate_requested' ? 'Prepare Quote' : 'Open Quote'}
 </button>
 </div>
 ) : (
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(q.id)}
 className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnPrimary}`}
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
 
            {/* RFQ Detail Slide-Over Drawer */}
            {selectedRfqDetail && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="RFQ details"
                className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs p-4"
              >
                <div className={`w-full max-w-lg h-[calc(100vh-2rem)] overflow-y-auto rounded-3xl p-6 shadow-2xl ${AP_SURFACES.card} space-y-5 animate-in slide-in-from-right duration-200`}>
                  <div className="flex items-center justify-between border-b border-[#CBD2DE] dark:border-[#272B36] pb-4">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#3157E8] dark:text-[#8BA3FF]">
                        {selectedRfqDetail.id}
                      </span>
                      <h3 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                        {selectedRfqDetail.eventContext.eventName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedRfqDetail(null)}
                      aria-label="Close drawer"
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-[#525C6E] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div className={`p-3.5 space-y-2 ${AP_SURFACES.panel}`}>
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">Client & Contact Info</p>
                        <StatusBadge status={selectedRfqDetail.status} label={QUOTE_STATUS_LABEL[selectedRfqDetail.status].text} />
                      </div>
                      {selectedRfqDetail.isUnlockedBySeller !== false ? (
                        <p className="text-[#525C6E] dark:text-[#9CA3AF]">
                          {selectedRfqDetail.renterName} · {selectedRfqDetail.renterPhone} · {selectedRfqDetail.renterEmail}
                        </p>
                      ) : (
                        <p className="text-[#7A5100] dark:text-[#FFD67A] font-semibold">
                          Client contact details masked. Unlock this RFQ ({formatCurrency(activePlan.rfqUnlockFeeKes)}) to access client email and phone.
                        </p>
                      )}
                      <p className="text-[#20232B] dark:text-[#F4F5F7] pt-1">
                        <strong>Venue:</strong> {selectedRfqDetail.eventContext.venueAddress}
                      </p>
                      <p className="text-[#525C6E] dark:text-[#9CA3AF]">
                        <strong>Schedule:</strong> {formatDateShort(selectedRfqDetail.eventContext.startDate)} to {formatDateShort(selectedRfqDetail.eventContext.endDate)} · {selectedRfqDetail.eventContext.guestCount} guests
                      </p>
                      {selectedRfqDetail.eventContext.notes && (
                        <p className="text-[#525C6E] dark:text-[#9CA3AF] pt-1 border-t border-[#CBD2DE]/60 dark:border-[#272B36]">
                          <strong>Site Note:</strong> {selectedRfqDetail.eventContext.notes}
                        </p>
                      )}
                    </div>

                    {selectedRfqDetail.revisionNote && (
                      <div className="rounded-xl border border-[#8055D9]/30 bg-[#8055D9]/10 p-3 text-xs text-[#5E35B1] dark:text-[#C5ADFF]">
                        <strong>Revision Request:</strong> {selectedRfqDetail.revisionNote}
                      </div>
                    )}

                    <div className={`p-3.5 space-y-3 ${AP_SURFACES.panel}`}>
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                          Requested Line Items ({selectedRfqDetail.lineItems.length})
                        </p>
                        <span className="font-mono font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
                          Est: {formatCurrency(selectedRfqDetail.estimateSummary.estimatedTotal)}
                        </span>
                      </div>
                      <div className="divide-y divide-[#CBD2DE] dark:divide-[#272B36] space-y-2">
                        {selectedRfqDetail.lineItems.map((li) => (
                          <div key={li.productId} className="flex items-center justify-between pt-2">
                            <div>
                              <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">{li.productName}</p>
                              <p className="font-mono text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                                {li.quantity} units · {li.days}d @ {formatCurrency(li.quotedRate)}/d
                              </p>
                            </div>
                            <span className="font-mono font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                              {formatCurrency(Math.max(0, li.quantity * li.quotedRate * li.days - li.discountAmount))}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedRfqDetail(null)}
                      className={`rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
                    >
                      Close
                    </button>
                    <div className="flex items-center gap-2">
                      {selectedRfqDetail.isUnlockedBySeller === false ? (
                        <button
                          type="button"
                          disabled={!canApproveQuotes}
                          onClick={() => {
                            unlockQuoteRequest(selectedRfqDetail.id);
                            setSelectedRfqDetail(null);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
                        >
                          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                          Unlock RFQ ({formatCurrency(activePlan.rfqUnlockFeeKes)})
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedQuoteId(selectedRfqDetail.id);
                            setSellerTab('builder');
                            setSelectedRfqDetail(null);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          Open in Quote Builder
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
</section>
 )}

 {/* TAB 2: QUOTATION BUILDER + LIVE FORMAL SHEET */}
 {sellerTab === 'builder' && (
 <section className="mt-6 space-y-5">
 {!activeBuilderQuote || !draftQuote ? (
 <div className={`p-12 text-center ${AP_SURFACES.card}`}>
 <h2 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Select or receive a quote request to prepare
 </h2>
 <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
 This shop has no incoming requests yet. Switch shops or submit items
 from the catalog to build a quotation.
 </p>
 </div>
 ) : activeBuilderQuote.isUnlockedBySeller === false ? (
 <div className={`p-10 text-center max-w-xl mx-auto space-y-4 ${AP_SURFACES.card}`}>
 <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3157E8]/12 dark:bg-[#3157E8]/20 text-[#3157E8] dark:text-[#8BA3FF]">
 <Lock className="h-5 w-5" aria-hidden="true" />
 </div>
 <p className="font-mono text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF]">{activeBuilderQuote.id}</p>
 <h2 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Unlock RFQ to Access Planner Contacts & Quote Builder
 </h2>
 <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF]">
 {activeBuilderQuote.eventContext.eventName} ·{' '}
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} ·{' '}
 {activeBuilderQuote.eventContext.guestCount} guests · Baseline{' '}
 <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(activeBuilderQuote.estimateSummary.estimatedTotal)}
 </span>
 </p>
 {!canApproveQuotes && (
 <p className={`px-3.5 py-2.5 text-xs text-[#525C6E] dark:text-[#9CA3AF] ${AP_SURFACES.panel}`}>
 <strong className="text-[#20232B] dark:text-[#F4F5F7]">{activeMember.name}</strong> does
 not have permission to unlock RFQs or approve quotes.
 </p>
 )}
 <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => unlockQuoteRequest(activeBuilderQuote.id)}
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-5 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
 Unlock RFQ ({formatCurrency(activePlan.rfqUnlockFeeKes)})
 </button>
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className={`inline-flex h-9 items-center rounded-xl px-4 text-xs ${AP_SURFACES.btnNeutral}`}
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
 const syncedDispatch =
 activeBuilderQuote.status === 'accepted'
 ? dispatches.find((d) => d.quoteId === activeBuilderQuote.id)
 : undefined;
 const stockConflicts = getCommittedStockConflictForQuote({
 quoteId: activeBuilderQuote.id,
 vendorId: activeVendor.id,
 startDate: activeBuilderQuote.eventContext.startDate,
 endDate: activeBuilderQuote.eventContext.endDate,
 draftItems,
 products,
 dispatches,
 quoteRequests,
 });
 const conflictList = Object.values(stockConflicts);

 return (
 <>
 <div className={`no-print p-4 sm:p-5 ${AP_SURFACES.card}`}>
 <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
 <div className="min-w-0 space-y-1">
 <div className="flex flex-wrap items-center gap-2">
 <span className="font-mono text-xs font-bold text-[#3157E8] dark:text-[#8BA3FF]">
 {activeBuilderQuote.id}
 </span>
 <StatusBadge status={activeBuilderQuote.status} label={statusMeta.text} />
 {syncedDispatch && (
 <button
 type="button"
 onClick={() => setSellerTab('dispatches')}
 className="inline-flex items-center gap-1 rounded-full border border-[#16A36A]/35 bg-[#16A36A]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D6E47] dark:text-[#6EE7B7] hover:bg-[#16A36A]/20 cursor-pointer"
 >
 <Truck className="h-3 w-3" aria-hidden="true" />
 Dispatch {syncedDispatch.id} · View
 </button>
 )}
 <span className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} · {activeBuilderQuote.eventContext.guestCount} guests
 </span>
 </div>
 <p className="text-sm font-bold text-[#20232B] dark:text-[#F4F5F7] truncate">
 {activeBuilderQuote.eventContext.eventName} ·{' '}
 <span className="font-normal text-[#525C6E] dark:text-[#9CA3AF]">
 {activeBuilderQuote.renterName} ({activeBuilderQuote.renterEmail})
 </span>
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-3 sm:gap-5">
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">Equipment</p>
 <p className="font-mono text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(liveTotals.itemsNet)}
 </p>
 </div>
 <div className="h-7 w-px bg-[#CBD2DE] dark:bg-[#272B36] hidden sm:block" aria-hidden="true" />
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">Fees & Tax</p>
 <p className="font-mono text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(feesAndTax)}
 </p>
 </div>
 <div className="h-7 w-px bg-[#CBD2DE] dark:bg-[#272B36] hidden sm:block" aria-hidden="true" />
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">Final Quote</p>
 <p className="font-mono text-sm font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
 {formatCurrency(liveTotals.finalTotal)}
 {delta !== 0 && (
 <span className={`ml-1.5 text-[11px] font-semibold ${delta > 0 ? 'text-[#0D6E47] dark:text-[#6EE7B7]' : 'text-[#525C6E] dark:text-[#9CA3AF]'}`}>
 ({delta > 0 ? '+' : ''}{formatCurrency(delta)} vs est.)
 </span>
 )}
 </p>
 </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
 <select
 aria-label="Select quote request to edit"
 value={activeBuilderQuote.id}
 onChange={(e) => setSelectedQuoteId(e.target.value)}
 className={`h-9 pl-3.5 pr-8 font-mono text-xs appearance-none cursor-pointer ${AP_SURFACES.input}`}
 >
 {vendorQuotes.map((q) => (
 <option key={q.id} value={q.id}>
 {q.id}: {q.eventContext.eventName}
 </option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true" />
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsQuotePreviewExpanded((v) => !v)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs whitespace-nowrap shrink-0 cursor-pointer ${AP_SURFACES.btnNeutral}`}
                      title={isQuotePreviewExpanded ? "Collapse side preview to give builder full width" : "Expand side live preview"}
                    >
                      {isQuotePreviewExpanded ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Collapse Preview</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-[#3157E8] dark:text-[#8BA3FF]" aria-hidden="true" />
                          <span>Show Preview</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQuotePreviewDrawer(true)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${AP_SURFACES.btnPrimary}`}
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview Sheet</span>
                    </button>
                  </div>
 </div>
 </div>
 </div>

 {conflictList.length > 0 && (
 <div
 role="alert"
 className="no-print flex items-start gap-3 rounded-2xl border border-[#FFC247]/70 bg-[#FFC247]/16 dark:border-[#FFC247]/40 dark:bg-[#FFC247]/12 px-4 py-3 text-xs text-[#7A5100] dark:text-[#FFD67A]"
 >
 <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B27400] dark:text-[#FFC247]" aria-hidden="true" />
 <div className="space-y-1">
 <p className="font-bold">
 Inventory Conflict Detected ({conflictList.length}{' '}
 {conflictList.length === 1 ? 'item' : 'items'}) for{' '}
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} –{' '}
 {formatDateShort(activeBuilderQuote.eventContext.endDate)}
 </p>
 <p className="text-[11px]">
 {conflictList
 .map(
 (c) =>
 `${c.productName} (need ${c.requestedQty}, only ${c.remainingBeforeQuote} unallocated after ${c.overlappingEvents.join(', ')})`
 )
 .join(' · ')}
 </p>
 </div>
 </div>
 )}
 </>
 );
 })()}

            <div className={`grid grid-cols-1 gap-6 ${isQuotePreviewExpanded ? "xl:grid-cols-12" : "max-w-4xl mx-auto"} xl:items-start`}>
 {/* Left Workbench Controls */}
              <div className={`no-print space-y-5 ${isQuotePreviewExpanded ? "xl:col-span-5" : "w-full"}`}>
 <div className={`p-5 space-y-5 ${AP_SURFACES.card}`}>
 <div className="flex items-center justify-between gap-3">
 <div>
 <h2 className="text-lg font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Quotation Workbench
 </h2>
 <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Adjust line rates, logistics fees, and payment terms.
 </p>
 </div>
 </div>

                {/* Section Folder Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 border-b border-[#CBD2DE] dark:border-[#272B36] pb-3">
                  {[
                    { id: "items", label: `Line Items (${draftItems.length})` },
                    { id: "fees", label: "Logistics & Fees" },
                    { id: "format", label: "Format & Notes" },
                    { id: "terms", label: "Terms & Validity" },
                  ].map((folder) => {
                    const active = builderSectionFolder === folder.id;
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => setBuilderSectionFolder(folder.id as any)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? "bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]"
                            : "border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]"
                        }`}
                      >
                        <span>{folder.label}</span>
                      </button>
                    );
                  })}
                </div>
                {/* FOLDER: FORMAT & NOTES */}
                {builderSectionFolder === "format" && (
                <div className="space-y-4">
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
 <div className={`p-3.5 space-y-2.5 ${AP_SURFACES.panel}`}>
 <div className="flex items-center justify-between gap-2">
 <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 <LayoutTemplate className="h-3.5 w-3.5 text-[#3157E8] dark:text-[#8BA3FF]" aria-hidden="true" />
 Quotation Format
 </span>
 <button
 type="button"
 onClick={() => {
 setPreviewTemplateId(selectedFmtId);
 setSellerTab('formats');
 }}
 className="text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline cursor-pointer"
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
 className={`w-full pl-3 pr-8 py-2 text-xs font-medium appearance-none cursor-pointer bg-white dark:bg-[#181B22] ${AP_SURFACES.input}`}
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
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true" />
 </div>

 {!isFmtUnlocked && (
 <div className="flex flex-col gap-2 rounded-xl border border-[#8055D9]/30 bg-[#8055D9]/8 dark:bg-[#8055D9]/15 p-3 text-xs">
 <p className="text-[#5E35B1] dark:text-[#C5ADFF] font-semibold">
 Previewing {selectedFmt.name} (Paywalled). Upgrade to Growth
 or Enterprise to issue quotes in this format.
 </p>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className={`rounded-xl px-3 py-1 text-[11px] ${AP_SURFACES.btnPrimary}`}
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
 className={`rounded-xl px-3 py-1 text-[11px] ${AP_SURFACES.btnNeutral}`}
 >
 Switch to Free Format
 </button>
 </div>
 </div>
 )}
 </div>
 );
 })()}

 {(activeBuilderQuote.revisionNote || activeBuilderQuote.revisionMeta) && (
 <div className="rounded-xl border border-[#8055D9]/35 bg-[#8055D9]/10 dark:bg-[#8055D9]/18 p-3 text-xs text-[#5E35B1] dark:text-[#C5ADFF] space-y-1.5">
 {activeBuilderQuote.revisionNote && (
 <p>
 <span className="font-bold">Renter Revision Request:</span>{' '}
 {activeBuilderQuote.revisionNote}
 </p>
 )}
 {activeBuilderQuote.revisionMeta && (
 <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
 {activeBuilderQuote.revisionMeta.requestedChanges && (
 <span>
 <strong>Changes:</strong> {activeBuilderQuote.revisionMeta.requestedChanges}
 </span>
 )}
 {activeBuilderQuote.revisionMeta.targetBudgetKes && (
 <span className="font-mono tabular-nums">
 <strong>Target Budget:</strong>{' '}
 {formatCurrency(activeBuilderQuote.revisionMeta.targetBudgetKes)}
 </span>
 )}
 {activeBuilderQuote.revisionMeta.referenceUrl && (
 <a
 href={activeBuilderQuote.revisionMeta.referenceUrl}
 target="_blank"
 rel="noopener noreferrer"
 className="underline underline-offset-2 font-semibold"
 >
 Reference Brief ↗
 </a>
 )}
 </div>
 )}
 </div>
 )}

 {activeBuilderQuote.eventContext.notes && (
 <div className={`p-3 text-xs leading-relaxed text-[#525C6E] dark:text-[#9CA3AF] ${AP_SURFACES.panel}`}>
 <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 Planner Site Note:
 </span>{' '}
 {activeBuilderQuote.eventContext.notes}
 </div>
 )}

 {/* Line Items Editor */}
                </div>
                )}
                {/* FOLDER: LINE ITEMS */}
                {builderSectionFolder === "items" && (
                <div className="space-y-3 pt-1">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <h3 className="text-xs font-bold tracking-wide text-[#3157E8] dark:text-[#8BA3FF]">
 Line-Item Rates & Discounts
 </h3>
 <span className="font-mono text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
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
 className={`w-full border-dashed pl-3 pr-8 py-2 text-xs font-medium appearance-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${AP_SURFACES.input}`}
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
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true" />
 </div>
 );
 })()}

 {draftItems.length === 0 ? (
 <div className="rounded-xl border border-dashed border-[#FFC247]/70 bg-[#FFC247]/14 dark:border-[#FFC247]/40 dark:bg-[#FFC247]/10 p-4 text-center text-xs font-medium text-[#7A5100] dark:text-[#FFD67A]">
 No items left in this quote. Use the selector above to add at least one product before saving or sending.
 </div>
 ) : (
 (() => {
 const builderConflicts = getCommittedStockConflictForQuote({
 quoteId: activeBuilderQuote.id,
 vendorId: activeVendor.id,
 startDate: activeBuilderQuote.eventContext.startDate,
 endDate: activeBuilderQuote.eventContext.endDate,
 draftItems,
 products,
 dispatches,
 quoteRequests,
 });
 return draftItems.map((item, idx) => {
 const lineNet = Math.max(
 0,
 item.quantity * item.quotedRate * item.days - item.discountAmount
 );
 const itemConflict = builderConflicts[item.productId];
 return (
 <div
 key={item.productId}
 className={`rounded-xl border p-3.5 space-y-2.5 ${
 itemConflict
 ? 'border-[#FFC247]/70 bg-[#FFC247]/12 dark:border-[#FFC247]/40 dark:bg-[#FFC247]/10'
 : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318]'
 }`}
 >
 <div className="flex items-start justify-between gap-2">
 <div className="min-w-0">
 <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7] truncate">
 {item.productName}
 </p>
 <p className="font-mono text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 Catalog {formatCurrency(item.catalogRate)}/d · {item.days}d
 </p>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <span className="font-mono text-xs font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(lineNet)}
 </span>
 <button
 type="button"
 onClick={() => removeDraftLineItem(item.productId)}
 aria-label={`Remove ${item.productName} from quote`}
 title="Remove line item"
 className="rounded-lg p-1 text-[#525C6E] hover:bg-[#F05252]/12 hover:text-[#B42318] dark:text-[#9CA3AF] dark:hover:text-[#FCA5A5] cursor-pointer transition-colors"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </div>
 </div>

 {itemConflict && (
 <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FFC247]/65 bg-[#FFC247]/20 px-2.5 py-1.5 text-[11px] font-medium text-[#7A5100] dark:text-[#FFD67A]">
 <span>
 Short {itemConflict.shortfall} units ({itemConflict.remainingBeforeQuote} of {itemConflict.stockQty} unbooked)
 </span>
 {itemConflict.remainingBeforeQuote > 0 && (
 <button
 type="button"
 onClick={() =>
 updateDraftLineItem(idx, {
 quantity: itemConflict.remainingBeforeQuote,
 })
 }
 className="font-bold underline underline-offset-2 cursor-pointer"
 >
 Cap to {itemConflict.remainingBeforeQuote}
 </button>
 )}
 </div>
 )}

 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
 <label className="block">
 <span className="text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">Qty</span>
 <input
 type="number"
 min={1}
 value={item.quantity}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 quantity: Math.max(1, Number(e.target.value) || 1),
 })
 }
 className={`mt-0.5 w-full px-2.5 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-[#181B22] ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">Days</span>
 <input
 type="number"
 min={1}
 value={item.days}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 days: Math.max(1, Number(e.target.value) || 1),
 })
 }
 className={`mt-0.5 w-full px-2.5 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-[#181B22] ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-0.5 w-full px-2.5 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-[#181B22] ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-0.5 w-full px-2.5 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-[#181B22] ${AP_SURFACES.input}`}
 />
 </label>
 </div>
 </div>
 );
 });
  })()
  )}
  </div>
  )}
  {/* FOLDER: LOGISTICS & FEES */}
  {builderSectionFolder === "fees" && (
                <div className="space-y-3 pt-1">
 <h3 className="text-xs font-bold tracking-wide text-[#3157E8] dark:text-[#8BA3FF]">
 Logistics, Fees & Validity
 </h3>

 <div className={`flex items-center justify-between px-3.5 py-2.5 text-xs ${AP_SURFACES.panel}`}>
 <span className="text-[#525C6E] dark:text-[#9CA3AF]">
 Ata Service Charge ({draftQuote.ataServiceRate ?? ATA_SERVICE_CHARGE_RATE}% on subtotal)
 </span>
 <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(
 calculateSellerQuoteTotals(draftItems, draftQuote).ataServiceFee
 )}
 </span>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-1 w-full px-3 py-1.5 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-1 w-full px-3 py-1.5 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-1 w-full px-3 py-1.5 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">VAT Rate (%)</span>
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
 className={`mt-1 w-full px-3 py-1.5 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
 />
 </label>

 <div className="col-span-2 sm:col-span-1">
 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-1 w-full px-3 py-1.5 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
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
 className={`rounded-lg px-2 py-0.5 font-mono text-[10px] ${AP_SURFACES.btnNeutral}`}
 >
 -{pct}%
 </button>
 ))}
 {draftQuote.extraDiscount > 0 && (
 <button
 type="button"
 onClick={() => setDraftQuote({ ...draftQuote, extraDiscount: 0 })}
 className="rounded-lg px-1.5 py-0.5 text-[10px] font-medium text-[#525C6E] hover:text-[#B42318] dark:hover:text-[#FCA5A5] cursor-pointer"
 >
 Clear
 </button>
 )}
 </div>
 </div>

 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-1 w-full px-3 py-1.5 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
 />
 </label>
 </div>

                </div>
                )}
                {/* FOLDER: TERMS & VALIDITY */}
                {builderSectionFolder === "terms" && (
                <div className="space-y-3 pt-1">
 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">Quote Valid Until</span>
 <input
 type="date"
 value={draftQuote.validUntil}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, validUntil: e.target.value })
 }
 className={`mt-1 w-full px-3 py-1.5 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
 Vendor Notes to Client
 </span>
 <textarea
 rows={2}
 value={draftQuote.sellerNotes}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, sellerNotes: e.target.value })
 }
 placeholder="Add rigging notes, delivery window, or complimentary inclusions..."
 className={`mt-1 w-full px-3 py-2 text-xs ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
 Deposit & Cancellation Terms
 </span>
 <textarea
 rows={2}
 value={draftQuote.termsText}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, termsText: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 text-xs ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
 Payment Instructions (Optional)
 </span>
 <textarea
 rows={2}
 value={draftQuote.paymentInstructions ?? ''}
 onChange={(e) =>
 setDraftQuote({
 ...draftQuote,
 paymentInstructions: e.target.value,
 })
 }
 placeholder={`e.g. Settle via ${activeVendor.kycDetails.payoutMethod} (${activeVendor.kycDetails.payoutAccount}) quoting ${activeBuilderQuote.id}.`}
 className={`mt-1 w-full px-3 py-2 text-xs ${AP_SURFACES.input}`}
 />
 </label>
 </div>
 )}

 {!canApproveQuotes && (
 <div className={`p-3 text-xs text-[#525C6E] dark:text-[#9CA3AF] ${AP_SURFACES.panel}`}>
 <strong className="text-[#20232B] dark:text-[#F4F5F7]">{activeMember.name}</strong>{' '}
 does not have permission to approve or send quotes. Switch
 operator or update capabilities in Team & Access.
 </div>
 )}

 {/* Builder Actions */}
 <div className="flex flex-wrap items-center gap-2 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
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
 className={`inline-flex h-9 items-center rounded-xl px-4 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Save Draft
 </button>
 <button
 type="button"
 onClick={() => window.print()}
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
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
 className={`ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl px-4.5 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 <Send className="h-3.5 w-3.5" aria-hidden="true" />
 Send Final Quote
 </button>
 </div>
 </div>
 </div>

 {/* Right Live Synchronized Quotation Preview */}
              {isQuotePreviewExpanded && (
 <div className="xl:col-span-7 xl:sticky xl:top-6">
 <div className={`no-print mb-3 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-[#525C6E] dark:text-[#9CA3AF] ${AP_SURFACES.card}`}>
 <span className="inline-flex items-center gap-2 font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 <span className="h-2 w-2 rounded-full bg-[#16A36A]" aria-hidden="true" />
 Live Preview ·{' '}
 {
 getQuoteTemplate(
 draftQuote.templateId ??
 activeVendor.quoteTemplateId ??
 'atelier_classic'
 ).name
 }
 </span>
 <span className="font-mono tabular-nums text-[#525C6E] dark:text-[#9CA3AF]">
 Baseline Est.:{' '}
 <strong className="text-[#20232B] dark:text-[#F4F5F7]">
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
              )}
 </div>
            {/* Slide-Over Quote Preview Sheet */}
            {showQuotePreviewDrawer && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Quote preview sheet"
                className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs p-4"
              >
                <div className={`w-full max-w-4xl h-[calc(100vh-2rem)] overflow-y-auto rounded-3xl p-6 shadow-2xl ${AP_SURFACES.card} space-y-4 animate-in slide-in-from-right duration-200`}>
                  <div className="flex items-center justify-between border-b border-[#CBD2DE] dark:border-[#272B36] pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#3157E8] dark:text-[#8BA3FF]">
                        {activeBuilderQuote.id}
                      </span>
                      <span className="text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                        Live Formal Quotation Preview
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        Print
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowQuotePreviewDrawer(false)}
                        aria-label="Close preview"
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-[#525C6E] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] cursor-pointer"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <FormalQuoteSheet
                    quote={activeBuilderQuote}
                    vendor={activeVendor}
                    overrideLineItems={draftItems}
                    overrideSellerQuote={draftQuote}
                    overrideTemplateId={
                      draftQuote.templateId ??
                      activeVendor.quoteTemplateId ??
                      "atelier_classic"
                    }
                  />
                </div>
              </div>
            )}
 </>
 )}
 </section>
 )}

 {/* TAB: QUOTE FORMATS GALLERY (10 FORMATS: 3 FREE + 7 GROWTH/ENTERPRISE PAYWALL) */}
 {sellerTab === 'formats' && (
 <section className="mt-6 space-y-6">
 <div className={`flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between ${AP_SURFACES.card}`}>
 <div>
 <p className="text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF]">
 Quotation Stationery & Brand Presentation
 </p>
 <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 10 Quotation Formats · 3 Free, 7 Growth & Enterprise
 </h2>
 <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
 : 'border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#3157E8]/40 hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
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
 className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer shadow-[0_2px_8px_rgba(0,0,0,0.08)] ${
 isSelected
 ? 'border-[#3157E8] ring-2 ring-[#3157E8]/15 bg-white dark:bg-[#181B22]'
 : 'border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] hover:border-[#3157E8]/40'
 }`}
 >
 <div className="flex items-start justify-between gap-3">
 <div className="flex items-start gap-3 min-w-0">
 {/* Mini Color Swatch */}
 <div
 aria-hidden="true"
 className="mt-0.5 flex h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#CBD2DE] dark:border-[#272B36] shadow-xs"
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
 <p className="text-sm font-bold text-[#20232B] dark:text-[#F4F5F7]">
 {tpl.name}
 </p>
 <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF] line-clamp-2">
 {tpl.tagline}
 </p>
 <p className="mt-1.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
 <span>{tpl.tier === 'free' ? 'Free Tier' : 'Growth & Enterprise'}</span>
 <span aria-hidden="true"> · </span>
 <span>{tpl.fontLabel}</span>
 </p>
 </div>
 </div>

 <div className="shrink-0 text-right">
 {isActiveDefault ? (
 <StatusBadge status="active" label="Active" />
 ) : unlocked ? (
 <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
 isSelected
 ? 'border-[#3157E8]/30 bg-[#3157E8]/10 text-[#2545C7] dark:bg-[#3157E8]/20 dark:text-[#9DB2FF]'
 : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF]'
 }`}>
 {isSelected ? 'Previewing' : 'Included'}
 </span>
 ) : (
 <span className="inline-flex items-center gap-1 rounded-full border border-[#8055D9]/30 bg-[#8055D9]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#5E35B1] dark:bg-[#8055D9]/20 dark:text-[#C5ADFF]">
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
 <div className={`p-5 ${AP_SURFACES.card}`}>
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF]">
 {selectedTemplate.tier === 'free'
 ? 'Free Format · Included on all plans'
 : isUnlocked
 ? `Premium Format · Unlocked via ${activePlan.name}`
 : 'Premium Format · Growth & Enterprise Paywall'}
 </p>
 <h3 className="mt-0.5 text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 {selectedTemplate.name}
 </h3>
 <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 {activeVendor.logoDataUrl
 ? 'Displaying your uploaded shop logo in the letterhead.'
 : 'Using styled monogram crest ·'}
 {!activeVendor.logoDataUrl && (
 <button
 type="button"
 onClick={() => setSellerTab('shop_kyc')}
 className="ml-1 font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline cursor-pointer"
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
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs transition-colors whitespace-nowrap shrink-0 ${
 isDefault
 ? 'border border-[#16A36A]/35 bg-[#16A36A]/12 text-[#0D6E47] dark:text-[#6EE7B7] font-semibold cursor-default'
 : AP_SURFACES.btnPrimary
 }`}
 >
 {isDefault && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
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
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnPrimary}`}
 >
 <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
 Unlock on Growth (KES 6,500/mo)
 </button>
 )}
 </div>
 </div>
 {((isUnlocked && !isDefault && !canEditShopKyc) ||
 (!isUnlocked && !canManageBilling)) && (
 <p className="mt-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-2.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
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
 <div className={`p-5 space-y-4 ${AP_SURFACES.card}`}>
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="flex-1 min-w-0 space-y-1.5">
 <div className="flex flex-wrap items-center gap-2 text-xs">
 <span className="font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {studioStats.activeSkus} / {activePlan.maxActiveProducts ?? '∞'} active slots used
 </span>
 <span className="text-[#CBD2DE] dark:text-[#272B36]">·</span>
 <span className="font-semibold text-[#0D6E47] dark:text-[#6EE7B7] tabular-nums">
 {studioStats.availableUnits.toLocaleString('en-KE')} available
 </span>
 {studioStats.outOnSiteUnits > 0 && (
 <>
 <span className="text-[#CBD2DE] dark:text-[#272B36]">·</span>
 <span className="text-[#3157E8] dark:text-[#8BA3FF] font-semibold tabular-nums">
 {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out on site
 </span>
 </>
 )}
 </div>
 {activePlan.maxActiveProducts && (
 <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-[#CBD2DE] dark:bg-[#272B36]">
 <div
 className={`h-full rounded-full transition-all ${
 atSlotLimit ? 'bg-[#F05252]' : 'bg-[#3157E8]'
 }`}
 style={{
 width: `${Math.min(100, Math.round((studioStats.activeSkus / activePlan.maxActiveProducts) * 100))}%`,
 }}
 />
 </div>
 )}
 <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs transition-colors cursor-pointer ${
 bulkUploadOpen
 ? AP_SURFACES.btnPrimary
 : AP_SURFACES.btnNeutral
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
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Add Product</span>
 </button>
 )}
 </div>
 </div>

 {bulkUploadOpen && (
 <div className="flex flex-col gap-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
 Bulk product spreadsheet import
 </p>
 <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Download the CSV template, add one product per row, then upload it here.
 </p>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={handleDownloadProductTemplate}
 className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Download template
 </button>
 <label className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs ${AP_SURFACES.btnPrimary}`}>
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
 <div className={`flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between ${AP_SURFACES.card}`}>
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
 className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
 active
 ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
 : 'border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#3157E8]/40 hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/80' : 'text-[#525C6E] dark:text-[#9CA3AF]'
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
 <label className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-3.5 text-xs font-medium text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/40 cursor-pointer select-none">
 <input
 type="checkbox"
 checked={allFilteredSelected}
 onChange={toggleSelectAllFiltered}
 aria-label="Select all visible inventory products"
 className="h-3.5 w-3.5 rounded border-[#CBD2DE] dark:border-[#272B36] accent-[#3157E8] cursor-pointer"
 />
 <span>Select all</span>
 </label>
 )}

 <div className="relative">
 <select
 aria-label="Filter inventory by category"
 value={inventoryCategoryFilter}
 onChange={(e) => setInventoryCategoryFilter(e.target.value)}
 className={`h-9 pl-3.5 pr-8 text-xs font-medium appearance-none cursor-pointer ${AP_SURFACES.input}`}
 >
 <option value="all">All Categories</option>
 {PRODUCT_CATEGORIES.map((cat) => (
 <option key={cat} value={cat}>{cat}</option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true" />
 </div>

 <div className="relative flex-1 sm:w-56 sm:flex-initial">
 <Search
 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#525C6E] dark:text-[#9CA3AF]"
 aria-hidden="true"
 />
 <input
 type="text"
 value={inventorySearchQuery}
 onChange={(e) => setInventorySearchQuery(e.target.value)}
 placeholder="Search inventory..."
 aria-label="Search inventory products"
 className={`h-9 w-full pl-8 pr-8 text-xs ${AP_SURFACES.input}`}
 />
 {inventorySearchQuery && (
 <button
 type="button"
 aria-label="Clear inventory search"
 onClick={() => setInventorySearchQuery('')}
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#525C6E] hover:text-[#20232B] dark:text-[#9CA3AF] dark:hover:text-[#F4F5F7] cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 </div>
 </div>
 )}

 {vendorProducts.length === 0 ? (
 <div className={`p-12 text-center ${AP_SURFACES.card}`}>
 <h2 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 No rental products posted yet
 </h2>
 <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
 Add chairs, tents, tables, or AV packages with your 1-day, weekend, and
 weekly KES rates.
 </p>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(null)}
 className={`mt-5 inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 Post First Product
 </button>
 </div>
 ) : filteredVendorProducts.length === 0 ? (
 <div className={`p-12 text-center space-y-3 ${AP_SURFACES.card}`}>
 <p className="text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 No products match your filter
 </p>
 <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Try clearing your search query or changing the category/status filter.
 </p>
 <button
 type="button"
 onClick={() => {
 setInventorySearchQuery('');
 setInventoryCategoryFilter('all');
 setInventoryStatusFilter('all');
 }}
 className={`inline-flex items-center rounded-xl px-4 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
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
 const catToken = getCategoryToken(product.category);
 const CatIcon = catToken.icon;
 return (
 <article
 key={product.id}
 className={`group flex flex-col overflow-hidden rounded-2xl border bg-white dark:bg-[#181B22] shadow-[0_2px_8px_rgba(0,0,0,0.08)] hover:shadow-[0_6px_18px_rgba(49,87,232,0.1)] transition-all ${
 isSelected
 ? 'border-[#3157E8] ring-2 ring-[#3157E8]/20'
 : 'border-[#CBD2DE] dark:border-[#272B36]'
 }`}
 >
 <div className="relative aspect-[4/3] bg-[#F3F0EA] dark:bg-[#111318] overflow-hidden">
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
 ? 'cursor-not-allowed opacity-50 bg-white/80 dark:bg-[#181B22]/80 border-[#CBD2DE] dark:border-[#272B36]'
 : isSelected
 ? 'cursor-pointer bg-[#3157E8] border-[#3157E8] text-white'
 : 'cursor-pointer bg-white/95 dark:bg-[#181B22]/95 border-[#DDE1EA] dark:border-[#363B49] text-transparent hover:border-[#3157E8] backdrop-blur-xs'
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
 <div className="flex items-center gap-1.5">
 <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${catToken.iconBoxClass}`}>
 <CatIcon className="h-3 w-3" aria-hidden="true" />
 </span>
 <p className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF] truncate">
 {product.category}
 </p>
 </div>
 <h3 className="mt-1.5 text-sm font-bold text-[#20232B] dark:text-[#F4F5F7] line-clamp-1">
 {product.name}
 </h3>
 <div className="mt-1.5 flex items-baseline gap-1.5 font-mono text-xs tabular-nums">
 <span className="font-bold text-[#3157E8] dark:text-[#8BA3FF]">
 {formatCurrency(product.dailyRate)}/d
 </span>
 <span className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
 · {formatCurrency(product.weekendRate)} wknd
 </span>
 </div>

 {/* Stock Utilization Meter */}
 <div className={`mt-3 space-y-1.5 p-2.5 text-[11px] tabular-nums ${AP_SURFACES.panel}`}>
 <div className="flex items-center justify-between gap-2">
 <span className="font-semibold text-[#0D6E47] dark:text-[#6EE7B7]">
 {alloc.availableQty} avail
 </span>
 {alloc.outOnSiteQty > 0 && (
 <span className="font-semibold text-[#2545C7] dark:text-[#9DB2FF]">
 {alloc.outOnSiteQty} out
 </span>
 )}
 <span className="text-[#525C6E] dark:text-[#9CA3AF]">
 {alloc.totalQty} total
 </span>
 </div>
 <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#CBD2DE] dark:bg-[#272B36]">
 <div
 className={`h-full rounded-full transition-all ${
 alloc.availableQty > 0 ? 'bg-[#16A36A]' : 'bg-[#FFC247]'
 }`}
 style={{ width: `${availablePct}%` }}
 />
 </div>
 </div>
 </div>

 <div className="mt-3.5 space-y-2 border-t border-[#CBD2DE] dark:border-[#272B36] pt-3 text-xs">
 <div className="flex items-center justify-between">
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() =>
 updateProduct(product.id, { isActive: !product.isActive })
 }
 className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7] disabled:opacity-40 cursor-pointer"
 >
 {product.isActive ? 'Archive' : 'Publish'}
 </button>

 <div className="flex items-center gap-2.5">
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(product.id)}
 className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#3157E8] dark:hover:text-[#8BA3FF] disabled:opacity-40 cursor-pointer"
 >
 <Pencil className="h-3 w-3" aria-hidden="true" />
 Edit
 </button>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => deleteProduct(product.id)}
 className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#B42318] dark:hover:text-[#FCA5A5] disabled:opacity-40 cursor-pointer"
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
 className={`w-full rounded-xl py-1.5 text-[11px] ${AP_SURFACES.btnTertiary}`}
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
 className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-[#363B49] bg-[#20232B]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md"
 >
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-2.5">
 <span className="inline-flex items-center rounded-full bg-[#3157E8]/25 px-2.5 py-0.5 font-mono text-xs font-bold text-[#9DB2FF] tabular-nums">
 {selectedProductIds.length} selected
 </span>
 {!allFilteredSelected && filteredVendorProducts.length > 1 && (
 <button
 type="button"
 onClick={toggleSelectAllFiltered}
 className="text-xs font-medium text-white/80 hover:text-white underline underline-offset-2 cursor-pointer"
 >
 Select all ({filteredVendorProducts.length})
 </button>
 )}
 <button
 type="button"
 onClick={() => setSelectedProductIds([])}
 className="inline-flex items-center gap-1 rounded-xl px-2 py-1 text-xs text-white/70 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
 aria-label="Clear selection"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Clear</span>
 </button>
 </div>

 <div className="flex flex-wrap items-center gap-2">
 {confirmBulkDelete ? (
 <>
 <span className="text-xs font-semibold text-[#FCA5A5]">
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
 className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs ${AP_SURFACES.btnSecondaryCoral}`}
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Confirm Delete
 </button>
 <button
 type="button"
 onClick={() => setConfirmBulkDelete(false)}
 className="inline-flex h-8 items-center rounded-xl border border-[#363B49] bg-[#2B303D] px-3 text-xs font-medium text-white hover:bg-[#363B49] cursor-pointer transition-colors"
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
 className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs ${AP_SURFACES.btnSuccessGreen}`}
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
 className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#363B49] bg-[#2B303D] px-3.5 text-xs font-medium text-white hover:bg-[#363B49] cursor-pointer transition-colors"
 >
 Move to Draft{selectedStatusSummary.published < selectedProductIds.length ? ` (${selectedStatusSummary.published})` : ''}
 </button>
 )}
 <button
 type="button"
 onClick={() => setConfirmBulkDelete(true)}
 className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#F05252]/50 bg-[#F05252]/15 px-3.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#F05252]/25 cursor-pointer transition-colors"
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
 openComposerSignal={dispatchComposerSignal}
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
 openAddFormSignal={teamAddMemberSignal}
 />
 )}

 {/* TAB 4: PLANS & BILLING (STRIPE SUBSCRIPTIONS + ATA WALLET + LEDGER) */}
 {sellerTab === 'plans' && (
 <section className="mt-6 space-y-7">
 {!canManageBilling && (
 <div className={`flex items-center gap-2.5 px-5 py-3.5 text-xs text-[#525C6E] dark:text-[#9CA3AF] ${AP_SURFACES.card}`}>
 <Lock className="h-4 w-4 shrink-0 text-[#525C6E] dark:text-[#9CA3AF]" aria-hidden="true" />
 <p>
 <strong className="text-[#20232B] dark:text-[#F4F5F7]">{activeMember.name}</strong> has
 view-only billing access. Topping up the Ata Wallet or changing Stripe
 subscription tiers requires the{' '}
 <strong className="text-[#20232B] dark:text-[#F4F5F7]">Billing & Subscriptions</strong>{' '}
 capability.
 </p>
 </div>
 )}

 {/* Compact 3-Tab Sub-Switcher */}
 <div className={`flex items-center gap-2 p-1.5 ${AP_SURFACES.card}`}>
 {[
   { id: 'tiers', label: 'Listing Tiers & Estimator' },
   { id: 'wallet', label: 'Ata Wallet & Stripe' },
   { id: 'ledger', label: 'Billing Ledger & Reports' },
 ].map((tab) => {
   const active = plansSubTab === tab.id;
   return (
     <button
       key={tab.id}
       type="button"
       onClick={() => setPlansSubTab(tab.id as any)}
       className={`flex-1 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
         active
           ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
           : 'text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]'
       }`}
     >
       {tab.label}
     </button>
   );
 })}
 </div>

 {plansSubTab === 'wallet' && (
 <div className="space-y-6">
 {/* Stripe Subscription Checkout Status & Pending Session */}
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF]">
 <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
 Stripe Monthly Subscriptions
 </p>
 <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 {stripeStatus.configured
 ? `Stripe Billing Connected (${stripeStatus.mode === 'live' ? 'Live Mode' : 'Test Mode'})`
 : 'Sample Card Checkout Ready (Visa · Mastercard · Amex)'}
 </h2>
 <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 {stripeStatus.configured
 ? 'Growth (KES 6,500/mo) and Enterprise (KES 15,000/mo) subscriptions bill monthly in KES via Stripe Checkout and unlock all 7 premium quotation formats.'
 : 'Test Growth (KES 6,500/mo) and Enterprise (KES 15,000/mo) subscriptions right now using Visa, Mastercard, or Amex sample cards to unlock all 7 premium quotation formats. Live Stripe Checkout activates automatically once STRIPE_SECRET_KEY is added in Settings -> Secrets.'}
 </p>
 </div>

 {activeVendor.stripeSubscriptionId && (
 <div className="shrink-0 text-left sm:text-right text-xs">
 <p className="font-semibold text-[#3157E8] dark:text-[#8BA3FF]">
 {activeVendor.stripeSubscriptionStatus === 'canceling'
 ? 'Cancels at period end'
 : activeVendor.stripeSubscriptionId.startsWith('sub_sample_')
 ? 'Active Sample Stripe Subscription'
 : 'Active Stripe Subscription'}
 </p>
 {activeVendor.stripeCardBrand && activeVendor.stripeCardLast4 && (
 <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {activeVendor.stripeCardBrand} •••• {activeVendor.stripeCardLast4}
 </p>
 )}
 <p className="mt-0.5 font-mono text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
 {activeVendor.stripeSubscriptionId}
 </p>
 {activeVendor.stripeSubscriptionStatus !== 'canceling' && (
 <button
 type="button"
 disabled={stripeBusy || !canManageBilling}
 onClick={() => cancelVendorStripeSubscription(activeVendor.id)}
 className={`mt-2 rounded-xl px-3 py-1 text-[11px] ${AP_SURFACES.btnDestructive}`}
 >
 Cancel at Period End
 </button>
 )}
 </div>
 )}
 </div>

 {pendingStripeCheckout &&
 pendingStripeCheckout.vendorId === activeVendor.id && (
 <div className="flex flex-col gap-3 rounded-xl border border-[#3157E8]/30 bg-[#3157E8]/8 dark:bg-[#3157E8]/15 p-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="text-xs">
 <p className="font-bold text-[#2545C7] dark:text-[#9DB2FF]">
 Stripe Checkout Session Ready for{' '}
 {getListingPlan(pendingStripeCheckout.planId).name}
 </p>
 <p className="mt-0.5 text-[#525C6E] dark:text-[#9CA3AF]">
 Complete payment in Stripe Checkout, then click Verify & Activate if
 you opened Checkout in a new tab.
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2 shrink-0">
 <a
 href={pendingStripeCheckout.url}
 target="_blank"
 rel="noopener noreferrer"
 className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs whitespace-nowrap ${AP_SURFACES.btnPrimary}`}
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
 className={`rounded-xl px-3.5 py-2 text-xs whitespace-nowrap ${AP_SURFACES.btnTertiary}`}
 >
 Verify & Activate
 </button>
 <button
 type="button"
 onClick={clearPendingStripeCheckout}
 className={`rounded-xl px-3 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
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
 <div className={`flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between ${AP_SURFACES.card}`}>
 <div>
 <div className="flex flex-wrap items-center gap-2">
 <p className="text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF]">
 Ata Wallet & RFQ Lead Credits
 </p>
 <StatusBadge
 status="available"
 label={`Covers ${unlocksCovered} RFQ unlock${unlocksCovered === 1 ? '' : 's'}`}
 />
 </div>
 <p className="mt-1 font-mono text-3xl font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(activeVendor.walletBalance)}
 </p>
 <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`h-9 rounded-xl px-3.5 font-mono text-xs tabular-nums ${AP_SURFACES.btnNeutral}`}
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
 className={`h-9 w-24 px-3 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
 />
 <button
 type="button"
 disabled={!canManageBilling}
 onClick={() => topUpVendorWallet(activeVendor.id, customTopUpKes)}
 className={`h-9 rounded-xl px-4 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 Top Up
 </button>
 </div>
 </div>
 </div>
 );
 })()}
 </div>
 )}

 {plansSubTab === 'tiers' && (
 <div className="space-y-6">
  {/* Monthly Listing Tiers + Interactive RFQ Break-Even Estimator */}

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
 <div className={`flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between ${AP_SURFACES.card}`}>
 <div>
 <h2 className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Monthly Listing Tiers & Cost Estimator
 </h2>
 <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Slide your expected monthly RFQ unlocks to compare total monthly cost (subscription + unlocks) for {studioStats.activeSkus} active SKU{studioStats.activeSkus === 1 ? '' : 's'}.
 </p>
 </div>

 <div className={`flex flex-col gap-2 min-w-[260px] px-4 py-3 ${AP_SURFACES.panel}`}>
 <div className="flex items-center justify-between gap-4 text-xs">
 <label htmlFor="rfq-volume-slider" className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 Monthly RFQ Unlocks
 </label>
 <span className="font-mono font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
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
 className="w-full accent-[#3157E8] cursor-pointer"
 />
 <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
 Best fit: <strong className="text-[#20232B] dark:text-[#F4F5F7]">{bestPlan.name}</strong> ({formatCurrency(bestPlan.monthlyPriceKes + estimatedMonthlyRfqs * bestPlan.rfqUnlockFeeKes)}/mo est.)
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
 className={`flex flex-col justify-between rounded-2xl border bg-white dark:bg-[#181B22] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-all ${
 isCurrent
 ? 'border-[#3157E8] ring-2 ring-[#3157E8]/15'
 : isRecommended
 ? 'border-[#16A36A] ring-1 ring-[#16A36A]/20'
 : 'border-[#CBD2DE] dark:border-[#272B36]'
 }`}
 >
 <div>
 <div className="flex flex-wrap items-center justify-between gap-2">
 <p className="text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF]">
 {plan.audience}
 </p>
 <div className="flex items-center gap-1.5">
 {isRecommended && (
 <StatusBadge status="available" label="Best Value" />
 )}
 {isCurrent && (
 <span className="inline-flex items-center rounded-full bg-[#3157E8]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#2545C7] dark:bg-[#3157E8]/20 dark:text-[#9DB2FF]">
 Current
 </span>
 )}
 </div>
 </div>

 <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 {plan.name}
 </h3>
 <p className="mt-3 font-mono text-2xl font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(plan.monthlyPriceKes)}
 <span className="text-xs font-normal text-[#525C6E] dark:text-[#9CA3AF]">
 {' '}
 / month
 </span>
 </p>

 <div className={`mt-3 px-3 py-2 text-xs ${AP_SURFACES.panel}`}>
 <div className="flex items-center justify-between gap-2">
 <span className="text-[#525C6E] dark:text-[#9CA3AF]">
 Est. at {estimatedMonthlyRfqs} RFQs
 </span>
 <span className="font-mono font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {formatCurrency(projectedTotal)}/mo
 </span>
 </div>
 {exceedsSkuCap && (
 <p className="mt-1 text-[11px] font-semibold text-[#7A5100] dark:text-[#FFD67A]">
 Exceeded: you have {studioStats.activeSkus} live SKUs (cap {plan.maxActiveProducts})
 </p>
 )}
 </div>

 <dl className="mt-4 space-y-2 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4 text-xs">
 <div className="flex justify-between">
 <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Active Product Limit</dt>
 <dd className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 {plan.maxActiveProducts ?? 'Unlimited'}
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Per-RFQ Unlock Fee</dt>
 <dd className="font-mono font-semibold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
 {formatCurrency(plan.rfqUnlockFeeKes)}
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Ata Quotation Fee</dt>
 <dd className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
 1%
 </dd>
 </div>
 <div className="flex justify-between">
 <dt className="text-[#525C6E] dark:text-[#9CA3AF]">Quotation Formats</dt>
 <dd className="font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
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
 className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs transition-colors ${
 isCurrent && activeVendor.stripeSubscriptionId
 ? 'border border-[#3157E8]/30 bg-[#3157E8]/10 text-[#2545C7] dark:text-[#9DB2FF] font-semibold cursor-default'
 : AP_SURFACES.btnPrimary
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
 className={`w-full rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Test Sample Card (Visa / Mastercard)
 </button>
 )}

 {!isCurrent && (
 <button
 type="button"
 disabled={!canManageBilling}
 onClick={() => switchVendorPlan(activeVendor.id, plan.id)}
 className={`w-full rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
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
 className={`w-full rounded-xl px-4 py-2 text-xs transition-colors ${
 isCurrent
 ? 'border border-[#3157E8]/30 bg-[#3157E8]/10 text-[#2545C7] dark:text-[#9DB2FF] font-semibold cursor-default'
 : AP_SURFACES.btnNeutral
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

 </div>
 )}
 {plansSubTab === 'ledger' && (
 <div className="space-y-6">
 {/* Reports */}
 <div className={`p-5 ${AP_SURFACES.card}`}>
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <h3 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Reports & CSV Exports
 </h3>
 <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 Download your spending ledger or order history as a spreadsheet.
 </p>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={handleDownloadBillingLedger}
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Billing ledger
 </button>
 <button
 type="button"
 onClick={handleDownloadOrders}
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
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
 <div className={`overflow-hidden ${AP_SURFACES.card}`}>
 <div className="flex flex-col gap-3 border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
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
 className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
 active
 ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
 : 'border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#3157E8]/40'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/80' : 'text-[#525C6E] dark:text-[#9CA3AF]'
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
 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#525C6E] dark:text-[#9CA3AF]"
 aria-hidden="true"
 />
 <input
 type="text"
 value={ledgerSearchQuery}
 onChange={(e) => setLedgerSearchQuery(e.target.value)}
 placeholder="Search reference or description..."
 aria-label="Search billing ledger"
 className={`h-8 w-full pl-8 pr-8 text-xs ${AP_SURFACES.input}`}
 />
 {ledgerSearchQuery && (
 <button
 type="button"
 aria-label="Clear billing search"
 onClick={() => setLedgerSearchQuery('')}
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#525C6E] hover:text-[#20232B] dark:hover:text-[#F4F5F7] cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 </div>

 {filteredTxns.length === 0 ? (
 <div className="p-8 text-center text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 No billing transactions match this filter.
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Billing and RFQ unlock ledger</caption>
 <thead>
 <tr className="border-b border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF]">
 <th scope="col" className="py-2.5 px-5 font-semibold">Reference</th>
 <th scope="col" className="py-2.5 px-4 font-semibold">Date</th>
 <th scope="col" className="py-2.5 px-4 font-semibold">Description</th>
 <th scope="col" className="py-2.5 px-5 text-right font-semibold">Amount</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-[#CBD2DE] dark:divide-[#272B36]">
 {filteredTxns.map((txn) => (
 <tr
 key={txn.id}
 className="hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]/60 transition-colors"
 >
 <td className="py-3 px-5 font-mono text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {txn.id}
 </td>
 <td className="py-3 px-4 text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
 {formatDateShort(txn.date)}
 </td>
 <td className="py-3 px-4 font-semibold text-[#20232B] dark:text-[#F4F5F7]">
 {txn.description}
 </td>
 <td
 className={`py-3 px-5 text-right font-mono font-bold tabular-nums ${
 txn.amountKes >= 0
 ? 'text-[#0D6E47] dark:text-[#6EE7B7]'
 : 'text-[#20232B] dark:text-[#F4F5F7]'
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
 </div>
 )}
 </section>
 )}

 {/* TAB 5: SHOP PROFILE, KYC & TERMS */}
 {sellerTab === 'shop_kyc' && (
 <form onSubmit={handleSaveShopSettings} className="mt-6 space-y-6 pb-16">
 {/* KYC Verification Status & Readiness Checklist Header */}
 {(() => {
 const completedChecks = kycChecklist.filter((c) => c.ok).length;
 return (
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <div className="flex flex-wrap items-center gap-2">
 <p className="text-xs font-bold uppercase tracking-wider text-[#3157E8] dark:text-[#8BA3FF]">
 Business Verification Status
 </p>
 <StatusBadge
 status={activeVendor.kycStatus === 'verified' ? 'verified' : 'warning'}
 label={`${completedChecks}/${kycChecklist.length} checks complete`}
 />
 </div>
 <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 {activeVendor.kycStatus === 'verified'
 ? 'Verified Nairobi Rental Partner'
 : 'Pending KYC Approval'}
 </h2>
 <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs shrink-0 ${AP_SURFACES.btnSuccessGreen}`}
 >
 <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Approve Demo KYC
 </button>
 )}
 </div>
 </div>

 <div className="grid grid-cols-2 gap-2 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4 sm:grid-cols-3 lg:grid-cols-6">
 {kycChecklist.map((check) => (
 <div
 key={check.id}
 className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold ${
 check.ok
 ? 'border-[#16A36A]/35 bg-[#16A36A]/10 text-[#0D6E47] dark:bg-[#16A36A]/20 dark:text-[#6EE7B7]'
 : 'border-[#FFC247]/65 bg-[#FFC247]/16 text-[#7A5100] dark:border-[#FFC247]/40 dark:bg-[#FFC247]/12 dark:text-[#FFD67A]'
 }`}
 >
 {check.ok ? (
 <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A36A] dark:text-[#6EE7B7]" aria-hidden="true" />
 ) : (
 <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#B27400] dark:text-[#FFC247]" aria-hidden="true" />
 )}
 <span className="truncate">{check.label}</span>
 </div>
 ))}
 </div>
 </div>
 );
 })()}

 {/* Compact Sub-Tab Switcher */}
 <div className="flex flex-wrap items-center gap-2 border-b border-[#CBD2DE] dark:border-[#272B36] pb-3">
   {[
     { id: 'identity', label: 'Shop Identity & Defaults' },
     { id: 'kyc', label: 'Business KYC & Settlement' },
     { id: 'terms', label: 'Shop Terms & Policies' },
   ].map((tab) => {
     const active = shopKycSubTab === tab.id;
     return (
       <button
         key={tab.id}
         type="button"
         onClick={() => setShopKycSubTab(tab.id as any)}
         className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
           active
             ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
             : 'border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
         }`}
       >
         <span>{tab.label}</span>
       </button>
     );
   })}
 </div>

 {shopKycSubTab === 'identity' && (
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <h3 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Shop Identity & Quote Defaults
 </h3>

 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
 <div className="sm:col-span-2 rounded-xl border border-dashed border-[#DDE1EA] dark:border-[#363B49] bg-[#F3F0EA] dark:bg-[#111318] p-3.5">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-3">
 {shopLogoDataUrl ? (
 <img
 src={shopLogoDataUrl}
 alt={`${shopName} logo`}
 referrerPolicy="no-referrer"
 className="h-12 w-12 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] object-contain p-1 shrink-0"
 />
 ) : (
 <div
 aria-hidden="true"
 className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#3157E8]/25 bg-[#3157E8]/10 text-base font-bold text-[#3157E8] dark:text-[#8BA3FF]"
 >
 {(shopName || 'AP').slice(0, 2).toUpperCase()}
 </div>
 )}
 <div>
 <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
 Shop Logo (Storefront & PDF Quotations)
 </p>
 <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
 Upload an image file from your device.
 </p>
 </div>
 </div>

 <div className="flex items-center gap-2">
 <label className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}>
 <Upload className="h-3.5 w-3.5 text-[#3157E8] dark:text-[#8BA3FF]" aria-hidden="true" />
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
 className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs ${AP_SURFACES.btnDestructive}`}
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Remove
 </button>
 )}
 </div>
 </div>
 </div>

 <label className="block sm:col-span-2">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Shop Name</span>
 <input
 type="text"
 required
 value={shopName}
 onChange={(e) => setShopName(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">City / District</span>
 <input
 type="text"
 value={shopCity}
 onChange={(e) => setShopCity(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-1 w-full px-3 py-2 font-mono text-sm tabular-nums ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block sm:col-span-2">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Specialty</span>
 <input
 type="text"
 value={shopSpecialty}
 onChange={(e) => setShopSpecialty(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
 Protected Email (Released on Booking)
 </span>
 <input
 type="email"
 value={shopEmail}
 onChange={(e) => setShopEmail(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
 Protected Phone (Released on Booking)
 </span>
 <input
 type="tel"
 value={shopPhone}
 onChange={(e) => setShopPhone(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Default VAT (%)</span>
 <input
 type="number"
 min={0}
 max={25}
 value={shopTaxRate}
 onChange={(e) =>
 setShopTaxRate(Math.max(0, Number(e.target.value) || 0))
 }
 className={`mt-1 w-full px-3 py-2 font-mono text-sm tabular-nums ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-1 w-full px-3 py-2 font-mono text-sm tabular-nums ${AP_SURFACES.input}`}
 />
 </label>
 </div>
 </div>
 )}

 {shopKycSubTab === 'kyc' && (
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <h3 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Business KYC & Settlement Account
 </h3>

 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
 <label className="block sm:col-span-2">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Legal Entity Name</span>
 <input
 type="text"
 value={kycForm.legalName}
 onChange={(e) =>
 setKycForm({ ...kycForm, legalName: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
 CR12 / Registration No.
 </span>
 <input
 type="text"
 value={kycForm.registrationNumber}
 onChange={(e) =>
 setKycForm({ ...kycForm, registrationNumber: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">KRA PIN</span>
 <input
 type="text"
 value={kycForm.kraPin}
 onChange={(e) =>
 setKycForm({ ...kycForm, kraPin: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 font-mono text-sm uppercase ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">County Permit Ref</span>
 <input
 type="text"
 value={kycForm.countyPermitNumber}
 onChange={(e) =>
 setKycForm({ ...kycForm, countyPermitNumber: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Director Name</span>
 <input
 type="text"
 value={kycForm.directorName}
 onChange={(e) =>
 setKycForm({ ...kycForm, directorName: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Director ID No.</span>
 <input
 type="text"
 value={kycForm.directorNationalId}
 onChange={(e) =>
 setKycForm({ ...kycForm, directorNationalId: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Payout Method</span>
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
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 >
 <option value="M-Pesa Paybill / Till">M-Pesa Paybill / Till</option>
 <option value="Bank Transfer">Bank Transfer</option>
 </select>
 </label>

 <label className="block sm:col-span-2">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Payout Account</span>
 <input
 type="text"
 value={kycForm.payoutAccount}
 onChange={(e) =>
 setKycForm({ ...kycForm, payoutAccount: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 {/* Supporting KYC Documents */}
 <div className={`sm:col-span-2 p-3.5 space-y-2.5 ${AP_SURFACES.panel}`}>
 <div className="flex flex-wrap items-center justify-between gap-2">
 <div>
 <p className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
 Supporting KYC Documents
 </p>
 <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
 Attach CR12, KRA PIN certificate, or Nairobi County business permit (PDF/Image).
 </p>
 </div>
 <label className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}>
 <Upload className="h-3.5 w-3.5 text-[#3157E8] dark:text-[#8BA3FF]" aria-hidden="true" />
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
 <p className="rounded-xl border border-dashed border-[#FFC247]/70 bg-[#FFC247]/14 dark:border-[#FFC247]/40 dark:bg-[#FFC247]/10 px-3 py-2 text-[11px] font-medium text-[#7A5100] dark:text-[#FFD67A]">
 No compliance documents attached yet. Attach at least one certificate to complete KYC readiness.
 </p>
 ) : (
 <div className="flex flex-wrap gap-2">
 {kycForm.documentNames.map((doc) => (
 <span
 key={doc}
 className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] px-2.5 py-1 text-[11px] font-medium text-[#20232B] dark:text-[#F4F5F7]"
 >
 <FileText className="h-3 w-3 text-[#3157E8] dark:text-[#8BA3FF] shrink-0" aria-hidden="true" />
 <span className="max-w-[200px] truncate">{doc}</span>
 {canEditShopKyc && (
 <button
 type="button"
 onClick={() => removeKycDocument(doc)}
 aria-label={`Remove ${doc}`}
 className="ml-0.5 text-[#525C6E] hover:text-[#B42318] dark:hover:text-[#FCA5A5] cursor-pointer"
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
 )}

 {shopKycSubTab === 'terms' && (
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <div className="flex flex-wrap items-center justify-between gap-2">
 <h3 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
 Shop Terms & Conditions
 </h3>
 <button
 type="button"
 disabled={!canEditShopKyc}
 onClick={applyStandardNairobiTerms}
 className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs ${AP_SURFACES.btnTertiary}`}
 >
 Apply Standard Nairobi Rental Terms
 </button>
 </div>

 <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
 Deposit & Payment Terms
 </span>
 <textarea
 rows={2}
 value={termsForm.paymentTerms}
 onChange={(e) =>
 setTermsForm({ ...termsForm, paymentTerms: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
 className={`mt-1 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">Damage & Loss Policy</span>
 <textarea
 rows={2}
 value={termsForm.damagePolicy}
 onChange={(e) =>
 setTermsForm({ ...termsForm, damagePolicy: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
 Annual / Multi-Day Rate Policy
 </span>
 <textarea
 rows={2}
 value={termsForm.annualRatePolicy}
 onChange={(e) =>
 setTermsForm({ ...termsForm, annualRatePolicy: e.target.value })
 }
 className={`mt-1 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
 />
 </label>
 </div>

 <div className="flex items-center justify-between gap-4 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
 {!canEditShopKyc ? (
 <span className="text-xs font-medium text-[#B42318] dark:text-[#FCA5A5]">
 {activeMember.name} does not have Shop Profile & KYC edit permission.
 </span>
 ) : (
 <span className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
 {shopSettingsDirty
 ? 'You have unsaved changes ready to save.'
 : 'All shop profile, KYC, and terms are up to date.'}
 </span>
 )}
 </div>
 </div>
 )}

 {/* Persistent Save Bar Across Tabs */}
 <div className={`p-4 flex flex-wrap items-center justify-between gap-4 ${AP_SURFACES.card}`}>
   {!canEditShopKyc ? (
     <span className="text-xs font-medium text-[#B42318] dark:text-[#FCA5A5]">
       {activeMember.name} does not have Shop Profile & KYC edit permission.
     </span>
   ) : (
     <span className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
       {shopSettingsDirty
         ? 'You have unsaved changes ready to save across sub-tabs.'
         : 'All shop profile, KYC, and terms are up to date.'}
     </span>
   )}
   <button
     type="submit"
     disabled={!canEditShopKyc}
     className={`rounded-xl px-5 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
   >
     Save Shop, KYC & Terms
   </button>
 </div>

 {/* Sticky Unsaved Changes Bar */}
 {shopSettingsDirty && canEditShopKyc && (
 <div
 role="region"
 aria-label="Unsaved shop settings"
 className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-2xl border border-[#363B49] bg-[#20232B]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md"
 >
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-2">
 <span className="h-2.5 w-2.5 rounded-full bg-[#FFC247]" aria-hidden="true" />
 <span className="text-xs font-semibold">
 Unsaved Shop & KYC changes
 </span>
 </div>
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={resetShopSettings}
 className="inline-flex h-8 items-center rounded-xl border border-[#363B49] bg-[#2B303D] px-3.5 text-xs font-medium text-white hover:bg-[#363B49] cursor-pointer transition-colors"
 >
 Discard
 </button>
 <button
 type="submit"
 className={`inline-flex h-8 items-center rounded-xl px-4 text-xs ${AP_SURFACES.btnPrimary}`}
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
