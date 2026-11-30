import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Columns3,
  Download,
  ExternalLink,
  FileDown,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  MapPin,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { QuoteRequest, QuoteStatus, RevisionMeta } from '../types/rental';
import { AP_SURFACES } from '../utils/designTokens';
import { useFocusTrap } from '../utils/focusTrap';
import {
  calculateRentalDays,
  calculateSellerQuoteTotals,
  formatCurrency,
  formatDateShort,
  getValidityCountdownLabel,
} from '../utils/pricing';
import { downloadSelectionSummaryPdf } from '../utils/quotePdf';
import { FormalQuoteSheet } from './FormalQuoteSheet';
import { FormErrorSummary } from './FormErrorSummary';
import { StatusBadge } from './StatusBadge';

const STATUS_FILTERS: { id: 'all' | QuoteStatus; label: string }[] = [
  { id: 'all', label: 'All Quotes' },
  { id: 'quote_ready', label: 'Quote Ready' },
  { id: 'estimate_requested', label: 'Awaiting Seller' },
  { id: 'accepted', label: 'Confirmed' },
  { id: 'revision_requested', label: 'Revision Sent' },
];

interface EventFolderGroup {
  key: string;
  eventName: string;
  eventType: string;
  venueAddress: string;
  guestCount: number;
  minStartDate: string;
  maxEndDate: string;
  quotes: QuoteRequest[];
  totalValue: number;
  vendorNames: string[];
  statusCounts: Record<QuoteStatus, number>;
}

function getEventKey(q: QuoteRequest): string {
  return q.eventContext.eventName.trim().toLowerCase() || q.id.toLowerCase();
}

function getQuoteDisplayTotal(q: QuoteRequest): number {
  return q.status === 'estimate_requested'
    ? q.estimateSummary.estimatedTotal
    : calculateSellerQuoteTotals(q.lineItems, q.sellerQuote).finalTotal;
}

export const MyQuotesView: React.FC = () => {
  const {
    quoteRequests,
    vendors,
    dispatches,
    selectedQuoteId,
    setSelectedQuoteId,
    acceptQuote,
    requestQuoteRevision,
    declineQuote,
    setActiveView,
    setActiveVendorId,
    setSellerTab,
    openQuoteExportPage,
    showToast,
  } = useMarketplace();

  const [statusFilter, setStatusFilter] = useState<'all' | QuoteStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openEventKey, setOpenEventKey] = useState<string | null>(null);
  const [isQuoteDetailOpen, setIsQuoteDetailOpen] = useState<boolean>(false);
  const [folderViewMode, setFolderViewMode] = useState<'grid' | 'list'>('grid');

  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionInput, setRevisionInput] = useState('');
  const [requestedChanges, setRequestedChanges] = useState('');
  const [targetBudgetInput, setTargetBudgetInput] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [revisionErrors, setRevisionErrors] = useState<Record<string, string>>({});
  const [confirmDeclineId, setConfirmDeclineId] = useState<string | null>(null);
  const [isCompareQuotesOpen, setIsCompareQuotesOpen] = useState(false);

  const compareBtnRef = useRef<HTMLButtonElement>(null);
  const compareModalRef = useRef<HTMLDivElement>(null);
  const closeCompareModal = useCallback(() => setIsCompareQuotesOpen(false), []);
  useFocusTrap(isCompareQuotesOpen, compareModalRef, closeCompareModal, compareBtnRef);

  const vendorMap = useMemo(() => {
    const map = new Map<string, (typeof vendors)[number]>();
    for (const v of vendors) map.set(v.id, v);
    return map;
  }, [vendors]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | QuoteStatus, number> = {
      all: quoteRequests.length,
      estimate_requested: 0,
      quote_ready: 0,
      revision_requested: 0,
      accepted: 0,
      declined: 0,
    };
    for (const q of quoteRequests) {
      counts[q.status] = (counts[q.status] ?? 0) + 1;
    }
    return counts;
  }, [quoteRequests]);

  const filteredQuotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return quoteRequests.filter((q) => {
      if (statusFilter !== 'all' && q.status !== statusFilter) return false;
      if (!query) return true;
      const vendorName = vendorMap.get(q.vendorId)?.name.toLowerCase() ?? '';
      return (
        q.id.toLowerCase().includes(query) ||
        q.eventContext.eventName.toLowerCase().includes(query) ||
        q.eventContext.venueAddress.toLowerCase().includes(query) ||
        vendorName.includes(query)
      );
    });
  }, [quoteRequests, statusFilter, searchQuery, vendorMap]);

  // Group filtered quotes into Event Folders
  const eventFolders = useMemo<EventFolderGroup[]>(() => {
    const folderMap = new Map<string, EventFolderGroup>();

    for (const q of filteredQuotes) {
      const key = getEventKey(q);
      const vendorName = vendorMap.get(q.vendorId)?.name ?? 'Partner Supplier';
      const qTotal = getQuoteDisplayTotal(q);
      const existing = folderMap.get(key);

      if (!existing) {
        folderMap.set(key, {
          key,
          eventName: q.eventContext.eventName,
          eventType: q.eventContext.eventType,
          venueAddress: q.eventContext.venueAddress,
          guestCount: q.eventContext.guestCount,
          minStartDate: q.eventContext.startDate,
          maxEndDate: q.eventContext.endDate,
          quotes: [q],
          totalValue: qTotal,
          vendorNames: [vendorName],
          statusCounts: {
            estimate_requested: q.status === 'estimate_requested' ? 1 : 0,
            quote_ready: q.status === 'quote_ready' ? 1 : 0,
            revision_requested: q.status === 'revision_requested' ? 1 : 0,
            accepted: q.status === 'accepted' ? 1 : 0,
            declined: q.status === 'declined' ? 1 : 0,
          },
        });
      } else {
        existing.quotes.push(q);
        existing.totalValue += qTotal;
        if (!existing.vendorNames.includes(vendorName)) {
          existing.vendorNames.push(vendorName);
        }
        if (q.eventContext.startDate < existing.minStartDate) {
          existing.minStartDate = q.eventContext.startDate;
        }
        if (q.eventContext.endDate > existing.maxEndDate) {
          existing.maxEndDate = q.eventContext.endDate;
        }
        existing.statusCounts[q.status] = (existing.statusCounts[q.status] ?? 0) + 1;
      }
    }

    return Array.from(folderMap.values());
  }, [filteredQuotes, vendorMap]);

  const currentFolder = useMemo(() => {
    if (!openEventKey) return null;
    return eventFolders.find((f) => f.key === openEventKey) ?? null;
  }, [eventFolders, openEventKey]);

  const activeQuote = useMemo(() => {
    if (!isQuoteDetailOpen) return null;
    return (
      filteredQuotes.find((q) => q.id === selectedQuoteId) ??
      quoteRequests.find((q) => q.id === selectedQuoteId) ??
      null
    );
  }, [isQuoteDetailOpen, filteredQuotes, quoteRequests, selectedQuoteId]);

  const activeVendor = activeQuote ? vendorMap.get(activeQuote.vendorId) : undefined;
  const activeTotals = activeQuote
    ? calculateSellerQuoteTotals(activeQuote.lineItems, activeQuote.sellerQuote)
    : null;

  const syncedDispatch = useMemo(() => {
    if (!activeQuote || activeQuote.status !== 'accepted') return undefined;
    return dispatches.find((d) => d.quoteId === activeQuote.id);
  }, [activeQuote, dispatches]);

  const scopedQuotesForExport = useMemo(() => {
    if (isQuoteDetailOpen && activeQuote) return [activeQuote];
    if (currentFolder) return currentFolder.quotes;
    return filteredQuotes;
  }, [isQuoteDetailOpen, activeQuote, currentFolder, filteredQuotes]);

  const selectionSummary = useMemo(() => {
    const filterLabel = currentFolder
      ? currentFolder.eventName
      : STATUS_FILTERS.find((f) => f.id === statusFilter)?.label ?? 'All Quotes';

    let filteredLineItems = 0;
    let filteredUnits = 0;
    let filteredTotalValue = 0;
    let minStartDate = '';
    let maxEndDate = '';

    for (const q of scopedQuotesForExport) {
      filteredLineItems += q.lineItems.length;
      for (const item of q.lineItems) {
        filteredUnits += item.quantity;
      }
      filteredTotalValue += getQuoteDisplayTotal(q);

      if (q.eventContext.startDate) {
        if (!minStartDate || q.eventContext.startDate < minStartDate) {
          minStartDate = q.eventContext.startDate;
        }
      }
      if (q.eventContext.endDate) {
        if (!maxEndDate || q.eventContext.endDate > maxEndDate) {
          maxEndDate = q.eventContext.endDate;
        }
      }
    }

    const activeLineItems = activeQuote ? activeQuote.lineItems.length : 0;
    const activeUnits = activeQuote
      ? activeQuote.lineItems.reduce((sum, item) => sum + item.quantity, 0)
      : 0;
    const activeValue = activeQuote ? getQuoteDisplayTotal(activeQuote) : 0;
    const activeDays = activeQuote
      ? calculateRentalDays(
          activeQuote.eventContext.startDate,
          activeQuote.eventContext.endDate
        )
      : 0;

    return {
      filterLabel,
      quoteCount: scopedQuotesForExport.length,
      filteredLineItems,
      filteredUnits,
      filteredTotalValue,
      minStartDate,
      maxEndDate,
      activeLineItems,
      activeUnits,
      activeValue,
      activeDays,
    };
  }, [scopedQuotesForExport, currentFolder, statusFilter, activeQuote]);

  const handleOpenFolder = (folderKey: string) => {
    setOpenEventKey(folderKey);
    setIsQuoteDetailOpen(false);
    setShowRevisionForm(false);
    setConfirmDeclineId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenQuoteDetail = (quote: QuoteRequest) => {
    setOpenEventKey(getEventKey(quote));
    setSelectedQuoteId(quote.id);
    setIsQuoteDetailOpen(true);
    setShowRevisionForm(false);
    setRevisionErrors({});
    setConfirmDeclineId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToFolder = () => {
    if (activeQuote && !openEventKey) {
      setOpenEventKey(getEventKey(activeQuote));
    }
    setIsQuoteDetailOpen(false);
    setShowRevisionForm(false);
    setConfirmDeclineId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToAllEvents = () => {
    setOpenEventKey(null);
    setIsQuoteDetailOpen(false);
    setShowRevisionForm(false);
    setConfirmDeclineId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenInSellerStudio = () => {
    if (!activeQuote) return;
    setActiveVendorId(activeQuote.vendorId);
    setSelectedQuoteId(activeQuote.id);
    setSellerTab('builder');
    setActiveView('seller_studio');
  };

  const handleOpenDispatchInStudio = (vendorId: string) => {
    setActiveVendorId(vendorId);
    setSellerTab('dispatches');
    setActiveView('seller_studio');
  };

  const handleSendRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuote) return;

    const errs: Record<string, string> = {};
    if (!revisionInput.trim()) {
      errs.note = 'Describe the adjustment you need from the rental house.';
    }
    if (targetBudgetInput.trim()) {
      const budget = Number(targetBudgetInput);
      if (!Number.isFinite(budget) || budget <= 0) {
        errs.targetBudget = 'Enter a valid positive target budget in KES.';
      }
    }
    if (referenceUrl.trim() && !/^https?:\/\/\S+/i.test(referenceUrl.trim())) {
      errs.referenceUrl = 'Reference link must start with http:// or https://.';
    }

    if (Object.keys(errs).length > 0) {
      setRevisionErrors(errs);
      return;
    }

    const meta: RevisionMeta | undefined =
      requestedChanges.trim() || targetBudgetInput.trim() || referenceUrl.trim()
        ? {
            requestedChanges: requestedChanges.trim() || undefined,
            targetBudgetKes: targetBudgetInput.trim()
              ? Math.round(Number(targetBudgetInput))
              : undefined,
            referenceUrl: referenceUrl.trim() || undefined,
          }
        : undefined;

    requestQuoteRevision(activeQuote.id, revisionInput.trim(), meta);
    setRevisionInput('');
    setRequestedChanges('');
    setTargetBudgetInput('');
    setReferenceUrl('');
    setRevisionErrors({});
    setShowRevisionForm(false);
  };

  const handleDownloadSummaryPdf = () => {
    if (scopedQuotesForExport.length === 0) return;
    const filename = downloadSelectionSummaryPdf({
      filterLabel: selectionSummary.filterLabel,
      searchQuery,
      quotes: scopedQuotesForExport,
      activeQuote: activeQuote ?? scopedQuotesForExport[0] ?? null,
      vendors,
      summary: selectionSummary,
    });
    showToast(`Saved ${filename}`);
  };

  const comparedQuotes = useMemo(() => {
    const source = currentFolder ? currentFolder.quotes : filteredQuotes;
    return source.slice(0, 4);
  }, [currentFolder, filteredQuotes]);

  const formatFolderStatusSummary = (folder: EventFolderGroup): string => {
    const parts: string[] = [];
    if (folder.statusCounts.quote_ready > 0) {
      parts.push(`${folder.statusCounts.quote_ready} Quote Ready`);
    }
    if (folder.statusCounts.accepted > 0) {
      parts.push(`${folder.statusCounts.accepted} Confirmed`);
    }
    if (folder.statusCounts.estimate_requested > 0) {
      parts.push(`${folder.statusCounts.estimate_requested} Awaiting Seller`);
    }
    if (folder.statusCounts.revision_requested > 0) {
      parts.push(`${folder.statusCounts.revision_requested} Revision Sent`);
    }
    if (folder.statusCounts.declined > 0) {
      parts.push(`${folder.statusCounts.declined} Declined`);
    }
    return parts.join(' · ');
  };

  // =========================================================================
  // STAGE 3: FULL-PAGE FORMATTED QUOTATION DETAIL VIEW
  // =========================================================================
  if (isQuoteDetailOpen && activeQuote && activeTotals) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-7 sm:py-9 space-y-6">
        {/* Top Back Navigation & Breadcrumb */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBackToFolder}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to {activeQuote.eventContext.eventName}</span>
            </button>
            <button
              type="button"
              onClick={handleBackToAllEvents}
              className="inline-flex h-9 items-center gap-1 rounded-[var(--ap-radius-lg,10px)] px-2.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer"
            >
              <Folder className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All Events</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
              {activeQuote.id}
            </span>
            <StatusBadge status={activeQuote.status} />
          </div>
        </div>

        {/* Comparison & Action Bar */}
        <div className={`no-print ${AP_SURFACES.card} p-5 sm:p-6 space-y-5`}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-6 sm:flex sm:items-center sm:gap-8">
              <div>
                <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  Baseline Estimate
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {formatCurrency(activeQuote.estimateSummary.estimatedTotal)}
                </p>
              </div>
              <div className="border-l border-[#E2E8F0] dark:border-[#1F2937] pl-6">
                <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {activeQuote.status === 'estimate_requested'
                    ? 'Pending Seller Quote'
                    : 'Finalized Quote'}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                  {activeQuote.status === 'estimate_requested'
                    ? 'In Review'
                    : formatCurrency(activeTotals.finalTotal)}
                </p>
                {activeQuote.status !== 'estimate_requested' && (
                  <p
                    className={`mt-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      activeTotals.finalTotal -
                        activeQuote.estimateSummary.estimatedTotal >
                      0
                        ? 'text-[#B45309] dark:text-[#FBBF24]'
                        : 'text-[#059669] dark:text-[#34D399]'
                    }`}
                  >
                    {activeTotals.finalTotal -
                      activeQuote.estimateSummary.estimatedTotal >=
                    0
                      ? '+'
                      : ''}
                    {formatCurrency(
                      activeTotals.finalTotal -
                        activeQuote.estimateSummary.estimatedTotal
                    )}{' '}
                    vs est.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openQuoteExportPage(activeQuote.id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnTertiary}`}
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                Print / Export PDF
              </button>

              {(activeQuote.status === 'estimate_requested' ||
                activeQuote.status === 'revision_requested') && (
                <button
                  type="button"
                  onClick={handleOpenInSellerStudio}
                  className={`inline-flex h-9 items-center rounded-[var(--ap-radius-lg,10px)] px-4 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnPrimary}`}
                >
                  Price in Seller Studio
                </button>
              )}

              {activeQuote.status === 'quote_ready' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRevisionForm((v) => !v);
                      setRevisionErrors({});
                    }}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Request Revision
                  </button>

                  {confirmDeclineId === activeQuote.id ? (
                    <div className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] border border-[#DC2626]/35 bg-[#FEF2F2] dark:bg-[#450A0A]/50 px-2.5 py-1">
                      <span className="text-[11px] font-semibold text-[#B91C1C] dark:text-[#F87171]">
                        Decline quote?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          declineQuote(activeQuote.id);
                          setConfirmDeclineId(null);
                        }}
                        className={`rounded-[var(--ap-radius-md,8px)] px-2.5 py-0.5 text-[11px] ${AP_SURFACES.btnSecondaryCoral}`}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeclineId(null)}
                        className="rounded-[var(--ap-radius-md,8px)] px-2 py-0.5 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeclineId(activeQuote.id)}
                      className={`inline-flex h-9 items-center rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnDestructive}`}
                    >
                      Decline
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => acceptQuote(activeQuote.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-4 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnSuccess}`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Accept & Confirm
                  </button>
                </>
              )}
            </div>
          </div>

          {activeQuote.status !== 'estimate_requested' && (
            <div className="grid grid-cols-2 gap-3 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-3.5 text-xs sm:grid-cols-4">
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Equipment Net
                </p>
                <p className="mt-0.5 font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {formatCurrency(activeTotals.itemsNet)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Logistics & Rigging
                </p>
                <p className="mt-0.5 font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {formatCurrency(activeTotals.logisticsSubtotal)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Waiver, Fees & VAT
                </p>
                <p className="mt-0.5 font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {formatCurrency(
                    activeTotals.damageWaiverAmount +
                      activeTotals.ataServiceFee +
                      activeTotals.taxAmount
                  )}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Security Deposit
                </p>
                <p className="mt-0.5 font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                  {formatCurrency(activeTotals.depositDue)}
                </p>
              </div>
            </div>
          )}

          {activeVendor && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-3 text-xs">
              {activeQuote.status === 'accepted' ? (
                <>
                  <p className="inline-flex items-center gap-1.5 text-[#059669] dark:text-[#34D399]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="font-bold">
                        Confirmed · Contacts Unlocked:
                      </span>{' '}
                      {activeVendor.contactEmail} · {activeVendor.phone}
                    </span>
                  </p>
                  {syncedDispatch && (
                    <button
                      type="button"
                      onClick={() => handleOpenDispatchInStudio(activeQuote.vendorId)}
                      className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] border border-[#0F766E]/35 bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-3 py-1.5 text-[11px] font-bold text-[#115E59] dark:text-[#2DD4BF] hover:bg-[#0F766E]/20 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                      Dispatch {syncedDispatch.id}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </>
              ) : (
                <p className="text-[#64748B] dark:text-[#94A3B8]">
                  Contacts unlock on booking confirmation.
                </p>
              )}
            </div>
          )}

          {(activeQuote.revisionNote || activeQuote.revisionMeta) && (
            <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:bg-[#134E4A]/40 px-4 py-3 text-xs text-[#115E59] dark:text-[#2DD4BF] space-y-1">
              {activeQuote.revisionNote && (
                <p>
                  <span className="font-bold">Revision note:</span>{' '}
                  {activeQuote.revisionNote}
                </p>
              )}
              {activeQuote.revisionMeta && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                  {activeQuote.revisionMeta.requestedChanges && (
                    <span>
                      <strong>Changes:</strong> {activeQuote.revisionMeta.requestedChanges}
                    </span>
                  )}
                  {activeQuote.revisionMeta.targetBudgetKes && (
                    <span className="font-mono tabular-nums">
                      <strong>Target Budget:</strong>{' '}
                      {formatCurrency(activeQuote.revisionMeta.targetBudgetKes)}
                    </span>
                  )}
                  {activeQuote.revisionMeta.referenceUrl && (
                    <a
                      href={activeQuote.revisionMeta.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2"
                    >
                      Reference brief ↗
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {showRevisionForm && (
            <form
              onSubmit={handleSendRevision}
              noValidate
              className="space-y-3 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4"
            >
              <FormErrorSummary
                errors={revisionErrors}
                fieldIdPrefix="rev-"
                labels={{
                  note: 'Revision note',
                  targetBudget: 'Target budget (KES)',
                  referenceUrl: 'Reference link',
                }}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    Revision Note (Required)
                  </span>
                  <input
                    id="rev-note"
                    type="text"
                    value={revisionInput}
                    onChange={(e) => {
                      setRevisionInput(e.target.value);
                      setRevisionErrors((prev) => ({ ...prev, note: '' }));
                    }}
                    placeholder="Quantity, timing, or rate changes..."
                    className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    Qty / Tier Changes (Optional)
                  </span>
                  <input
                    type="text"
                    value={requestedChanges}
                    onChange={(e) => setRequestedChanges(e.target.value)}
                    placeholder="e.g. Weekend tier, +20 chairs"
                    className={`mt-1 w-full px-3 py-2 text-xs ${AP_SURFACES.input}`}
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                      Target Budget (KES)
                    </span>
                    <input
                      id="rev-targetBudget"
                      type="number"
                      min={1000}
                      step={500}
                      value={targetBudgetInput}
                      onChange={(e) => {
                        setTargetBudgetInput(e.target.value);
                        setRevisionErrors((prev) => ({ ...prev, targetBudget: '' }));
                      }}
                      placeholder="e.g. 250000"
                      className={`mt-1 w-full px-3 py-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                      Brief URL
                    </span>
                    <input
                      id="rev-referenceUrl"
                      type="url"
                      value={referenceUrl}
                      onChange={(e) => {
                        setReferenceUrl(e.target.value);
                        setRevisionErrors((prev) => ({ ...prev, referenceUrl: '' }));
                      }}
                      placeholder="https://..."
                      className={`mt-1 w-full px-3 py-2 text-xs ${AP_SURFACES.input}`}
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRevisionForm(false)}
                  className={`inline-flex h-9 items-center rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`inline-flex h-9 items-center justify-center rounded-[var(--ap-radius-lg,10px)] px-4 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnPrimary}`}
                >
                  Send Revision
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Formal Formatted Quotation Document */}
        <FormalQuoteSheet quote={activeQuote} vendor={activeVendor} />
      </div>
    );
  }

  // =========================================================================
  // STAGE 1 & STAGE 2: EVENT FOLDERS OVERVIEW & OPEN FOLDER QUOTE LIST/GRID
  // =========================================================================
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8 sm:py-10">
      {/* Page Heading & Filter Toolbar */}
      <div className="no-print space-y-5 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              My Event Quotes
            </h1>
            {currentFolder && (
              <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
                {currentFolder.quotes.length} quote{currentFolder.quotes.length === 1 ? '' : 's'} · {currentFolder.eventName}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {comparedQuotes.length >= 2 && (
              <button
                ref={compareBtnRef}
                type="button"
                onClick={() => setIsCompareQuotesOpen(true)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnTertiary}`}
              >
                <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                Compare ({comparedQuotes.length})
              </button>
            )}

            {scopedQuotesForExport.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadSummaryPdf}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download PDF
              </button>
            )}

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search event, venue, supplier, ID..."
                aria-label="Search event quotes"
                className="h-9 w-full rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] pl-8 pr-8 text-xs text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:border-[#0F766E] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear quote search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Quote status filter"
          className="flex flex-wrap items-center gap-2"
        >
          {STATUS_FILTERS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusFilter(tab.id);
                  setConfirmDeclineId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] border px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : 'border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] text-[#475569] dark:text-[#94A3B8] hover:border-[#0F766E]/40 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-white/85' : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {statusCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State when no quotes match */}
      {filteredQuotes.length === 0 ? (
        <div className={`mt-8 ${AP_SURFACES.card} p-12 text-center space-y-3`}>
          <ShoppingBag
            className="mx-auto h-10 w-10 text-[#0F766E] dark:text-[#2DD4BF]"
            aria-hidden="true"
          />
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            No quote requests match this filter
          </h2>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs ${AP_SURFACES.btnDestructive}`}
              >
                <span>Remove {STATUS_FILTERS.find((f) => f.id === statusFilter)?.label}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs ${AP_SURFACES.btnDestructive}`}
              >
                <span>Clear "{searchQuery.trim()}"</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className={`inline-flex h-9 items-center rounded-[var(--ap-radius-lg,10px)] px-4 text-xs ${AP_SURFACES.btnPrimary}`}
            >
              Browse Marketplace
            </button>
          </div>
        </div>
      ) : openEventKey !== null && !currentFolder ? (
        /* Open Event Key was filtered out by status/search */
        <div className={`mt-8 ${AP_SURFACES.card} p-10 text-center space-y-3`}>
          <FolderOpen
            className="mx-auto h-9 w-9 text-[#0F766E] dark:text-[#2DD4BF]"
            aria-hidden="true"
          />
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            No matching quotes in this folder
          </h2>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleBackToAllEvents}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-4 text-xs ${AP_SURFACES.btnPrimary}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Event Folders
            </button>
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`inline-flex h-9 items-center rounded-[var(--ap-radius-lg,10px)] px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
              >
                Show All Statuses
              </button>
            )}
          </div>
        </div>
      ) : currentFolder ? (
        /* =============================================================== */
        /* STAGE 2: INSIDE AN EVENT FOLDER N/A QUOTES GRID OR LIST           */
        /* =============================================================== */
        <div className="no-print mt-6 space-y-5">
          {/* Folder Header Bar with Back Button + Grid/List Toggle */}
          <div
            className={`${AP_SURFACES.card} px-5 py-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleBackToAllEvents}
                  className="inline-flex items-center gap-1 font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>All Event Folders</span>
                </button>
                <span className="text-[#E2E8F0] dark:text-[#1F2937]" aria-hidden="true">
                  /
                </span>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {currentFolder.eventName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {currentFolder.venueAddress}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {formatDateShort(currentFolder.minStartDate)} –{' '}
                  {formatDateShort(currentFolder.maxEndDate)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {currentFolder.guestCount} guests
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {formatCurrency(currentFolder.totalValue)}
                </span>
              </div>
            </div>

            {/* Grid / List View Switcher */}
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <div
                role="group"
                aria-label="Quote layout mode"
                className="inline-flex items-center rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] p-1"
              >
                <button
                  type="button"
                  aria-pressed={folderViewMode === 'grid'}
                  onClick={() => setFolderViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    folderViewMode === 'grid'
                      ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  aria-pressed={folderViewMode === 'list'}
                  onClick={() => setFolderViewMode('list')}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    folderViewMode === 'list'
                      ? 'bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>List</span>
                </button>
              </div>
            </div>
          </div>

          {folderViewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {currentFolder.quotes.map((q) => {
                const vendor = vendorMap.get(q.vendorId);
                const totalAmount = getQuoteDisplayTotal(q);
                const totalUnits = q.lineItems.reduce((s, item) => s + item.quantity, 0);
                const rentalDays = calculateRentalDays(
                  q.eventContext.startDate,
                  q.eventContext.endDate
                );
                const vInfo = getValidityCountdownLabel(q.sellerQuote.validUntil);
                const qDispatch =
                  q.status === 'accepted'
                    ? dispatches.find((d) => d.quoteId === q.id)
                    : undefined;

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleOpenQuoteDetail(q)}
                    className={`group flex flex-col justify-between text-left ${AP_SURFACES.card} p-5 transition-all hover:-translate-y-0.5 hover:border-[#0F766E]/55 dark:hover:border-[#2DD4BF]/55 cursor-pointer`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                          {q.id}
                        </span>
                        <StatusBadge status={q.status} />
                      </div>

                      <h2 className="mt-3 text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {vendor?.name ?? 'Partner Supplier'}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                        {vendor?.city ?? 'Kenya'} · {q.lineItems.length} item
                        {q.lineItems.length === 1 ? '' : 's'} ({totalUnits.toLocaleString('en-KE')}) ·{' '}
                        {rentalDays}d
                      </p>

                      <p
                        className={`mt-2.5 text-[11px] font-medium ${
                          vInfo.tone === 'expired'
                            ? 'text-[#DC2626] dark:text-[#F87171]'
                            : vInfo.tone === 'warning'
                              ? 'text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                        }`}
                      >
                        {qDispatch
                          ? `Dispatch ${qDispatch.id}`
                          : `Valid ${formatDateShort(q.sellerQuote.validUntil)} · ${vInfo.text}`}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] dark:border-[#1F2937] pt-3">
                      <div>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {q.status === 'estimate_requested'
                            ? 'Estimate'
                            : 'Quoted'}
                        </p>
                        <p className="font-mono text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                          {formatCurrency(totalAmount)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] group-hover:translate-x-0.5 transition-transform">
                        <span>View</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className={`${AP_SURFACES.card} overflow-hidden divide-y divide-[#E2E8F0] dark:divide-[#1F2937]`}>
              {currentFolder.quotes.map((q) => {
                const vendor = vendorMap.get(q.vendorId);
                const totalAmount = getQuoteDisplayTotal(q);
                const totalUnits = q.lineItems.reduce((s, item) => s + item.quantity, 0);
                const rentalDays = calculateRentalDays(
                  q.eventContext.startDate,
                  q.eventContext.endDate
                );

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleOpenQuoteDetail(q)}
                    className="group flex w-full flex-col gap-3 px-5 py-4 text-left hover:bg-[#F1F5F9]/75 dark:hover:bg-[#1F2937]/65 transition-colors sm:flex-row sm:items-center sm:justify-between cursor-pointer"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                          {q.id}
                        </span>
                        <StatusBadge status={q.status} />
                        <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {vendor?.name ?? 'Partner Supplier'}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                        {vendor?.city ?? 'Kenya'} · {q.lineItems.length} item
                        {q.lineItems.length === 1 ? '' : 's'} ({totalUnits.toLocaleString('en-KE')}) ·{' '}
                        {rentalDays}d · Valid {formatDateShort(q.sellerQuote.validUntil)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                      <div className="sm:text-right">
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {q.status === 'estimate_requested'
                            ? 'Estimate'
                            : 'Quoted'}
                        </p>
                        <p className="font-mono text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                          {formatCurrency(totalAmount)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] group-hover:translate-x-0.5 transition-transform">
                        <span>Open</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* =============================================================== */
        /* STAGE 1: EVENT FOLDERS GRID                                     */
        /* =============================================================== */
        <div className="no-print mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {eventFolders.map((folder) => {
            const statusLine = formatFolderStatusSummary(folder);
            return (
              <button
                key={folder.key}
                type="button"
                onClick={() => handleOpenFolder(folder.key)}
                className="group relative flex flex-col text-left cursor-pointer"
              >
                {/* Tactile Folder Tab Notch */}
                <div className="ml-4 inline-flex w-fit items-center gap-1.5 rounded-t-[var(--ap-radius-lg,10px)] border border-b-0 border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#1F2937] px-3 py-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] transition-colors group-hover:border-[#0F766E]/55 dark:group-hover:border-[#2DD4BF]/55">
                  <Folder
                    className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]"
                    aria-hidden="true"
                  />
                  <span className="font-mono tabular-nums">
                    {folder.quotes.length}{' '}
                    {folder.quotes.length === 1 ? 'Quote' : 'Quotes'}
                  </span>
                </div>

                {/* Main Folder Body */}
                <div
                  className={`flex flex-1 flex-col justify-between w-full ${AP_SURFACES.card} rounded-tl-[var(--ap-radius-lg,10px)] p-5 transition-all group-hover:-translate-y-0.5 group-hover:border-[#0F766E]/55 dark:group-hover:border-[#2DD4BF]/55`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] line-clamp-1">
                        {folder.eventName}
                      </h2>
                      <FolderOpen
                        className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8] opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                      {folder.eventType} · {folder.venueAddress}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDateShort(folder.minStartDate)}
                        {folder.maxEndDate !== folder.minStartDate
                          ? ` – ${formatDateShort(folder.maxEndDate)}`
                          : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {folder.guestCount}
                      </span>
                    </div>

                    <p className="mt-3 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] line-clamp-1">
                      {folder.vendorNames.join(', ')}
                    </p>
                    {statusLine && (
                      <p className="mt-1 text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                        {statusLine}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] dark:border-[#1F2937] pt-3">
                    <div>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Total Value
                      </p>
                      <p className="font-mono text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {formatCurrency(folder.totalValue)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] group-hover:translate-x-0.5 transition-transform">
                      <span>Open</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Print-Only Summary Section (kept clean & hidden on screen so page stays focused on quotations) */}
      {scopedQuotesForExport.length > 0 && (
        <section
          aria-label="Current quote selection summary for printing"
          className="hidden print:block mt-6 rounded-none border border-[#E2E8F0] bg-white p-6 text-[#0F172A] shadow-none break-inside-avoid"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Selection Summary · {selectionSummary.filterLabel}
              </p>
              <h2 className="mt-0.5 text-xl font-bold tracking-tight text-[#0F172A]">
                {selectionSummary.quoteCount} Quote
                {selectionSummary.quoteCount === 1 ? '' : 's'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-4 text-xs"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print Summary
            </button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] bg-[#F1F5F9] p-4">
              <p className="text-[11px] font-semibold text-[#64748B]">Total Units</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                {selectionSummary.filteredUnits.toLocaleString('en-KE')} units
              </p>
            </div>
            <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] bg-[#F1F5F9] p-4">
              <p className="text-[11px] font-semibold text-[#64748B]">Total Value</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums">
                {formatCurrency(selectionSummary.filteredTotalValue)}
              </p>
            </div>
            <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] bg-[#F1F5F9] p-4">
              <p className="text-[11px] font-semibold text-[#64748B]">Date Span</p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums">
                {selectionSummary.minStartDate && selectionSummary.maxEndDate
                  ? `${formatDateShort(selectionSummary.minStartDate)} – ${formatDateShort(selectionSummary.maxEndDate)}`
                  : 'N/A'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Side-by-Side Compare Quotes Modal */}
      {isCompareQuotesOpen && comparedQuotes.length >= 2 && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsCompareQuotesOpen(false);
          }}
        >
          <div
            ref={compareModalRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-quotes-title"
            className="max-h-[88vh] w-full max-w-5xl overflow-auto rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-5 sm:p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
              <div>
                <h2
                  id="compare-quotes-title"
                  className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  Compare Quotes
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  {comparedQuotes.length} quotes
                  {currentFolder ? ` · ${currentFolder.eventName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCompareQuotesOpen(false)}
                aria-label="Close quote comparison"
                className="flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">Side-by-side quote comparison matrix</caption>
                <thead>
                  <tr>
                    <th scope="col" className="w-40 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3 pr-3 align-top font-semibold text-[#475569] dark:text-[#94A3B8]">
                      Metric
                    </th>
                    {comparedQuotes.map((q) => {
                      const vendor = vendorMap.get(q.vendorId);
                      return (
                        <th
                          key={q.id}
                          scope="col"
                          className="min-w-[180px] border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3 pr-3 align-top"
                        >
                          <span className="font-mono text-[11px] font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                            {q.id}
                          </span>
                          <p className="mt-0.5 font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                            {q.eventContext.eventName}
                          </p>
                          <p className="text-[11px] font-normal text-[#475569] dark:text-[#94A3B8]">
                            {vendor?.name ?? 'Partner Supplier'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setIsCompareQuotesOpen(false);
                              handleOpenQuoteDetail(q);
                            }}
                            className="mt-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] px-3 py-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:border-[#2DD4BF] dark:hover:text-[#2DD4BF] cursor-pointer"
                          >
                            Open Quote
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
                  <tr>
                    <th scope="row" className="py-3 pr-3 font-medium text-[#475569] dark:text-[#94A3B8]">
                      Status
                    </th>
                    {comparedQuotes.map((q) => (
                      <td key={q.id} className="py-3 pr-3">
                        <StatusBadge status={q.status} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-3 font-medium text-[#475569] dark:text-[#94A3B8]">
                      Schedule
                    </th>
                    {comparedQuotes.map((q) => (
                      <td key={q.id} className="py-3 pr-3 font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                        {formatDateShort(q.eventContext.startDate)} ·{' '}
                        {calculateRentalDays(q.eventContext.startDate, q.eventContext.endDate)}d
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-3 font-medium text-[#475569] dark:text-[#94A3B8]">
                      Equipment Net
                    </th>
                    {comparedQuotes.map((q) => {
                      const t = calculateSellerQuoteTotals(q.lineItems, q.sellerQuote);
                      return (
                        <td key={q.id} className="py-3 pr-3 font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                          {formatCurrency(t.itemsNet)}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-3 font-medium text-[#475569] dark:text-[#94A3B8]">
                      Logistics & Rigging
                    </th>
                    {comparedQuotes.map((q) => {
                      const t = calculateSellerQuoteTotals(q.lineItems, q.sellerQuote);
                      return (
                        <td key={q.id} className="py-3 pr-3 font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                          {formatCurrency(t.logisticsSubtotal)}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-3 font-medium text-[#475569] dark:text-[#94A3B8]">
                      Waiver, Fees & VAT
                    </th>
                    {comparedQuotes.map((q) => {
                      const t = calculateSellerQuoteTotals(q.lineItems, q.sellerQuote);
                      return (
                        <td key={q.id} className="py-3 pr-3 font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                          {formatCurrency(t.damageWaiverAmount + t.ataServiceFee + t.taxAmount)}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-3 font-medium text-[#475569] dark:text-[#94A3B8]">
                      Security Deposit
                    </th>
                    {comparedQuotes.map((q) => {
                      const t = calculateSellerQuoteTotals(q.lineItems, q.sellerQuote);
                      return (
                        <td key={q.id} className="py-3 pr-3 font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                          {formatCurrency(t.depositDue)}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-3 font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Total
                    </th>
                    {comparedQuotes.map((q) => {
                      const val = getQuoteDisplayTotal(q);
                      return (
                        <td
                          key={q.id}
                          className="py-3 pr-3 font-mono text-sm font-bold tabular-nums text-[#0F766E] dark:text-[#2DD4BF]"
                        >
                          {formatCurrency(val)}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 pr-3 font-medium text-[#475569] dark:text-[#94A3B8]">
                      Valid Until
                    </th>
                    {comparedQuotes.map((q) => {
                      const vInfo = getValidityCountdownLabel(q.sellerQuote.validUntil);
                      return (
                        <td key={q.id} className="py-3 pr-3 tabular-nums">
                          <span className="block text-[#0F172A] dark:text-[#F8FAFC]">
                            {formatDateShort(q.sellerQuote.validUntil)}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              vInfo.tone === 'expired'
                                ? 'text-[#DC2626] dark:text-[#F87171]'
                                : vInfo.tone === 'warning'
                                  ? 'text-[#B45309] dark:text-[#FBBF24]'
                                  : 'text-[#64748B] dark:text-[#94A3B8]'
                            }`}
                          >
                            {vInfo.text}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
