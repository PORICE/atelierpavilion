import React, { useRef } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatCurrency, getDurationMeta, getProductDurationPrice } from '../utils/pricing';
import { useFocusTrap } from '../utils/focusTrap';
import { ProductVisual } from './ProductVisual';

export const QuoteBagDrawer: React.FC = () => {
 const drawerRef = useRef<HTMLElement>(null);
 const closeButtonRef = useRef<HTMLButtonElement>(null);

 const {
 isQuoteBagOpen,
 closeQuoteBagDrawer,
 quoteBag,
 products,
 updateBagQuantity,
 removeFromBag,
 openQuoteBagPage,
 totalBagCount,
 } = useMarketplace();

 useFocusTrap(isQuoteBagOpen, drawerRef, closeQuoteBagDrawer);

 if (!isQuoteBagOpen) return null;

 const bagTotal = quoteBag.reduce((sum, item) => {
 const product = products.find((p) => p.id === item.productId);
 if (!product) return sum;
 return sum + getProductDurationPrice(product, item.duration) * item.quantity;
 }, 0);

 return (
 <div
 className="no-print fixed inset-0 z-50 flex justify-end bg-black/50"
 onMouseDown={(e) => {
 if (e.target === e.currentTarget) closeQuoteBagDrawer();
 }}
 >
 <aside
 ref={drawerRef}
 tabIndex={-1}
 role="dialog"
 aria-modal="true"
 aria-labelledby="quote-drawer-title"
 className="flex h-full w-full max-w-md flex-col border-l border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18]"
 >
 <div className="flex items-center justify-between gap-4 border-b border-[#DCD3C6] dark:border-[#37332E] px-5 py-4">
 <div>
 <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A5D34] dark:text-[#D4B27C]">
 Event quote
 </p>
 <h2 id="quote-drawer-title" className="mt-1 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Quote Bag ({totalBagCount})
 </h2>
 </div>
 <button
 ref={closeButtonRef}
 type="button"
 onClick={closeQuoteBagDrawer}
 aria-label="Close quote bag"
 className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCD3C6] dark:border-[#37332E] text-[#635B50] dark:text-[#B3A89A] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] cursor-pointer"
 >
 <X className="h-4 w-4" aria-hidden="true" />
 </button>
 </div>

 <div className="flex-1 overflow-y-auto px-5 py-4">
 {quoteBag.length === 0 ? (
 <div className="flex h-full flex-col items-center justify-center text-center">
 <ShoppingBag className="h-10 w-10 text-[#7A5D34]" aria-hidden="true" />
 <p className="mt-3 font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Your quote bag is empty
 </p>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A]">
 Add rentals from the catalog to start a quotation.
 </p>
 </div>
 ) : (
 <ul className="divide-y divide-[#DCD3C6] dark:divide-[#37332E]">
 {quoteBag.map((item) => {
 const product = products.find((p) => p.id === item.productId);
 if (!product) return null;
 const unitPrice = getProductDurationPrice(product, item.duration);
 return (
 <li key={item.productId} className="flex gap-3 py-4">
 <div className="h-16 w-20 shrink-0 overflow-hidden rounded-md bg-[#EDE7DC] dark:bg-[#26231F]">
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
 <div className="min-w-0 flex-1">
 <p className="truncate text-xs font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {product.name}
 </p>
 <p className="mt-0.5 font-mono text-[11px] text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {formatCurrency(unitPrice)} / {getDurationMeta(item.duration).unitLabel}
 </p>
 <div className="mt-2 flex items-center gap-2">
 <div className="inline-flex items-center rounded-full border border-[#DCD3C6] dark:border-[#37332E]">
 <button
 type="button"
 onClick={() => updateBagQuantity(item.productId, item.quantity - 1)}
 aria-label={`Decrease ${product.name} quantity`}
 className="flex h-7 w-7 items-center justify-center text-sm text-[#635B50] dark:text-[#B3A89A] cursor-pointer"
 >
 −
 </button>
 <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums text-[#191714] dark:text-[#F2EEE7]">
 {item.quantity}
 </span>
 <button
 type="button"
 onClick={() => updateBagQuantity(item.productId, item.quantity + 1)}
 aria-label={`Increase ${product.name} quantity`}
 className="flex h-7 w-7 items-center justify-center text-sm text-[#635B50] dark:text-[#B3A89A] cursor-pointer"
 >
 +
 </button>
 </div>
 <button
 type="button"
 onClick={() => removeFromBag(item.productId)}
 className="text-[11px] font-medium text-[#635B50] underline dark:text-[#B3A89A] cursor-pointer"
 >
 Remove
 </button>
 </div>
 </div>
 <p className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[#191714] dark:text-[#F2EEE7]">
 {formatCurrency(unitPrice * item.quantity)}
 </p>
 </li>
 );
 })}
 </ul>
 )}
 </div>

 <div className="border-t border-[#DCD3C6] dark:border-[#37332E] px-5 py-4">
 <div className="flex items-baseline justify-between">
 <span className="text-xs font-medium text-[#635B50] dark:text-[#B3A89A]">Estimated total</span>
 <span className="font-mono text-xl font-semibold tabular-nums text-[#191714] dark:text-[#F2EEE7]">
 {formatCurrency(bagTotal)}
 </span>
 </div>
 <button
 type="button"
 onClick={openQuoteBagPage}
 disabled={quoteBag.length === 0}
 className="mt-3 w-full rounded-md bg-[#1E3A5F] px-4 py-3 text-xs font-semibold text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 Review full quote
 </button>
 <button
 type="button"
 onClick={closeQuoteBagDrawer}
 className="mt-2 w-full rounded-md px-4 py-2 text-xs font-medium text-[#635B50] dark:text-[#B3A89A] hover:bg-[#EDE7DC] dark:hover:bg-[#26231F] cursor-pointer"
 >
 Continue browsing
 </button>
 </div>
 </aside>
 </div>
 );
};
