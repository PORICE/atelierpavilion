import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Plus,
  Truck,
  X,
  Phone,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { Vendor } from '../types/rental';
import {
  AlertUrgency,
  deriveOperationalAlerts,
  getLocalTodayIso,
} from '../utils/operations';
import { formatCurrency, formatDateShort } from '../utils/pricing';
import { AP_SURFACES } from '../utils/designTokens';

interface SellerAlertsTabProps {
  activeVendor: Vendor;
  canManageDispatches: boolean;
  onJumpToDispatches: () => void;
}

const URGENCY_META: Record<
  AlertUrgency,
  {
    label: string;
    pillClass: string;
    cardBorder: string;
    iconBg: string;
    Icon: LucideIcon;
    isUrgentRed?: boolean;
  }
> = {
  overdue_collection: {
    label: 'OVERDUE',
    pillClass: 'bg-[#DC2626] text-white font-bold animate-pulse shadow-sm',
    cardBorder: 'border-l-4 border-l-[#DC2626] border-[#DC2626]/40 bg-[#FEF2F2] dark:bg-[#450A0A]/60 ring-1 ring-[#DC2626]/30 dark:border-[#F87171]/40',
    iconBg: 'bg-[#DC2626] text-white',
    Icon: AlertTriangle,
    isUrgentRed: true,
  },
  collection_today: {
    label: 'Collection Today',
    pillClass: 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24] font-bold border border-[#D97706]/35',
    cardBorder: 'border-l-4 border-l-[#D97706] border-[#E2E8F0] dark:border-[#1F2937]',
    iconBg: 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24]',
    Icon: Clock,
  },
  setup_today: {
    label: 'Setup Today',
    pillClass: 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF] font-bold border border-[#0F766E]/30',
    cardBorder: 'border-l-4 border-l-[#0F766E] border-[#E2E8F0] dark:border-[#1F2937]',
    iconBg: 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]',
    Icon: Truck,
  },
  upcoming_setup: {
    label: 'Upcoming',
    pillClass: 'bg-[#F1F5F9] text-[#475569] dark:bg-[#1F2937] dark:text-[#94A3B8] font-semibold border border-[#E2E8F0] dark:border-[#1F2937]',
    cardBorder: 'border-l-4 border-l-[#64748B]/40 border-[#E2E8F0] dark:border-[#1F2937]',
    iconBg: 'bg-[#F1F5F9] text-[#475569] dark:bg-[#1F2937] dark:text-[#94A3B8]',
    Icon: CalendarClock,
  },
  custom_reminder: {
    label: 'Reminder',
    pillClass: 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF] font-semibold border border-[#0F766E]/30',
    cardBorder: 'border-l-4 border-l-[#14B8A6] border-[#E2E8F0] dark:border-[#1F2937]',
    iconBg: 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]',
    Icon: Bell,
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
  const [showAddReminderModal, setShowAddReminderModal] = useState(false);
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
      setShowAddReminderModal(false);
    }
  };

  return (
    <section className="mt-6 space-y-6 pb-20">
      {/* High-Impact Overdue Emergency Banner */}
      {counts.overdue > 0 && (
        <div className="rounded-[var(--ap-radius-xl,12px)] border-2 border-[#DC2626] dark:border-[#F87171] bg-[#FEF2F2] dark:bg-[#450A0A]/60 p-4 sm:p-5 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--ap-radius-lg,10px)] bg-[#DC2626] text-white shadow-md animate-bounce">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-[var(--ap-radius-sm,4px)] bg-[#DC2626] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white uppercase tracking-wider">
                  Action Required
                </span>
                <span className="font-mono text-xs font-bold text-[#B91C1C] dark:text-[#F87171] tabular-nums">
                  {counts.overdue} Overdue
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Items past return date.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setUrgencyFilter('overdue')}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] bg-[#DC2626] px-5 text-xs font-bold text-white shadow-md hover:bg-[#B91C1C] transition-colors cursor-pointer"
          >
            View {counts.overdue} Overdue →
          </button>
        </div>
      )}

      {/* Top 3 High-Visibility Operational Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Card 1: Overdue Collections */}
        <div
          onClick={() => setUrgencyFilter('overdue')}
          className={`p-5 rounded-[var(--ap-radius-xl,12px)] border cursor-pointer transition-all ${
            counts.overdue > 0
              ? 'border-[#DC2626]/60 dark:border-[#F87171]/60 bg-[#FEF2F2] dark:bg-[#450A0A]/60 ring-2 ring-[#DC2626]/20 shadow-md'
              : 'border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
              Overdue
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] bg-[#DC2626] text-white font-mono text-sm font-bold shadow-sm">
              {counts.overdue}
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#B91C1C] dark:text-[#F87171] tabular-nums">
            {counts.overdue}
          </p>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
            {counts.overdue > 0 ? 'Dispatch crew now' : 'None overdue'}
          </p>
        </div>

        {/* Card 2: Due Today */}
        <div
          onClick={() => setUrgencyFilter('today')}
          className="p-5 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] cursor-pointer hover:border-[#D97706] transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24]">
              Due Today
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] bg-[#FFFBEB] dark:bg-[#451A03]/50 text-[#B45309] dark:text-[#FBBF24] font-mono text-sm font-bold">
              {counts.today}
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
            {counts.today}
          </p>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
            Setups &amp; returns
          </p>
        </div>

        {/* Card 3: Upcoming Tasks */}
        <div
          onClick={() => setUrgencyFilter('upcoming')}
          className="p-5 rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] cursor-pointer hover:border-[#0F766E] dark:hover:border-[#14B8A6] transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              Upcoming
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 text-[#0F766E] dark:text-[#2DD4BF] font-mono text-sm font-bold">
              {counts.upcoming}
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
            {counts.upcoming}
          </p>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
            Confirmed pipeline
          </p>
        </div>
      </div>

      {/* Control Bar & Filter Tabs */}
      <div className={`p-4 sm:p-5 ${AP_SURFACES.card} flex flex-col md:flex-row md:items-center md:justify-between gap-4`}>
        <div
          role="tablist"
          aria-label="Filter alerts by urgency"
          className="flex flex-wrap items-center gap-2"
        >
          {[
            { id: 'all' as const, label: 'All', count: counts.all, isRed: false },
            { id: 'overdue' as const, label: 'Overdue', count: counts.overdue, isRed: true },
            { id: 'today' as const, label: 'Today', count: counts.today, isRed: false },
            { id: 'upcoming' as const, label: 'Upcoming', count: counts.upcoming, isRed: false },
            { id: 'snoozed' as const, label: 'Snoozed', count: counts.snoozed, isRed: false },
          ].map((tab) => {
            const active = urgencyFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setUrgencyFilter(tab.id)}
                className={`inline-flex items-center gap-2 rounded-[var(--ap-radius-md,8px)] px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? tab.isRed && counts.overdue > 0
                      ? 'bg-[#DC2626] text-white shadow-sm'
                      : 'bg-[#0F766E] text-white dark:bg-[#14B8A6] dark:text-[#090D16] shadow-sm'
                    : tab.isRed && counts.overdue > 0
                      ? 'border border-[#DC2626]/50 bg-[#FEF2F2] dark:bg-[#450A0A]/60 text-[#B91C1C] dark:text-[#F87171] font-bold'
                      : 'border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-[var(--ap-radius-sm,4px)] px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active
                      ? 'bg-white/20 text-current font-bold'
                      : tab.isRed && counts.overdue > 0
                        ? 'bg-[#DC2626] text-white font-bold'
                        : 'bg-[#E2E8F0] dark:bg-[#1F2937] text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onJumpToDispatches}
            className={`inline-flex h-9 items-center rounded-[var(--ap-radius-lg,10px)] px-4 text-xs font-semibold ${AP_SURFACES.btnNeutral}`}
          >
            Dispatches →
          </button>
          <button
            type="button"
            disabled={!canManageDispatches}
            onClick={() => setShowAddReminderModal(true)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-4 text-xs font-bold ${AP_SURFACES.btnPrimary}`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Reminder</span>
          </button>
        </div>
      </div>

      {/* Add Reminder Modal Dialog */}
      {showAddReminderModal && canManageDispatches && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-sm animate-in fade-in">
          <form
            onSubmit={handleCreateReminder}
            className="w-full max-w-lg rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] pb-3">
              <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                New Reminder
              </h3>
              <button
                type="button"
                onClick={() => setShowAddReminderModal(false)}
                className="rounded-[var(--ap-radius-md,8px)] p-1 text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3.5">
              <label className="block">
                <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                  Title
                </span>
                <input
                  type="text"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="e.g. Confirm driver for Karen tent strike"
                  className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    Due Date
                  </span>
                  <input
                    type="date"
                    required
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input}`}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    Due Time
                  </span>
                  <input
                    type="time"
                    value={remTime}
                    onChange={(e) => setRemTime(e.target.value)}
                    className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input}`}
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                  Notes
                </span>
                <textarea
                  rows={3}
                  value={remNotes}
                  onChange={(e) => setRemNotes(e.target.value)}
                  placeholder="Gate pass, contact, or crew notes..."
                  className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#1F2937]">
              <button
                type="button"
                onClick={() => setShowAddReminderModal(false)}
                className={`rounded-[var(--ap-radius-lg,10px)] px-4 py-2 text-xs font-semibold ${AP_SURFACES.btnNeutral}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`rounded-[var(--ap-radius-lg,10px)] px-5 py-2 text-xs font-bold ${AP_SURFACES.btnPrimary}`}
              >
                Save Reminder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modern High-Visibility Alert Feed */}
      {allAlerts.length === 0 ? (
        <div className={`${AP_SURFACES.card} p-12 text-center rounded-[var(--ap-radius-xl,12px)]`}>
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            All Clear
          </h3>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto">
            No overdue collections or pending dispatches.
          </p>
        </div>
      ) : filteredAlerts.length === 0 ? (
        <div className={`${AP_SURFACES.card} p-8 text-center rounded-[var(--ap-radius-xl,12px)]`}>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            No alerts in "{urgencyFilter}".
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAlerts.map((alert) => {
            const meta = URGENCY_META[alert.urgency] ?? URGENCY_META.custom_reminder;
            const IconComponent = meta.Icon;
            return (
              <div
                key={alert.id}
                className={`rounded-[var(--ap-radius-xl,12px)] border p-5 sm:p-6 transition-all ${meta.cardBorder} ${AP_SURFACES.card} shadow-sm hover:shadow-md`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--ap-radius-lg,10px)] shadow-sm ${meta.iconBg}`}>
                      <IconComponent className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-[var(--ap-radius-sm,4px)] px-2.5 py-0.5 font-mono text-[11px] ${meta.pillClass}`}>
                          {meta.label}
                        </span>
                        {alert.isSnoozed && (
                          <span className="rounded-[var(--ap-radius-sm,4px)] bg-[#FFFBEB] dark:bg-[#451A03]/50 border border-[#D97706]/30 px-2 py-0.5 text-[10px] font-bold text-[#B45309] dark:text-[#FBBF24]">
                            Snoozed
                          </span>
                        )}
                        <span className="font-mono text-xs font-semibold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                          {formatDateShort(alert.dueDate)} {alert.dueTime ? `· ${alert.dueTime}` : ''}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                        {alert.title}
                      </h3>

                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-2xl">
                        {alert.subtitle}
                      </p>

                      {alert.itemSummary && (
                        <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                          <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{alert.itemSummary}</span>
                        </p>
                      )}

                      {alert.venueAddress && (
                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {alert.venueAddress}
                          </span>
                          {alert.renterPhone && (
                            <a
                              href={`tel:${alert.renterPhone}`}
                              className="inline-flex items-center gap-1 font-medium hover:underline text-[#0F172A] dark:text-[#F8FAFC]"
                            >
                              <Phone className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                              {alert.renterPhone} {alert.renterName ? `(${alert.renterName})` : ''}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 sm:flex-col sm:items-end">
                    {alert.dispatch && (
                      <button
                        type="button"
                        disabled={!canManageDispatches}
                        onClick={() => updateDispatchStatus(alert.dispatch!.id, 'returned')}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-4 text-xs font-bold ${AP_SURFACES.btnSuccess} shadow-sm`}
                      >
                        <PackageCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Mark Returned</span>
                      </button>
                    )}

                    {alert.reminder && !alert.reminder.completed && (
                      <button
                        type="button"
                        disabled={!canManageDispatches}
                        onClick={() => completeOperationalReminder(alert.reminder!.id)}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-4 text-xs font-bold ${AP_SURFACES.btnSuccess} shadow-sm`}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Complete</span>
                      </button>
                    )}

                    <div className="flex items-center gap-1.5 pt-1">
                      {!alert.isSnoozed && (
                        <button
                          type="button"
                          disabled={!canManageDispatches}
                          onClick={() => snoozeOperationalAlert(alert.id, 24)}
                          className={`inline-flex h-8 items-center rounded-[var(--ap-radius-md,8px)] px-3 text-xs font-medium ${AP_SURFACES.btnNeutral}`}
                          title="Snooze for 24 hours"
                        >
                          Snooze 24h
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!canManageDispatches}
                        onClick={() => dismissOperationalAlert(alert.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:border-[#DC2626]/40 cursor-pointer transition-colors"
                        title="Dismiss alert"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
