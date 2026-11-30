import React, { useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useFocusTrap } from '../utils/focusTrap';

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: '/', action: 'Focus search' },
  { keys: 'b', action: 'Open Quote Bag' },
  { keys: 't', action: 'Toggle theme' },
  { keys: 'g then h', action: 'Home' },
  { keys: 'g then c', action: 'Marketplace' },
  { keys: 'g then q', action: 'My Quotes' },
  { keys: 'g then b', action: 'Full Quote Bag' },
  { keys: 'g then s', action: 'Seller Studio' },
  { keys: 'g then o', action: 'Create Shop' },
  { keys: '?', action: 'Shortcuts' },
  { keys: 'Esc', action: 'Close dialog' },
];

export const ShortcutsHelpModal: React.FC<ShortcutsHelpModalProps> = ({
  isOpen,
  onClose,
  returnFocusRef,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, dialogRef, onClose, returnFocusRef);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="w-full max-w-md rounded-[var(--ap-radius-xl,12px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-[#1F2937] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--ap-radius-md,8px)] bg-[#F0FDFA] dark:bg-[#134E4A]/50 text-[#0F766E] dark:text-[#2DD4BF]">
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2
              id="shortcuts-title"
              className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="flex h-9 w-9 items-center justify-center rounded-[var(--ap-radius-md,8px)] border border-[#E2E8F0] dark:border-[#1F2937] text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1F2937] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <dl className="mt-4 divide-y divide-[#E2E8F0] dark:divide-[#1F2937] max-h-[60vh] overflow-y-auto pr-1">
          {SHORTCUTS.map((shortcut) => (
            <div
              key={shortcut.keys}
              className="flex items-center justify-between gap-4 py-2.5 text-xs sm:text-sm"
            >
              <dt className="text-[#0F172A] dark:text-[#F8FAFC] font-medium">
                {shortcut.action}
              </dt>
              <dd className="shrink-0">
                <kbd className="rounded-[var(--ap-radius-sm,4px)] border border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#090D16] px-2 py-1 font-mono text-[11px] font-medium text-[#0F766E] dark:text-[#2DD4BF]">
                  {shortcut.keys}
                </kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
};
