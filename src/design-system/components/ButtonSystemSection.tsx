import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  Trash2,
  Plus,
  Send,
  Bookmark,
  Share2,
} from 'lucide-react';
import { SemanticColorSet } from '../tokens';
import { ApprovalsMap } from '../useDesignApproval';

interface ButtonSystemSectionProps {
  colors: SemanticColorSet;
  approvalStatus: boolean | null;
  onSetApproval: (dim: keyof ApprovalsMap, approved: boolean | null) => void;
}

export const ButtonSystemSection: React.FC<ButtonSystemSectionProps> = ({
  colors,
  approvalStatus,
  onSetApproval,
}) => {
  const [selectedSize, setSelectedSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [loadingState, setLoadingState] = useState<boolean>(false);
  const [lastAction, setLastAction] = useState<string>('Ready for interaction');

  const triggerLoading = () => {
    setLoadingState(true);
    setLastAction('Executing asynchronous request...');
    setTimeout(() => {
      setLoadingState(false);
      setLastAction('Action resolved successfully!');
    }, 1800);
  };

  const sizeClasses = {
    sm: 'min-h-[34px] px-3 py-1.5 text-xs gap-1.5',
    md: 'min-h-[42px] px-4 py-2 text-sm gap-2',
    lg: 'min-h-[48px] px-6 py-3 text-base gap-2.5',
  };

  const iconSizes = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  return (
    <div className="space-y-10">
      {/* Header & Overview */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6" style={{ borderColor: colors.border }}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: colors.textPrimary }}>
              Button & Interaction Matrix
            </h2>
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: colors.primaryLight, color: colors.primary }}
            >
              Section 4 Directive
            </span>
          </div>
          <p className="mt-1 text-sm max-w-2xl" style={{ color: colors.textSecondary }}>
            Complete working button component library with 10 intentional variants, 3 ergonomic sizes, visible focus rings, and active loading transitions.
          </p>
        </div>

        {/* Approval Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium" style={{ color: colors.textMuted }}>Button Approval:</span>
          <button
            type="button"
            onClick={() => onSetApproval('buttons', true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              approvalStatus === true ? 'ring-2 ring-emerald-500' : 'opacity-70 hover:opacity-100'
            }`}
            style={{ backgroundColor: colors.successLight, color: colors.success }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approve
          </button>
          <button
            type="button"
            onClick={() => onSetApproval('buttons', false)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              approvalStatus === false ? 'ring-2 ring-red-500' : 'opacity-70 hover:opacity-100'
            }`}
            style={{ backgroundColor: colors.dangerLight, color: colors.danger }}
          >
            <XCircle className="h-3.5 w-3.5" />
            Reject
          </button>
          {approvalStatus !== null && (
            <button
              type="button"
              onClick={() => onSetApproval('buttons', null)}
              className="text-xs underline cursor-pointer"
              style={{ color: colors.textMuted }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Size Selector & Status Banner */}
      <div className="p-6 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold" style={{ color: colors.textPrimary }}>
            Inspect Scale:
          </span>
          <div className="flex items-center gap-1 p-1 rounded-lg border" style={{ backgroundColor: colors.surfaceElevated, borderColor: colors.border }}>
            {(['sm', 'md', 'lg'] as const).map((sz) => {
              const labelMap = { sm: 'Small (34px)', md: 'Medium (42px) — Standard', lg: 'Large (48px) — Hero' };
              const isActive = selectedSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`px-3 py-1 text-xs rounded-md transition-all cursor-pointer font-medium ${
                    isActive ? 'shadow-xs font-semibold' : ''
                  }`}
                  style={{
                    backgroundColor: isActive ? colors.surface : 'transparent',
                    color: isActive ? colors.primary : colors.textSecondary,
                  }}
                >
                  {labelMap[sz]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="text-xs font-mono" style={{ color: colors.textMuted }}>
          Console: <span className="font-semibold" style={{ color: colors.primary }}>{lastAction}</span>
        </div>
      </div>

      {/* 10 Variants Showcase Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* 1. Primary Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>01. Primary</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.primaryLight, color: colors.primary }}>Main CTA</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Request Booking Quote</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Primary intent button. High contrast background with clean light text.</p>
          </div>
          <button
            type="button"
            onClick={() => setLastAction('Primary button clicked: Book Quote')}
            className={`inline-flex items-center justify-center font-semibold rounded-xl text-white shadow-xs cursor-pointer transition-all hover:opacity-90 active:scale-[0.98] ${sizeClasses[selectedSize]}`}
            style={{ backgroundColor: colors.primary }}
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className={iconSizes[selectedSize]} />
          </button>
        </div>

        {/* 2. Secondary Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>02. Secondary</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.surfaceElevated, color: colors.textSecondary }}>Structured</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Download PDF Quotation</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Dark neutral button providing strong optical anchor beside primary actions.</p>
          </div>
          <button
            type="button"
            onClick={() => setLastAction('Secondary button clicked: Download PDF')}
            className={`inline-flex items-center justify-center font-semibold rounded-xl text-white shadow-xs cursor-pointer transition-all hover:opacity-90 active:scale-[0.98] ${sizeClasses[selectedSize]}`}
            style={{ backgroundColor: colors.secondary }}
          >
            <span>Download Quote PDF</span>
            <Send className={iconSizes[selectedSize]} />
          </button>
        </div>

        {/* 3. Tertiary Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>03. Tertiary</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.primaryLight, color: colors.primary }}>Tinted Soft</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Add Item to Rental Bag</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Soft tinted surface with primary text. Low friction secondary action.</p>
          </div>
          <button
            type="button"
            onClick={() => setLastAction('Tertiary button clicked: Add to Rental Bag')}
            className={`inline-flex items-center justify-center font-semibold rounded-xl cursor-pointer transition-all hover:opacity-90 active:scale-[0.98] ${sizeClasses[selectedSize]}`}
            style={{ backgroundColor: colors.primaryLight, color: colors.primary }}
          >
            <Plus className={iconSizes[selectedSize]} />
            <span>Add to Rental Bag</span>
          </button>
        </div>

        {/* 4. Outline Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>04. Outline</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.surfaceElevated, color: colors.textSecondary }}>Quiet</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>View Supplier Specs</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Transparent surface with hairline border. Ideal for filters and secondary navigation.</p>
          </div>
          <button
            type="button"
            onClick={() => setLastAction('Outline button clicked: View Specs')}
            className={`inline-flex items-center justify-center font-semibold rounded-xl border cursor-pointer transition-all hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.98] ${sizeClasses[selectedSize]}`}
            style={{ borderColor: colors.border, color: colors.textPrimary }}
          >
            <span>View Technical Specs</span>
          </button>
        </div>

        {/* 5. Ghost Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>05. Ghost</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.surfaceElevated, color: colors.textMuted }}>Zero Chrome</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Cancel Changes</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Borderless subtle action. Zero visual weight until hovered.</p>
          </div>
          <button
            type="button"
            onClick={() => setLastAction('Ghost button clicked: Cancel Changes')}
            className={`inline-flex items-center justify-center font-medium rounded-xl cursor-pointer transition-all hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.98] ${sizeClasses[selectedSize]}`}
            style={{ color: colors.textSecondary }}
          >
            <span>Cancel and Revert</span>
          </button>
        </div>

        {/* 6. Destructive Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>06. Destructive</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.dangerLight, color: colors.danger }}>Caution</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Remove Rental Item</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Used strictly for irreversible deletions, cancellation of bookings, or removing items.</p>
          </div>
          <button
            type="button"
            onClick={() => setLastAction('Destructive button clicked: Item Removed')}
            className={`inline-flex items-center justify-center font-semibold rounded-xl text-white shadow-xs cursor-pointer transition-all hover:opacity-90 active:scale-[0.98] ${sizeClasses[selectedSize]}`}
            style={{ backgroundColor: colors.danger }}
          >
            <Trash2 className={iconSizes[selectedSize]} />
            <span>Delete Listing</span>
          </button>
        </div>

        {/* 7. Success Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>07. Success</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.successLight, color: colors.success }}>Verified</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Confirm Delivery Handover</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Signals completed milestones, verified inspection checklists, and deposit confirmations.</p>
          </div>
          <button
            type="button"
            onClick={() => setLastAction('Success button clicked: Delivery Confirmed')}
            className={`inline-flex items-center justify-center font-semibold rounded-xl text-white shadow-xs cursor-pointer transition-all hover:opacity-90 active:scale-[0.98] ${sizeClasses[selectedSize]}`}
            style={{ backgroundColor: colors.success }}
          >
            <CheckCircle2 className={iconSizes[selectedSize]} />
            <span>Mark as Returned</span>
          </button>
        </div>

        {/* 8. Icon-Only Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>08. Icon-Only</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.surfaceElevated, color: colors.textSecondary }}>Affordance</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Toolbar Quick Actions</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Square aspect ratio with centered icon for bookmarking, sharing, or settings.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Bookmark listing"
              onClick={() => setLastAction('Icon button clicked: Bookmark')}
              className="h-10 w-10 flex items-center justify-center rounded-xl border cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
              style={{ borderColor: colors.border, color: colors.textPrimary }}
            >
              <Bookmark className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Share equipment"
              onClick={() => setLastAction('Icon button clicked: Share')}
              className="h-10 w-10 flex items-center justify-center rounded-xl border cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
              style={{ borderColor: colors.border, color: colors.textPrimary }}
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Add new item"
              onClick={() => setLastAction('Icon button clicked: Add New')}
              className="h-10 w-10 flex items-center justify-center rounded-xl text-white shadow-xs cursor-pointer hover:opacity-90 active:scale-95 transition-all"
              style={{ backgroundColor: colors.primary }}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 9. Loading Button (Interactive Test) */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>09. Loading State</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.infoLight, color: colors.info }}>Interactive</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Asynchronous API Request</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Click to test real 1.8s loading spinner and disabled click absorption.</p>
          </div>
          <button
            type="button"
            onClick={triggerLoading}
            disabled={loadingState}
            className={`inline-flex items-center justify-center font-semibold rounded-xl text-white shadow-xs cursor-pointer transition-all ${sizeClasses[selectedSize]} ${
              loadingState ? 'opacity-80 cursor-wait' : 'hover:opacity-90 active:scale-[0.98]'
            }`}
            style={{ backgroundColor: colors.primary }}
          >
            {loadingState ? (
              <>
                <Loader2 className={`animate-spin ${iconSizes[selectedSize]}`} />
                <span>Generating Quote...</span>
              </>
            ) : (
              <span>Click to Test Loading</span>
            )}
          </button>
        </div>

        {/* 10. Disabled Button */}
        <div className="p-5 rounded-xl border flex flex-col justify-between space-y-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider" style={{ color: colors.textMuted }}>10. Disabled State</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: colors.disabled, color: colors.disabledText }}>Inert</span>
            </div>
            <h4 className="text-sm font-semibold mt-1" style={{ color: colors.textPrimary }}>Unavailable / Locked</h4>
            <p className="text-xs mt-1" style={{ color: colors.textSecondary }}>Clear inert visual treatment without ambiguous hover states.</p>
          </div>
          <button
            type="button"
            disabled
            className={`inline-flex items-center justify-center font-semibold rounded-xl cursor-not-allowed opacity-60 ${sizeClasses[selectedSize]}`}
            style={{ backgroundColor: colors.disabled, color: colors.disabledText }}
          >
            <span>Dates Unavailable</span>
          </button>
        </div>
      </div>
    </div>
  );
};
