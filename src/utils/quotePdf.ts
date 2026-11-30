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
 getHeaderAccent,
 getVendorInitials,
 hexToRgb,
 resolveQuoteTemplateId,
} from './quoteTemplates';
import { getLocalTodayIso } from './operations';

export type PdfPaperFormat = 'letter' | 'a4';

export interface QuotePdfOptions {
  paperFormat: PdfPaperFormat;
  templateId?: QuoteTemplateId;
  clientRecipientName?: string;
  maskClientContacts?: boolean;
  clientCoverNote?: string;
  paymentInstructions?: string;
  signatureDataUrl?: string;
  signatureDate?: string;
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
 const headerAccent = hexToRgb(getHeaderAccent(palette));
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
 ? `${vendor.city} | ${vendor.contactEmail} | ${vendor.phone}`
 : `${vendor.city} | Contacts shared via Ata on booking confirmation`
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
 doc.setTextColor(...headerAccent);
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
 doc.setTextColor(...headerAccent);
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
 doc.setTextColor(...headerAccent);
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
 `${vendorLine} | ${quote.id} | ${STATUS_TEXT[quote.status]} | Valid until ${formatDateShort(quote.sellerQuote.validUntil)}`,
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
 doc.setTextColor(...headerAccent);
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
 const recipient = options.maskClientContacts
  ? 'Client contact locked'
  : options.clientRecipientName?.trim() || quote.renterName;
 const signatureDate = options.signatureDate || getLocalTodayIso();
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
 quote.isUnlockedBySeller === true && !options.maskClientContacts
 ? `${quote.renterEmail} | ${quote.renterPhone}`
 : 'Planner contacts protected until RFQ unlock';
 doc.text(renterContactsLine, colLeft, innerY + 25);
 doc.text(
 `${formatDateShort(quote.eventContext.startDate)} - ${formatDateShort(
 quote.eventContext.endDate
 )} | ${quote.eventContext.guestCount} guests`,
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
 doc.rect(marginX, y, contentWidth, 26, 'F');
 doc.setDrawColor(...hairline);
 doc.line(marginX, y, pageWidth - marginX, y);
 doc.line(marginX, y + 26, pageWidth - marginX, y + 26);

 doc.setFont(pdfBodyFont, 'bold');
 doc.setFontSize(7.5);
 doc.setTextColor(...muted);
 const ty = y + 16;
 doc.text('ITEM DESCRIPTION', colItem, ty);
 doc.text('QTY', colQty, ty, { align: 'right' });
 doc.text('DAYS', colDays, ty, { align: 'right' });
 doc.text('RATE', colRate, ty, { align: 'right' });
 doc.text('DISC.', colDisc, ty, { align: 'right' });
 doc.text('LINE TOTAL', colTotal, ty, { align: 'right' });
 y += 32;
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
 36,
 itemNameLines.length * 14 + (hasDiscountedRate ? 22 : 16)
 );

 if (y + rowHeight > pageHeight - 130) {
 doc.addPage();
 y = 48;
 drawTableHeader();
 }

 doc.setFont(pdfBodyFont, 'bold');
 doc.setFontSize(9);
 doc.setTextColor(...ink);
 doc.text(itemNameLines, colItem, y + 8);

 doc.setFont(pdfBodyFont, 'normal');
 doc.setFontSize(7.5);
 doc.setTextColor(...muted);
 const subMeta = hasDiscountedRate
 ? `${item.category} | Catalog ${formatCurrency(item.catalogRate)}/d`
 : item.category;
 doc.text(subMeta, colItem, y + 8 + itemNameLines.length * 12);

 const gross = item.quotedRate * item.quantity * item.days;
 const net = Math.max(0, gross - item.discountAmount);

 doc.setFont('courier', 'normal');
 doc.setFontSize(8.5);
 doc.setTextColor(...ink);
 doc.text(String(item.quantity), colQty, y + 8, { align: 'right' });
 doc.text(String(item.days), colDays, y + 8, { align: 'right' });
 doc.text(formatCurrency(item.quotedRate), colRate, y + 8, { align: 'right' });
 doc.setTextColor(...muted);
 doc.text(
 item.discountAmount > 0 ? `-${formatCurrency(item.discountAmount)}` : '-',
 colDisc,
 y + 8,
 { align: 'right' }
 );
 doc.setFont('courier', 'bold');
 doc.setTextColor(...ink);
 doc.text(formatCurrency(net), colTotal, y + 8, { align: 'right' });

 y += rowHeight;
 doc.setDrawColor(...hairline);
 doc.line(marginX, y - 6, pageWidth - marginX, y - 6);
 }

 y += 14;
 ensureSpace(options.showSignatureBlock ? 130 : 205);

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

  const paymentNote =
    options.paymentInstructions?.trim() ||
    quote.sellerQuote.paymentInstructions?.trim();
  if (paymentNote) {
    notesY += 10;
    doc.setFont(pdfBodyFont, 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...ink);
    doc.text('Payment Instructions', marginX, notesY);
    notesY += 12;

    doc.setFont(pdfBodyFont, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    const pLines = doc.splitTextToSize(paymentNote, notesWidth);
    doc.text(pLines, marginX, notesY);
    notesY += pLines.length * 11;
  }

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
 ensureSpace(120);
 doc.setDrawColor(...hairline);
 doc.line(marginX, y, pageWidth - marginX, y);
 y += 20;

 doc.setFont(pdfBodyFont, 'bold');
 doc.setFontSize(8);
 doc.setTextColor(...secondary);
 doc.text('CLIENT ACCEPTANCE & INVENTORY RESERVATION', marginX, y);
 y += 16;

 doc.setFont(pdfBodyFont, 'normal');
 doc.setFontSize(8);
 doc.setTextColor(...muted);
 doc.text(
 'By signing below, client approves the itemized rental schedule, logistics fees, and deposit terms above.',
 marginX,
 y
 );
 y += 38;

 const signatureY = y;
 const sig1End = marginX + contentWidth * 0.44;
 const sig2Start = marginX + contentWidth * 0.5;
 const sig2End = marginX + contentWidth * 0.76;
 const sig3Start = marginX + contentWidth * 0.81;

 if (options.signatureDataUrl) {
 try {
 const props = doc.getImageProperties(options.signatureDataUrl);
 const maxWidth = sig1End - marginX - 8;
 const maxHeight = 34;
 const ratio = props.width > 0 && props.height > 0 ? props.width / props.height : 1;
 let imageWidth = maxWidth;
 let imageHeight = imageWidth / ratio;
 if (imageHeight > maxHeight) {
 imageHeight = maxHeight;
 imageWidth = imageHeight * ratio;
 }
 const imageFormat = options.signatureDataUrl.startsWith('data:image/jpeg')
 ? 'JPEG'
 : 'PNG';
 doc.addImage(
 options.signatureDataUrl,
 imageFormat,
 marginX,
 signatureY - 42,
 imageWidth,
 imageHeight
 );
 } catch {
 // Keep the unsigned line if the saved image cannot be embedded.
 }
 }

 doc.setFont(pdfBodyFont, 'normal');
 doc.setFontSize(9);
 doc.setTextColor(...ink);
 const printedNameLines = doc.splitTextToSize(
 recipient,
 sig2End - sig2Start - 8
 );
 doc.text(printedNameLines[0] ?? recipient, sig2Start, signatureY - 10);
 doc.setFont('courier', 'normal');
 doc.setFontSize(8.5);
 doc.text(formatDateShort(signatureDate), sig3Start, signatureY - 10);

 doc.setDrawColor(...ink);
 doc.setLineWidth(0.6);
 doc.line(marginX, signatureY, sig1End, signatureY);
 doc.line(sig2Start, signatureY, sig2End, signatureY);
 doc.line(sig3Start, signatureY, pageWidth - marginX, signatureY);

 y += 13;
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
 `${vendor?.name ?? 'Atelier Pavilion'} | ${quote.id} | ${template.name}`,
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

export interface QuoteSelectionSummaryPdfInput {
 filterLabel: string;
 searchQuery?: string;
 quotes: QuoteRequest[];
 activeQuote: QuoteRequest | null;
 vendors: Vendor[];
 summary: {
 quoteCount: number;
 filteredLineItems: number;
 filteredUnits: number;
 filteredTotalValue: number;
 minStartDate: string;
 maxEndDate: string;
 activeLineItems: number;
 activeUnits: number;
 activeValue: number;
 activeDays: number;
 };
}

export function downloadSelectionSummaryPdf(
 input: QuoteSelectionSummaryPdfInput
): string {
 const { filterLabel, searchQuery, quotes, activeQuote, vendors, summary } =
 input;
 const doc = new jsPDF({
 orientation: 'portrait',
 unit: 'pt',
 format: 'a4',
 });

 const vendorMap = new Map<string, Vendor>();
 for (const v of vendors) vendorMap.set(v.id, v);

 const pageWidth = doc.internal.pageSize.getWidth();
 const pageHeight = doc.internal.pageSize.getHeight();
 const marginX = 40;
 const contentWidth = pageWidth - marginX * 2;

 const brandNavy: [number, number, number] = [30, 58, 95];
 const slate900: [number, number, number] = [15, 23, 42];
 const slate600: [number, number, number] = [71, 85, 105];
 const slate400: [number, number, number] = [148, 163, 184];
 const slate200: [number, number, number] = [226, 232, 240];
 const surfaceSlate: [number, number, number] = [248, 250, 252];
 const skyAccent: [number, number, number] = [56, 189, 248];

 let y = 0;

 const ensureSpace = (needed: number) => {
 if (y + needed > pageHeight - 52) {
 doc.addPage();
 y = 44;
 }
 };

 // Top Branded Banner
 const bannerH = 86;
 doc.setFillColor(...brandNavy);
 doc.rect(0, 0, pageWidth, bannerH, 'F');

 doc.setFillColor(...skyAccent);
 doc.rect(0, bannerH, pageWidth, 3, 'F');

 // Monogram Crest
 doc.setFillColor(255, 255, 255);
 doc.roundedRect(marginX, 22, 40, 40, 6, 6, 'F');
 doc.setFont('times', 'bold');
 doc.setFontSize(15);
 doc.setTextColor(...brandNavy);
 doc.text('AP', marginX + 20, 47, { align: 'center' });

 doc.setFont('helvetica', 'bold');
 doc.setFontSize(8);
 doc.setTextColor(186, 230, 253);
 doc.text('ATELIER PAVILION · CLIENT QUOTATION SUMMARY', marginX + 52, 33);

 doc.setFont('times', 'bold');
 doc.setFontSize(20);
 doc.setTextColor(255, 255, 255);
 doc.text(
 activeQuote
 ? activeQuote.eventContext.eventName
 : 'Event Quote Selection Summary',
 marginX + 52,
 54
 );

 doc.setFont('helvetica', 'normal');
 doc.setFontSize(8.2);
 doc.setTextColor(226, 232, 240);
 const filterMeta = searchQuery?.trim()
 ? `Filter: ${filterLabel} · Search: "${searchQuery.trim()}"`
 : `Filter: ${filterLabel}`;
 doc.text(filterMeta, marginX + 52, 69);

 // Right Banner Meta
 doc.setFont('helvetica', 'bold');
 doc.setFontSize(9);
 doc.setTextColor(255, 255, 255);
 doc.text(
 `${summary.quoteCount} ${summary.quoteCount === 1 ? 'Quote' : 'Quotes'}`,
 pageWidth - marginX,
 37,
 { align: 'right' }
 );
 doc.setFont('helvetica', 'normal');
 doc.setFontSize(8);
 doc.setTextColor(203, 213, 225);
 const generatedLabel = new Intl.DateTimeFormat('en-GB', {
 day: 'numeric',
 month: 'short',
 year: 'numeric',
 }).format(new Date());
 doc.text(`Generated ${generatedLabel}`, pageWidth - marginX, 52, {
 align: 'right',
 });

 y = bannerH + 22;

 // 3 Summary Metric Cards (matching Selection Summary block)
 const cardGap = 10;
 const cardW = (contentWidth - cardGap * 2) / 3;
 const cardH = 68;

 const drawMetricCard = (
 idx: number,
 title: string,
 primaryValue: string,
 subtext: string,
 highlight = false
 ) => {
 const x = marginX + idx * (cardW + cardGap);
 doc.setFillColor(...surfaceSlate);
 doc.setDrawColor(...slate200);
 doc.setLineWidth(0.8);
 doc.roundedRect(x, y, cardW, cardH, 5, 5, 'FD');

 doc.setFont('helvetica', 'bold');
 doc.setFontSize(7.3);
 doc.setTextColor(...slate600);
 doc.text(title.toUpperCase(), x + 10, y + 16);

 doc.setFont('courier', 'bold');
 doc.setFontSize(12);
 doc.setTextColor(...(highlight ? brandNavy : slate900));
 doc.text(primaryValue, x + 10, y + 36);

 doc.setFont('helvetica', 'normal');
 doc.setFontSize(7.3);
 doc.setTextColor(...slate600);
 const wrappedSub = doc.splitTextToSize(subtext, cardW - 20);
 doc.text(wrappedSub.slice(0, 2), x + 10, y + 50);
 };

 drawMetricCard(
 0,
 'Total Items (Selected)',
 `${summary.activeUnits.toLocaleString('en-KE')} units`,
 `${summary.activeLineItems} line items · ${summary.filteredUnits.toLocaleString('en-KE')} units in selection`
 );

 drawMetricCard(
 1,
 'Total Value (Selected)',
 formatCurrency(summary.activeValue),
 `Selection total: ${formatCurrency(summary.filteredTotalValue)}`,
 true
 );

 const activeRangeText = activeQuote
 ? `${formatDateShort(activeQuote.eventContext.startDate)} - ${formatDateShort(
 activeQuote.eventContext.endDate
 )}`
 : 'N/A';
 const overallSpanText =
 summary.minStartDate && summary.maxEndDate
 ? `${summary.activeDays}d · Span ${formatDateShort(
 summary.minStartDate
 )} - ${formatDateShort(summary.maxEndDate)}`
 : 'N/A';
 drawMetricCard(2, 'Date Range (Selected)', activeRangeText, overallSpanText);

 y += cardH + 20;

 // Section 1: Filtered Quotes Schedule Table
 doc.setFont('helvetica', 'bold');
 doc.setFontSize(9);
 doc.setTextColor(...brandNavy);
 doc.text('QUOTATION SELECTION SCHEDULE', marginX, y);
 y += 10;

 const colId = marginX + 6;
 const colEvent = marginX + 74;
 const colSupplier = marginX + 216;
 const colDates = marginX + 324;
 const colQty = marginX + 414;
 const colAmt = pageWidth - marginX - 6;

 const drawScheduleHeader = () => {
 doc.setFillColor(...surfaceSlate);
 doc.rect(marginX, y, contentWidth, 21, 'F');
 doc.setDrawColor(...slate200);
 doc.line(marginX, y, pageWidth - marginX, y);
 doc.line(marginX, y + 21, pageWidth - marginX, y + 21);

 doc.setFont('helvetica', 'bold');
 doc.setFontSize(7.2);
 doc.setTextColor(...slate600);
 const ty = y + 13.5;
 doc.text('QUOTE ID', colId, ty);
 doc.text('EVENT & STATUS', colEvent, ty);
 doc.text('SUPPLIER', colSupplier, ty);
 doc.text('RENTAL DATES', colDates, ty);
 doc.text('UNITS', colQty, ty, { align: 'right' });
 doc.text('TOTAL (KES)', colAmt, ty, { align: 'right' });
 y += 26;
 };

 drawScheduleHeader();

 for (const q of quotes) {
 const v = vendorMap.get(q.vendorId);
 const unitCount = q.lineItems.reduce((s, li) => s + li.quantity, 0);
 const qTotal =
 q.status === 'estimate_requested'
 ? q.estimateSummary.estimatedTotal
 : calculateSellerQuoteTotals(q.lineItems, q.sellerQuote).finalTotal;

 const eventLines = doc.splitTextToSize(q.eventContext.eventName, 134);
 const rowH = Math.max(28, eventLines.length * 10 + 16);

 if (y + rowH > pageHeight - 60) {
 doc.addPage();
 y = 44;
 drawScheduleHeader();
 }

 if (activeQuote?.id === q.id) {
 doc.setFillColor(240, 249, 255);
 doc.rect(marginX, y - 4, contentWidth, rowH, 'F');
 }

 doc.setFont('courier', 'bold');
 doc.setFontSize(8);
 doc.setTextColor(...brandNavy);
 doc.text(q.id, colId, y + 6);

 doc.setFont('helvetica', 'bold');
 doc.setFontSize(8.2);
 doc.setTextColor(...slate900);
 doc.text(eventLines, colEvent, y + 6);

 doc.setFont('helvetica', 'normal');
 doc.setFontSize(7);
 doc.setTextColor(...slate600);
 doc.text(
 STATUS_TEXT[q.status],
 colEvent,
 y + 6 + eventLines.length * 10
 );

 const supplierLines = doc.splitTextToSize(v?.name ?? 'Verified Supplier', 100);
 doc.setFont('helvetica', 'normal');
 doc.setFontSize(8);
 doc.setTextColor(...slate900);
 doc.text(supplierLines.slice(0, 2), colSupplier, y + 6);

 doc.setFontSize(7.5);
 doc.setTextColor(...slate600);
 doc.text(
 `${formatDateShort(q.eventContext.startDate)}`,
 colDates,
 y + 6
 );
 doc.text(
 `to ${formatDateShort(q.eventContext.endDate)}`,
 colDates,
 y + 16
 );

 doc.setFont('courier', 'normal');
 doc.setFontSize(8.2);
 doc.setTextColor(...slate900);
 doc.text(`${unitCount} (${q.lineItems.length})`, colQty, y + 6, {
 align: 'right',
 });

 doc.setFont('courier', 'bold');
 doc.text(formatCurrency(qTotal), colAmt, y + 6, { align: 'right' });

 y += rowH;
 doc.setDrawColor(...slate200);
 doc.line(marginX, y - 4, pageWidth - marginX, y - 4);
 }

 // Section 2: Highlighted Selected Quote Line Items
 if (activeQuote && activeQuote.lineItems.length > 0) {
 y += 14;
 ensureSpace(120);

 const activeVendor = vendorMap.get(activeQuote.vendorId);
 const activeTotals = calculateSellerQuoteTotals(
 activeQuote.lineItems,
 activeQuote.sellerQuote
 );

 doc.setFont('helvetica', 'bold');
 doc.setFontSize(9);
 doc.setTextColor(...brandNavy);
 doc.text(
 `SELECTED QUOTE BREAKDOWN · ${activeQuote.id} (${
 activeVendor?.name ?? 'Supplier'
 })`,
 marginX,
 y
 );
 y += 10;

 const itemColName = marginX + 6;
 const itemColQty = marginX + 295;
 const itemColDays = marginX + 350;
 const itemColRate = marginX + 425;
 const itemColTotal = pageWidth - marginX - 6;

 const drawItemHeader = () => {
 doc.setFillColor(...surfaceSlate);
 doc.rect(marginX, y, contentWidth, 20, 'F');
 doc.setDrawColor(...slate200);
 doc.line(marginX, y, pageWidth - marginX, y);
 doc.line(marginX, y + 20, pageWidth - marginX, y + 20);

 doc.setFont('helvetica', 'bold');
 doc.setFontSize(7.2);
 doc.setTextColor(...slate600);
 const ty = y + 13;
 doc.text('ITEM', itemColName, ty);
 doc.text('QTY', itemColQty, ty, { align: 'right' });
 doc.text('DAYS', itemColDays, ty, { align: 'right' });
 doc.text('RATE', itemColRate, ty, { align: 'right' });
 doc.text('NET TOTAL', itemColTotal, ty, { align: 'right' });
 y += 25;
 };

 drawItemHeader();

 for (const li of activeQuote.lineItems) {
 const nameLines = doc.splitTextToSize(li.productName, 245);
 const rowH = Math.max(24, nameLines.length * 10 + 12);

 if (y + rowH > pageHeight - 70) {
 doc.addPage();
 y = 44;
 drawItemHeader();
 }

 doc.setFont('helvetica', 'bold');
 doc.setFontSize(8.2);
 doc.setTextColor(...slate900);
 doc.text(nameLines, itemColName, y + 5);

 doc.setFont('helvetica', 'normal');
 doc.setFontSize(7);
 doc.setTextColor(...slate600);
 doc.text(li.category, itemColName, y + 5 + nameLines.length * 10);

 const lineNet = Math.max(
 0,
 li.quotedRate * li.quantity * li.days - li.discountAmount
 );
 doc.setFont('courier', 'normal');
 doc.setFontSize(8.2);
 doc.setTextColor(...slate900);
 doc.text(String(li.quantity), itemColQty, y + 5, { align: 'right' });
 doc.text(String(li.days), itemColDays, y + 5, { align: 'right' });
 doc.text(formatCurrency(li.quotedRate), itemColRate, y + 5, {
 align: 'right',
 });
 doc.setFont('courier', 'bold');
 doc.text(formatCurrency(lineNet), itemColTotal, y + 5, { align: 'right' });

 y += rowH;
 doc.setDrawColor(...slate200);
 doc.line(marginX, y - 4, pageWidth - marginX, y - 4);
 }

 // Selected Quote Cost Footer Box
 ensureSpace(80);
 y += 6;
 doc.setFillColor(...surfaceSlate);
 doc.setDrawColor(...slate200);
 doc.roundedRect(marginX, y, contentWidth, 58, 4, 4, 'FD');

 const boxTop = y + 16;
 doc.setFont('helvetica', 'normal');
 doc.setFontSize(8);
 doc.setTextColor(...slate600);
 doc.text(
 `Venue: ${activeQuote.eventContext.venueAddress} (${activeQuote.eventContext.guestCount} guests)`,
 marginX + 10,
 boxTop
 );
 doc.text(
 `Equipment Net: ${formatCurrency(activeTotals.itemsNet)} · Logistics: ${formatCurrency(
 activeTotals.logisticsSubtotal
 )} · Deposit: ${formatCurrency(activeTotals.depositDue)}`,
 marginX + 10,
 boxTop + 16
 );
 const contactText =
 canRevealSupplierContacts(activeQuote.status) && activeVendor
 ? `Supplier Contact: ${activeVendor.contactEmail} · ${activeVendor.phone}`
 : 'Supplier direct contacts unlock upon booking confirmation';
 doc.text(contactText, marginX + 10, boxTop + 31);

 doc.setFont('helvetica', 'bold');
 doc.setFontSize(8);
 doc.setTextColor(...slate600);
 doc.text('SELECTED TOTAL', pageWidth - marginX - 10, boxTop, {
 align: 'right',
 });
 doc.setFont('courier', 'bold');
 doc.setFontSize(12);
 doc.setTextColor(...brandNavy);
 doc.text(
 formatCurrency(summary.activeValue),
 pageWidth - marginX - 10,
 boxTop + 18,
 { align: 'right' }
 );
 }

 // Page Footers
 const pageCount = doc.getNumberOfPages();
 for (let i = 1; i <= pageCount; i++) {
 doc.setPage(i);
 doc.setDrawColor(...slate200);
 doc.setLineWidth(0.5);
 doc.line(marginX, pageHeight - 34, pageWidth - marginX, pageHeight - 34);
 doc.setFont('helvetica', 'normal');
 doc.setFontSize(7.5);
 doc.setTextColor(...slate400);
 doc.text(
 `Atelier Pavilion · Client Selection Summary · ${filterLabel}`,
 marginX,
 pageHeight - 20
 );
 doc.text(
 `Page ${i} of ${pageCount}`,
 pageWidth - marginX,
 pageHeight - 20,
 { align: 'right' }
 );
 }

 const baseName = activeQuote
 ? sanitizeFilename(`${activeQuote.id}_${activeQuote.eventContext.eventName}`)
 : sanitizeFilename(filterLabel) || 'All_Quotes';
 const filename = `Atelier_Summary_${baseName}.pdf`;
 doc.save(filename);
 return filename;
}
