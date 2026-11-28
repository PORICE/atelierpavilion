import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  MapPin,
  PackageCheck,
  Plus,
  Search,
  Trash2,
  Truck,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  DispatchLineItem,
  DispatchStatus,
  RentalDispatch,
  RentalProduct,
  Vendor,
} from '../types/rental';
import {
  diffDaysBetweenIso,
  getLocalTodayIso,
  getProductStockAllocation,
  getVendorTeamMembers,
} from '../utils/operations';
import { addDaysIso, formatCurrency, formatDateShort } from '../utils/pricing';
import { StatusBadge } from './StatusBadge';

interface SellerDispatchTabProps {
  activeVendor: Vendor;
  vendorProducts: RentalProduct[];
  canManageDispatches: boolean;
}

const DISPATCH_STATUS_META: Record<
  DispatchStatus,
  { label: string; toneClass: string }
> = {
  scheduled: { label: 'Scheduled Setup', toneClass: 'text-[#9A7B4F]' },
  out_on_site: { label: 'Out on Site', toneClass: 'text-[#1C4532]' },
  collection_due: { label: 'Collection Due', toneClass: 'text-[#991B1B]' },
  returned: { label: 'Returned', toneClass: 'text-[#6B645C]' },
};

export const SellerDispatchTab: React.FC<SellerDispatchTabProps> = ({
  activeVendor,
  vendorProducts,
  canManageDispatches,
}) => {
  const {
    dispatches,
    preselectedDispatchProductId,
    setPreselectedDispatchProductId,
    createManualDispatch,
    updateDispatchStatus,
    deleteDispatch,
    showToast,
  } = useMarketplace();

  const todayIso = getLocalTodayIso();
  const teamMembers = useMemo(
    () => getVendorTeamMembers(activeVendor),
    [activeVendor]
  );

  const vendorDispatches = useMemo(
    () =>
      dispatches
        .filter((d) => d.vendorId === activeVendor.id)
        .sort((a, b) => {
          if (a.status === 'returned' && b.status !== 'returned') return 1;
          if (a.status !== 'returned' && b.status === 'returned') return -1;
          return a.collectionDate.localeCompare(b.collectionDate);
        }),
    [dispatches, activeVendor.id]
  );

  const [statusFilter, setStatusFilter] = useState<'all' | DispatchStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showComposer, setShowComposer] = useState(false);

  // Manual Rental Form State
  const [renterName, setRenterName] = useState('');
  const [renterPhone, setRenterPhone] = useState('');
  const [renterEmail, setRenterEmail] = useState('');
  const [eventName, setEventName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [setupDate, setSetupDate] = useState(todayIso);
  const [setupTime, setSetupTime] = useState('08:00');
  const [collectionDate, setCollectionDate] = useState(addDaysIso(todayIso, 2));
  const [collectionTime, setCollectionTime] = useState('10:00');
  const [initialStatus, setInitialStatus] = useState<DispatchStatus>('out_on_site');
  const [assignedMemberName, setAssignedMemberName] = useState(
    teamMembers[0]?.name ?? ''
  );
  const [notes, setNotes] = useState('');
  const [selectedItems, setSelectedItems] = useState<DispatchLineItem[]>([]);
  const [quoteValueKes, setQuoteValueKes] = useState<number>(0);

  // Sync preselected product from Inventory card click
  useEffect(() => {
    if (!preselectedDispatchProductId) return;
    const prod = vendorProducts.find((p) => p.id === preselectedDispatchProductId);
    if (prod) {
      const qty = Math.max(1, prod.minOrderQty || 1);
      setSelectedItems([
        { productId: prod.id, productName: prod.name, quantity: qty },
      ]);
      setQuoteValueKes(prod.dailyRate * qty * 2);
      setShowComposer(true);
    }
    setPreselectedDispatchProductId(null);
  }, [
    preselectedDispatchProductId,
    vendorProducts,
    setPreselectedDispatchProductId,
  ]);

  useEffect(() => {
    setAssignedMemberName(teamMembers[0]?.name ?? '');
  }, [activeVendor.id, teamMembers]);

  const computeSuggestedQuoteValue = (
    items: DispatchLineItem[],
    sDate: string,
    cDate: string
  ) => {
    const days = Math.max(1, diffDaysBetweenIso(sDate, cDate) || 1);
    return items.reduce((sum, item) => {
      const prod = vendorProducts.find((p) => p.id === item.productId);
      if (!prod) return sum;
      return sum + prod.dailyRate * item.quantity * days;
    }, 0);
  };

  const handleAddItemRow = (productId: string) => {
    const prod = vendorProducts.find((p) => p.id === productId);
    if (!prod) return;
    if (selectedItems.some((i) => i.productId === productId)) return;
    const nextItems = [
      ...selectedItems,
      {
        productId: prod.id,
        productName: prod.name,
        quantity: Math.max(1, prod.minOrderQty || 1),
      },
    ];
    setSelectedItems(nextItems);
    setQuoteValueKes(
      computeSuggestedQuoteValue(nextItems, setupDate, collectionDate)
    );
  };

  const handleUpdateItemQty = (productId: string, qty: number) => {
    const nextItems = selectedItems.map((item) =>
      item.productId === productId
        ? { ...item, quantity: Math.max(1, qty || 1) }
        : item
    );
    setSelectedItems(nextItems);
    setQuoteValueKes(
      computeSuggestedQuoteValue(nextItems, setupDate, collectionDate)
    );
  };

  const handleRemoveItemRow = (productId: string) => {
    const nextItems = selectedItems.filter((i) => i.productId !== productId);
    setSelectedItems(nextItems);
    setQuoteValueKes(
      computeSuggestedQuoteValue(nextItems, setupDate, collectionDate)
    );
  };

  const openComposerFresh = () => {
    if (!canManageDispatches) {
      showToast('Your current team role cannot log dispatches.');
      return;
    }
    if (selectedItems.length === 0 && vendorProducts.length > 0) {
      const first = vendorProducts[0];
      const initItems = [
        {
          productId: first.id,
          productName: first.name,
          quantity: Math.max(1, first.minOrderQty || 1),
        },
      ];
      setSelectedItems(initItems);
      setQuoteValueKes(
        computeSuggestedQuoteValue(initItems, setupDate, collectionDate)
      );
    }
    setShowComposer(true);
  };

  const handleSubmitDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = createManualDispatch({
      vendorId: activeVendor.id,
      renterName,
      renterPhone,
      renterEmail,
      eventName,
      venueAddress,
      setupDate,
      setupTime,
      collectionDate,
      collectionTime,
      quoteValueKes,
      items: selectedItems,
      status: initialStatus,
      assignedMemberName,
      notes,
    });
    if (ok) {
      setRenterName('');
      setRenterPhone('');
      setRenterEmail('');
      setEventName('');
      setVenueAddress('');
      setNotes('');
      setSelectedItems([]);
      setQuoteValueKes(0);
      setShowComposer(false);
    }
  };

  const stats = useMemo(() => {
    let unitsOut = 0;
    let activeValue = 0;
    let upcomingSetups = 0;
    let collectionsDue = 0;

    for (const d of vendorDispatches) {
      if (d.status === 'returned') continue;
      activeValue += d.quoteValueKes;
      if (d.status === 'out_on_site' || d.status === 'collection_due') {
        unitsOut += d.items.reduce((s, i) => s + i.quantity, 0);
      }
      if (d.status === 'scheduled' && diffDaysBetweenIso(todayIso, d.setupDate) <= 3) {
        upcomingSetups += 1;
      }
      if (
        d.status === 'collection_due' ||
        ((d.status === 'out_on_site') && diffDaysBetweenIso(todayIso, d.collectionDate) <= 0)
      ) {
        collectionsDue += 1;
      }
    }

    return { unitsOut, activeValue, upcomingSetups, collectionsDue };
  }, [vendorDispatches, todayIso]);

  const filteredDispatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vendorDispatches.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.renterName.toLowerCase().includes(q) ||
        d.eventName.toLowerCase().includes(q) ||
        d.venueAddress.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        d.items.some((i) => i.productName.toLowerCase().includes(q))
      );
    });
  }, [vendorDispatches, statusFilter, searchQuery]);

  const overAllocatedWarnings = useMemo(() => {
    if (initialStatus === 'scheduled') return [];
    const warnings: string[] = [];
    for (const item of selectedItems) {
      const prod = vendorProducts.find((p) => p.id === item.productId);
      if (!prod) continue;
      const alloc = getProductStockAllocation(prod, dispatches);
      if (item.quantity > alloc.availableQty) {
        warnings.push(
          `${prod.name}: requesting ${item.quantity}, but only ${alloc.availableQty} available (${alloc.outOnSiteQty} currently out on site).`
        );
      }
    }
    return warnings;
  }, [selectedItems, initialStatus, vendorProducts, dispatches]);

  return (
    <section className="mt-6 space-y-6">
      {/* Operational KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
          <p className="text-xs text-[#6B645C]">Units Currently Out on Site</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#1C4532] tabular-nums">
            {stats.unitsOut.toLocaleString('en-KE')}
          </p>
        </div>
        <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
          <p className="text-xs text-[#6B645C]">Active Dispatched Value</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#1C1917] tabular-nums">
            {formatCurrency(stats.activeValue)}
          </p>
        </div>
        <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
          <p className="text-xs text-[#6B645C]">Setups (Next 3 Days)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#9A7B4F] tabular-nums">
            {stats.upcomingSetups}
          </p>
        </div>
        <div className="rounded-lg border border-[#E4DDD3] bg-white p-5">
          <p className="text-xs text-[#6B645C]">Collections Due / Overdue</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              stats.collectionsDue > 0 ? 'text-[#991B1B]' : 'text-[#1C1917]'
            }`}
          >
            {stats.collectionsDue}
          </p>
        </div>
      </div>

      {/* Header Toolbar & Filter Strip */}
      <div className="flex flex-col gap-4 rounded-lg border border-[#E4DDD3] bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter dispatches by status"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F2EFE9] p-1"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'scheduled', label: 'Scheduled' },
                { id: 'out_on_site', label: 'Out on Site' },
                { id: 'collection_due', label: 'Collection Due' },
                { id: 'returned', label: 'Returned' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#6B645C] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B645C]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client, venue, or item..."
              className="w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] pl-8 pr-3 py-2 text-xs text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
            />
          </label>

          <button
            type="button"
            disabled={!canManageDispatches}
            onClick={() =>
              showComposer ? setShowComposer(false) : openComposerFresh()
            }
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showComposer ? 'Close Rental Form' : 'Log Rental Out'}
          </button>
        </div>
      </div>

      {!canManageDispatches && (
        <div className="rounded-lg border border-[#9A7B4F]/40 bg-white px-5 py-3.5 text-xs text-[#6B645C]">
          Your active team role does not have{' '}
          <strong className="text-[#1C1917]">Log Rentals & Dispatches</strong>{' '}
          permission. You can inspect where inventory is located, while logging or
          updating dispatches is restricted.
        </div>
      )}

      {/* Inline Full-Panel Manual Rental Composer (Zero Modals) */}
      {showComposer && canManageDispatches && (
        <form
          onSubmit={handleSubmitDispatch}
          className="rounded-lg border border-[#1C4532]/30 bg-white p-6 space-y-5"
        >
          <div className="flex flex-col gap-2 border-b border-[#E4DDD3] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#9A7B4F]">
                Manual / Off-Platform Rental Tracker
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                Log Equipment Rented Out
              </h2>
            </div>
            <p className="text-xs text-[#6B645C]">
              Record who holds your gear, setup & collection window, and quote value.
            </p>
          </div>

          {/* Product Selector & Quantities */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#1C1917]">
                Equipment Assigned to Booking
              </span>

              <select
                aria-label="Add rental product to booking"
                value=""
                onChange={(e) => {
                  if (e.target.value) handleAddItemRow(e.target.value);
                }}
                className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-1.5 text-xs text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              >
                <option value="">+ Add product from {activeVendor.name}...</option>
                {vendorProducts.map((p) => {
                  const alloc = getProductStockAllocation(p, dispatches);
                  const alreadyAdded = selectedItems.some((i) => i.productId === p.id);
                  return (
                    <option key={p.id} value={p.id} disabled={alreadyAdded}>
                      {p.name} — {alloc.availableQty}/{alloc.totalQty} avail (
                      {formatCurrency(p.dailyRate)}/d)
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedItems.length === 0 ? (
              <p className="rounded-md border border-dashed border-[#E4DDD3] bg-[#FAF8F5] p-4 text-xs text-[#6B645C]">
                Choose one or more products above to assign quantities to this dispatch.
              </p>
            ) : (
              <div className="divide-y divide-[#F2EFE9] rounded-md border border-[#E4DDD3] bg-[#FAF8F5]">
                {selectedItems.map((item) => {
                  const prod = vendorProducts.find((p) => p.id === item.productId);
                  const alloc = prod
                    ? getProductStockAllocation(prod, dispatches)
                    : null;
                  return (
                    <div
                      key={item.productId}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#1C1917]">
                          {item.productName}
                        </p>
                        {alloc && (
                          <p className="text-[11px] text-[#6B645C] tabular-nums">
                            {alloc.availableQty} available in warehouse ·{' '}
                            {alloc.outOnSiteQty} out on site
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5">
                          <span className="text-[#6B645C]">Qty</span>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              handleUpdateItemQty(
                                item.productId,
                                Number(e.target.value)
                              )
                            }
                            className="w-20 rounded border border-[#E4DDD3] bg-white px-2 py-1 font-mono text-xs tabular-nums focus:border-[#1C4532] focus:outline-none"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(item.productId)}
                          className="text-[#6B645C] hover:text-[#991B1B] cursor-pointer"
                          aria-label={`Remove ${item.productName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {overAllocatedWarnings.length > 0 && (
              <div className="flex items-start gap-2 rounded-md border border-[#9A7B4F]/40 bg-[#FAF8F5] p-3 text-xs text-[#9A7B4F]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="space-y-0.5">
                  {overAllocatedWarnings.map((w) => (
                    <p key={w}>{w}</p>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Client, Venue, Dates & Quote Value */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">
              <span className="text-xs text-[#6B645C]">Renter / Client Name</span>
              <input
                type="text"
                required
                value={renterName}
                onChange={(e) => setRenterName(e.target.value)}
                placeholder="e.g. Njoroge & Partners Events"
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">Client Phone</span>
              <input
                type="text"
                required
                value={renterPhone}
                onChange={(e) => setRenterPhone(e.target.value)}
                placeholder="+254 712 000 000"
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">Event / Booking Title</span>
              <input
                type="text"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g. Kilimani Corporate Gala"
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs text-[#6B645C]">
                Delivery / Site Venue Address
              </span>
              <input
                type="text"
                required
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="e.g. Ngong Racecourse Pavilion, Nairobi"
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">Quote Value (KES)</span>
              <input
                type="number"
                min={0}
                step="100"
                required
                value={quoteValueKes}
                onChange={(e) =>
                  setQuoteValueKes(Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] tabular-nums focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">Setup / Dispatch Date</span>
              <input
                type="date"
                required
                value={setupDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setSetupDate(val);
                  if (collectionDate < val) setCollectionDate(val);
                }}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">Setup Time</span>
              <input
                type="time"
                value={setupTime}
                onChange={(e) => setSetupTime(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">
                Collection / Return Date
              </span>
              <input
                type="date"
                required
                min={setupDate}
                value={collectionDate}
                onChange={(e) => setCollectionDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">Collection Time</span>
              <input
                type="time"
                value={collectionTime}
                onChange={(e) => setCollectionTime(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">Dispatch Status</span>
              <select
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value as DispatchStatus)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              >
                <option value="scheduled">Scheduled Setup (Upcoming)</option>
                <option value="out_on_site">Out on Site Now (Deducts Available)</option>
                <option value="collection_due">Collection Due Now</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-[#6B645C]">Assigned Crew / Lead</span>
              <select
                value={assignedMemberName}
                onChange={(e) => setAssignedMemberName(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              >
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2 lg:col-span-3">
              <span className="text-xs text-[#6B645C]">
                Gate Pass, Rigging, or Collection Notes
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Truck gate access at 7:30 AM, collect cushions in weatherproof crates"
                className="mt-1 w-full rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1C4532] focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E4DDD3] pt-4">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="rounded-md border border-[#E4DDD3] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#1C1917] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-5 py-2 text-xs font-medium text-white hover:bg-[#153526] cursor-pointer"
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Save Rental Dispatch
            </button>
          </div>
        </form>
      )}

      {/* Dispatch Ledger */}
      {filteredDispatches.length === 0 ? (
        <div className="rounded-lg border border-[#E4DDD3] bg-white p-12 text-center">
          <h3 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            No rental dispatches match this filter
          </h3>
          <p className="mt-2 text-sm text-[#6B645C]">
            Accepted platform quotations sync here automatically, or log an off-platform
            rental booking manually.
          </p>
          {canManageDispatches && (
            <button
              type="button"
              onClick={openComposerFresh}
              className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-[#1C4532] px-4 py-2 text-xs font-medium text-white hover:bg-[#153526] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Log First Rental Out
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-[#E4DDD3] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4DDD3] bg-[#FAF8F5] text-[#6B645C]">
                  <th className="py-3 px-5 font-medium">Client & Venue</th>
                  <th className="py-3 px-4 font-medium">Rented Items</th>
                  <th className="py-3 px-4 font-medium">Setup → Collection</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 text-right font-medium">Quote Value</th>
                  <th className="py-3 px-5 text-right font-medium">Lifecycle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EFE9]">
                {filteredDispatches.map((dispatch: RentalDispatch) => {
                  const meta = DISPATCH_STATUS_META[dispatch.status];
                  const isOverdue =
                    dispatch.status !== 'returned' &&
                    dispatch.status !== 'scheduled' &&
                    diffDaysBetweenIso(todayIso, dispatch.collectionDate) < 0;

                  return (
                    <tr key={dispatch.id} className="hover:bg-[#FAF8F5]/70 align-top">
                      <td className="py-4 px-5">
                        <p className="font-semibold text-[#1C1917]">
                          {dispatch.eventName}
                        </p>
                        <p className="mt-0.5 text-[#1C1917]">
                          {dispatch.renterName} · {dispatch.renterPhone}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6B645C]">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{dispatch.venueAddress}</span>
                        </p>
                        <p className="mt-1 text-[11px] text-[#6B645C] tabular-nums">
                          {dispatch.id} ·{' '}
                          {dispatch.source === 'quote_sync' && dispatch.quoteId
                            ? `Synced Quote ${dispatch.quoteId}`
                            : 'Manual Booking'}
                          {dispatch.assignedMemberName
                            ? ` · Lead: ${dispatch.assignedMemberName}`
                            : ''}
                        </p>
                        {dispatch.notes && (
                          <p className="mt-1 text-[11px] text-[#6B645C]">
                            Note: {dispatch.notes}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <ul className="space-y-1 text-[#1C1917]">
                          {dispatch.items.map((item) => (
                            <li key={item.productId} className="tabular-nums">
                              <span className="font-mono font-semibold">
                                {item.quantity} ×
                              </span>{' '}
                              {item.productName}
                            </li>
                          ))}
                        </ul>
                      </td>

                      <td className="py-4 px-4 font-mono tabular-nums">
                        <p className="flex items-center gap-1 text-[#1C1917]">
                          <Calendar className="h-3 w-3 text-[#9A7B4F]" aria-hidden="true" />
                          <span>
                            Out: {formatDateShort(dispatch.setupDate)} {dispatch.setupTime}
                          </span>
                        </p>
                        <p
                          className={`mt-1 ${
                            isOverdue
                              ? 'font-semibold text-[#991B1B]'
                              : 'text-[#6B645C]'
                          }`}
                        >
                          Collect: {formatDateShort(dispatch.collectionDate)}{' '}
                          {dispatch.collectionTime}
                          {isOverdue ? ' (Overdue)' : ''}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <StatusBadge status={dispatch.status} label={meta.label} />
                      </td>

                      <td className="py-4 px-4 text-right font-mono font-semibold text-[#1C1917] tabular-nums">
                        {formatCurrency(dispatch.quoteValueKes)}
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          {dispatch.status === 'scheduled' && (
                            <button
                              type="button"
                              disabled={!canManageDispatches}
                              onClick={() =>
                                updateDispatchStatus(dispatch.id, 'out_on_site')
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-[#1C4532] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#153526] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              <Truck className="h-3 w-3" aria-hidden="true" />
                              Mark Set Up
                            </button>
                          )}

                          {(dispatch.status === 'out_on_site' ||
                            dispatch.status === 'collection_due') && (
                            <button
                              type="button"
                              disabled={!canManageDispatches}
                              onClick={() =>
                                updateDispatchStatus(dispatch.id, 'returned')
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-[#1C4532] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#153526] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              <PackageCheck className="h-3 w-3" aria-hidden="true" />
                              Mark Returned
                            </button>
                          )}

                          {dispatch.status === 'out_on_site' && (
                            <button
                              type="button"
                              disabled={!canManageDispatches}
                              onClick={() =>
                                updateDispatchStatus(dispatch.id, 'collection_due')
                              }
                              className="text-[11px] font-medium text-[#9A7B4F] hover:underline disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              Flag Collection Due
                            </button>
                          )}

                          {dispatch.status === 'returned' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1C4532]">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Back in Stock
                            </span>
                          )}

                          {dispatch.source === 'manual' && canManageDispatches && (
                            <button
                              type="button"
                              onClick={() => deleteDispatch(dispatch.id)}
                              className="text-[11px] text-[#6B645C] hover:text-[#991B1B] cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
