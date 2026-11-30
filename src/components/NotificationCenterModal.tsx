import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Calendar,
  CheckCircle2,
  Clock,
  FileDown,
  FileText,
  Sparkles,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  AlertUrgency,
  deriveOperationalAlerts,
  getLocalTodayIso,
} from '../utils/operations';
import {
  calculateSellerQuoteTotals,
  formatCurrency,
  formatDateShort,
} from '../utils/pricing';
import { useFocusTrap } from '../utils/focusTrap';
import { StatusBadge } from './StatusBadge';

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

type NotificationTab = 'all' | 'quotes' | 'operations';

const URGENCY_BADGE: Record<
  AlertUrgency,
  { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  overdue_collection: {
    label: 'Overdue',
    Icon: AlertTriangle,
    className:
      'bg-[#F05252]/12 dark:bg-[#F05252]/20 text-[#B42318] dark:text-[#FCA5A5] border border-[#F05252]/35',
  },
  collection_today: {
    label: 'Collect Today',
    Icon: Clock,
    className:
      'bg-[#FFC247]/22 dark:bg-[#FFC247]/20 text-[#7A5100] dark:text-[#FFD67A] border border-[#FFC247]/55',
  },
  setup_today: {
    label: 'Setup Today',
    Icon: Sparkles,
    className:
      'bg-[#3157E8]/10 dark:bg-[#3157E8]/20 text-[#2545C7] dark:text-[#9DB2FF] border border-[#3157E8]/30',
  },
  upcoming_setup: {
    label: 'Upcoming',
    Icon: Calendar,
    className:
      'bg-[#8055D9]/12 dark:bg-[#8055D9]/20 text-[#5E35B1] dark:text-[#C5ADFF] border border-[#8055D9]/30',
  },
  custom_reminder: {
    label: 'Reminder',
    Icon: CheckCircle2,
    className:
      'bg-[#16A36A]/12 dark:bg-[#16A36A]/20 text-[#0D6E47] dark:text-[#6EE7B7] border border-[#16A36A]/30',
  },
};

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  isOpen,
  onClose,
  returnFocusRef,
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

  const [activeTab, setActiveTab] = useState<NotificationTab>('all');
  const [showSnoozed, setShowSnoozed] = useState(false);

  const activeVendor = useMemo(
    () => vendors.find((v) => v.id === activeVendorId) ?? vendors[0],
    [vendors, activeVendorId]
  );

  const todayIso = getLocalTodayIso();

  const allOperationalAlerts = useMemo(() => {
    if (!activeVendor) return [];
    return deriveOperationalAlerts({
      vendorId: activeVendor.id,
      dispatches,
      reminders,
      alertStates,
      todayIso,
    });
  }, [activeVendor, dispatches, reminders, alertStates, todayIso]);

  const activeAlertsCount = useMemo(
    () => allOperationalAlerts.filter((a) => !a.isSnoozed).length,
    [allOperationalAlerts]
  );

  const visibleOperationalAlerts = useMemo(
    () =>
      showSnoozed
        ? allOperationalAlerts
        : allOperationalAlerts.filter((a) => !a.isSnoozed),
    [allOperationalAlerts, showSnoozed]
  );

  const snoozedCount = allOperationalAlerts.length - activeAlertsCount;

  const customerQuotes = useMemo(() => {
    return quoteRequests.filter(
      (q) =>
        q.status === 'quote_ready' ||
        q.status === 'accepted' ||
        q.status === 'revision_requested'
    );
  }, [quoteRequests]);

  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(isOpen, dialogRef, onClose, returnFocusRef);

  if (!isOpen) return null;

  const showQuotes = activeTab === 'all' || activeTab === 'quotes';
  const showOperations = activeTab === 'all' || activeTab === 'operations';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notification Center"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#20232B]/55 backdrop-blur-[2px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative flex max-h-[86vh] w-full max-w-2xl flex-col rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3157E8]/10 dark:bg-[#3157E8]/20 text-[#3157E8] dark:text-[#8BA3FF]">
              <Bell className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#20232B] dark:text-[#F4F5F7]">
                Notification Center
              </h2>
              <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                Planner quotation activity &amp; {activeVendor?.name ?? 'shop'} dispatch alerts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#20232B] dark:hover:text-[#F4F5F7] transition-colors cursor-pointer"
            aria-label="Close notifications"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-6 py-3">
          <div
            role="tablist"
            aria-label="Filter notifications"
            className="inline-flex items-center gap-1 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] p-1 text-xs"
          >
            {(
              [
                {
                  id: 'all',
                  label: 'All',
                  count: customerQuotes.length + activeAlertsCount,
                },
                {
                  id: 'quotes',
                  label: 'Quotes',
                  count: customerQuotes.length,
                },
                {
                  id: 'operations',
                  label: 'Operations',
                  count: activeAlertsCount,
                },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3157E8] text-white'
                      : 'text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-white/85' : 'text-[#525C6E] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {showOperations && snoozedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowSnoozed((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] px-3 py-1.5 text-[11px] font-medium text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/40 cursor-pointer"
            >
              <Clock className="h-3 w-3" aria-hidden="true" />
              {showSnoozed
                ? `Hide snoozed (${snoozedCount})`
                : `Show snoozed (${snoozedCount})`}
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Section 1: Customer Booking & Quote Updates */}
          {showQuotes && (
            <section>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3157E8] dark:text-[#8BA3FF]">
                  Quotations &amp; Bookings ({customerQuotes.length})
                </h3>
              </div>

              {customerQuotes.length === 0 ? (
                <div className="mt-2.5 rounded-xl border border-dashed border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-4 py-5 text-center text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                  No issued quotes or confirmed bookings yet.
                </div>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {customerQuotes.map((q) => {
                    const totals = calculateSellerQuoteTotals(
                      q.lineItems,
                      q.sellerQuote
                    );
                    return (
                      <div
                        key={q.id}
                        className="flex flex-col gap-3 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[#3157E8] dark:text-[#8BA3FF]">
                              {q.id}
                            </span>
                            <StatusBadge status={q.status} />
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                            {q.eventContext.eventName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                            {formatDateShort(q.eventContext.startDate)} ·{' '}
                            <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                              {formatCurrency(totals.finalTotal)}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedQuoteId(q.id);
                              setActiveView('my_quotes');
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] px-3 py-1.5 text-[11px] font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8] cursor-pointer"
                          >
                            <FileText className="h-3 w-3" aria-hidden="true" />
                            My Quotes
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              openQuoteExportPage(q.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#3157E8] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#2545C7] cursor-pointer"
                          >
                            <FileDown className="h-3 w-3" aria-hidden="true" />
                            Export PDF
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Section 2: Vendor Operational Alerts & Reminders */}
          {showOperations && (
            <section
              className={
                showQuotes
                  ? 'border-t border-[#CBD2DE] dark:border-[#272B36] pt-5'
                  : ''
              }
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8055D9] dark:text-[#C5ADFF]">
                  {activeVendor?.name ?? 'Shop'} Operational Alerts (
                  {visibleOperationalAlerts.length})
                </h3>
                {activeVendor && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      setActiveVendorId(activeVendor.id);
                      setSellerTab('alerts');
                      setActiveView('seller_studio');
                    }}
                    className="text-[11px] font-semibold text-[#3157E8] dark:text-[#8BA3FF] hover:underline cursor-pointer"
                  >
                    Manage in Seller Studio →
                  </button>
                )}
              </div>

              {visibleOperationalAlerts.length === 0 ? (
                <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-4 py-6 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                  <CheckCircle2
                    className="h-4 w-4 text-[#16A36A]"
                    aria-hidden="true"
                  />
                  <span>All setups, collections, and reminders are clear.</span>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {visibleOperationalAlerts.map((alert) => {
                    const badge = URGENCY_BADGE[alert.urgency];
                    const UrgencyIcon = badge.Icon;
                    return (
                      <div
                        key={alert.id}
                        className={`rounded-xl border p-3.5 text-xs space-y-3 transition-colors ${
                          alert.isSnoozed
                            ? 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] opacity-75'
                            : 'border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] shadow-[0_2px_8px_rgba(0,0,0,0.06)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                              >
                                <UrgencyIcon className="h-3 w-3" aria-hidden="true" />
                                {badge.label}
                              </span>
                              {alert.isSnoozed && (
                                <span className="rounded-full bg-[#CBD2DE] dark:bg-[#272B36] px-2 py-0.5 text-[10px] font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                                  Snoozed
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                              {alert.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                              {alert.subtitle}
                            </p>
                          </div>

                          <span className="font-mono text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF] tabular-nums shrink-0">
                            {formatDateShort(alert.dueDate)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#CBD2DE] dark:border-[#272B36] pt-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {!alert.isSnoozed && (
                              <button
                                type="button"
                                onClick={() => snoozeOperationalAlert(alert.id, 1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 py-1 text-[11px] font-medium text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/40 cursor-pointer"
                              >
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                Snooze 24h
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => dismissOperationalAlert(alert.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2.5 py-1 text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#F05252] hover:bg-[#F05252]/10 hover:text-[#B42318] cursor-pointer"
                            >
                              <BellOff className="h-3 w-3" aria-hidden="true" />
                              Dismiss
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {alert.dispatch &&
                              alert.dispatch.status === 'scheduled' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDispatchStatus(
                                      alert.dispatch!.id,
                                      'out_on_site'
                                    )
                                  }
                                  className="rounded-lg bg-[#3157E8] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#2545C7] cursor-pointer"
                                >
                                  Mark Set Up
                                </button>
                              )}
                            {alert.dispatch &&
                              (alert.dispatch.status === 'out_on_site' ||
                                alert.dispatch.status === 'collection_due') && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDispatchStatus(
                                      alert.dispatch!.id,
                                      'returned'
                                    )
                                  }
                                  className="rounded-lg bg-[#118053] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0D6A44] cursor-pointer"
                                >
                                  Mark Collected
                                </button>
                              )}
                            {alert.reminder && (
                              <button
                                type="button"
                                onClick={() =>
                                  completeOperationalReminder(alert.reminder!.id)
                                }
                                className="rounded-lg bg-[#118053] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0D6A44] cursor-pointer"
                              >
                                Complete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-6 py-3">
          <span className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
            {activeAlertsCount} active operational{' '}
            {activeAlertsCount === 1 ? 'alert' : 'alerts'} ·{' '}
            {customerQuotes.length}{' '}
            {customerQuotes.length === 1 ? 'quote' : 'quotes'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] px-4 py-1.5 text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7] hover:border-[#3157E8]/40 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
