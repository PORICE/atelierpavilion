import React, { useEffect } from 'react';

const FOCUSABLE_SELECTOR = [
 'a[href]',
 'button:not([disabled])',
 'input:not([disabled]):not([type="hidden"])',
 'select:not([disabled])',
 'textarea:not([disabled])',
 '[tabindex]:not([tabindex="-1"])',
].join(',');

export function useFocusTrap<T extends HTMLElement>(
 active: boolean,
 containerRef: React.RefObject<T | null>,
 onEscape?: () => void,
 returnFocusRef?: React.RefObject<HTMLElement | null>
): void {
 useEffect(() => {
 if (!active) return;
 const container = containerRef.current;
 if (!container) return;

 const previouslyFocused =
 returnFocusRef?.current ??
 (document.activeElement as HTMLElement | null);
 const focusables = () =>
 [...container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
 (el) => el.offsetParent !== null || el === document.activeElement
 );

 focusables()[0]?.focus();

 const onKeyDown = (event: KeyboardEvent) => {
 if (event.key === 'Escape' && onEscape) {
 event.preventDefault();
 onEscape();
 return;
 }
 if (event.key !== 'Tab') return;

 const items = focusables();
 if (items.length === 0) {
 event.preventDefault();
 container.focus();
 return;
 }

 const first = items[0];
 const last = items[items.length - 1];
 const current = document.activeElement as HTMLElement | null;

 if (!current || !container.contains(current)) {
 event.preventDefault();
 first.focus();
 } else if (event.shiftKey && current === first) {
 event.preventDefault();
 last.focus();
 } else if (!event.shiftKey && current === last) {
 event.preventDefault();
 first.focus();
 }
 };

 document.addEventListener('keydown', onKeyDown);
 return () => {
 document.removeEventListener('keydown', onKeyDown);
 previouslyFocused?.focus({ preventScroll: true });
 };
 }, [active, containerRef, onEscape, returnFocusRef]);
}
