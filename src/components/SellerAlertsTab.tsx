import React, { useMemo, useState } from 'react';
import {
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
  { label: string; pillClass: string; borderClass: string; Icon: LucideIcon }
> = {
  overdue_collection: {
    label: 'Overdue Collection',
    pillClass:
      'border-[#F05252]/35 bg-[#F05252]/12 text-[#B42318] dark:border-[#F05252]/40 dark:bg-[#F05252]/20 dark:text-[#FCA5A5]',
    borderClass: 'border-[#F05252]/40 dark:border-[#F05252]/35',
    Icon: AlertTriangle,
  },
  collection_today: {
    label: 'Collection Due Today',
    pillClass:
      'border-[#FFC247]/55 bg-[#FFC247]/22 text-[#7A5100] dark:border-[#FFC247]/45 dark:bg-[#FFC247]/20 dark:text-[#FFD67A]',
    borderClass: 'border-[#FFC247]/65 dark:border-[#FFC247]/40',
    Icon: Clock,
  },
  setup_today: {
    label: 'Setup Scheduled Today',
    pillClass:
      'border-[#3157E8]/25 bg-[#3157E8]/10 text-[#2545C7] dark:border-[#3157E8]/40 dark:bg-[#3157E8]/20 dark:text-[#9DB2FF]',
    borderClass: 'border-[#3157E8]/30 dark:border-[#3157E8]/35',
    Icon: Truck,
  },
  upcoming_setup: {
    label: 'Upcoming Setup / Pickup',
    pillClass:
      'border-[#8055D9]/30 bg-[#8055D9]/12 text-[#5E35B1] dark:border-[#8055D9]/40 dark:bg-[#8055D9]/22 dark:text-[#C5ADFF]',
    borderClass: 'border-[#CBD2DE] dark:border-[#272B36]',
    Icon: CalendarClock,
  },
  custom_reminder: {
    label: 'Shop Operational Reminder',
    pillClass:
      'border-[#DDE1EA] bg-[#CBD2DE] text-[#20232B] dark:border-[#363B49] dark:bg-[#272B36] dark:text-[#F4F5F7]',
    borderClass: 'border-[#CBD2DE] dark:border-[#272B36]',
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
      <div className={`${AP_SURFACES.card} p-6 space-y-4`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3157E8] dark:text-[#8BA3FF]">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Proactive Setup & Collection Notifications
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
              Alerts & Crew Schedule
            </h2>
            <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
              {counts.overdue} overdue collections · {counts.today} setups/pickups
              today · {counts.upcoming} upcoming tasks
              {counts.snoozed > 0 ? ` · ${counts.snoozed} snoozed` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onJumpToDispatches}
              className={`inline-flex h-9 items-center rounded-xl px-4 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              View All Dispatches
            </button>
            <button
              type="button"
              disabled={!canManageDispatches}
              onClick={() => setShowAddReminder((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs ${AP_SURFACES.btnPrimary}`}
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
            className="flex flex-wrap items-center gap-1.5 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4"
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#3157E8] text-white shadow-[0_2px_8px_rgba(49,87,232,0.24)]'
                      : 'border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#3157E8]/40 hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-white/85' : 'text-[#525C6E] dark:text-[#9CA3AF]'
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
          className="rounded-2xl border border-[#3157E8]/30 bg-white dark:bg-[#181B22] p-5 space-y-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
        >
          <h3 className="text-lg font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            Add Shop Reminder
          </h3>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                Reminder Title
              </span>
              <input
                type="text"
                required
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder="e.g. Confirm truck driver for Karen Garden Tent strike"
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
              <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                Time
              </span>
              <input
                type="time"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                className={`mt-1 w-full px-3 py-2 font-mono text-sm ${AP_SURFACES.input}`}
              />
            </label>
            <label className="block sm:col-span-4">
              <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                Notes (Optional)
              </span>
              <input
                type="text"
                value={remNotes}
                onChange={(e) => setRemNotes(e.target.value)}
                placeholder="Include crew contact or loading instructions"
                className={`mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#CBD2DE] dark:border-[#272B36] pt-3">
            <button
              type="button"
              onClick={() => setShowAddReminder(false)}
              className={`inline-flex h-9 items-center rounded-xl px-4 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`inline-flex h-9 items-center rounded-xl px-4.5 text-xs ${AP_SURFACES.btnPrimary}`}
            >
              Save Reminder
            </button>
          </div>
        </form>
      )}

      {/* Alerts Feed */}
      {allAlerts.length === 0 ? (
        <div className={`${AP_SURFACES.card} p-12 text-center`}>
          <h3 className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            All setups and collections are on schedule
          </h3>
          <p className="mt-2 text-sm text-[#525C6E] dark:text-[#9CA3AF]">
            Upcoming setups within 48 hours, today's pickups, and overdue equipment
            returns appear here automatically.
          </p>
        </div>
      ) : filteredAlerts.length === 0 ? (
        <div className={`${AP_SURFACES.card} p-10 text-center space-y-3`}>
          <p className="text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
            No alerts in this category
          </p>
          <button
            type="button"
            onClick={() => setUrgencyFilter('all')}
            className={`inline-flex h-8 items-center rounded-xl px-3.5 text-xs ${AP_SURFACES.btnNeutral}`}
          >
            Show all alerts
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredAlerts.map((alert) => {
            const meta = URGENCY_META[alert.urgency];
            const UrgencyIcon = meta.Icon;
            const dispatch = alert.dispatch;
            const reminder = alert.reminder;

            return (
              <article
                key={alert.id}
                className={`rounded-2xl border bg-white dark:bg-[#181B22] p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition-all ${
                  meta.borderClass
                } ${alert.isSnoozed ? 'opacity-65' : ''}`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.pillClass}`}
                      >
                        <UrgencyIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {meta.label}
                      </span>
                      <span aria-hidden="true" className="text-[#CBD2DE] dark:text-[#272B36]">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDateShort(alert.dueDate)}
                        {alert.dueTime ? ` at ${alert.dueTime}` : ''}
                      </span>
                      {alert.isSnoozed && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD2DE] dark:text-[#272B36]">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2 py-0.5 text-[10px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                            <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                            Snoozed
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-lg font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                      {alert.title}
                    </h3>
                    <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                      {alert.subtitle}
                    </p>

                    {(alert.itemSummary || alert.venueAddress) && (
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#20232B] dark:text-[#F4F5F7]">
                        {alert.itemSummary && (
                          <span className="font-medium tabular-nums">
                            Items: {alert.itemSummary}
                          </span>
                        )}
                        {alert.venueAddress && (
                          <span className="inline-flex items-center gap-1 text-[#525C6E] dark:text-[#9CA3AF]">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            {alert.venueAddress}
                          </span>
                        )}
                        {alert.renterPhone && (
                          <span className="font-mono text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                            {alert.renterPhone}
                          </span>
                        )}
                        {typeof alert.quoteValueKes === 'number' && (
                          <span className="font-mono font-bold text-[#3157E8] dark:text-[#8BA3FF] tabular-nums">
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
                        className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs whitespace-nowrap ${AP_SURFACES.btnPrimary}`}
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
                          className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs whitespace-nowrap ${AP_SURFACES.btnSuccessGreen}`}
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
                        className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs whitespace-nowrap ${AP_SURFACES.btnSuccessGreen}`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Complete
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => snoozeOperationalAlert(alert.id, 1)}
                      className={`inline-flex h-8 items-center gap-1 rounded-xl px-3 text-xs whitespace-nowrap ${AP_SURFACES.btnNeutral}`}
                    >
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Snooze 24h
                    </button>

                    <button
                      type="button"
                      onClick={() => dismissOperationalAlert(alert.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#F05252]/50 hover:text-[#B42318] dark:hover:text-[#FCA5A5] cursor-pointer transition-colors"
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
