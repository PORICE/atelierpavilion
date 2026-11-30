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
      <div className={AP_SURFACES.card}>
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#0F766E] dark:text-[#2DD4BF]">
              Supplier billing
            </p>
            <h2
              id="billing-heading"
              className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Subscription &amp; RFQ payments
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              Subscriptions and RFQ unlock fees bill separately.
            </p>
          </div>
          <div className="min-w-[220px] rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] p-4 dark:bg-[#090D16]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Current plan
            </p>
            <p className="mt-1 text-lg font-bold text-[#0F766E] dark:text-[#2DD4BF]">{currentPlan.name}</p>
            <p className="mt-1 font-mono text-xs tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
              {formatCurrency(currentPlan.monthlyPriceKes)} / mo
            </p>
            <div className="mt-3 space-y-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
              <p>Status: {status}</p>
              <p>
                Renewal:{' '}
                <span className="font-mono tabular-nums">
                  {vendor.currentPeriodEnd ?? 'Not scheduled'}
                </span>
              </p>
              <p>
                Listings: {activeProducts.length} /{' '}
                {currentPlan.maxActiveProducts ?? 'unlimited'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className={AP_SURFACES.card}>
        <div className="border-b border-[#E2E8F0] dark:border-[#1F2937] p-5">
          <h3 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">Plans</h3>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Listings and records stay preserved on plan changes.
          </p>
        </div>
        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
          {platformConfig.plans.map((plan) => {
            const isCurrent = plan.id === vendor.planId;
            const isUpgrade = plan.monthlyPriceKes > currentPlan.monthlyPriceKes;
            return (
              <article
                key={plan.id}
                className={`rounded-[var(--ap-radius-lg,10px)] border p-4 ${
                  isCurrent
                    ? 'border-[#0F766E] dark:border-[#14B8A6] bg-[#F0FDFA] dark:bg-[#134E4A]/30'
                    : 'border-[#E2E8F0] dark:border-[#1F2937]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                    {plan.name}
                  </h4>
                  {isCurrent && (
                    <span className="rounded-[var(--ap-radius-sm,4px)] bg-[#0F766E]/15 dark:bg-[#14B8A6]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                      Current
                    </span>
                  )}
                </div>
                <p className="mt-2 font-mono text-sm font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {plan.monthlyPriceKes === 0 ? 'Free' : formatCurrency(plan.monthlyPriceKes)}
                  {plan.monthlyPriceKes > 0 && (
                    <span className="text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                      {' '}
                      / mo
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  {plan.maxActiveProducts === null
                    ? 'Unlimited listings'
                    : `Up to ${plan.maxActiveProducts} listings`}
                  {' · '}
                  {plan.maxStaffAccounts} staff
                </p>
                <ul className="mt-3 space-y-1 text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {plan.features.slice(0, 5).map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                {!isCurrent && (
                  <button
                    type="button"
                    onClick={() => handlePlanSwitch(plan.id)}
                    className={`mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 text-xs font-semibold cursor-pointer ${
                      isUpgrade ? AP_SURFACES.btnPrimary : AP_SURFACES.btnNeutral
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
        <div className={`${AP_SURFACES.card} p-5`}>
          <h3 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Choose listings to archive
          </h3>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
            {targetPlan?.name} allows {targetPlan?.maxActiveProducts} active listings. Select{' '}
            {activeProducts.length - (targetPlan?.maxActiveProducts ?? 0)} to archive.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {activeProducts.map((product) => (
              <label
                key={product.id}
                className="flex items-center gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] px-3 py-2 text-xs"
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
                  className="h-4 w-4 accent-[#0F766E]"
                />
                <span className="text-[#0F172A] dark:text-[#F8FAFC]">{product.name}</span>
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
              className={`inline-flex h-10 items-center gap-2 rounded-[var(--ap-radius-md,8px)] px-4 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${AP_SURFACES.btnPrimary}`}
            >
              Archive {archiveIds.length} &amp; Downgrade
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingDowngradeId(null);
                setArchiveIds([]);
              }}
              className={`inline-flex h-10 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs font-semibold cursor-pointer ${AP_SURFACES.btnNeutral}`}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {vendor.planId !== 'free' && (
        <div className={`${AP_SURFACES.card} flex flex-wrap items-center justify-between gap-3 p-5`}>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">Cancel subscription</h3>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
              Access runs until {vendor.currentPeriodEnd ?? 'period end'}.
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
                className={`inline-flex h-10 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs font-semibold cursor-pointer ${AP_SURFACES.btnPrimary}`}
              >
                Confirm Free Plan
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className={`inline-flex h-10 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs font-semibold cursor-pointer ${AP_SURFACES.btnNeutral}`}
              >
                Keep plan
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className={`inline-flex h-10 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs font-semibold cursor-pointer ${AP_SURFACES.btnNeutral}`}
            >
              Cancel at period end
            </button>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`${AP_SURFACES.card} p-5`}>
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Payment methods
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Display labels only; charges use Stripe checkout.
          </p>
          <div className="mt-4 space-y-2">
            {(vendor.savedPaymentMethods ?? []).length === 0 && (
              <p className="rounded-[var(--ap-radius-md,8px)] border border-dashed border-[#E2E8F0] dark:border-[#1F2937] p-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No saved cards.
              </p>
            )}
            {(vendor.savedPaymentMethods ?? []).map((method) => (
              <div
                key={method.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] p-3"
              >
                <div>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {method.brand} ·••• {method.last4}
                  </p>
                  <p className="font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                    {method.tokenRef}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDefaultPaymentMethod(vendor.id, method.id)}
                    disabled={method.isDefault}
                    className={`inline-flex min-h-[44px] items-center rounded-[var(--ap-radius-md,8px)] px-2.5 text-[11px] font-semibold cursor-pointer ${
                      method.isDefault
                        ? 'bg-[#F0FDFA] text-[#0F766E] dark:bg-[#134E4A]/40 dark:text-[#2DD4BF]'
                        : AP_SURFACES.btnNeutral
                    }`}
                  >
                    {method.isDefault ? 'Default' : 'Set default'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedPaymentMethod(vendor.id, method.id)}
                    aria-label={`Remove ${method.brand} card`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#DC2626]/40 text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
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
              <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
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
            className={`mt-3 inline-flex h-10 items-center gap-2 rounded-[var(--ap-radius-md,8px)] px-4 text-xs font-semibold cursor-pointer ${AP_SURFACES.btnPrimary}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Save card label
          </button>
        </div>

        <div className={`${AP_SURFACES.card} p-5`}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Automatic RFQ payment
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Uses Stripe checkout; display labels do not auto-charge.
          </p>
          <label className="mt-4 flex items-center justify-between rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] p-3">
            <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Enable auto-unlock
            </span>
            <input
              type="checkbox"
              checked={Boolean(vendor.autoPayRfqEnabled)}
              disabled={!(vendor.savedPaymentMethods ?? []).length}
              onChange={(e) =>
                setVendorRfqSettings(vendor.id, { autoPayRfqEnabled: e.target.checked })
              }
              className="h-5 w-5 accent-[#0F766E]"
            />
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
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
              <span className="mt-1 block font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                Today: {formatCurrency(dailySpend)}
              </span>
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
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
              <span className="mt-1 block font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                Month: {formatCurrency(monthlySpend)}
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className={`${AP_SURFACES.card} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">RFQ payment history</h3>
            <p className="mt-1 font-mono text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              {rfqTxns.length} unlocks ·{' '}
              {formatCurrency(
                rfqTxns.reduce((sum, txn) => sum + Math.abs(txn.amountKes), 0)
              )}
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
            className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 text-xs ${AP_SURFACES.btnNeutral}`}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <caption className="sr-only">RFQ unlocking payments for {vendor.name}</caption>
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#1F2937] text-[11px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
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
                  <td colSpan={5} className="py-5 text-center text-[#64748B] dark:text-[#94A3B8]">
                    No RFQ payments yet.
                  </td>
                </tr>
              )}
              {vendorRfqPayments.map((payment) => (
                <tr key={payment.id} className="border-b border-[#E2E8F0]/60 dark:border-[#1F2937]/60">
                  <td className="py-2 pr-3 font-mono text-[#0F172A] dark:text-[#F8FAFC]">
                    {payment.quoteId}
                  </td>
                  <td className="py-2 pr-3 text-[#475569] dark:text-[#94A3B8]">
                    {payment.feeBasis.formula}
                  </td>
                  <td className="py-2 pr-3 capitalize text-[#475569] dark:text-[#94A3B8]">
                    {payment.method}
                  </td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-[var(--ap-radius-sm,4px)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        payment.status === 'verified'
                          ? 'bg-[#ECFDF5] text-[#059669] dark:bg-[#064E3B]/50 dark:text-[#34D399]'
                          : 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/50 dark:text-[#FBBF24]'
                      }`}
                    >
                      {payment.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                    {formatCurrency(payment.feeKes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`${AP_SURFACES.card} p-5`}>
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Subscription charges
            </h3>
          </div>
          <div className="mt-3 max-h-72 overflow-y-auto text-xs">
            {subscriptionTxns.length === 0 && <p className="text-[#64748B] dark:text-[#94A3B8]">No subscription charges yet.</p>}
            {subscriptionTxns.map((txn) => (
              <div
                key={txn.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0]/60 py-2 dark:border-[#1F2937]/60"
              >
                <div>
                  <p className="text-[#0F172A] dark:text-[#F8FAFC]">{txn.description}</p>
                  <p className="font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                    {txn.date} · {txn.invoiceId ?? txn.id}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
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
            className={`mt-4 inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 text-xs ${AP_SURFACES.btnNeutral}`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Download CSV
          </button>
        </div>

        <div className={`${AP_SURFACES.card} p-5`}>
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Ata Wallet
            </h3>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {formatCurrency(vendor.walletBalance)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
            {quoteRequests.filter((quote) => quote.vendorId === vendor.id).length} assigned RFQs · Top-ups separate from card plans.
          </p>
          <div className="mt-4 flex items-start gap-2 rounded-[var(--ap-radius-md,8px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 p-3 text-[11px] leading-relaxed text-[#0F766E] dark:text-[#2DD4BF]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <p>
              Contacts unlock after payment verification.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <span>{platformConfig.paymentProviderChargesNote}</span>
          </div>
        </div>
      </div>

      <div className={`${AP_SURFACES.card} p-5`}>
        <h3 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">Billing terms</h3>
        <div className="mt-3 grid gap-3 text-[11px] leading-relaxed text-[#475569] dark:text-[#94A3B8] md:grid-cols-2">
          <p>
            Monthly billing; cancel anytime with access until period end.
          </p>
          <p>
            RFQ fee: 0.5% of declared value (KES {platformConfig.rfq.minFeeKes}–{platformConfig.rfq.maxFeeKes}).
          </p>
          <p>
            Auto-unlock enforces spend caps; credits cover invalid or duplicate RFQs only.
          </p>
          <p>
            Taxes and provider fees appear before checkout.
          </p>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px]">
          <CalendarDays className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
          <span className="text-[#64748B] dark:text-[#94A3B8]">
            Updated {platformConfig.updatedAt.slice(0, 10)} · {platformConfig.updatedBy}
          </span>
        </div>
      </div>
     </fieldset>
    </section>
  );
};
