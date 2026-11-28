import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Minus, Plus, Trash2 } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { RentalDuration, RentalProduct, Vendor } from '../types/rental';
import {
 calculateVendorEstimate,
 formatCurrency,
 formatDateShort,
 getAvailableStockForDates,
 getDurationMeta,
 getProductDurationPrice,
 RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';
import { FormErrorSummary } from './FormErrorSummary';

export const QuoteBagView: React.FC = () => {
 const {
 quoteBag,
 products,
 vendors,
 quoteRequests,
 eventContext,
 rentalDays,
 setActiveView,
 openProductPage,
 openVendorProfile,
 updateEventContext,
 updateBagQuantity,
 updateBagDuration,
 removeFromBag,
 clearBag,
 submitQuoteRequests,
 } = useMarketplace();

 const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

 const groupedByVendor = useMemo(() => {
 const groups: {
 vendor: Vendor;
 items: {
 product: RentalProduct;
 quantity: number;
 duration: RentalDuration;
 available: number;
 }[];
 estimate: ReturnType<typeof calculateVendorEstimate>;
 }[] = [];

 const map = new Map<
 string,
 {
 product: RentalProduct;
 quantity: number;
 duration: RentalDuration;
 available: number;
 }[]
 >();

 for (const bagItem of quoteBag) {
 const product = products.find((p) => p.id === bagItem.productId);
 if (!product) continue;
 const available = getAvailableStockForDates(
 product,
 eventContext.startDate,
 eventContext.endDate,
 quoteRequests
 );
 const list = map.get(product.vendorId) ?? [];
 list.push({
 product,
 quantity: bagItem.quantity,
 duration: bagItem.duration ?? '1-day',
 available,
 });
 map.set(product.vendorId, list);
 }

 map.forEach((items, vendorId) => {
 const vendor = vendors.find((v) => v.id === vendorId);
 if (!vendor) return;
 groups.push({
 vendor,
 items,
 estimate: calculateVendorEstimate(items, rentalDays, vendor),
 });
 });

 return groups;
 }, [
 quoteBag,
 products,
 vendors,
 eventContext.startDate,
 eventContext.endDate,
 quoteRequests,
 rentalDays,
 ]);

 const combinedEstimate = useMemo(() => {
 return groupedByVendor.reduce(
 (acc, g) => ({
 subtotal: acc.subtotal + g.estimate.itemsSubtotal,
 ataServiceFee: acc.ataServiceFee + g.estimate.ataServiceFee,
 tax: acc.tax + g.estimate.estimatedTax,
 total: acc.total + g.estimate.estimatedTotal,
 }),
 { subtotal: 0, ataServiceFee: 0, tax: 0, total: 0 }
 );
 }, [groupedByVendor]);

 const datesInvalid = Boolean(
 eventContext.startDate &&
 eventContext.endDate &&
 eventContext.endDate < eventContext.startDate
 );

 const handleSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 if (quoteBag.length === 0) return;
 const errs: Record<string, string> = {};
 if (!eventContext.eventName.trim()) errs.eventName = 'Event name is required.';
 if (!eventContext.venueAddress.trim())
 errs.venueAddress = 'Venue or delivery address is required.';
 if (!eventContext.renterName.trim()) errs.renterName = 'Planner name is required.';
 if (!eventContext.renterEmail.trim()) errs.renterEmail = 'Email is required.';
 else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eventContext.renterEmail.trim()))
 errs.renterEmail = 'Enter a valid email address.';
 if (datesInvalid) errs.endDate = 'Pickup date must be on or after load-in date.';
 setFieldErrors(errs);
 if (Object.keys(errs).length > 0) return;
 submitQuoteRequests();
 };

 return (
 <div className="mx-auto max-w-[1200px] px-6 py-8">
 {/* Breadcrumb Navigation */}
 <nav
 aria-label="Breadcrumb"
 className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCD3C6] dark:border-[#37332E] pb-4 text-xs text-[#635B50] dark:text-[#B3A89A]"
 >
 <div className="flex items-center gap-2 whitespace-nowrap">
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="inline-flex items-center gap-1.5 font-medium text-[#191714] dark:text-[#F2EEE7] hover:text-[#1E3A5F] cursor-pointer"
 >
 <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
 Back to Catalog
 </button>
 <span aria-hidden="true">/</span>
 <span className="text-[#191714] dark:text-[#F2EEE7]">Event Quote Bag</span>
 </div>

 <span className="font-mono text-[11px] tabular-nums">
 {formatDateShort(eventContext.startDate)} – {formatDateShort(eventContext.endDate)} ·{' '}
 {rentalDays} {rentalDays === 1 ? 'day' : 'days'}
 </span>
 </nav>

 {/* Page Heading */}
 <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
 <div>
 <p className="text-xs font-medium tracking-wide text-[#7A5D34] dark:text-[#D4B27C]">
 Quotation Request Builder
 </p>
 <div className="mt-2 flex items-center gap-2">
 <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#EDE7DC] dark:bg-[#26231F]">
 <div className="h-full w-1/2 rounded-full bg-[#1E3A5F] dark:bg-blue-300" />
 </div>
 <span className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">Step 1 of 2</span>
 </div>
 <h1 className="mt-1 font-editorial text-4xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Event Quote Bag
 </h1>
 <p className="mt-1 text-sm text-[#635B50] dark:text-[#B3A89A]">
 Review your selected furnishings grouped by supplier, verify package durations,
 and request formal itemized quotations.
 </p>
 </div>

 {groupedByVendor.length > 0 && (
 <button
 type="button"
 onClick={clearBag}
 className="self-start rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3.5 py-2 text-xs font-medium text-[#635B50] dark:text-[#B3A89A] hover:border-[#991B1B] hover:text-[#991B1B] whitespace-nowrap shrink-0 cursor-pointer"
 >
 Clear Quote Bag
 </button>
 )}
 </div>

 {groupedByVendor.length === 0 ? (
 <div className="mt-8 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-14 text-center">
 <h2 className="font-editorial text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Your quote bag is empty
 </h2>
 <p className="mx-auto mt-2 max-w-md text-sm text-[#635B50] dark:text-[#B3A89A]">
 Add tents, chairs, tables, linens, or audio visual equipment from the catalog
 to calculate an instant KES baseline estimate.
 </p>
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="mt-6 rounded-md bg-[#1E3A5F] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Browse Catalog
 </button>
 </div>
 ) : (
 <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
 {/* Left Column: Supplier Groups & Items */}
 <div className="space-y-6 lg:col-span-7">
 {groupedByVendor.map(({ vendor, items, estimate }) => (
 <section
 key={vendor.id}
 className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6"
 >
 <div className="flex items-center justify-between gap-4 border-b border-[#EDE7DC] pb-4">
 <div className="flex items-center gap-3 min-w-0">
 {vendor.logoDataUrl && (
 <img
 src={vendor.logoDataUrl}
 alt={`${vendor.name} logo`}
 referrerPolicy="no-referrer"
 className="h-10 w-10 rounded border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] object-contain p-1 shrink-0"
 />
 )}
 <div className="min-w-0">
 <button
 type="button"
 onClick={() => openVendorProfile(vendor.id)}
 className="truncate text-left text-base font-semibold text-[#191714] dark:text-[#F2EEE7] hover:text-[#1E3A5F] cursor-pointer"
 >
 {vendor.name}
 </button>
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">{vendor.city}</p>
 </div>
 </div>
 <div className="text-right shrink-0">
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">Items Subtotal</p>
 <p className="font-mono text-sm font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(estimate.itemsSubtotal)}
 </p>
 </div>
 </div>

 <div className="divide-y divide-[#EDE7DC]">
 {items.map(({ product, quantity, duration, available }) => {
 const durationMeta = getDurationMeta(duration);
 const packageRate = getProductDurationPrice(product, duration);
 const lineEst = packageRate * quantity;
 const exceedsStock = quantity > available;

 return (
 <div key={product.id} className="py-5 first:pt-4 last:pb-1">
 <div className="flex items-start gap-4">
 <button
 type="button"
 onClick={() => openProductPage(product.id)}
 className="hidden sm:block h-20 w-24 shrink-0 overflow-hidden rounded-md border border-[#DCD3C6] dark:border-[#37332E] cursor-pointer"
 >
 <ProductVisual
 imageUrl={product.imageUrl}
 visualPreset={product.visualPreset}
 name={product.name}
 category={product.category}
 className="h-full w-full"
 />
 </button>

 <div className="min-w-0 flex-1">
 <div className="flex items-start justify-between gap-3">
 <div className="min-w-0">
 <button
 type="button"
 onClick={() => openProductPage(product.id)}
 className="text-left text-sm font-semibold text-[#191714] dark:text-[#F2EEE7] hover:text-[#1E3A5F] cursor-pointer"
 >
 {product.name}
 </button>
 <p className="mt-0.5 font-mono text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {formatCurrency(packageRate)} / {durationMeta.unitLabel} ×{' '}
 {quantity}
 </p>
 </div>
 <p className="font-mono text-sm font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums shrink-0">
 {formatCurrency(lineEst)}
 </p>
 </div>

 {exceedsStock && (
 <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#B45309]">
 <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
 Only {available} units free on these dates (seller will
 confirm sub-rental availability).
 </p>
 )}

 <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
 <div className="flex flex-wrap items-center gap-2.5">
 <div className="inline-flex items-center rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F]">
 <button
 type="button"
 aria-label={`Decrease ${product.name}`}
 onClick={() =>
 updateBagQuantity(product.id, quantity - 1)
 }
 className="flex h-11 w-11 items-center justify-center text-[#191714] dark:text-[#F2EEE7] hover:bg-[#EDE7DC] dark:bg-[#26231F] cursor-pointer"
 >
 <Minus className="h-3 w-3" />
 </button>
 <input
 type="number"
 min={1}
 aria-label={`Quantity for ${product.name}`}
 value={quantity}
 onChange={(e) =>
 updateBagQuantity(
 product.id,
 Math.max(1, Number(e.target.value) || 1)
 )
 }
 className="h-11 w-12 bg-transparent text-center font-mono text-xs font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums focus:outline-none"
 />
 <button
 type="button"
 aria-label={`Increase ${product.name}`}
 onClick={() =>
 updateBagQuantity(product.id, quantity + 1)
 }
 className="flex h-11 w-11 items-center justify-center text-[#191714] dark:text-[#F2EEE7] hover:bg-[#EDE7DC] dark:bg-[#26231F] cursor-pointer"
 >
 <Plus className="h-3 w-3" />
 </button>
 </div>

 <div
 role="group"
 aria-label={`Duration for ${product.name}`}
 className="inline-flex items-center rounded-md bg-[#EDE7DC] dark:bg-[#26231F] p-0.5"
 >
 {RENTAL_DURATIONS.map((opt) => {
 const active = duration === opt.id;
 return (
 <button
 key={opt.id}
 type="button"
 aria-pressed={active}
 onClick={() =>
 updateBagDuration(product.id, opt.id)
 }
 className={`rounded px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 {opt.label}
 </button>
 );
 })}
 </div>
 </div>

 <button
 type="button"
 aria-label={`Remove ${product.name}`}
 onClick={() => removeFromBag(product.id)}
 className="inline-flex items-center gap-1 text-xs text-[#635B50] dark:text-[#B3A89A] hover:text-[#991B1B] cursor-pointer"
 >
 <Trash2 className="h-3.5 w-3.5" />
 Remove
 </button>
 </div>
 </div>
 </div>
 </div>
 );
 })}
 </div>
 </section>
 ))}
 </div>

 {/* Right Column: Baseline Estimate + Event & Contact Form */}
 <div className="space-y-6 lg:col-span-5">
 <section className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6">
 <h2 className="text-xs font-semibold tracking-wide text-[#7A5D34] dark:text-[#D4B27C]">
 Instant Baseline Estimate
 </h2>
 <dl className="mt-4 space-y-2.5 text-xs">
 <div className="flex justify-between text-[#635B50] dark:text-[#B3A89A]">
 <dt>Equipment Subtotal</dt>
 <dd className="font-mono text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(combinedEstimate.subtotal)}
 </dd>
 </div>
 <div className="flex justify-between text-[#635B50] dark:text-[#B3A89A]">
 <dt>Ata Service Charge (1%)</dt>
 <dd className="font-mono text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(combinedEstimate.ataServiceFee)}
 </dd>
 </div>
 <div className="flex justify-between text-[#635B50] dark:text-[#B3A89A]">
 <dt>Estimated VAT (16%)</dt>
 <dd className="font-mono text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(combinedEstimate.tax)}
 </dd>
 </div>
 <div className="flex justify-between border-t border-[#DCD3C6] dark:border-[#37332E] pt-3 text-base font-semibold text-[#191714] dark:text-[#F2EEE7]">
 <dt>Estimated Total</dt>
 <dd className="font-mono tabular-nums">
 {formatCurrency(combinedEstimate.total)}
 </dd>
 </div>
 </dl>
 <p className="mt-3 text-[11px] leading-relaxed text-[#635B50] dark:text-[#B3A89A]">
 Supplier delivery & setup fees will be added in your finalized quotation.
 Direct supplier phone and email unlock after booking confirmation.
 </p>
 </section>

 <form
 noValidate
 onSubmit={handleSubmit}
 className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 space-y-4"
 >
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Event & Contact Details
 </h2>

 <FormErrorSummary
 errors={fieldErrors}
 fieldIdPrefix="quote-"
 labels={{
 eventName: 'Event name',
 venueAddress: 'Venue address',
 renterName: 'Planner name',
 renterEmail: 'Email',
 endDate: 'Pickup date',
 }}
 />

 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Event Name</span>
 <input
 id="quote-eventName"
 type="text"
 required
 autoComplete="off"
 aria-invalid={!!fieldErrors.eventName}
 aria-describedby={fieldErrors.eventName ? 'quote-err-eventName' : undefined}
 value={eventContext.eventName}
 onChange={(e) => updateEventContext({ eventName: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 {fieldErrors.eventName && (
 <p id="quote-err-eventName" className="mt-1 text-[11px] text-[#991B1B]">
 {fieldErrors.eventName}
 </p>
 )}
 </label>
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Event Type</span>
 <input
 type="text"
 value={eventContext.eventType}
 onChange={(e) => updateEventContext({ eventType: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>

 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Load-In Date</span>
 <input
 id="quote-startDate"
 type="date"
 value={eventContext.startDate}
 onChange={(e) => updateEventContext({ startDate: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-xs text-[#191714] dark:text-[#F2EEE7] tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Pickup Date</span>
 <input
 id="quote-endDate"
 type="date"
 min={eventContext.startDate}
 aria-invalid={datesInvalid || !!fieldErrors.endDate}
 aria-describedby={datesInvalid || fieldErrors.endDate ? 'quote-err-endDate' : undefined}
 value={eventContext.endDate}
 onChange={(e) => updateEventContext({ endDate: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-xs text-[#191714] dark:text-[#F2EEE7] tabular-nums focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 Dates use YYYY-MM-DD. Pickup must be on or after load-in.
 </p>
 {(datesInvalid || fieldErrors.endDate) && (
 <p id="quote-err-endDate" role="alert" className="text-[11px] text-[#991B1B]">
 {fieldErrors.endDate || 'Pickup date must be on or after load-in date.'}
 </p>
 )}

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Venue / Delivery Address</span>
 <input
 id="quote-venueAddress"
 type="text"
 required
 autoComplete="street-address"
 aria-invalid={!!fieldErrors.venueAddress}
 aria-describedby={fieldErrors.venueAddress ? 'quote-err-venueAddress' : undefined}
 value={eventContext.venueAddress}
 onChange={(e) => updateEventContext({ venueAddress: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 {fieldErrors.venueAddress && (
 <p id="quote-err-venueAddress" className="mt-1 text-[11px] text-[#991B1B]">
 {fieldErrors.venueAddress}
 </p>
 )}
 </label>

 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Planner / Contact</span>
 <input
 id="quote-renterName"
 type="text"
 required
 autoComplete="name"
 aria-invalid={!!fieldErrors.renterName}
 aria-describedby={fieldErrors.renterName ? 'quote-err-renterName' : undefined}
 value={eventContext.renterName}
 onChange={(e) => updateEventContext({ renterName: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 {fieldErrors.renterName && (
 <p id="quote-err-renterName" className="mt-1 text-[11px] text-[#991B1B]">
 {fieldErrors.renterName}
 </p>
 )}
 </label>
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Phone</span>
 <input
 type="tel"
 autoComplete="tel"
 value={eventContext.renterPhone}
 onChange={(e) => updateEventContext({ renterPhone: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Email</span>
 <input
 id="quote-renterEmail"
 type="email"
 required
 autoComplete="email"
 aria-invalid={!!fieldErrors.renterEmail}
 aria-describedby={fieldErrors.renterEmail ? 'quote-err-renterEmail' : undefined}
 value={eventContext.renterEmail}
 onChange={(e) => updateEventContext({ renterEmail: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 {fieldErrors.renterEmail && (
 <p id="quote-err-renterEmail" className="mt-1 text-[11px] text-[#991B1B]">
 {fieldErrors.renterEmail}
 </p>
 )}
 </label>

 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Site Access & Setup Notes for Seller
 </span>
 <textarea
 rows={2}
 value={eventContext.notes}
 onChange={(e) => updateEventContext({ notes: e.target.value })}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>

 <button
 type="submit"
 className="w-full rounded-md bg-[#1E3A5F] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#162D4A] cursor-pointer"
 >
 {groupedByVendor.length === 1
 ? 'Submit Estimate & Request Final Quote'
 : `Submit & Request ${groupedByVendor.length} Vendor Quotes`}
 </button>
 </form>
 <div className="mt-4 text-center">
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A] hover:text-[#1E3A5F] dark:text-[#B3A89A] dark:hover:text-blue-300 cursor-pointer"
 >
 ← Continue shopping
 </button>
 </div>
 </div>
 </div>
 )}
 </div>
 );
};
