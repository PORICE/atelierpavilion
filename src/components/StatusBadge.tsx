import React from 'react';

export type StatusTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'available'
  | 'verified'
  | 'pending'
  | 'out_on_site'
  | 'error'
  | 'scheduled'
  | 'collection_due'
  | 'returned'
  | 'quote_ready'
  | 'estimate_requested'
  | 'accepted'
  | 'declined';

interface StatusBadgeProps {
  status: StatusTone | string;
  label?: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  className = '',
}) => {
  const normalized = status.toLowerCase();

  let tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral' = 'neutral';
  let defaultText = label || status;

  if (
    normalized.includes('available') ||
    normalized.includes('verified') ||
    normalized.includes('active') ||
    normalized.includes('returned') ||
    normalized.includes('accepted') ||
    normalized.includes('quote_ready')
  ) {
    tone = 'success';
    if (!label) {
      if (normalized === 'active') defaultText = 'Active';
      else if (normalized === 'verified') defaultText = 'Verified';
      else if (normalized === 'available') defaultText = 'Available';
      else if (normalized === 'returned') defaultText = 'Returned';
      else if (normalized === 'accepted') defaultText = 'Confirmed';
      else if (normalized === 'quote_ready') defaultText = 'Quote Ready';
    }
  } else if (
    normalized.includes('pending') ||
    normalized.includes('scheduled') ||
    normalized.includes('estimate_requested') ||
    normalized.includes('revision') ||
    normalized.includes('warning')
  ) {
    tone = 'warning';
    if (!label) {
      if (normalized === 'pending') defaultText = 'Pending';
      else if (normalized === 'scheduled') defaultText = 'Scheduled';
      else if (normalized === 'estimate_requested') defaultText = 'New Request';
      else if (normalized === 'revision_requested') defaultText = 'Revision Requested';
    }
  } else if (
    normalized.includes('out') ||
    normalized.includes('site') ||
    normalized.includes('error') ||
    normalized.includes('overdue') ||
    normalized.includes('collection_due') ||
    normalized.includes('declined') ||
    normalized.includes('danger')
  ) {
    tone = 'danger';
    if (!label) {
      if (normalized === 'out_on_site') defaultText = 'Out on Site';
      else if (normalized === 'collection_due') defaultText = 'Collection Due';
      else if (normalized === 'overdue') defaultText = 'Overdue';
      else if (normalized === 'declined') defaultText = 'Declined';
    }
  } else if (normalized.includes('info')) {
    tone = 'info';
  }

  const toneClasses = {
    success:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    warning:
      'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    danger:
      'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20',
    info: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
    neutral:
      'bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/20',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide tabular-nums ${toneClasses[tone]} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          tone === 'success'
            ? 'bg-emerald-500'
            : tone === 'warning'
              ? 'bg-amber-500'
              : tone === 'danger'
                ? 'bg-red-500'
                : tone === 'info'
                  ? 'bg-blue-500'
                  : 'bg-zinc-400'
        }`}
      />
      {defaultText}
    </span>
  );
};
