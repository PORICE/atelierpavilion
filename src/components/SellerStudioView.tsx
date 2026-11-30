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
 LogIn,
 LogOut,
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
 Truck,
 Unlock,
 Upload,
 UserCheck,
 Users,
 X,
} from 'lucide-react';
import { useFirebaseAuth } from '../context/FirebaseAuthContext';
import { SellerStudioTab, useMarketplace } from '../context/MarketplaceContext';
import { useFocusTrap } from '../utils/focusTrap';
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
import { calculateRfqUnlockFee } from '../utils/monetization';
import {
 getActiveTeamMember,
 getCommittedStockConflictForQuote,
 getProductStockAllocation,
 getVendorTeamMembers,
 hasMemberCapability,
 ROLE_PRESET_INFO,
} from '../utils/operations';
import { AP_SURFACES, getCategoryToken } from '../utils/designTokens';
import { AtelierGradientLogo } from './AtelierGradientLogo';
import { FormalQuoteSheet } from './FormalQuoteSheet';
import { ProductVisual } from './ProductVisual';
import {
 buildAnalyticsExportRows,
 buildFunnel,
 buildMonthlyTrend,
 buildTopItemPerformance,
 SellerAnalyticsTab,
} from './SellerAnalyticsTab';
import { SellerAlertsTab } from './SellerAlertsTab';
import { SellerBillingPanel } from './SellerBillingPanel';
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
 estimate_requested: { text: 'New Request', tone: 'text-[#B45309] dark:text-[#FBBF24]' },
 quote_ready: { text: 'Quote Sent', tone: 'text-[#0F766E] dark:text-[#2DD4BF]' },
 revision_requested: { text: 'Revision Requested', tone: 'text-[#B45309] dark:text-[#FBBF24]' },
 accepted: { text: 'Confirmed', tone: 'text-[#059669] dark:text-[#34D399]' },
 declined: { text: 'Declined', tone: 'text-[#DC2626] dark:text-[#F87171]' },
};

export const SellerStudioView: React.FC = () => {
 const {
 user: firebaseUser,
 authReady,
 signingIn,
 signInWithGoogle,
 signOutUser,
 } = useFirebaseAuth();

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
 canViewQuoteContacts,
 addProduct,
 updateProduct,
 deleteProduct,
 bulkUpdateProductsStatus,
 bulkDeleteProducts,
 saveSellerQuote,
 unlockQuoteRequest,
 initiateRfqUnlock,
 platformConfig,
 rfqPayments,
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

 const getRfqFee = (quote: QuoteRequest) =>
  calculateRfqUnlockFee(
  {
   declaredBudgetKes: quote.declaredBudgetKes,
   budgetMinKes: quote.budgetMinKes,
   budgetMaxKes: quote.budgetMaxKes,
   category: quote.lineItems[0]?.category,
  },
  platformConfig
  ).feeKes;

 const getRfqPayment = (quoteId: string) =>
  rfqPayments.find(
  (payment) => payment.quoteId === quoteId && payment.vendorId === activeVendor.id
  );

 const defaultSavedPaymentMethod = (activeVendor.savedPaymentMethods ?? []).find(
  (saved) => saved.id === activeVendor.defaultPaymentMethodId
 );

 const handleUnlockRfq = (quote: QuoteRequest) => {
  unlockTriggerRef.current = document.activeElement as HTMLElement | null;
  setUnlockTarget(quote);
  setUnlockMethod(
   activeVendor.autoPayRfqEnabled && defaultSavedPaymentMethod ? 'card' : 'manual'
  );
 };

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
 const unlocked = canViewQuoteContacts(q);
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
 }, [vendorQuotes, rfqStatusFilter, rfqSearchQuery, canViewQuoteContacts]);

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
 if (!canViewQuoteContacts(q)) lockedPending += 1;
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
 }, [vendorQuotes, vendorProducts, vendorDispatches, canViewQuoteContacts]);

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
 refund: 'Refund',
 credit: 'Account credit',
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
 canViewQuoteContacts(order) ? order.renterName : 'Locked',
 canViewQuoteContacts(order) ? order.renterEmail : 'Locked',
 canViewQuoteContacts(order) ? order.renterPhone : 'Locked',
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
 canViewQuoteContacts(order) ? 'Yes' : 'No',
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
 if (!firebaseUser || !firebaseUser.emailVerified) {
  showToast('Sign in with Google before uploading rental products.');
  e.target.value = '';
  return;
 }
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
 const ok = await addProduct({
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
 if (ok) {
  imported += 1;
 } else {
  skipped += 1;
 }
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

 const previewQuote = useMemo<QuoteRequest>(() => {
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
 productId: 'preview-marquee',
 productName: '10m × 20m Sailcloth Garden Pavilion',
 category: 'Tents',
 quantity: 1,
 days: 3,
 catalogRate: 48000,
 quotedRate: 45000,
 discountAmount: 0,
 },
 {
 productId: 'preview-seating',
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
  const [builderSectionFolder, setBuilderSectionFolder] = useState<'items' | 'fees' | 'format' | 'terms'>('items');
  const [isQuotePreviewExpanded, setIsQuotePreviewExpanded] = useState(true);
  const [showQuotePreviewDrawer, setShowQuotePreviewDrawer] = useState(false);
  const [selectedRfqDetail, setSelectedRfqDetail] = useState<QuoteRequest | null>(null);
 const [unlockTarget, setUnlockTarget] = useState<QuoteRequest | null>(null);
 const [unlockMethod, setUnlockMethod] = useState<'manual' | 'card'>('manual');
 const unlockDialogRef = useRef<HTMLDivElement | null>(null);
 const unlockTriggerRef = useRef<HTMLElement | null>(null);
 const rfqDetailDialogRef = useRef<HTMLDivElement | null>(null);
 const quotePreviewDialogRef = useRef<HTMLDivElement | null>(null);
 useFocusTrap(
  Boolean(unlockTarget),
  unlockDialogRef,
  () => setUnlockTarget(null),
  unlockTriggerRef
 );
 useFocusTrap(
  Boolean(selectedRfqDetail),
  rfqDetailDialogRef,
  () => setSelectedRfqDetail(null)
 );
 useFocusTrap(
  showQuotePreviewDrawer,
  quotePreviewDialogRef,
  () => setShowQuotePreviewDrawer(false)
 );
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
 buildMonthlyTrend(vendorQuotes, vendorDispatches),
 buildTopItemPerformance(vendorProducts, vendorQuotes, vendorDispatches),
 buildFunnel(vendorQuotes)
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
 case 'builder': {
 const canExportQuote = Boolean(
  activeBuilderQuote && canViewQuoteContacts(activeBuilderQuote)
 );
 return {
 label: activeBuilderQuote
  ? canExportQuote
   ? 'Export Quote PDF'
   : 'Unlock to Export'
  : 'Browse RFQs',
 Icon: activeBuilderQuote ? (canExportQuote ? FileDown : Lock) : Inbox,
 disabled: Boolean(activeBuilderQuote && !canExportQuote),
 onClick: () => {
  if (activeBuilderQuote && canExportQuote) {
   openQuoteExportPage(activeBuilderQuote.id, 'seller');
  } else if (!activeBuilderQuote) {
   setSellerTab('requests');
  }
 },
 };
 }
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
 {unlockTarget && (
  <div
   role="presentation"
   className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
   onClick={() => setUnlockTarget(null)}
  >
   <div
    ref={unlockDialogRef}
    role="dialog"
    aria-modal="true"
    aria-labelledby="rfq-unlock-title"
    className={`w-full max-w-lg max-h-[calc(100vh-2rem)] overflow-y-auto rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] p-6 ${AP_SURFACES.card}`}
    onClick={(event) => event.stopPropagation()}
   >
    <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
     <div>
      <p className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
       {unlockTarget.id}
      </p>
      <h2 id="rfq-unlock-title" className="mt-1 text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
       Unlock client contacts
      </h2>
     </div>
     <button
      type="button"
      onClick={() => setUnlockTarget(null)}
      aria-label="Close unlock dialog"
      className={`inline-flex h-9 w-9 items-center justify-center rounded-[var(--ap-radius-md,8px)] ${AP_SURFACES.btnNeutral}`}
     >
      <X className="h-4 w-4" aria-hidden="true" />
     </button>
    </div>
    <div className="mt-5 space-y-4">
     <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
       Unlock fee
      </p>
      <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
       {formatCurrency(calculateRfqUnlockFee(
    {
     declaredBudgetKes: unlockTarget.declaredBudgetKes,
     budgetMinKes: unlockTarget.budgetMinKes,
     budgetMaxKes: unlockTarget.budgetMaxKes,
     category: unlockTarget.lineItems[0]?.category,
    },
    platformConfig
   ).feeKes)}
      </p>
      <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
       {(calculateRfqUnlockFee(
    {
     declaredBudgetKes: unlockTarget.declaredBudgetKes,
     budgetMinKes: unlockTarget.budgetMinKes,
     budgetMaxKes: unlockTarget.budgetMaxKes,
     category: unlockTarget.lineItems[0]?.category,
    },
    platformConfig
   )).formula}
      </p>
     </div>
     {(() => {
      const existing = getRfqPayment(unlockTarget.id);
      if (!existing) return null;
      return (
       <p className="rounded-[var(--ap-radius-md,8px)] border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-xs font-semibold text-[#B45309] dark:border-[#FBBF24]/30 dark:bg-[#451A03]/50 dark:text-[#FBBF24]">
        A {existing.status.replaceAll('_', ' ')} payment already exists. Contacts open after finance verification.
       </p>
      );
     })()}
     <fieldset>
      <legend className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Payment method</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
       <label className="flex min-h-[44px] items-center gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
        <input
         type="radio"
         name="rfq-unlock-method"
         checked={unlockMethod === 'manual'}
         onChange={() => setUnlockMethod('manual')}
         className="accent-[#0F766E]"
        />
        Manual payment review
       </label>
       <label className="flex min-h-[44px] items-center gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
        <input
         type="radio"
         name="rfq-unlock-method"
         checked={unlockMethod === 'card'}
         onChange={() => setUnlockMethod('card')}
         className="accent-[#0F766E]"
        />
        Hosted card checkout
       </label>
      </div>
      <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
       Card opens Stripe checkout; contacts unlock after verification.
      </p>
     </fieldset>
     <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
      Refunds apply to invalid or duplicate RFQs only.
     </p>
    </div>
    <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
     <button
      type="button"
      onClick={() => setUnlockTarget(null)}
      className={`inline-flex h-10 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs ${AP_SURFACES.btnNeutral}`}
     >
      Cancel
     </button>
     <button
      type="button"
      disabled={Boolean(getRfqPayment(unlockTarget.id))}
      onClick={() => {
       void initiateRfqUnlock(unlockTarget.id, unlockMethod).then((submitted) => {
        if (submitted) setUnlockTarget(null);
       });
      }}
      className={`inline-flex h-10 items-center gap-2 rounded-[var(--ap-radius-md,8px)] px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${AP_SURFACES.btnPrimary}`}
     >
      <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
      Submit {formatCurrency(calculateRfqUnlockFee(
    {
     declaredBudgetKes: unlockTarget.declaredBudgetKes,
     budgetMinKes: unlockTarget.budgetMinKes,
     budgetMaxKes: unlockTarget.budgetMaxKes,
     category: unlockTarget.lineItems[0]?.category,
    },
    platformConfig
   ).feeKes)} request
     </button>
    </div>
   </div>
  </div>
 )}
 {/* Floating Studio Sidebar */}
 <aside
 aria-label="Seller Studio sidebar"
 className={`no-print sticky top-4 hidden h-[calc(100vh-2rem)] my-4 ml-4 shrink-0 flex-col rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] transition-[width] duration-200 z-30 lg:flex ${
 sidebarCollapsed ? 'w-[74px]' : 'w-[244px]'
 }`}
 >
 {/* Sidebar Header: Brand Mark & Pin/Collapse Toggle */}
 <div className={`px-3.5 pt-4 pb-3 border-b border-[#E2E8F0] dark:border-[#1F2937] flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'}`}>
 {!sidebarCollapsed && (
 <div className="flex items-center gap-2.5 min-w-0">
 {activeVendor.logoDataUrl ? (
 <img
 src={activeVendor.logoDataUrl}
 alt={`${activeVendor.name} logo`}
 referrerPolicy="no-referrer"
 className="h-9 w-9 shrink-0 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#090D16] object-contain p-0.5"
 />
 ) : (
 <div className="h-9 w-9 shrink-0 rounded-[var(--ap-radius-md,8px)] bg-[#0F766E] text-white flex items-center justify-center text-sm font-bold">
 {activeVendor.name.charAt(0)}
 </div>
 )}
 <div className="min-w-0">
 <p className="truncate text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
 {activeVendor.name}
 </p>
 <p className={`truncate text-[11px] font-medium flex items-center gap-1 ${
 activeVendor.kycStatus === 'verified'
 ? 'text-[#059669] dark:text-[#34D399]'
 : 'text-[#B45309] dark:text-[#FBBF24]'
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
 className="group relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer transition-colors"
 >
 {sidebarCollapsed ? (
 <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
 ) : isWideTab && sidebarPinMode === 'pinned_open' ? (
 <Pin className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
 ) : (
 <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
 )}
 </button>
 </div>

 {/* Navigation Items */}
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
 className={`group relative flex items-center gap-3 rounded-[var(--ap-radius-md,8px)] px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
 active
 ? 'bg-[#0F766E] text-white'
 : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
 } ${sidebarCollapsed ? 'justify-center px-0 h-10 w-10 mx-auto' : ''}`}
 >
 <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
 {!sidebarCollapsed ? (
 <>
 <span className="truncate flex-1 text-left">{label}</span>
 {badge !== null && (
 <span
 className={`ml-auto rounded-[var(--ap-radius-sm,4px)] px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums ${
 active
 ? 'bg-white/20 text-white'
 : id === 'alerts'
 ? 'bg-[#FEF2F2] text-[#DC2626] dark:bg-[#450A0A]/60 dark:text-[#F87171]'
 : 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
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
 id === 'alerts' ? 'bg-[#DC2626]' : 'bg-[#D97706]'
 }`}
 />
 )}
 <span
 role="tooltip"
 className="pointer-events-none absolute left-full top-1/2 z-50 ml-3.5 -translate-y-1/2 inline-flex items-center gap-2 rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#0F172A] dark:bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#0F172A] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150 whitespace-nowrap"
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

 {/* Auto-Collapse Pin Status Footer */}
 <div className="border-t border-[#E2E8F0] dark:border-[#1F2937] px-3 py-3 flex items-center justify-center">
 {sidebarCollapsed ? (
 <button
 type="button"
 onClick={() => setSidebarPinMode('pinned_open')}
 title={isWideTab ? 'Auto-collapsed for wide view · Click to pin open' : 'Sidebar collapsed · Click to expand'}
 aria-label="Pin sidebar open"
 className="group relative flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer transition-colors"
 >
 <Pin className="h-3.5 w-3.5" aria-hidden="true" />
 <span
 role="tooltip"
 className="pointer-events-none absolute left-full top-1/2 z-50 ml-3.5 -translate-y-1/2 rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#0F172A] dark:bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#0F172A] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 whitespace-nowrap"
 >
 {isWideTab ? 'Wide view · Pin open' : 'Expand sidebar'}
 </span>
 </button>
 ) : (
 <button
 type="button"
 onClick={() => setSidebarPinMode(sidebarPinMode === 'pinned_open' ? 'auto' : 'pinned_open')}
 className="flex w-full items-center justify-between gap-2 rounded-[var(--ap-radius-md,8px)] bg-[#F1F5F9] dark:bg-[#090D16] px-3 py-1.5 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer transition-colors"
 >
 <span className="flex items-center gap-1.5 truncate">
 <Pin className={`h-3 w-3 shrink-0 ${sidebarPinMode === 'pinned_open' ? 'text-[#0F766E] dark:text-[#2DD4BF]' : ''}`} aria-hidden="true" />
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
 {/* Top Header Bar */}
 <header className="no-print mb-6 flex flex-col gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-5 xl:flex-row xl:items-center xl:justify-between">
 <div className="flex flex-wrap items-center gap-4 min-w-0">
 <div className="min-w-0">
 <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF] mb-0.5">
 <AtelierGradientLogo className="h-4 w-4 shrink-0" />
 <span>Seller Studio</span>
 <span aria-hidden="true">·</span>
 <span className="truncate max-w-[180px] text-[#64748B] dark:text-[#94A3B8]">{activeVendor.city}</span>
 </div>
 <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 {currentSection?.label}
 </h1>
 </div>

 {/* Header-Mounted Shop & Role Switchers */}
 <div className="flex flex-wrap items-center gap-2">
 <div className="relative inline-flex items-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] pl-3 pr-7 h-9 focus-within:border-[#0F766E]">
 <Store className="h-3.5 w-3.5 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
 <select
 aria-label="Active shop"
 value={activeVendor.id}
 onChange={(e) => {
 setActiveVendorId(e.target.value);
 setSelectedQuoteId(null);
 }}
 className="h-full appearance-none bg-transparent pl-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none cursor-pointer max-w-[180px] truncate"
 >
 {vendors.map((v) => (
 <option key={v.id} value={v.id}>
 {v.name}
 </option>
 ))}
 </select>
 <ChevronDown
 className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]"
 aria-hidden="true"
 />
 </div>

 <div className="relative inline-flex items-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] pl-3 pr-7 h-9 focus-within:border-[#0F766E]">
 <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
 <select
 aria-label="Active operator"
 value={activeMember.id}
 onChange={(e) => setActiveTeamMember(activeVendor.id, e.target.value)}
 className="h-full appearance-none bg-transparent pl-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none cursor-pointer max-w-[200px] truncate"
 >
 {teamMembers.map((m) => (
 <option key={m.id} value={m.id}>
 {m.name} ({ROLE_PRESET_INFO[m.rolePreset]?.label ?? m.rolePreset})
 </option>
 ))}
 </select>
 <ChevronDown
 className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]"
 aria-hidden="true"
 />
 </div>
 </div>
 </div>

 {/* Direct Header Controls */}
 <div className="flex flex-wrap items-center gap-2 shrink-0">
 <button
 type="button"
 onClick={handleGoBack}
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
 >
 <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Back</span>
 </button>

 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
 >
 <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Storefront</span>
 </button>

 <button
 type="button"
 onClick={(e) => toggleTheme(e)}
 aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dim mode'}
 title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dim mode'}
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
 >
 {theme === 'dark' ? (
 <Sun className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
 ) : (
 <Moon className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
 )}
 <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dim'}</span>
 </button>

 {authReady && (
  firebaseUser ? (
   <div className="inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] pl-2.5 pr-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]">
    <span className="max-w-[110px] truncate">
     {firebaseUser.displayName?.split(' ')[0] || firebaseUser.email?.split('@')[0] || 'Account'}
    </span>
    <button
     type="button"
     onClick={() => void signOutUser()}
     aria-label="Sign out"
     title="Sign out"
     className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--ap-radius-sm,4px)] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#1F2937] dark:hover:text-[#F8FAFC] cursor-pointer"
    >
     <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
   </div>
  ) : (
   <button
    type="button"
    disabled={signingIn}
    onClick={() => void signInWithGoogle()}
    className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 text-xs whitespace-nowrap shrink-0 disabled:opacity-50 ${AP_SURFACES.btnNeutral}`}
   >
    <LogIn className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
    <span>{signingIn ? 'Signing in...' : 'Sign in'}</span>
   </button>
  )
 )}

 <button
 type="button"
 disabled={contextualAction.disabled}
 onClick={contextualAction.onClick}
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 text-xs whitespace-nowrap shrink-0 disabled:opacity-50 ${AP_SURFACES.btnPrimary}`}
 >
 <ContextualIcon className="h-3.5 w-3.5" aria-hidden="true" />
 <span>{contextualAction.label}</span>
 </button>
 </div>
 </header>

 {/* Pending KYC Warning Banner */}
 {activeVendor.kycStatus === 'pending' && (
 <div className="no-print mb-6 flex flex-col gap-3 rounded-[var(--ap-radius-xl,12px)] border border-[#F59E0B]/40 bg-[#FFFBEB] dark:border-[#FBBF24]/30 dark:bg-[#451A03]/50 p-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="flex items-start gap-3 text-xs text-[#0F172A] dark:text-[#F8FAFC]">
 <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]" aria-hidden="true" />
 <div>
 <p className="font-bold text-[#B45309] dark:text-[#FBBF24]">
 KYC Verification Pending — {activeVendor.name}
 </p>
 <p className="mt-0.5 text-[#475569] dark:text-[#94A3B8]">
 Save drafts now; publishing requires verification.
 </p>
 </div>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <button
 type="button"
 onClick={() => setSellerTab('shop_kyc')}
 className={`rounded-[var(--ap-radius-md,8px)] px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Review KYC
 </button>
 </div>
 </div>
 )}

 {/* Mobile Sub-Navigation Strip */}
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
 className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-[#0F766E] text-white'
 : 'border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
 }`}
 >
 <Icon className="h-3.5 w-3.5" aria-hidden="true" />
 <span>{label}</span>
 {badge !== null && (
 <span className={`ml-0.5 rounded-[var(--ap-radius-sm,4px)] px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums ${
 active
 ? 'bg-white/20 text-white'
 : id === 'alerts'
 ? 'bg-[#FEF2F2] text-[#DC2626] dark:bg-[#450A0A]/60 dark:text-[#F87171]'
 : 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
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
 <span className="text-base sm:text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Getting started
 </span>
 <span className="font-mono text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 {[
 !!activeVendor,
 activeVendor?.kycStatus === 'verified',
 vendorProducts.length > 0,
 !!activeVendor?.quoteTemplateId,
 vendorDispatches.length > 0,
 ].filter(Boolean).length} of 5 done
 </span>
 <ChevronDown
 className={`h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8] transition-transform ${onboardingExpanded ? 'rotate-180' : ''}`}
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
 className="flex h-7 w-7 items-center justify-center rounded-[var(--ap-radius-md,8px)] text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </div>
 <div className="mt-3 h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1F2937]">
 <div
 className="h-full rounded-full bg-[#0F766E] transition-all"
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
 { label: 'Create shop profile', done: !!activeVendor },
 { label: 'Complete KYC verification', done: activeVendor?.kycStatus === 'verified' },
 { label: 'Add first product', done: vendorProducts.length > 0 },
 { label: 'Select quotation format', done: !!activeVendor?.quoteTemplateId },
 { label: 'Log first dispatch', done: vendorDispatches.length > 0 },
 ].map((step) => (
 <li key={step.label} className="flex items-center gap-2 text-sm">
 <span
 className={`flex h-5 w-5 items-center justify-center rounded-[var(--ap-radius-sm,4px)] text-[10px] font-bold ${
 step.done
 ? 'bg-[#0F766E] text-white'
 : 'border border-[#E2E8F0] dark:border-[#1F2937] text-[#64748B] dark:text-[#94A3B8]'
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
 ? 'text-[#64748B] dark:text-[#94A3B8] line-through'
 : 'text-[#0F172A] dark:text-[#F8FAFC]'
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

  {/* Executive KPI Grid */}
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
  {/* Card 1: Total Earnings */}
  <div className={`p-5 transition-shadow ${AP_SURFACES.card}`}>
  <div className="flex items-center justify-between">
  <p className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
  Total Earnings
  </p>
  <span className="inline-flex items-center rounded-[var(--ap-radius-sm,4px)] bg-[#ECFDF5] dark:bg-[#064E3B]/50 px-2 py-0.5 font-mono text-xs font-bold text-[#059669] dark:text-[#34D399]">
    +13% MoM
  </span>
  </div>
  <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
  {formatCurrency(studioStats.confirmedRevenue)}
  </p>
  <div className="mt-2.5 flex items-center gap-2 font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
    <span className="font-semibold text-[#059669] dark:text-[#34D399]">+KES {Math.round(studioStats.confirmedRevenue * 0.13).toLocaleString()}</span>
    <span>·</span>
    <span>{vendorQuotes.filter((q) => q.status === 'accepted').length} bookings</span>
  </div>
  </div>
 {/* Card 2: Pending RFQs */}
 <div className={`p-5 transition-shadow ${AP_SURFACES.card}`}>
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
 Pending RFQs
 </p>
 <div className={`h-9 w-9 rounded-[var(--ap-radius-md,8px)] flex items-center justify-center ${
 studioStats.pending > 0
 ? 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
 : 'bg-[#F1F5F9] dark:bg-[#090D16] text-[#64748B] dark:text-[#94A3B8]'
 }`}>
 <Inbox className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {studioStats.pending}
 </p>
 <p className="mt-2.5 truncate text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 {studioStats.lockedPending > 0
 ? `${studioStats.lockedPending} locked · from ${formatCurrency(platformConfig.rfq.minFeeKes)}`
 : `${vendorQuotes.length} total RFQs`}
 </p>
 </div>

 {/* Card 3: Catalog Inventory */}
 <div className={`p-5 transition-shadow ${AP_SURFACES.card}`}>
 <div className="flex items-center justify-between">
 <p className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
 Catalog Inventory
 </p>
 <div className="h-9 w-9 rounded-[var(--ap-radius-md,8px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
 <Package className="h-4 w-4" aria-hidden="true" />
 </div>
 </div>
 <div className="mt-2 flex items-baseline gap-1.5">
 <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {studioStats.activeSkus}
 </p>
 <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
 / {activePlan.maxActiveProducts ?? '∞'} cap
 </span>
 </div>
 <p className="mt-2.5 truncate text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 {studioStats.totalStockUnits.toLocaleString('en-KE')} units
 </p>
 </div>

  {/* Card 4: Wallet Balance */}
  <div className={`p-5 transition-shadow ${AP_SURFACES.card}`}>
  <div className="flex items-center justify-between">
  <p className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
  Ata Wallet
  </p>
  <span className="inline-flex items-center rounded-[var(--ap-radius-sm,4px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">
    Active
  </span>
  </div>
  <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#059669] dark:text-[#34D399]">
  {formatCurrency(activeVendor.walletBalance)}
  </p>
  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
    <span className="inline-flex items-center rounded-[var(--ap-radius-sm,4px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-1.5 py-0.5 text-[#0F766E] dark:text-[#2DD4BF] font-semibold">
      Avl: {formatCurrency(activeVendor.walletBalance)}
    </span>
    <span className="inline-flex items-center rounded-[var(--ap-radius-sm,4px)] bg-[#FFFBEB] dark:bg-[#451A03]/50 px-1.5 py-0.5 text-[#B45309] dark:text-[#FBBF24] font-semibold">
      Hold: KES 0
    </span>
    <span className="inline-flex items-center rounded-[var(--ap-radius-sm,4px)] bg-[#ECFDF5] dark:bg-[#064E3B]/50 px-1.5 py-0.5 text-[#059669] dark:text-[#34D399] font-semibold">
      +3 Deposits
    </span>
  </div>
  </div>
  </div>

 {/* 2-Column Analytical & Operational Grid */}
 <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
 {/* Left: Revenue Pipeline & Actionable RFQ Queue */}
 <div className="space-y-6 lg:col-span-7">
 {/* Revenue & Quotation Pipeline */}
 <div className={`p-6 ${AP_SURFACES.card}`}>
 <div className="flex items-baseline justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
 <div>
 <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Revenue & Pipeline
 </h2>
 <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
 Total pipeline:{' '}
 <span className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {formatCurrency(studioStats.confirmedRevenue + studioStats.quotedPipelineKes + studioStats.incomingBaselineKes)}
 </span>
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('requests')}
 className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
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
 label: 'Confirmed',
 count: studioStats.acceptedCount,
 amount: studioStats.confirmedRevenue,
 dotClass: 'bg-[#059669]',
 barClass: 'bg-[#059669]',
 },
 {
 label: 'Quoted',
 count: studioStats.ready,
 amount: studioStats.quotedPipelineKes,
 dotClass: 'bg-[#0F766E]',
 barClass: 'bg-[#0F766E]',
 },
 {
 label: 'Open RFQs',
 count: studioStats.pending,
 amount: studioStats.incomingBaselineKes,
 dotClass: 'bg-[#D97706]',
 barClass: 'bg-[#D97706]',
 },
 ];
 return (
 <div className="mt-5 space-y-4">
 {/* Segmented multi-colored pipeline bar */}
 <div className="h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-[#090D16] border border-[#E2E8F0] dark:border-[#1F2937] flex gap-0.5 p-0.5">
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
 <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] truncate">
 {stage.label}
 </span>
 </div>
 <p className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {formatCurrency(stage.amount)}
 </p>
 <p className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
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
 <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-5 py-3.5">
 <h2 className="text-xs font-bold tracking-wide text-[#0F172A] dark:text-[#F8FAFC]">
 Recent RFQs & Bookings
 </h2>
 <button
 type="button"
 onClick={() => setSellerTab('requests')}
 className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
 >
 Manage All ({vendorQuotes.length})
 </button>
 </div>

 {vendorQuotes.length === 0 ? (
 <div className="p-8 text-center">
 <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 No quote requests yet
 </p>
 <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
 Verify KYC and publish items to receive RFQs.
 </p>
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-xs">
 <caption className="sr-only">Recent vendor quotes</caption>
 <thead>
 <tr className="border-b border-[#E2E8F0] dark:border-[#1F2937] text-[#64748B] dark:text-[#94A3B8]">
 <th scope="col" className="py-2.5 px-5 font-semibold">Event</th>
 <th scope="col" className="py-2.5 px-3 font-semibold">Status</th>
 <th scope="col" className="py-2.5 px-3 text-right font-semibold">
 Value (KES)
 </th>
 <th scope="col" className="py-2.5 px-5 text-right font-semibold">Next</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
 {vendorQuotes.slice(0, 5).map((q) => {
 const totals = calculateSellerQuoteTotals(
 q.lineItems,
 q.sellerQuote
 );
 const statusMeta = QUOTE_STATUS_LABEL[q.status];
 const unlocked = canViewQuoteContacts(q);
 const displayAmount =
 q.status === 'estimate_requested' && !unlocked
 ? q.estimateSummary.estimatedTotal
 : totals.finalTotal;
 return (
 <tr key={q.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1F2937]/60 transition-colors">
 <td className="py-3 px-5">
 <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 {q.eventContext.eventName}
 </p>
 <p className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 {q.id} · {formatDateShort(q.eventContext.startDate)}
 </p>
 </td>
 <td className="py-3 px-3">
 <StatusBadge status={q.status} label={statusMeta.text} />
 </td>
 <td className="py-3 px-3 text-right font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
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
 className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap cursor-pointer"
 >
 Open Builder
 </button>
 ) : (
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => handleUnlockRfq(q)}
 className="font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline disabled:opacity-45 whitespace-nowrap cursor-pointer"
 >
 Unlock ({formatCurrency(getRfqFee(q))})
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
 <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Inventory by Category
 </h2>
 <button
 type="button"
 onClick={() => setSellerTab('inventory')}
 className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
 >
 Inventory →
 </button>
 </div>

 {categoryBreakdown.length === 0 ? (
 <div className="mt-5 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-5 text-center">
 <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
 No active listings yet for {activeVendor.name}.
 </p>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(null)}
 className={`mt-3 inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 Post First Product
 </button>
 </div>
 ) : (
 <dl className="mt-4 divide-y divide-[#E2E8F0] dark:divide-[#1F2937] text-xs">
 {categoryBreakdown.map((row) => {
 const catToken = getCategoryToken(row.category);
 const CatIcon = catToken.icon;
 return (
 <div
 key={row.category}
 className="flex items-center justify-between gap-3 py-2.5"
 >
 <div className="flex items-center gap-2.5 min-w-0">
 <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--ap-radius-md,8px)] ${catToken.iconBoxClass}`}>
 <CatIcon className="h-4 w-4" aria-hidden="true" />
 </span>
 <div className="min-w-0">
 <dt className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{row.category}</dt>
 <dd className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 {row.activeCount} {row.activeCount === 1 ? 'item' : 'items'} · {row.totalUnits.toLocaleString('en-KE')} units
 </dd>
 </div>
 </div>
 <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums shrink-0">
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
 <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Upcoming Dispatches
 </h2>
 <p className="mt-0.5 text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 <span className="font-semibold text-[#059669] dark:text-[#34D399]">
 {studioStats.availableUnits.toLocaleString('en-KE')} avail
 </span>{' '}
 · {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out
 </p>
 </div>
 <button
 type="button"
 onClick={() => setSellerTab('alerts')}
 className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
 >
 Alerts ({activeVendorAlertCount}) →
 </button>
 </div>

 {vendorDispatches.filter((d) => d.status !== 'returned').length === 0 ? (
 <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
 No active rental dispatches yet.
 </p>
 ) : (
 <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] text-xs">
 {vendorDispatches
 .filter((d) => d.status !== 'returned')
 .slice(0, 4)
 .map((d) => (
 <div
 key={d.id}
 className="flex items-start justify-between gap-3 py-2.5"
 >
 <div className="min-w-0">
 <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
 {d.eventName}
 </p>
 <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 {d.renterName} · Collect {formatDateShort(d.collectionDate)}
 </p>
 </div>
 <span className="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums shrink-0">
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
 className={`rounded-[var(--ap-radius-md,8px)] px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Manage Dispatches
 </button>
 <button
 type="button"
 onClick={() => openVendorProfile(activeVendor.id)}
 className={`inline-flex items-center justify-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
 View Storefront
 </button>
 </div>
 </div>

 {/* Storefront Operations & Quick Links */}
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Storefront & Account
 </h2>

 <dl className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] text-xs">
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#64748B] dark:text-[#94A3B8]">KYC Status</dt>
 <dd>
 <StatusBadge
 status={activeVendor.kycStatus === 'verified' ? 'verified' : 'pending'}
 label={activeVendor.kycStatus === 'verified' ? 'Verified' : 'Pending'}
 />
 </dd>
 </div>
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#64748B] dark:text-[#94A3B8]">Plan</dt>
 <dd className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {activePlan.name} ({formatCurrency(activePlan.monthlyPriceKes)}/mo)
 </dd>
 </div>
 <div className="flex items-center justify-between gap-3 py-2.5">
 <dt className="text-[#64748B] dark:text-[#94A3B8]">Operator</dt>
 <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 {activeMember.name} · {ROLE_PRESET_INFO[activeMember.rolePreset].label}
 </dd>
 </div>
 </dl>

 <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
 <button
 type="button"
 onClick={() => setSellerTab('team')}
 className={`rounded-[var(--ap-radius-md,8px)] px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Team & Access
 </button>
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className={`rounded-[var(--ap-radius-md,8px)] px-3.5 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Plan & Wallet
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
 <div className={`flex items-center gap-2.5 px-5 py-3.5 text-xs text-[#64748B] dark:text-[#94A3B8] ${AP_SURFACES.card}`}>
 <Lock className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
 <p>
 <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{activeMember.name}</strong> has view-only RFQ access.{' '}
 <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Approve & Send Quotes</strong> is required to unlock or send.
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
 className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
 active
 ? 'bg-[#0F766E] text-white'
 : 'border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8] hover:border-[#0F766E]/40 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/80' : 'text-[#64748B] dark:text-[#94A3B8]'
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
 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]"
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
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 )}
 </div>
 <button
 type="button"
 onClick={handleDownloadOrders}
 className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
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
 <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 No quote requests yet
 </h2>
 </div>
 ) : filteredVendorQuotes.length === 0 ? (
 <div className="p-12 text-center space-y-3">
 <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 No matching quote requests
 </p>
 <button
 type="button"
 onClick={() => {
 setRfqStatusFilter('all');
 setRfqSearchQuery('');
 }}
 className={`inline-flex items-center rounded-[var(--ap-radius-md,8px)] px-4 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Clear filters
 </button>
 </div>
 ) : (
 <div className="overflow-x-auto">
 <table className="w-full border-collapse text-left text-sm">
 <caption className="sr-only">Vendor quote requests</caption>
 <thead>
 <tr className="border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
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
 <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
 {filteredVendorQuotes.map((q) => {
 const totals = calculateSellerQuoteTotals(
 q.lineItems,
 q.sellerQuote
 );
 const statusMeta = QUOTE_STATUS_LABEL[q.status];
 const unlocked = canViewQuoteContacts(q);
 const syncedDispatch =
 q.status === 'accepted'
 ? dispatches.find((d) => d.quoteId === q.id)
 : undefined;
 return (
 <tr key={q.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#1F2937]/60 transition-colors">
 <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {q.id}
 </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedRfqDetail(q)}
                              className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] text-left cursor-pointer transition-colors"
                            >
                              {q.eventContext.eventName}
                            </button>
                            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                              {unlocked
                                ? `${q.renterName} · ${q.lineItems.length} items`
                                : `${q.eventContext.venueAddress} · Locked`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedRfqDetail(q)}
                            className="text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap cursor-pointer shrink-0"
                          >
                            Details →
                          </button>
                        </div>
                      </td>
 <td className="py-3.5 px-4 text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums whitespace-nowrap">
 {formatDateShort(q.eventContext.startDate)}
 </td>
 <td className="py-3.5 px-4">
 <div className="flex flex-col items-start gap-1">
 <StatusBadge status={q.status} label={statusMeta.text} />
 {syncedDispatch && (
 <span className="font-mono text-[10px] font-semibold text-[#059669] dark:text-[#34D399]">
 Synced {syncedDispatch.id}
 </span>
 )}
 </div>
 </td>
 <td className="py-3.5 px-4 text-right font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 {formatCurrency(q.estimateSummary.estimatedTotal)}
 </td>
 <td className="py-3.5 px-4 text-right font-mono text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {unlocked ? formatCurrency(totals.finalTotal) : 'Locked'}
 </td>
 <td className="py-3.5 px-5 text-right">
 {unlocked ? (
 <div className="inline-flex items-center justify-end gap-1.5">
 {syncedDispatch && (
 <button
 type="button"
 onClick={() => setSellerTab('dispatches')}
 className="inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-2.5 py-1.5 text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#0F766E]/15 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
 >
 <Truck className="h-3 w-3" aria-hidden="true" />
 Dispatch
 </button>
 )}
 <button
 type="button"
 onClick={() => {
 setSelectedQuoteId(q.id);
 setSellerTab('builder');
 }}
 className={`rounded-[var(--ap-radius-md,8px)] px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnTertiary}`}
 >
 {q.status === 'estimate_requested' ? 'Prepare Quote' : 'Open Quote'}
 </button>
 </div>
 ) : (
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => handleUnlockRfq(q)}
 className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnPrimary}`}
 >
 <Unlock className="h-3 w-3" aria-hidden="true" />
 Unlock ({formatCurrency(getRfqFee(q))})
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
                className="fixed inset-0 z-50 flex items-center justify-end bg-black/45 p-4"
              >
                <div ref={rfqDetailDialogRef} className={`w-full max-w-lg h-[calc(100vh-2rem)] overflow-y-auto rounded-[var(--ap-radius-xl,12px)] p-6 shadow-2xl ${AP_SURFACES.card} space-y-5 animate-in slide-in-from-right duration-200`}>
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                        {selectedRfqDetail.id}
                      </span>
                      <h3 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                        {selectedRfqDetail.eventContext.eventName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedRfqDetail(null)}
                      aria-label="Close drawer"
                      className="flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="space-y-4 text-xs">
                    <div className={`p-3.5 space-y-2 ${AP_SURFACES.panel}`}>
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Client & Event</p>
                        <StatusBadge status={selectedRfqDetail.status} label={QUOTE_STATUS_LABEL[selectedRfqDetail.status].text} />
                      </div>
                      {canViewQuoteContacts(selectedRfqDetail) ? (
                        <p className="text-[#475569] dark:text-[#94A3B8]">
                          {selectedRfqDetail.renterName} · {selectedRfqDetail.renterPhone} · {selectedRfqDetail.renterEmail}
                        </p>
                      ) : (
                        <p className="text-[#B45309] dark:text-[#FBBF24] font-semibold">
                          Contacts masked · Unlock for {formatCurrency(getRfqFee(selectedRfqDetail))}
                        </p>
                      )}
                      <p className="text-[#0F172A] dark:text-[#F8FAFC] pt-1">
                        <strong>Venue:</strong> {selectedRfqDetail.eventContext.venueAddress}
                      </p>
                      <p className="text-[#64748B] dark:text-[#94A3B8]">
                        <strong>Dates:</strong> {formatDateShort(selectedRfqDetail.eventContext.startDate)} – {formatDateShort(selectedRfqDetail.eventContext.endDate)} · {selectedRfqDetail.eventContext.guestCount} guests
                      </p>
                      {selectedRfqDetail.eventContext.notes && (
                        <p className="text-[#64748B] dark:text-[#94A3B8] pt-1 border-t border-[#E2E8F0] dark:border-[#1F2937]">
                          <strong>Notes:</strong> {selectedRfqDetail.eventContext.notes}
                        </p>
                      )}
                    </div>

                    {selectedRfqDetail.revisionNote && (
                      <div className="rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/40 p-3 text-xs text-[#0F766E] dark:text-[#2DD4BF]">
                        <strong>Revision:</strong> {selectedRfqDetail.revisionNote}
                      </div>
                    )}

                    <div className={`p-3.5 space-y-3 ${AP_SURFACES.panel}`}>
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          Line Items ({selectedRfqDetail.lineItems.length})
                        </p>
                        <span className="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                          Est: {formatCurrency(selectedRfqDetail.estimateSummary.estimatedTotal)}
                        </span>
                      </div>
                      <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] space-y-2">
                        {selectedRfqDetail.lineItems.map((li) => (
                          <div key={li.productId} className="flex items-center justify-between pt-2">
                            <div>
                              <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{li.productName}</p>
                              <p className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                                {li.quantity} × {li.days}d @ {formatCurrency(li.quotedRate)}/d
                              </p>
                            </div>
                            <span className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                              {formatCurrency(Math.max(0, li.quantity * li.quotedRate * li.days - li.discountAmount))}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedRfqDetail(null)}
                      className={`rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
                    >
                      Close
                    </button>
                    <div className="flex items-center gap-2">
                      {!canViewQuoteContacts(selectedRfqDetail) ? (
                        <button
                          type="button"
                          disabled={!canApproveQuotes}
                          onClick={() => {
                            handleUnlockRfq(selectedRfqDetail);
                            setSelectedRfqDetail(null);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
                        >
                          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                          Unlock ({formatCurrency(getRfqFee(selectedRfqDetail))})
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedQuoteId(selectedRfqDetail.id);
                            setSellerTab('builder');
                            setSelectedRfqDetail(null);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          Open Builder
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
 <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Select a quote request
 </h2>
 <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">
 No incoming requests yet for this shop.
 </p>
 </div>
 ) : !canViewQuoteContacts(activeBuilderQuote) ? (
 <div className={`p-10 text-center max-w-xl mx-auto space-y-4 ${AP_SURFACES.card}`}>
 <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--ap-radius-lg,10px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 text-[#0F766E] dark:text-[#2DD4BF]">
 <Lock className="h-5 w-5" aria-hidden="true" />
 </div>
 <p className="font-mono text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">{activeBuilderQuote.id}</p>
 <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Unlock RFQ to Open Quote Builder
 </h2>
 <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
 {activeBuilderQuote.eventContext.eventName} ·{' '}
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} ·{' '}
 {activeBuilderQuote.eventContext.guestCount} guests ·{' '}
 <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {formatCurrency(activeBuilderQuote.estimateSummary.estimatedTotal)}
 </span>
 </p>
 {!canApproveQuotes && (
 <p className={`px-3.5 py-2.5 text-xs text-[#64748B] dark:text-[#94A3B8] ${AP_SURFACES.panel}`}>
 <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{activeMember.name}</strong> lacks quote approval permission.
 </p>
 )}
 <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
 <button
 type="button"
 disabled={!canApproveQuotes}
 onClick={() => handleUnlockRfq(activeBuilderQuote)}
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-5 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
 Unlock ({formatCurrency(getRfqFee(activeBuilderQuote))})
 </button>
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className={`inline-flex h-9 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs ${AP_SURFACES.btnNeutral}`}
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
 <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
 {activeBuilderQuote.id}
 </span>
 <StatusBadge status={activeBuilderQuote.status} label={statusMeta.text} />
 {syncedDispatch && (
 <button
 type="button"
 onClick={() => setSellerTab('dispatches')}
 className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:bg-[#0F766E]/15 cursor-pointer"
 >
 <Truck className="h-3 w-3" aria-hidden="true" />
 Dispatch {syncedDispatch.id}
 </button>
 )}
 <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} · {activeBuilderQuote.eventContext.guestCount} guests
 </span>
 </div>
 <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
 {activeBuilderQuote.eventContext.eventName} ·{' '}
 <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">
 {activeBuilderQuote.renterName} ({activeBuilderQuote.renterEmail})
 </span>
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-3 sm:gap-5">
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Equipment</p>
 <p className="font-mono text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {formatCurrency(liveTotals.itemsNet)}
 </p>
 </div>
 <div className="h-7 w-px bg-[#E2E8F0] dark:bg-[#1F2937] hidden sm:block" aria-hidden="true" />
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Fees & Tax</p>
 <p className="font-mono text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {formatCurrency(feesAndTax)}
 </p>
 </div>
 <div className="h-7 w-px bg-[#E2E8F0] dark:bg-[#1F2937] hidden sm:block" aria-hidden="true" />
 <div className="text-left sm:text-right">
 <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Final Quote</p>
 <p className="font-mono text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
 {formatCurrency(liveTotals.finalTotal)}
 {delta !== 0 && (
 <span className={`ml-1.5 text-[11px] font-semibold ${delta > 0 ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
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
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsQuotePreviewExpanded((v) => !v)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 text-xs whitespace-nowrap shrink-0 cursor-pointer ${AP_SURFACES.btnNeutral}`}
                      title={isQuotePreviewExpanded ? "Collapse side preview" : "Show side preview"}
                    >
                      {isQuotePreviewExpanded ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Collapse Preview</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                          <span>Show Preview</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQuotePreviewDrawer(true)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${AP_SURFACES.btnPrimary}`}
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
 className="no-print flex items-start gap-3 rounded-[var(--ap-radius-xl,12px)] border border-[#F59E0B]/40 bg-[#FFFBEB] dark:border-[#FBBF24]/30 dark:bg-[#451A03]/50 px-4 py-3 text-xs text-[#B45309] dark:text-[#FBBF24]"
 >
 <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]" aria-hidden="true" />
 <div className="space-y-1">
 <p className="font-bold">
 Inventory Conflict ({conflictList.length}{' '}
 {conflictList.length === 1 ? 'item' : 'items'}) ·{' '}
 {formatDateShort(activeBuilderQuote.eventContext.startDate)} –{' '}
 {formatDateShort(activeBuilderQuote.eventContext.endDate)}
 </p>
 <p className="text-[11px]">
 {conflictList
 .map(
 (c) =>
 `${c.productName} (need ${c.requestedQty}, ${c.remainingBeforeQuote} unallocated after ${c.overlappingEvents.join(', ')})`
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
 <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Quotation Workbench
 </h2>
 </div>

                {/* Section Folder Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3">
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
                        className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? "bg-[#0F766E] text-white"
                            : "border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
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
 <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 <LayoutTemplate className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
 Quotation Format
 </span>
 <button
 type="button"
 onClick={() => {
 setPreviewTemplateId(selectedFmtId);
 setSellerTab('formats');
 }}
 className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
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
 className={`w-full pl-3 pr-8 py-2 text-xs font-medium appearance-none cursor-pointer bg-white dark:bg-[#111827] ${AP_SURFACES.input}`}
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
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
 </div>

 {!isFmtUnlocked && (
 <div className="flex flex-col gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/40 p-3 text-xs">
 <p className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold">
 {selectedFmt.name} requires Growth or Enterprise.
 </p>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={() => setSellerTab('plans')}
 className={`rounded-[var(--ap-radius-md,8px)] px-3 py-1 text-[11px] ${AP_SURFACES.btnPrimary}`}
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
 className={`rounded-[var(--ap-radius-md,8px)] px-3 py-1 text-[11px] ${AP_SURFACES.btnNeutral}`}
 >
 Use Free Format
 </button>
 </div>
 </div>
 )}
 </div>
 );
 })()}

 {(activeBuilderQuote.revisionNote || activeBuilderQuote.revisionMeta) && (
 <div className="rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/40 p-3 text-xs text-[#0F766E] dark:text-[#2DD4BF] space-y-1.5">
 {activeBuilderQuote.revisionNote && (
 <p>
 <span className="font-bold">Revision Request:</span>{' '}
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
 <strong>Target:</strong>{' '}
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
 Brief ↗
 </a>
 )}
 </div>
 )}
 </div>
 )}

 {activeBuilderQuote.eventContext.notes && (
 <div className={`p-3 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8] ${AP_SURFACES.panel}`}>
 <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 Site Note:
 </span>{' '}
 {activeBuilderQuote.eventContext.notes}
 </div>
 )}

                </div>
                )}
                {/* FOLDER: LINE ITEMS */}
                {builderSectionFolder === "items" && (
                <div className="space-y-3 pt-1">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <h3 className="text-xs font-bold tracking-wide text-[#0F766E] dark:text-[#2DD4BF]">
 Line-Item Rates & Discounts
 </h3>
 <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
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
 ? `+ Add catalog item (${addableProducts.length} avail · ${defaultDays}d rate)...`
 : 'All catalog items included'}
 </option>
 {addableProducts.map((p) => (
 <option key={p.id} value={p.id}>
 {p.name} · {formatCurrency(getEffectiveUnitRate(p, defaultDays))}/d ({p.stockQty} in stock)
 </option>
 ))}
 </select>
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
 </div>
 );
 })()}

 {draftItems.length === 0 ? (
 <div className="rounded-[var(--ap-radius-md,8px)] border border-dashed border-[#F59E0B]/40 bg-[#FFFBEB] dark:border-[#FBBF24]/30 dark:bg-[#451A03]/50 p-4 text-center text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
 Add at least one item above to save or send this quote.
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
 className={`rounded-[var(--ap-radius-lg,10px)] border p-3.5 space-y-2.5 ${
 itemConflict
 ? 'border-[#F59E0B]/40 bg-[#FFFBEB] dark:border-[#FBBF24]/30 dark:bg-[#451A03]/50'
 : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16]'
 }`}
 >
 <div className="flex items-start justify-between gap-2">
 <div className="min-w-0">
 <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
 {item.productName}
 </p>
 <p className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
 Catalog {formatCurrency(item.catalogRate)}/d · {item.days}d
 </p>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <span className="font-mono text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {formatCurrency(lineNet)}
 </span>
 <button
 type="button"
 onClick={() => removeDraftLineItem(item.productId)}
 aria-label={`Remove ${item.productName} from quote`}
 title="Remove line item"
 className="rounded-[var(--ap-radius-sm,4px)] p-1 text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:bg-[#450A0A]/60 dark:hover:text-[#F87171] cursor-pointer transition-colors"
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </div>
 </div>

 {itemConflict && (
 <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#F59E0B]/40 bg-[#FFFBEB] dark:bg-[#451A03]/60 px-2.5 py-1.5 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
 <span>
 Short {itemConflict.shortfall} ({itemConflict.remainingBeforeQuote}/{itemConflict.stockQty} free)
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
 <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Qty</span>
 <input
 type="number"
 min={1}
 value={item.quantity}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 quantity: Math.max(1, Number(e.target.value) || 1),
 })
 }
 className={`mt-0.5 w-full px-2.5 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-[#111827] ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">Days</span>
 <input
 type="number"
 min={1}
 value={item.days}
 onChange={(e) =>
 updateDraftLineItem(idx, {
 days: Math.max(1, Number(e.target.value) || 1),
 })
 }
 className={`mt-0.5 w-full px-2.5 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-[#111827] ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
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
 className={`mt-0.5 w-full px-2.5 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-[#111827] ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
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
 className={`mt-0.5 w-full px-2.5 py-1.5 font-mono text-xs tabular-nums bg-white dark:bg-[#111827] ${AP_SURFACES.input}`}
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
 <h3 className="text-xs font-bold tracking-wide text-[#0F766E] dark:text-[#2DD4BF]">
 Logistics, Fees & Validity
 </h3>

 <div className={`flex items-center justify-between px-3.5 py-2.5 text-xs ${AP_SURFACES.panel}`}>
 <span className="text-[#64748B] dark:text-[#94A3B8]">
 Ata Service Fee ({draftQuote.ataServiceRate ?? ATA_SERVICE_CHARGE_RATE}%)
 </span>
 <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {formatCurrency(
 calculateSellerQuoteTotals(draftItems, draftQuote).ataServiceFee
 )}
 </span>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <label className="block">
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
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
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
 Setup Labor (KES)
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
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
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
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">VAT Rate (%)</span>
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
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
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
 className={`rounded-[var(--ap-radius-sm,4px)] px-2 py-0.5 font-mono text-[10px] ${AP_SURFACES.btnNeutral}`}
 >
 -{pct}%
 </button>
 ))}
 {draftQuote.extraDiscount > 0 && (
 <button
 type="button"
 onClick={() => setDraftQuote({ ...draftQuote, extraDiscount: 0 })}
 className="rounded-[var(--ap-radius-sm,4px)] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
 >
 Clear
 </button>
 )}
 </div>
 </div>

 <label className="block">
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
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
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Quote Valid Until</span>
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
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
 Vendor Notes to Client
 </span>
 <textarea
 rows={2}
 value={draftQuote.sellerNotes}
 onChange={(e) =>
 setDraftQuote({ ...draftQuote, sellerNotes: e.target.value })
 }
 placeholder="Rigging notes, delivery window..."
 className={`mt-1 w-full px-3 py-2 text-xs ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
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
 <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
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
 placeholder={`${activeVendor.kycDetails.payoutMethod} (${activeVendor.kycDetails.payoutAccount}) · Ref ${activeBuilderQuote.id}`}
 className={`mt-1 w-full px-3 py-2 text-xs ${AP_SURFACES.input}`}
 />
 </label>
 </div>
 )}

 {!canApproveQuotes && (
 <div className={`p-3 text-xs text-[#64748B] dark:text-[#94A3B8] ${AP_SURFACES.panel}`}>
 <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{activeMember.name}</strong> lacks quote send permission.
 </div>
 )}

 {/* Builder Actions */}
 <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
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
 className={`inline-flex h-9 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 Save Draft
 </button>
 <button
 type="button"
 onClick={() => window.print()}
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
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
 className={`ml-auto inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4.5 text-xs ${AP_SURFACES.btnPrimary}`}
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
 <div className={`no-print mb-3 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-[#64748B] dark:text-[#94A3B8] ${AP_SURFACES.card}`}>
 <span className="inline-flex items-center gap-2 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 <span className="h-2 w-2 rounded-full bg-[#0F766E]" aria-hidden="true" />
 Live Preview ·{' '}
 {
 getQuoteTemplate(
 draftQuote.templateId ??
 activeVendor.quoteTemplateId ??
 'atelier_classic'
 ).name
 }
 </span>
 <span className="font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
 Baseline Est.:{' '}
 <strong className="text-[#0F172A] dark:text-[#F8FAFC]">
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
                className="fixed inset-0 z-50 flex items-center justify-end bg-black/45 p-4"
              >
                <div ref={quotePreviewDialogRef} className={`w-full max-w-4xl h-[calc(100vh-2rem)] overflow-y-auto rounded-[var(--ap-radius-xl,12px)] p-6 shadow-2xl ${AP_SURFACES.card} space-y-4 animate-in slide-in-from-right duration-200`}>
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                        {activeBuilderQuote.id}
                      </span>
                      <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        Formal Quotation Preview
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        Print
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowQuotePreviewDrawer(false)}
                        aria-label="Close preview"
                        className="flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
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
 <div className="flex flex-col gap-4 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 md:flex-row md:items-center md:justify-between">
 <div>
 <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
 Quotation Stationery
 </p>
 <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 10 Quotation Formats · 3 Free, 7 Pro
 </h2>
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
 className={`rounded-[var(--ap-radius-md,8px)] px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-[#090D16]'
 : 'border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#1F2937]/60 text-[#475569] dark:text-[#94A3B8] hover:border-[#CBD5E1] dark:hover:border-[#334155] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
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
 className={`w-full rounded-[var(--ap-radius-lg,10px)] border p-4 text-left transition-all cursor-pointer ${
 isSelected
 ? 'border-[#0F766E] ring-2 ring-[#0F766E]/15 bg-white dark:border-[#14B8A6] dark:ring-[#14B8A6]/15 dark:bg-[#111827]'
 : 'border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] hover:border-[#CBD5E1] dark:hover:border-[#334155] dark:hover:bg-[#1F2937]/40'
 }`}
 >
 <div className="flex items-start justify-between gap-3">
 <div className="flex items-start gap-3 min-w-0">
 {/* Mini Color Swatch */}
 <div
 aria-hidden="true"
 className="mt-0.5 flex h-10 w-10 shrink-0 overflow-hidden rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#334155]"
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
 <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 {tpl.name}
 </p>
 <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2">
 {tpl.tagline}
 </p>
 <p className="mt-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
 <span>{tpl.tier === 'free' ? 'Free Tier' : 'Growth & Enterprise'}</span>
 <span aria-hidden="true"> · </span>
 <span>{tpl.fontLabel}</span>
 </p>
 </div>
 </div>

 <div className="shrink-0 text-right">
 {isActiveDefault ? (
 <span className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#10B981]/30 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#059669] dark:border-[#34D399]/30 dark:bg-[#064E3B]/50 dark:text-[#34D399]">
 <Check className="h-3 w-3" aria-hidden="true" />
 Active
 </span>
 ) : unlocked ? (
 <span className={`inline-flex items-center rounded-[var(--ap-radius-sm,4px)] border px-2.5 py-0.5 text-[11px] font-semibold ${
 isSelected
 ? 'border-[#0F766E]/25 bg-[#F0FDFA] text-[#0F766E] dark:border-[#2DD4BF]/25 dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
 : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#1F2937] text-[#475569] dark:text-[#94A3B8]'
 }`}>
 {isSelected ? 'Previewing' : 'Included'}
 </span>
 ) : (
 <span className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#F59E0B]/40 bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#B45309] dark:border-[#FBBF24]/30 dark:bg-[#451A03]/50 dark:text-[#FBBF24]">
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
 <div className="rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5">
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
 {selectedTemplate.tier === 'free'
 ? 'Free Format · All plans'
 : isUnlocked
 ? `Unlocked · ${activePlan.name}`
 : 'Growth & Enterprise'}
 </p>
 <h3 className="mt-0.5 text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 {selectedTemplate.name}
 </h3>
 <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
 {activeVendor.logoDataUrl
 ? 'Using uploaded logo.'
 : 'Monogram crest ·'}
 {!activeVendor.logoDataUrl && (
 <button
 type="button"
 onClick={() => setSellerTab('shop_kyc')}
 className="ml-1 font-medium text-[#0F766E] dark:text-[#2DD4BF] underline underline-offset-4 hover:text-[#115E59] cursor-pointer"
 >
 upload logo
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
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
 isDefault
 ? 'border border-[#10B981]/30 bg-[#ECFDF5] text-[#059669] dark:border-[#34D399]/30 dark:bg-[#064E3B]/50 dark:text-[#34D399] cursor-default'
 : 'bg-[#0F766E] text-white hover:bg-[#115E59] disabled:opacity-50 cursor-pointer'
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
 setSellerTab('plans');
 if (!stripeStatus.configured) {
 showToast('Switch to Growth in Plans & Billing using your Ata Wallet or configured Stripe billing.');
 return;
 }
 void startStripeSubscriptionCheckout(
 activeVendor.id,
 'growth'
 );
 }}
 className="inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] bg-[#0F766E] px-4 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
 >
 <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
 Unlock on Growth (KES 6,500/mo)
 </button>
 )}
 </div>
 </div>
 {((isUnlocked && !isDefault && !canEditShopKyc) ||
 (!isUnlocked && !canManageBilling)) && (
 <p className="mt-3 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
 {isUnlocked && !canEditShopKyc
 ? `${activeMember.name} lacks Shop Profile & KYC permission.`
 : `${activeMember.name} lacks Billing & Subscriptions permission.`}
 </p>
 )}
 </div>

 <FormalQuoteSheet
 quote={previewQuote}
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
 {authReady && (!firebaseUser || !firebaseUser.emailVerified) && (
  <div className="flex flex-col gap-3 rounded-[var(--ap-radius-xl,12px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:border-[#14B8A6]/35 dark:bg-[#134E4A]/35 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
   <div className="text-xs">
    <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
     Account required to post rentals
    </p>
    <p className="mt-0.5 text-[#475569] dark:text-[#94A3B8]">
     Sign in with Google before creating or publishing equipment listings.
    </p>
   </div>
   <button
    type="button"
    disabled={signingIn}
    onClick={() => void signInWithGoogle()}
    className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 text-xs shrink-0 disabled:opacity-50 ${AP_SURFACES.btnPrimary}`}
   >
    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
    <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
   </button>
  </div>
 )}

 {/* Unified Slot Meter & Collapsible Bulk Upload Header */}
 <div className={`p-5 space-y-4 ${AP_SURFACES.card}`}>
 <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
 <div className="flex-1 min-w-0 space-y-1.5">
 <div className="flex flex-wrap items-center gap-2 text-xs">
 <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
 {studioStats.activeSkus} / {activePlan.maxActiveProducts ?? '∞'} active slots used
 </span>
 <span className="text-[#CBD5E1] dark:text-[#334155]">·</span>
 <span className="font-semibold text-[#059669] dark:text-[#34D399] tabular-nums">
 {studioStats.availableUnits.toLocaleString('en-KE')} available
 </span>
 {studioStats.outOnSiteUnits > 0 && (
 <>
 <span className="text-[#CBD5E1] dark:text-[#334155]">·</span>
 <span className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold tabular-nums">
 {studioStats.outOnSiteUnits.toLocaleString('en-KE')} out on site
 </span>
 </>
 )}
 </div>
 {activePlan.maxActiveProducts && (
 <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1F2937]">
 <div
 className={`h-full rounded-full transition-all ${
 atSlotLimit ? 'bg-[#DC2626]' : 'bg-[#0F766E] dark:bg-[#14B8A6]'
 }`}
 style={{
 width: `${Math.min(100, Math.round((studioStats.activeSkus / activePlan.maxActiveProducts) * 100))}%`,
 }}
 />
 </div>
 )}
 {(!canManageInventory || activeVendor.kycStatus !== 'verified' || atSlotLimit) && (
 <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
 {!canManageInventory
 ? `View-only inventory (${activeMember.name}).`
 : activeVendor.kycStatus !== 'verified'
 ? 'Verify KYC to publish drafts.'
 : 'Slot limit reached. Upgrade plan or archive an item.'}
 </p>
 )}
 </div>

 <div className="flex flex-wrap items-center gap-2 shrink-0">
 <button
 type="button"
 onClick={() => setBulkUploadOpen((v) => !v)}
 aria-expanded={bulkUploadOpen}
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs transition-colors cursor-pointer ${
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
 className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Add Product</span>
 </button>
 )}
 </div>
 </div>

 {bulkUploadOpen && (
 <div className="flex flex-col gap-3 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4 sm:flex-row sm:items-center sm:justify-between">
 <div>
 <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
 Bulk CSV Import
 </p>
 <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
 Fill the CSV template and upload.
 </p>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 <button
 type="button"
 onClick={handleDownloadProductTemplate}
 className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 text-xs ${AP_SURFACES.btnNeutral}`}
 >
 <Download className="h-3.5 w-3.5" aria-hidden="true" />
 Download template
 </button>
 <label className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs ${AP_SURFACES.btnPrimary}`}>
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
 className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
 active
 ? 'bg-[#0F766E] text-white'
 : 'border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8] hover:border-[#0F766E]/40 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/80' : 'text-[#64748B] dark:text-[#94A3B8]'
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
 <label className="inline-flex h-9 items-center gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-3.5 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 cursor-pointer select-none">
 <input
 type="checkbox"
 checked={allFilteredSelected}
 onChange={toggleSelectAllFiltered}
 aria-label="Select all visible inventory products"
 className="h-3.5 w-3.5 rounded border-[#CBD5E1] dark:border-[#334155] accent-[#0F766E] cursor-pointer"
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
 <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
 </div>

 <div className="relative flex-1 sm:w-56 sm:flex-initial">
 <Search
 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]"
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
 className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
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
 <h2 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 No rental products yet
 </h2>
 <p className="mt-2 text-sm text-[#475569] dark:text-[#94A3B8]">
 {!firebaseUser
  ? 'Sign in with Google to post your first rental product.'
  : 'Add equipment with daily, weekend, and weekly rates.'}
 </p>
 {!firebaseUser ? (
  <button
   type="button"
   disabled={signingIn}
   onClick={() => void signInWithGoogle()}
   className={`mt-5 inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-5 py-2.5 text-xs disabled:opacity-50 ${AP_SURFACES.btnPrimary}`}
  >
   <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
   {signingIn ? 'Signing in...' : 'Sign in to Post Product'}
  </button>
 ) : (
  <button
   type="button"
   disabled={!canManageInventory}
   onClick={() => openProductEditor(null)}
   className={`mt-5 inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-5 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
  >
   <Plus className="h-3.5 w-3.5" aria-hidden="true" />
   Post First Product
  </button>
 )}
 </div>
 ) : filteredVendorProducts.length === 0 ? (
 <div className={`p-12 text-center space-y-3 ${AP_SURFACES.card}`}>
 <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
 No products match your filter
 </p>
 <button
 type="button"
 onClick={() => {
 setInventorySearchQuery('');
 setInventoryCategoryFilter('all');
 setInventoryStatusFilter('all');
 }}
 className={`inline-flex items-center rounded-[var(--ap-radius-md,8px)] px-4 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}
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
 className={`group flex flex-col overflow-hidden rounded-[var(--ap-radius-xl,12px)] border bg-white dark:bg-[#111827] transition-all ${
 isSelected
 ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20 dark:border-[#14B8A6] dark:ring-[#14B8A6]/20'
 : 'border-[#E2E8F0] dark:border-[#1F2937]'
 }`}
 >
 <div className="relative aspect-[4/3] bg-[#F1F5F9] dark:bg-[#090D16] overflow-hidden">
 <ProductVisual
 imageUrl={product.imageUrl}
 visualPreset={product.visualPreset}
 name={product.name}
 category={product.category}
 dimensions={product.dimensions}
 className="h-full w-full"
 />
 <label
 className={`absolute top-2.5 left-2.5 z-10 flex h-6 w-6 items-center justify-center rounded-[var(--ap-radius-sm,4px)] border transition-all ${
 !canManageInventory
 ? 'cursor-not-allowed opacity-50 bg-white/80 dark:bg-[#111827]/80 border-[#E2E8F0] dark:border-[#1F2937]'
 : isSelected
 ? 'cursor-pointer bg-[#0F766E] border-[#0F766E] text-white'
 : 'cursor-pointer bg-white dark:bg-[#111827] border-[#CBD5E1] dark:border-[#334155] text-transparent hover:border-[#0F766E]'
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
 <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--ap-radius-sm,4px)] ${catToken.iconBoxClass}`}>
 <CatIcon className="h-3 w-3" aria-hidden="true" />
 </span>
 <p className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] truncate">
 {product.category}
 </p>
 </div>
 <h3 className="mt-1.5 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] line-clamp-1">
 {product.name}
 </h3>
 <div className="mt-1.5 flex items-baseline gap-1.5 font-mono text-xs tabular-nums">
 <span className="font-bold text-[#0F766E] dark:text-[#2DD4BF]">
 {formatCurrency(product.dailyRate)}/d
 </span>
 <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
 · {formatCurrency(product.weekendRate)} wknd
 </span>
 </div>

 {/* Stock Utilization Meter */}
 <div className={`mt-3 space-y-1.5 p-2.5 text-[11px] tabular-nums ${AP_SURFACES.panel}`}>
 <div className="flex items-center justify-between gap-2">
 <span className="font-semibold text-[#059669] dark:text-[#34D399]">
 {alloc.availableQty} avail
 </span>
 {alloc.outOnSiteQty > 0 && (
 <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
 {alloc.outOnSiteQty} out
 </span>
 )}
 <span className="text-[#64748B] dark:text-[#94A3B8]">
 {alloc.totalQty} total
 </span>
 </div>
 <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1F2937]">
 <div
 className={`h-full rounded-full transition-all ${
 alloc.availableQty > 0 ? 'bg-[#0F766E] dark:bg-[#14B8A6]' : 'bg-[#D97706]'
 }`}
 style={{ width: `${availablePct}%` }}
 />
 </div>
 </div>
 </div>

 <div className="mt-3.5 space-y-2 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-3 text-xs">
 <div className="flex items-center justify-between">
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() =>
 updateProduct(product.id, { isActive: !product.isActive })
 }
 className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] disabled:opacity-40 cursor-pointer"
 >
 {product.isActive ? 'Archive' : 'Publish'}
 </button>

 <div className="flex items-center gap-2.5">
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => openProductEditor(product.id)}
 className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] disabled:opacity-40 cursor-pointer"
 >
 <Pencil className="h-3 w-3" aria-hidden="true" />
 Edit
 </button>
 <button
 type="button"
 disabled={!canManageInventory}
 onClick={() => deleteProduct(product.id)}
 className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#DC2626] dark:hover:text-[#F87171] disabled:opacity-40 cursor-pointer"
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
 className={`w-full rounded-[var(--ap-radius-md,8px)] py-1.5 text-[11px] ${AP_SURFACES.btnTertiary}`}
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
 className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-[var(--ap-radius-xl,12px)] border border-[#1F2937] bg-[#0F172A]/95 dark:bg-[#111827]/95 px-4 py-3 text-[#F8FAFC] shadow-2xl"
 >
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-2.5">
 <span className="inline-flex items-center rounded-[var(--ap-radius-sm,4px)] bg-[#0F766E]/30 px-2.5 py-0.5 font-mono text-xs font-bold text-[#2DD4BF] tabular-nums">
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
 className="inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] px-2 py-1 text-xs text-white/70 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
 aria-label="Clear selection"
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 <span>Clear</span>
 </button>
 </div>

 <div className="flex flex-wrap items-center gap-2">
 {confirmBulkDelete ? (
 <>
 <span className="text-xs font-semibold text-[#F87171]">
 Delete {selectedProductIds.length} item{selectedProductIds.length === 1 ? '' : 's'}?
 </span>
 <button
 type="button"
 onClick={() => {
 void bulkDeleteProducts(selectedProductIds).then((ok) => {
  if (ok) {
   setSelectedProductIds([]);
   setConfirmBulkDelete(false);
  }
 });
 }}
 className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs ${AP_SURFACES.btnSecondaryCoral}`}
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Confirm Delete
 </button>
 <button
 type="button"
 onClick={() => setConfirmBulkDelete(false)}
 className="inline-flex h-8 items-center rounded-[var(--ap-radius-md,8px)] border border-[#334155] bg-[#1F2937] px-3 text-xs font-medium text-white hover:bg-[#334155] cursor-pointer transition-colors"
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
 void bulkUpdateProductsStatus(selectedProductIds, true).then((ok) => {
  if (ok) setSelectedProductIds([]);
 });
 }}
 className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 text-xs ${AP_SURFACES.btnSuccess}`}
 >
 <Check className="h-3.5 w-3.5" aria-hidden="true" />
 Publish{selectedStatusSummary.draft < selectedProductIds.length ? ` (${selectedStatusSummary.draft})` : ''}
 </button>
 )}
 {selectedStatusSummary.published > 0 && (
 <button
 type="button"
 onClick={() => {
 void bulkUpdateProductsStatus(selectedProductIds, false).then((ok) => {
  if (ok) setSelectedProductIds([]);
 });
 }}
 className="inline-flex h-8 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#334155] bg-[#1F2937] px-3.5 text-xs font-medium text-white hover:bg-[#334155] cursor-pointer transition-colors"
 >
 Move to Draft{selectedStatusSummary.published < selectedProductIds.length ? ` (${selectedStatusSummary.published})` : ''}
 </button>
 )}
 <button
 type="button"
 onClick={() => setConfirmBulkDelete(true)}
 className="inline-flex h-8 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#EF4444]/50 bg-[#DC2626]/20 px-3.5 text-xs font-semibold text-[#F87171] hover:bg-[#DC2626]/30 cursor-pointer transition-colors"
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

 {/* TAB 4: BILLING */}
 {sellerTab === 'plans' && (
 <section className="mt-6 space-y-5">
 {!canManageBilling && (
 <div className={`flex items-center gap-2.5 px-5 py-3.5 text-xs text-[#475569] dark:text-[#94A3B8] ${AP_SURFACES.card}`}>
 <Lock className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
 <p>
 <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{activeMember.name}</strong> has view-only billing access.
 </p>
 </div>
 )}
 <SellerBillingPanel canManage={canManageBilling} />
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
 <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
 Business Verification
 </p>
 <StatusBadge
 status={activeVendor.kycStatus === 'verified' ? 'verified' : 'warning'}
 label={`${completedChecks}/${kycChecklist.length} complete`}
 />
 </div>
 <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 {activeVendor.kycStatus === 'verified'
 ? 'Verified Partner'
 : 'Pending KYC Approval'}
 </h2>
 <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
 CR12: {kycForm.registrationNumber || 'Missing'} · KRA PIN:{' '}
 {kycForm.kraPin || 'Missing'} ·{' '}
 {kycForm.documentNames.length} doc
 {kycForm.documentNames.length === 1 ? '' : 's'}
 </p>
 </div>
 </div>

 <div className="grid grid-cols-2 gap-2 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4 sm:grid-cols-3 lg:grid-cols-6">
 {kycChecklist.map((check) => (
 <div
 key={check.id}
 className={`flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border px-2.5 py-2 text-[11px] font-semibold ${
 check.ok
 ? 'border-[#0F766E]/25 bg-[#F0FDFA] text-[#0F766E] dark:border-[#2DD4BF]/25 dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
 : 'border-[#F59E0B]/40 bg-[#FFFBEB] text-[#B45309] dark:border-[#FBBF24]/30 dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
 }`}
 >
 {check.ok ? (
 <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
 ) : (
 <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706] dark:text-[#FBBF24]" aria-hidden="true" />
 )}
 <span className="truncate">{check.label}</span>
 </div>
 ))}
 </div>
 </div>
 );
 })()}

 {/* Compact Sub-Tab Switcher */}
 <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3">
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
 className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
 active
 ? 'bg-[#0F766E] text-white'
 : 'border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
 }`}
 >
 <span>{tab.label}</span>
 </button>
 );
 })}
 </div>

 {shopKycSubTab === 'identity' && (
 <div className={`p-6 space-y-4 ${AP_SURFACES.card}`}>
 <h3 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Shop Identity & Quote Defaults
 </h3>

 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
 <div className="sm:col-span-2 rounded-[var(--ap-radius-lg,10px)] border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#090D16] p-3.5">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-3">
 {shopLogoDataUrl ? (
 <img
 src={shopLogoDataUrl}
 alt={`${shopName} logo`}
 referrerPolicy="no-referrer"
 className="h-12 w-12 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] object-contain p-1 shrink-0"
 />
 ) : (
 <div
 aria-hidden="true"
 className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#0F766E]/25 bg-[#F0FDFA] dark:border-[#2DD4BF]/25 dark:bg-[#134E4A]/40 text-base font-bold text-[#0F766E] dark:text-[#2DD4BF]"
 >
 {(shopName || 'AP').slice(0, 2).toUpperCase()}
 </div>
 )}
 <div>
 <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
 Shop Logo
 </p>
 <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
 Shown on storefront and PDF quotes.
 </p>
 </div>
 </div>

 <div className="flex items-center gap-2">
 <label className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}>
 <Upload className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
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
 className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] px-2.5 py-1.5 text-xs ${AP_SURFACES.btnDestructive}`}
 >
 <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
 Remove
 </button>
 )}
 </div>
 </div>
 </div>

 <label className="block sm:col-span-2">
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Shop Name</span>
 <input
 type="text"
 required
 value={shopName}
 onChange={(e) => setShopName(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">City / District</span>
 <input
 type="text"
 value={shopCity}
 onChange={(e) => setShopCity(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Specialty</span>
 <input
 type="text"
 value={shopSpecialty}
 onChange={(e) => setShopSpecialty(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
 Protected Email (Booking Release)
 </span>
 <input
 type="email"
 value={shopEmail}
 onChange={(e) => setShopEmail(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
 Protected Phone (Booking Release)
 </span>
 <input
 type="tel"
 value={shopPhone}
 onChange={(e) => setShopPhone(e.target.value)}
 className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
 />
 </label>

 <label className="block">
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Default VAT (%)</span>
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
 <h3 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Business KYC & Settlement Account
 </h3>

 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
 <label className="block sm:col-span-2">
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Legal Entity Name</span>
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">KRA PIN</span>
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">County Permit Ref</span>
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Director Name</span>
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Director ID No.</span>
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Payout Method</span>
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Payout Account</span>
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
 <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
 KYC Documents
 </p>
 <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
 CR12, KRA PIN certificate, or County permit (PDF/Image).
 </p>
 </div>
 <label className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 py-1.5 text-xs ${AP_SURFACES.btnNeutral}`}>
 <Upload className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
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
 <p className="rounded-[var(--ap-radius-md,8px)] border border-dashed border-[#F59E0B]/50 bg-[#FFFBEB] dark:border-[#FBBF24]/30 dark:bg-[#451A03]/50 px-3 py-2 text-[11px] font-medium text-[#B45309] dark:text-[#FBBF24]">
 Attach at least one compliance certificate to complete KYC.
 </p>
 ) : (
 <div className="flex flex-wrap gap-2">
 {kycForm.documentNames.map((doc) => (
 <span
 key={doc}
 className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC]"
 >
 <FileText className="h-3 w-3 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" aria-hidden="true" />
 <span className="max-w-[200px] truncate">{doc}</span>
 {canEditShopKyc && (
 <button
 type="button"
 onClick={() => removeKycDocument(doc)}
 aria-label={`Remove ${doc}`}
 className="ml-0.5 text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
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
 <h3 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
 Shop Terms & Conditions
 </h3>
 <button
 type="button"
 disabled={!canEditShopKyc}
 onClick={applyStandardNairobiTerms}
 className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 py-1.5 text-xs ${AP_SURFACES.btnTertiary}`}
 >
 Apply Standard Nairobi Rental Terms
 </button>
 </div>

 <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
 <label className="block">
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">Damage & Loss Policy</span>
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
 <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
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
 </div>
 )}

 {/* Persistent Save Bar Across Tabs */}
 <div className={`p-4 flex flex-wrap items-center justify-between gap-4 ${AP_SURFACES.card}`}>
 {!canEditShopKyc ? (
 <span className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
 {activeMember.name} lacks Shop Profile & KYC edit permission.
 </span>
 ) : (
 <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
 {shopSettingsDirty
 ? 'Unsaved changes across tabs.'
 : 'All settings saved.'}
 </span>
 )}
 <button
 type="submit"
 disabled={!canEditShopKyc}
 className={`rounded-[var(--ap-radius-md,8px)] px-5 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
 >
 Save Shop, KYC & Terms
 </button>
 </div>

 {/* Sticky Unsaved Changes Bar */}
 {shopSettingsDirty && canEditShopKyc && (
 <div
 role="region"
 aria-label="Unsaved shop settings"
 className="fixed bottom-5 left-1/2 z-40 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 rounded-[var(--ap-radius-xl,12px)] border border-[#1F2937] bg-[#0F172A]/95 dark:bg-[#111827]/95 px-4 py-3 text-[#F8FAFC] shadow-2xl"
 >
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div className="flex items-center gap-2">
 <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
 <span className="text-xs font-semibold">
 Unsaved Shop & KYC changes
 </span>
 </div>
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={resetShopSettings}
 className="inline-flex h-8 items-center rounded-[var(--ap-radius-md,8px)] border border-[#334155] bg-[#1F2937] px-3.5 text-xs font-medium text-white hover:bg-[#334155] cursor-pointer transition-colors"
 >
 Discard
 </button>
 <button
 type="submit"
 className={`inline-flex h-8 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs ${AP_SURFACES.btnPrimary}`}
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
