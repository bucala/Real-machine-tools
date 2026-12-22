// Rozloženie pultu HEIDENHAIN iTNC 530 na stroji MAS MCV 1000: obrazovka BF s ôsmimi klávesmi pod displejom a
// šiestimi vpravo, pod ňou klávesnica TE s ovládacou časťou stroja. Rovnaké polohy používa 3D model aj HMI cez celé
// okno. Jednotka = 100 mm, x od stredu pultu, z od obrazovky k obsluhe. Bez three.js.
export const ITNC_CONTROL_LAYOUT = {
  width: 4.0,
  depth: 3.7,
  brand: { x: -0.25, z: 3.52, width: 0.9, height: 0.14 },
  buttons: {
    emergency: { x: -1.7, z: 3.3, r: 0.2 },
    start: { x: 0.68, z: 3.0, r: 0.13 },
    hold: { x: 0.68, z: 3.38, r: 0.13 },
  },
  dials: { feed: { x: 1.12, z: 3.2, r: 0.17 }, rapid: { x: 1.62, z: 3.2, r: 0.17 } },
};
const vertical = Array.from({ length: 6 }, (_, i) => ({ x: 1.79, y: 0.95 + i * 0.38, width: 0.15, height: 0.13 })),
  horizontal = Array.from({ length: 8 }, (_, i) => ({ x: -1.43 + i * 0.39, y: 0.3, width: 0.2, height: 0.12 }));
export const ITNC_MONITOR_LAYOUT = {
  width: 4.0,
  height: 3.35,
  screen: { x: -0.06, y: 1.86, width: 3.2, height: 2.4 },
  keys: [
    ...horizontal,
    ...vertical,
    { x: -1.79, y: 0.3, width: 0.13, height: 0.12 },
    { x: 1.62, y: 0.3, width: 0.13, height: 0.12 },
    { x: -1.82, y: 1.75, width: 0.13, height: 0.2 },
  ],
};

export function itncKeyLayout() {
  const keys = [];
  const key = (x, z, w, d, label = '', mat = 'white', control = null) => keys.push({ x, z, w, d, label, mat, control });
  // abeceda
  ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM,./'].forEach((row, r) =>
    [...row].forEach((label, i) => key(-1.78 + i * 0.222 + (r % 2) * 0.03, 0.26 + r * 0.22, 0.185, 0.17, label)),
  );
  key(-0.85, 1.13, 1.0, 0.15);
  // osi a číslice: oranžový stĺpec osí, čierne číslice
  ['X', 'Y', 'Z', 'IV', 'V'].forEach((t, r) => key(0.74, 0.26 + r * 0.22, 0.2, 0.17, t, 'orange'));
  ['789', '456', '123', '0.±'].forEach((row, r) =>
    [...row].forEach((t, i) => key(1.0 + i * 0.24, 0.26 + r * 0.22, 0.2, 0.17, t, 'dark')),
  );
  ['CE', 'DEL', 'P', 'I'].forEach((t, r) => key(1.74, 0.26 + r * 0.22, 0.2, 0.17, t, 'orange'));
  ['NO', 'ENT', 'END'].forEach((t, i) => key(1.02 + i * 0.32, 1.16, 0.28, 0.17, t, 'orange'));
  // správa programov, prevádzkové režimy, dráhové funkcie a cykly
  ['PGM', 'CALC'].forEach((t, r) => key(-1.76, 1.46 + r * 0.24, 0.22, 0.19, t));
  ['ERR', 'HELP'].forEach((t, r) => key(-1.76, 1.98 + r * 0.24, 0.22, 0.19, t));
  const bank = (x, z, rows) =>
    rows.forEach((row, r) => row.forEach((t, i) => key(x + i * 0.25, z + r * 0.24, 0.22, 0.19, t)));
  bank(-1.36, 1.46, [
    ['MAN', 'EL', 'MDI'],
    ['SBL', 'RUN', 'EDIT'],
  ]);
  bank(-0.46, 1.46, [
    ['APPR', 'FK', 'CHF', 'L'],
    ['CR', 'RND', 'CT', 'CC'],
  ]);
  bank(-1.36, 1.98, [
    ['TCH', 'CYCL', 'CALL'],
    ['LBL', 'SET', 'STOP'],
  ]);
  bank(-0.46, 1.98, [
    ['TOOL', 'DEF', 'CALL', 'PGM'],
    ['SPEC', 'FCT', 'TILT', 'C'],
  ]);
  // šípky a GOTO
  key(1.24, 1.6, 0.24, 0.2, '↑', 'dark');
  key(0.96, 1.84, 0.24, 0.2, '←', 'dark');
  key(1.24, 1.84, 0.24, 0.2, 'GO', 'orange');
  key(1.52, 1.84, 0.24, 0.2, '→', 'dark');
  key(1.24, 2.08, 0.24, 0.2, '↓', 'dark');
  // ovládacia časť stroja: funkcie simulátora majú vlastné klávesy, ostatné sú osové smery
  const row = [
    ['RES', 'reset'],
    ['LAMP', 'light'],
    ['SBL', 'single'],
    ['M8', 'coolant'],
  ];
  row.forEach(([t, control], i) => key(-1.24 + i * 0.29, 2.72, 0.25, 0.22, t, 'white', control));
  ['F−', 'F+'].forEach((t, i) => key(-0.08 + i * 0.29, 2.72, 0.25, 0.22, t));
  ['X−', 'X+', 'Y−', 'Y+', 'Z−', 'Z+'].forEach((t, i) => key(-1.24 + i * 0.29, 2.99, 0.25, 0.22, t));
  ['A−', 'A+', 'C−', 'C+', 'CHIP', 'ATC'].forEach((t, i) => key(-1.24 + i * 0.29, 3.26, 0.25, 0.22, t));
  return keys;
}
