import React, { useEffect, useId, useRef } from 'react';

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
 className="rounded-md border border-[#991B1B]/30 bg-[#991B1B]/5 px-4 py-3 text-xs text-[#991B1B] focus:outline-none dark:border-[#991B1B]/40 dark:text-[#FCA5A5]"
 >
 <p id={headingId} className="font-semibold">
 Check the following before continuing.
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
