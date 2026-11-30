import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  Tag,
} from 'lucide-react';

export type StatusTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'category'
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

  let tone: 'success' | 'warning' | 'danger' | 'info' | 'category' | 'neutral' =
    'neutral';
  let defaultText = label || status;
  let Icon = Info;

  if (
    normalized.includes('available') ||
    normalized.includes('verified') ||
    normalized.includes('active') ||
    normalized.includes('returned') ||
    normalized.includes('accepted') ||
    normalized.includes('success')
  ) {
    tone = 'success';
    Icon = CheckCircle2;
    if (!label) {
      if (normalized === 'active') defaultText = 'Active';
      else if (normalized === 'verified') defaultText = 'Verified';
      else if (normalized === 'available') defaultText = 'Available';
      else if (normalized === 'returned') defaultText = 'Returned';
      else if (normalized === 'accepted') defaultText = 'Confirmed';
    }
  } else if (normalized.includes('quote_ready')) {
    tone = 'info';
    Icon = CheckCircle2;
    if (!label) defaultText = 'Quote Ready';
  } else if (normalized.includes('revision')) {
    tone = 'category';
    Icon = RefreshCw;
    if (!label) defaultText = 'Revision Requested';
  } else if (normalized.includes('category')) {
    tone = 'category';
    Icon = Tag;
    if (!label) defaultText = 'Category';
  } else if (
    normalized.includes('pending') ||
    normalized.includes('scheduled') ||
    normalized.includes('estimate_requested') ||
    normalized.includes('warning')
  ) {
    tone = 'warning';
    Icon = Clock;
    if (!label) {
      if (normalized === 'pending') defaultText = 'Pending';
      else if (normalized === 'scheduled') defaultText = 'Scheduled';
      else if (normalized === 'estimate_requested') defaultText = 'New Request';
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
    Icon = AlertCircle;
    if (!label) {
      if (normalized === 'out_on_site') defaultText = 'Out on Site';
      else if (normalized === 'collection_due') defaultText = 'Collection Due';
      else if (normalized === 'overdue') defaultText = 'Overdue';
      else if (normalized === 'declined') defaultText = 'Declined';
    }
  } else if (normalized.includes('info')) {
    tone = 'info';
    Icon = Info;
  }

  const toneClasses: Record<typeof tone, string> = {
    success:
      'bg-[#ECFDF5] text-[#059669] border-[#059669]/25 dark:bg-[#064E3B]/50 dark:text-[#34D399] dark:border-[#34D399]/30',
    warning:
      'bg-[#FFFBEB] text-[#B45309] border-[#D97706]/35 dark:bg-[#451A03]/50 dark:text-[#FBBF24] dark:border-[#FBBF24]/30',
    danger:
      'bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/30 dark:bg-[#450A0A]/60 dark:text-[#F87171] dark:border-[#F87171]/35',
    info:
      'bg-[#F0FDFA] text-[#0F766E] border-[#0F766E]/25 dark:bg-[#134E4A]/50 dark:text-[#2DD4BF] dark:border-[#14B8A6]/30',
    category:
      'bg-[#F0FDFA] text-[#0F766E] border-[#0F766E]/25 dark:bg-[#134E4A]/50 dark:text-[#2DD4BF] dark:border-[#14B8A6]/30',
    neutral:
      'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] dark:bg-[#1F2937] dark:text-[#94A3B8] dark:border-[#334155]',
  };

  const iconClasses: Record<typeof tone, string> = {
    success: 'text-[#059669] dark:text-[#34D399]',
    warning: 'text-[#D97706] dark:text-[#FBBF24]',
    danger: 'text-[#DC2626] dark:text-[#F87171]',
    info: 'text-[#0F766E] dark:text-[#2DD4BF]',
    category: 'text-[#0F766E] dark:text-[#2DD4BF]',
    neutral: 'text-[#475569] dark:text-[#94A3B8]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--ap-radius-sm,4px)] border px-2 py-0.5 text-[11px] font-semibold tracking-wide tabular-nums whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconClasses[tone]}`} aria-hidden="true" />
      <span>{defaultText}</span>
    </span>
  );
};
