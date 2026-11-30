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
      'bg-[#16A36A]/12 text-[#0D6E47] border-[#16A36A]/30 dark:bg-[#16A36A]/20 dark:text-[#6EE7B7] dark:border-[#16A36A]/40',
    warning:
      'bg-[#FFC247]/22 text-[#7A5100] border-[#FFC247]/55 dark:bg-[#FFC247]/20 dark:text-[#FFD67A] dark:border-[#FFC247]/45',
    danger:
      'bg-[#F05252]/12 text-[#B42318] border-[#F05252]/35 dark:bg-[#F05252]/20 dark:text-[#FCA5A5] dark:border-[#F05252]/40',
    info:
      'bg-[#3157E8]/10 text-[#2545C7] border-[#3157E8]/25 dark:bg-[#3157E8]/20 dark:text-[#9DB2FF] dark:border-[#3157E8]/40',
    category:
      'bg-[#8055D9]/12 text-[#5E35B1] border-[#8055D9]/30 dark:bg-[#8055D9]/22 dark:text-[#C5ADFF] dark:border-[#8055D9]/40',
    neutral:
      'bg-[#CBD2DE] text-[#20232B] border-[#DDE1EA] dark:bg-[#272B36] dark:text-[#F4F5F7] dark:border-[#363B49]',
  };

  const iconClasses: Record<typeof tone, string> = {
    success: 'text-[#16A36A] dark:text-[#6EE7B7]',
    warning: 'text-[#B27400] dark:text-[#FFC247]',
    danger: 'text-[#F05252] dark:text-[#FCA5A5]',
    info: 'text-[#3157E8] dark:text-[#9DB2FF]',
    category: 'text-[#8055D9] dark:text-[#C5ADFF]',
    neutral: 'text-[#525C6E] dark:text-[#9CA3AF]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide tabular-nums whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconClasses[tone]}`} aria-hidden="true" />
      <span>{defaultText}</span>
    </span>
  );
};
