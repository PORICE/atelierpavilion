import React from 'react';
import {
  QuoteLineItem,
  QuoteRequest,
  QuoteTemplateId,
  SellerQuoteDetails,
  Vendor,
} from '../types/rental';
import {
  calculateSellerQuoteTotals,
  canRevealSupplierContacts,
  formatCurrency,
  formatDateShort,
} from '../utils/pricing';
import {
  getQuoteTemplate,
  resolveQuoteTemplateId,
} from '../utils/quoteTemplates';
import { ShopBrandMark } from './ShopBrandMark';

interface FormalQuoteSheetProps {
  quote: QuoteRequest;
  vendor?: Vendor;
  overrideLineItems?: QuoteLineItem[];
  overrideSellerQuote?: SellerQuoteDetails;
  overrideTemplateId?: QuoteTemplateId;
  compact?: boolean;
  clientRecipientName?: string;
  clientCoverNote?: string;
  showSignatureBlock?: boolean;
  showVendorNotes?: boolean;
  showCatalogDiscounts?: boolean;
}

const STATUS_DISPLAY: Record<QuoteRequest['status'], string> = {
  estimate_requested: 'Baseline Estimate Requested',
  quote_ready: 'Final Quotation Issued',
  revision_requested: 'Revision Requested',
  accepted: 'Confirmed & Reserved',
  declined: 'Declined',
};

export const FormalQuoteSheet: React.FC<FormalQuoteSheetProps> = ({
  quote,
  vendor,
  overrideLineItems,
  overrideSellerQuote,
  overrideTemplateId,
  compact = false,
  clientRecipientName,
  clientCoverNote,
  showSignatureBlock = false,
  showVendorNotes = true,
  showCatalogDiscounts = true,
}) => {
  const lineItems = overrideLineItems ?? quote.lineItems;
  const sellerQuote = overrideSellerQuote ?? quote.sellerQuote;
  const effectiveTemplateId = resolveQuoteTemplateId(
    vendor,
    { ...quote, sellerQuote },
    overrideTemplateId
  );
  const template = getQuoteTemplate(effectiveTemplateId);
  const { palette, layoutVariant, displayFont, bodyFont } = template;

  const totals = calculateSellerQuoteTotals(lineItems, sellerQuote);
  const statusLabel = STATUS_DISPLAY[quote.status];
  const displayRecipient = clientRecipientName?.trim() || quote.renterName;
  const revealVendorContacts = canRevealSupplierContacts(quote.status);
  const revealRenterContacts = quote.isUnlockedBySeller !== false;

  const vendorContactLine = vendor
    ? revealVendorContacts
      ? `${vendor.city} · ${vendor.contactEmail} · ${vendor.phone}`
      : `${vendor.city} · Contacts shared via Ata upon booking confirmation`
    : 'Atelier Pavilion Event Marketplace';

  const padClass = compact ? 'p-5 md:p-6' : 'p-7 md:p-10';

  const renderLetterhead = () => {
    if (layoutVariant === 'banner' || layoutVariant === 'editorial_frame') {
      return (
        <header
          className={compact ? 'px-5 py-5' : 'px-7 py-6 md:px-10 md:py-8'}
          style={{
            backgroundColor: palette.headerBg,
            color: palette.headerText,
            borderBottom:
              layoutVariant === 'editorial_frame'
                ? `3px double ${palette.secondary}`
                : `1px solid ${palette.border}`,
          }}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <ShopBrandMark
                vendorName={vendor?.name}
                logoDataUrl={vendor?.logoDataUrl}
                template={template}
                size={compact ? 'sm' : 'md'}
              />
              <div>
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: palette.secondary }}
                >
                  Commercial Rental Quotation
                </p>
                <h3
                  className="mt-0.5 text-2xl font-semibold leading-tight md:text-[26px]"
                  style={{ fontFamily: displayFont, color: palette.headerText }}
                >
                  {vendor?.name ?? 'Rental Vendor'}
                </h3>
                <p
                  className="mt-1 text-xs"
                  style={{ color: palette.headerSubtext }}
                >
                  {vendorContactLine}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p
                className="font-mono text-sm font-semibold tabular-nums"
                style={{ color: palette.headerText }}
              >
                {quote.id}
              </p>
              <p
                className="mt-1 text-xs font-semibold"
                style={{ color: palette.secondary }}
              >
                {statusLabel}
              </p>
              <p
                className="mt-1 text-xs tabular-nums"
                style={{ color: palette.headerSubtext }}
              >
                Valid until {formatDateShort(sellerQuote.validUntil)}
              </p>
            </div>
          </div>
        </header>
      );
    }

    if (layoutVariant === 'centered') {
      return (
        <header
          className={`${compact ? 'px-5 py-6' : 'px-7 py-7 md:px-10 md:py-8'} text-center`}
          style={{
            backgroundColor: palette.headerBg,
            color: palette.headerText,
            borderBottom: `3px double ${palette.secondary}`,
          }}
        >
          <div className="flex flex-col items-center">
            <ShopBrandMark
              vendorName={vendor?.name}
              logoDataUrl={vendor?.logoDataUrl}
              template={template}
              size={compact ? 'md' : 'lg'}
            />
            <p
              className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em]"
              style={{ color: palette.secondary }}
            >
              Commercial Rental Quotation
            </p>
            <h3
              className="mt-1 text-3xl font-semibold leading-tight"
              style={{ fontFamily: displayFont, color: palette.headerText }}
            >
              {vendor?.name ?? 'Rental Vendor'}
            </h3>
            <p
              className="mt-1 text-xs"
              style={{ color: palette.headerSubtext }}
            >
              {vendorContactLine}
            </p>

            <div
              className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t pt-3 text-xs tabular-nums"
              style={{
                borderColor: `${palette.secondary}45`,
                color: palette.headerSubtext,
              }}
            >
              <span className="font-mono font-semibold" style={{ color: palette.headerText }}>
                {quote.id}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold" style={{ color: palette.secondary }}>
                {statusLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>Valid until {formatDateShort(sellerQuote.validUntil)}</span>
            </div>
          </div>
        </header>
      );
    }

    if (layoutVariant === 'split_rail') {
      return (
        <header
          className={compact ? 'px-5 py-5' : 'px-7 py-6 md:px-10 md:py-7'}
          style={{
            backgroundColor: palette.headerBg,
            borderTop: `4px solid ${palette.primary}`,
            borderBottom: `1px solid ${palette.border}`,
          }}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <ShopBrandMark
                vendorName={vendor?.name}
                logoDataUrl={vendor?.logoDataUrl}
                template={template}
                size={compact ? 'sm' : 'md'}
              />
              <div>
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: palette.secondary }}
                >
                  Equipment Rental Proposal
                </p>
                <h3
                  className="mt-0.5 text-xl font-bold tracking-tight md:text-2xl"
                  style={{ fontFamily: displayFont, color: palette.headerText }}
                >
                  {vendor?.name ?? 'Rental Vendor'}
                </h3>
                <p className="mt-0.5 text-xs" style={{ color: palette.headerSubtext }}>
                  {vendorContactLine}
                </p>
              </div>
            </div>

            <div
              className="grid grid-cols-3 gap-4 rounded-md border px-4 py-2.5 text-left sm:text-right"
              style={{
                backgroundColor: palette.pageBg,
                borderColor: palette.border,
              }}
            >
              <div>
                <p className="text-[10px] uppercase tracking-wider" style={{ color: palette.muted }}>
                  Quote ID
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums" style={{ color: palette.ink }}>
                  {quote.id}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider" style={{ color: palette.muted }}>
                  Status
                </p>
                <p className="mt-0.5 text-xs font-semibold" style={{ color: palette.primary }}>
                  {quote.status === 'accepted' ? 'Confirmed' : quote.status === 'quote_ready' ? 'Issued' : 'Draft'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider" style={{ color: palette.muted }}>
                  Valid Until
                </p>
                <p className="mt-0.5 font-mono text-xs font-medium tabular-nums" style={{ color: palette.ink }}>
                  {formatDateShort(sellerQuote.validUntil)}
                </p>
              </div>
            </div>
          </div>
        </header>
      );
    }

    // Classic Stationery Variant
    return (
      <header
        className={compact ? 'px-5 py-5' : 'px-7 py-6 md:px-10 md:py-8'}
        style={{
          backgroundColor: palette.headerBg,
          borderTop: `3px solid ${palette.primary}`,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <ShopBrandMark
              vendorName={vendor?.name}
              logoDataUrl={vendor?.logoDataUrl}
              template={template}
              size={compact ? 'sm' : 'md'}
            />
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-[0.12em]"
                style={{ color: palette.secondary }}
              >
                Commercial Rental Quotation
              </p>
              <h3
                className="mt-1 text-2xl font-semibold leading-tight md:text-[28px]"
                style={{ fontFamily: displayFont, color: palette.headerText }}
              >
                {vendor?.name ?? 'Rental Vendor'}
              </h3>
              <p className="mt-1 text-xs" style={{ color: palette.headerSubtext }}>
                {vendorContactLine}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p
              className="font-mono text-sm font-semibold tabular-nums"
              style={{ color: palette.ink }}
            >
              {quote.id}
            </p>
            <p
              className="mt-1 text-xs font-semibold"
              style={{ color: palette.primary }}
            >
              {statusLabel}
            </p>
            <p
              className="mt-1 text-xs tabular-nums"
              style={{ color: palette.muted }}
            >
              Valid until {formatDateShort(sellerQuote.validUntil)}
            </p>
          </div>
        </div>
      </header>
    );
  };

  return (
    <article
      className="print-sheet overflow-hidden rounded-lg border shadow-xs"
      style={{
        backgroundColor: palette.pageBg,
        borderColor:
          layoutVariant === 'editorial_frame' ? palette.secondary : palette.border,
        color: palette.ink,
        fontFamily: bodyFont,
      }}
    >
      {renderLetterhead()}

      <div className={padClass}>
        {/* Client & Event Grid */}
        <div
          className="grid grid-cols-1 gap-5 rounded-md border p-4 sm:grid-cols-2"
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
          }}
        >
          <div>
            <p
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: palette.secondary }}
            >
              Prepared For
            </p>
            <p
              className="mt-1 text-sm font-semibold"
              style={{ color: palette.ink }}
            >
              {displayRecipient}
            </p>
            <p className="mt-0.5 text-xs" style={{ color: palette.muted }}>
              {revealRenterContacts
                ? `${quote.renterEmail} · ${quote.renterPhone}`
                : 'Planner contacts protected until RFQ unlock'}
            </p>
          </div>

          <div>
            <p
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: palette.secondary }}
            >
              Event & Delivery Venue
            </p>
            <p
              className="mt-1 text-sm font-semibold"
              style={{ color: palette.ink }}
            >
              {quote.eventContext.eventName}
            </p>
            <p className="mt-0.5 text-xs tabular-nums" style={{ color: palette.muted }}>
              {formatDateShort(quote.eventContext.startDate)} –{' '}
              {formatDateShort(quote.eventContext.endDate)} ·{' '}
              {quote.eventContext.guestCount} guests
            </p>
            <p className="mt-0.5 text-xs" style={{ color: palette.muted }}>
              {quote.eventContext.venueAddress}
            </p>
          </div>
        </div>

        {clientCoverNote?.trim() && (
          <div
            className="mt-5 rounded-md border px-4 py-3 text-xs leading-relaxed"
            style={{
              backgroundColor: palette.surfaceBg,
              borderColor: palette.border,
              color: palette.ink,
            }}
          >
            {clientCoverNote.trim()}
          </div>
        )}

        {/* Line Items Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr
                style={{
                  backgroundColor: palette.surfaceBg,
                  borderTop: `1px solid ${palette.border}`,
                  borderBottom: `1px solid ${palette.border}`,
                  color: palette.muted,
                }}
              >
                <th className="py-2.5 pl-3 pr-4 text-xs font-semibold uppercase tracking-wider">
                  Item
                </th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold uppercase tracking-wider">
                  Qty
                </th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold uppercase tracking-wider">
                  Days
                </th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold uppercase tracking-wider">
                  Unit Rate
                </th>
                <th className="py-2.5 px-3 text-right text-xs font-semibold uppercase tracking-wider">
                  Discount
                </th>
                <th className="py-2.5 pl-3 pr-3 text-right text-xs font-semibold uppercase tracking-wider">
                  Line Total
                </th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((item, idx) => {
                const gross = item.quotedRate * item.quantity * item.days;
                const net = Math.max(0, gross - item.discountAmount);
                const rowBg =
                  idx % 2 === 1 && layoutVariant !== 'classic'
                    ? `${palette.surfaceBg}80`
                    : 'transparent';
                return (
                  <tr
                    key={item.productId}
                    className="align-top"
                    style={{
                      backgroundColor: rowBg,
                      borderBottom: `1px solid ${palette.border}`,
                    }}
                  >
                    <td className="py-3 pl-3 pr-4">
                      <p className="font-semibold" style={{ color: palette.ink }}>
                        {item.productName}
                      </p>
                      <p className="text-xs" style={{ color: palette.muted }}>
                        {item.category}
                        {showCatalogDiscounts && item.quotedRate !== item.catalogRate && (
                          <>
                            {' '}
                            · Catalog rate{' '}
                            <span className="line-through font-mono tabular-nums">
                              {formatCurrency(item.catalogRate)}
                            </span>
                          </>
                        )}
                      </p>
                    </td>
                    <td
                      className="py-3 px-3 text-right font-mono text-xs tabular-nums"
                      style={{ color: palette.ink }}
                    >
                      {item.quantity}
                    </td>
                    <td
                      className="py-3 px-3 text-right font-mono text-xs tabular-nums"
                      style={{ color: palette.ink }}
                    >
                      {item.days}
                    </td>
                    <td
                      className="py-3 px-3 text-right font-mono text-xs tabular-nums"
                      style={{ color: palette.ink }}
                    >
                      {formatCurrency(item.quotedRate)}
                    </td>
                    <td
                      className="py-3 px-3 text-right font-mono text-xs tabular-nums"
                      style={{ color: palette.muted }}
                    >
                      {item.discountAmount > 0
                        ? `-${formatCurrency(item.discountAmount)}`
                        : '—'}
                    </td>
                    <td
                      className="py-3 pl-3 pr-3 text-right font-mono text-xs font-semibold tabular-nums"
                      style={{ color: palette.ink }}
                    >
                      {formatCurrency(net)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Financial Totals & Terms */}
        <div className="mt-6 flex flex-col gap-6 md:flex-row md:justify-between">
          <div className="max-w-md space-y-3 text-xs" style={{ color: palette.muted }}>
            {showVendorNotes && sellerQuote.sellerNotes && (
              <div>
                <p className="font-semibold" style={{ color: palette.ink }}>
                  Vendor Notes
                </p>
                <p className="mt-1 leading-relaxed">{sellerQuote.sellerNotes}</p>
              </div>
            )}
            <div>
              <p className="font-semibold" style={{ color: palette.ink }}>
                Terms & Deposit
              </p>
              <p className="mt-1 leading-relaxed">{sellerQuote.termsText}</p>
            </div>
          </div>

          <div className="w-full max-w-xs space-y-2 text-xs">
            <div className="flex justify-between" style={{ color: palette.muted }}>
              <span>Equipment Subtotal</span>
              <span className="font-mono tabular-nums" style={{ color: palette.ink }}>
                {formatCurrency(totals.itemsNet)}
              </span>
            </div>
            <div className="flex justify-between" style={{ color: palette.muted }}>
              <span>Ata Service Charge ({totals.ataServiceRate}%)</span>
              <span className="font-mono tabular-nums" style={{ color: palette.ink }}>
                {formatCurrency(totals.ataServiceFee)}
              </span>
            </div>
            <div className="flex justify-between" style={{ color: palette.muted }}>
              <span>Delivery & Pickup</span>
              <span className="font-mono tabular-nums" style={{ color: palette.ink }}>
                {formatCurrency(sellerQuote.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between" style={{ color: palette.muted }}>
              <span>Setup & Teardown Labor</span>
              <span className="font-mono tabular-nums" style={{ color: palette.ink }}>
                {formatCurrency(sellerQuote.setupLaborFee)}
              </span>
            </div>
            <div className="flex justify-between" style={{ color: palette.muted }}>
              <span>Damage Waiver ({sellerQuote.damageWaiverRate}%)</span>
              <span className="font-mono tabular-nums" style={{ color: palette.ink }}>
                {formatCurrency(totals.damageWaiverAmount)}
              </span>
            </div>
            {totals.extraDiscount > 0 && (
              <div className="flex justify-between font-medium" style={{ color: palette.primary }}>
                <span>Package Courtesy Discount</span>
                <span className="font-mono tabular-nums">
                  -{formatCurrency(totals.extraDiscount)}
                </span>
              </div>
            )}
            <div className="flex justify-between" style={{ color: palette.muted }}>
              <span>VAT ({sellerQuote.taxRate}%)</span>
              <span className="font-mono tabular-nums" style={{ color: palette.ink }}>
                {formatCurrency(totals.taxAmount)}
              </span>
            </div>

            <div
              className="mt-2 flex items-center justify-between rounded-md px-3.5 py-2.5 text-sm font-semibold"
              style={{
                backgroundColor: palette.totalBandBg,
                color: palette.totalBandText,
                border:
                  palette.totalBandBg === palette.surfaceBg
                    ? `1px solid ${palette.border}`
                    : 'none',
              }}
            >
              <span>Final Quoted Total</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(totals.finalTotal)}
              </span>
            </div>

            <div className="flex justify-between pt-1" style={{ color: palette.muted }}>
              <span>Refundable Security Deposit</span>
              <span className="font-mono tabular-nums" style={{ color: palette.ink }}>
                {formatCurrency(totals.depositDue)}
              </span>
            </div>
          </div>
        </div>

        {showSignatureBlock && (
          <div
            className="mt-7 border-t pt-6"
            style={{ borderColor: palette.border }}
          >
            <p
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: palette.secondary }}
            >
              Client Acceptance & Inventory Reservation
            </p>
            <p className="mt-1 text-xs" style={{ color: palette.muted }}>
              By signing below, client approves the itemized rental schedule, logistics
              fees, and deposit terms above.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <div
                  className="border-b pb-1"
                  style={{ borderColor: palette.ink }}
                />
                <p className="mt-1.5 text-[11px]" style={{ color: palette.muted }}>
                  Client Authorized Signature
                </p>
              </div>
              <div className="sm:col-span-4">
                <div
                  className="border-b pb-1"
                  style={{ borderColor: palette.ink }}
                />
                <p className="mt-1.5 text-[11px]" style={{ color: palette.muted }}>
                  Printed Name
                </p>
              </div>
              <div className="sm:col-span-3">
                <div
                  className="border-b pb-1"
                  style={{ borderColor: palette.ink }}
                />
                <p className="mt-1.5 text-[11px]" style={{ color: palette.muted }}>
                  Date
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
