// Ovládanie chodu stroja prečítané z jeho panela – pre lištu v AR, kde panel nevidno. Klikajú sa tie isté tlačidlá ako
// v paneli, takže platia rovnaké podmienky a hlášky.
//
// Stroj bez tlačidla štartu v lište chodu, alebo stroj, ktorý musí najprv pripraviť obrobok, dodá apiRef.current.ar:
//   { label, start, stop, running?, once?, renew?, exit? }
//   start / stop nahradia tlačidlá panela, renew() pripraví nový kus, keď je predošlý hotový (vráti true),
//   exit() sa zavolá pri ukončení AR
import { L } from '../core/i18n';

const off = (b) => b.matches(':disabled');
const text = (b) => (b.textContent || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
const button = (b, on = false) => ({ label: text(b), on, disabled: off(b), press: () => b.click() });

function dockButtons(dock) {
  const stopWord = L('Stop', 'Stop');
  // smerové ovládanie: Vzad / Stop / Vpred
  const row = dock.querySelector('.run-row');
  if (row)
    return {
      starts: [...row.querySelectorAll('.btn-run.start')].map((b) => button(b, b.classList.contains('is-on'))),
      stop: button(row.querySelector('.btn-run.stop')),
      dir: true,
    };
  // cyklus: štart / zastavenie / reset
  const cycle = dock.querySelector('.cnc-run');
  if (cycle) {
    const [a, b, r] = cycle.querySelectorAll('button');
    return {
      starts: [button(a, cycle.dataset.running === 'true')],
      stop: button(b),
      reset: r && !off(r) ? () => r.click() : null,
      keepLabel: true,
    };
  }
  // prepínače pohonov: bežiaci pohon má na tom istom mieste tlačidlo Stop
  const all = [...dock.querySelectorAll('.btn-run')];
  if (!all.length) return null;
  const on = all.filter((b) => b.classList.contains('stop'));
  return {
    starts: all.map((b) => button(b, on.includes(b))),
    stop: {
      label: on.length === 1 ? text(on[0]) : stopWord,
      press: () => on.forEach((b) => b.isConnected && b.click()),
    },
  };
}

// → stav pre core/startRunner.js, alebo null, keď panel stroja nie je na stránke
export function readRun(ar) {
  const app = document.querySelector('.machine-app');
  if (!app) return null;
  const pick = (name) => app.querySelector(`[data-dock="${name}"]`);
  const run = pick('run'),
    boot = pick('start'),
    msg = app.querySelector('aside .msg'),
    es = boot?.querySelector('.estop-btn.on');
  const own = ar?.start && {
    keepLabel: true,
    starts: [{ label: ar.label, on: !!ar.running?.(), once: ar.once, press: ar.start }],
    stop: { label: L('Stop', 'Stop'), press: ar.stop },
  };
  const ctl = own || (run && dockButtons(run));
  if (!ctl) return null;
  const kind = /msg-(\w+)/.exec(msg?.className || '')?.[1] || 'idle';
  return {
    reset: null,
    ...ctl,
    renew: ar?.renew || null,
    steps: [...(boot?.querySelectorAll('.start-step') || [])].map((b) => ({
      label: b.querySelector('span')?.textContent || text(b),
      on: b.classList.contains('done'),
      busy: b.hasAttribute('aria-busy'),
      disabled: off(b),
      press: () => b.click(),
    })),
    estop: es ? { press: () => es.click() } : null,
    blocked: !!app.querySelector('[role="dialog"][aria-modal="true"]'),
    danger: kind === 'danger',
    // pokyny pre myš (idle) v AR nepomôžu, ukážu sa len správy o chode a chybách
    msg: kind === 'idle' ? null : { kind, text: msg.textContent.trim() },
  };
}
