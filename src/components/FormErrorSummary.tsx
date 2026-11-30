import React, { useEffect, useId, useRef } from 'react';
import { AlertCircle } from 'lucide-react';

interface FormErrorSummaryProps {
 errors: Record<string, string>;
 labels?: Record<string, string>;
 fieldIdPrefix?: string;
}

export const FormErrorSummary: React.FC<FormErrorSummaryProps> = ({
 errors,
 labels = {},
 fieldIdPrefix = '',
}) => {
 const headingId = useId();
 const summaryRef = useRef<HTMLDivElement>(null);
 const entries = Object.entries(errors).filter(([, message]) => Boolean(message));

 useEffect(() => {
 if (entries.length > 0) summaryRef.current?.focus();
 }, [entries.length]);

 if (entries.length === 0) return null;

  return (
    <div
      ref={summaryRef}
      tabIndex={-1}
      role="alert"
      aria-labelledby={headingId}
      className="rounded-xl border border-[#F05252]/40 bg-[#F05252]/10 px-4 py-3 text-xs text-[#B42318] focus:outline-none dark:border-[#F05252]/45 dark:bg-[#F05252]/15 dark:text-[#FCA5A5]"
    >
      <p id={headingId} className="inline-flex items-center gap-1.5 font-semibold">
        <AlertCircle className="h-4 w-4 shrink-0 text-[#F05252]" aria-hidden="true" />
        <span>Check the following before continuing.</span>
      </p>
 <ul className="mt-2 list-disc space-y-1 pl-4">
 {entries.map(([field, message]) => {
 const fieldId = `${fieldIdPrefix}${field}`;
 return (
 <li key={field}>
 <a
 href={`#${fieldId}`}
 className="underline underline-offset-2"
 onClick={(e) => {
 e.preventDefault();
 const target = document.getElementById(fieldId);
 target?.focus();
 target?.scrollIntoView({ block: 'center' });
 }}
 >
 {labels[field] ?? field}: {message}
 </a>
 </li>
 );
 })}
 </ul>
 </div>
 );
};
