import React, { useMemo } from 'react';
import { Bell, Calendar, CheckCircle2, Clock, MapPin, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { deriveOperationalAlerts, getLocalTodayIso } from '../utils/operations';
import { formatCurrency, formatDateShort } from '../utils/pricing';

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

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notification Center"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-lg rounded-xl border border-[#E4DDD3] bg-white p-6 shadow-2xl dark:border-[#32323A] dark:bg-[#1B1B1F] dark:text-[#F4F4F5] max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[#E4DDD3] pb-4 dark:border-[#32323A]">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#9A7B4F]" aria-hidden="true" />
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917] dark:text-[#F4F4F5]">
              Notification Center
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#6B645C] hover:bg-[#F2EFE9] hover:text-[#1C1917] dark:hover:bg-[#25252A] dark:hover:text-white cursor-pointer"
            aria-label="Close notifications"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="my-4 flex-1 overflow-y-auto space-y-4 pr-1">
          {/* Section 1: Customer Booking & Quote Updates */}
          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#9A7B4F] uppercase">
              Customer Bookings & Quotations ({customerQuotes.length})
            </h3>
            {customerQuotes.length === 0 ? (
              <p className="mt-2 text-xs text-[#6B645C] dark:text-[#A1A1AA]">
                No recent quotation updates.
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {customerQuotes.slice(0, 4).map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#F2EFE9] bg-[#FAF8F5] p-3 text-xs dark:border-[#2A2A30] dark:bg-[#25252A]"
                  >
                    <div>
                      <p className="font-semibold text-[#1C1917] dark:text-[#F4F4F5]">
                        {q.eventContext.eventName}
                      </p>
                      <p className="text-[11px] text-[#6B645C] dark:text-[#A1A1AA]">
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
                      className="rounded bg-[#1C4532] px-3 py-1.5 font-medium text-white hover:bg-[#153526] whitespace-nowrap cursor-pointer"
                    >
                      View Quote
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 2: Vendor Operational Alerts & Reminders */}
          <div className="border-t border-[#E4DDD3] pt-4 dark:border-[#32323A]">
            <h3 className="text-xs font-semibold tracking-wide text-[#9A7B4F] uppercase">
              {activeVendor.name} Operational Alerts ({operationalAlerts.length})
            </h3>
            {operationalAlerts.length === 0 ? (
              <p className="mt-2 text-xs text-[#6B645C] dark:text-[#A1A1AA]">
                All setups and collections are on schedule.
              </p>
            ) : (
              <div className="mt-2 space-y-2.5">
                {operationalAlerts.slice(0, 5).map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-lg border border-[#E4DDD3] bg-white p-3 text-xs space-y-2 dark:border-[#32323A] dark:bg-[#1B1B1F]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#1C1917] dark:text-[#F4F4F5]">
                          {alert.title}
                        </p>
                        <p className="text-[11px] text-[#6B645C] dark:text-[#A1A1AA]">
                          {alert.subtitle}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-[#9A7B4F] tabular-nums shrink-0">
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
                          className="rounded bg-[#1C4532] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#153526] cursor-pointer"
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
                            className="rounded bg-[#1C4532] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#153526] cursor-pointer"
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
                          className="rounded bg-[#1C4532] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#153526] cursor-pointer"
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
                        className="rounded border border-[#E4DDD3] px-2.5 py-1 text-[11px] font-medium text-[#1C1917] dark:border-[#32323A] dark:text-[#F4F4F5] cursor-pointer"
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

        <div className="border-t border-[#E4DDD3] pt-3 text-right dark:border-[#32323A]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#FAF8F5] border border-[#E4DDD3] px-4 py-2 text-xs font-medium text-[#1C1917] hover:border-[#1C4532] dark:border-[#32323A] dark:bg-[#25252A] dark:text-[#F4F4F5] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
