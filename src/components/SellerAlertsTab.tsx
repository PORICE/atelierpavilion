import React, { useMemo, useState } from 'react';
import {
 Bell,
 CalendarClock,
 CheckCircle2,
 Clock,
 MapPin,
 PackageCheck,
 Plus,
 Truck,
 X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { Vendor } from '../types/rental';
import {
 AlertUrgency,
 deriveOperationalAlerts,
 getLocalTodayIso,
} from '../utils/operations';
import { formatCurrency, formatDateShort } from '../utils/pricing';

interface SellerAlertsTabProps {
 activeVendor: Vendor;
 canManageDispatches: boolean;
 onJumpToDispatches: () => void;
}

const URGENCY_META: Record<
 AlertUrgency,
 { label: string; labelColor: string; borderClass: string }
> = {
 overdue_collection: {
 label: 'Overdue Collection',
 labelColor: 'text-[#991B1B]',
 borderClass: 'border-[#991B1B]/35',
 },
 collection_today: {
 label: 'Collection Due Today',
 labelColor: 'text-[#7A5D34] dark:text-[#D4B27C]',
 borderClass: 'border-[#7A5D34]/45',
 },
 setup_today: {
 label: 'Setup Scheduled Today',
 labelColor: 'text-[#1E3A5F]',
 borderClass: 'border-[#1E3A5F]/35',
 },
 upcoming_setup: {
 label: 'Upcoming Setup / Pickup',
 labelColor: 'text-[#7A5D34] dark:text-[#D4B27C]',
 borderClass: 'border-[#DCD3C6] dark:border-[#37332E]',
 },
 custom_reminder: {
 label: 'Shop Operational Reminder',
 labelColor: 'text-[#191714] dark:text-[#F2EEE7]',
 borderClass: 'border-[#DCD3C6] dark:border-[#37332E]',
 },
};

export const SellerAlertsTab: React.FC<SellerAlertsTabProps> = ({
 activeVendor,
 canManageDispatches,
 onJumpToDispatches,
}) => {
 const {
 dispatches,
 reminders,
 alertStates,
 updateDispatchStatus,
 addOperationalReminder,
 completeOperationalReminder,
 snoozeOperationalAlert,
 dismissOperationalAlert,
 } = useMarketplace();

 const todayIso = getLocalTodayIso();
 const [showAddReminder, setShowAddReminder] = useState(false);
 const [remTitle, setRemTitle] = useState('');
 const [remDate, setRemDate] = useState(todayIso);
 const [remTime, setRemTime] = useState('09:00');
 const [remNotes, setRemNotes] = useState('');

 const allAlerts = useMemo(
 () =>
 deriveOperationalAlerts({
 vendorId: activeVendor.id,
 dispatches,
 reminders,
 alertStates,
 todayIso,
 }),
 [activeVendor.id, dispatches, reminders, alertStates, todayIso]
 );

 const counts = useMemo(() => {
 let overdue = 0;
 let dueToday = 0;
 let upcoming = 0;
 let snoozed = 0;
 for (const a of allAlerts) {
 if (a.isSnoozed) {
 snoozed += 1;
 continue;
 }
 if (a.urgency === 'overdue_collection') overdue += 1;
 else if (a.urgency === 'collection_today' || a.urgency === 'setup_today')
 dueToday += 1;
 else upcoming += 1;
 }
 return { overdue, dueToday, upcoming, snoozed };
 }, [allAlerts]);

 const handleCreateReminder = (e: React.FormEvent) => {
 e.preventDefault();
 const ok = addOperationalReminder({
 vendorId: activeVendor.id,
 title: remTitle,
 dueDate: remDate,
 dueTime: remTime,
 notes: remNotes,
 });
 if (ok) {
 setRemTitle('');
 setRemNotes('');
 setShowAddReminder(false);
 }
 };

 return (
 <section className="mt-6 space-y-6">
 {/* Header & Alert Summary */}
 <div className="flex flex-col gap-4 rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-6 md:flex-row md:items-center md:justify-between">
 <div>
 <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A5D34] dark:text-[#D4B27C]">
 <Bell className="h-3.5 w-3.5" aria-hidden="true" />
 Proactive Setup & Collection Notifications
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Alerts & Crew Schedule
 </h2>
 <p className="mt-1 text-xs text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {counts.overdue} overdue collections · {counts.dueToday} setups/pickups
 today · {counts.upcoming} upcoming tasks
 {counts.snoozed > 0 ? ` · ${counts.snoozed} snoozed` : ''}
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2.5 shrink-0">
 <button
 type="button"
 onClick={onJumpToDispatches}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] cursor-pointer"
 >
 View All Dispatches
 </button>
 <button
 type="button"
 disabled={!canManageDispatches}
 onClick={() => setShowAddReminder((prev) => !prev)}
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-4 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 {showAddReminder ? 'Close Reminder Form' : 'Add Custom Reminder'}
 </button>
 </div>
 </div>

 {/* Inline Custom Reminder Form */}
 {showAddReminder && canManageDispatches && (
 <form
 onSubmit={handleCreateReminder}
 className="rounded-sm border border-[#1E3A5F]/30 bg-[#FAF7F2] dark:bg-[#1C1A18] p-5 space-y-4"
 >
 <h3 className="font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 Add Shop Reminder
 </h3>
 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
 <label className="block sm:col-span-2">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Reminder Title</span>
 <input
 type="text"
 required
 value={remTitle}
 onChange={(e) => setRemTitle(e.target.value)}
 placeholder="e.g. Confirm truck driver for Karen Garden Tent strike"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Due Date</span>
 <input
 type="date"
 required
 value={remDate}
 onChange={(e) => setRemDate(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 <label className="block">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Time</span>
 <input
 type="time"
 value={remTime}
 onChange={(e) => setRemTime(e.target.value)}
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 font-mono text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 <label className="block sm:col-span-4">
 <span className="text-xs text-[#635B50] dark:text-[#B3A89A]">Notes (Optional)</span>
 <input
 type="text"
 value={remNotes}
 onChange={(e) => setRemNotes(e.target.value)}
 placeholder="Include crew contact or loading instructions"
 className="mt-1 w-full rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-sm text-[#191714] dark:text-[#F2EEE7] focus:border-[#1E3A5F] focus:outline-none"
 />
 </label>
 </div>

 <div className="flex justify-end gap-2.5">
 <button
 type="button"
 onClick={() => setShowAddReminder(false)}
 className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3.5 py-1.5 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] cursor-pointer"
 >
 Cancel
 </button>
 <button
 type="submit"
 className="rounded-md bg-[#1E3A5F] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer"
 >
 Save Reminder
 </button>
 </div>
 </form>
 )}

 {/* Alerts Feed */}
 {allAlerts.length === 0 ? (
 <div className="rounded-sm border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] p-12 text-center">
 <h3 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 All setups and collections are on schedule
 </h3>
 <p className="mt-2 text-sm text-[#635B50] dark:text-[#B3A89A]">
 Upcoming setups within 48 hours, today's pickups, and overdue equipment
 returns appear here automatically.
 </p>
 </div>
 ) : (
 <div className="space-y-3.5">
 {allAlerts.map((alert) => {
 const meta = URGENCY_META[alert.urgency];
 const dispatch = alert.dispatch;
 const reminder = alert.reminder;

 return (
 <article
 key={alert.id}
 className={`rounded-sm border bg-[#FAF7F2] dark:bg-[#1C1A18] p-5 transition-opacity ${
 meta.borderClass
 } ${alert.isSnoozed ? 'opacity-65' : ''}`}
 >
 <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
 <div className="space-y-1.5 min-w-0">
 <div className="flex flex-wrap items-center gap-2 text-xs">
 <span className={`font-semibold ${meta.labelColor}`}>
 {meta.label}
 </span>
 <span aria-hidden="true" className="text-[#DCD3C6]">
 ·
 </span>
 <span className="inline-flex items-center gap-1 font-mono text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
 {formatDateShort(alert.dueDate)}
 {alert.dueTime ? ` at ${alert.dueTime}` : ''}
 </span>
 {alert.isSnoozed && (
 <>
 <span aria-hidden="true" className="text-[#DCD3C6]">
 ·
 </span>
 <span className="text-[#635B50] dark:text-[#B3A89A]">Snoozed</span>
 </>
 )}
 </div>

 <h3 className="font-editorial text-xl font-semibold text-[#191714] dark:text-[#F2EEE7]">
 {alert.title}
 </h3>
 <p className="text-xs text-[#635B50] dark:text-[#B3A89A]">{alert.subtitle}</p>

 {(alert.itemSummary || alert.venueAddress) && (
 <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#191714] dark:text-[#F2EEE7]">
 {alert.itemSummary && (
 <span className="font-medium tabular-nums">
 Items: {alert.itemSummary}
 </span>
 )}
 {alert.venueAddress && (
 <span className="inline-flex items-center gap-1 text-[#635B50] dark:text-[#B3A89A]">
 <MapPin className="h-3 w-3" aria-hidden="true" />
 {alert.venueAddress}
 </span>
 )}
 {alert.renterPhone && (
 <span className="font-mono text-[#635B50] dark:text-[#B3A89A] tabular-nums">
 {alert.renterPhone}
 </span>
 )}
 {typeof alert.quoteValueKes === 'number' && (
 <span className="font-mono font-semibold text-[#1E3A5F] tabular-nums">
 Value {formatCurrency(alert.quoteValueKes)}
 </span>
 )}
 </div>
 )}
 </div>

 <div className="flex flex-wrap items-center gap-2 shrink-0">
 {dispatch && dispatch.status === 'scheduled' && (
 <button
 type="button"
 disabled={!canManageDispatches}
 onClick={() =>
 updateDispatchStatus(dispatch.id, 'out_on_site')
 }
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap cursor-pointer"
 >
 <Truck className="h-3.5 w-3.5" aria-hidden="true" />
 Mark Set Up
 </button>
 )}

 {dispatch &&
 (dispatch.status === 'out_on_site' ||
 dispatch.status === 'collection_due') && (
 <button
 type="button"
 disabled={!canManageDispatches}
 onClick={() =>
 updateDispatchStatus(dispatch.id, 'returned')
 }
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap cursor-pointer"
 >
 <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
 Mark Collected
 </button>
 )}

 {reminder && (
 <button
 type="button"
 disabled={!canManageDispatches}
 onClick={() => completeOperationalReminder(reminder.id)}
 className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap cursor-pointer"
 >
 <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
 Complete
 </button>
 )}

 <button
 type="button"
 onClick={() => snoozeOperationalAlert(alert.id, 1)}
 className="inline-flex items-center gap-1 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-3 py-2 text-xs font-medium text-[#191714] dark:text-[#F2EEE7] hover:border-[#1E3A5F] whitespace-nowrap cursor-pointer"
 >
 <Clock className="h-3 w-3" aria-hidden="true" />
 Snooze 24h
 </button>

 <button
 type="button"
 onClick={() => dismissOperationalAlert(alert.id)}
 className="inline-flex items-center gap-1 rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] dark:bg-[#1C1A18] px-2.5 py-2 text-xs text-[#635B50] dark:text-[#B3A89A] hover:text-[#991B1B] cursor-pointer"
 aria-label={`Dismiss ${alert.title}`}
 >
 <X className="h-3.5 w-3.5" aria-hidden="true" />
 </button>
 </div>
 </div>
 </article>
 );
 })}
 </div>
 )}
 </section>
 );
};
