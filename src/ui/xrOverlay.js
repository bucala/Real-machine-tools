// Ovládanie počas AR (WebXR dom-overlay): štart a stop stroja, mierka, nápoveda krok za krokom, premiestnenie,
// otočenie a koniec. Štart a stop klikajú na tlačidlá panela (runControl.js, core/startRunner.js).
import { L } from '../core/i18n';
import { createStartRunner } from '../core/startRunner';
import { readRun } from './runControl';

export const scaleName = (k) => `1 : ${Math.round(1 / k)}`;

export function createXrOverlay(scales, getAr = () => null) {
  const root = document.createElement('div');
  root.className = 'xr-ui';
  const el = (tag, cls, text, parent = root) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  let ctl = null,
    timer = 0;
  const top = el('div', 'xr-top');
  const btn = (label, title, on, parent, cls = '') => {
    const b = el('button', cls, label, parent);
    b.type = 'button';
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', () => ctl && on(ctl));
    return b;
  };
  // mierka: tlačidlo vľavo hore, výber sa rozbalí nadol a po voľbe sa znova skryje
  const scaleBox = el('div', 'xr-scale', '', top);
  const openScale = (on) => {
    sizes.hidden = !on;
    scaleBtn.setAttribute('aria-expanded', String(on));
  };
  const scaleBtn = btn(
    L('Mierka', 'Scale'),
    L('Zmeniť mierku stroja', 'Change the machine scale'),
    () => openScale(sizes.hidden),
    scaleBox,
    'xr-scale-btn',
  );
  const sizes = el('div', 'xr-scale-list', '', scaleBox);
  sizes.id = 'xr-scale-list';
  scaleBtn.setAttribute('aria-controls', sizes.id);
  const sb = scales.map((k) => {
    const pick = (c) => {
      c.setScale(k);
      openScale(false);
    };
    return [k, btn(scaleName(k), `${L('Mierka', 'Scale')} ${scaleName(k)}`, pick, sizes)];
  });
  openScale(false);
  root.addEventListener('pointerdown', (e) => !scaleBox.contains(e.target) && openScale(false));
  btn('×', L('Ukončiť AR', 'Exit AR'), (c) => c.end(), top, 'xr-exit');
  const hint = el('div', 'xr-hint', '', top);
  hint.setAttribute('role', 'status');
  const bar = el('div', 'xr-bar');
  // ťuknutie na tlačidlo nesmie zároveň postaviť stroj
  for (const e of [top, bar]) e.addEventListener('beforexrselect', (ev) => ev.preventDefault());
  const here = btn(
    L('Postaviť predo mňa', 'Place in front of me'),
    L('Postaviť stroj bez hľadania podlahy', 'Place the machine without detecting the floor'),
    (c) => c.here(),
    bar,
    'xr-main',
  );
  const tools = el('div', 'xr-row', '', bar);
  btn(
    L('Premiestniť', 'Move'),
    L('Vybrať stroju nové miesto', 'Choose a new place for the machine'),
    (c) => c.move(),
    tools,
  );
  btn('⟲', L('Otočiť doľava', 'Turn left'), (c) => c.turn(15), tools);
  btn('⟳', L('Otočiť doprava', 'Turn right'), (c) => c.turn(-15), tools);
  btn('▲', L('Zdvihnúť o 5 cm', 'Raise by 5 cm'), (c) => c.lift(0.05), tools);
  btn('▼', L('Spustiť o 5 cm', 'Lower by 5 cm'), (c) => c.lift(-0.05), tools);
  // štart a stop: názvy podľa panela stroja, nad nimi stav alebo dôvod, prečo sa stroj nespustil
  const run = el('div', 'xr-run', '', bar),
    note = el('div', 'xr-note', '', run),
    keys = el('div', 'xr-keys', '', run);
  note.setAttribute('role', 'status');
  const read = () => readRun(getAr()),
    runner = createStartRunner(read);
  let starts = [],
    stop = null;
  const failText = () =>
    ({
      blocked: L(
        'Úloha najprv chce potvrdiť kontrolu BOZP. Ukonči AR, potvrď ju v paneli a spusti AR znova.',
        'The exercise first needs the safety check. Exit AR, confirm it in the panel and start AR again.',
      ),
      step: L('Zapnutie stroja sa nedokončilo.', 'The machine start-up did not finish.'),
      start: L('Stroj sa nespustil.', 'The machine did not start.'),
    })[runner.fail];
  const refresh = () => {
    runner.tick(performance.now());
    const p = read();
    keys.hidden = !p;
    note.hidden = true;
    if (!p) return;
    if (starts.length !== p.starts.length || !stop) {
      keys.textContent = '';
      // viac pohonov naraz (kotúč a obrobok) spustí jedno tlačidlo, smer chodu má dve ako panel
      starts = (p.dir ? p.starts : [null]).map((_, i) =>
        btn('', '', () => runner.start(p.dir ? i : null), keys, 'xr-start'),
      );
      stop = btn('', '', () => runner.stop(), keys, 'xr-stop');
      if (p.dir) keys.insertBefore(stop, starts[1]);
      if (!p.dir) starts.length = p.starts.length;
    }
    const label = (b, icon, text) => {
      if (b.dataset.t === text) return;
      b.dataset.t = text;
      b.textContent = '';
      const i = el('i', '', icon, b);
      i.setAttribute('aria-hidden', 'true');
      el('span', '', text, b);
      b.title = text;
      b.setAttribute('aria-label', text);
    };
    const all = p.starts.every((s) => s.on);
    if (p.dir)
      starts.forEach((b, i) => {
        label(b, i ? '▶' : '◀', p.starts[i].label);
        b.disabled = p.starts[i].on || runner.busy;
      });
    else {
      const s = p.starts[0];
      // prepínač pohonu má za chodu v paneli nápis Stop – štart si nechá svoj posledný názov
      if (p.starts.length > 1) label(starts[0], '▶', L('Štart', 'Start'));
      else if (!s.on || p.keepLabel || !starts[0].dataset.t)
        label(starts[0], '▶', s.on && !p.keepLabel ? L('Štart', 'Start') : s.label);
      starts[0].disabled = all || runner.busy;
    }
    label(stop, '■', p.stop.label || L('Stop', 'Stop'));
    const text = runner.busy
      ? runner.step || L('Spúšťam…', 'Starting…')
      : [failText(), p.msg?.text].filter(Boolean).join(' ');
    note.hidden = !text;
    note.textContent = text;
    note.classList.toggle('warn', !runner.busy && (!!runner.fail || ['warn', 'danger'].includes(p.msg?.kind)));
  };
  const loop = setInterval(refresh, 200);
  document.body.appendChild(root);
  const ui = {
    root,
    bind(c) {
      ctl = c;
    },
    show({ phase, scale, slow }) {
      clearTimeout(timer);
      hint.classList.remove('off');
      here.hidden = phase === 'placed' || (phase === 'search' && !slow);
      tools.hidden = run.hidden = phase !== 'placed';
      sb.forEach(([k, b]) => {
        b.classList.toggle('on', k === scale);
        b.setAttribute('aria-pressed', String(k === scale));
      });
      if (phase === 'search')
        hint.textContent = slow
          ? L(
              'Podlahu zatiaľ nevidím. Pomáha viac svetla a vzorovaný povrch (koberec, dlažba). Alebo stroj postav bez hľadania.',
              'I cannot see the floor yet. More light and a patterned surface (carpet, tiles) help. Or place the machine without detection.',
            )
          : L(
              '1. Namier telefón na podlahu a pomaly ním pohybuj do strán.',
              '1. Point the phone at the floor and move it slowly from side to side.',
            );
      else if (phase === 'aim')
        hint.textContent = L(
          '2. Obrys ukazuje, kde bude stroj stáť, šípka jeho prednú stranu. Ťukni na obrazovku a stroj sa postaví.',
          '2. The outline shows where the machine will stand, the arrow its front. Tap the screen to place it.',
        );
      else {
        hint.textContent = L(
          '3. Stroj stojí – zeleným tlačidlom ho spusti a obíď ho. Mierku zmeníš vľavo hore, polohu tlačidlami dole.',
          '3. The machine is in place – start it with the green button and walk around it. Change the scale at the top left, the position with the buttons below.',
        );
        timer = setTimeout(() => hint.classList.add('off'), 7000);
      }
    },
    remove() {
      clearTimeout(timer);
      clearInterval(loop);
      getAr()?.exit?.();
      root.remove();
    },
  };
  ui.show({ phase: 'search', scale: 0, slow: false });
  return ui;
}
