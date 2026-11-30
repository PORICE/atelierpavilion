import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FileText,
  Lock,
  PenLine,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { QuoteTemplateId, SavedClientSignature } from '../types/rental';
import { AP_SURFACES } from '../utils/designTokens';
import { downloadQuotePdf, PdfPaperFormat } from '../utils/quotePdf';
import {
  getQuoteTemplate,
  isQuoteTemplateUnlocked,
  QUOTE_TEMPLATES,
  resolveQuoteTemplateId,
} from '../utils/quoteTemplates';
import { FormalQuoteSheet } from './FormalQuoteSheet';
import { ESignatureDialog } from './ESignatureDialog';
import {
  loadClientSignature,
  removeClientSignature,
  saveClientSignature,
} from '../utils/clientSignatures';
import { getLocalTodayIso } from '../utils/operations';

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
    quoteExportAccess,
    selectedQuoteId,
    canViewQuoteContacts,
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

  const sellerExportLocked = Boolean(
    quoteExportAccess === 'seller' && quote && !canViewQuoteContacts(quote)
  );

  const [paperFormat, setPaperFormat] = useState<PdfPaperFormat>('a4');
  const [templateTierFilter, setTemplateTierFilter] = useState<
    'all' | 'free' | 'premium'
  >('all');
  const [selectedTemplateId, setSelectedTemplateId] = useState<QuoteTemplateId>(
    () => resolveQuoteTemplateId(vendor, quote ?? undefined)
  );
  const [clientRecipientName, setClientRecipientName] = useState(
    () => (sellerExportLocked ? '' : quote?.renterName ?? '')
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
  const [signatureDate, setSignatureDate] = useState(getLocalTodayIso);
  const [savedSignature, setSavedSignature] = useState<SavedClientSignature | null>(null);
  const [includeSavedSignature, setIncludeSavedSignature] = useState(false);
  const [isSignatureDialogOpen, setSignatureDialogOpen] = useState(false);
  const signatureTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (quote && !sellerExportLocked) {
      setClientRecipientName(quote.renterName);
      setSelectedTemplateId(resolveQuoteTemplateId(vendor, quote));
      setPaymentInstructions(
        quote.sellerQuote.paymentInstructions ?? buildVendorKycPaymentNote(vendor)
      );
      setSignatureDate(getLocalTodayIso());
      setIncludeSavedSignature(false);
    }
  }, [quote?.id, vendor, sellerExportLocked]);

  useEffect(() => {
    if (!quote || sellerExportLocked) {
      setSavedSignature(null);
      return;
    }
    setSavedSignature(
      loadClientSignature(clientRecipientName || quote.renterName, quote.renterEmail)
    );
  }, [clientRecipientName, quote?.renterEmail, quote?.renterName, sellerExportLocked]);

  const filteredTemplates = useMemo(() => {
    if (templateTierFilter === 'all') return QUOTE_TEMPLATES;
    return QUOTE_TEMPLATES.filter((t) => t.tier === templateTierFilter);
  }, [templateTierFilter]);

  if (!quote) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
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

  if (sellerExportLocked) {
    return (
      <div className="mx-auto max-w-[760px] px-6 py-16">
        <div className={`p-10 text-center ${AP_SURFACES.card}`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E3A5F]/12 text-[#1E3A5F] dark:bg-[#1E3A5F]/20 dark:text-[#A8CCF5]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-editorial text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
            RFQ contacts are still protected
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
            This quotation cannot be exported until the RFQ unlock payment has been
            verified by finance. No client name, email, phone, or saved signature is
            available in this view.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveView('seller_studio');
              setSellerTab('requests');
            }}
            className={`mt-6 rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnPrimary}`}
          >
            Return to RFQs
          </button>
        </div>
      </div>
    );
  }

  const isTemplateUnlocked = isQuoteTemplateUnlocked(
    selectedTemplateId,
    vendor?.planId
  );
  const activeTemplate = getQuoteTemplate(selectedTemplateId);
  const effectiveRecipientName =
    clientRecipientName.trim() || quote.renterName;
  const signatureDataUrl = includeSavedSignature
    ? savedSignature?.imageDataUrl
    : undefined;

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
      maskClientContacts: sellerExportLocked,
      clientCoverNote,
      paymentInstructions,
      signatureDataUrl,
      signatureDate,
      showSignatureBlock,
      showVendorNotes,
      showCatalogDiscounts,
    });
    showToast(`Saved ${filename}`);
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  const handleSaveSignature = (imageDataUrl: string) => {
    const signature = saveClientSignature(
      effectiveRecipientName,
      quote.renterEmail,
      imageDataUrl
    );
    if (!signature) {
      showToast('The signature could not be saved. Try again.');
      return;
    }
    setSavedSignature(signature);
    setIncludeSavedSignature(true);
    setSignatureDialogOpen(false);
    showToast('E-signature saved and added to the quotation');
  };

  const handleRemoveSignature = () => {
    removeClientSignature(effectiveRecipientName, quote.renterEmail);
    setSavedSignature(null);
    setIncludeSavedSignature(false);
    showToast('Saved e-signature removed');
  };

  const handleResetDefaults = () => {
    setSelectedTemplateId(resolveQuoteTemplateId(vendor, quote));
    setClientRecipientName(quote.renterName);
    setClientCoverNote(DEFAULT_COVER_NOTE);
    setPaymentInstructions(
      quote.sellerQuote.paymentInstructions ?? buildVendorKycPaymentNote(vendor)
    );
    setSignatureDate(getLocalTodayIso());
    setIncludeSavedSignature(false);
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
        className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-[#DCD3C6] dark:border-[#37332E] pb-4 text-xs text-[#635B50] dark:text-[#B3A89A]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('my_quotes')}
            className="inline-flex items-center gap-1.5 font-medium text-[#2E2A25] dark:text-[#DCD3C6] hover:text-[#1E3A5F] dark:hover:text-[#A8CCF5] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to My Quotes
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-[#191714] dark:text-[#F2EEE7]">
            PDF Export Studio · {quote.id}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {quoteRequests.length > 1 && (
            <label className="inline-flex items-center gap-2">
              <span className="hidden sm:inline text-[11px] font-medium text-[#635B50] dark:text-[#B3A89A]">
                Switch quote:
              </span>
              <select
                aria-label="Switch active quotation"
                value={quote.id}
                onChange={(e) => openQuoteExportPage(e.target.value)}
                className="rounded-lg border border-[#DCD3C6] dark:border-[#635B50] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2.5 py-1 text-xs font-medium text-[#2E2A25] dark:text-[#DCD3C6] focus:border-[#1E3A5F] focus:outline-none cursor-pointer"
              >
                {quoteRequests.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.id} · {q.eventContext.eventName}
                  </option>
                ))}
              </select>
            </label>
          )}
          <span className="hidden sm:inline rounded-md bg-[#F1EBE1] dark:bg-[#37332E] px-2 py-1 font-mono text-[11px] uppercase text-[#635B50] dark:text-[#C9BFB2]">
            {paperFormat === 'a4' ? 'A4 Metric' : 'US Letter'}
          </span>
        </div>
      </nav>

      {/* Page Heading */}
      <div className="no-print mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4B7BB0] dark:text-[#A8CCF5]">
            Print &amp; PDF Export Studio
          </p>
          <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
            Client-Facing Quotation · {quote.id}
          </h1>
          <p className="mt-1 text-sm text-[#635B50] dark:text-[#B3A89A]">
            Preview stationery templates, customize client cover notes and sections, and export with{' '}
            {vendor?.name ?? 'your supplier'} letterhead.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#DCD3C6] dark:border-[#635B50] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-2 text-xs font-medium text-[#635B50] dark:text-[#C9BFB2] hover:bg-[#EDE7DC] dark:hover:bg-[#37332E] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset defaults
        </button>
      </div>

      {/* 2-Column Export Studio */}
      <div className="print-only-container mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Configuration Sidebar */}
        <aside className="no-print lg:col-span-4">
          <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-5 space-y-5 ">
            {/* Visual Template Swatch Picker */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4B7BB0] dark:text-[#A8CCF5]">
                  Quotation Format
                </h2>
                <span className="text-[11px] font-medium text-[#635B50] dark:text-[#B3A89A]">
                  {activeTemplate.name}
                </span>
              </div>

              <div
                role="group"
                aria-label="Filter quotation formats"
                className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg border border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#37332E] p-0.5 text-[11px]"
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
                        ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
                        : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:hover:text-[#F2EEE7]'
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
                      className={`w-full rounded-sm border p-2.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1E3A5F] dark:border-[#EDF2F7] bg-[#EDF2F7]/60 dark:bg-[#162D4A]/30 ring-1 ring-[#1E3A5F]/20 dark:ring-[#EDF2F7]/30'
                          : 'border-[#DCD3C6] dark:border-[#37332E] bg-[#EDE7DC]/50 dark:bg-[#161412]/40 hover:border-[#C9BFB2] dark:hover:border-[#635B50]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-6 w-6 shrink-0 rounded border border-[#DCD3C6] bg-[#1E3A5F] dark:border-[#635B50]"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
                              {tpl.name}
                            </p>
                            <p className="truncate text-[10px] text-[#635B50] dark:text-[#B3A89A]">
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
                            <span className="rounded bg-[#EDF2F7] dark:bg-[#101F33]/50 px-1.5 py-0.5 text-[10px] font-medium text-[#162D4A] dark:text-[#A8CCF5]">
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
                <div className="mt-3 rounded-sm border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs space-y-2">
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
                      className={`block w-full rounded-xl px-3 py-2 text-center text-[11px] ${AP_SURFACES.btnPrimary}`}
                    >
                      Upgrade Plan in Seller Studio
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Page Format */}
            <div className="border-t border-[#DCD3C6] dark:border-[#37332E] pt-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4B7BB0] dark:text-[#A8CCF5]">
                Page Format
              </h2>
              <div
                role="group"
                aria-label="PDF paper size"
                className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg border border-[#DCD3C6] dark:border-[#635B50] bg-[#F1EBE1] dark:bg-[#37332E] p-1"
              >
                <button
                  type="button"
                  aria-pressed={paperFormat === 'letter'}
                  onClick={() => setPaperFormat('letter')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paperFormat === 'letter'
                      ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
                      : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:hover:text-[#F2EEE7]'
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
                      ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
                      : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:hover:text-[#F2EEE7]'
                  }`}
                >
                  A4 Metric
                </button>
              </div>
            </div>

            {/* Client Presentation & Quick Presets */}
            <div className="space-y-3 border-t border-[#DCD3C6] dark:border-[#37332E] pt-4">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4B7BB0] dark:text-[#A8CCF5]">
                Client Presentation
              </h2>

              <label className="block">
                <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
                  Prepared For (Client / Recipient)
                </span>
                <input
                  type="text"
                  value={clientRecipientName}
                  onChange={(e) => setClientRecipientName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#37332E] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:bg-[#FAF7F2] dark:focus:bg-[#1C1A18] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
                    Signature printed name
                  </span>
                  <input
                    type="text"
                    readOnly
                    value={effectiveRecipientName}
                    aria-describedby="signature-name-hint"
                    className="mt-1 h-11 w-full border border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#2A2723] px-3 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
                  />
                  <span
                    id="signature-name-hint"
                    className="mt-1 block text-[10px] leading-relaxed text-[#635B50] dark:text-[#B3A89A]"
                  >
                    Filled from the client who requested this quote.
                  </span>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
                    Signature date
                  </span>
                  <input
                    type="date"
                    value={signatureDate}
                    onChange={(e) => setSignatureDate(e.target.value)}
                    aria-describedby="signature-date-hint"
                    className="mt-1 h-11 w-full border border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#2A2723] px-3 font-mono text-xs text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
                  />
                  <span
                    id="signature-date-hint"
                    className="mt-1 block text-[10px] leading-relaxed text-[#635B50] dark:text-[#B3A89A]"
                  >
                    Prefilled with today's date.
                  </span>
                </label>
              </div>

              <div className="border-t border-[#DCD3C6] dark:border-[#37332E] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
                    Client e-signature
                  </span>
                  {savedSignature && (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#1E3A5F] dark:text-[#A8CCF5]">
                      Saved
                    </span>
                  )}
                </div>
                {savedSignature && (
                  <div className="mt-2 flex items-center gap-3 border border-[#DCD3C6] dark:border-[#635B50] bg-[#FAF7F2] p-2 dark:bg-[#1C1A18]">
                    <img
                      src={savedSignature.imageDataUrl}
                      alt={`Saved e-signature for ${savedSignature.clientName || effectiveRecipientName}`}
                      className="h-10 max-w-[10rem] object-contain object-left"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium text-[#191714] dark:text-[#F2EEE7]">
                        {savedSignature.clientName || effectiveRecipientName}
                      </p>
                      <p className="text-[10px] text-[#635B50] dark:text-[#B3A89A]">
                        Ready to add in one click
                      </p>
                    </div>
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      signatureTriggerRef.current = event.currentTarget;
                      if (!savedSignature) {
                        setSignatureDialogOpen(true);
                        return;
                      }
                      setIncludeSavedSignature((current) => !current);
                    }}
                    className="inline-flex h-11 items-center gap-1.5 bg-[#1E3A5F] px-3 text-[11px] font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    {savedSignature
                      ? includeSavedSignature
                        ? 'Remove from quotation'
                        : 'Add e-signature'
                      : 'Create e-signature'}
                  </button>
                  {savedSignature && (
                    <>
                      <button
                        type="button"
                        onClick={(event) => {
                          signatureTriggerRef.current = event.currentTarget;
                          setSignatureDialogOpen(true);
                        }}
                        className="h-11 border border-[#DCD3C6] dark:border-[#635B50] px-3 text-[11px] font-medium text-[#4A443C] dark:text-[#DCD3C6] hover:bg-[#EDE7DC] dark:hover:bg-[#37332E] cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveSignature}
                        aria-label="Delete saved e-signature"
                        className="flex h-11 w-11 items-center justify-center border border-[#DCD3C6] dark:border-[#635B50] text-[#635B50] dark:text-[#DCD3C6] hover:bg-[#EDE7DC] dark:hover:bg-[#37332E] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
                {!showSignatureBlock && (
                  <p className="mt-2 text-[10px] text-[#635B50] dark:text-[#B3A89A]">
                    Enable the signature block below to place the signature on the quotation.
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">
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
                            ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                            : 'border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#37332E] text-[#635B50] dark:text-[#C9BFB2] hover:border-[#C9BFB2] dark:hover:border-[#4A443C]'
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
                  aria-label="Client-facing cover note"
                  value={clientCoverNote}
                  onChange={(e) => setClientCoverNote(e.target.value)}
                  placeholder="Optional introductory message for your client..."
                  className="mt-2 w-full rounded-lg border border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#37332E] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:bg-[#FAF7F2] dark:focus:bg-[#1C1A18] focus:outline-none"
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
                            ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                            : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#1E3A5F]/40'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  rows={2}
                  aria-label="Payment instructions"
                  value={paymentInstructions}
                  onChange={(e) => setPaymentInstructions(e.target.value)}
                  placeholder="Optional payment & remittance instructions..."
                  className="mt-2 w-full rounded-lg border border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#37332E] px-3 py-2 text-xs leading-relaxed text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:bg-[#FAF7F2] dark:focus:bg-[#1C1A18] focus:outline-none"
                />
              </div>
            </div>

            {/* Document Sections */}
            <div className="space-y-2.5 border-t border-[#DCD3C6] dark:border-[#37332E] pt-4 text-xs">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4B7BB0] dark:text-[#A8CCF5]">
                Document Sections
              </h2>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-[#2E2A25] dark:text-[#DCD3C6]">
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
                <span className="text-[#2E2A25] dark:text-[#DCD3C6]">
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
                <span className="text-[#2E2A25] dark:text-[#DCD3C6]">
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
            <div className="space-y-2.5 border-t border-[#DCD3C6] dark:border-[#37332E] pt-5">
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
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#DCD3C6] dark:border-[#635B50] bg-[#EDE7DC] dark:bg-[#37332E] px-4 py-2.5 text-xs font-medium text-[#2E2A25] dark:text-[#DCD3C6] transition-colors hover:bg-[#F1EBE1] dark:hover:bg-[#635B50] cursor-pointer"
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
            maskClientContacts={sellerExportLocked}
            clientCoverNote={clientCoverNote}
            paymentInstructions={paymentInstructions}
            signatureDataUrl={signatureDataUrl}
            signatureDate={signatureDate}
            showSignatureBlock={showSignatureBlock}
            showVendorNotes={showVendorNotes}
            showCatalogDiscounts={showCatalogDiscounts}
          />
        </div>
      </div>

      <ESignatureDialog
        isOpen={isSignatureDialogOpen}
        onClose={() => setSignatureDialogOpen(false)}
        clientName={effectiveRecipientName}
        onSave={handleSaveSignature}
        returnFocusRef={signatureTriggerRef}
      />
    </div>
  );
};
