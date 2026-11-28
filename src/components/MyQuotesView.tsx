import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  FileDown,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { QuoteStatus } from '../types/rental';
import {
  calculateRentalDays,
  calculateSellerQuoteTotals,
  formatCurrency,
  formatDateShort,
} from '../utils/pricing';
import { downloadSelectionSummaryPdf } from '../utils/quotePdf';
import { FormalQuoteSheet } from './FormalQuoteSheet';
import { StatusBadge } from './StatusBadge';

const STATUS_FILTERS: { id: 'all' | QuoteStatus; label: string }[] = [
  { id: 'all', label: 'All Quotes' },
  { id: 'quote_ready', label: 'Quote Ready' },
  { id: 'estimate_requested', label: 'Awaiting Seller' },
  { id: 'accepted', label: 'Confirmed' },
  { id: 'revision_requested', label: 'Revision Sent' },
];

export const MyQuotesView: React.FC = () => {
  const {
    quoteRequests,
    vendors,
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
  const [revisionInput, setRevisionInput] = useState('');
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [confirmDeclineId, setConfirmDeclineId] = useState<string | null>(null);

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

  const activeQuote = useMemo(() => {
    return (
      filteredQuotes.find((q) => q.id === selectedQuoteId) ??
      filteredQuotes[0] ??
      null
    );
  }, [filteredQuotes, selectedQuoteId]);

  const activeVendor = activeQuote ? vendorMap.get(activeQuote.vendorId) : undefined;
  const activeTotals = activeQuote
    ? calculateSellerQuoteTotals(activeQuote.lineItems, activeQuote.sellerQuote)
    : null;

  const selectionSummary = useMemo(() => {
    const filterLabel =
      STATUS_FILTERS.find((f) => f.id === statusFilter)?.label ?? 'All Quotes';

    let filteredLineItems = 0;
    let filteredUnits = 0;
    let filteredTotalValue = 0;
    let minStartDate = '';
    let maxEndDate = '';

    for (const q of filteredQuotes) {
      filteredLineItems += q.lineItems.length;
      for (const item of q.lineItems) {
        filteredUnits += item.quantity;
      }
      const quoteTotal =
        q.status === 'estimate_requested'
          ? q.estimateSummary.estimatedTotal
          : calculateSellerQuoteTotals(q.lineItems, q.sellerQuote).finalTotal;
      filteredTotalValue += quoteTotal;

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
    const activeValue = activeQuote
      ? activeQuote.status === 'estimate_requested'
        ? activeQuote.estimateSummary.estimatedTotal
        : (activeTotals?.finalTotal ?? 0)
      : 0;
    const activeDays = activeQuote
      ? calculateRentalDays(
          activeQuote.eventContext.startDate,
          activeQuote.eventContext.endDate
        )
      : 0;

    return {
      filterLabel,
      quoteCount: filteredQuotes.length,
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
  }, [filteredQuotes, statusFilter, activeQuote, activeTotals]);

  const handleOpenInSellerStudio = () => {
    if (!activeQuote) return;
    setActiveVendorId(activeQuote.vendorId);
    setSelectedQuoteId(activeQuote.id);
    setSellerTab('builder');
    setActiveView('seller_studio');
  };

  const handleSendRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuote || !revisionInput.trim()) return;
    requestQuoteRevision(activeQuote.id, revisionInput.trim());
    setRevisionInput('');
    setShowRevisionForm(false);
  };

  const handleDownloadSummaryPdf = () => {
    if (filteredQuotes.length === 0) return;
    const filename = downloadSelectionSummaryPdf({
      filterLabel: selectionSummary.filterLabel,
      searchQuery,
      quotes: filteredQuotes,
      activeQuote,
      vendors,
      summary: selectionSummary,
    });
    showToast(`Saved ${filename}`);
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-8 sm:py-10">
      {/* Page Heading & Filter Toolbar */}
      <div className="no-print space-y-5 border-b border-slate-200 dark:border-zinc-800 pb-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Event Planner Desk
            </p>
            <h1 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-zinc-100">
              My Event Quotes
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
              Compare baseline estimates against finalized supplier pricing, fees, and deposit schedules.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search event, venue, supplier, ID..."
              aria-label="Search event quotes"
              className="h-9 w-full rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-8 pr-8 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear quote search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Quote status filter"
          className="flex flex-wrap items-center gap-1.5"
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
                    : 'border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active
                      ? 'text-white/75 dark:text-zinc-950/75'
                      : 'text-slate-400 dark:text-zinc-500'
                  }`}
                >
                  {statusCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredQuotes.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-12 text-center shadow-xs space-y-3">
          <ShoppingBag
            className="mx-auto h-10 w-10 text-[#1E3A5F] dark:text-sky-400"
            aria-hidden="true"
          />
          <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
            No quote requests match this filter
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Browse the rental catalog to assemble an event estimate or clear your current filters.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {(statusFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="inline-flex h-9 items-center rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
            >
              Browse Catalog
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* Left Rail: Quote List */}
          <aside className="no-print space-y-3 lg:col-span-4">
            {filteredQuotes.map((q) => {
              const vendor = vendorMap.get(q.vendorId);
              const totals = calculateSellerQuoteTotals(q.lineItems, q.sellerQuote);
              const isSelected = activeQuote?.id === q.id;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setSelectedQuoteId(q.id);
                    setShowRevisionForm(false);
                    setConfirmDeclineId(null);
                  }}
                  className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer shadow-xs ${
                    isSelected
                      ? 'border-[#1E3A5F] dark:border-sky-400 bg-white dark:bg-[#18181B] ring-2 ring-[#1E3A5F]/15 dark:ring-sky-400/20'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
                      {q.id}
                    </span>
                    <StatusBadge status={q.status} />
                  </div>

                  <p className="mt-2 font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {q.eventContext.eventName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400 truncate">
                    {vendor?.name} · {formatDateShort(q.eventContext.startDate)}
                  </p>

                  <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 dark:border-zinc-800 pt-2.5 text-xs">
                    <span className="text-slate-500 dark:text-zinc-400">
                      {q.status === 'estimate_requested'
                        ? 'Baseline Estimate'
                        : 'Final Quote'}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                      {formatCurrency(
                        q.status === 'estimate_requested'
                          ? q.estimateSummary.estimatedTotal
                          : totals.finalTotal
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right Workspace: Comparison + Formal Quotation Sheet */}
          {activeQuote && activeTotals && (
            <div className="space-y-6 lg:col-span-8">
              {/* Comparison & Action Bar */}
              <div className="no-print rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-5">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="grid grid-cols-2 gap-6 sm:flex sm:items-center sm:gap-8">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        Instant Baseline Estimate
                      </p>
                      <p className="mt-1 font-mono text-lg font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(activeQuote.estimateSummary.estimatedTotal)}
                      </p>
                    </div>
                    <div className="border-l border-slate-200 dark:border-zinc-800 pl-6">
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        {activeQuote.status === 'estimate_requested'
                          ? 'Pending Seller Quote'
                          : 'Seller Finalized Quote'}
                      </p>
                      <p className="mt-1 font-mono text-lg font-semibold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
                        {activeQuote.status === 'estimate_requested'
                          ? 'In Review'
                          : formatCurrency(activeTotals.finalTotal)}
                      </p>
                      {activeQuote.status !== 'estimate_requested' && (
                        <p
                          className={`mt-0.5 font-mono text-[11px] font-medium tabular-nums ${
                            activeTotals.finalTotal -
                              activeQuote.estimateSummary.estimatedTotal >
                            0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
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
                          vs estimate
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openQuoteExportPage(activeQuote.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Print / Export PDF
                    </button>

                    {(activeQuote.status === 'estimate_requested' ||
                      activeQuote.status === 'revision_requested') && (
                      <button
                        type="button"
                        onClick={handleOpenInSellerStudio}
                        className="inline-flex h-9 items-center rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        Price in Seller Studio
                      </button>
                    )}

                    {activeQuote.status === 'quote_ready' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowRevisionForm((v) => !v)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Request Revision
                        </button>

                        {confirmDeclineId === activeQuote.id ? (
                          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 px-2.5 py-1">
                            <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                              Decline quote?
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                declineQuote(activeQuote.id);
                                setConfirmDeclineId(null);
                              }}
                              className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-rose-500 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeclineId(null)}
                              className="rounded-full px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeclineId(activeQuote.id)}
                            className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:border-rose-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                          >
                            Decline
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => acceptQuote(activeQuote.id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Accept & Confirm Booking
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Itemized Quote Delta Breakdown */}
                {activeQuote.status !== 'estimate_requested' && (
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-3.5 text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Equipment Net
                      </p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(activeTotals.itemsNet)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Logistics & Rigging
                      </p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(activeTotals.logisticsSubtotal)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Waiver, Fees & VAT
                      </p>
                      <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(
                          activeTotals.damageWaiverAmount +
                            activeTotals.ataServiceFee +
                            activeTotals.taxAmount
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Security Deposit
                      </p>
                      <p className="mt-0.5 font-mono font-semibold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
                        {formatCurrency(activeTotals.depositDue)}
                      </p>
                    </div>
                  </div>
                )}

                {activeVendor && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-zinc-800 pt-3 text-xs">
                    {activeQuote.status === 'accepted' ? (
                      <p className="text-emerald-700 dark:text-emerald-400">
                        <span className="font-semibold">
                          Booking Confirmed · Supplier Contacts Unlocked:
                        </span>{' '}
                        {activeVendor.contactEmail} · {activeVendor.phone}
                      </p>
                    ) : (
                      <p className="text-slate-500 dark:text-zinc-400">
                        Supplier direct phone and email unlock automatically once you
                        confirm this booking.
                      </p>
                    )}
                  </div>
                )}

                {activeQuote.revisionNote && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-300">
                    <span className="font-semibold">Your revision note:</span>{' '}
                    {activeQuote.revisionNote}
                  </div>
                )}

                {showRevisionForm && (
                  <form
                    onSubmit={handleSendRevision}
                    className="flex flex-col gap-2.5 border-t border-slate-200 dark:border-zinc-800 pt-4 sm:flex-row"
                  >
                    <input
                      type="text"
                      required
                      value={revisionInput}
                      onChange={(e) => setRevisionInput(e.target.value)}
                      placeholder="Describe requested quantity, delivery window, or rate adjustment..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center justify-center rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Send Revision Request
                    </button>
                  </form>
                )}
              </div>

              {/* Formal Quotation Document */}
              <FormalQuoteSheet quote={activeQuote} vendor={activeVendor} />
            </div>
          )}
        </div>
      )}

      {/* Print-Ready Selection Summary Block */}
      {filteredQuotes.length > 0 && (
        <section
          aria-label="Current quote selection summary for printing"
          className="mt-8 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs print:mt-6 print:rounded-none print:border-slate-300 print:bg-white print:text-slate-900 print:shadow-none print:break-inside-avoid"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-4 print:border-slate-300">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 print:text-slate-600">
                Selection Print Summary · {selectionSummary.filterLabel}
              </p>
              <h2 className="mt-0.5 font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100 print:text-slate-900">
                {activeQuote
                  ? `${activeQuote.id} · ${activeQuote.eventContext.eventName}`
                  : `${selectionSummary.quoteCount} Quote${selectionSummary.quoteCount === 1 ? '' : 's'} Selected`}
              </h2>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSummaryPdf}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer transition-colors"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download as PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-[#1E3A5F] dark:hover:border-sky-400 cursor-pointer transition-colors"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print Summary
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-4 print:border-slate-300 print:bg-slate-50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 print:text-slate-600">
                Total Items (Selected Quote)
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-zinc-100 print:text-slate-900 tabular-nums">
                {selectionSummary.activeUnits.toLocaleString('en-KE')} units
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 print:text-slate-600 tabular-nums">
                {selectionSummary.activeLineItems} line item{selectionSummary.activeLineItems === 1 ? '' : 's'} ·{' '}
                {selectionSummary.filteredUnits.toLocaleString('en-KE')} units across {selectionSummary.quoteCount} filtered quote{selectionSummary.quoteCount === 1 ? '' : 's'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-4 print:border-slate-300 print:bg-slate-50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 print:text-slate-600">
                Total Value (Selected Quote)
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#1E3A5F] dark:text-sky-400 print:text-slate-900 tabular-nums">
                {formatCurrency(selectionSummary.activeValue)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 print:text-slate-600 tabular-nums">
                Filtered total: {formatCurrency(selectionSummary.filteredTotalValue)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 p-4 print:border-slate-300 print:bg-slate-50">
              <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 print:text-slate-600">
                Date Range (Selected Quote)
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-zinc-100 print:text-slate-900 tabular-nums">
                {activeQuote
                  ? `${formatDateShort(activeQuote.eventContext.startDate)} – ${formatDateShort(activeQuote.eventContext.endDate)}`
                  : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 print:text-slate-600 tabular-nums">
                {activeQuote
                  ? `${selectionSummary.activeDays} rental day${selectionSummary.activeDays === 1 ? '' : 's'} · `
                  : ''}
                Overall span:{' '}
                {selectionSummary.minStartDate && selectionSummary.maxEndDate
                  ? `${formatDateShort(selectionSummary.minStartDate)} – ${formatDateShort(selectionSummary.maxEndDate)}`
                  : '—'}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
