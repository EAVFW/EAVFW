import { useEffect } from 'react';

/** Escape closes the pop-up and nothing else, also when there is a dialog around it. */
export function useCloseOnEscape(isOpen: boolean, setIsOpen: (isOpen: boolean) => void): void {
  useEffect(() => {
    if (!isOpen) return undefined;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Before a dialog hears it: that listens on the document.
      event.stopPropagation();
      setIsOpen(false);
    };
    window.addEventListener('keydown', close, true);
    return () => window.removeEventListener('keydown', close, true);
  }, [isOpen, setIsOpen]);
}
