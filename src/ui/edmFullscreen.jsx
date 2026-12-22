import { TerminalDeck } from './terminalDeck';
import { WorkAreaButton } from './workAreaWindow';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { L } from '../core/i18n';
import { SoundToggle } from './common';
import { useTouchScreen } from './touchScreen';
import { useModalFocus } from './useModalFocus';

// kým je otvorené okno pracovného priestoru, klávesy patria jemu
const workAreaOpen = () => !!document.querySelector('.work-area-dialog[open]');

// HMI EX 500 cez celé okno: živý displej je dotykový (stránky menu, rýchlosť simulácie v stavovom riadku,
// prúd generátora) a pod ním terminál s klávesmi stroja.
export function EdmFullscreen({ apiRef, ui, tele, onClose }) {
  const canvas = useRef(null),
    root = useRef(null),
    close = useRef(null);
  const paint = () => {
    const source = apiRef.current.getHmiCanvas?.();
    if (source && canvas.current) canvas.current.getContext('2d').drawImage(source, 0, 0, 1040, 650);
  };
  const touch = useTouchScreen(apiRef, paint);
  useModalFocus(root, close, onClose, { focusable: 'button,input,canvas[tabindex]', skip: workAreaOpen });
  useEffect(() => {
    let raf,
      t0 = 0;
    paint();
    const draw = (t) => {
      raf = requestAnimationFrame(draw);
      if (t - t0 < 100) return;
      t0 = t;
      paint();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return createPortal(
    <div
      className="hmi-fullscreen edm-fullscreen"
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="OSCARMAX EX 500 HMI"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="hmi-full-toolbar">
        <strong>
          OSCARMAX EX 500 <span>EDM</span>
        </strong>
        <span role="status">{tele.alarm || tele.phase}</span>
        <WorkAreaButton apiRef={apiRef} />
        <SoundToggle className="scene-btn" />
        <button
          className="scene-btn hmi-exit"
          ref={close}
          onClick={onClose}
          aria-label={L('Späť k stroju', 'Back to machine')}
          title={L('Späť k stroju', 'Back to machine')}
        >
          ×
        </button>
      </header>
      <section className="hmi-live-display">
        <div className="hmi-screen-bezel">
          <canvas
            ref={canvas}
            width="1040"
            height="650"
            {...touch}
            aria-label={L(
              'Živý dotykový displej EX 500: záložky menu, posuvník rýchlosti simulácie v stavovom riadku. Klávesy 1 – 6 stránky, šípky vľavo a vpravo rýchlosť, hore a dole prúd.',
              'Live EX 500 touch display: menu tabs, simulation speed slider in the status bar. Keys 1 – 6 pages, left and right arrows speed, up and down current.',
            )}
          />
        </div>
      </section>
      <section className="edm-full-controls">
        <TerminalDeck apiRef={apiRef} ui={ui} />
      </section>
    </div>,
    document.body,
  );
}
