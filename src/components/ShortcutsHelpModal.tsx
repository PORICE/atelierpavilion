import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { useFocusTrap } from '../utils/focusTrap';

interface ShortcutsHelpModalProps {
 isOpen: boolean;
 onClose: () => void;
}

const SHORTCUTS: { keys: string; action: string }[] = [
 { keys: '/', action: 'Focus the catalog search field' },
 { keys: 'b', action: 'Open the quote bag' },
 { keys: '?', action: 'Open this shortcuts guide' },
 { keys: 'Esc', action: 'Close the open dialog or drawer' },
];

export const ShortcutsHelpModal: React.FC<ShortcutsHelpModalProps> = ({
 isOpen,
 onClose,
}) => {
 const dialogRef = useRef<HTMLDivElement>(null);
 useFocusTrap(isOpen, dialogRef, onClose);

 if (!isOpen) return null;

 return (
 <div
 className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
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
 className="w-full max-w-md rounded-xl border border-[#DCD3C6] dark:border-[#37332E] bg-[#FAF7F2] p-6 dark:bg-[#1C1A18]"
 >
 <div className="flex items-center justify-between gap-4">
 <h2
 id="shortcuts-title"
 className="font-editorial text-2xl font-semibold text-[#191714] dark:text-[#F2EEE7]"
 >
 Keyboard shortcuts
 </h2>
 <button
 type="button"
 onClick={onClose}
 aria-label="Close keyboard shortcuts"
 className="flex h-11 w-11 items-center justify-center rounded-full text-[#635B50] hover:bg-[#EDE7DC] dark:text-[#B3A89A] dark:hover:bg-[#26231F] cursor-pointer"
 >
 <X className="h-4 w-4" aria-hidden="true" />
 </button>
 </div>
 <dl className="mt-5 divide-y divide-[#EDE7DC] dark:divide-[#37332E]">
 {SHORTCUTS.map((shortcut) => (
 <div
 key={shortcut.keys}
 className="flex items-center justify-between gap-4 py-3 text-sm"
 >
 <dt className="text-[#191714] dark:text-[#F2EEE7]">{shortcut.action}</dt>
 <dd>
 <kbd className="rounded-md border border-[#DCD3C6] dark:border-[#37332E] bg-[#F6F2EC] dark:bg-[#26231F] px-2 py-1 font-mono text-xs text-[#191714] dark:text-[#F2EEE7]">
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
