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
  X,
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
  scheduled: { label: 'Scheduled Setup', toneClass: 'text-[#1E3A5F] dark:text-sky-400' },
  out_on_site: { label: 'Out on Site', toneClass: 'text-[#1E3A5F] dark:text-sky-400' },
  collection_due: { label: 'Collection Due', toneClass: 'text-rose-600 dark:text-rose-400' },
  returned: { label: 'Returned', toneClass: 'text-slate-600 dark:text-zinc-400' },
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
  const [quoteManuallyEdited, setQuoteManuallyEdited] = useState(false);
  const [productPickerQuery, setProductPickerQuery] = useState('');
  const [showProductPicker, setShowProductPicker] = useState(true);

  const rentalDaysCount = useMemo(
    () => Math.max(1, (diffDaysBetweenIso(setupDate, collectionDate) || 0) + 1),
    [setupDate, collectionDate]
  );

  const computeSuggestedQuoteValue = (
    items: DispatchLineItem[],
    sDate: string,
    cDate: string
  ) => {
    const days = Math.max(1, (diffDaysBetweenIso(sDate, cDate) || 0) + 1);
    return items.reduce((sum, item) => {
      const prod = vendorProducts.find((p) => p.id === item.productId);
      if (!prod) return sum;
      return sum + prod.dailyRate * item.quantity * days;
    }, 0);
  };

  // Sync preselected product from Inventory card click
  useEffect(() => {
    if (!preselectedDispatchProductId) return;
    const prod = vendorProducts.find((p) => p.id === preselectedDispatchProductId);
    if (prod) {
      const qty = Math.max(1, prod.minOrderQty || 1);
      const nextItems = [
        { productId: prod.id, productName: prod.name, quantity: qty },
      ];
      setSelectedItems(nextItems);
      setQuoteManuallyEdited(false);
      setQuoteValueKes(
        computeSuggestedQuoteValue(nextItems, setupDate, collectionDate)
      );
      setShowProductPicker(true);
      setShowComposer(true);
    }
    setPreselectedDispatchProductId(null);
  }, [
    preselectedDispatchProductId,
    vendorProducts,
    setPreselectedDispatchProductId,
    setupDate,
    collectionDate,
  ]);

  useEffect(() => {
    setAssignedMemberName(teamMembers[0]?.name ?? '');
  }, [activeVendor.id, teamMembers]);

  const suggestedQuoteValue = useMemo(
    () => computeSuggestedQuoteValue(selectedItems, setupDate, collectionDate),
    [selectedItems, setupDate, collectionDate, vendorProducts]
  );

  const syncQuoteValueIfAuto = (
    items: DispatchLineItem[],
    sDate: string,
    cDate: string
  ) => {
    if (!quoteManuallyEdited) {
      setQuoteValueKes(computeSuggestedQuoteValue(items, sDate, cDate));
    }
  };

  const handleAddItemRow = (productId: string) => {
    const prod = vendorProducts.find((p) => p.id === productId);
    if (!prod) return;
    if (selectedItems.some((i) => i.productId === productId)) return;
    const alloc = getProductStockAllocation(prod, dispatches);
    const defaultQty =
      alloc.availableQty > 0
        ? Math.min(Math.max(1, prod.minOrderQty || 1), alloc.availableQty)
        : Math.max(1, prod.minOrderQty || 1);
    const nextItems = [
      ...selectedItems,
      {
        productId: prod.id,
        productName: prod.name,
        quantity: defaultQty,
      },
    ];
    setSelectedItems(nextItems);
    syncQuoteValueIfAuto(nextItems, setupDate, collectionDate);
  };

  const handleUpdateItemQty = (productId: string, qty: number) => {
    const nextItems = selectedItems.map((item) =>
      item.productId === productId
        ? { ...item, quantity: Math.max(1, qty || 1) }
        : item
    );
    setSelectedItems(nextItems);
    syncQuoteValueIfAuto(nextItems, setupDate, collectionDate);
  };

  const handleRemoveItemRow = (productId: string) => {
    const nextItems = selectedItems.filter((i) => i.productId !== productId);
    setSelectedItems(nextItems);
    syncQuoteValueIfAuto(nextItems, setupDate, collectionDate);
  };

  const openComposerFresh = () => {
    if (!canManageDispatches) {
      showToast('Your current team role cannot log dispatches.');
      return;
    }
    setProductPickerQuery('');
    setShowProductPicker(true);
    setShowComposer(true);
  };

  const handleSubmitDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      showToast('Add at least one rental product before saving this dispatch.');
      setShowProductPicker(true);
      return;
    }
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
      setQuoteManuallyEdited(false);
      setProductPickerQuery('');
      setShowComposer(false);
    }
  };

  const filteredPickerProducts = useMemo(() => {
    const q = productPickerQuery.trim().toLowerCase();
    if (!q) return vendorProducts;
    return vendorProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [vendorProducts, productPickerQuery]);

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
        (d.status === 'out_on_site' && diffDaysBetweenIso(todayIso, d.collectionDate) <= 0)
      ) {
        collectionsDue += 1;
      }
    }

    return { unitsOut, activeValue, upcomingSetups, collectionsDue };
  }, [vendorDispatches, todayIso]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | DispatchStatus, number> = {
      all: vendorDispatches.length,
      scheduled: 0,
      out_on_site: 0,
      collection_due: 0,
      returned: 0,
    };
    for (const d of vendorDispatches) {
      counts[d.status] = (counts[d.status] ?? 0) + 1;
    }
    return counts;
  }, [vendorDispatches]);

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

  const inputClass =
    'mt-1 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none';

  return (
    <section className="mt-6 space-y-6">
      {/* Operational KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Units Out on Site</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[#1E3A5F] dark:text-sky-400 tabular-nums">
            {stats.unitsOut.toLocaleString('en-KE')}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Active Dispatched Value</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
            {formatCurrency(stats.activeValue)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Setups (Next 3 Days)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {stats.upcomingSetups}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">Collections Due / Overdue</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              stats.collectionsDue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-zinc-100'
            }`}
          >
            {stats.collectionsDue}
          </p>
        </div>
      </div>

      {/* Header Toolbar & Filter Strip */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter dispatches by status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'scheduled', label: 'Scheduled' },
              { id: 'out_on_site', label: 'Out on Site' },
              { id: 'collection_due', label: 'Collection Due' },
              { id: 'returned', label: 'Returned' },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-xs'
                    : 'border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-zinc-700 hover:text-slate-900 dark:hover:text-zinc-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-white/75 dark:text-zinc-950/75' : 'text-slate-400 dark:text-zinc-500'
                  }`}
                >
                  {statusCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] sm:w-64 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client, venue, or item..."
              aria-label="Search dispatches"
              className="h-9 w-full rounded-full border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 pl-8 pr-8 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear dispatch search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:text-zinc-500 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={!canManageDispatches}
            onClick={() =>
              showComposer ? setShowComposer(false) : openComposerFresh()
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer shadow-xs transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showComposer ? 'Close Form' : 'Log Rental Out'}
          </button>
        </div>
      </div>

      {!canManageDispatches && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-5 py-3.5 text-xs text-slate-600 dark:text-zinc-400 shadow-xs">
          Your active team role does not have{' '}
          <strong className="text-slate-900 dark:text-zinc-100">Log Rentals & Dispatches</strong>{' '}
          permission. You can inspect where inventory is located, while logging or
          updating dispatches is restricted.
        </div>
      )}

      {/* Inline Full-Panel Manual Rental Composer */}
      {showComposer && canManageDispatches && (
        <form
          onSubmit={handleSubmitDispatch}
          className="rounded-2xl border border-[#1E3A5F]/25 dark:border-sky-400/25 bg-white dark:bg-[#18181B] p-6 space-y-5 shadow-xs"
        >
          <div className="flex flex-col gap-2 border-b border-slate-200 dark:border-zinc-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#1E3A5F] dark:text-sky-400">
                Manual / Off-Platform Rental Tracker
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
                Log Equipment Rented Out
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Select equipment, set quantities, and record setup & collection details.
            </p>
          </div>

          {/* Product Selector & Quantities */}
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                  Equipment Assigned to Booking
                </span>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {selectedItems.length > 0
                    ? `${selectedItems.length} line item${selectedItems.length === 1 ? '' : 's'} · ${selectedItems.reduce((s, i) => s + i.quantity, 0)} total units · ${rentalDaysCount} day${rentalDaysCount === 1 ? '' : 's'}`
                    : `Pick items from ${activeVendor.name} below to log out.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowProductPicker((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:border-[#1E3A5F] dark:hover:border-sky-400 cursor-pointer transition-colors"
              >
                <Plus className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" aria-hidden="true" />
                {showProductPicker ? 'Hide Inventory Picker' : 'Add Equipment'}
              </button>
            </div>

            {/* Searchable Inline Inventory Picker */}
            {showProductPicker && (
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-3 space-y-2.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-zinc-500"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={productPickerQuery}
                    onChange={(e) => setProductPickerQuery(e.target.value)}
                    placeholder={`Search ${vendorProducts.length} ${activeVendor.name} products to add...`}
                    aria-label="Filter vendor products to add to dispatch"
                    className="h-8 w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 pl-8 pr-8 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-[#1E3A5F] dark:focus:border-sky-400 focus:outline-none"
                  />
                  {productPickerQuery && (
                    <button
                      type="button"
                      onClick={() => setProductPickerQuery('')}
                      aria-label="Clear product picker search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredPickerProducts.map((p) => {
                    const alloc = getProductStockAllocation(p, dispatches);
                    const isAdded = selectedItems.some(
                      (i) => i.productId === p.id
                    );
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                          isAdded
                            ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20'
                            : 'border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/70 hover:border-slate-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-zinc-100 truncate">
                            {p.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                            <span
                              className={
                                alloc.availableQty > 0
                                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                  : 'text-rose-600 dark:text-rose-400 font-medium'
                              }
                            >
                              {alloc.availableQty}/{alloc.totalQty} avail
                            </span>
                            <span>·</span>
                            <span className="font-mono">
                              {formatCurrency(p.dailyRate)}/d
                            </span>
                          </div>
                        </div>

                        {isAdded ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Added
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddItemRow(p.id)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1E3A5F] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#162D4A] cursor-pointer transition-colors"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {filteredPickerProducts.length === 0 && (
                    <p className="col-span-full py-4 text-center text-xs text-slate-500 dark:text-zinc-400">
                      No matching products found in {activeVendor.name}.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Assigned Line Items List */}
            {selectedItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-center text-xs text-slate-500 dark:text-zinc-400">
                No products added yet. Click <strong className="text-slate-700 dark:text-zinc-200">+ Add</strong> on any item above to include it in this dispatch.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B]">
                {selectedItems.map((item) => {
                  const prod = vendorProducts.find((p) => p.id === item.productId);
                  const alloc = prod
                    ? getProductStockAllocation(prod, dispatches)
                    : null;
                  const exceedsStock =
                    initialStatus !== 'scheduled' &&
                    alloc !== null &&
                    item.quantity > alloc.availableQty;
                  const lineEst = prod
                    ? prod.dailyRate * item.quantity * rentalDaysCount
                    : 0;
                  return (
                    <div
                      key={item.productId}
                      className="flex flex-col gap-2.5 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-slate-900 dark:text-zinc-100">
                            {item.productName}
                          </p>
                          {exceedsStock && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                              Exceeds avail ({alloc?.availableQty})
                            </span>
                          )}
                        </div>
                        {alloc && prod && (
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                            {alloc.availableQty} available · {alloc.outOnSiteQty} on site ·{' '}
                            <span className="font-mono">
                              {formatCurrency(prod.dailyRate)}/d
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                        <div className="flex items-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItemQty(item.productId, item.quantity - 1)
                            }
                            aria-label={`Decrease ${item.productName} quantity`}
                            className="px-2.5 py-1 font-mono text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-zinc-800 rounded-l-lg cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={1}
                            aria-label={`${item.productName} quantity`}
                            value={item.quantity}
                            onChange={(e) =>
                              handleUpdateItemQty(
                                item.productId,
                                Number(e.target.value)
                              )
                            }
                            className="w-16 border-x border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] px-2 py-1 text-center font-mono text-xs text-slate-900 dark:text-zinc-100 tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItemQty(item.productId, item.quantity + 1)
                            }
                            aria-label={`Increase ${item.productName} quantity`}
                            className="px-2.5 py-1 font-mono text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-zinc-800 rounded-r-lg cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <span className="min-w-[88px] text-right font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {formatCurrency(lineEst)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(item.productId)}
                          className="rounded-lg p-1.5 text-slate-400 dark:text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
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
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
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
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Renter / Client Name
              </span>
              <input
                type="text"
                required
                value={renterName}
                onChange={(e) => setRenterName(e.target.value)}
                placeholder="e.g. Njoroge & Partners Events"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Client Phone
              </span>
              <input
                type="text"
                required
                value={renterPhone}
                onChange={(e) => setRenterPhone(e.target.value)}
                placeholder="+254 712 000 000"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Event / Booking Title
              </span>
              <input
                type="text"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g. Kilimani Corporate Gala"
                className={inputClass}
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Delivery / Site Venue Address
              </span>
              <input
                type="text"
                required
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="e.g. Ngong Racecourse Pavilion, Nairobi"
                className={inputClass}
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                  Quote Value (KES)
                </span>
                {quoteManuallyEdited && suggestedQuoteValue !== quoteValueKes && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteManuallyEdited(false);
                      setQuoteValueKes(suggestedQuoteValue);
                    }}
                    className="text-[11px] font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Sync ({formatCurrency(suggestedQuoteValue)})
                  </button>
                )}
              </div>
              <input
                type="number"
                min={0}
                step="100"
                required
                value={quoteValueKes}
                onChange={(e) => {
                  setQuoteManuallyEdited(true);
                  setQuoteValueKes(Math.max(0, Number(e.target.value) || 0));
                }}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Setup / Dispatch Date
              </span>
              <input
                type="date"
                required
                value={setupDate}
                onChange={(e) => {
                  const val = e.target.value;
                  const nextCollection = collectionDate < val ? val : collectionDate;
                  setSetupDate(val);
                  if (collectionDate < val) setCollectionDate(val);
                  syncQuoteValueIfAuto(selectedItems, val, nextCollection);
                }}
                className={`${inputClass} font-mono`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Setup Time
              </span>
              <input
                type="time"
                value={setupTime}
                onChange={(e) => setSetupTime(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Collection / Return Date
              </span>
              <input
                type="date"
                required
                min={setupDate}
                value={collectionDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setCollectionDate(val);
                  syncQuoteValueIfAuto(selectedItems, setupDate, val);
                }}
                className={`${inputClass} font-mono`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Collection Time
              </span>
              <input
                type="time"
                value={collectionTime}
                onChange={(e) => setCollectionTime(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Dispatch Status
              </span>
              <select
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value as DispatchStatus)}
                className={inputClass}
              >
                <option value="scheduled">Scheduled Setup (Upcoming)</option>
                <option value="out_on_site">Out on Site Now (Deducts Available)</option>
                <option value="collection_due">Collection Due Now</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Assigned Crew / Lead
              </span>
              <select
                value={assignedMemberName}
                onChange={(e) => setAssignedMemberName(e.target.value)}
                className={inputClass}
              >
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2 lg:col-span-3">
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Gate Pass, Rigging, or Collection Notes
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Truck gate access at 7:30 AM, collect cushions in weatherproof crates"
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 dark:border-zinc-800 pt-4">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedItems.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-5 text-xs font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-xs transition-colors"
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Save Rental Dispatch
            </button>
          </div>
        </form>
      )}

      {/* Dispatch Ledger */}
      {filteredDispatches.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-12 text-center shadow-xs space-y-3">
          <h3 className="font-editorial text-2xl font-semibold text-slate-900 dark:text-zinc-100">
            No rental dispatches match this filter
          </h3>
          <p className="text-sm text-slate-600 dark:text-zinc-400">
            Accepted platform quotations sync here automatically, or log an off-platform
            rental booking manually.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {(statusFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="inline-flex h-9 items-center rounded-full border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 text-xs font-medium text-slate-900 dark:text-zinc-100 hover:border-slate-400 cursor-pointer"
              >
                Clear filters
              </button>
            )}
            {canManageDispatches && (
              <button
                type="button"
                onClick={openComposerFresh}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E3A5F] px-4 text-xs font-medium text-white hover:bg-[#162D4A] cursor-pointer shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Log Rental Out
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">Rental dispatch schedule</caption>
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/70 text-slate-600 dark:text-zinc-400">
                  <th scope="col" className="py-3 px-5 font-medium">Client & Venue</th>
                  <th scope="col" className="py-3 px-4 font-medium">Rented Items</th>
                  <th scope="col" className="py-3 px-4 font-medium">Setup → Collection</th>
                  <th scope="col" className="py-3 px-4 font-medium">Status</th>
                  <th scope="col" className="py-3 px-4 text-right font-medium">Quote Value</th>
                  <th scope="col" className="py-3 px-5 text-right font-medium">Lifecycle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                {filteredDispatches.map((dispatch: RentalDispatch) => {
                  const meta = DISPATCH_STATUS_META[dispatch.status];
                  const daysUntilCollection = diffDaysBetweenIso(
                    todayIso,
                    dispatch.collectionDate
                  );
                  const isOverdue =
                    dispatch.status !== 'returned' &&
                    dispatch.status !== 'scheduled' &&
                    daysUntilCollection < 0;
                  const isDueToday =
                    dispatch.status !== 'returned' &&
                    dispatch.status !== 'scheduled' &&
                    daysUntilCollection === 0;

                  return (
                    <tr
                      key={dispatch.id}
                      className="hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors align-top"
                    >
                      <td className="py-4 px-5">
                        <p className="font-semibold text-slate-900 dark:text-zinc-100">
                          {dispatch.eventName}
                        </p>
                        <p className="mt-0.5 text-slate-700 dark:text-zinc-300">
                          {dispatch.renterName} · {dispatch.renterPhone}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-zinc-400">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{dispatch.venueAddress}</span>
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                          {dispatch.id} ·{' '}
                          {dispatch.source === 'quote_sync' && dispatch.quoteId
                            ? `Synced Quote ${dispatch.quoteId}`
                            : 'Manual Booking'}
                          {dispatch.assignedMemberName
                            ? ` · Lead: ${dispatch.assignedMemberName}`
                            : ''}
                        </p>
                        {dispatch.notes && (
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
                            Note: {dispatch.notes}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <ul className="space-y-1 text-slate-900 dark:text-zinc-100">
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
                        <p className="flex items-center gap-1 text-slate-900 dark:text-zinc-100">
                          <Calendar className="h-3 w-3 text-[#1E3A5F] dark:text-sky-400" aria-hidden="true" />
                          <span>
                            Out: {formatDateShort(dispatch.setupDate)} {dispatch.setupTime}
                          </span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={
                              isOverdue
                                ? 'font-semibold text-rose-600 dark:text-rose-400'
                                : isDueToday
                                  ? 'font-semibold text-sky-700 dark:text-sky-300'
                                  : 'text-slate-600 dark:text-zinc-400'
                            }
                          >
                            Collect: {formatDateShort(dispatch.collectionDate)}{' '}
                            {dispatch.collectionTime}
                          </span>
                          {isOverdue && (
                            <span className="inline-flex items-center rounded-full border border-rose-500/20 bg-rose-500/10 px-2 py-0.5 font-sans text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                              Overdue
                            </span>
                          )}
                          {isDueToday && (
                            <span className="inline-flex items-center rounded-full border border-sky-500/20 bg-sky-500/10 px-2 py-0.5 font-sans text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                              Due today
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <StatusBadge status={dispatch.status} label={meta.label} />
                      </td>

                      <td className="py-4 px-4 text-right font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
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
                              className="inline-flex items-center gap-1 rounded-full bg-[#1E3A5F] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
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
                              className="inline-flex items-center gap-1 rounded-full bg-[#1E3A5F] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#162D4A] disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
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
                              className="text-[11px] font-medium text-[#1E3A5F] dark:text-sky-400 hover:underline disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              Flag Collection Due
                            </button>
                          )}

                          {dispatch.status === 'returned' && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Back in Stock
                            </span>
                          )}

                          {dispatch.source === 'manual' && canManageDispatches && (
                            <button
                              type="button"
                              onClick={() => deleteDispatch(dispatch.id)}
                              className="text-[11px] text-slate-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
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
