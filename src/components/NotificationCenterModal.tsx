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
      'bg-[#FEF2F2] dark:bg-[#450A0A]/70 text-[#DC2626] dark:text-[#F87171] border border-[#DC2626]/35',
  },
  collection_today: {
    label: 'Collect Today',
    Icon: Clock,
    className:
      'bg-[#FFFBEB] dark:bg-[#451A03]/60 text-[#B45309] dark:text-[#FBBF24] border border-[#D97706]/35',
  },
  setup_today: {
    label: 'Setup Today',
    Icon: Bell,
    className:
      'bg-[#F0FDFA] dark:bg-[#134E4A]/50 text-[#0F766E] dark:text-[#2DD4BF] border border-[#0F766E]/25',
  },
  upcoming_setup: {
    label: 'Upcoming',
    Icon: Calendar,
    className:
      'bg-[#F0FDFA] dark:bg-[#134E4A]/50 text-[#0F766E] dark:text-[#2DD4BF] border border-[#0F766E]/25',
  },
  custom_reminder: {
    label: 'Reminder',
    Icon: CheckCircle2,
    className:
      'bg-[#F0FDFA] dark:bg-[#134E4A]/50 text-[#0F766E] dark:text-[#2DD4BF] border border-[#0F766E]/25',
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative flex max-h-[86vh] w-full max-w-2xl flex-col rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--ap-radius-md,8px)] bg-[#F0FDFA] dark:bg-[#134E4A]/50 text-[#0F766E] dark:text-[#2DD4BF]">
              <Bell className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Notifications
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Quotes &amp; {activeVendor?.name ?? 'shop'} alerts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
            aria-label="Close notifications"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-6 py-3">
          <div
            role="tablist"
            aria-label="Filter notifications"
            className="inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-1 text-xs"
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
                  label: 'Alerts',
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
                  className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-sm,4px)] px-3 py-1.5 font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--ap-primary,#0F766E)] text-white'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-white/90' : 'text-[#64748B] dark:text-[#94A3B8]'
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
              className="inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-3 py-1.5 text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 cursor-pointer"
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
          {showQuotes && (
            <section>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0F766E] dark:text-[#2DD4BF]">
                  Quotations ({customerQuotes.length})
                </h3>
              </div>

              {customerQuotes.length === 0 ? (
                <div className="mt-2.5 rounded-[var(--ap-radius-lg,10px)] border border-dashed border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-4 py-5 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  No active quotes.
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
                        className="flex flex-col gap-3 rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                              {q.id}
                            </span>
                            <StatusBadge status={q.status} />
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {q.eventContext.eventName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            {formatDateShort(q.eventContext.startDate)} ·{' '}
                            <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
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
                            className="inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E] cursor-pointer"
                          >
                            <FileText className="h-3 w-3" aria-hidden="true" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              openQuoteExportPage(q.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] bg-[var(--ap-primary,#0F766E)] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--ap-primary-hover,#115E59)] cursor-pointer"
                          >
                            <FileDown className="h-3 w-3" aria-hidden="true" />
                            PDF
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {showOperations && (
            <section
              className={
                showQuotes
                  ? 'border-t border-[#E2E8F0] dark:border-[#1F2937] pt-5'
                  : ''
              }
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0F766E] dark:text-[#2DD4BF]">
                  Dispatch Alerts ({visibleOperationalAlerts.length})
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
                    className="text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                  >
                    Open Alerts →
                  </button>
                )}
              </div>

              {visibleOperationalAlerts.length === 0 ? (
                <div className="mt-2.5 flex items-center justify-center gap-2 rounded-[var(--ap-radius-lg,10px)] border border-dashed border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-4 py-6 text-xs text-[#475569] dark:text-[#94A3B8]">
                  <CheckCircle2
                    className="h-4 w-4 text-[#059669] dark:text-[#34D399]"
                    aria-hidden="true"
                  />
                  <span>All alerts clear.</span>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {visibleOperationalAlerts.map((alert) => {
                    const badge = URGENCY_BADGE[alert.urgency];
                    const UrgencyIcon = badge.Icon;
                    const isOverdue = alert.urgency === 'overdue_collection';
                    return (
                      <div
                        key={alert.id}
                        className={`rounded-[var(--ap-radius-lg,10px)] border p-3.5 text-xs space-y-3 transition-colors ${
                          alert.isSnoozed
                            ? 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] opacity-75'
                            : isOverdue
                              ? 'border-[#DC2626]/40 bg-[#FEF2F2]/60 dark:bg-[#450A0A]/25'
                              : 'border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                              >
                                <UrgencyIcon className="h-3 w-3" aria-hidden="true" />
                                {badge.label}
                              </span>
                              {alert.isSnoozed && (
                                <span className="rounded-[var(--ap-radius-sm,4px)] bg-[#F1F5F9] dark:bg-[#1F2937] px-2 py-0.5 text-[10px] font-medium text-[#475569] dark:text-[#94A3B8]">
                                  Snoozed
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                              {alert.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                              {alert.subtitle}
                            </p>
                          </div>

                          <span className="font-mono text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] tabular-nums shrink-0">
                            {formatDateShort(alert.dueDate)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {!alert.isSnoozed && (
                              <button
                                type="button"
                                onClick={() => snoozeOperationalAlert(alert.id, 1)}
                                className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 cursor-pointer"
                              >
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                Snooze 24h
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => dismissOperationalAlert(alert.id)}
                              className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-2.5 py-1 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] hover:border-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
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
                                  className="rounded-[var(--ap-radius-sm,4px)] bg-[var(--ap-primary,#0F766E)] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[var(--ap-primary-hover,#115E59)] cursor-pointer"
                                >
                                  Set Up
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
                                  className="rounded-[var(--ap-radius-sm,4px)] bg-[#059669] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#047857] cursor-pointer"
                                >
                                  Collected
                                </button>
                              )}
                            {alert.reminder && (
                              <button
                                type="button"
                                onClick={() =>
                                  completeOperationalReminder(alert.reminder!.id)
                                }
                                className="rounded-[var(--ap-radius-sm,4px)] bg-[#059669] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#047857] cursor-pointer"
                              >
                                Done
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
        <div className="flex items-center justify-between border-t border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-6 py-3">
          <span className="font-mono text-[11px] text-[#475569] dark:text-[#94A3B8] tabular-nums">
            {activeAlertsCount} alerts · {customerQuotes.length} quotes
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 py-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0F766E]/40 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
