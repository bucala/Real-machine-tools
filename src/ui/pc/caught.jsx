import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { L } from '../../core/i18n';
import { CAUGHT } from './gameLock';

// Upozornenie cez celú aplikáciu, keď hra na počítači spadne (gameLock.js).
export function CaughtDialog() {
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(CAUGHT, show);
    return () => window.removeEventListener(CAUGHT, show);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    btn.current?.focus({ preventScroll: true });
    const key = (e) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.key === 'Escape') setOpen(false);
        else btn.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      if (prev?.isConnected) prev.focus({ preventScroll: true });
    };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="caught" role="alertdialog" aria-modal="true" aria-labelledby="caught-t" aria-describedby="caught-d">
      <div className="caught-box">
        <span className="caught-sign" aria-hidden="true">
          !
        </span>
        <h2 id="caught-t">{L('To vážne?!', 'Seriously?!')}</h2>
        <p id="caught-d">
          {L(
            'Máš pracovať, a nie sa hrať! Tak naozaj – naspäť do práce a neflákaj sa!',
            'You are supposed to be working, not playing! So really – back to work and stop slacking off!',
          )}
        </p>
        <button ref={btn} type="button" onClick={() => setOpen(false)}>
          {L('Idem pracovať', 'Back to work')}
        </button>
      </div>
    </div>,
    document.body,
  );
}
