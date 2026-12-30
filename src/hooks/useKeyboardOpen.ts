import { useEffect, useState } from 'react';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type;
    return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
  }
  return target.isContentEditable;
}

/**
 * Detects when the virtual keyboard is likely open on iOS Safari / mobile browsers
 * so fixed bottom navigation can hide cleanly and never cover form controls.
 */
export function useKeyboardOpen(): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let editableFocused = false;
    let focusOutTimer: number | null = null;

    const evaluate = () => {
      const vv = window.visualViewport;
      const viewportShrunk = vv ? window.innerHeight - vv.height > 120 : false;
      setKeyboardOpen(viewportShrunk || editableFocused);
    };

    const onFocusIn = (event: FocusEvent) => {
      if (focusOutTimer !== null) {
        window.clearTimeout(focusOutTimer);
        focusOutTimer = null;
      }
      if (isEditableElement(event.target) && window.innerWidth < 768) {
        editableFocused = true;
        evaluate();
      }
    };

    const onFocusOut = () => {
      focusOutTimer = window.setTimeout(() => {
        editableFocused = isEditableElement(document.activeElement) && window.innerWidth < 768;
        evaluate();
      }, 80);
    };

    const vv = window.visualViewport;
    vv?.addEventListener('resize', evaluate);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);

    return () => {
      if (focusOutTimer !== null) window.clearTimeout(focusOutTimer);
      vv?.removeEventListener('resize', evaluate);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  return keyboardOpen;
}
