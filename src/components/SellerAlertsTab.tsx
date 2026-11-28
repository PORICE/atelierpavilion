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
 { label: string; pillClass: string; borderClass: string }
> = {
 overdue_collection: {
 label: 'Overdue Collection',
 pillClass: 'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400',
 borderClass: 'border-rose-500/30 dark:border-rose-500/25',
 },
 collection_today: {
 label: 'Collection Due Today',
 pillClass: 'border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300',
 borderClass: 'border-sky-500/25 dark:border-sky-400/25',
 },
 setup_today: {
 label: 'Setup Scheduled Today',
 pillClass: 'border-[#1E3A5F]/20 bg-[#1E3A5F]/10 text-[#1E3A5F] dark:border-sky-400/20 dark:bg-sky-500/15 dark:text-sky-300',
 borderClass: 'border-slate-200 dark:border-zinc-800',
 },
 upcoming_setup: {
 label: 'Upcoming Setup / Pickup',
 pillClass: 'border-indigo-500/20 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
 borderClass: 'border-slate-200 dark:border-zinc-800',
 },
 custom_reminder: {
 label: 'Shop Operational Reminder',
 pillClass: 'border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300',
 borderClass: 'border-slate-200 dark:border-zinc-800',
 },
};

type AlertFilter = 'all' | 'overdue' | 'today' | 'upcoming' | 'snoozed';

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
 const [urgencyFilter, setUrgencyFilter] = useState<AlertFilter>('all');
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
 return {
 all: allAlerts.length,
 overdue,
 today: dueToday,
 upcoming,
 snoozed,
 };
 }, [allAlerts]);

 const filteredAlerts = useMemo(() => {
 if (urgencyFilter === 'all') return allAlerts;
 if (urgencyFilter === 'snoozed') return allAlerts.filter((a) => a.isSnoozed);
 return allAlerts.filter((a) => {
 if (a.isSnoozed) return false;
 if (urgencyFilter === 'overdue') return a.urgency === 'overdue_collection';
 if (urgencyFilter === 'today') {
 return a.urgency === 'collection_today' || a.urgency === 'setup_today';
 }
 return a.urgency === 'upcoming_setup' || a.urgency === 'custom_reminder';
 });
 }, [allAlerts, urgencyFilter]);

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
 <section className="mt-6 space-y-5">
 {/* Header & Alert Summary */}
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-6 shadow-xs space-y-4">
 <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
 <div>
 <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-sky-400">
 <Bell className="h-3.5 w-3.5" aria-hidden="true" />
 Proactive Setup & Collection Notifications
 </p>
 <h2 className="mt-1 font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 Alerts & Crew Schedule
 </h2>
 <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400 tabular-nums">
 {counts.overdue} overdue collections · {counts.today} setups/pickups
 today · {counts.upcoming} upcoming tasks
 {counts.snoozed > 0 ? ` · ${counts.snoozed} snoozed` : ''}
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2.5 shrink-0">
 <button
 type="button"
 onClick={onJumpToDispatches}
 className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer transition-colors"
 >
 View All Dispatches
 </button>
 <button
 type="button"
 disabled={!canManageDispatches}
 onClick={() => setShowAddReminder((prev) => !prev)}
 className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 cursor-pointer shadow-xs transition-colors"
 >
 <Plus className="h-3.5 w-3.5" aria-hidden="true" />
 {showAddReminder ? 'Close Reminder Form' : 'Add Custom Reminder'}
 </button>
 </div>
 </div>

 {allAlerts.length > 0 && (
 <div
 role="tablist"
 aria-label="Filter alerts by urgency"
 className="flex flex-wrap items-center gap-1.5 border-t border-slate-200 dark:border-zinc-800 pt-4"
 >
 {(
 [
 { id: 'all', label: 'All' },
 { id: 'overdue', label: 'Overdue' },
 { id: 'today', label: 'Due Today' },
 { id: 'upcoming', label: 'Upcoming' },
 { id: 'snoozed', label: 'Snoozed' },
 ] as const
 ).map((tab) => {
 const active = urgencyFilter === tab.id;
 return (
 <button
 key={tab.id}
 type="button"
 role="tab"
 aria-selected={active}
 onClick={() => setUrgencyFilter(tab.id)}
 className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
 active
 ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
 : 'border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700 hover:text-slate-900 dark:hover:text-zinc-100'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`font-mono text-[10px] tabular-nums ${
 active ? 'text-white/75 dark:text-zinc-950/75' : 'text-slate-400 dark:text-zinc-500'
 }`}
 >
 {counts[tab.id]}
 </span>
 </button>
 );
 })}
 </div>
 )}
 </div>

 {/* Inline Custom Reminder Form */}
 {showAddReminder && canManageDispatches && (
 <form
 onSubmit={handleCreateReminder}
 className="rounded-2xl border border-[#1E3A5F]/25 dark:border-sky-400/25 bg-white dark:bg-[#18181B] p-5 space-y-4 shadow-xs"
 >
 <h3 className="font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
 Add Shop Reminder
 </h3>
 <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
 <label className="block sm:col-span-2">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Reminder Title</span>
 <input
 type="text"
 required
 value={remTitle}
 onChange={(e) => setRemTitle(e.target.value)}
 placeholder="e.g. Confirm truck driver for Karen Garden Tent strike"
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Due Date</span>
 <input
 type="date"
 required
 value={remDate}
 onChange={(e) => setRemDate(e.target.value)}
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 <label className="block">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Time</span>
 <input
 type="time"
 value={remTime}
 onChange={(e) => setRemTime(e.target.value)}
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 font-mono text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 <label className="block sm:col-span-4">
 <span className="text-xs text-slate-600 dark:text-zinc-400">Notes (Optional)</span>
 <input
 type="text"
 value={remNotes}
 onChange={(e) => setRemNotes(e.target.value)}
 placeholder="Include crew contact or loading instructions"
 className="mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900/70 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
 />
 </label>
 </div>

 <div className="flex justify-end gap-2.5 border-t border-slate-200 dark:border-zinc-800 pt-3">
 <button
 type="button"
 onClick={() => setShowAddReminder(false)}
 className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer transition-colors"
 >
 Cancel
 </button>
 <button
 type="submit"
 className="inline-flex h-9 items-center rounded-full bg-[#1E3A5F] px-4.5 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer shadow-xs transition-colors"
 >
 Save Reminder
 </button>
 </div>
 </form>
 )}

 {/* Alerts Feed */}
 {allAlerts.length === 0 ? (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-12 text-center shadow-xs">
 <h3 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
 All setups and collections are on schedule
 </h3>
 <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400">
 Upcoming setups within 48 hours, today's pickups, and overdue equipment
 returns appear here automatically.
 </p>
 </div>
 ) : filteredAlerts.length === 0 ? (
 <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-10 text-center space-y-3 shadow-xs">
 <p className="text-sm font-medium text-slate-900 dark:text-zinc-100">
 No alerts in this category
 </p>
 <button
 type="button"
 onClick={() => setUrgencyFilter('all')}
 className="inline-flex h-8 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer"
 >
 Show all alerts
 </button>
 </div>
 ) : (
 <div className="space-y-3.5">
 {filteredAlerts.map((alert) => {
 const meta = URGENCY_META[alert.urgency];
 const dispatch = alert.dispatch;
 const reminder = alert.reminder;

 return (
 <article
 key={alert.id}
 className={`rounded-2xl border bg-white dark:bg-[#18181B] p-5 shadow-xs transition-all ${
 meta.borderClass
 } ${alert.isSnoozed ? 'opacity-65' : ''}`}
 >
 <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
 <div className="space-y-1.5 min-w-0">
 <div className="flex flex-wrap items-center gap-2 text-xs">
 <span
 className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.pillClass}`}
 >
 {meta.label}
 </span>
 <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">
 ·
 </span>
 <span className="inline-flex items-center gap-1 font-mono text-slate-600 dark:text-zinc-400 tabular-nums">
 <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
 {formatDateShort(alert.dueDate)}
 {alert.dueTime ? ` at ${alert.dueTime}` : ''}
 </span>
 {alert.isSnoozed && (
 <>
 <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">
 ·
 </span>
 <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-zinc-400">
 Snoozed
 </span>
 </>
 )}
 </div>

 <h3 className="font-editorial text-xl font-semibold text-slate-900 dark:text-zinc-100">
 {alert.title}
 </h3>
 <p className="text-xs text-slate-600 dark:text-zinc-400">{alert.subtitle}</p>

 {(alert.itemSummary || alert.venueAddress) && (
 <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-900 dark:text-zinc-100">
 {alert.itemSummary && (
 <span className="font-medium tabular-nums">
 Items: {alert.itemSummary}
 </span>
 )}
 {alert.venueAddress && (
 <span className="inline-flex items-center gap-1 text-slate-600 dark:text-zinc-400">
 <MapPin className="h-3 w-3" aria-hidden="true" />
 {alert.venueAddress}
 </span>
 )}
 {alert.renterPhone && (
 <span className="font-mono text-slate-600 dark:text-zinc-400 tabular-nums">
 {alert.renterPhone}
 </span>
 )}
 {typeof alert.quoteValueKes === 'number' && (
 <span className="font-mono font-semibold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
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
 className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-3.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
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
 className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-3.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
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
 className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-3.5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
 >
 <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
 Complete
 </button>
 )}

 <button
 type="button"
 onClick={() => snoozeOperationalAlert(alert.id, 1)}
 className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 whitespace-nowrap cursor-pointer transition-colors"
 >
 <Clock className="h-3 w-3" aria-hidden="true" />
 Snooze 24h
 </button>

 <button
 type="button"
 onClick={() => dismissOperationalAlert(alert.id)}
 className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 hover:border-rose-300 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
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
