import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BadgeCheck, Minus, Plus } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { RentalDuration } from '../types/rental';
import {
 formatCurrency,
 getAvailableStockForDates,
 getDurationMeta,
 getProductDurationPrice,
 RENTAL_DURATIONS,
} from '../utils/pricing';
import { ProductVisual } from './ProductVisual';

export const ProductDetailView: React.FC = () => {
 const {
 products,
 vendors,
 quoteBag,
 quoteRequests,
 eventContext,
 selectedProductId,
 setActiveView,
 openProductPage,
 openVendorProfile,
 addToBag,
 updateBagDuration,
 openQuoteBagDrawer,
 showToast,
 } = useMarketplace();

 const product = useMemo(
 () => products.find((p) => p.id === selectedProductId) ?? products[0] ?? null,
 [products, selectedProductId]
 );

 const vendor = useMemo(
 () => (product ? vendors.find((v) => v.id === product.vendorId) : undefined),
 [vendors, product]
 );

 const bagEntry = useMemo(
 () =>
 product ? quoteBag.find((item) => item.productId === product.id) : undefined,
 [quoteBag, product]
 );

 const [quantity, setQuantity] = useState<number>(() => product?.minOrderQty ?? 1);
 const [duration, setDuration] = useState<RentalDuration>(
 () => bagEntry?.duration ?? '1-day'
 );
 const [wishlisted, setWishlisted] = useState<boolean>(() => {
 try {
 const list = JSON.parse(localStorage.getItem('atelier_wishlist') || '[]') as string[];
 return product ? list.includes(product.id) : false;
 } catch {
 return false;
 }
 });

 // Sync quantity default when switching to another product page
 React.useEffect(() => {
 if (product) {
 setQuantity(product.minOrderQty);
 setDuration(bagEntry?.duration ?? '1-day');
 try {
 const list = JSON.parse(localStorage.getItem('atelier_wishlist') || '[]') as string[];
 setWishlisted(list.includes(product.id));
 } catch {
 setWishlisted(false);
 }
 }
 }, [product?.id]);

 const relatedByVendor = useMemo(() => {
 if (!product) return [];
 return products
 .filter(
 (p) =>
 p.isActive &&
 p.category === product.category &&
 p.id !== product.id
 )
 .sort((a, b) => (a.vendorId === product.vendorId ? -1 : 1))
 .slice(0, 3);
 }, [products, product]);

 if (!product) {
 return (
 <div className="mx-auto max-w-[1200px] px-6 py-16 text-center">
 <h1 className="font-editorial text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Product not found
 </h1>
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="mt-5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white cursor-pointer"
 >
 Back to Catalog
 </button>
 </div>
 );
 }

 const available = getAvailableStockForDates(
 product,
 eventContext.startDate,
 eventContext.endDate,
 quoteRequests
 );
 const unitPackagePrice = getProductDurationPrice(product, duration);
 const durationMeta = getDurationMeta(duration);

 const handleDurationChange = (next: RentalDuration) => {
 setDuration(next);
 if (bagEntry) {
 updateBagDuration(product.id, next);
 }
 };

 const toggleWishlist = () => {
 if (!product) return;
 try {
 const list = JSON.parse(localStorage.getItem('atelier_wishlist') || '[]') as string[];
 const next = wishlisted
 ? list.filter((id) => id !== product.id)
 : [product.id, ...list];
 localStorage.setItem('atelier_wishlist', JSON.stringify(next));
 setWishlisted(!wishlisted);
 } catch {
 /* ignore */
 }
 };

 return (
 <>
 <div className="mx-auto max-w-[1200px] px-6 py-8">
 {/* Breadcrumb Navigation */}
 <nav
 aria-label="Breadcrumb"
 className="flex items-center justify-between gap-4 border-b border-[#DCD3C6] dark:border-[#37332E] pb-4 text-xs text-[#635B50] dark:text-[#B3A89A]"
 >
 <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
 <button
 type="button"
 onClick={() => setActiveView('catalog')}
 className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-3 py-1.5 font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] hover:text-[#1E3A5F] dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#F2EEE7] cursor-pointer"
 >
 <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
 Back to catalog
 </button>
 <span className="rounded-full bg-[#EDE7DC] dark:bg-[#26231F] px-2 py-0.5 text-[10px] font-medium text-[#635B50] dark:text-[#B3A89A] dark:bg-[#26231F] dark:text-[#B3A89A]">
 {product.category}
 </span>
 <span aria-hidden="true">/</span>
 <span>{product.category}</span>
 <span aria-hidden="true">/</span>
 <span className="truncate text-[#191714] dark:text-[#F2EEE7]">{product.name}</span>
 </div>

 <button
 type="button"
 onClick={async () => {
 try {
 await navigator.clipboard.writeText(
 `${window.location.origin}${window.location.pathname}#/product/${encodeURIComponent(
 product.id
 )}`
 );
 showToast('Link copied to clipboard');
 } catch {
 /* ignore */
 }
 }}
 className="hidden sm:inline font-mono text-[11px] text-[#635B50] dark:text-[#B3A89A] hover:text-[#1E3A5F] cursor-pointer"
 title="Copy link to this item"
 >
 Copy link
 </button>
 <a
 href={`https://wa.me/?text=${encodeURIComponent(
 `${product.name} | ${window.location.origin}${window.location.pathname}#/product/${encodeURIComponent(product.id)}`
 )}`}
 target="_blank"
 rel="noopener noreferrer"
 className="hidden sm:inline font-mono text-[11px] text-[#25D366] dark:text-[#25D366] hover:text-[#1E3A5F] cursor-pointer"
 title="Share on WhatsApp"
 >
 WhatsApp
 </a>
 </nav>

 {/* Main 2-Column Product Page */}
 <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
 {/* Left: Sticky Visual Showcase */}
 <div className="lg:col-span-7">
 <div
 className="group aspect-[4/3] overflow-hidden rounded-2xl bg-[#EDE7DC] dark:bg-[#26231F]"
 style={{
 WebkitMaskImage:
 'linear-gradient(to bottom, black 70%, transparent 100%)',
 maskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
 }}
 >
 <ProductVisual
 imageUrl={product.imageUrl}
 visualPreset={product.visualPreset}
 name={product.name}
 category={product.category}
 dimensions={product.dimensions}
 className="h-full w-full"
 fit="contain"
 />
 </div>
 </div>

 {/* Right: Contiguous Purchase & Specification Module */}
 <div className="lg:col-span-5">
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-7 space-y-6">
 <div>
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 <span>{product.category}</span>
 <span aria-hidden="true"> · </span>
 <span>Supplied by </span>
 {vendor ? (
 <button
 type="button"
 onClick={() => openVendorProfile(vendor.id)}
 className="font-semibold text-[#1E3A5F] underline decoration-[#1E3A5F]/30 underline-offset-4 hover:decoration-[#1E3A5F] cursor-pointer"
 >
 {vendor.kycStatus === 'verified' && (
 <span className="inline-flex items-center gap-0.5 mr-1 text-[#1E3A5F]">
 <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
 <path
 fillRule="evenodd"
 d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.7-9.3a1 1 0 00-1.4-1.4L9 10.6 7.7 9.3a1 1 0 00-1.4 1.4l2 2a1 1 0 001.4 0l3-3z"
 clipRule="evenodd"
 />
 </svg>
 Verified
 </span>
 )}
 {vendor.name}
 </button>
 ) : (
 <span className="font-semibold text-[#191714] dark:text-[#F2EEE7]">Partner Supplier</span>
 )}
 {vendor && (
 <span className="ml-1 text-[#635B50] dark:text-[#B3A89A]">
 · {vendor.city} · Direct contact unlocks after booking
 </span>
 )}
 </p>

 <h1 className="mt-2 font-editorial text-3xl font-semibold leading-tight text-[#191714] dark:text-[#F2EEE7] text-balance md:text-4xl">
 {product.name}
 </h1>

 <p className="mt-3 text-sm leading-relaxed text-[#635B50] dark:text-[#B3A89A]">
 {product.description}
 </p>
 </div>

 {/* Key Specifications */}
 <dl className="space-y-2.5 border-y border-[#DCD3C6] dark:border-[#37332E] py-4 text-xs">
 <div className="flex justify-between gap-4">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Supplier Location</dt>
 <dd className="text-right font-medium text-[#191714] dark:text-[#F2EEE7]">
 {vendor?.city ?? 'Nairobi'}
 </dd>
 </div>
 <div className="flex justify-between gap-4">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Dimensions</dt>
 <dd className="text-right font-medium text-[#191714] dark:text-[#F2EEE7]">
 {product.dimensions}
 </dd>
 </div>
 <div className="flex justify-between gap-4">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Materials</dt>
 <dd className="text-right font-medium text-[#191714] dark:text-[#F2EEE7]">
 {product.material}
 </dd>
 </div>
 <div className="flex justify-between gap-4">
 <dt className="text-[#635B50] dark:text-[#B3A89A]">Available for Dates</dt>
 <dd className="text-right font-mono font-medium text-[#1E3A5F] dark:text-blue-300 tabular-nums">
 {available} of {product.stockQty} units
 </dd>
 </div>
 <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#EDE7DC] dark:bg-[#26231F]">
 <div
 className="h-full rounded-full bg-[#1E3A5F] dark:bg-blue-300 transition-all"
 style={{ width: `${Math.min(100, (available / Math.max(1, product.stockQty)) * 100)}%` }}
 />
 </div>
 </dl>

 {/* Rental Duration Selector */}
 <div>
 <div className="flex items-center justify-between text-xs">
 <span className="font-medium text-[#635B50] dark:text-[#B3A89A]">Rental Duration</span>
 <span className="font-mono text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(unitPackagePrice)} / {durationMeta.unitLabel}
 </span>
 </div>

 <div
 role="group"
 aria-label="Select rental duration"
 className="mt-2 grid grid-cols-3 gap-1 rounded-md bg-[#EDE7DC] dark:bg-[#26231F] p-1"
 >
 {RENTAL_DURATIONS.map((opt) => {
 const active = duration === opt.id;
 return (
 <button
 key={opt.id}
 type="button"
 aria-pressed={active}
 onClick={() => handleDurationChange(opt.id)}
 className={`rounded px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
 active
 ? 'bg-[#FAF7F2] dark:bg-[#1C1A18] text-[#191714] dark:text-[#F2EEE7] '
 : 'text-[#635B50] dark:text-[#B3A89A] hover:text-[#191714] dark:text-[#F2EEE7]'
 }`}
 >
 {opt.label} ({opt.shortLabel})
 </button>
 );
 })}
 </div>
 </div>

 {/* Quantity + Line Estimate */}
 <div className="flex items-center justify-between">
 <div>
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 Line Estimate ({durationMeta.label})
 </p>
 <p className="font-mono text-3xl font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(unitPackagePrice * quantity)}
 </p>
 </div>

 <div className="flex items-center rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F]">
 <button
 type="button"
 aria-label="Decrease quantity"
 onClick={() =>
 setQuantity((q) => Math.max(product.minOrderQty, q - 1))
 }
 className="flex h-11 w-11 items-center justify-center text-[#191714] dark:text-[#F2EEE7] hover:bg-[#EDE7DC] dark:bg-[#26231F] cursor-pointer"
 >
 <Minus className="h-3.5 w-3.5" />
 </button>
 <input
 type="number"
 min={product.minOrderQty}
 value={quantity}
 onChange={(e) =>
 setQuantity(
 Math.max(product.minOrderQty, Number(e.target.value) || 1)
 )
 }
 className="h-11 w-14 bg-transparent text-center font-mono text-sm font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums focus:outline-none"
 />
 <button
 type="button"
 aria-label="Increase quantity"
 onClick={() => setQuantity((q) => q + 1)}
 className="flex h-11 w-11 items-center justify-center text-[#191714] dark:text-[#F2EEE7] hover:bg-[#EDE7DC] dark:bg-[#26231F] cursor-pointer"
 >
 <Plus className="h-3.5 w-3.5" />
 </button>
 </div>
 </div>

 <button
 type="button"
 disabled={available === 0}
 onClick={() => {
 addToBag(product.id, quantity, duration);
 openQuoteBagDrawer();
 }}
 className="hidden lg:block w-full rounded-md bg-[#1E3A5F] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#162D4A] disabled:cursor-not-allowed disabled:bg-[#DCD3C6] disabled:text-[#635B50] dark:text-[#B3A89A] cursor-pointer"
 >
 {available === 0
 ? 'Booked Out on Selected Dates'
 : bagEntry
 ? 'Add More to Quote Bag'
 : 'Add to Quote Bag'}
 </button>
 <div className="hidden lg:flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 {vendor?.kycStatus === 'verified' ? (
 <span className="inline-flex items-center gap-1 font-medium text-[#1E3A5F] dark:text-blue-300">
 <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
 Verified supplier
 </span>
 ) : (
 <span>Partner supplier</span>
 )}
 {vendor && <span>{vendor.city}</span>}
 <span>Final quote includes delivery and setup</span>
 </div>
 <button
 type="button"
 onClick={toggleWishlist}
 className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium text-[#635B50] dark:text-[#B3A89A] hover:text-[#991B1B] cursor-pointer"
 >
 <span aria-hidden="true">{wishlisted ? '♥' : '♡'}</span>
 {wishlisted ? 'Saved' : 'Save for later'}
 </button>

 <p className="text-[11px] leading-relaxed text-[#635B50] dark:text-[#B3A89A]">
 Fulfilled by {vendor?.name ?? 'supplier'}. Final quotation includes
 supplier delivery/setup plus a 1% Ata service charge. Direct supplier
 contacts unlock upon booking confirmation.
 </p>
 </div>
 </div>
 </div>

 {/* More from this supplier */}
 {relatedByVendor.length > 0 && vendor && (
 <section className="mt-14 border-t border-[#DCD3C6] dark:border-[#37332E] pt-10">
 <div className="flex items-baseline justify-between">
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 You may also like
 </h2>
 <button
 type="button"
 onClick={() => openVendorProfile(vendor.id)}
 className="text-xs font-medium text-[#1E3A5F] underline underline-offset-4 cursor-pointer"
 >
 View all from {vendor.name}
 </button>
 </div>

 <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
 {relatedByVendor.map((rel) => (
 <article
 key={rel.id}
 className="group flex flex-col overflow-hidden rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] transition-all duration-200 hover:-translate-y-0.5 hover:"
 >
 <button
 type="button"
 onClick={() => openProductPage(rel.id)}
 className="aspect-[4/3] w-full text-left cursor-pointer"
 >
 <ProductVisual
 imageUrl={rel.imageUrl}
 visualPreset={rel.visualPreset}
 name={rel.name}
 category={rel.category}
 dimensions={rel.dimensions}
 className="h-full w-full"
 />
 </button>
 <div className="p-4">
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">
 <span>{rel.category} · Supplied by </span>
 <button
 type="button"
 onClick={() => openVendorProfile(vendor.id)}
 className="font-medium text-[#1E3A5F] underline decoration-[#1E3A5F]/30 underline-offset-4 hover:decoration-[#1E3A5F] cursor-pointer"
 >
 {vendor.name}
 </button>
 </p>
 <button
 type="button"
 onClick={() => openProductPage(rel.id)}
 className="mt-1 text-left text-sm font-semibold text-[#191714] dark:text-[#F2EEE7] hover:text-[#1E3A5F] cursor-pointer"
 >
 {rel.name}
 </button>
 <p className="mt-2 font-mono text-xs font-medium text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(rel.dailyRate)} / 1-day
 </p>
 </div>
 </article>
 ))}
 </div>
 </section>
 )}

 </div>

 {/* Sticky mobile CTA */}
 <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] px-4 py-3 flex items-center justify-between gap-3 dark:bg-[#1C1A18]">
 <div className="min-w-0">
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A] truncate">
 {durationMeta.label}
 </p>
 <p className="font-mono text-base font-semibold text-[#191714] dark:text-[#F2EEE7] tabular-nums">
 {formatCurrency(unitPackagePrice * quantity)}
 </p>
 </div>
 <button
 type="button"
 disabled={available === 0}
 onClick={() => {
 addToBag(product.id, quantity, duration);
 openQuoteBagDrawer();
 }}
 className="rounded-full bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162D4A] disabled:cursor-not-allowed disabled:bg-[#DCD3C6] disabled:text-[#635B50] dark:text-[#B3A89A] cursor-pointer"
 >
 {available === 0
 ? 'Booked Out'
 : bagEntry
 ? 'Add More'
 : 'Add to Bag'}
 </button>
 </div>
 </>
 );
};
