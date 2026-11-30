import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Lock,
  Plus,
  Receipt,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatCurrency, getListingPlan } from '../utils/pricing';
import { downloadCsv } from '../utils/spreadsheets';
import {
  effectiveSubscriptionStatus,
  getDailyRfqSpend,
  getMonthlyRfqSpend,
} from '../utils/monetization';
import { AP_SURFACES } from '../utils/designTokens';

const NAVY = 'text-[#1E3A5F] dark:text-[#A8CCF5]';
const NAVY_BG = 'bg-[#1E3A5F] text-white hover:bg-[#162D4A]';
const CARD = 'rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22]';

export const SellerBillingPanel: React.FC<{ canManage?: boolean }> = ({
 canManage = true,
}) => {
  const {
    vendors,
    activeVendorId,
    products,
    rfqPayments,
    quoteRequests,
    platformConfig,
    switchVendorPlan,
    setVendorRfqSettings,
    addSavedPaymentMethod,
    removeSavedPaymentMethod,
    setDefaultPaymentMethod,
    showToast,
  } = useMarketplace();

  const vendor = vendors.find((item) => item.id === activeVendorId) ?? vendors[0];
  const [brand, setBrand] = useState('Visa');
  const [last4, setLast4] = useState('');
  const [archiveIds, setArchiveIds] = useState<string[]>([]);
  const [pendingDowngradeId, setPendingDowngradeId] = useState<
    (typeof platformConfig.plans)[number]['id'] | null
  >(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const activeProducts = useMemo(
    () => products.filter((item) => item.vendorId === vendor.id && item.isActive),
    [products, vendor.id]
  );
  const currentPlan = getListingPlan(vendor.planId, platformConfig);
  const status = effectiveSubscriptionStatus(vendor);
  const dailySpend = getDailyRfqSpend(vendor.billingTransactions);
  const monthlySpend = getMonthlyRfqSpend(vendor.billingTransactions);
  const vendorRfqPayments = rfqPayments.filter((item) => item.vendorId === vendor.id);
  const subscriptionTxns = vendor.billingTransactions.filter(
    (txn) => txn.category === 'subscription' || txn.type === 'stripe_subscription' || txn.type === 'plan_subscription'
  );
  const rfqTxns = vendor.billingTransactions.filter(
    (txn) => txn.category === 'rfq' || txn.type === 'rfq_unlock'
  );

  const downloadLedger = (rows: unknown[][], name: string) => {
    downloadCsv(name, rows);
    showToast(`${name} downloaded`);
  };

  const addCard = () => {
    if (!/^\d{4}$/.test(last4)) {
      showToast('Enter only the last four digits of the card');
      return;
    }
    addSavedPaymentMethod(vendor.id, {
      brand,
      last4,
      tokenRef: 'display_only',
    });
    setLast4('');
  };

  const handlePlanSwitch = (planId: (typeof platformConfig.plans)[number]['id']) => {
    const target = getListingPlan(planId, platformConfig);
    if (
      target.maxActiveProducts !== null &&
      activeProducts.length > target.maxActiveProducts
    ) {
      setArchiveIds([]);
      setPendingDowngradeId(planId);
      return;
    }
    setPendingDowngradeId(null);
    switchVendorPlan(vendor.id, planId);
  };

  const targetPlan = pendingDowngradeId
    ? getListingPlan(pendingDowngradeId, platformConfig)
    : null;
  const downgradeNeedsSelection =
    targetPlan !== null &&
    targetPlan.maxActiveProducts !== null &&
    activeProducts.length > targetPlan.maxActiveProducts;

  return (
    <section aria-labelledby="billing-heading">
     <fieldset disabled={!canManage} className="space-y-6 border-0 p-0">
      <div className={CARD}>
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#7A5D34] dark:text-[#D6B98C]">
              Supplier billing
            </p>
            <h2
              id="billing-heading"
              className="mt-1 font-serif text-3xl font-semibold text-[#20232B] dark:text-[#F4F5F7]"
            >
              Subscription &amp; RFQ payments
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
              Subscription charges and RFQ unlocking fees are billed separately. An RFQ unlock is
              a paid opportunity to pursue a project, not a guarantee that the contract will be
              awarded.
            </p>
          </div>
          <div className="min-w-[220px] rounded-xl border border-[#1E3A5F]/20 bg-[#F8F7F3] p-4 dark:bg-[#111318]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
              Current subscription
            </p>
            <p className={`mt-1 text-lg font-bold ${NAVY}`}>{currentPlan.name}</p>
            <p className="mt-1 font-mono text-xs tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
              {formatCurrency(currentPlan.monthlyPriceKes)} / month
            </p>
            <div className="mt-3 space-y-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
              <p>Status: {status}</p>
              <p>
                Next renewal:{' '}
                <span className="font-mono tabular-nums">
                  {vendor.currentPeriodEnd ?? 'Not scheduled'}
                </span>
              </p>
              <p>
                Active listings: {activeProducts.length} /{' '}
                {currentPlan.maxActiveProducts ?? 'unlimited'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className={CARD}>
        <div className="border-b border-[#CBD2DE] dark:border-[#272B36] p-5">
          <h3 className={`font-serif text-2xl font-semibold ${NAVY}`}>Choose a plan</h3>
          <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
            Pricing is centrally configured. Existing listings, bookings and customer records are
            preserved when a plan changes or expires.
          </p>
        </div>
        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
          {platformConfig.plans.map((plan) => {
            const isCurrent = plan.id === vendor.planId;
            const isUpgrade = plan.monthlyPriceKes > currentPlan.monthlyPriceKes;
            const needsArchive =
              plan.maxActiveProducts !== null && activeProducts.length > plan.maxActiveProducts;
            return (
              <article
                key={plan.id}
                className={`rounded-xl border p-4 ${
                  isCurrent
                    ? 'border-[#1E3A5F] bg-[#1E3A5F]/5 dark:bg-[#1E3A5F]/20'
                    : 'border-[#CBD2DE] dark:border-[#272B36]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-serif text-xl font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                    {plan.name}
                  </h4>
                  {isCurrent && (
                    <span className="rounded-full bg-[#1E3A5F]/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#162D4A] dark:text-[#A8CCF5]">
                      Current
                    </span>
                  )}
                </div>
                <p className="mt-2 font-mono text-sm font-bold tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                  {plan.monthlyPriceKes === 0 ? 'Free' : formatCurrency(plan.monthlyPriceKes)}
                  {plan.monthlyPriceKes > 0 && (
                    <span className="text-[11px] font-normal text-[#525C6E] dark:text-[#9CA3AF]">
                      {' '}
                      / month
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                  {plan.maxActiveProducts === null
                    ? 'Unlimited listings'
                    : `Up to ${plan.maxActiveProducts} active listings`}
                  {' · '}
                  {plan.maxStaffAccounts} staff account{plan.maxStaffAccounts === 1 ? '' : 's'}
                </p>
                <ul className="mt-3 space-y-1 text-[11px] leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
                  {plan.features.slice(0, 5).map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                {!isCurrent && (
                  <button
                    type="button"
                    onClick={() => handlePlanSwitch(plan.id)}
                    className={`mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer ${
                      isUpgrade ? NAVY_BG : AP_SURFACES.btnNeutral
                    }`}
                  >
                    {isUpgrade ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                    {isUpgrade ? 'Upgrade' : 'Downgrade'}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {downgradeNeedsSelection && (
        <div className={`${CARD} p-5`}>
          <h3 className="font-serif text-xl font-semibold text-[#20232B] dark:text-[#F4F5F7]">
            Choose listings to archive
          </h3>
          <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
            {targetPlan?.name} allows {targetPlan?.maxActiveProducts} active listings. Select at
            least {activeProducts.length - (targetPlan?.maxActiveProducts ?? 0)} to archive.
            Records stay accessible and only catalog visibility changes.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {activeProducts.map((product) => (
              <label
                key={product.id}
                className="flex items-center gap-2 rounded-lg border border-[#CBD2DE] dark:border-[#272B36] px-3 py-2 text-xs"
              >
                <input
                  type="checkbox"
                  checked={archiveIds.includes(product.id)}
                  onChange={(e) =>
                    setArchiveIds((prev) =>
                      e.target.checked
                        ? [...prev, product.id]
                        : prev.filter((id) => id !== product.id)
                    )
                  }
                  className="h-4 w-4 accent-[#1E3A5F]"
                />
                <span className="text-[#20232B] dark:text-[#F4F5F7]">{product.name}</span>
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={
                !pendingDowngradeId ||
                archiveIds.length <
                  activeProducts.length - (targetPlan?.maxActiveProducts ?? 0)
              }
              onClick={() => {
                if (!pendingDowngradeId) return;
                switchVendorPlan(vendor.id, pendingDowngradeId, archiveIds);
                setPendingDowngradeId(null);
              }}
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${NAVY_BG}`}
            >
              Apply downgrade with {archiveIds.length} archived
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingDowngradeId(null);
                setArchiveIds([]);
              }}
              className={`inline-flex h-10 items-center rounded-lg px-4 text-xs font-semibold cursor-pointer ${AP_SURFACES.btnNeutral}`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {vendor.planId !== 'free' && (
        <div className={`${CARD} flex flex-wrap items-center justify-between gap-3 p-5`}>
          <div>
            <h3 className={`font-serif text-xl font-semibold ${NAVY}`}>Cancel subscription</h3>
            <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
              Access continues until {vendor.currentPeriodEnd ?? 'the end of the billing period'}.
              Existing quotations, bookings and customer records are preserved.
            </p>
          </div>
          {confirmCancel ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  switchVendorPlan(vendor.id, 'free');
                  setConfirmCancel(false);
                }}
                className={`inline-flex h-10 items-center rounded-lg px-4 text-xs font-semibold cursor-pointer ${NAVY_BG}`}
              >
                Confirm move to Free Entry
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className={`inline-flex h-10 items-center rounded-lg px-4 text-xs font-semibold cursor-pointer ${AP_SURFACES.btnNeutral}`}
              >
                Keep plan
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className={`inline-flex h-10 items-center rounded-lg px-4 text-xs font-semibold cursor-pointer ${AP_SURFACES.btnNeutral}`}
            >
              Cancel at period end
            </button>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`${CARD} p-5`}>
          <div className="flex items-center gap-2">
            <CreditCard className={`h-4 w-4 ${NAVY}`} aria-hidden="true" />
            <h3 className="font-serif text-xl font-semibold text-[#20232B] dark:text-[#F4F5F7]">
              Payment methods
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
            Cards shown here are display-only labels. They are not provider tokens and cannot be charged. Raw card numbers are never stored.
          </p>
          <div className="mt-4 space-y-2">
            {(vendor.savedPaymentMethods ?? []).length === 0 && (
              <p className="rounded-lg border border-dashed border-[#CBD2DE] dark:border-[#272B36] p-3 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                No saved card label. Display-only cards do not enable charges; hosted Stripe checkout is used for card payments.
              </p>
            )}
            {(vendor.savedPaymentMethods ?? []).map((method) => (
              <div
                key={method.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#CBD2DE] dark:border-[#272B36] p-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                    {method.brand} ending {method.last4}
                  </p>
                  <p className="font-mono text-[10px] text-[#525C6E] dark:text-[#9CA3AF]">
                    {method.tokenRef}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDefaultPaymentMethod(vendor.id, method.id)}
                    disabled={method.isDefault}
                    className={`inline-flex min-h-[44px] items-center rounded-lg px-2.5 text-[11px] font-semibold cursor-pointer ${
                      method.isDefault
                      ? 'bg-[#1E3A5F]/10 text-[#162D4A] dark:bg-[#1E3A5F]/20 dark:text-[#A8CCF5]'
                      : AP_SURFACES.btnNeutral
                    }`}
                  >
                    {method.isDefault ? 'Default' : 'Set default'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedPaymentMethod(vendor.id, method.id)}
                    aria-label={`Remove ${method.brand} card`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#F05252]/40 text-[#B42318] dark:text-[#FCA5A5] hover:bg-[#F05252]/10 dark:hover:bg-[#F05252]/15 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Card brand
              </span>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className={`mt-1 h-10 w-full px-2 text-xs ${AP_SURFACES.input}`}
              >
                <option>Visa</option>
                <option>Mastercard</option>
                <option>American Express</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Last 4 digits
              </span>
              <input
                value={last4}
                onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                inputMode="numeric"
                placeholder="4242"
                className={`mt-1 h-10 w-full px-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
              />
            </label>
          </div>
          <button
            type="button"
            onClick={addCard}
            className={`mt-3 inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold cursor-pointer ${NAVY_BG}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Save tokenised card
          </button>
        </div>

        <div className={`${CARD} p-5`}>
          <div className="flex items-center gap-2">
            <ShieldCheck className={`h-4 w-4 ${NAVY}`} aria-hidden="true" />
            <h3 className="font-serif text-xl font-semibold text-[#20232B] dark:text-[#F4F5F7]">
              Automatic RFQ payment
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
            Not active. Card RFQ unlocks use hosted Stripe checkout and signed callbacks; display-only cards here cannot charge a payment method.
          </p>
          <label className="mt-4 flex items-center justify-between rounded-lg border border-[#CBD2DE] dark:border-[#272B36] p-3">
            <span className="text-xs font-semibold text-[#20232B] dark:text-[#F4F5F7]">
              Enable automatic unlocking
            </span>
            <input
              type="checkbox"
              checked={Boolean(vendor.autoPayRfqEnabled)}
              disabled={!(vendor.savedPaymentMethods ?? []).length}
              onChange={(e) =>
                setVendorRfqSettings(vendor.id, { autoPayRfqEnabled: e.target.checked })
              }
              className="h-5 w-5 accent-[#1E3A5F]"
            />
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Daily limit (KES)
              </span>
              <input
                type="number"
                min={0}
                value={vendor.dailyRfqLimitKes ?? 3000}
                onChange={(e) =>
                  setVendorRfqSettings(vendor.id, {
                    dailyRfqLimitKes: Number(e.target.value) || 0,
                  })
                }
                className={`mt-1 h-10 w-full px-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
              />
              <span className="mt-1 block font-mono text-[10px] text-[#525C6E] dark:text-[#9CA3AF]">
                Used today: {formatCurrency(dailySpend)}
              </span>
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-[#525C6E] dark:text-[#9CA3AF]">
                Monthly limit (KES)
              </span>
              <input
                type="number"
                min={0}
                value={vendor.monthlyRfqLimitKes ?? 30000}
                onChange={(e) =>
                  setVendorRfqSettings(vendor.id, {
                    monthlyRfqLimitKes: Number(e.target.value) || 0,
                  })
                }
                className={`mt-1 h-10 w-full px-2 font-mono text-xs tabular-nums ${AP_SURFACES.input}`}
              />
              <span className="mt-1 block font-mono text-[10px] text-[#525C6E] dark:text-[#9CA3AF]">
                Used this month: {formatCurrency(monthlySpend)}
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className={`${CARD} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className={`font-serif text-xl font-semibold ${NAVY}`}>RFQ payment history</h3>
            <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
              {rfqTxns.length} unlock charge{rfqTxns.length === 1 ? '' : 's'} ·{' '}
              {formatCurrency(
                rfqTxns.reduce((sum, txn) => sum + Math.abs(txn.amountKes), 0)
              )}{' '}
              total
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadLedger(
                [
                  ['RFQ ID', 'Date', 'Method', 'Status', 'Fee (KES)', 'Fee basis', 'Invoice', 'Receipt'],
                  ...vendorRfqPayments.map((payment) => [
                    payment.quoteId,
                    payment.requestedAt,
                    payment.method,
                    payment.status,
                    payment.feeKes,
                    payment.feeBasis.formula,
                    payment.invoiceId,
                    payment.receiptId,
                  ]),
                ],
                `atelier-rfq-payments-${vendor.id}.csv`
              )
            }
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs ${AP_SURFACES.btnNeutral}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export payments
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <caption className="sr-only">RFQ unlocking payments for {vendor.name}</caption>
            <thead>
              <tr className="border-b border-[#CBD2DE] dark:border-[#272B36] text-[11px] uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
                <th scope="col" className="py-2 pr-3">RFQ</th>
                <th scope="col" className="py-2 pr-3">Fee basis</th>
                <th scope="col" className="py-2 pr-3">Method</th>
                <th scope="col" className="py-2 pr-3">Status</th>
                <th scope="col" className="py-2 pr-3 text-right">Fee</th>
              </tr>
            </thead>
            <tbody>
              {vendorRfqPayments.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-[#525C6E] dark:text-[#9CA3AF]">
                    No RFQ payments yet.
                  </td>
                </tr>
              )}
              {vendorRfqPayments.map((payment) => (
                <tr key={payment.id} className="border-b border-[#CBD2DE]/60 dark:border-[#272B36]/60">
                  <td className="py-2 pr-3 font-mono text-[#20232B] dark:text-[#F4F5F7]">
                    {payment.quoteId}
                  </td>
                  <td className="py-2 pr-3 text-[#525C6E] dark:text-[#9CA3AF]">
                    {payment.feeBasis.formula}
                  </td>
                  <td className="py-2 pr-3 capitalize text-[#525C6E] dark:text-[#9CA3AF]">
                    {payment.method}
                  </td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        payment.status === 'verified'
                          ? 'bg-[#1E3A5F]/12 text-[#162D4A] dark:text-[#A8CCF5]'
                          : 'bg-[#FFC247]/20 text-[#7A5100] dark:text-[#FFD67A]'
                      }`}
                    >
                      {payment.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                    {formatCurrency(payment.feeKes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`${CARD} p-5`}>
          <div className="flex items-center gap-2">
            <Receipt className={`h-4 w-4 ${NAVY}`} aria-hidden="true" />
            <h3 className="font-serif text-xl font-semibold text-[#20232B] dark:text-[#F4F5F7]">
              Subscription charges
            </h3>
          </div>
          <div className="mt-3 max-h-72 overflow-y-auto text-xs">
            {subscriptionTxns.length === 0 && <p className="text-[#525C6E] dark:text-[#9CA3AF]">No subscription charges yet.</p>}
            {subscriptionTxns.map((txn) => (
              <div
                key={txn.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD2DE]/60 py-2 dark:border-[#272B36]/60"
              >
                <div>
                  <p className="text-[#20232B] dark:text-[#F4F5F7]">{txn.description}</p>
                  <p className="font-mono text-[10px] text-[#525C6E] dark:text-[#9CA3AF]">
                    {txn.date} · {txn.invoiceId ?? txn.id}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                  {formatCurrency(Math.abs(txn.amountKes))}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              downloadLedger(
                [
                  ['Invoice', 'Receipt', 'Date', 'Plan', 'Description', 'Amount (KES)', 'Status'],
                  ...subscriptionTxns.map((txn) => [
                    txn.invoiceId ?? txn.id,
                    txn.receiptId ?? txn.id,
                    txn.date,
                    txn.planId ?? '',
                    txn.description,
                    Math.abs(txn.amountKes),
                    txn.status ?? 'verified',
                  ]),
                ],
                `atelier-subscription-invoices-${vendor.id}.csv`
              )
            }
            className={`mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs ${AP_SURFACES.btnNeutral}`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Download invoices &amp; receipts
          </button>
        </div>

        <div className={`${CARD} p-5`}>
          <div className="flex items-center gap-2">
            <Wallet className={`h-4 w-4 ${NAVY}`} aria-hidden="true" />
            <h3 className="font-serif text-xl font-semibold text-[#20232B] dark:text-[#F4F5F7]">
              Ata Wallet
            </h3>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
            {formatCurrency(vendor.walletBalance)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#525C6E] dark:text-[#9CA3AF]">
            {quoteRequests.filter((quote) => quote.vendorId === vendor.id).length} RFQs assigned to
            this supplier. Wallet top-ups are separate from card subscription payments.
          </p>
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#1E3A5F]/6 p-3 text-[11px] leading-relaxed text-[#162D4A] dark:text-[#A8CCF5]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>
              Contact details remain masked until payment is verified. Failed payments never
              unlock an RFQ.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
            <span>{platformConfig.paymentProviderChargesNote}</span>
          </div>
        </div>
      </div>

      <div className={`${CARD} p-5`}>
        <h3 className={`font-serif text-xl font-semibold ${NAVY}`}>Billing terms</h3>
        <div className="mt-3 grid gap-3 text-[11px] leading-relaxed text-[#525C6E] dark:text-[#9CA3AF] md:grid-cols-2">
          <p>
            Subscriptions bill monthly and show a next renewal date. Cancel at any time; access
            continues until the end of the paid period. Expired plans restrict new activity but
            preserve existing business data.
          </p>
          <p>
            RFQ fees are separate: 0.5% of the customer&apos;s declared estimated value, with a
            KES {platformConfig.rfq.minFeeKes} minimum and KES {platformConfig.rfq.maxFeeKes}{' '}
            maximum. A range uses its midpoint. No usable budget uses a disclosed category fee.
          </p>
          <p>
            Automatic payments are optional and can be disabled here. Limits are enforced before
            charging. Refunds or credits are reviewed for invalid, duplicate or misrepresented
            RFQs, not because a supplier did not win a contract.
          </p>
          <p>
            Taxes and payment-provider charges are shown before payment where applicable. Final
            commercial terms require Kenyan legal and tax review before launch.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px]">
          <CalendarDays className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
          <span className="text-[#525C6E] dark:text-[#9CA3AF]">
            Last configuration update: {platformConfig.updatedAt.slice(0, 10)} by{' '}
            {platformConfig.updatedBy}
          </span>
        </div>
      </div>
     </fieldset>
    </section>
  );
};
