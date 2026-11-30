import React, { useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useFocusTrap } from '../utils/focusTrap';

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: '/', action: 'Focus the rental search bar' },
  { keys: 'b', action: 'Open the Quote Bag drawer' },
  { keys: 't', action: 'Toggle light / dark theme' },
  { keys: 'g then h', action: 'Go to Home landing view' },
  { keys: 'g then c', action: 'Go to Marketplace view' },
  { keys: 'g then q', action: 'Go to My Event Quotes' },
  { keys: 'g then b', action: 'Go to Full Quote Bag page' },
  { keys: 'g then s', action: 'Go to Seller Studio' },
  { keys: 'g then o', action: 'Go to Become a supplier' },
  { keys: '?', action: 'Open this keyboard shortcuts guide' },
  { keys: 'Esc', action: 'Close active dialog, drawer, or popover' },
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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#20232B]/55 backdrop-blur-[2px] p-4"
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
        className="w-full max-w-md rounded-2xl border border-[#CBD2DE] dark:border-[#272B36] bg-white dark:bg-[#181B22] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#CBD2DE] dark:border-[#272B36] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3157E8]/10 dark:bg-[#3157E8]/20 text-[#3157E8] dark:text-[#8BA3FF]">
              <Keyboard className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2
              id="shortcuts-title"
              className="text-lg font-bold text-[#20232B] dark:text-[#F4F5F7]"
            >
              Keyboard shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CBD2DE] dark:border-[#272B36] text-[#525C6E] dark:text-[#9CA3AF] hover:bg-[#F3F0EA] dark:hover:bg-[#1F242D] hover:text-[#20232B] dark:hover:text-[#F4F5F7] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <dl className="mt-4 divide-y divide-[#CBD2DE] dark:divide-[#272B36] max-h-[60vh] overflow-y-auto pr-1">
          {SHORTCUTS.map((shortcut) => (
            <div
              key={shortcut.keys}
              className="flex items-center justify-between gap-4 py-2.5 text-xs sm:text-sm"
            >
              <dt className="text-[#20232B] dark:text-[#F4F5F7] font-medium">
                {shortcut.action}
              </dt>
              <dd className="shrink-0">
                <kbd className="rounded-lg border border-[#CBD2DE] dark:border-[#272B36] bg-[#F3F0EA] dark:bg-[#111318] px-2 py-1 font-mono text-[11px] font-medium text-[#3157E8] dark:text-[#8BA3FF]">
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
