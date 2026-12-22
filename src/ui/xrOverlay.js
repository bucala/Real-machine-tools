// Ovládanie počas AR (WebXR dom-overlay): nápoveda krok za krokom, mierka, premiestnenie, otočenie a koniec.
import { L } from '../core/i18n';

export const scaleName = (k) => `1 : ${Math.round(1 / k)}`;

export function createXrOverlay(scales) {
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
  const hint = el('div', 'xr-hint', '', top);
  hint.setAttribute('role', 'status');
  const btn = (label, title, on, parent, cls = '') => {
    const b = el('button', cls, label, parent);
    b.type = 'button';
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', () => ctl && on(ctl));
    return b;
  };
  btn('×', L('Ukončiť AR', 'Exit AR'), (c) => c.end(), top, 'xr-exit');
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
    'xr-main',
  );
  btn('⟲', L('Otočiť doľava', 'Turn left'), (c) => c.turn(15), tools);
  btn('⟳', L('Otočiť doprava', 'Turn right'), (c) => c.turn(-15), tools);
  btn('▲', L('Zdvihnúť o 5 cm', 'Raise by 5 cm'), (c) => c.lift(0.05), tools);
  btn('▼', L('Spustiť o 5 cm', 'Lower by 5 cm'), (c) => c.lift(-0.05), tools);
  const sizes = el('div', 'xr-row', '', bar);
  el('span', '', L('Mierka', 'Scale'), sizes);
  const sb = scales.map((k) => {
    const b = btn(scaleName(k), `${L('Mierka', 'Scale')} ${scaleName(k)}`, (c) => c.setScale(k), sizes);
    return [k, b];
  });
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
      tools.hidden = phase !== 'placed';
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
          '3. Stroj stojí – obíď ho a pozri si ho zblízka. Tlačidlami dole ho premiestniš, otočíš alebo zmenšíš.',
          '3. The machine is in place – walk around it and look closely. Use the buttons below to move, turn or shrink it.',
        );
        timer = setTimeout(() => hint.classList.add('off'), 7000);
      }
    },
    remove() {
      clearTimeout(timer);
      root.remove();
    },
  };
  ui.show({ phase: 'search', scale: 0, slow: false });
  return ui;
}
