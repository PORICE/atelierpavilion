import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Download,
  Package,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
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

/** Top 5-6 per-item booked units and revenue from quoted and manually dispatched records. */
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
    .slice(0, 5);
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
  const metrics = useMemo(() => {
    const funnel = buildFunnel(vendorQuotes);
    const [receivedStage, , quotedStage, acceptedStage] = funnel;
    const totalReceived = receivedStage.count;
    const quotedSentCount = quotedStage.count;
    const acceptedCount = acceptedStage.count;
    const receivedValue = receivedStage.valueKes;
    const quotedValue = quotedStage.valueKes;
    const confirmedRevenue = acceptedStage.valueKes;

    const manualDispatchRevenue = vendorDispatches
      .filter((dispatch) => dispatch.source === 'manual')
      .reduce((sum, dispatch) => sum + dispatch.quoteValueKes, 0);

    const completedEventsCount =
      acceptedCount + vendorDispatches.filter((dispatch) => dispatch.source === 'manual').length;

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

    return {
      confirmedRevenue,
      manualDispatchRevenue,
      currentMonthRevenue: confirmedRevenue + manualDispatchRevenue,
      completedEventsCount,
      winRate,
      acceptedCount,
      quotedSentCount,
      avgDealValue,
      utilizationPct,
      deployedUnits,
      totalShelfUnits,
      monthlyTrend,
      funnel,
      topItems,
    };
  }, [vendorQuotes, vendorProducts, vendorDispatches]);

  const handleExportCsv = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const rows = buildAnalyticsExportRows(
      activeVendor,
      metrics.monthlyTrend,
      metrics.topItems,
      metrics.funnel
    );
    downloadCsv(`atelier-company-analytics-${activeVendor.id}-${todayIso}.csv`, rows);
    onExportToast('Company analytics report exported as CSV');
  };

  return (
    <section className="mt-6 space-y-6 pb-16">
      {/* Header Banner & Export */}
      <div className={`p-6 ${AP_SURFACES.card}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
              <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Company Analytics
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleExportCsv}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-lg,10px)] px-4 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Executive Summary KPI Row */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-6">
          <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9]/70 dark:bg-[#090D16]/60 p-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Confirmed Revenue
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
              {formatCurrency(metrics.currentMonthRevenue)}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
              {metrics.completedEventsCount} confirmed bookings
            </p>
          </div>

          <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9]/70 dark:bg-[#090D16]/60 p-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Quote Win Rate
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
              {metrics.winRate}%
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
              {metrics.acceptedCount} won · {metrics.quotedSentCount} quoted
            </p>
          </div>

          <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9]/70 dark:bg-[#090D16]/60 p-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Average Booking
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
              {formatCurrency(metrics.avgDealValue)}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
              Per agreement
            </p>
          </div>

          <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9]/70 dark:bg-[#090D16]/60 p-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              Fleet Utilization
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
              {metrics.utilizationPct}%
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
              {metrics.deployedUnits} / {metrics.totalShelfUnits} active
            </p>
          </div>
        </div>
      </div>

      {/* Recharts Dashboard Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Revenue Growth Area Chart */}
        <div className={`p-6 lg:col-span-7 ${AP_SURFACES.card}`}>
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Monthly Revenue Growth
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                6-month revenue (KES)
              </p>
            </div>
          </div>
          <div className="h-72 w-full pt-6">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.monthlyTrend} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(Number(val) || 0), 'Revenue']}
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: '#1F2937',
                    borderRadius: '10px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revenueGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quote Conversion Funnel Bar Chart */}
        <div className={`p-6 lg:col-span-5 ${AP_SURFACES.card}`}>
          <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Conversion Funnel
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenRfqs}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
            >
              <span>RFQs</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="h-72 w-full pt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.funnel} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                <XAxis type="number" stroke="#64748B" fontSize={11} />
                <YAxis dataKey="label" type="category" stroke="#64748B" fontSize={11} width={110} tickLine={false} />
                <Tooltip
                  formatter={(val: any, _name: any, item: any) => [`${val} (${item.payload.ratePct}%)`, 'Inquiries']}
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: '#1F2937',
                    borderRadius: '10px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#0F766E" radius={[0, 8, 8, 0]}>
                  {metrics.funnel.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={['#64748B', '#D97706', '#0F766E', '#059669'][index % 4]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top 5 Rental Items Bar Chart & Interactive Cards */}
      <div className={`p-6 ${AP_SURFACES.card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Top 5 Rental Items
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenInventory}
            className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
          >
            Inventory →
          </button>
        </div>

        {metrics.topItems.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="mx-auto h-8 w-8 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              No rental activity yet
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 pt-6 items-center">
            {/* Top Items Bar Chart */}
            <div className="h-72 w-full lg:col-span-7">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.topItems} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                  <XAxis type="number" stroke="#64748B" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <YAxis dataKey="name" type="category" stroke="#64748B" fontSize={11} width={120} tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => [formatCurrency(Number(val) || 0), 'Revenue']}
                    contentStyle={{
                      backgroundColor: '#111827',
                      borderColor: '#1F2937',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="revenueKes" fill="#14B8A6" radius={[0, 8, 8, 0]}>
                    {metrics.topItems.map((_, idx) => (
                      <Cell key={`top-cell-${idx}`} fill={['#0F766E', '#0D9488', '#14B8A6', '#2DD4BF', '#5EEAD4'][idx % 5]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Top Items Detailed List / Cards */}
            <div className="lg:col-span-5 space-y-3">
              {metrics.topItems.map((item, idx) => (
                <div key={item.id} className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9]/60 dark:bg-[#090D16]/50 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-[var(--ap-radius-md,8px)] bg-[#F0FDFA] dark:bg-[#134E4A]/40 font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {item.category} · {item.bookedUnits} booked ({item.utilizationPct}%)
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {formatCurrency(item.revenueKes)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
