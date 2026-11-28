import { jsPDF } from 'jspdf';
import { QuoteRequest, QuoteTemplateId, Vendor } from '../types/rental';
import {
  calculateSellerQuoteTotals,
  canRevealSupplierContacts,
  formatCurrency,
  formatDateShort,
} from './pricing';
import {
  getQuoteTemplate,
  getVendorInitials,
  hexToRgb,
  resolveQuoteTemplateId,
} from './quoteTemplates';

export type PdfPaperFormat = 'letter' | 'a4';

export interface QuotePdfOptions {
  paperFormat: PdfPaperFormat;
  templateId?: QuoteTemplateId;
  clientRecipientName?: string;
  clientCoverNote?: string;
  showSignatureBlock: boolean;
  showVendorNotes: boolean;
  showCatalogDiscounts: boolean;
}

const STATUS_TEXT: Record<QuoteRequest['status'], string> = {
  estimate_requested: 'Baseline Estimate Requested',
  quote_ready: 'Final Quotation Issued',
  revision_requested: 'Revision Requested',
  accepted: 'Confirmed & Reserved',
  declined: 'Declined',
};

function sanitizeFilename(input: string): string {
  return input
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

export function downloadQuotePdf(
  quote: QuoteRequest,
  vendor: Vendor | undefined,
  options: QuotePdfOptions
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: options.paperFormat,
  });

  const templateId = resolveQuoteTemplateId(vendor, quote, options.templateId);
  const template = getQuoteTemplate(templateId);
  const { palette, layoutVariant, pdfHeadingFont, pdfBodyFont } = template;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 42;
  const contentWidth = pageWidth - marginX * 2;
  const totals = calculateSellerQuoteTotals(quote.lineItems, quote.sellerQuote);

  const ink = hexToRgb(palette.ink);
  const muted = hexToRgb(palette.muted);
  const primary = hexToRgb(palette.primary);
  const secondary = hexToRgb(palette.secondary);
  const hairline = hexToRgb(palette.border);
  const surfaceBg = hexToRgb(palette.surfaceBg);
  const headerBg = hexToRgb(palette.headerBg);
  const headerText = hexToRgb(palette.headerText);
  const headerSubtext = hexToRgb(palette.headerSubtext);
  const crestBg = hexToRgb(palette.crestBg);
  const crestText = hexToRgb(palette.crestText);
  const crestBorder = hexToRgb(palette.crestBorder);
  const totalBandBg = hexToRgb(palette.totalBandBg);
  const totalBandText = hexToRgb(palette.totalBandText);

  const revealVendorContacts = canRevealSupplierContacts(quote.status);
  const vendorLine = vendor
    ? revealVendorContacts
      ? `${vendor.city}  |  ${vendor.contactEmail}  |  ${vendor.phone}`
      : `${vendor.city}  |  Contacts shared via Ata on booking confirmation`
    : 'Atelier Pavilion Event Marketplace';

  const drawBrandMark = (x: number, topY: number, boxSize: number) => {
    const isCircle =
      layoutVariant === 'centered' || layoutVariant === 'editorial_frame';

    if (vendor?.logoDataUrl) {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...crestBorder);
      doc.setLineWidth(0.8);
      doc.roundedRect(x, topY, boxSize, boxSize, 4, 4, 'FD');

      try {
        const props = doc.getImageProperties(vendor.logoDataUrl);
        const pad = 4;
        const innerMax = boxSize - pad * 2;
        const ratio =
          props.width > 0 && props.height > 0 ? props.width / props.height : 1;
        let drawW = innerMax;
        let drawH = innerMax;
        if (ratio >= 1) {
          drawH = innerMax / ratio;
        } else {
          drawW = innerMax * ratio;
        }
        const imgFormat = vendor.logoDataUrl.startsWith('data:image/jpeg')
          ? 'JPEG'
          : 'PNG';
        doc.addImage(
          vendor.logoDataUrl,
          imgFormat,
          x + (boxSize - drawW) / 2,
          topY + (boxSize - drawH) / 2,
          drawW,
          drawH
        );
        return;
      } catch {
        // Fall through to monogram crest if image fails
      }
    }

    const initials = getVendorInitials(vendor?.name);
    doc.setFillColor(...crestBg);
    doc.setDrawColor(...crestBorder);
    doc.setLineWidth(1.1);
    if (isCircle) {
      const r = boxSize / 2;
      doc.circle(x + r, topY + r, r, 'FD');
      doc.setLineWidth(0.5);
      doc.circle(x + r, topY + r, r - 3, 'S');
    } else {
      doc.roundedRect(x, topY, boxSize, boxSize, 5, 5, 'FD');
      doc.setLineWidth(0.5);
      doc.roundedRect(x + 3, topY + 3, boxSize - 6, boxSize - 6, 3, 3, 'S');
    }

    doc.setFont(pdfHeadingFont, 'bold');
    doc.setFontSize(boxSize * 0.34);
    doc.setTextColor(...crestText);
    doc.text(initials, x + boxSize / 2, topY + boxSize * 0.62, {
      align: 'center',
    });
  };

  let y = 38;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 54) {
      doc.addPage();
      y = 48;
    }
  };

  // Render Template-Specific Letterhead
  if (layoutVariant === 'banner' || layoutVariant === 'editorial_frame') {
    const bannerH = 92;
    doc.setFillColor(...headerBg);
    doc.rect(0, 0, pageWidth, bannerH, 'F');

    if (layoutVariant === 'editorial_frame') {
      doc.setDrawColor(...secondary);
      doc.setLineWidth(1.6);
      doc.line(0, bannerH, pageWidth, bannerH);
      doc.setLineWidth(0.6);
      doc.line(0, bannerH + 3, pageWidth, bannerH + 3);
    }

    drawBrandMark(marginX, 24, 44);
    const textX = marginX + 56;

    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...secondary);
    doc.text('COMMERCIAL RENTAL QUOTATION', textX, 34);

    doc.setFont(pdfHeadingFont, 'bold');
    doc.setFontSize(20);
    doc.setTextColor(...headerText);
    doc.text(vendor?.name ?? 'Atelier Pavilion Partner', textX, 55);

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...headerSubtext);
    doc.text(vendorLine, textX, 70);

    // Right Quote Meta inside banner
    doc.setFont('courier', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...headerText);
    doc.text(quote.id, pageWidth - marginX, 36, { align: 'right' });

    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...secondary);
    doc.text(STATUS_TEXT[quote.status], pageWidth - marginX, 51, {
      align: 'right',
    });

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...headerSubtext);
    doc.text(
      `Valid until ${formatDateShort(quote.sellerQuote.validUntil)}`,
      pageWidth - marginX,
      65,
      { align: 'right' }
    );

    y = bannerH + 20;
  } else if (layoutVariant === 'centered') {
    const headerH = 126;
    doc.setFillColor(...headerBg);
    doc.rect(0, 0, pageWidth, headerH, 'F');
    doc.setDrawColor(...secondary);
    doc.setLineWidth(1.4);
    doc.line(marginX, headerH, pageWidth - marginX, headerH);
    doc.setLineWidth(0.5);
    doc.line(marginX, headerH + 3, pageWidth - marginX, headerH + 3);

    drawBrandMark(pageWidth / 2 - 21, 16, 42);

    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...secondary);
    doc.text('COMMERCIAL RENTAL QUOTATION', pageWidth / 2, 71, {
      align: 'center',
    });

    doc.setFont(pdfHeadingFont, 'bold');
    doc.setFontSize(20);
    doc.setTextColor(...headerText);
    doc.text(vendor?.name ?? 'Atelier Pavilion Partner', pageWidth / 2, 91, {
      align: 'center',
    });

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...headerSubtext);
    doc.text(
      `${vendorLine}  |  ${quote.id}  |  ${STATUS_TEXT[quote.status]}  |  Valid until ${formatDateShort(quote.sellerQuote.validUntil)}`,
      pageWidth / 2,
      110,
      { align: 'center' }
    );

    y = headerH + 20;
  } else {
    // Classic or Split Rail
    doc.setFillColor(...primary);
    doc.rect(0, 0, pageWidth, 4, 'F');

    drawBrandMark(marginX, y - 4, 44);
    const textStartX = marginX + 56;

    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...secondary);
    doc.text('COMMERCIAL RENTAL QUOTATION', textStartX, y + 4);

    doc.setFont(pdfHeadingFont, 'bold');
    doc.setFontSize(21);
    doc.setTextColor(...ink);
    doc.text(vendor?.name ?? 'Atelier Pavilion Partner', textStartX, y + 24);

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...muted);
    doc.text(vendorLine, textStartX, y + 38);

    // Right Quote Meta
    doc.setFont('courier', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...ink);
    doc.text(quote.id, pageWidth - marginX, y + 6, { align: 'right' });

    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...primary);
    doc.text(STATUS_TEXT[quote.status], pageWidth - marginX, y + 21, {
      align: 'right',
    });

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(
      `Valid until ${formatDateShort(quote.sellerQuote.validUntil)}`,
      pageWidth - marginX,
      y + 35,
      { align: 'right' }
    );

    y += 54;
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.8);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 16;
  }

  // Client & Event 2-Column Info Box
  const recipient = options.clientRecipientName?.trim() || quote.renterName;
  const venueLines = doc.splitTextToSize(
    quote.eventContext.venueAddress,
    contentWidth * 0.46
  );
  const infoBoxHeight = Math.max(58, 42 + venueLines.length * 11);

  doc.setFillColor(...surfaceBg);
  doc.setDrawColor(...hairline);
  doc.setLineWidth(0.7);
  doc.roundedRect(marginX, y, contentWidth, infoBoxHeight, 4, 4, 'FD');

  const colLeft = marginX + 12;
  const colMid = marginX + contentWidth * 0.48;
  const innerY = y + 15;

  doc.setFont(pdfBodyFont, 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...secondary);
  doc.text('PREPARED FOR', colLeft, innerY);
  doc.text('EVENT & DELIVERY VENUE', colMid, innerY);

  doc.setFont(pdfBodyFont, 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...ink);
  doc.text(recipient, colLeft, innerY + 13);
  doc.text(quote.eventContext.eventName, colMid, innerY + 13);

  doc.setFont(pdfBodyFont, 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...muted);
  const renterContactsLine =
    quote.isUnlockedBySeller !== false
      ? `${quote.renterEmail}  |  ${quote.renterPhone}`
      : 'Planner contacts protected until RFQ unlock';
  doc.text(renterContactsLine, colLeft, innerY + 25);
  doc.text(
    `${formatDateShort(quote.eventContext.startDate)} - ${formatDateShort(
      quote.eventContext.endDate
    )}  |  ${quote.eventContext.guestCount} guests`,
    colMid,
    innerY + 25
  );
  doc.text(venueLines, colMid, innerY + 37);

  y += infoBoxHeight + 14;

  // Optional Client Cover Note
  if (options.clientCoverNote?.trim()) {
    const coverLines = doc.splitTextToSize(
      options.clientCoverNote.trim(),
      contentWidth - 22
    );
    const boxHeight = coverLines.length * 12 + 16;
    ensureSpace(boxHeight + 10);
    doc.setFillColor(...surfaceBg);
    doc.setDrawColor(...hairline);
    doc.roundedRect(marginX, y, contentWidth, boxHeight, 3, 3, 'FD');
    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...ink);
    doc.text(coverLines, marginX + 11, y + 14);
    y += boxHeight + 14;
  }

  // Table Column X coordinates
  const colItem = marginX + 8;
  const colQty = marginX + contentWidth * 0.54;
  const colDays = marginX + contentWidth * 0.63;
  const colRate = marginX + contentWidth * 0.75;
  const colDisc = marginX + contentWidth * 0.87;
  const colTotal = pageWidth - marginX - 8;

  const drawTableHeader = () => {
    doc.setFillColor(...surfaceBg);
    doc.rect(marginX, y, contentWidth, 22, 'F');
    doc.setDrawColor(...hairline);
    doc.line(marginX, y, pageWidth - marginX, y);
    doc.line(marginX, y + 22, pageWidth - marginX, y + 22);

    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    const ty = y + 14;
    doc.text('ITEM DESCRIPTION', colItem, ty);
    doc.text('QTY', colQty, ty, { align: 'right' });
    doc.text('DAYS', colDays, ty, { align: 'right' });
    doc.text('RATE', colRate, ty, { align: 'right' });
    doc.text('DISC.', colDisc, ty, { align: 'right' });
    doc.text('LINE TOTAL', colTotal, ty, { align: 'right' });
    y += 28;
  };

  drawTableHeader();

  // Line Items
  for (const item of quote.lineItems) {
    const itemNameLines = doc.splitTextToSize(
      item.productName,
      contentWidth * 0.45
    );
    const hasDiscountedRate =
      options.showCatalogDiscounts && item.quotedRate !== item.catalogRate;
    const rowHeight = Math.max(
      28,
      itemNameLines.length * 12 + (hasDiscountedRate ? 18 : 12)
    );

    if (y + rowHeight > pageHeight - 130) {
      doc.addPage();
      y = 48;
      drawTableHeader();
    }

    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...ink);
    doc.text(itemNameLines, colItem, y + 4);

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    const subMeta = hasDiscountedRate
      ? `${item.category}  |  Catalog ${formatCurrency(item.catalogRate)}/d`
      : item.category;
    doc.text(subMeta, colItem, y + 4 + itemNameLines.length * 11);

    const gross = item.quotedRate * item.quantity * item.days;
    const net = Math.max(0, gross - item.discountAmount);

    doc.setFont('courier', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...ink);
    doc.text(String(item.quantity), colQty, y + 4, { align: 'right' });
    doc.text(String(item.days), colDays, y + 4, { align: 'right' });
    doc.text(formatCurrency(item.quotedRate), colRate, y + 4, { align: 'right' });
    doc.setTextColor(...muted);
    doc.text(
      item.discountAmount > 0 ? `-${formatCurrency(item.discountAmount)}` : '-',
      colDisc,
      y + 4,
      { align: 'right' }
    );
    doc.setFont('courier', 'bold');
    doc.setTextColor(...ink);
    doc.text(formatCurrency(net), colTotal, y + 4, { align: 'right' });

    y += rowHeight;
    doc.setDrawColor(...hairline);
    doc.line(marginX, y - 4, pageWidth - marginX, y - 4);
  }

  y += 12;
  ensureSpace(205);

  // Bottom 2-Column Summary: Notes/Terms Left, Totals Right
  const notesStartY = y;
  const notesWidth = contentWidth * 0.5;
  let notesY = notesStartY;

  if (options.showVendorNotes && quote.sellerQuote.sellerNotes.trim()) {
    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...ink);
    doc.text('Vendor Notes', marginX, notesY);
    notesY += 12;

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    const nLines = doc.splitTextToSize(
      quote.sellerQuote.sellerNotes.trim(),
      notesWidth
    );
    doc.text(nLines, marginX, notesY);
    notesY += nLines.length * 11 + 10;
  }

  doc.setFont(pdfBodyFont, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...ink);
  doc.text('Terms & Deposit Policy', marginX, notesY);
  notesY += 12;

  doc.setFont(pdfBodyFont, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  const tLines = doc.splitTextToSize(quote.sellerQuote.termsText, notesWidth);
  doc.text(tLines, marginX, notesY);
  notesY += tLines.length * 11;

  // Totals Right Column
  const labelX = marginX + contentWidth * 0.56;
  const valueX = pageWidth - marginX;
  let totY = notesStartY;

  const drawTotalRow = (
    label: string,
    val: string,
    opts?: { accent?: boolean }
  ) => {
    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...(opts?.accent ? primary : muted));
    doc.text(label, labelX, totY);

    doc.setFont('courier', opts?.accent ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...(opts?.accent ? primary : ink));
    doc.text(val, valueX, totY, { align: 'right' });
    totY += 15;
  };

  drawTotalRow('Equipment Subtotal', formatCurrency(totals.itemsNet));
  drawTotalRow(
    `Ata Service Charge (${totals.ataServiceRate}%)`,
    formatCurrency(totals.ataServiceFee)
  );
  drawTotalRow('Delivery & Pickup', formatCurrency(quote.sellerQuote.deliveryFee));
  drawTotalRow(
    'Setup & Teardown Labor',
    formatCurrency(quote.sellerQuote.setupLaborFee)
  );
  drawTotalRow(
    `Damage Waiver (${quote.sellerQuote.damageWaiverRate}%)`,
    formatCurrency(totals.damageWaiverAmount)
  );
  if (totals.extraDiscount > 0) {
    drawTotalRow(
      'Package Courtesy Discount',
      `-${formatCurrency(totals.extraDiscount)}`,
      { accent: true }
    );
  }
  drawTotalRow(
    `VAT (${quote.sellerQuote.taxRate}%)`,
    formatCurrency(totals.taxAmount)
  );

  // Highlighted Final Total Band
  const bandHeight = 24;
  doc.setFillColor(...totalBandBg);
  doc.setDrawColor(...hairline);
  doc.roundedRect(
    labelX - 8,
    totY - 4,
    valueX - labelX + 8,
    bandHeight,
    3,
    3,
    palette.totalBandBg === palette.surfaceBg ? 'FD' : 'F'
  );
  doc.setFont(pdfBodyFont, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...totalBandText);
  doc.text('Final Quoted Total', labelX, totY + 11.5);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.text(formatCurrency(totals.finalTotal), valueX - 6, totY + 11.5, {
    align: 'right',
  });
  totY += bandHeight + 12;

  drawTotalRow(
    'Refundable Security Deposit',
    formatCurrency(totals.depositDue)
  );

  y = Math.max(notesY, totY) + 22;

  // Client Acceptance & Signature Block
  if (options.showSignatureBlock) {
    ensureSpace(88);
    doc.setDrawColor(...hairline);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 18;

    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...secondary);
    doc.text('CLIENT ACCEPTANCE & INVENTORY RESERVATION', marginX, y);
    y += 14;

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(
      'By signing below, client approves the itemized rental schedule, logistics fees, and deposit terms above.',
      marginX,
      y
    );
    y += 28;

    const sig1End = marginX + contentWidth * 0.44;
    const sig2Start = marginX + contentWidth * 0.5;
    const sig2End = marginX + contentWidth * 0.76;
    const sig3Start = marginX + contentWidth * 0.81;

    doc.setDrawColor(...ink);
    doc.setLineWidth(0.6);
    doc.line(marginX, y, sig1End, y);
    doc.line(sig2Start, y, sig2End, y);
    doc.line(sig3Start, y, pageWidth - marginX, y);

    y += 11;
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    doc.text('Client Authorized Signature', marginX, y);
    doc.text('Printed Name', sig2Start, y);
    doc.text('Date', sig3Start, y);
  }

  // Page Footers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);
    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    doc.text(
      `${vendor?.name ?? 'Atelier Pavilion'}  |  ${quote.id}  |  ${template.name}`,
      marginX,
      pageHeight - 22
    );
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - marginX,
      pageHeight - 22,
      { align: 'right' }
    );
  }

  const eventSlug = sanitizeFilename(quote.eventContext.eventName) || 'Event';
  const filename = `${quote.id}_${eventSlug}.pdf`;
  doc.save(filename);
  return filename;
}
