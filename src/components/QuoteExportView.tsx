import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FileText,
  Lock,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { QuoteTemplateId } from '../types/rental';
import { downloadQuotePdf, PdfPaperFormat } from '../utils/quotePdf';
import {
  getQuoteTemplate,
  isQuoteTemplateUnlocked,
  QUOTE_TEMPLATES,
  resolveQuoteTemplateId,
} from '../utils/quoteTemplates';
import { FormalQuoteSheet } from './FormalQuoteSheet';

const DEFAULT_COVER_NOTE =
  'Prepared for your review. Please confirm quantities and venue access notes prior to the quote expiration date.';

const COVER_NOTE_PRESETS: { id: string; label: string; text: string }[] = [
  {
    id: 'standard',
    label: 'Standard Review',
    text: DEFAULT_COVER_NOTE,
  },
  {
    id: 'deposit',
    label: 'Deposit & Rigging',
    text: '50% booking deposit locks inventory and dispatch window. Please confirm ground-access and rigging clearance 72 hours prior to load-in.',
  },
  {
    id: 'corporate',
    label: 'Corporate LPO',
    text: 'Itemized pro-forma quotation inclusive of 16% VAT. Inventory dispatches upon signed approval, approved corporate LPO, or cleared EFT.',
  },
];

export const QuoteExportView: React.FC = () => {
  const {
    quoteRequests,
    vendors,
    exportingQuoteId,
    selectedQuoteId,
    setActiveView,
    setSellerTab,
    setActiveVendorId,
    openQuoteExportPage,
    showToast,
  } = useMarketplace();

  const quote = useMemo(() => {
    const targetId = exportingQuoteId ?? selectedQuoteId;
    return (
      quoteRequests.find((q) => q.id === targetId) ?? quoteRequests[0] ?? null
    );
  }, [quoteRequests, exportingQuoteId, selectedQuoteId]);

  const vendor = useMemo(
    () => (quote ? vendors.find((v) => v.id === quote.vendorId) : undefined),
    [vendors, quote]
  );

  const [paperFormat, setPaperFormat] = useState<PdfPaperFormat>('a4');
  const [templateTierFilter, setTemplateTierFilter] = useState<
    'all' | 'free' | 'premium'
  >('all');
  const [selectedTemplateId, setSelectedTemplateId] = useState<QuoteTemplateId>(
    () => resolveQuoteTemplateId(vendor, quote ?? undefined)
  );
  const [clientRecipientName, setClientRecipientName] = useState(
    () => quote?.renterName ?? ''
  );
  const [clientCoverNote, setClientCoverNote] = useState(DEFAULT_COVER_NOTE);
  const [showSignatureBlock, setShowSignatureBlock] = useState(true);
  const [showVendorNotes, setShowVendorNotes] = useState(true);
  const [showCatalogDiscounts, setShowCatalogDiscounts] = useState(true);

  useEffect(() => {
    if (quote) {
      setClientRecipientName(quote.renterName);
      setSelectedTemplateId(resolveQuoteTemplateId(vendor, quote));
    }
  }, [quote?.id, vendor]);

  const filteredTemplates = useMemo(() => {
    if (templateTierFilter === 'all') return QUOTE_TEMPLATES;
    return QUOTE_TEMPLATES.filter((t) => t.tier === templateTierFilter);
  }, [templateTierFilter]);

  if (!quote) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-slate-900 dark:text-zinc-100">
          Quotation not found
        </h1>
        <button
          type="button"
          onClick={() => setActiveView('my_quotes')}
          className="mt-5 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
        >
          Back to My Quotes
        </button>
      </div>
    );
  }

  const isTemplateUnlocked = isQuoteTemplateUnlocked(
    selectedTemplateId,
    vendor?.planId
  );
  const activeTemplate = getQuoteTemplate(selectedTemplateId);

  const handleDownloadPdf = () => {
    if (!isTemplateUnlocked) {
      showToast(
        `${activeTemplate.name} is unlocked on Growth or Enterprise plans. Switch to a free format or upgrade.`
      );
      return;
    }
    const filename = downloadQuotePdf(quote, vendor, {
      paperFormat,
      templateId: selectedTemplateId,
      clientRecipientName,
      clientCoverNote,
      showSignatureBlock,
      showVendorNotes,
      showCatalogDiscounts,
    });
    showToast(`Saved ${filename}`);
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  const handleResetDefaults = () => {
    setSelectedTemplateId(resolveQuoteTemplateId(vendor, quote));
    setClientRecipientName(quote.renterName);
    setClientCoverNote(DEFAULT_COVER_NOTE);
    setShowSignatureBlock(true);
    setShowVendorNotes(true);
    setShowCatalogDiscounts(true);
    setPaperFormat('a4');
    showToast('Reset document layout and notes to defaults');
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 pb-4 text-xs text-slate-500 dark:text-zinc-400"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('my_quotes')}
            className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:text-[#1E3A5F] dark:hover:text-sky-400 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to My Quotes
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-slate-900 dark:text-zinc-100">
            PDF Export Studio · {quote.id}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {quoteRequests.length > 1 && (
            <label className="inline-flex items-center gap-2">
              <span className="hidden sm:inline text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Switch quote:
              </span>
              <select
                aria-label="Switch active quotation"
                value={quote.id}
                onChange={(e) => openQuoteExportPage(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-zinc-200 focus:border-[#1E3A5F] focus:outline-none cursor-pointer"
              >
                {quoteRequests.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.id} · {q.eventContext.eventName}
                  </option>
                ))}
              </select>
            </label>
          )}
          <span className="hidden sm:inline rounded-md bg-slate-100 dark:bg-zinc-800 px-2 py-1 font-mono text-[11px] uppercase text-slate-600 dark:text-zinc-300">
            {paperFormat === 'a4' ? 'A4 Metric' : 'US Letter'}
          </span>
        </div>
      </nav>

      {/* Page Heading */}
      <div className="no-print mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
            Print &amp; PDF Export Studio
          </p>
          <h1 className="mt-1 font-editorial text-4xl font-semibold text-slate-900 dark:text-zinc-100">
            Client-Facing Quotation · {quote.id}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
            Preview stationery templates, customize client cover notes and sections, and export with{' '}
            {vendor?.name ?? 'your supplier'} letterhead.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset defaults
        </button>
      </div>

      {/* 2-Column Export Studio */}
      <div className="print-only-container mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Configuration Sidebar */}
        <aside className="no-print lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-5 shadow-xs">
            {/* Visual Template Swatch Picker */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
                  Quotation Format
                </h2>
                <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  {activeTemplate.name}
                </span>
              </div>

              <div
                role="group"
                aria-label="Filter quotation formats"
                className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 p-0.5 text-[11px]"
              >
                {(
                  [
                    { id: 'all', label: 'All (10)' },
                    { id: 'free', label: 'Free (3)' },
                    { id: 'premium', label: 'Pro (7)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTemplateTierFilter(tab.id)}
                    className={`rounded-md py-1 font-medium transition-colors cursor-pointer ${
                      templateTierFilter === tab.id
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="mt-2.5 max-h-60 space-y-1.5 overflow-y-auto pr-1">
                {filteredTemplates.map((tpl) => {
                  const selected = selectedTemplateId === tpl.id;
                  const unlocked = isQuoteTemplateUnlocked(
                    tpl.id,
                    vendor?.planId
                  );
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      aria-pressed={selected}
                      className={`w-full rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1E3A5F] dark:border-sky-500 bg-sky-50/60 dark:bg-sky-950/30 ring-1 ring-[#1E3A5F]/20 dark:ring-sky-500/30'
                          : 'border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 hover:border-slate-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Color Swatch Trio */}
                          <span
                            className="flex h-6 w-8 shrink-0 overflow-hidden rounded border border-slate-200 dark:border-zinc-700"
                            aria-hidden="true"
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
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                              {tpl.name}
                            </p>
                            <p className="truncate text-[10px] text-slate-500 dark:text-zinc-400">
                              {tpl.fontLabel}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0">
                          {selected ? (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1E3A5F] text-white">
                              <Check className="h-3 w-3" aria-hidden="true" />
                            </span>
                          ) : unlocked ? (
                            <span className="rounded bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                              {tpl.tier === 'free' ? 'Free' : 'Pro'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 dark:bg-amber-950/50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                              Pro
                            </span>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {!isTemplateUnlocked && (
                <div className="mt-3 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs space-y-2">
                  <p className="inline-flex items-center gap-1.5 font-medium text-amber-800 dark:text-amber-200">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {activeTemplate.name} requires Growth or Enterprise
                  </p>
                  {vendor && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveVendorId(vendor.id);
                        setSellerTab('plans');
                        setActiveView('seller_studio');
                      }}
                      className="block w-full rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-center text-[11px] font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
                    >
                      Upgrade Plan in Seller Studio
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Page Format */}
            <div className="border-t border-slate-200 dark:border-zinc-800 pt-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
                Page Format
              </h2>
              <div
                role="group"
                aria-label="PDF paper size"
                className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 p-1"
              >
                <button
                  type="button"
                  aria-pressed={paperFormat === 'letter'}
                  onClick={() => setPaperFormat('letter')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paperFormat === 'letter'
                      ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  US Letter
                </button>
                <button
                  type="button"
                  aria-pressed={paperFormat === 'a4'}
                  onClick={() => setPaperFormat('a4')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paperFormat === 'a4'
                      ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  A4 Metric
                </button>
              </div>
            </div>

            {/* Client Presentation & Quick Presets */}
            <div className="space-y-3 border-t border-slate-200 dark:border-zinc-800 pt-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
                Client Presentation
              </h2>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                  Prepared For (Client / Recipient)
                </span>
                <input
                  type="text"
                  value={clientRecipientName}
                  onChange={(e) => setClientRecipientName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                />
              </label>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">
                    Client-Facing Cover Note
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {COVER_NOTE_PRESETS.map((preset) => {
                    const active = clientCoverNote === preset.text;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setClientCoverNote(preset.text)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                            : 'border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-zinc-600'
                        }`}
                      >
                        <FileText className="h-2.5 w-2.5" aria-hidden="true" />
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  rows={3}
                  value={clientCoverNote}
                  onChange={(e) => setClientCoverNote(e.target.value)}
                  placeholder="Optional introductory message for your client..."
                  className="mt-2 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-xs leading-relaxed text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] focus:bg-white dark:focus:bg-zinc-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Document Sections */}
            <div className="space-y-2.5 border-t border-slate-200 dark:border-zinc-800 pt-4 text-xs">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
                Document Sections
              </h2>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-slate-800 dark:text-zinc-200">
                  Include Client Signature Block
                </span>
                <input
                  type="checkbox"
                  checked={showSignatureBlock}
                  onChange={(e) => setShowSignatureBlock(e.target.checked)}
                  className="h-4 w-4 accent-[#1E3A5F] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-slate-800 dark:text-zinc-200">
                  Include Vendor Notes
                </span>
                <input
                  type="checkbox"
                  checked={showVendorNotes}
                  onChange={(e) => setShowVendorNotes(e.target.checked)}
                  className="h-4 w-4 accent-[#1E3A5F] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-slate-800 dark:text-zinc-200">
                  Show Catalog Rate Savings
                </span>
                <input
                  type="checkbox"
                  checked={showCatalogDiscounts}
                  onChange={(e) => setShowCatalogDiscounts(e.target.checked)}
                  className="h-4 w-4 accent-[#1E3A5F] cursor-pointer"
                />
              </label>
            </div>

            {/* Export Actions */}
            <div className="space-y-2.5 border-t border-slate-200 dark:border-zinc-800 pt-5">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#162D4A] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download {paperFormat === 'a4' ? 'A4' : 'Letter'} PDF
              </button>

              <button
                type="button"
                onClick={handleBrowserPrint}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-zinc-200 transition-colors hover:bg-slate-100 dark:hover:bg-zinc-700 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print via Browser Dialog
              </button>
            </div>
          </div>
        </aside>

        {/* Right Live Client-Facing Document Preview */}
        <div className="print-only-container lg:col-span-8">
          <FormalQuoteSheet
            quote={quote}
            vendor={vendor}
            overrideTemplateId={selectedTemplateId}
            clientRecipientName={clientRecipientName}
            clientCoverNote={clientCoverNote}
            showSignatureBlock={showSignatureBlock}
            showVendorNotes={showVendorNotes}
            showCatalogDiscounts={showCatalogDiscounts}
          />
        </div>
      </div>
    </div>
  );
};
