// Spoločné správanie modálnych okien (skrinka nástrojov, výber nástroja, elektródy, HMI cez celé okno):
// fokus na tlačidlo Zavrieť, Esc zatvorí, Tab krúži len v okne, stroj pod oknom je neaktívny (inert)
// a po zatvorení sa fokus vráti tam, kde bol.
import { useEffect, useRef } from 'react';

const visible = (n) => !n.disabled && n.getClientRects().length > 0;

export function useModalFocus(
  rootRef,
  focusRef,
  onClose,
  { host = null, lockScroll = false, focusable = 'button,input,select,textarea,a[href]', skip = null } = {},
) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const previous = document.activeElement,
      overflow = document.body.style.overflow,
      hostEl = host ? document.querySelector(host) : null,
      inert = hostEl?.inert;
    if (hostEl) hostEl.inert = true;
    if (lockScroll) document.body.style.overflow = 'hidden';
    focusRef.current?.focus({ preventScroll: true });
    const key = (e) => {
      if (skip?.()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !rootRef.current) return;
      const nodes = [...rootRef.current.querySelectorAll(focusable)].filter(visible),
        first = nodes[0],
        last = nodes.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      if (lockScroll) document.body.style.overflow = overflow;
      if (hostEl) hostEl.inert = inert;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
}
