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
  scheduled: { label: 'Scheduled Setup', toneClass: 'text-[#B45309] dark:text-[#FBBF24]' },
  out_on_site: { label: 'Out on Site', toneClass: 'text-[#0F766E] dark:text-[#2DD4BF]' },
  collection_due: { label: 'Collection Due', toneClass: 'text-[#DC2626] dark:text-[#F87171]' },
  returned: { label: 'Returned', toneClass: 'text-[#059669] dark:text-[#34D399]' },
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
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Units Out
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
            {stats.unitsOut.toLocaleString('en-KE')}
          </p>
        </div>
        <div className={`${AP_SURFACES.card} p-5`}>
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Dispatched Value
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
            {formatCurrency(stats.activeValue)}
          </p>
        </div>
        <div className={`${AP_SURFACES.card} p-5`}>
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Setups (3d)
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
            {stats.upcomingSetups}
          </p>
        </div>
        <div className={`${AP_SURFACES.card} p-5`}>
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Collections Due
          </p>
          <p
            className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
              stats.collectionsDue > 0
                ? 'text-[#DC2626] dark:text-[#F87171]'
                : 'text-[#0F172A] dark:text-[#F8FAFC]'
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
                className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F766E] text-white'
                    : 'border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8] hover:border-[#0F766E]/45 hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    active ? 'text-white/85' : 'text-[#64748B] dark:text-[#94A3B8]'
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
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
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
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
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
            className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 text-xs whitespace-nowrap shrink-0 ${AP_SURFACES.btnPrimary}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showComposer ? 'Close Form' : 'Log Rental Out'}
          </button>
        </div>
      </div>

      {!canManageDispatches && (
        <div className={`${AP_SURFACES.card} px-5 py-3.5 text-xs text-[#475569] dark:text-[#94A3B8]`}>
          View-only access: your role lacks{' '}
          <strong className="text-[#0F172A] dark:text-[#F8FAFC]">
            Log Rentals & Dispatches
          </strong>{' '}
          permission.
        </div>
      )}

      {/* Inline Full-Panel Manual Rental Composer */}
      {showComposer && canManageDispatches && (
        <form
          onSubmit={handleSubmitDispatch}
          className="rounded-[var(--ap-radius-xl,12px)] border border-[#0F766E]/30 dark:border-[#14B8A6]/35 bg-white dark:bg-[#111827] p-6 space-y-5"
        >
          <div className="border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
            <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
              Manual Dispatch
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Log Equipment Out
            </h2>
          </div>

          {/* Product Selector & Quantities */}
          <div className={`${AP_SURFACES.panel} p-4 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Assigned Equipment
                </span>
                <p className="font-mono tabular-nums text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {selectedItems.length > 0
                    ? `${selectedItems.length} SKUs · ${selectedItems.reduce((s, i) => s + i.quantity, 0)} units · ${rentalDaysCount}d`
                    : `Pick items from ${activeVendor.name}`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowProductPicker((v) => !v)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-3 text-xs ${AP_SURFACES.btnTertiary}`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {showProductPicker ? 'Hide Picker' : 'Add Equipment'}
              </button>
            </div>

            {/* Searchable Inline Inventory Picker */}
            {showProductPicker && (
              <div className="rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-3 space-y-2.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B] dark:text-[#94A3B8]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={productPickerQuery}
                    onChange={(e) => setProductPickerQuery(e.target.value)}
                    placeholder={`Filter ${vendorProducts.length} products...`}
                    aria-label="Filter vendor products to add to dispatch"
                    className={`h-8 w-full pl-8 pr-8 text-xs ${AP_SURFACES.input}`}
                  />
                  {productPickerQuery && (
                    <button
                      type="button"
                      onClick={() => setProductPickerQuery('')}
                      aria-label="Clear product picker search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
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
                        className={`flex items-center justify-between gap-2.5 rounded-[var(--ap-radius-md,8px)] border px-3 py-2 text-xs transition-colors ${
                          isAdded
                            ? 'border-[#0F766E]/45 bg-[#F0FDFA] dark:border-[#14B8A6]/45 dark:bg-[#134E4A]/35'
                            : 'border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] hover:border-[#0F766E]/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {p.name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                            <span
                              className={
                                alloc.availableQty > 0
                                  ? 'text-[#0F766E] dark:text-[#2DD4BF] font-semibold'
                                  : 'text-[#DC2626] dark:text-[#F87171] font-semibold'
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
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#0F766E]/30 bg-[#F0FDFA] dark:border-[#14B8A6]/35 dark:bg-[#134E4A]/40 px-2.5 py-1 text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Added
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddItemRow(p.id)}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-[var(--ap-radius-md,8px)] px-2.5 py-1 text-[11px] ${AP_SURFACES.btnPrimary}`}
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {filteredPickerProducts.length === 0 && (
                    <p className="col-span-full py-4 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                      No matching products found.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Assigned Line Items List */}
            {selectedItems.length === 0 ? (
              <div className="rounded-[var(--ap-radius-lg,10px)] border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#111827] p-4 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                Add items above.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] rounded-[var(--ap-radius-lg,10px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827]">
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
                          <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            {item.productName}
                          </p>
                          {exceedsStock && (
                            <span className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#D97706]/35 bg-[#FFFBEB] dark:border-[#D97706]/40 dark:bg-[#451A03]/50 px-2 py-0.5 text-[10px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                              Exceeds avail ({alloc?.availableQty})
                            </span>
                          )}
                        </div>
                        {alloc && prod && (
                          <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                            {alloc.availableQty} avail · {alloc.outOnSiteQty} out ·{' '}
                            <span className="font-mono">
                              {formatCurrency(prod.dailyRate)}/d
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                        <div className="flex items-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16]">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItemQty(item.productId, item.quantity - 1)
                            }
                            aria-label={`Decrease ${item.productName} quantity`}
                            className="px-2.5 py-1 font-mono text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2937] rounded-l-[var(--ap-radius-md,8px)] cursor-pointer"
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
                            className="w-16 border-x border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-2 py-1 text-center font-mono text-xs text-[#0F172A] dark:text-[#F8FAFC] tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateItemQty(item.productId, item.quantity + 1)
                            }
                            aria-label={`Increase ${item.productName} quantity`}
                            className="px-2.5 py-1 font-mono text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:bg-[#E2E8F0] dark:hover:bg-[#1F2937] rounded-r-[var(--ap-radius-md,8px)] cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <span className="min-w-[88px] text-right font-mono text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                          {formatCurrency(lineEst)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(item.productId)}
                          className="rounded-[var(--ap-radius-md,8px)] p-1.5 text-[#64748B] dark:text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] dark:hover:bg-[#450A0A]/50 dark:hover:text-[#F87171] cursor-pointer transition-colors"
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
              <div className="flex items-start gap-2 rounded-[var(--ap-radius-md,8px)] border border-[#D97706]/35 bg-[#FFFBEB] dark:border-[#D97706]/40 dark:bg-[#451A03]/50 p-3 text-xs font-medium text-[#B45309] dark:text-[#FBBF24]">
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Venue Address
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
                <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Quote Value (KES)
                </span>
                {quoteManuallyEdited && suggestedQuoteValue !== quoteValueKes && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteManuallyEdited(false);
                      setQuoteValueKes(suggestedQuoteValue);
                    }}
                    className="text-[11px] font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Setup Date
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Collection Date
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Dispatch Status
              </span>
              <select
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value as DispatchStatus)}
                className={inputClass}
              >
                <option value="scheduled">Scheduled Setup</option>
                <option value="out_on_site">Out on Site Now</option>
                <option value="collection_due">Collection Due Now</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Crew Lead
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
              <span className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Rigging & Collection Notes
              </span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gate pass, truck timing, crate instructions..."
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className={`inline-flex h-9 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs ${AP_SURFACES.btnNeutral}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedItems.length === 0}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-5 text-xs disabled:cursor-not-allowed ${AP_SURFACES.btnPrimary}`}
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              Save Dispatch
            </button>
          </div>
        </form>
      )}

      {/* Dispatch Ledger */}
      {filteredDispatches.length === 0 ? (
        <div className={`${AP_SURFACES.card} p-12 text-center space-y-3`}>
          <h3 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            No matching dispatches
          </h3>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            Accepted quotes sync here automatically.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            {(statusFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className={`inline-flex h-9 items-center rounded-[var(--ap-radius-md,8px)] px-4 text-xs ${AP_SURFACES.btnNeutral}`}
              >
                Clear filters
              </button>
            )}
            {canManageDispatches && (
              <button
                type="button"
                onClick={openComposerFresh}
                className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--ap-radius-md,8px)] px-4 text-xs ${AP_SURFACES.btnPrimary}`}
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
                <tr className="border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F1F5F9] dark:bg-[#090D16] text-[#475569] dark:text-[#94A3B8]">
                  <th scope="col" className="py-3 px-5 font-semibold">Client & Venue</th>
                  <th scope="col" className="py-3 px-4 font-semibold">Items</th>
                  <th scope="col" className="py-3 px-4 font-semibold">Schedule</th>
                  <th scope="col" className="py-3 px-4 font-semibold">Status</th>
                  <th scope="col" className="py-3 px-4 text-right font-semibold">Value</th>
                  <th scope="col" className="py-3 px-5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937]">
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
                      className="hover:bg-[#F8FAFC] dark:hover:bg-[#1F2937]/50 transition-colors align-top"
                    >
                      <td className="py-4 px-5">
                        <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {dispatch.eventName}
                        </p>
                        <p className="mt-0.5 text-[#0F172A] dark:text-[#F8FAFC]">
                          {dispatch.renterName} · {dispatch.renterPhone}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{dispatch.venueAddress}</span>
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                          {dispatch.id} ·{' '}
                          {dispatch.source === 'quote_sync' && dispatch.quoteId
                            ? `Quote ${dispatch.quoteId}`
                            : 'Manual'}
                          {dispatch.assignedMemberName
                            ? ` · ${dispatch.assignedMemberName}`
                            : ''}
                        </p>
                        {dispatch.notes && (
                          <p className="mt-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            {dispatch.notes}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                            {dispatch.items.reduce((sum, i) => sum + i.quantity, 0)} units ({dispatch.items.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedDispatchDetail(dispatch)}
                            className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                          >
                            Manifest →
                          </button>
                        </div>
                      </td>

                      <td className="py-4 px-4 font-mono tabular-nums">
                        <p className="flex items-center gap-1 text-[#0F172A] dark:text-[#F8FAFC]">
                          <Calendar className="h-3 w-3 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                          <span>
                            Out: {formatDateShort(dispatch.setupDate)} {dispatch.setupTime}
                          </span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={
                              isOverdue
                                ? 'font-bold text-[#DC2626] dark:text-[#F87171]'
                                : isDueToday
                                  ? 'font-bold text-[#B45309] dark:text-[#FBBF24]'
                                  : 'text-[#64748B] dark:text-[#94A3B8]'
                            }
                          >
                            In: {formatDateShort(dispatch.collectionDate)}{' '}
                            {dispatch.collectionTime}
                          </span>
                          {isOverdue && (
                            <span className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#DC2626]/35 bg-[#FEF2F2] dark:border-[#DC2626]/40 dark:bg-[#450A0A]/55 px-2 py-0.5 font-sans text-[10px] font-semibold text-[#DC2626] dark:text-[#F87171]">
                              <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                              Overdue
                            </span>
                          )}
                          {isDueToday && (
                            <span className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#D97706]/35 bg-[#FFFBEB] dark:border-[#D97706]/40 dark:bg-[#451A03]/50 px-2 py-0.5 font-sans text-[10px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                              <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
                              Due today
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <StatusBadge status={dispatch.status} label={meta.label} />
                      </td>

                      <td className="py-4 px-4 text-right font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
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
                              className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] px-3 py-1.5 text-[11px] whitespace-nowrap ${AP_SURFACES.btnPrimary}`}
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
                              className={`inline-flex items-center gap-1 rounded-[var(--ap-radius-md,8px)] px-3 py-1.5 text-[11px] whitespace-nowrap ${AP_SURFACES.btnSuccess}`}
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
                              className="text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171] hover:underline disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              Flag Collection Due
                            </button>
                          )}

                          {dispatch.status === 'returned' && (
                            <span className="inline-flex items-center gap-1 rounded-[var(--ap-radius-sm,4px)] border border-[#059669]/30 bg-[#ECFDF5] dark:border-[#059669]/40 dark:bg-[#064E3B]/50 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] dark:text-[#34D399]">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              In Stock
                            </span>
                          )}

                          {dispatch.source === 'manual' && canManageDispatches && (
                            <button
                              type="button"
                              onClick={() => deleteDispatch(dispatch.id)}
                              className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#DC2626] dark:hover:text-[#F87171] cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/45 p-4"
        >
          <div ref={dispatchDetailDialogRef} className={`w-full max-w-lg h-[calc(100vh-2rem)] overflow-y-auto rounded-[var(--ap-radius-xl,12px)] p-6 shadow-2xl ${AP_SURFACES.card} space-y-5 animate-in slide-in-from-right duration-200`}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                  {selectedDispatchDetail.id}
                </span>
                <h3 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  {selectedDispatchDetail.eventName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDispatchDetail(null)}
                aria-label="Close drawer"
                className="flex h-8 w-8 items-center justify-center rounded-[var(--ap-radius-md,8px)] text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className={`p-3.5 space-y-2 ${AP_SURFACES.panel}`}>
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Client & Venue</p>
                <p className="text-[#475569] dark:text-[#94A3B8]">
                  {selectedDispatchDetail.renterName} · {selectedDispatchDetail.renterPhone} {selectedDispatchDetail.renterEmail ? `· ${selectedDispatchDetail.renterEmail}` : ''}
                </p>
                <p className="flex items-center gap-1.5 text-[#0F172A] dark:text-[#F8FAFC] pt-1">
                  <MapPin className="h-3.5 w-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" aria-hidden="true" />
                  <span>{selectedDispatchDetail.venueAddress}</span>
                </p>
              </div>

              <div className={`p-3.5 space-y-2 ${AP_SURFACES.panel}`}>
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Schedule & Crew</p>
                <div className="grid grid-cols-2 gap-2 font-mono text-[#475569] dark:text-[#94A3B8]">
                  <div>
                    <span className="text-[11px] block text-[#0F172A] dark:text-[#F8FAFC]">Setup Out</span>
                    {formatDateShort(selectedDispatchDetail.setupDate)} @ {selectedDispatchDetail.setupTime}
                  </div>
                  <div>
                    <span className="text-[11px] block text-[#0F172A] dark:text-[#F8FAFC]">Collection Due</span>
                    {formatDateShort(selectedDispatchDetail.collectionDate)} @ {selectedDispatchDetail.collectionTime}
                  </div>
                </div>
                {selectedDispatchDetail.assignedMemberName && (
                  <p className="pt-1 text-[#0F172A] dark:text-[#F8FAFC]">
                    <strong>Lead:</strong> {selectedDispatchDetail.assignedMemberName}
                  </p>
                )}
                {selectedDispatchDetail.notes && (
                  <p className="pt-1 text-[#0F172A] dark:text-[#F8FAFC]">
                    <strong>Notes:</strong> {selectedDispatchDetail.notes}
                  </p>
                )}
              </div>

              <div className={`p-3.5 space-y-3 ${AP_SURFACES.panel}`}>
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Manifest Items</p>
                  <span className="font-mono text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                    {formatCurrency(selectedDispatchDetail.quoteValueKes)}
                  </span>
                </div>
                <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1F2937] space-y-2 pt-1">
                  {selectedDispatchDetail.items.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between pt-2">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{item.productName}</span>
                      <span className="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                        {item.quantity} units
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] dark:border-[#1F2937] pt-4">
              <button
                type="button"
                onClick={() => setSelectedDispatchDetail(null)}
                className={`rounded-[var(--ap-radius-md,8px)] px-4 py-2 text-xs ${AP_SURFACES.btnNeutral}`}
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
