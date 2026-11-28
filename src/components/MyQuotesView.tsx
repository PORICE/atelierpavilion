import React, { useMemo, useState } from 'react';
import { Check, FileDown, RotateCcw } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { QuoteStatus } from '../types/rental';
import {
  calculateSellerQuoteTotals,
  formatCurrency,
  formatDateShort,
} from '../utils/pricing';
import { FormalQuoteSheet } from './FormalQuoteSheet';
import { StatusBadge } from './StatusBadge';

const STATUS_FILTERS: { id: 'all' | QuoteStatus; label: string }[] = [
  { id: 'all', label: 'All Quotes' },
  { id: 'quote_ready', label: 'Quote Ready' },
  { id: 'estimate_requested', label: 'Awaiting Seller' },
  { id: 'accepted', label: 'Confirmed' },
  { id: 'revision_requested', label: 'Revision Sent' },
];

const STATUS_LABELS: Record<QuoteStatus, { text: string; tone: string }> = {
  estimate_requested: { text: 'Awaiting Seller Pricing', tone: 'text-[#9A7B4F]' },
  quote_ready: { text: 'Final Quote Ready', tone: 'text-[#1C4532]' },
  revision_requested: { text: 'Revision Requested', tone: 'text-[#B45309]' },
  accepted: { text: 'Booking Confirmed', tone: 'text-[#1C4532]' },
  declined: { text: 'Declined', tone: 'text-[#991B1B]' },
};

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
  } = useMarketplace();

  const [statusFilter, setStatusFilter] = useState<'all' | QuoteStatus>('all');
  const [revisionInput, setRevisionInput] = useState('');
  const [showRevisionForm, setShowRevisionForm] = useState(false);

  const vendorMap = useMemo(() => {
    const map = new Map<string, (typeof vendors)[number]>();
    for (const v of vendors) map.set(v.id, v);
    return map;
  }, [vendors]);

  const filteredQuotes = useMemo(() => {
    return quoteRequests.filter(
      (q) => statusFilter === 'all' || q.status === statusFilter
    );
  }, [quoteRequests, statusFilter]);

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

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10">
      {/* Page Heading */}
      <div className="no-print flex flex-col gap-4 border-b border-[#E4DDD3] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-editorial text-4xl font-semibold text-[#1C1917]">
            My Event Quotes
          </h1>
          <p className="mt-1 text-sm text-[#6B645C]">
            Review estimates, finalized supplier quotes, and Ata service fees.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Quote status filter"
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#F2EFE9] p-1"
        >
          {STATUS_FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#6B645C] hover:text-[#1C1917]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredQuotes.length === 0 ? (
        <div className="mt-10 rounded-lg border border-[#E4DDD3] bg-white p-12 text-center">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            No quote requests in this status
          </h2>
          <p className="mt-2 text-sm text-[#6B645C]">
            Browse the rental catalog to assemble an event estimate or switch filters.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="mt-5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] cursor-pointer"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Rail: Quote List */}
          <aside className="no-print space-y-3 lg:col-span-4">
            {filteredQuotes.map((q) => {
              const vendor = vendorMap.get(q.vendorId);
              const totals = calculateSellerQuoteTotals(q.lineItems, q.sellerQuote);
              const isSelected = activeQuote?.id === q.id;
              const statusMeta = STATUS_LABELS[q.status];

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setSelectedQuoteId(q.id);
                    setShowRevisionForm(false);
                  }}
                  className={`w-full rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#1C4532] bg-white shadow-xs'
                      : 'border-[#E4DDD3] bg-white/75 hover:border-[#1C1917]/40 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-[#1C1917] tabular-nums">
                      {q.id}
                    </span>
                    <StatusBadge status={q.status} />
                  </div>

                  <p className="mt-2 font-semibold text-[#1C1917] truncate">
                    {q.eventContext.eventName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B645C] truncate">
                    {vendor?.name} · {formatDateShort(q.eventContext.startDate)}
                  </p>

                  <div className="mt-3 flex items-baseline justify-between border-t border-[#F2EFE9] pt-2.5 text-xs">
                    <span className="text-[#6B645C]">
                      {q.status === 'estimate_requested'
                        ? 'Baseline Estimate'
                        : 'Final Quote'}
                    </span>
                    <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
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
              <div className="no-print rounded-lg border border-[#E4DDD3] bg-white p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="grid grid-cols-2 gap-6 sm:flex sm:items-center sm:gap-8">
                    <div>
                      <p className="text-xs text-[#6B645C]">Instant Baseline Estimate</p>
                      <p className="mt-1 font-mono text-lg font-medium text-[#1C1917] tabular-nums">
                        {formatCurrency(activeQuote.estimateSummary.estimatedTotal)}
                      </p>
                    </div>
                    <div className="border-l border-[#E4DDD3] pl-6">
                      <p className="text-xs text-[#6B645C]">
                        {activeQuote.status === 'estimate_requested'
                          ? 'Pending Seller Quote'
                          : 'Seller Finalized Quote'}
                      </p>
                      <p className="mt-1 font-mono text-lg font-semibold text-[#1C4532] tabular-nums">
                        {activeQuote.status === 'estimate_requested'
                          ? 'In Review'
                          : formatCurrency(activeTotals.finalTotal)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => openQuoteExportPage(activeQuote.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] hover:text-[#1C4532] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Print / Export PDF
                    </button>

                    {(activeQuote.status === 'estimate_requested' ||
                      activeQuote.status === 'revision_requested') && (
                      <button
                        type="button"
                        onClick={handleOpenInSellerStudio}
                        className="rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Price in Seller Studio
                      </button>
                    )}

                    {activeQuote.status === 'quote_ready' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowRevisionForm((v) => !v)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Request Revision
                        </button>
                        <button
                          type="button"
                          onClick={() => declineQuote(activeQuote.id)}
                          className="rounded-md border border-[#E4DDD3] bg-white px-3.5 py-2 text-xs font-medium text-[#991B1B] hover:border-[#991B1B] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => acceptQuote(activeQuote.id)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Accept & Confirm Booking
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {activeVendor && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2EFE9] pt-3 text-xs">
                    {activeQuote.status === 'accepted' ? (
                      <p className="text-[#1C4532]">
                        <span className="font-semibold">
                          Booking Confirmed — Supplier Contacts Unlocked:
                        </span>{' '}
                        {activeVendor.contactEmail} · {activeVendor.phone}
                      </p>
                    ) : (
                      <p className="text-[#6B645C]">
                        Supplier direct phone and email unlock automatically once you
                        confirm this booking.
                      </p>
                    )}
                  </div>
                )}

                {activeQuote.revisionNote && (
                  <div className="mt-3 border-t border-[#F2EFE9] pt-3 text-xs text-[#6B645C]">
                    <span className="font-semibold text-[#1C1917]">
                      Your revision note:
                    </span>{' '}
                    {activeQuote.revisionNote}
                  </div>
                )}

                {showRevisionForm && (
                  <form
                    onSubmit={handleSendRevision}
                    className="mt-4 flex flex-col gap-3 border-t border-[#E4DDD3] pt-4 sm:flex-row"
                  >
                    <input
                      type="text"
                      required
                      value={revisionInput}
                      onChange={(e) => setRevisionInput(e.target.value)}
                      placeholder="Describe requested quantity, delivery window, or rate adjustment..."
                      className="flex-1 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] whitespace-nowrap shrink-0 cursor-pointer"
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
    </div>
  );
};
