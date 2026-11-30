import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Download,
  Package,
} from 'lucide-react';
import { QuoteRequest, RentalDispatch, RentalProduct, Vendor } from '../types/rental';
import { AP_SURFACES } from '../utils/designTokens';
import { calculateSellerQuoteTotals, formatCurrency } from '../utils/pricing';
import { downloadCsv } from '../utils/spreadsheets';

interface SellerAnalyticsTabProps {
  activeVendor: Vendor;
  vendorQuotes: QuoteRequest[];
  vendorProducts: RentalProduct[];
  vendorDispatches: RentalDispatch[];
  onOpenInventory: () => void;
  onOpenRfqs: () => void;
  onExportToast: (message: string) => void;
}

export interface MonthlyPoint {
  id: string;
  label: string;
  revenue: number;
  bookings: number;
  isCurrent?: boolean;
}

export interface TopItemPoint {
  id: string;
  name: string;
  category: string;
  bookedUnits: number;
  stockQty: number;
  utilizationPct: number;
  revenueKes: number;
}

export interface FunnelPoint {
  label: string;
  count: number;
  valueKes: number;
  ratePct: number;
}

/** Six calendar months of confirmed revenue from real quote and manual dispatch records. */
export function buildMonthlyTrend(
  quotes: QuoteRequest[],
  dispatches: RentalDispatch[]
): MonthlyPoint[] {
  const now = new Date();
  const months: { key: string; label: string }[] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: date.toLocaleString('en-KE', { month: 'short' }),
    });
  }

  const buckets = new Map(
    months.map((month) => [month.key, { revenue: 0, bookings: 0 }])
  );

  for (const quote of quotes) {
    if (quote.status !== 'accepted') continue;
    const bucket = buckets.get(quote.updatedAt.slice(0, 7));
    if (!bucket) continue;
    bucket.revenue += calculateSellerQuoteTotals(quote.lineItems, quote.sellerQuote).finalTotal;
    bucket.bookings += 1;
  }

  for (const dispatch of dispatches) {
    if (dispatch.source !== 'manual') continue;
    const bucket = buckets.get(dispatch.createdAt.slice(0, 7));
    if (!bucket) continue;
    bucket.revenue += dispatch.quoteValueKes;
    bucket.bookings += 1;
  }

  return months.map((month, index) => ({
    id: `month-${month.key}`,
    label: month.label,
    revenue: buckets.get(month.key)?.revenue ?? 0,
    bookings: buckets.get(month.key)?.bookings ?? 0,
    isCurrent: index === months.length - 1,
  }));
}

/** Quote-to-booking funnel derived entirely from the current vendor's records. */
export function buildFunnel(quotes: QuoteRequest[]): FunnelPoint[] {
  let receivedValue = 0;
  let unlockedCount = 0;
  let unlockedValue = 0;
  let quotedSentCount = 0;
  let quotedValue = 0;
  let acceptedCount = 0;
  let confirmedRevenue = 0;

  for (const quote of quotes) {
    const totals = calculateSellerQuoteTotals(quote.lineItems, quote.sellerQuote);
    const value =
      quote.status === 'estimate_requested' ? quote.estimateSummary.estimatedTotal : totals.finalTotal;
    receivedValue += value;
    if (quote.isUnlockedBySeller === true) {
      unlockedCount += 1;
      unlockedValue += value;
    }
    if (quote.status === 'quote_ready' || quote.status === 'accepted' || quote.status === 'declined') {
      quotedSentCount += 1;
      quotedValue += totals.finalTotal;
    }
    if (quote.status === 'accepted') {
      acceptedCount += 1;
      confirmedRevenue += totals.finalTotal;
    }
  }

  const totalReceived = quotes.length;
  return [
    { label: 'RFQs Received', count: totalReceived, valueKes: receivedValue, ratePct: 100 },
    {
      label: 'Unlocked & Reviewed',
      count: unlockedCount,
      valueKes: unlockedValue,
      ratePct: totalReceived > 0 ? Math.round((unlockedCount / totalReceived) * 100) : 0,
    },
    {
      label: 'Formal Quotes Sent',
      count: quotedSentCount,
      valueKes: quotedValue,
      ratePct: totalReceived > 0 ? Math.round((quotedSentCount / totalReceived) * 100) : 0,
    },
    {
      label: 'Confirmed Bookings',
      count: acceptedCount,
      valueKes: confirmedRevenue,
      ratePct: totalReceived > 0 ? Math.round((acceptedCount / totalReceived) * 100) : 0,
    },
  ];
}

/** Per-item booked units and revenue from quoted and manually dispatched records. */
export function buildTopItemPerformance(
  products: RentalProduct[],
  quotes: QuoteRequest[],
  dispatches: RentalDispatch[]
): TopItemPoint[] {
  const itemPerfMap = new Map<string, Omit<TopItemPoint, 'utilizationPct'>>();

  for (const product of products) {
    itemPerfMap.set(product.id, {
      id: product.id,
      name: product.name,
      category: product.category,
      bookedUnits: 0,
      stockQty: product.stockQty,
      revenueKes: 0,
    });
  }

  for (const quote of quotes) {
    if (quote.status === 'declined') continue;
    for (const lineItem of quote.lineItems) {
      const entry = itemPerfMap.get(lineItem.productId) ?? {
        id: lineItem.productId,
        name: lineItem.productName,
        category: lineItem.category,
        bookedUnits: 0,
        stockQty: lineItem.quantity,
        revenueKes: 0,
      };
      entry.bookedUnits += lineItem.quantity;
      entry.revenueKes += Math.max(
        0,
        lineItem.quotedRate * lineItem.quantity * lineItem.days - lineItem.discountAmount
      );
      itemPerfMap.set(lineItem.productId, entry);
    }
  }

  for (const dispatch of dispatches) {
    if (dispatch.source !== 'manual') continue;
    const totalDispatchUnits = Math.max(
      1,
      dispatch.items.reduce((sum, item) => sum + item.quantity, 0)
    );
    for (const item of dispatch.items) {
      const entry = itemPerfMap.get(item.productId);
      if (!entry) continue;
      entry.bookedUnits += item.quantity;
      entry.revenueKes += Math.round((item.quantity / totalDispatchUnits) * dispatch.quoteValueKes);
    }
  }

  return Array.from(itemPerfMap.values())
    .map((item) => ({
      ...item,
      utilizationPct:
        item.stockQty > 0
          ? Math.min(100, Math.round((item.bookedUnits / item.stockQty) * 100))
          : 0,
    }))
    .sort((a, b) => b.revenueKes - a.revenueKes || b.bookedUnits - a.bookedUnits)
    .slice(0, 6);
}

export function buildAnalyticsExportRows(
  activeVendor: Vendor,
  monthlyTrend: MonthlyPoint[],
  topItems: TopItemPoint[],
  funnel: FunnelPoint[]
): unknown[][] {
  const todayIso = new Date().toISOString().slice(0, 10);
  const rows: unknown[][] = [
    ['Atelier Pavilion - Company Analytics Report'],
    ['Rental House', activeVendor.name],
    ['City', activeVendor.city],
    ['Generated', todayIso],
    [],
    ['Monthly Revenue Trend'],
    ['Month', 'Revenue (KES)', 'Confirmed Bookings'],
    ...monthlyTrend.map((m) => [m.label, m.revenue, m.bookings]),
    [],
    ['Quote Conversion Funnel'],
    ['Stage', 'Count', 'Pipeline Value (KES)', 'Conversion %'],
    ...funnel.map((s) => [s.label, s.count, s.valueKes, `${s.ratePct}%`]),
    [],
    ['Top Rental Items'],
    ['Item Name', 'Category', 'Booked Units', 'Shelf Stock', 'Utilization %', 'Revenue (KES)'],
    ...topItems.map((item) => [
      item.name,
      item.category,
      item.bookedUnits,
      item.stockQty,
      `${item.utilizationPct}%`,
      item.revenueKes,
    ]),
  ];
  return rows;
}

export const SellerAnalyticsTab: React.FC<SellerAnalyticsTabProps> = ({
  activeVendor,
  vendorQuotes,
  vendorProducts,
  vendorDispatches,
  onOpenInventory,
  onOpenRfqs,
  onExportToast,
}) => {
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(5);

  const metrics = useMemo(() => {
    const funnel = buildFunnel(vendorQuotes);
    const [receivedStage, , quotedStage, acceptedStage] = funnel;
    const totalReceived = receivedStage.count;
    const quotedSentCount = quotedStage.count;
    const acceptedCount = acceptedStage.count;
    const receivedValue = receivedStage.valueKes;
    const quotedValue = quotedStage.valueKes;
    const confirmedRevenue = acceptedStage.valueKes;

    const declinedCount = vendorQuotes.filter((quote) => quote.status === 'declined').length;
    const unlockedCount = vendorQuotes.filter(
      (quote) => quote.isUnlockedBySeller === true
    ).length;

    const manualDispatchRevenue = vendorDispatches
      .filter((dispatch) => dispatch.source === 'manual')
      .reduce((sum, dispatch) => sum + dispatch.quoteValueKes, 0);

    const completedEventsCount =
      acceptedCount + vendorDispatches.filter((dispatch) => dispatch.source === 'manual').length;

    const currentMonthRevenue = confirmedRevenue + manualDispatchRevenue;
    const winRate = quotedSentCount > 0 ? Math.round((acceptedCount / quotedSentCount) * 100) : 0;

    const avgDealValue =
      acceptedCount > 0
        ? Math.round(confirmedRevenue / acceptedCount)
        : quotedSentCount > 0
          ? Math.round(quotedValue / quotedSentCount)
          : 0;

    const activeProducts = vendorProducts.filter((product) => product.isActive);
    const totalShelfUnits = activeProducts.reduce((sum, product) => sum + product.stockQty, 0);
    const deployedUnits = vendorDispatches
      .filter((dispatch) => dispatch.status !== 'returned')
      .reduce(
        (sum, dispatch) =>
          sum + dispatch.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
        0
      );
    const utilizationPct =
      totalShelfUnits > 0
        ? Math.min(100, Math.round((deployedUnits / totalShelfUnits) * 100))
        : 0;

    const monthlyTrend = buildMonthlyTrend(vendorQuotes, vendorDispatches);
    const topItems = buildTopItemPerformance(vendorProducts, vendorQuotes, vendorDispatches);
    const maxMonthRevenue = Math.max(1, ...monthlyTrend.map((month) => month.revenue));

    return {
      confirmedRevenue,
      manualDispatchRevenue,
      currentMonthRevenue,
      completedEventsCount,
      winRate,
      acceptedCount,
      declinedCount,
      quotedSentCount,
      unlockedCount,
      avgDealValue,
      utilizationPct,
      deployedUnits,
      totalShelfUnits,
      monthlyTrend,
      maxMonthRevenue,
      funnel,
      topItems,
    };
  }, [vendorQuotes, vendorProducts, vendorDispatches]);

  const activeMonth = metrics.monthlyTrend[selectedMonthIdx] ?? metrics.monthlyTrend[5];

  const handleExportCsv = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const rows = buildAnalyticsExportRows(
      activeVendor,
      metrics.monthlyTrend,
      metrics.topItems,
      metrics.funnel
    );
    downloadCsv(`atelier-analytics-${activeVendor.id}-${todayIso}.csv`, rows);
    onExportToast('Company analytics report exported as CSV');
  };

  return (
    <section className="mt-6 space-y-6">
      {/* Executive Summary KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`p-5 ${AP_SURFACES.card}`}>
          <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
            Confirmed Revenue
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
            {formatCurrency(metrics.confirmedRevenue + metrics.manualDispatchRevenue)}
          </p>
          <p className="mt-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
            {metrics.monthlyTrend[metrics.monthlyTrend.length - 1]?.label} confirmed bookings:{' '}
            <span className="font-mono tabular-nums">
              {metrics.monthlyTrend[metrics.monthlyTrend.length - 1]?.bookings ?? 0}
            </span>
          </p>
        </div>

        <div className={`p-5 ${AP_SURFACES.card}`}>
          <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
            Quote Win Rate
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
            {metrics.winRate}%
          </p>
          <p className="mt-2 text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
            {metrics.acceptedCount} won · {metrics.quotedSentCount} quoted
          </p>
        </div>

        <div className={`p-5 ${AP_SURFACES.card}`}>
          <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
            Average Booking
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
            {formatCurrency(metrics.avgDealValue)}
          </p>
          <p className="mt-2 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
            Across {metrics.completedEventsCount}{' '}
            {metrics.completedEventsCount === 1 ? 'confirmed event' : 'confirmed events'}
          </p>
        </div>

        <div className={`p-5 ${AP_SURFACES.card}`}>
          <p className="text-xs font-mono uppercase tracking-wider text-[#525C6E] dark:text-[#9CA3AF]">
            Fleet Utilization
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
            {metrics.utilizationPct}%
          </p>
          <p className="mt-2 text-xs text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
            {metrics.deployedUnits.toLocaleString('en-KE')} of{' '}
            {metrics.totalShelfUnits.toLocaleString('en-KE')} units active
          </p>
        </div>
      </div>

      {/* Main Analytics Split: 6-Month Revenue Trend + Quote Conversion Funnel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Revenue Trend Bar Chart */}
        <div className={`p-6 lg:col-span-7 ${AP_SURFACES.card}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                6-Month Revenue Trend
              </h2>
              <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                Click or hover a month to inspect confirmed rental revenue
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-base font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                {formatCurrency(activeMonth.revenue)}
              </p>
              <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                {activeMonth.label} · {activeMonth.bookings} bookings
              </p>
            </div>
          </div>

          <div
            className="mt-6 grid grid-cols-6 items-end gap-3 h-52 pt-4"
            role="group"
            aria-label="Monthly revenue bars"
          >
            {metrics.monthlyTrend.map((point, idx) => {
              const heightPct = Math.max(
                14,
                Math.round((point.revenue / metrics.maxMonthRevenue) * 100)
              );
              const isSelected = idx === selectedMonthIdx;
              return (
                <button
                  key={point.id}
                  type="button"
                  onMouseEnter={() => setSelectedMonthIdx(idx)}
                  onFocus={() => setSelectedMonthIdx(idx)}
                  onClick={() => setSelectedMonthIdx(idx)}
                  className="group flex h-full flex-col items-center justify-end gap-2 cursor-pointer focus:outline-none"
                >
                  <span className="font-mono text-[10px] font-semibold text-[#525C6E] dark:text-[#9CA3AF] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity tabular-nums">
                    {Math.round(point.revenue / 1000)}k
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[42px] rounded-t-xl transition-all duration-200 ${
                        isSelected
                          ? 'bg-[#1E3A5F]'
                          : 'bg-[#1E3A5F]/22 dark:bg-[#1E3A5F]/30 group-hover:bg-[#1E3A5F]/60'
                      }`}
                    />
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isSelected
                        ? 'font-bold text-[#20232B] dark:text-[#F4F5F7]'
                        : 'text-[#525C6E] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {point.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quote Conversion Funnel */}
        <div className={`p-6 lg:col-span-5 ${AP_SURFACES.card}`}>
          <div className="flex items-baseline justify-between gap-2 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                Quote Conversion Funnel
              </h2>
              <p className="mt-0.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                RFQ progression to confirmed booking
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRfqs}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] hover:underline cursor-pointer"
            >
              <span>RFQs</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {metrics.funnel.map((stage, i) => {
              const barColors = [
                'bg-[#525C6E]',
                'bg-[#FFC247]',
                'bg-[#1E3A5F]',
                'bg-[#1E3A5F]',
              ];
              return (
                <div key={stage.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                      {stage.label}
                    </span>
                    <span className="font-mono text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                      {stage.count} ({stage.ratePct}%) · {formatCurrency(stage.valueKes)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F0EA] dark:bg-[#111318]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColors[i] ?? 'bg-[#1E3A5F]'}`}
                      style={{ width: `${Math.max(stage.count > 0 ? 6 : 0, stage.ratePct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Performing Rental Items */}
      <div className={`overflow-hidden ${AP_SURFACES.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
            <h2 className="text-xs font-bold tracking-wide text-[#20232B] dark:text-[#F4F5F7]">
              Top Rental Items by Revenue & Demand
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenInventory}
              className="text-xs font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] hover:underline cursor-pointer"
            >
              Manage Inventory →
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {metrics.topItems.length === 0 ? (
          <div className="p-8 text-center">
            <Package
              className="mx-auto h-8 w-8 text-[#525C6E] dark:text-[#9CA3AF]"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-semibold text-[#20232B] dark:text-[#F4F5F7]">
              No rental item activity yet
            </p>
            <p className="mt-1 text-xs text-[#525C6E] dark:text-[#9CA3AF]">
              Add products and issue quotes to start tracking SKU demand and revenue.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">Top performing rental equipment</caption>
              <thead>
                <tr className="border-b border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF]">
                  <th scope="col" className="py-2.5 px-5 font-semibold">Item</th>
                  <th scope="col" className="py-2.5 px-3 font-semibold">Category</th>
                  <th scope="col" className="py-2.5 px-3 text-right font-semibold">Units Quoted / Booked</th>
                  <th scope="col" className="py-2.5 px-3 text-right font-semibold">Utilization</th>
                  <th scope="col" className="py-2.5 px-5 text-right font-semibold">Revenue (KES)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD2DE] dark:divide-[#272B36]">
                {metrics.topItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F3F0EA]/60 dark:hover:bg-[#1F242D]/60 transition-colors">
                    <td className="py-3 px-5 font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                      {item.name}
                    </td>
                    <td className="py-3 px-3 text-[#525C6E] dark:text-[#9CA3AF]">
                      {item.category}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                      {item.bookedUnits.toLocaleString('en-KE')} / {item.stockQty.toLocaleString('en-KE')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#1E3A5F] dark:text-[#A8CCF5]">
                      {item.utilizationPct}%
                    </td>
                    <td className="py-3 px-5 text-right font-mono font-bold tabular-nums text-[#20232B] dark:text-[#F4F5F7]">
                      {formatCurrency(item.revenueKes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
