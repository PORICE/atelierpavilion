import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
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

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type NotificationTab = 'all' | 'quotes' | 'operations';

const URGENCY_BADGE: Record<
  AlertUrgency,
  { label: string; className: string }
> = {
  overdue_collection: {
    label: 'Overdue',
    className:
      'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800',
  },
  collection_today: {
    label: 'Collect Today',
    className:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
  },
  setup_today: {
    label: 'Setup Today',
    className:
      'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800',
  },
  upcoming_setup: {
    label: 'Upcoming',
    className:
      'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700',
  },
  custom_reminder: {
    label: 'Reminder',
    className:
      'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
  },
};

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
    showToast,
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

  useFocusTrap(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  const showQuotes = activeTab === 'all' || activeTab === 'quotes';
  const showOperations = activeTab === 'all' || activeTab === 'operations';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notification Center"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative flex max-h-[86vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/50 text-[#1E3A5F] dark:text-sky-400">
              <Bell className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
                Notification Center
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Planner quotation activity &amp; {activeVendor?.name ?? 'shop'} dispatch alerts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            aria-label="Close notifications"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/50 px-6 py-2.5">
          <div
            role="tablist"
            aria-label="Filter notifications"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 text-xs"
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
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E3A5F] text-white'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-white/80' : 'text-slate-400 dark:text-zinc-500'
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
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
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
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
                  Quotations &amp; Bookings ({customerQuotes.length})
                </h3>
              </div>

              {customerQuotes.length === 0 ? (
                <div className="mt-2.5 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 px-4 py-5 text-center text-xs text-slate-500 dark:text-zinc-400">
                  No issued quotes or confirmed bookings yet.
                </div>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {customerQuotes.map((q) => {
                    const totals = calculateSellerQuoteTotals(
                      q.lineItems,
                      q.sellerQuote
                    );
                    const statusLabel =
                      q.status === 'accepted'
                        ? 'Confirmed'
                        : q.status === 'revision_requested'
                          ? 'Revision Sent'
                          : 'Quote Ready';
                    const statusClass =
                      q.status === 'accepted'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : q.status === 'revision_requested'
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800';

                    return (
                      <div
                        key={q.id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/50 p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[#1E3A5F] dark:text-sky-400">
                              {q.id}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${statusClass}`}
                            >
                              {statusLabel}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-zinc-100">
                            {q.eventContext.eventName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                            {formatDateShort(q.eventContext.startDate)} ·{' '}
                            <span className="font-mono font-semibold text-slate-700 dark:text-zinc-300">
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
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-zinc-200 hover:border-[#1E3A5F] dark:hover:border-sky-400 cursor-pointer"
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
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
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
                  ? 'border-t border-slate-200 dark:border-zinc-800 pt-5'
                  : ''
              }
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700 dark:text-sky-400">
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
                    className="text-[11px] font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Manage in Seller Studio →
                  </button>
                )}
              </div>

              {visibleOperationalAlerts.length === 0 ? (
                <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 px-4 py-6 text-xs text-slate-500 dark:text-zinc-400">
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>All setups, collections, and reminders are clear.</span>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {visibleOperationalAlerts.map((alert) => {
                    const badge = URGENCY_BADGE[alert.urgency];
                    return (
                      <div
                        key={alert.id}
                        className={`rounded-xl border p-3.5 text-xs space-y-3 transition-colors ${
                          alert.isSnoozed
                            ? 'border-slate-200 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-950/30 opacity-75'
                            : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${badge.className}`}
                              >
                                {alert.urgency === 'overdue_collection' && (
                                  <AlertTriangle
                                    className="h-2.5 w-2.5"
                                    aria-hidden="true"
                                  />
                                )}
                                {badge.label}
                              </span>
                              {alert.isSnoozed && (
                                <span className="rounded bg-slate-200 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-zinc-400">
                                  Snoozed
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-zinc-100">
                              {alert.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                              {alert.subtitle}
                            </p>
                          </div>

                          <span className="font-mono text-[11px] font-medium text-slate-600 dark:text-zinc-300 tabular-nums shrink-0">
                            {formatDateShort(alert.dueDate)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-zinc-800 pt-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {!alert.isSnoozed && (
                              <button
                                type="button"
                                onClick={() => {
                                  snoozeOperationalAlert(alert.id, 1);
                                  showToast('Alert snoozed for 24 hours');
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-700 cursor-pointer"
                              >
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                Snooze 24h
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                dismissOperationalAlert(alert.id);
                                showToast('Alert dismissed');
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-zinc-300 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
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
                                  className="rounded-lg bg-[#1E3A5F] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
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
                                  className="rounded-lg bg-[#1E3A5F] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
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
                                className="rounded-lg bg-[#1E3A5F] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#162D4A] cursor-pointer"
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
        <div className="flex items-center justify-between border-t border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/50 px-6 py-3">
          <span className="text-[11px] text-slate-500 dark:text-zinc-400">
            {activeAlertsCount} active operational{' '}
            {activeAlertsCount === 1 ? 'alert' : 'alerts'} ·{' '}
            {customerQuotes.length}{' '}
            {customerQuotes.length === 1 ? 'quote' : 'quotes'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-1.5 text-xs font-medium text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
