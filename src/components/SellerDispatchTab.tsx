import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { useFocusTrap } from '../utils/focusTrap';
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
import { AP_SURFACES } from '../utils/designTokens';

interface SellerDispatchTabProps {
  activeVendor: Vendor;
  vendorProducts: RentalProduct[];
  canManageDispatches: boolean;
  openComposerSignal?: number;
}

const DISPATCH_STATUS_META: Record<
  DispatchStatus,
  { label: string; toneClass: string }
> = {
  scheduled: { label: 'Scheduled Setup', toneClass: 'text-[#7A5100] dark:text-[#FFD67A]' },
  out_on_site: { label: 'Out on Site', toneClass: 'text-[#1E3A5F] dark:text-[#A8CCF5]' },
  collection_due: { label: 'Collection Due', toneClass: 'text-[#B42318] dark:text-[#FCA5A5]' },
  returned: { label: 'Returned', toneClass: 'text-[#162D4A] dark:text-[#A8CCF5]' },
};

export const SellerDispatchTab: React.FC<SellerDispatchTabProps> = ({
  activeVendor,
  vendorProducts,
  canManageDispatches,
  openComposerSignal,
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
  const [selectedDispatchDetail, setSelectedDispatchDetail] = useState<RentalDispatch | null>(null);
  const dispatchDetailDialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(
    Boolean(selectedDispatchDetail),
    dispatchDetailDialogRef,
    () => setSelectedDispatchDetail(null)
  );

  useEffect(() => {
    if (openComposerSignal && openComposerSignal > 0 && canManageDispatches) {
      setShowComposer(true);
    }
  }, [openComposerSignal, canManageDispatches]);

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

  const inputClass = `mt-1 w-full px-3 py-2 text-sm ${AP_SURFACES.input}`;

  return (
    <section className="mt-6 space-y-6">
      {/* Operational KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className={`${AP_SURFACES.card} p-5`}>
          <p className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
            Units Out on Site
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
            {stats.unitsOut.toLocaleString('en-KE')}
          </p>
        </div>
        <div className={`${AP_SURFACES.card} p-5`}>
          <p className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
            Active Dispatched Value
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
            {formatCurrency(stats.activeValue)}
          </p>
        </div>
        <div className={`${AP_SURFACES.card} p-5`}>
          <p className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
            Setups (Next 3 Days)
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
            {stats.upcomingSetups}
          </p>
        </div>
        <div className={`${AP_SURFACES.card} p-5`}>
          <p className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
            Collections Due / Overdue
          </p>
          <p
            className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
              stats.collectionsDue > 0
                ? 'text-[#B42318] dark:text-[#FCA5A5]'
                : 'text-[#20232B] dark:text-[#F4F5F7]'
            }`}
          >
            {stats.collectionsDue}
          </p>
        </div>
      </div>

      {/* Header Toolbar & Filter Strip */}
      <div className={`${AP_SURFACES.card} flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between`}>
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
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1E3A5F] text-white'
                    : 'border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF] hover:border-[#1E3A5F]/40 hover:text-[#20232B] dark:hover:text-[#F4F5F7]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-white/85' : 'text-[#525C6E] dark:text-[#9CA3AF]'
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
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#525C6E] dark:text-[#9CA3AF]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client, venue, or item..."
              aria-label="Search dispatches"
              className={`h-9 w-full pl-8 pr-8 text-xs ${AP_SURFACES.input}`}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear dispatch search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#525C6E] hover:text-[#20232B] dark:text-[#9CA3AF] dark:hover:text-[#F4F5F7] cursor-pointer"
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
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnPrimary}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showComposer ? 'Close Form' : 'Log Rental Out'}
          </button>
        </div>
      </div>

      {!canManageDispatches && (
        <div className={`${AP_SURFACES.card} px-5 py-3.5 text-xs text-[#525C6E] dark:text-[#9CA3AF]`}>
          Your active team role does not have{' '}
          <strong className="text-[#20232B] dark:text-[#F4F5F7]">
            Log Rentals & Dispatches
          </strong>{' '}
          permission. You can inspect where inventory is located, while logging or
          updating dispatches is restricted.
        </div>
      )}

      {/* Inline Full-Panel Manual Rental Composer */}
      {showComposer && canManageDispatches && (
        <form
          onSubmit={handleSubmitDispatch}
          className="rounded-2xl border border-[#1E3A5F]/30 bg-[#FAF7F2] dark:bg-[#181B22] p-6 space-y-5"
        >
          <div className="flex flex-col gap-2 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#1E3A5F] dark:text-[#A8CCF5]">
                Manual / Off-Platform Rental Tracker
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                Log Equipment Rented Out
              </h2>
            </div>
            <p className="text-xs text-[#525C6E] dark:text-[#9CA3AF]">
              Select equipment, set quantities, and record setup & collection details.
            </p>
          </div>

          {/* Product Selector & Quantities */}
          <div className={`${AP_SURFACES.panel} p-4 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#20232B] dark:text-[#F4F5F7]">
                  Equipment Assigned to Booking
                </span>
                <p className="text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                  {selectedItems.length > 0
                    ? `${selectedItems.length} line item${selectedItems.length === 1 ? '' : 's'} · ${selectedItems.reduce((s, i) => s + i.quantity, 0)} total units · ${rentalDaysCount} day${rentalDaysCount === 1 ? '' : 's'}`
                    : `Pick items from ${activeVendor.name} below to log out.`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowProductPicker((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs ${AP_SURFACES.btnTertiary}`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {showProductPicker ? 'Hide Inventory Picker' : 'Add Equipment'}
              </button>
            </div>

            {/* Searchable Inline Inventory Picker */}
            {showProductPicker && (
              <div className="rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] p-3 space-y-2.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#525C6E] dark:text-[#9CA3AF]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={productPickerQuery}
                    onChange={(e) => setProductPickerQuery(e.target.value)}
                    placeholder={`Search ${vendorProducts.length} ${activeVendor.name} products to add...`}
                    aria-label="Filter vendor products to add to dispatch"
                    className={`h-8 w-full pl-8 pr-8 text-xs ${AP_SURFACES.input}`}
                  />
                  {productPickerQuery && (
                    <button
                      type="button"
                      onClick={() => setProductPickerQuery('')}
                      aria-label="Clear product picker search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#525C6E] hover:text-[#20232B] dark:hover:text-[#F4F5F7] cursor-pointer"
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
                        className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
                          isAdded
                            ? 'border-[#1E3A5F]/45 bg-[#1E3A5F]/8 dark:bg-[#1E3A5F]/15'
                            : 'border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] hover:border-[#1E3A5F]/35'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7] truncate">
                            {p.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                            <span
                              className={
                                alloc.availableQty > 0
                                  ? 'text-[#162D4A] dark:text-[#A8CCF5] font-semibold'
                                  : 'text-[#B42318] dark:text-[#FCA5A5] font-semibold'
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
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#1E3A5F]/30 bg-[#1E3A5F]/12 px-2.5 py-1 text-[11px] font-semibold text-[#162D4A] dark:text-[#A8CCF5]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Added
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddItemRow(p.id)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] ${AP_SURFACES.btnPrimary}`}
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {filteredPickerProducts.length === 0 && (
                    <p className="col-span-full py-4 text-center text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                      No matching products found in {activeVendor.name}.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Assigned Line Items List */}
            {selectedItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DDE1EA] dark:border-[#363B49] bg-[#FAF7F2] dark:bg-[#181B22] p-4 text-center text-xs text-[#525C6E] dark:text-[#9CA3AF]">
                No products added yet. Click{' '}
                <strong className="text-[#20232B] dark:text-[#F4F5F7]">+ Add</strong> on any
                item above to include it in this dispatch.
              </div>
            ) : (
              <div className="divide-y divide-[#CBD2DE] dark:divide-[#272B36] rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22]">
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
                          <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">
                            {item.productName}
                          </p>
                          {exceedsStock && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#FFC247]/55 bg-[#FFC247]/22 px-2 py-0.5 text-[10px] font-semibold text-[#7A5100] dark:text-[#FFD67A]">
                              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                              Exceeds avail ({alloc?.availableQty})
                            </span>
                          )}
                        </div>
                        {alloc && prod && (
                          <p className="mt-0.5 text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                            {alloc.availableQty} available · {alloc.outOnSiteQty} on site ·{' '}
                            <span className="font-mono">
                              {formatCurrency(prod.dailyRate)}/d
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                        <div className="flex items-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318]">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItemQty(item.productId, item.quantity - 1)
                            }
                            aria-label={`Decrease ${item.productName} quantity`}
                            className="px-2.5 py-1 font-mono text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#CBD2DE] dark:hover:bg-[#272B36] rounded-l-xl cursor-pointer"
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
                            className="w-16 border-x border-[#CBD2DE] dark:border-[#272B36] bg-[#FAF7F2] dark:bg-[#181B22] px-2 py-1 text-center font-mono text-xs text-[#20232B] dark:text-[#F4F5F7] tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItemQty(item.productId, item.quantity + 1)
                            }
                            aria-label={`Increase ${item.productName} quantity`}
                            className="px-2.5 py-1 font-mono text-xs font-semibold text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#CBD2DE] dark:hover:bg-[#272B36] rounded-r-xl cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <span className="min-w-[88px] text-right font-mono text-xs font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                          {formatCurrency(lineEst)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(item.productId)}
                          className="rounded-xl p-1.5 text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F05252]/10 hover:text-[#B42318] dark:hover:text-[#FCA5A5] cursor-pointer transition-colors"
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
              <div className="flex items-start gap-2 rounded-xl border border-[#FFC247]/55 bg-[#FFC247]/20 p-3 text-xs font-medium text-[#7A5100] dark:text-[#FFD67A]">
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
              <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
              <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
              <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
              <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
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
                <span className="text-xs font-medium text-[#525C6E] dark:text-[#9CA3AF]">
                  Quote Value (KES)
                </span>
                {quoteManuallyEdited && suggestedQuoteValue !== quoteValueKes && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteManuallyEdited(false);
                      setQuoteValueKes(suggestedQuoteValue);
                    }}
                    className="text-[11px] font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] hover:underline cursor-pointer"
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

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className={`inline-flex h-9 items-center rounded-xl px-4 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedItems.length === 0}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-5 text-xs disabled:cursor-not-allowed ${AP_SURFACES.btnPrimary}`}
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Save Rental Dispatch
            </button>
          </div>
        </form>
      )}

      {/* Dispatch Ledger */}
      {filteredDispatches.length === 0 ? (
        <div className={`${AP_SURFACES.card} p-12 text-center space-y-3`}>
          <h3 className="text-2xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
            No rental dispatches match this filter
          </h3>
          <p className="text-sm text-[#525C6E] dark:text-[#9CA3AF]">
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
                className={`inline-flex h-9 items-center rounded-xl px-4 text-xs ${AP_SURFACES.btnNeutral}`}
              >
                Clear filters
              </button>
            )}
            {canManageDispatches && (
              <button
                type="button"
                onClick={openComposerFresh}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs ${AP_SURFACES.btnPrimary}`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Log Rental Out
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={`${AP_SURFACES.card} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <caption className="sr-only">Rental dispatch schedule</caption>
              <thead>
                <tr className="border-b border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] text-[#525C6E] dark:text-[#9CA3AF]">
                  <th scope="col" className="py-3 px-5 font-semibold">Client & Venue</th>
                  <th scope="col" className="py-3 px-4 font-semibold">Rented Items</th>
                  <th scope="col" className="py-3 px-4 font-semibold">Setup → Collection</th>
                  <th scope="col" className="py-3 px-4 font-semibold">Status</th>
                  <th scope="col" className="py-3 px-4 text-right font-semibold">Quote Value</th>
                  <th scope="col" className="py-3 px-5 text-right font-semibold">Lifecycle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD2DE] dark:divide-[#272B36]">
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
                      className="hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D]/50 transition-colors align-top"
                    >
                      <td className="py-4 px-5">
                        <p className="font-bold text-[#20232B] dark:text-[#F4F5F7]">
                          {dispatch.eventName}
                        </p>
                        <p className="mt-0.5 text-[#20232B] dark:text-[#F4F5F7]">
                          {dispatch.renterName} · {dispatch.renterPhone}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{dispatch.venueAddress}</span>
                        </p>
                        <p className="mt-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF] tabular-nums">
                          {dispatch.id} ·{' '}
                          {dispatch.source === 'quote_sync' && dispatch.quoteId
                            ? `Synced Quote ${dispatch.quoteId}`
                            : 'Manual Booking'}
                          {dispatch.assignedMemberName
                            ? ` · Lead: ${dispatch.assignedMemberName}`
                            : ''}
                        </p>
                        {dispatch.notes && (
                          <p className="mt-1 text-[11px] text-[#525C6E] dark:text-[#9CA3AF]">
                            Note: {dispatch.notes}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
                            {dispatch.items.reduce((sum, i) => sum + i.quantity, 0)} units ({dispatch.items.length} SKUs)
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedDispatchDetail(dispatch)}
                            className="text-xs font-semibold text-[#1E3A5F] dark:text-[#A8CCF5] hover:underline cursor-pointer"
                          >
                            View Details →
                          </button>
                        </div>
                      </td>

                      <td className="py-4 px-4 font-mono tabular-nums">
                        <p className="flex items-center gap-1 text-[#20232B] dark:text-[#F4F5F7]">
                          <Calendar className="h-3 w-3 text-[#1E3A5F] dark:text-[#A8CCF5]" aria-hidden="true" />
                          <span>
                            Out: {formatDateShort(dispatch.setupDate)} {dispatch.setupTime}
                          </span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={
                              isOverdue
                                ? 'font-bold text-[#B42318] dark:text-[#FCA5A5]'
                                : isDueToday
                                  ? 'font-bold text-[#7A5100] dark:text-[#FFD67A]'
                                  : 'text-[#525C6E] dark:text-[#9CA3AF]'
                            }
                          >
                            Collect: {formatDateShort(dispatch.collectionDate)}{' '}
                            {dispatch.collectionTime}
                          </span>
                          {isOverdue && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#F05252]/35 bg-[#F05252]/12 px-2 py-0.5 font-sans text-[10px] font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                              Overdue
                            </span>
                          )}
                          {isDueToday && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#FFC247]/55 bg-[#FFC247]/22 px-2 py-0.5 font-sans text-[10px] font-semibold text-[#7A5100] dark:text-[#FFD67A]">
                              <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
                              Due today
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <StatusBadge status={dispatch.status} label={meta.label} />
                      </td>

                      <td className="py-4 px-4 text-right font-mono font-bold text-[#20232B] dark:text-[#F4F5F7] tabular-nums">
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
                              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] whitespace-nowrap ${AP_SURFACES.btnPrimary}`}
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
                              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] whitespace-nowrap ${AP_SURFACES.btnSuccess}`}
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
                              className="text-[11px] font-semibold text-[#B42318] dark:text-[#FCA5A5] hover:underline disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              Flag Collection Due
                            </button>
                          )}

                          {dispatch.status === 'returned' && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#1E3A5F]/30 bg-[#1E3A5F]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#162D4A] dark:text-[#A8CCF5]">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Back in Stock
                            </span>
                          )}

                          {dispatch.source === 'manual' && canManageDispatches && (
                            <button
                              type="button"
                              onClick={() => deleteDispatch(dispatch.id)}
                              className="text-[11px] font-medium text-[#525C6E] dark:text-[#9CA3AF] hover:text-[#B42318] dark:hover:text-[#FCA5A5] cursor-pointer"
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

      {/* Dispatch Detail Slide-Over Drawer */}
      {selectedDispatchDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Dispatch details"
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 p-4"
        >
          <div ref={dispatchDetailDialogRef} className={`w-full max-w-lg h-[calc(100vh-2rem)] overflow-y-auto rounded-3xl p-6 shadow-2xl ${AP_SURFACES.card} space-y-5 animate-in slide-in-from-right duration-200`}>
            <div className="flex items-center justify-between border-b border-[#CBD2DE] dark:border-[#272B36] pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#A8CCF5]">
                  {selectedDispatchDetail.id}
                </span>
                <h3 className="text-xl font-bold tracking-tight text-[#20232B] dark:text-[#F4F5F7]">
                  {selectedDispatchDetail.eventName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDispatchDetail(null)}
                aria-label="Close drawer"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#525C6E] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className={`p-3.5 space-y-2 ${AP_SURFACES.panel}`}>
                <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">Client & Contact</p>
                <p className="text-[#525C6E] dark:text-[#9CA3AF]">
                  {selectedDispatchDetail.renterName} · {selectedDispatchDetail.renterPhone} {selectedDispatchDetail.renterEmail ? `· ${selectedDispatchDetail.renterEmail}` : ''}
                </p>
                <p className="flex items-center gap-1.5 text-[#20232B] dark:text-[#F4F5F7] pt-1">
                  <MapPin className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-[#A8CCF5] shrink-0" aria-hidden="true" />
                  <span>{selectedDispatchDetail.venueAddress}</span>
                </p>
              </div>

              <div className={`p-3.5 space-y-2 ${AP_SURFACES.panel}`}>
                <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">Schedule & Crew</p>
                <div className="grid grid-cols-2 gap-2 font-mono text-[#525C6E] dark:text-[#9CA3AF]">
                  <div>
                    <span className="text-[11px] block text-[#20232B] dark:text-[#F4F5F7]">Setup Out</span>
                    {formatDateShort(selectedDispatchDetail.setupDate)} @ {selectedDispatchDetail.setupTime}
                  </div>
                  <div>
                    <span className="text-[11px] block text-[#20232B] dark:text-[#F4F5F7]">Collection Due</span>
                    {formatDateShort(selectedDispatchDetail.collectionDate)} @ {selectedDispatchDetail.collectionTime}
                  </div>
                </div>
                {selectedDispatchDetail.assignedMemberName && (
                  <p className="pt-1 text-[#20232B] dark:text-[#F4F5F7]">
                    <strong>Assigned Lead:</strong> {selectedDispatchDetail.assignedMemberName}
                  </p>
                )}
                {selectedDispatchDetail.notes && (
                  <p className="pt-1 text-[#20232B] dark:text-[#F4F5F7]">
                    <strong>Notes:</strong> {selectedDispatchDetail.notes}
                  </p>
                )}
              </div>

              <div className={`p-3.5 space-y-3 ${AP_SURFACES.panel}`}>
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">Manifest Items</p>
                  <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                    Total Value: {formatCurrency(selectedDispatchDetail.quoteValueKes)}
                  </span>
                </div>
                <ul className="divide-y divide-[#CBD2DE] dark:divide-[#272B36] space-y-2 pt-1">
                  {selectedDispatchDetail.items.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between pt-2">
                      <span className="font-semibold text-[#20232B] dark:text-[#F4F5F7]">{item.productName}</span>
                      <span className="font-mono font-bold text-[#1E3A5F] dark:text-[#A8CCF5] tabular-nums">
                        {item.quantity} units
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#CBD2DE] dark:border-[#272B36] pt-4">
              <button
                type="button"
                onClick={() => setSelectedDispatchDetail(null)}
                className={`rounded-xl px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
