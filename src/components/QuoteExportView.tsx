import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Lock, Printer } from 'lucide-react';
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

export const QuoteExportView: React.FC = () => {
  const {
    quoteRequests,
    vendors,
    exportingQuoteId,
    selectedQuoteId,
    setActiveView,
    setSellerTab,
    setActiveVendorId,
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
  const [selectedTemplateId, setSelectedTemplateId] = useState<QuoteTemplateId>(() =>
    resolveQuoteTemplateId(vendor, quote ?? undefined)
  );
  const [clientRecipientName, setClientRecipientName] = useState(
    () => quote?.renterName ?? ''
  );
  const [clientCoverNote, setClientCoverNote] = useState(
    'Prepared for your review. Please confirm quantities and venue access notes prior to the quote expiration date.'
  );
  const [showSignatureBlock, setShowSignatureBlock] = useState(true);
  const [showVendorNotes, setShowVendorNotes] = useState(true);
  const [showCatalogDiscounts, setShowCatalogDiscounts] = useState(true);

  useEffect(() => {
    if (quote) {
      setClientRecipientName(quote.renterName);
      setSelectedTemplateId(resolveQuoteTemplateId(vendor, quote));
    }
  }, [quote?.id, vendor]);

  if (!quote) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#1C1917]">
          Quotation not found
        </h1>
        <button
          type="button"
          onClick={() => setActiveView('my_quotes')}
          className="mt-5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white cursor-pointer"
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

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="no-print flex items-center justify-between gap-4 border-b border-[#E4DDD3] pb-4 text-xs text-[#6B645C]"
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setActiveView('my_quotes')}
            className="inline-flex items-center gap-1.5 font-medium text-[#1C1917] hover:text-[#1C4532] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to My Quotes
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[#1C1917]">PDF Export Studio · {quote.id}</span>
        </div>

        <span className="hidden sm:inline font-mono text-[11px] uppercase">
          {paperFormat === 'a4' ? 'A4 Metric' : 'US Letter'}
        </span>
      </nav>

      {/* Page Heading */}
      <div className="no-print mt-7">
        <p className="text-xs font-medium tracking-wide text-[#9A7B4F]">
          Print & PDF Export Studio
        </p>
        <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#1C1917]">
          Client-Facing Quotation Document · {quote.id}
        </h1>
        <p className="mt-1 text-sm text-[#6B645C]">
          Customize presentation notes, toggle optional document sections, and export
          with your supplier storefront letterhead.
        </p>
      </div>

      {/* 2-Column Export Studio */}
      <div className="print-only-container mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Configuration Sidebar */}
        <aside className="no-print lg:col-span-4">
          <div className="rounded-lg border border-[#E4DDD3] bg-white p-6 space-y-5">
            <div>
              <h2 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                Quotation Format
              </h2>
              <select
                aria-label="Quotation format"
                value={selectedTemplateId}
                onChange={(e) =>
                  setSelectedTemplateId(e.target.value as QuoteTemplateId)
                }
                className="mt-2 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              >
                <optgroup label="Free Formats (3)">
                  {QUOTE_TEMPLATES.filter((t) => t.tier === 'free').map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} — Free
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Premium Formats · Growth & Enterprise (7)">
                  {QUOTE_TEMPLATES.filter((t) => t.tier === 'premium').map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}{' '}
                      {isQuoteTemplateUnlocked(t.id, vendor?.planId)
                        ? '— Unlocked'
                        : '— Locked (Growth/Enterprise)'}
                    </option>
                  ))}
                </optgroup>
              </select>

              {!isTemplateUnlocked && (
                <div className="mt-2.5 rounded-md border border-[#9A7B4F]/40 bg-[#FAF8F5] p-3 text-xs space-y-2">
                  <p className="inline-flex items-center gap-1 font-medium text-[#9A7B4F]">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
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
                      className="block w-full rounded bg-[#1C4532] px-3 py-1.5 text-center text-[11px] font-medium text-white hover:bg-[#153526] cursor-pointer"
                    >
                      Upgrade Plan in Seller Studio
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-[#F2EFE9] pt-4">
              <h2 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                Page Format
              </h2>
              <div
                role="group"
                aria-label="PDF paper size"
                className="mt-2 grid grid-cols-2 gap-1.5 rounded-md bg-[#F2EFE9] p-1"
              >
                <button
                  type="button"
                  aria-pressed={paperFormat === 'letter'}
                  onClick={() => setPaperFormat('letter')}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paperFormat === 'letter'
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#6B645C] hover:text-[#1C1917]'
                  }`}
                >
                  US Letter
                </button>
                <button
                  type="button"
                  aria-pressed={paperFormat === 'a4'}
                  onClick={() => setPaperFormat('a4')}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    paperFormat === 'a4'
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#6B645C] hover:text-[#1C1917]'
                  }`}
                >
                  A4 Metric
                </button>
              </div>
            </div>

            <div className="space-y-3 border-t border-[#F2EFE9] pt-4">
              <h2 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                Client Presentation
              </h2>

              <label className="block">
                <span className="text-xs text-[#6B645C]">
                  Prepared For (Client / Recipient)
                </span>
                <input
                  type="text"
                  value={clientRecipientName}
                  onChange={(e) => setClientRecipientName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs text-[#6B645C]">
                  Client-Facing Cover Note (optional)
                </span>
                <textarea
                  rows={3}
                  value={clientCoverNote}
                  onChange={(e) => setClientCoverNote(e.target.value)}
                  placeholder="Optional introductory message for your client..."
                  className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-xs leading-relaxed text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
                />
              </label>
            </div>

            <div className="space-y-2.5 border-t border-[#F2EFE9] pt-4 text-xs">
              <h2 className="text-xs font-semibold tracking-wide text-[#9A7B4F]">
                Document Sections
              </h2>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-[#1C1917]">Include Client Signature Block</span>
                <input
                  type="checkbox"
                  checked={showSignatureBlock}
                  onChange={(e) => setShowSignatureBlock(e.target.checked)}
                  className="h-4 w-4 accent-[#1C4532] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-[#1C1917]">Include Vendor Notes</span>
                <input
                  type="checkbox"
                  checked={showVendorNotes}
                  onChange={(e) => setShowVendorNotes(e.target.checked)}
                  className="h-4 w-4 accent-[#1C4532] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                <span className="text-[#1C1917]">Show Catalog Rate Savings</span>
                <input
                  type="checkbox"
                  checked={showCatalogDiscounts}
                  onChange={(e) => setShowCatalogDiscounts(e.target.checked)}
                  className="h-4 w-4 accent-[#1C4532] cursor-pointer"
                />
              </label>
            </div>

            <div className="space-y-2.5 border-t border-[#E4DDD3] pt-5">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#1C4532] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#153526] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download PDF Document
              </button>

              <button
                type="button"
                onClick={handleBrowserPrint}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-4 py-2.5 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1C1917] cursor-pointer"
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
