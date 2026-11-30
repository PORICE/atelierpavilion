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
import { AP_SURFACES } from '../utils/designTokens';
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

function buildVendorKycPaymentNote(vendor?: {
  name?: string;
  kycDetails?: { payoutMethod?: string; payoutAccount?: string };
}): string {
  const method = vendor?.kycDetails?.payoutMethod;
  const account = vendor?.kycDetails?.payoutAccount;
  if (method && account) {
    return `Settle deposit via ${method} (${account}). Reference Quote ID on remittance and share confirmation slip.`;
  }
  return 'Settle 50% booking deposit via M-Pesa Paybill or Bank EFT prior to dispatch. Reference Quote ID on remittance.';
}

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
  const [paymentInstructions, setPaymentInstructions] = useState(
    () =>
      quote?.sellerQuote.paymentInstructions ??
      buildVendorKycPaymentNote(vendor)
  );
  const [showSignatureBlock, setShowSignatureBlock] = useState(true);
  const [showVendorNotes, setShowVendorNotes] = useState(true);
  const [showCatalogDiscounts, setShowCatalogDiscounts] = useState(true);

  useEffect(() => {
    if (quote) {
      setClientRecipientName(quote.renterName);
      setSelectedTemplateId(resolveQuoteTemplateId(vendor, quote));
      setPaymentInstructions(
        quote.sellerQuote.paymentInstructions ?? buildVendorKycPaymentNote(vendor)
      );
    }
  }, [quote?.id, vendor]);

  const filteredTemplates = useMemo(() => {
    if (templateTierFilter === 'all') return QUOTE_TEMPLATES;
    return QUOTE_TEMPLATES.filter((t) => t.tier === templateTierFilter);
  }, [templateTierFilter]);

  if (!quote) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
          Quotation not found
        </h1>
        <button
          type="button"
          onClick={() => setActiveView('my_quotes')}
          className={`mt-5 rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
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
      paymentInstructions,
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
    setPaymentInstructions(
      quote.sellerQuote.paymentInstructions ?? buildVendorKycPaymentNote(vendor)
    );
    setShowSignatureBlock(true);
    setShowVendorNotes(true);
    setShowCatalogDiscounts(true);
    setPaperFormat('a4');
    showToast('Reset document layout and notes to defaults');
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4 text-xs text-[#525C6E] dark:text-[#9CA3AF]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('my_quotes')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:text-[#3157E8] dark:hover:text-[#8BA3FF] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to My Quotes
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
            PDF Export Studio · {quote.id}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {quoteRequests.length > 1 && (
            <label className="inline-flex items-center gap-2">
              <span className="hidden sm:inline text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                Switch quote:
              </span>
              <select
                aria-label="Switch active quotation"
                value={quote.id}
                onChange={(e) => openQuoteExportPage(e.target.value)}
                className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] px-2.5 py-1 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] focus:border-[#3157E8] focus:outline-none cursor-pointer"
              >
                {quoteRequests.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.id} · {q.eventContext.eventName}
                  </option>
                ))}
              </select>
            </label>
          )}
          <span className="hidden sm:inline rounded-lg bg-[#3157E8]/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase text-[#2545C7] dark:text-[#9DB2FF]">
            {paperFormat === 'a4' ? 'A4 Metric' : 'US Letter'}
          </span>
        </div>
      </nav>

      {/* Page Heading */}
      <div className="no-print mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3157E8] dark:text-[#8BA3FF]">
            Print &amp; PDF Export Studio
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            Client-Facing Quotation · {quote.id}
          </h1>
          <p className="mt-1 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
            Preview stationery templates, customize client cover notes and sections, and export with{' '}
            {vendor?.name ?? 'your supplier'} letterhead.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className={`inline-flex items-center gap-1.5 self-start rounded-xl px-3.5 py-2 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnNeutral}`}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset defaults
        </button>
      </div>

      {/* 2-Column Export Studio */}
      <div className="print-only-container mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Configuration Sidebar */}
        <aside className="no-print lg:col-span-4">
          <div className={`${AP_SURFACES.card} p-5 space-y-5`}>
            {/* Visual Template Swatch Picker */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3157E8] dark:text-[#8BA3FF]">
                  Quotation Format
                </h2>
                <span className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                  {activeTemplate.name}
                </span>
              </div>

              <div
                role="group"
                aria-label="Filter quotation formats"
                className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-1 text-[11px]"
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
                    className={`rounded-lg py-1 font-semibold transition-colors cursor-pointer ${
                      templateTierFilter === tab.id
                        ? 'bg-white dark:bg-[#181B22] text-[#3157E8] dark:text-[#8BA3FF] shadow-xs'
                        : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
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
                          ? 'border-[#3157E8] dark:border-[#6E8BFF] bg-[#3157E8]/8 dark:bg-[#3157E8]/18 ring-1 ring-[#3157E8]/25'
                          : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] hover:border-[#3157E8]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Color Swatch Trio */}
                          <span
                            className="flex h-6 w-8 shrink-0 overflow-hidden rounded-md border border-[#CBD2DE] dark:border-[#272B36]"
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
                            <p className="truncate text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                              {tpl.name}
                            </p>
                            <p className="truncate text-[10px] text-[#525C6E] dark:text-[#9CA3AF]">
                              {tpl.fontLabel}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0">
                          {selected ? (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#3157E8] text-white">
                              <Check className="h-3 w-3" aria-hidden="true" />
                            </span>
                          ) : unlocked ? (
                            <span className="rounded-md bg-[#16A36A]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#0D6E47] dark:text-[#6EE7B7]">
                              {tpl.tier === 'free' ? 'Free' : 'Pro'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-[#FFC247]/22 px-1.5 py-0.5 text-[10px] font-bold text-[#7A5100] dark:text-[#FFD67A]">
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
                <div className="mt-3 rounded-xl border border-[#FFC247]/55 bg-[#FFC247]/18 p-3 text-xs space-y-2">
                  <p className="inline-flex items-center gap-1.5 font-bold text-[#7A5100] dark:text-[#FFD67A]">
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
                      className={`block w-full rounded-xl px-3 py-2 text-center text-[11px] ${AP_SURFACES.btnPrimary}`}
                    >
                      Upgrade Plan in Seller Studio
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Page Format */}
            <div className="border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3157E8] dark:text-[#8BA3FF]">
                Page Format
              </h2>
              <div
                role="group"
                aria-label="PDF paper size"
                className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-1"
              >
                <button
                  type="button"
                  aria-pressed={paperFormat === 'letter'}
                  onClick={() => setPaperFormat('letter')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paperFormat === 'letter'
                      ? 'bg-white dark:bg-[#181B22] text-[#3157E8] dark:text-[#8BA3FF] shadow-xs'
                      : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  US Letter
                </button>
                <button
                  type="button"
                  aria-pressed={paperFormat === 'a4'}
                  onClick={() => setPaperFormat('a4')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paperFormat === 'a4'
                      ? 'bg-white dark:bg-[#181B22] text-[#3157E8] dark:text-[#8BA3FF] shadow-xs'
                      : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  A4 Metric
                </button>
              </div>
            </div>

            {/* Client Presentation & Quick Presets */}
            <div className="space-y-3 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3157E8] dark:text-[#8BA3FF]">
                Client Presentation
              </h2>

              <label className="block">
                <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                  Prepared For (Client / Recipient)
                </span>
                <input
                  type="text"
                  value={clientRecipientName}
                  onChange={(e) => setClientRecipientName(e.target.value)}
                  className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                />
              </label>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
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
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#3157E8] bg-[#3157E8] text-white'
                            : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#3157E8]/40'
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
                  className={`mt-2 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
                />
              </div>

              <div>
                <span className="text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                  Payment Instructions
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    {
                      id: 'kyc',
                      label: 'Shop KYC Payout',
                      text: buildVendorKycPaymentNote(vendor),
                    },
                    {
                      id: 'mpesa',
                      label: 'M-Pesa Paybill',
                      text: 'M-Pesa Paybill 522522 · Account: Quote ID. Share M-Pesa confirmation code before dispatch.',
                    },
                    {
                      id: 'eft',
                      label: 'Bank EFT',
                      text: 'Bank EFT settlement due 48 hours prior to load-in. Include Quote ID in payment narration.',
                    },
                    {
                      id: 'lpo',
                      label: '50% + LPO',
                      text: '50% mobilization deposit upon approval; 50% balance within 7 days of event via approved Corporate LPO.',
                    },
                  ].map((preset) => {
                    const active = paymentInstructions === preset.text;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPaymentInstructions(preset.text)}
                        className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#3157E8] bg-[#3157E8] text-white'
                            : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#3157E8]/40'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  rows={2}
                  value={paymentInstructions}
                  onChange={(e) => setPaymentInstructions(e.target.value)}
                  placeholder="Optional payment & remittance instructions..."
                  className={`mt-2 w-full px-3 py-2 text-xs leading-relaxed ${AP_SURFACES.input}`}
                />
              </div>
            </div>

            {/* Document Sections */}
            <div className="space-y-2.5 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4 text-xs">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3157E8] dark:text-[#8BA3FF]">
                Document Sections
              </h2>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="font-medium text-[#20232B] dark:text-[#F4F5F7]">
                  Include Client Signature Block
                </span>
                <input
                  type="checkbox"
                  checked={showSignatureBlock}
                  onChange={(e) => setShowSignatureBlock(e.target.checked)}
                  className="h-4 w-4 accent-[#3157E8] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="font-medium text-[#20232B] dark:text-[#F4F5F7]">
                  Include Vendor Notes
                </span>
                <input
                  type="checkbox"
                  checked={showVendorNotes}
                  onChange={(e) => setShowVendorNotes(e.target.checked)}
                  className="h-4 w-4 accent-[#3157E8] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="font-medium text-[#20232B] dark:text-[#F4F5F7]">
                  Show Catalog Rate Savings
                </span>
                <input
                  type="checkbox"
                  checked={showCatalogDiscounts}
                  onChange={(e) => setShowCatalogDiscounts(e.target.checked)}
                  className="h-4 w-4 accent-[#3157E8] cursor-pointer"
                />
              </label>
            </div>

            {/* Export Actions */}
            <div className="space-y-2.5 border-t border-[#CBD2DE] dark:border-[#272B36] pt-5">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs ${AP_SURFACES.btnPrimary}`}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download {paperFormat === 'a4' ? 'A4' : 'Letter'} PDF
              </button>

              <button
                type="button"
                onClick={handleBrowserPrint}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs ${AP_SURFACES.btnNeutral}`}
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
            paymentInstructions={paymentInstructions}
            showSignatureBlock={showSignatureBlock}
            showVendorNotes={showVendorNotes}
            showCatalogDiscounts={showCatalogDiscounts}
          />
        </div>
      </div>
    </div>
  );
};
