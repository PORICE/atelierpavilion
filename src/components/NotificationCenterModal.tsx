import React, { useMemo, useRef } from 'react';
import { Bell, Calendar, CheckCircle2, Clock, MapPin, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { deriveOperationalAlerts, getLocalTodayIso } from '../utils/operations';
import { formatCurrency, formatDateShort } from '../utils/pricing';
import { useFocusTrap } from '../utils/focusTrap';

interface NotificationCenterModalProps {
 isOpen: boolean;
 onClose: () => void;
}

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
 isOpen,
 onClose,
}) => {
 const {
 vendors,
 activeVendorId,
 dispatches,
 reminders,
 alertStates,
 quoteRequests,
 snoozeOperationalAlert,
 dismissOperationalAlert,
 completeOperationalReminder,
 updateDispatchStatus,
 openQuoteExportPage,
 setActiveView,
 setSellerTab,
 setSelectedQuoteId,
 setActiveVendorId,
 } = useMarketplace();

 const activeVendor = useMemo(
 () => vendors.find((v) => v.id === activeVendorId) ?? vendors[0],
 [vendors, activeVendorId]
 );

 const todayIso = getLocalTodayIso();

 const operationalAlerts = useMemo(() => {
 if (!activeVendor) return [];
 return deriveOperationalAlerts({
 vendorId: activeVendor.id,
 dispatches,
 reminders,
 alertStates,
 todayIso,
 });
 }, [activeVendor, dispatches, reminders, alertStates, todayIso]);

 const customerQuotes = useMemo(() => {
 return quoteRequests.filter((q) => q.status === 'quote_ready' || q.status === 'accepted');
 }, [quoteRequests]);

 const dialogRef = useRef<HTMLDivElement>(null);

 useFocusTrap(isOpen, dialogRef, onClose);

 if (!isOpen) return null;

 return (
 <div
 role="dialog"
 aria-modal="true"
 aria-label="Notification Center"
 className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
 >
 <div ref={dialogRef} tabIndex={-1} className="relative w-full max-w-lg rounded-xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 dark:border-[#37332E] dark:bg-[#1C1A18] dark:text-[#F2EEE7] max-h-[85vh] flex flex-col">
 <div className="flex items-center justify-between border-b border-[#DCD3C6] dark:border-[#37332E] pb-4 dark:border-[#37332E]">
 <div className="flex items-center gap-2">
 <Bell className="h-5 w-5 text-[#7A5D34] dark:text-[#D4B27C]" aria-hidden="true" />
 <h2 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Notification Center
 </h2>
 </div>
 <button
 type="button"
 onClick={onClose}
 className="rounded-full p-1 text-[#635B50] dark:text-[#B3A89A] hover:bg-[#EDE7DC] dark:bg-[#26231F] hover:text-[#191714] dark:text-[#F2EEE7] dark:hover:bg-[#26231F] dark:hover:text-white cursor-pointer"
 aria-label="Close notifications"
 >
 <X className="h-5 w-5" aria-hidden="true" />
 </button>
 </div>

 <div className="my-4 flex-1 overflow-y-auto space-y-4 pr-1">
 {/* Section 1: Customer Booking & Quote Updates */}
 <div>
 <h3 className="text-xs font-semibold tracking-wide text-[#7A5D34] dark:text-[#D4B27C] uppercase">
 Customer Bookings & Quotations ({customerQuotes.length})
 </h3>
 {customerQuotes.length === 0 ? (
 <p className="mt-2 text-xs text-[#635B50] dark:text-[#B3A89A]">
 No recent quotation updates.
 </p>
 ) : (
 <div className="mt-2 space-y-2">
 {customerQuotes.slice(0, 4).map((q) => (
 <div
 key={q.id}
 className="flex items-center justify-between gap-3 rounded-sm border border-[#EDE7DC] bg-[#F6F2EC] dark:bg-[#26231F] p-3 text-xs dark:border-[#2E2A25] dark:bg-[#26231F]"
 >
 <div>
 <p className="font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {q.eventContext.eventName}
 </p>
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 {q.id} · {formatDateShort(q.eventContext.startDate)} ·{' '}
 {q.status === 'accepted' ? 'Booking Confirmed' : 'Quote Ready'}
 </p>
 </div>
 <button
 type="button"
 onClick={() => {
 onClose();
 openQuoteExportPage(q.id);
 }}
 className="rounded bg-[#1E3A5F] px-3 py-1.5 font-medium text-white hover:bg-[#162D4A] whitespace-nowrap cursor-pointer"
 >
 View Quote
 </button>
 </div>
 ))}
 </div>
 )}
 </div>

 {/* Section 2: Vendor Operational Alerts & Reminders */}
 <div className="border-t border-[#DCD3C6] dark:border-[#37332E] pt-4 dark:border-[#37332E]">
 <h3 className="text-xs font-semibold tracking-wide text-[#7A5D34] dark:text-[#D4B27C] uppercase">
 {activeVendor.name} Operational Alerts ({operationalAlerts.length})
 </h3>
 {operationalAlerts.length === 0 ? (
 <p className="mt-2 text-xs text-[#635B50] dark:text-[#B3A89A]">
 All setups and collections are on schedule.
 </p>
 ) : (
 <div className="mt-2 space-y-2.5">
 {operationalAlerts.slice(0, 5).map((alert) => (
 <div
 key={alert.id}
 className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-3 text-xs space-y-2 dark:border-[#37332E] dark:bg-[#1C1A18]"
 >
 <div className="flex items-start justify-between gap-2">
 <div>
 <p className="font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {alert.title}
 </p>
 <p className="text-[11px] text-[#635B50] dark:text-[#B3A89A]">
 {alert.subtitle}
 </p>
 </div>
 <span className="font-mono text-[11px] text-[#7A5D34] dark:text-[#D4B27C] tabular-nums shrink-0">
 {formatDateShort(alert.dueDate)}
 </span>
 </div>

 <div className="flex items-center justify-end gap-2 pt-1">
 {alert.dispatch && alert.dispatch.status === 'scheduled' && (
 <button
 type="button"
 onClick={() => {
 updateDispatchStatus(alert.dispatch!.id, 'out_on_site');
 }}
 className="rounded bg-[#1E3A5F] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Mark Set Up
 </button>
 )}
 {alert.dispatch &&
 (alert.dispatch.status === 'out_on_site' ||
 alert.dispatch.status === 'collection_due') && (
 <button
 type="button"
 onClick={() => {
 updateDispatchStatus(alert.dispatch!.id, 'returned');
 }}
 className="rounded bg-[#1E3A5F] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Mark Collected
 </button>
 )}
 {alert.reminder && (
 <button
 type="button"
 onClick={() => {
 completeOperationalReminder(alert.reminder!.id);
 }}
 className="rounded bg-[#1E3A5F] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Complete
 </button>
 )}
 <button
 type="button"
 onClick={() => {
 onClose();
 setActiveVendorId(activeVendor.id);
 setSellerTab('alerts');
 setActiveView('seller_studio');
 }}
 className="rounded border border-[#DCD3C6] dark:border-[#37332E] px-2.5 py-1 text-[11px] font-medium text-[#191714] dark:text-[#F2EEE7] dark:border-[#37332E] dark:text-[#F2EEE7] cursor-pointer"
 >
 Open Alerts
 </button>
 </div>
 </div>
 ))}
 </div>
 )}
 </div>
 </div>

 <div className="border-t border-[#DCD3C6] dark:border-[#37332E] pt-3 text-right dark:border-[#37332E]">
 <button
 type="button"
 onClick={onClose}
 className="rounded-md bg-[#F6F2EC] dark:bg-[#26231F] border border-[#DCD3C6] dark:border-[#37332E] px-4 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] dark:border-[#37332E] dark:bg-[#26231F] dark:text-[#F2EEE7] cursor-pointer"
 >
 Close
 </button>
 </div>
 </div>
 </div>
 );
};
