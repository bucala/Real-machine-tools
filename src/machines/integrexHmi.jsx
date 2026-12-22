import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { L } from '../core/i18n';
import { clamp } from '../core/util';
import { SoundToggle } from '../ui/common';
import { useTouchScreen } from '../ui/touchScreen';
import { WorkAreaButton } from '../ui/workAreaWindow';
import {
  FACE,
  KP,
  MAIN,
  MON,
  STRIPS,
  drawKeypadFace,
  drawMonitorFace,
  drawScreenFace,
  feedAngle,
} from './precision/smoothAi';

// MAZATROL SmoothAi na celú obrazovku: rovnaký panel ako v scéne (horný monitor, dotyková obrazovka, klávesnica).
// Na širokej obrazovke je veľký displej vľavo a monitor s klávesnicou vpravo, na výšku idú pod seba ako na stroji.
const pct = (v, of = 100) => `${(v / of) * 100}%`;

function Face({ name, draw, children }) {
  const ref = useRef(null),
    h = FACE[name].h;
  useEffect(() => {
    const cv = ref.current;
    draw(cv.getContext('2d'), cv.width, cv.height);
  }, []);
  return (
    <div className={`sai-unit ${name}`} style={{ '--h': h }}>
      <canvas ref={ref} className="sai-face" width="1200" height={h * 12} aria-hidden="true" />
      {children}
    </div>
  );
}
const area = ([x, y, w, h], H) => ({ left: pct(x), top: pct(y, H), width: pct(w), height: pct(h, H) });
const spot = ([x, y, r], H = FACE.keypad.h) => ({
  left: pct(x - r),
  top: pct(y - r, H),
  width: pct(2 * r),
  height: pct(2 * r, H),
});

export function IntegrexHmi({ apiRef, ui, tele, set, onClose }) {
  const mainRef = useRef(null),
    monRef = useRef(null),
    monApi = useRef({}),
    closeRef = useRef(null);
  const copy = () => {
    for (const [ref, src] of [
      [mainRef, apiRef.current.getHmiCanvas?.()],
      [monRef, apiRef.current.getMonitorCanvas?.()],
    ])
      if (src && ref.current) ref.current.getContext('2d').drawImage(src, 0, 0, ref.current.width, ref.current.height);
  };
  const paint = () => {
    apiRef.current.paintHmi?.();
    copy();
  };
  monApi.current.hmiPoint = (x, y) => apiRef.current.monitorPoint?.(x, y);
  monApi.current.hmiHover = (x, y) => apiRef.current.monitorHover?.(x, y);
  const touch = useTouchScreen(apiRef, paint),
    touchMon = useTouchScreen(monApi, paint);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });
    const key = (e) => {
      if (document.querySelector('.work-area-dialog[open], .caught')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', key, true);
    let raf,
      last = -1;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 80) return;
      last = now;
      copy();
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', key, true);
      document.body.style.overflow = overflow;
    };
  }, []);
  const act = (k, v) => apiRef.current.act?.[k]?.(v);
  const ovr = (d) => set('ovr', clamp(ui.ovr + d, 10, 150));
  const message = ui.estop
    ? L('Núdzový STOP', 'Emergency STOP')
    : tele.alarm
      ? L('Alarm – RESET', 'Alarm – RESET')
      : { idle: 'READY', run: 'AUTO', hold: 'FEED HOLD', stop: 'M0', done: 'M30' }[tele.phase] || '';
  const lamp = (k, cls, label, action, extra = {}) => (
    <button
      type="button"
      className={`sai-lamp ${cls}`}
      style={spot(KP[k])}
      aria-label={label}
      title={label}
      onClick={() => act(action)}
      {...extra}
    />
  );
  const dial = (k, deg) => <i className="sai-dial" style={{ ...spot(KP[k]), '--a': `${deg}deg` }} aria-hidden="true" />;
  return createPortal(
    <div
      className="hmi-fullscreen sai-hmi"
      role="dialog"
      aria-modal="true"
      aria-labelledby="itx-hmi-title"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="hmi-full-toolbar">
        <strong id="itx-hmi-title">
          MAZAK INTEGREX e-500H-S <span>MAZATROL SmoothAi</span>
        </strong>
        <span className={`hmi-full-message ${tele.alarm || ui.estop ? 'alarm' : ''}`} role="status">
          {message}
        </span>
        <WorkAreaButton apiRef={apiRef} />
        <SoundToggle className="scene-btn" />
        <button
          ref={closeRef}
          type="button"
          className="scene-btn hmi-exit"
          onClick={onClose}
          aria-label={L('Späť k stroju', 'Back to machine')}
          title={L('Späť k stroju', 'Back to machine')}
        >
          ×
        </button>
      </header>
      <section className="sai-pane mon" aria-label={L('Horný monitor', 'Upper monitor')}>
        <Face name="monitor" draw={drawMonitorFace}>
          <canvas
            ref={monRef}
            width={MON[0]}
            height={MON[1]}
            style={area(FACE.monitor.screen, FACE.monitor.h)}
            {...touchMon}
            aria-label={L('Horný monitor SmoothAi', 'SmoothAi upper monitor')}
          />
        </Face>
      </section>
      <section className="sai-pane main" aria-label={L('Displej SmoothAi', 'SmoothAi display')}>
        <Face name="screen" draw={drawScreenFace}>
          <canvas
            ref={mainRef}
            width={MAIN[0]}
            height={MAIN[1]}
            style={area(FACE.screen.screen, FACE.screen.h)}
            {...touch}
            aria-label={L('Dotykový displej SmoothAi', 'SmoothAi touch screen')}
          />
        </Face>
      </section>
      <section className="sai-pane keys" aria-label={L('Ovládacie tlačidlá', 'Control keys')}>
        <Face name="keypad" draw={drawKeypadFace}>
          {STRIPS.map((s) => (
            <i key={s[1]} className="sai-strip" style={area(s, FACE.keypad.h)} aria-hidden="true" />
          ))}
          <i className="sai-wheel" style={spot(KP.wheel)} aria-hidden="true" />
          {dial('rapid', 63)}
          {dial('spindle', 29)}
          {dial('lock', 0)}
          <i className="sai-key" style={spot(KP.mode)} aria-hidden="true" />
          <i className="sai-lamp" style={spot(KP.mute)} aria-hidden="true" />
          <div
            className="sai-dial feed"
            style={{ ...spot(KP.feed), '--a': `${(feedAngle(ui.ovr) * 180) / Math.PI}deg` }}
            role="slider"
            tabIndex={0}
            aria-label={L('Override posuvu', 'Feed override')}
            title={`FEED ${ui.ovr} %`}
            aria-valuemin={10}
            aria-valuemax={150}
            aria-valuenow={ui.ovr}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              ovr(e.clientX > r.left + r.width / 2 ? 10 : -10);
            }}
            onKeyDown={(e) => {
              const d = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key];
              if (!d) return;
              e.preventDefault();
              ovr(d);
            }}
          />
          <output className="sai-ovr" style={{ left: pct(KP.feed[0]), top: pct(KP.feed[1] + 10.8, FACE.keypad.h) }}>
            {ui.ovr} %
          </output>
          {lamp('power', `yellow ${ui.power ? 'on' : ''}`, 'NC POWER', 'power', { 'aria-pressed': ui.power })}
          {lamp(
            'door',
            `dark ${ui.door ? 'on' : ''}`,
            ui.door ? L('Zatvoriť dvere', 'Close door') : L('Otvoriť dvere', 'Open door'),
            'door',
            { 'aria-pressed': ui.door },
          )}
          {lamp('hold', `blue ${tele.phase === 'hold' ? 'on' : ''}`, 'FEED HOLD', 'hold')}
          {lamp('start', `white ${tele.phase === 'run' ? 'on' : ''}`, 'CYCLE START', 'start')}
          <button
            type="button"
            className="sai-touch"
            style={spot(KP.reset)}
            aria-label="RESET"
            title="RESET"
            onClick={() => act('reset')}
          />
          <button
            type="button"
            className={`sai-estop ${ui.estop ? 'on' : ''}`}
            style={spot(KP.estop)}
            aria-pressed={ui.estop}
            aria-label={
              ui.estop ? L('Uvoľniť núdzový STOP', 'Release emergency STOP') : L('Núdzový STOP', 'Emergency STOP')
            }
            onClick={() => act('estop')}
          />
        </Face>
      </section>
    </div>,
    document.body,
  );
}
