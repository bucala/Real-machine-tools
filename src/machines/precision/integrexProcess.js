// Multifunkčný sústružnícko-frézovací stroj MAZAK INTEGREX e-500H-S 3000U – výučbový model procesu.
// Súradnice stroja (mm): Zm pozdĺž lôžka od čela skľučovadla hlavného vretena (SP1) k druhému vretenu (SP2),
// X = radiálna (zvislá) poloha špičky nástroja nad osou vretien, Y = vodorovne naprieč (+ k obsluhe),
// B = natočenie frézovacej hlavy (0° nástroj smeruje k SP1, 90° nadol, 180° k SP2), C = uhol vretena,
// W = poloha čela skľučovadla SP2 (Zm). Program (zjednodušený EIA/ISO kód): X sa zadáva v priemere,
// Z k obrobku v hlavnom vretene (G54, nula na čele A), v druhom vretene zrkadlovo (G55, nula na čele B).
// Obrobok: valcové pole polomerov R(θ, s) – sústruženie, frézovanie drážky a priečne diery, axiálne diery
// ako prvky. Korekcie opotrebenia, priehyb obrobku, zaťaženie vretien a drsnosť sú orientačné.
import { clamp } from '../../core/util';

export const INTEGREX = {
  name: 'MAZAK INTEGREX e-500H-S 3000U',
  swing: 820, // mm – max. oblet
  maxD: 820, // mm – max. obrábaný priemer
  maxLen: 3048, // mm – max. obrábaná dĺžka (3000U)
  X: [-120, 750], // mm – rozsah polohy špičky (zdvih 870 mm)
  Y: [-250, 250], // mm – zdvih 500 mm
  Z: [-150, 2972], // mm – zdvih 3 122 mm
  W: [650, 3113], // mm – zdvih druhého vretena 2 463 mm
  B: [-30, 210], // ° – rozsah 240°, min. delenie 0,0001°
  spindle: { max: 3300, kW: 30 }, // hlavné aj druhé vreteno, skľučovadlo 15"
  mill: { max: 10000, kW: 37 }, // frézovacie vreteno (zabudovaný motor)
  atc: 40, // miest v zásobníku nástrojov (štandard)
  chuck: { r: 190, jaw: 70 }, // skľučovadlo 15" (Ø381) a dĺžka čeľustí
  rapid: 40000, // mm/min
  rapidW: 30000,
  head: { nose: 250, r: 88, body: 105 }, // nos frézovacej hlavy po os B a polomer jej tela
  tool: { maxLen: 500, maxD: 130 }, // najväčší nástroj v zásobníku
  toolChange: 7, // s – výmena nástroja vrátane presunu hlavy
};

export const MATERIAL = { sk: 'Oceľ C45 (12 050)', en: 'Steel C45', kc: 1700, mc: 0.25, E: 210000 };

// ---------- deterministický náhodný generátor ----------
const rng = (seed = 7) => {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1e9) / 1e9 - 0.5;
  };
};

// ---------- obrobky ----------
// s = súradnica pozdĺž osi obrobku od hotového čela A (0) k čelu B; polotovar má prídavok 5 mm na každom čele
export const BLANKS = {
  hriadel: {
    sk: 'Hriadeľ s prírubou – polotovar Ø170 × 810',
    en: 'Flanged shaft – blank Ø170 × 810',
    d: 170,
    s0: -5,
    s1: 805,
    len: 800, // hotová dĺžka
  },
  cap: {
    sk: 'Čap – polotovar Ø80 × 165',
    en: 'Pin – blank Ø80 × 165',
    d: 80,
    s0: -5,
    s1: 160,
    len: 150,
  },
  priruba: {
    sk: 'Predsústružený hriadeľ s prírubou Ø165',
    en: 'Pre-turned shaft with a Ø165 flange',
    d: 165,
    s0: 0,
    s1: 800,
    len: 800,
    prof: [
      [0, 110, 90],
      [110, 360, 100],
      [440.1, 800, 100],
    ],
  },
};

// nástroje v zásobníku (T, typ, rozmery); len = od nosa vretena po špičku, ext = vyloženie pred držiakom,
// slim = polomer štíhleho predĺženia za skrutkovicou dĺžky flute; err = skutočná odchýlka britu (neznáma obsluhe), wx/wz = korekcie opotrebenia
const defaultTools = () =>
  [
    {
      t: 1,
      kind: 'turn',
      sk: 'Hrubovací nôž CNMG 120412',
      en: 'Roughing tool CNMG 120412',
      re: 1.2,
      len: 250,
      ext: 192, // dlhší držiak: pri konci čapu ostáva nad čeľusťami skľučovadla
      err: { dx: 0.006, dz: 0.004 },
    },
    {
      t: 2,
      kind: 'turn',
      sk: 'Dokončovací nôž VNMG 160408',
      en: 'Finishing tool VNMG 160408',
      re: 0.8,
      len: 250,
      ext: 192, // dlhší držiak: pri konci čapu ostáva nad čeľusťami skľučovadla
      err: { dx: 0.03, dz: 0.012 }, // opotrebovaná doštička – priemery vychádzajú väčšie
    },
    {
      t: 5,
      kind: 'mill',
      sk: 'Drážkovacia fréza Ø32',
      en: 'Slot mill Ø32',
      d: 32,
      len: 170,
      ext: 95,
      err: { dd: -0.012 },
    },
    { t: 6, kind: 'drill', sk: 'Vrták Ø16', en: 'Drill Ø16', d: 16, len: 210, ext: 135, err: { dd: 0.01 } },
    // príruba sa vŕta popri čape dlhom 360 mm: štíhly predĺžený držiak Ø36, inak by hlava narazila do hriadeľa
    {
      t: 7,
      kind: 'drill',
      sk: 'Vrták Ø18 v predĺženom držiaku Ø36',
      en: 'Drill Ø18 in an extended Ø36 holder',
      d: 18,
      len: 500,
      ext: 452,
      slim: 18,
      flute: 130,
      err: { dd: 0.012 },
    },
    {
      t: 8,
      kind: 'drill',
      sk: 'Vrták Ø18 v krátkom držiaku',
      en: 'Drill Ø18 in a short holder',
      d: 18,
      len: 230,
      ext: 150,
      err: { dd: 0.012 },
    },
  ].map((t) => ({ ...t, wx: 0, wz: 0, used: 0 }));

// ---------- výkres hriadeľa (kontrolované znaky) ----------
// seg: úsek s (mm), nom Ø a tolerancia (hi/lo), ra = max. drsnosť
const DRAWING = {
  hriadel: [
    { id: 'd90', sk: 'Čap A Ø90 h6', en: 'Journal A Ø90 h6', seg: [12, 100], nom: 90, hi: 0, lo: -0.022, ra: 0.8 },
    { id: 'd120', sk: 'Ø120 h7', en: 'Ø120 h7', seg: [115, 140], nom: 120, hi: 0, lo: -0.035, ra: 1.6 },
    { id: 'd165', sk: 'Príruba Ø165', en: 'Flange Ø165', seg: [365, 435], nom: 165, hi: 0.1, lo: -0.1, ra: 3.2 },
    { id: 'd100', sk: 'Čap B Ø100 h6', en: 'Journal B Ø100 h6', seg: [470, 680], nom: 100, hi: 0, lo: -0.022, ra: 0.8 },
  ],
  cap: [{ id: 'd60', sk: 'Čap Ø60 h7', en: 'Pin Ø60 h7', seg: [5, 75], nom: 60, hi: 0, lo: -0.03, ra: 1.6 }],
};

// ---------- program (generovaný G-kód s prechodmi) ----------
const n3 = (v) => (Math.round(v * 1000) / 1000).toFixed(3).replace(/0+$/, '');
// hrubovanie stupňovitého profilu od voľného čela: segs = [[Ø, zKoniec]] s rastúcim Ø k skľučovadlu.
// Priemery prechodov: krok 2·ap, pričom každý úsek dostane presne prechod na svoj Ø + prídavok.
function roughPasses(out, blankD, segs, ap, allow, f) {
  const targets = segs.map(([sd]) => sd + allow).sort((a, b) => b - a);
  const ds = [];
  let d = blankD;
  for (const t of targets) {
    while (d - 2 * ap > t + 1e-6) ds.push((d -= 2 * ap));
    if (t < d - 1e-6) ds.push((d = t));
  }
  for (const D of ds) {
    const need = segs.filter(([sd]) => sd + allow <= D + 1e-6);
    if (!need.length) continue;
    const zEnd = need[need.length - 1][1];
    out.push(`G0 X${n3(D + 6)} Z2.`, `G0 X${n3(D)}`, `G1 Z${n3(zEnd)} F${f}`, `G1 X${n3(D + 4)}`, `G0 Z2.`);
  }
}

function progShaft() {
  const L = [];
  const p = (...a) => L.push(...a);
  p(
    '%',
    'O1000 (HRIADEL S PRIRUBOU C45 - INTEGREX E-500H-S)',
    '(POLOTOVAR D170 X 810 - HOTOVA DLZKA 800)',
    '(OP10 - HLAVNE VRETENO SP1)',
    'G28',
    'M901 G54 M202',
    'G18 G40 G80 G95',
    'M68',
    'T01 M6 (HRUBOVACI NOZ CNMG 120412)',
    'G0 B90.',
    'G50 S1800',
    'G96 S220 M3',
    'M8',
    'G0 X176. Z2.5',
    'G1 X-1.6 F0.25',
    'G0 Z5.',
    'G0 X176.',
    'G0 Z0.',
    'G1 X-1.6 F0.2',
    'G0 Z2.',
  );
  roughPasses(
    L,
    170,
    [
      [90, -110],
      [120, -360],
      [165, -440],
    ],
    4,
    1,
    0.35,
  );
  p(
    'G0 X200. Z50.',
    'T02 M6 (DOKONCOVACI NOZ VNMG 160408)',
    'G0 B90.',
    'G96 S260 M3',
    'G0 X84. Z2.',
    'G1 X85.989 Z0. F0.12',
    'G1 X89.989 Z-2.',
    'G1 Z-110.',
    'G1 X115.983',
    'G1 X119.983 Z-112.',
    'G1 Z-360.',
    'G1 X164.',
    'G1 X165. Z-360.5',
    'G1 Z-440.',
    'G1 X174.',
    'G0 X200. Z50.',
    'M9',
    'M5',
    '(DRAZKA PRE PERO 32 X 11 - FREZOVANIE S OSOU C)',
    'M200',
    'T05 M6 (DRAZKOVACIA FREZA D32)',
    'G0 B90.',
    'G0 C0.',
    'G94',
    'M203 S1200',
    'M8',
    'G0 X130. Y0. Z-166.',
  );
  [114, 108, 102, 98].forEach((x, i) =>
    p(`G1 X${x}. F80`, `G1 Z${i % 2 ? -166 : -294}. F240`, ...(i === 3 ? [`G1 Z${i % 2 ? -294 : -166}.`] : [])),
  );
  p(
    'G0 X130.',
    'G0 X200. Z50.',
    'M205',
    '(PRIECNA DIERA D16 V CAPE A)',
    'T06 M6 (VRTAK D16)',
    'G0 B90.',
    'G0 C90.',
    'M203 S1000',
    'G0 X110. Z-60.',
    'G87 Z-60. C90. X-100. R96. Q15. F150',
    'G80',
    'G0 X300.',
    'M205',
    'M9',
    'M202',
    '(PRENOS OBROBKU DO DRUHEHO VRETENA SP2)',
    'G0 X700.',
    'G0 W900.',
    'G1 W805.5 F1000',
    'M168',
    'M69',
    'G0 W2100.',
    '(OP20 - DRUHE VRETENO SP2, NULA NA CELE B)',
    'M902 G55',
    'T01 M6 (HRUBOVACI NOZ CNMG 120412)',
    'G0 B90.',
    'G95',
    'G50 S1800',
    'G96 S220 M3',
    'M8',
    'G0 X176. Z2.5',
    'G1 X-1.6 F0.25',
    'G0 Z5.',
    'G0 X176.',
    'G0 Z0.',
    'G1 X-1.6 F0.2',
    'G0 Z2.',
  );
  roughPasses(L, 170, [[100, -360]], 4, 1, 0.35);
  p(
    'G0 X200. Z50.',
    'T02 M6 (DOKONCOVACI NOZ VNMG 160408)',
    'G0 B90.',
    'G96 S260 M3',
    'G0 X94. Z2.',
    'G1 X95.989 Z0. F0.12',
    'G1 X99.989 Z-2.',
    'G1 Z-360.',
    'G1 X174.',
    'G0 X200. Z50.',
    'M9',
    'M5',
    '(PRIECNA DIERA D16 V CAPE B)',
    'M200',
    'T06 M6 (VRTAK D16)',
    'G0 B90.',
    'G0 C0.',
    'G94',
    'M203 S1000',
    'M8',
    'G0 X120. Z-100.',
    'G87 Z-100. C0. X-110. R106. Q15. F150',
    'G80',
    'G0 X300.',
    'M205',
    '(8 DIER D18 V PRIRUBE NA ROZTECI D145)',
    'T07 M6 (VRTAK D18)',
    'G0 B180.',
    'M203 S900',
    'G0 X145. Z5.',
  );
  for (let i = 0; i < 8; i++) p(i ? `C${i * 45}.` : 'G83 X145. C0. Z-445. R-357. Q20. F140');
  p('G80', 'G0 Z5.', 'G0 X700.', 'M205', 'M9', 'M202', 'G0 B90.', 'M30', '%');
  return L.join('\n');
}

function progPin() {
  const L = [
    '%',
    'O2000 (CAP D60 H7 X 150 - LEN HLAVNE VRETENO)',
    'G28',
    'M901 G54 M202',
    'G18 G40 G80 G95',
    'M68',
    'T01 M6 (HRUBOVACI NOZ)',
    'G0 B90.',
    'G50 S2500',
    'G96 S220 M3',
    'M8',
    'G0 X86. Z2.5',
    'G1 X-1.6 F0.25',
    'G0 Z5.',
    'G0 X86.',
    'G0 Z0.',
    'G1 X-1.6 F0.2',
    'G0 Z2.',
  ];
  roughPasses(L, 80, [[60, -80]], 4, 1, 0.3);
  L.push(
    'G0 X150. Z50.',
    'T02 M6 (DOKONCOVACI NOZ)',
    'G0 B90.',
    'G96 S260 M3',
    'G0 X54. Z2.',
    'G1 X55.985 Z0. F0.12',
    'G1 X59.985 Z-2.',
    'G1 Z-80.',
    'G1 X84.',
    'G0 X150. Z50.',
    'M9',
    'M5',
    'M30',
    '%',
  );
  return L.join('\n');
}

// ukážka kolízie: krátky držiak ide popri čape Ø120 k prírube a hlava narazí do čela hriadeľa
function progCrash() {
  return [
    '%',
    'O3000 (UKAZKA KOLIZIE - KRATKY DRZIAK VRTAKA)',
    '(HRIADEL JE UZ OSUSTRUZENY, VRTA SA 8 DIER D18 V PRIRUBE)',
    '(OPRAVA: T08 NAHRAD NASTROJOM T07 S PREDLZENYM DRZIAKOM)',
    'G28',
    'M901 G54 M202',
    'G18 G40 G80 G95',
    'M68',
    'M200',
    'T08 M6 (VRTAK D18 V KRATKOM DRZIAKU)',
    'G0 B0.',
    'G94',
    'M203 S900',
    'M8',
    'G0 X145. Z5.',
    'G1 Z-355. F9000 (VRTAK IDE POPRI CAPE, DRZIAK NARAZI)',
    'G83 X145. C0. Z-445. R-357. Q20. F140',
    ...Array.from({ length: 7 }, (_, i) => `C${(i + 1) * 45}.`),
    'G80',
    'G0 Z5.',
    'G0 X700.',
    'M205',
    'M9',
    'M202',
    'G0 B90.',
    'M30',
    '%',
  ].join('\n');
}

export const PROGRAMS = () => [
  {
    id: 'hriadel',
    sk: 'O1000 Hriadeľ s prírubou (OP10 + OP20)',
    en: 'O1000 Flanged shaft (OP10 + OP20)',
    blank: 'hriadel',
    text: progShaft,
  },
  { id: 'cap', sk: 'O2000 Čap Ø60 h7', en: 'O2000 Pin Ø60 h7', blank: 'cap', text: progPin },
  {
    id: 'kolizia',
    sk: 'O3000 Ukážka kolízie: krátky držiak vrtáka',
    en: 'O3000 Collision demo: drill holder too short',
    blank: 'priruba',
    text: progCrash,
  },
];

// ---------- rozbor programu ----------
const WORD = /([A-Z])\s*([+-]?(?:\d+\.?\d*|\.\d+))/g;
export function parseProgram(text) {
  const blocks = [],
    errors = [];
  String(text || '')
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const comment = (raw.match(/\(([^)]*)\)/) || [])[1] || '';
      let s = raw
        .replace(/\([^)]*\)/g, ' ')
        .replace(/;.*$/, '')
        .toUpperCase()
        .trim();
      if (!s || s === '%' || /^O\d+/.test(s)) {
        if (comment || /^O\d+/.test(s)) blocks.push({ line: i, G: [], M: [], w: {}, comment, raw });
        return;
      }
      const b = { line: i, G: [], M: [], w: {}, comment, raw };
      let m,
        used = 0;
      WORD.lastIndex = 0;
      while ((m = WORD.exec(s))) {
        used += m[0].replace(/\s/g, '').length;
        const k = m[1],
          v = parseFloat(m[2]);
        if (k === 'G') b.G.push(v);
        else if (k === 'M') b.M.push(v);
        else if (k === 'N') b.n = v;
        else b.w[k] = v;
      }
      if (used !== s.replace(/\s/g, '').length)
        errors.push({
          line: i,
          sk: `Neznámy znak v bloku: ${raw.trim()}`,
          en: `Unknown character in block: ${raw.trim()}`,
        });
      blocks.push(b);
    });
  return { blocks, errors };
}

// ---------- pomocné ----------
const TAU = Math.PI * 2;
const rad = (d) => (d * Math.PI) / 180;
const toolDir = (b) => [-Math.cos(rad(b)), -Math.sin(rad(b))]; // (Zm, X) smer osi nástroja k špičke
const kcOf = (f) => MATERIAL.kc * Math.pow(Math.max(0.02, f), -MATERIAL.mc);

// alarmy, pri ktorých sa stroj naozaj niečoho dotkol
export const CRASHES = ['rapid', 'chuck1', 'chuck2', 'headpart', 'headchuck', 'wcrash'];

// ---------- proces ----------
export function createIntegrex({ seed = 7, NT = 96, ds = 0.1 } = {}) {
  const noise = rng(seed);
  const S = {
    phase: 'idle', // idle | run | hold | stop | done
    alarm: null,
    door: false, // dvere otvorené
    power: false,
    homed: true,
    pos: { x: 350, y: 0, z: 1200, b: 90, w: 2800 }, // poloha špičky a os W
    tool: null, // aktívny nástroj (objekt)
    tools: defaultTools(),
    sp: [
      { rpm: 0, dir: 0, c: 0, clamped: true, cmode: false },
      { rpm: 0, dir: 0, c: 0, clamped: false, cmode: false },
    ],
    mill: { rpm: 0, on: false },
    coolant: false,
    sel: 0, // vybrané vreteno pre program (0 = SP1, 1 = SP2)
    part: null,
    holder: 0, // ktoré vreteno drží obrobok (0, 1, 2 = obe, -1 = žiadne)
    block: -1,
    prog: null,
    time: 0,
    load: { sp: 0, mill: 0 },
    transfer: false,
    log: [],
    cutting: false,
  };

  // ---- obrobok ----
  const newPart = (kind = 'hriadel') => {
    const B = BLANKS[kind];
    const ns = Math.round((B.s1 - B.s0) / ds) + 1;
    const R = new Float32Array(ns * NT).fill(B.d / 2),
      rmax = new Float32Array(ns).fill(B.d / 2);
    // predsústružený tvar: úseky [od, do, Ø]; mimo nich ostáva plný priemer (príruba)
    for (const [a, b, d] of B.prof || []) {
      const j0 = Math.max(0, Math.round((a - B.s0) / ds)),
        j1 = Math.min(ns, Math.round((b - B.s0) / ds) + (b === B.s1 ? 1 : 0));
      rmax.fill(d / 2, j0, j1);
      R.fill(d / 2, j0 * NT, j1 * NT);
    }
    S.part = {
      kind,
      blank: B,
      ns,
      NT,
      ds,
      R,
      rmax,
      raF: new Float32Array(ns), // posuv posledného dokončovacieho rezu
      raR: new Float32Array(ns), // polomer špičky
      faceA: B.s0,
      faceB: B.s1,
      z0: B.s1, // Zm polohy s = 0 (čelo B leží na čele skľučovadla SP1)
      holes: [],
      slots: [],
      dirty: [0, ns - 1],
      rev: 1,
    };
    S.holder = 0;
    S.sp[0].clamped = true;
    S.sp[1].clamped = false;
    S.sp.forEach((p) => ((p.c = 0), (p.rpm = 0), (p.dir = 0)));
    S.transfer = false;
    S.tools.forEach((t) => (t.used = 0));
  };
  const col = (s) => Math.round((s - S.part.blank.s0) / S.part.ds);
  const sOf = (j) => S.part.blank.s0 + j * S.part.ds;
  const sAt = (zm) => S.part.z0 - zm;
  const recomputeMax = (j0, j1) => {
    const P = S.part;
    for (let j = Math.max(0, j0); j <= Math.min(P.ns - 1, j1); j++) {
      let m = 0;
      for (let k = 0; k < NT; k++) m = Math.max(m, P.R[j * NT + k]);
      P.rmax[j] = m;
    }
  };
  const markDirty = (j0, j1) => {
    const P = S.part;
    P.dirty = P.dirty ? [Math.min(P.dirty[0], j0), Math.max(P.dirty[1], j1)] : [j0, j1];
    P.rev++;
  };

  // ---- priehyb obrobku (konzola z upínača alebo upnutie na oboch koncoch) ----
  const deflection = (s, F) => {
    const P = S.part;
    const E = MATERIAL.E;
    const I = (j) => (Math.PI * Math.pow(2 * Math.max(5, P.rmax[j]), 4)) / 64;
    if (S.holder === 2) {
      // upnutie v oboch vretenách: votknutý nosník – zjednodušene stredná tuhosť
      const a = s - P.faceA,
        b = P.faceB - s,
        Ls = P.faceB - P.faceA;
      let Im = 0;
      for (let j = 0; j < P.ns; j++) Im += I(j);
      Im /= P.ns;
      return (F * a * a * a * b * b * b) / (3 * E * Im * Ls * Ls * Ls);
    }
    // konzola: SP1 drží čelo B (s veľké), SP2 drží čelo A (s malé)
    const clampS = S.holder === 0 ? P.faceB - INTEGREX.chuck.jaw : P.faceA + INTEGREX.chuck.jaw;
    const a = Math.abs(clampS - s);
    let sum = 0;
    const n = Math.max(4, Math.round(a / 5));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * a,
        sx = S.holder === 0 ? clampS - x : clampS + x;
      sum += ((a - x) * (a - x)) / (E * I(clamp(col(sx), 0, P.ns - 1)));
    }
    return F * sum * (a / n);
  };

  // ---- alarm ----
  const alarm = (code) => {
    if (S.alarm) return;
    S.alarm = code;
    if (CRASHES.includes(code)) S.crash = { ...S.pos, code, at: S.crashAt || null, n: (S.crash?.n || 0) + 1 };
    S.phase = S.phase === 'idle' || S.phase === 'done' ? S.phase : 'hold';
    S.sp.forEach((p) => (p.rpm = 0));
    S.mill.rpm = 0;
    S.cutting = false;
  };

  // ---- zóny skľučovadiel ----
  const chuckHit = (zm, r) => {
    const C = INTEGREX.chuck;
    if (Math.abs(r) < C.r + 8 && zm < C.jaw + 2 && zm > -400) return 'sp1';
    const w = S.pos.w;
    if (Math.abs(r) < C.r + 8 && zm > w - C.jaw - 2 && zm < w + 400) return 'sp2';
    return null;
  };

  // ---- držiak, nos hlavy a telo hlavy proti obrobku a skľučovadlám ----
  // valce okolo osi nástroja [od, do, polomer] meraných od špičky
  const bodies = (T) => {
    const H = INTEGREX.head,
      ext = T.ext ?? T.len - 60;
    return [
      ...(T.slim ? [[T.flute || 60, ext, T.slim]] : []),
      [ext, T.len, 50],
      [T.len, T.len + H.nose - H.body, H.r],
      [T.len + H.nose - H.body, T.len + H.nose + H.body, H.body],
    ];
  };
  const headHit = (p, T) => {
    const P = S.part,
      cb = Math.cos(rad(p.b)),
      sb = Math.sin(rad(p.b)),
      C = INTEGREX.chuck;
    const over = Math.max(P && S.holder >= 0 ? P.blank.d / 2 : 0, C.r + 8);
    for (const [a0, a1, rc] of bodies(T)) {
      // najnižší bod valca nad osou vretien: vysoko nad skľučovadlom sa nemá čoho dotknúť
      if (p.x + Math.min(a0 * sb, a1 * sb) - rc * Math.abs(cb) > over) continue;
      const n = Math.max(1, Math.ceil((a1 - a0) / 12));
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n,
          zc = p.z + a * cb,
          xc = p.x + a * sb;
        for (let k = 0; k < 8; k++) {
          const e = rc * Math.cos((k * Math.PI) / 4),
            y = p.y + rc * Math.sin((k * Math.PI) / 4),
            zm = zc - e * sb,
            x = xc + e * cb,
            rr = Math.hypot(x, y);
          if (rr < C.r + 8 && ((zm < C.jaw && zm > -400) || (zm > S.pos.w - C.jaw && zm < S.pos.w + 400))) {
            S.crashAt = [zm, x, y];
            return 'headchuck';
          }
          if (!P || S.holder < 0) continue;
          const s = P.z0 - zm;
          if (s < P.faceA || s > P.faceB) continue;
          if (rr < P.rmax[clamp(col(s), 0, P.ns - 1)] - 0.05) {
            S.crashAt = [zm, x, y];
            return 'headpart';
          }
        }
      }
    }
    return null;
  };

  // ---- rez v jednom bode dráhy ----
  const cosK = new Float64Array(NT),
    sinK = new Float64Array(NT);
  const holdingSpindle = () => (S.holder === 1 ? S.sp[1] : S.sp[0]);
  // taper = [začiatok úseku s, dr/ds]: na kuželi a zrazení dostane každý rez polomer presne podľa dráhy
  const cutAt = (p, rapid, feedPerRev, feedMin, taper = null) => {
    const P = S.part,
      T = S.tool;
    if (!P || !T) return 0;
    const rT = Math.hypot(p.x, p.y);
    const s = sAt(p.z);
    const j = col(s);
    const sp = holdingSpindle();
    const cdeg = sp.c;
    // rýchla kontrola: nástroj mimo obrobku
    const near = (jj) => jj >= 0 && jj < P.ns;
    if (T.kind === 'turn') {
      if (S.holder < 0) return 0;
      const freeLow = S.holder === 0; // voľné čelo je na strane malého s
      const Lc = 15;
      const j0 = freeLow ? col(s - Lc) : j,
        j1 = freeLow ? j : col(s + Lc);
      let maxR = 0;
      for (let jj = Math.max(0, j0); jj <= Math.min(P.ns - 1, j1); jj++) maxR = Math.max(maxR, P.rmax[jj]);
      const rTool = Math.max(0, p.x);
      // čelo: nôž prešiel stredom pred aktuálnym čelom
      if (rTool < 0.8 && !rapid && sp.rpm && !sp.cmode) {
        const sf = s + (T.err.dz + T.wz) * (freeLow ? -1 : 1);
        if (freeLow && sf > P.faceA && sf < P.faceB) {
          P.faceA = sf;
          for (let jj = 0; jj < P.ns && sOf(jj) < sf - 1e-6; jj++) P.R.fill(0, jj * NT, jj * NT + NT);
          recomputeMax(0, col(sf));
          markDirty(0, col(sf) + 1);
        } else if (!freeLow && sf < P.faceB && sf > P.faceA) {
          P.faceB = sf;
          for (let jj = P.ns - 1; jj >= 0 && sOf(jj) > sf + 1e-6; jj--) P.R.fill(0, jj * NT, jj * NT + NT);
          recomputeMax(col(sf), P.ns - 1);
          markDirty(col(sf) - 1, P.ns - 1);
        }
      }
      if (maxR <= rTool + (rapid ? 0.05 : 1e-4)) return 0;
      if (rapid) return (alarm('rapid'), 0);
      if (!sp.rpm || sp.cmode) return (alarm('turnstop'), 0);
      // skutočný polomer: program + odchýlka britu + korekcia + priehyb
      const ap = clamp(P.rmax[clamp(j, 0, P.ns - 1)] - rTool, 0, 12);
      const Fc = kcOf(feedPerRev) * Math.max(0.05, ap) * feedPerRev;
      const vc = (Math.PI * 2 * Math.max(rTool, 1) * sp.rpm) / 1000;
      S.load.sp = Math.max(S.load.sp, (Fc * vc) / 60000 / INTEGREX.spindle.kW);
      const defl = deflection(clamp(s, P.faceA, P.faceB), 0.45 * Fc);
      const r = Math.max(0, rTool + (T.err.dx + T.wx) / 2 + defl + noise() * 0.002);
      for (let jj = Math.max(0, j0); jj <= Math.min(P.ns - 1, j1); jj++) {
        const sj = sOf(jj),
          rj =
            taper && ((sj - taper[0]) * (sj - s) <= 0 || Math.abs(sj - s) <= P.ds)
              ? Math.max(0, r + taper[1] * (sj - s))
              : r;
        if (P.rmax[jj] <= rj) continue;
        const o = jj * NT;
        for (let k = 0; k < NT; k++) if (P.R[o + k] > rj) P.R[o + k] = rj;
        P.rmax[jj] = rj;
        if (Math.abs(jj - j) * P.ds <= 2) {
          P.raF[jj] = feedPerRev;
          P.raR[jj] = T.re;
        }
      }
      markDirty(j0 - 1, j1 + 1);
      T.used += 1;
      // pomalé opotrebenie britu (µm na meter rezu)
      T.err.dx += 0.0000004;
      return ap;
    }
    // ---- fréza a vrták (os nástroja podľa B) ----
    const d = T.d + (T.err.dd || 0);
    const axial = Math.abs(Math.sin(rad(S.pos.b))) < 0.5;
    if (axial) {
      // axiálne vŕtanie do čela
      const rho = rT,
        phiW = Math.atan2(p.y, p.x);
      if (!near(j)) return 0;
      const inMat = P.rmax[j] > rho - d / 2 + 0.2 && s >= P.faceA - 0.01 && s <= P.faceB + 0.01;
      const toward = Math.cos(rad(S.pos.b)) > 0 ? -1 : 1; // B0: k SP1 (s rastie), B180: k SP2 (s klesá)
      const theta = (((phiW - rad(cdeg)) % TAU) + TAU) % TAU;
      let h = P.holes.find(
        (q) =>
          !q.radial &&
          q.dir === toward &&
          Math.abs(q.rho - rho) < 0.6 &&
          Math.abs(Math.sin((q.theta - theta) / 2)) < 0.01,
      );
      if (!inMat) {
        if (h && (toward === -1 ? s > h.s1 : s < h.s0)) h.exited = true;
        return 0;
      }
      // v už vyvŕtanej diere (tolerancia na krok vzorkovania dráhy)
      if (h && s >= h.s0 - 1.2 && s <= h.s1 + 1.2) {
        if (!rapid && S.mill.on) {
          h.s0 = Math.min(h.s0, s);
          h.s1 = Math.max(h.s1, s);
        }
        return 0;
      }
      if (rapid) return (alarm('rapid'), 0);
      if (!S.mill.on) return (alarm('toolstop'), 0);
      if (sp.rpm && rho > 1) return (alarm('cmode'), 0);
      if (!h) {
        h = { rho, theta, d, dir: toward, s0: s, s1: s, exited: false };
        P.holes.push(h);
      }
      h.s0 = Math.min(h.s0, s);
      h.s1 = Math.max(h.s1, s);
      const vf = feedMin;
      const Fc = kcOf(vf / Math.max(1, S.mill.rpm)) * (d / 2) * (vf / Math.max(1, S.mill.rpm));
      S.load.mill = Math.max(S.load.mill, (Fc * Math.PI * d * S.mill.rpm) / 1000 / 60000 / INTEGREX.mill.kW);
      P.rev++;
      return d / 2;
    }
    // radiálne: fréza alebo vrták zhora – rezanie valcového poľa
    const w0 = d / 2;
    const j0 = col(s - w0),
      j1 = col(s + w0);
    const cosB = Math.sin(rad(S.pos.b)); // 1 pri B90 (nástroj nadol)
    const xr = p.x,
      yr = p.y;
    let removed = 0;
    const firstHit = () => {
      for (let jj = Math.max(0, j0); jj <= Math.min(P.ns - 1, j1); jj++) if (P.rmax[jj] > xr) return true;
      return false;
    };
    if (!firstHit() || cosB < 0.5) return 0;
    let any = false;
    for (let k = 0; k < NT; k++) {
      const phi = (k / NT) * TAU + rad(cdeg); // svetový uhol bunky (0 = hore, + k obsluhe)
      cosK[k] = Math.cos(phi);
      sinK[k] = Math.sin(phi);
    }
    for (let jj = Math.max(0, j0); jj <= Math.min(P.ns - 1, j1); jj++) {
      const dz = sOf(jj) - s;
      const w = Math.sqrt(Math.max(0, w0 * w0 - dz * dz));
      if (w <= 0) continue;
      const o = jj * NT;
      for (let k = 0; k < NT; k++) {
        const c = cosK[k],
          sn = sinK[k];
        const Rc = P.R[o + k];
        // interval polomeru na lúči v oblasti nástroja: r·cosφ > xr a |r·sinφ − y| < w
        let lo = 0,
          hi = Rc;
        if (c > 1e-6) lo = Math.max(lo, xr / c);
        else if (xr >= 0) continue;
        else if (c < -1e-6) hi = Math.min(hi, xr / c);
        if (Math.abs(sn) > 1e-6) {
          const a = (yr - w) / sn,
            b = (yr + w) / sn;
          lo = Math.max(lo, Math.min(a, b));
          hi = Math.min(hi, Math.max(a, b));
        } else if (Math.abs(yr) >= w) continue;
        if (hi > lo + 1e-4 && lo < Rc - 1e-4 && hi >= Rc - 1e-3) {
          if (!any) {
            if (rapid) return (alarm('rapid'), 0);
            if (!S.mill.on) return (alarm('toolstop'), 0);
            if (sp.rpm) return (alarm('cmode'), 0);
            any = true;
          }
          removed = Math.max(removed, Rc - lo);
          P.R[o + k] = Math.max(0, lo);
        }
      }
    }
    if (!any) return 0;
    recomputeMax(j0, j1);
    markDirty(j0 - 1, j1 + 1);
    const theta = (((0 - rad(cdeg)) % TAU) + TAU) % TAU;
    if (T.kind === 'mill') {
      let sl = P.slots.find((q) => Math.abs(Math.sin((q.theta - theta) / 2)) < 0.02 && s > q.s0 - 40 && s < q.s1 + 40);
      if (!sl) P.slots.push((sl = { theta, s0: s, s1: s, y0: yr, y1: yr, x: xr, d, levels: [] }));
      // prechody do hĺbky: rozsah dráhy na každej úrovni (sieť obrobku ukáže rozpracovaný stupeň)
      const lv = sl.levels.find((q) => Math.abs(q.x - xr) < 0.05);
      if (lv) ((lv.s0 = Math.min(lv.s0, s)), (lv.s1 = Math.max(lv.s1, s)));
      else sl.levels.push({ x: xr, s0: s, s1: s });
      sl.s0 = Math.min(sl.s0, s);
      sl.s1 = Math.max(sl.s1, s);
      sl.y0 = Math.min(sl.y0, yr);
      sl.y1 = Math.max(sl.y1, yr);
      sl.x = Math.min(sl.x, xr);
      const vf = feedMin,
        ae = d,
        ap = Math.min(removed, 12);
      S.load.mill = Math.max(S.load.mill, (ae * ap * vf * kcOf(0.08)) / 60e6 / INTEGREX.mill.kW);
    } else {
      let h = P.holes.find(
        (q) => q.radial && Math.abs(q.s - s) < 1 && Math.abs(Math.sin((q.theta - theta) / 2)) < 0.02,
      );
      if (!h) P.holes.push((h = { radial: true, s, theta, d, x: xr }));
      h.x = Math.min(h.x, xr);
      const fz = feedMin / Math.max(1, S.mill.rpm);
      S.load.mill = Math.max(
        S.load.mill,
        (kcOf(fz) * (d / 2) * fz * Math.PI * d * S.mill.rpm) / 1000 / 60000 / INTEGREX.mill.kW,
      );
    }
    return removed;
  };

  // ---- interpretácia bloku → úseky ----
  const M = {
    mode: 'G0',
    feedRev: true,
    css: false,
    vc: 0,
    sSet: 0,
    sMax: INTEGREX.spindle.max,
    f: 0,
    cyc: null,
    work: 54,
  };
  const progToMach = (b, cur) => {
    // vráti cieľovú polohu v súradniciach stroja
    const t = { ...cur };
    const w = b.w;
    const P = S.part;
    if (w.X != null) t.x = w.X / 2;
    if (w.Y != null) t.y = w.Y;
    if (w.B != null) t.b = w.B;
    if (w.W != null) t.w = w.W;
    if (w.Z != null && P) {
      if (S.sel === 1) t.z = P.z0 - P.blank.len - w.Z;
      else t.z = P.z0 + w.Z;
    } else if (w.Z != null) t.z = w.Z;
    return t;
  };
  const limitOk = (t) =>
    t.x >= INTEGREX.X[0] &&
    t.x <= INTEGREX.X[1] &&
    t.y >= INTEGREX.Y[0] &&
    t.y <= INTEGREX.Y[1] &&
    t.z >= INTEGREX.Z[0] &&
    t.z <= INTEGREX.Z[1] &&
    t.w >= INTEGREX.W[0] &&
    t.w <= INTEGREX.W[1] &&
    t.b >= INTEGREX.B[0] - 1e-6 &&
    t.b <= INTEGREX.B[1] + 1e-6;

  let queue = [];
  const segMove = (to, rapid, extra = {}) => queue.push({ k: 'move', to, rapid, ...extra });
  const segWait = (t, fn) => queue.push({ k: 'wait', t, fn });
  const segDo = (fn) => queue.push({ k: 'do', fn });

  const spindleRpm = (rTool) => {
    const sp = S.sp[S.sel];
    if (!M.css) return Math.min(M.sSet, M.sMax, INTEGREX.spindle.max);
    const n = (1000 * M.vc) / (Math.PI * 2 * Math.max(1, Math.abs(rTool)));
    return Math.min(n, M.sMax, INTEGREX.spindle.max) * (sp.dir ? 1 : 0);
  };

  const expand = (b) => {
    const cur = { ...S.pos };
    const G = b.G,
      Mc = b.M,
      w = b.w;
    const sp = S.sel;
    // modálne G
    for (const g of G) {
      if (g === 0 || g === 1) M.mode = `G${g}`;
      else if (g === 94) M.feedRev = false;
      else if (g === 95) M.feedRev = true;
      else if (g === 96) M.css = true;
      else if (g === 97) M.css = false;
      else if (g === 54) M.work = 54;
      else if (g === 55) M.work = 55;
      else if (g === 80) M.cyc = null;
      else if (g === 83 || g === 87) M.cyc = { g };
      else if (g === 28) {
        segMove({ ...cur, x: 350, y: 0, b: cur.b }, true);
        segMove({ ...cur, x: 350, y: 0, z: 1200 }, true);
      }
    }
    const millS = Mc.some((m) => m === 203 || m === 204);
    if (G.includes(50) && w.S != null) M.sMax = w.S;
    else if (w.S != null && !millS) {
      if (M.css) M.vc = w.S;
      else M.sSet = w.S;
    }
    if (w.F != null) M.f = w.F;
    if (w.T != null) {
      const T = S.tools.find((q) => q.t === Math.round(w.T));
      segDo(() => {
        if (!T) return alarm('notool');
        if (S.mill.on) return alarm('atcspin');
      });
      segMove({ ...S.pos, x: Math.max(S.pos.x, 400), y: 0 }, true);
      segWait(INTEGREX.toolChange, () => {
        if (T) S.tool = T;
      });
    }
    // M funkcie pred pohybom
    for (const m of Mc) {
      if (m === 901 || m === 902) {
        S.sel = m === 901 ? 0 : 1;
        M.work = m === 901 ? 54 : 55;
      } else if (m === 200)
        segWait(1, () => {
          const s = S.sp[S.sel];
          if (s.rpm) return alarm('cmodeOn');
          s.cmode = true;
        });
      else if (m === 202) segWait(0.5, () => (S.sp[S.sel].cmode = false));
      else if (m === 3 || m === 4)
        segWait(2, () => {
          const s = S.sp[S.sel];
          if (S.door) return alarm('door');
          if (!s.clamped || S.holder < 0) return alarm('unclamped');
          if (S.holder === 2) return alarm('both');
          if (s.cmode) return alarm('cmodeSpin');
          s.dir = m === 3 ? 1 : -1;
          s.rpm = spindleRpm(S.pos.x);
        });
      else if (m === 5) segWait(1.5, () => S.sp.forEach((s) => ((s.rpm = 0), (s.dir = 0))));
      else if (m === 203 || m === 204)
        segWait(1, () => {
          if (S.door) return alarm('door');
          if (!S.tool || S.tool.kind === 'turn') return alarm('millturn');
          S.mill.on = true;
          S.mill.rpm = Math.min(w.S ?? M.sSet, INTEGREX.mill.max);
        });
      else if (m === 205) segWait(1, () => ((S.mill.on = false), (S.mill.rpm = 0)));
      else if (m === 8) segDo(() => (S.coolant = true));
      else if (m === 9) segDo(() => (S.coolant = false));
      else if (m === 68 || m === 168)
        segWait(1.5, () => {
          const i = m === 68 ? 0 : 1;
          if (S.sp[i].rpm) return alarm('spinclamp');
          if (i === 1) {
            const P = S.part;
            const endA = P ? P.z0 - P.faceA : 0;
            const gap = S.pos.w - endA;
            if (!P || S.holder === 1 || gap > 25 || gap < -0.01) return alarm('grip');
            S.sp[1].clamped = true;
            S.holder = S.holder === 0 ? 2 : 1;
          } else {
            S.sp[0].clamped = true;
            if (S.holder === 1) S.holder = 2;
          }
        });
      else if (m === 69 || m === 169)
        segWait(1.5, () => {
          const i = m === 69 ? 0 : 1;
          if (S.sp[i].rpm) return alarm('spinclamp');
          const other = i === 0 ? 1 : 0;
          if (S.holder !== 2 && S.sp[other].clamped !== true) return alarm('drop');
          if (S.holder !== 2) return alarm('drop');
          S.sp[i].clamped = false;
          S.holder = other;
          if (i === 0) S.transfer = true;
        });
      else if (m === 0 || m === 1) segDo(() => (S.phase = 'stop'));
      else if (m === 30 || m === 2) segDo(() => finish());
    }
    // pohyb
    const tgt = progToMach(b, cur);
    if (w.C != null && !M.cyc) queue.push({ k: 'c', c: w.C, t: Math.min(2.5, 0.4 + Math.abs(w.C - S.sp[sp].c) / 180) });
    const moved = ['X', 'Y', 'Z', 'B', 'W'].some((k) => w[k] != null);
    if (M.cyc && (moved || w.C != null)) {
      // vŕtací cyklus: G83 čelný (hĺbka Z), G87 radiálny (hĺbka X)
      if (w.R != null) M.cyc.R = w.R;
      if (w.Q != null) M.cyc.Q = w.Q;
      if (w.Z != null) M.cyc.Z = w.Z;
      if (w.X != null) M.cyc.X = w.X;
      if (w.C != null) M.cyc.C = w.C;
      const cy = M.cyc;
      queue.push({ k: 'c', c: cy.C ?? 0, t: 0.8 });
      const base = progToMach({ w: { X: cy.g === 83 ? cy.X : cy.R, Z: cy.g === 83 ? cy.R : cy.Z } }, S.pos);
      segMove(base, true);
      const bottom = progToMach({ w: { X: cy.g === 83 ? cy.X : cy.X, Z: cy.g === 83 ? cy.Z : cy.Z } }, base);
      const total = cy.g === 83 ? Math.abs(bottom.z - base.z) : Math.abs(bottom.x - base.x);
      const q = Math.max(1, cy.Q || total);
      for (let dpt = q; ; dpt += q) {
        const u = Math.min(1, dpt / total);
        const at = { ...base };
        if (cy.g === 83) at.z = base.z + (bottom.z - base.z) * u;
        else at.x = base.x + (bottom.x - base.x) * u;
        segMove(at, false, { feed: M.f });
        segMove(base, true);
        if (u >= 1) break;
      }
      return;
    }
    if (moved) {
      if (!limitOk(tgt)) return segDo(() => alarm('limit'));
      if (w.W != null && Object.keys(w).every((k) => ['W', 'F'].includes(k))) {
        queue.push({ k: 'w', to: tgt.w, rapid: M.mode === 'G0', feed: M.f });
      } else segMove(tgt, M.mode === 'G0', { feed: M.f });
    }
  };

  const finish = () => {
    S.phase = 'done';
    S.sp.forEach((s) => ((s.rpm = 0), (s.dir = 0)));
    S.mill.on = false;
    S.mill.rpm = 0;
    S.coolant = false;
    S.runs = (S.runs || 0) + 1;
    S.finishedProg = S.prog?.id;
  };

  // ---- vykonávanie ----
  let seg = null,
    segT = 0;
  const startSeg = () => {
    while (!seg && S.phase === 'run') {
      if (queue.length) {
        seg = queue.shift();
        segT = 0;
        if (seg.k === 'move') seg.from = { ...S.pos };
        if (seg.k === 'w') seg.from = S.pos.w;
        if (seg.k === 'c') seg.from = S.sp[S.sel].c;
        continue;
      }
      S.block++;
      const bl = S.prog.blocks[S.block];
      if (!bl) {
        finish();
        return;
      }
      expand(bl);
    }
  };

  const stepMove = (dt) => {
    // vráti zostávajúci čas
    const a = seg.from,
      b = seg.to;
    const dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z,
      db = (b.b ?? a.b) - a.b,
      dw = (b.w ?? a.w) - a.w;
    const L = Math.hypot(dx, dy, dz);
    const tB = Math.abs(db) / 45; // 45°/s
    if (seg.u == null) seg.u = 0;
    // kužeľ a zrazenie sa počítajú po desatinách, inak by na nich ostali schodíky
    const fine = !seg.rapid && Math.abs(dx) > 1e-6 && Math.abs(dz) > 1e-6 ? 0.1 : 1;
    let t = dt;
    while (t > 0 && seg.u < 1) {
      let v; // mm/s pozdĺž dráhy
      if (seg.rapid) v = INTEGREX.rapid / 60;
      else if (M.feedRev && !S.mill.on) {
        const sp = holdingSpindle();
        if (sp.dir) sp.rpm = spindleRpm(S.pos.x);
        v = (seg.feed * Math.max(sp.rpm, 1)) / 60;
        if (!sp.rpm && L > 0) v = (seg.feed * 50) / 60;
      } else v = seg.feed / 60;
      v *= S.ovr ?? 1;
      const segTime = Math.max(L / Math.max(v, 1e-6), tB, Math.abs(dw) / (INTEGREX.rapidW / 60));
      const stepU = Math.min(1 - seg.u, Math.max(1e-6, Math.min(t / segTime, L > 0 ? fine / L : 1)));
      seg.u += stepU;
      t -= stepU * segTime;
      const u = seg.u;
      const p = {
        x: a.x + dx * u,
        y: a.y + dy * u,
        z: a.z + dz * u,
        b: a.b + db * u,
        w: a.w + dw * u,
      };
      Object.assign(S.pos, p);
      if (!S.tool) continue;
      // skľučovadlá a os W
      const hit = chuckHit(p.z, Math.hypot(p.x, p.y));
      if (hit) {
        S.crashAt = [p.z, p.x, p.y];
        alarm(hit === 'sp1' ? 'chuck1' : 'chuck2');
        return 0;
      }
      const head = headHit(p, S.tool);
      if (head) {
        alarm(head);
        return 0;
      }
      S.crashAt = [p.z, p.x, p.y];
      const sp = holdingSpindle();
      const feedRev = M.feedRev && !S.mill.on ? seg.feed : seg.feed / Math.max(1, sp.rpm || S.mill.rpm || 1);
      const removed = cutAt(p, seg.rapid, feedRev, seg.feed, fine < 1 ? [sAt(a.z), -dx / dz] : null);
      S.cutting = removed > 0;
      if (S.alarm) return 0;
    }
    return t;
  };

  const advance = (dt0) => {
    S.load.sp *= Math.pow(0.02, dt0);
    S.load.mill *= Math.pow(0.02, dt0);
    if (S.phase !== 'run' || S.alarm) return;
    let dt = dt0;
    let guard = 0;
    while (dt > 1e-6 && S.phase === 'run' && !S.alarm && guard++ < 2000) {
      if (!seg) startSeg();
      if (!seg) break;
      if (seg.k === 'do') {
        seg.fn();
        seg = null;
        continue;
      }
      if (seg.k === 'wait') {
        const take = Math.min(dt, seg.t - segT);
        segT += take;
        dt -= take;
        S.time += take;
        if (segT >= seg.t - 1e-9) {
          seg.fn?.();
          seg = null;
        }
        continue;
      }
      if (seg.k === 'c') {
        const take = Math.min(dt, seg.t - segT);
        segT += take;
        dt -= take;
        S.time += take;
        const sp = S.sp[S.sel];
        if (!sp.cmode && segT === take) {
          seg = null;
          alarm('cnotmode');
          break;
        }
        sp.c = seg.from + (seg.c - seg.from) * Math.min(1, segT / seg.t);
        if (S.holder === 2) S.sp[1 - S.sel].c = sp.c;
        if (segT >= seg.t - 1e-9) seg = null;
        continue;
      }
      if (seg.k === 'w') {
        const P = S.part;
        const v = (seg.rapid ? INTEGREX.rapidW : Math.max(1, seg.feed)) / 60;
        const dist = seg.to - S.pos.w;
        const stepD = Math.sign(dist) * Math.min(Math.abs(dist), v * dt);
        const take = Math.abs(stepD) / v;
        if (S.holder === 2 && Math.abs(stepD) > 0) {
          seg = null;
          alarm('pull');
          break;
        }
        S.pos.w += stepD;
        if (P && (S.holder === 1 || (S.transfer && S.holder === 1))) P.z0 += stepD;
        else if (P && S.holder === 0) {
          const endA = P.z0 - P.faceA;
          if (S.pos.w < endA - 0.01) {
            seg = null;
            alarm('wcrash');
            break;
          }
        }
        dt -= Math.max(take, 1e-6);
        S.time += take;
        if (Math.abs(seg.to - S.pos.w) < 1e-6) seg = null;
        continue;
      }
      if (seg.k === 'move') {
        const before = dt;
        const rest = stepMove(dt);
        S.time += before - rest;
        dt = rest;
        if (seg && seg.u >= 1) seg = null;
        if (S.alarm) break;
        continue;
      }
    }
    if (S.alarm) {
      seg = null;
      queue = [];
    }
  };

  // ---- ovládanie ----
  const load = (prog) => {
    const parsed = parseProgram(prog.text);
    S.prog = { id: prog.id, blocks: parsed.blocks, errors: parsed.errors, text: prog.text };
    S.block = -1;
    return parsed.errors;
  };
  const run = () => {
    if (!S.power) return 'power';
    if (S.alarm) return 'alarm';
    if (S.door) return ((S.doorAlarm = true), alarm('door'), 'door');
    if (!S.prog) return 'prog';
    if (S.prog.errors.length) return (alarm('syntax'), 'syntax');
    if (!S.part) return 'part';
    if (S.phase === 'hold' || S.phase === 'stop') {
      S.phase = 'run';
      return null;
    }
    if (S.phase === 'run') return null;
    Object.assign(M, {
      mode: 'G0',
      feedRev: true,
      css: false,
      vc: 0,
      sSet: 0,
      sMax: INTEGREX.spindle.max,
      f: 0,
      cyc: null,
    });
    queue = [];
    seg = null;
    S.block = -1;
    S.sel = 0;
    S.time = 0;
    S.doorAlarm = false;
    S.phase = 'run';
    return null;
  };
  const hold = () => {
    if (S.phase === 'run') S.phase = 'hold';
  };
  const reset = () => {
    S.alarm = null;
    // po náraze obsluha odíde hlavou do bezpečnej výšky, inak by ďalší pohyb hneď hlásil tú istú kolíziu
    if (S.crash) Object.assign(S.pos, { x: 350, y: 0 });
    S.crash = null;
    queue = [];
    seg = null;
    S.block = -1;
    S.phase = 'idle';
    S.cutting = false;
    S.sp.forEach((s) => ((s.rpm = 0), (s.dir = 0)));
    S.mill.on = false;
    S.mill.rpm = 0;
    S.coolant = false;
  };
  const setDoor = (open) => {
    S.door = open;
    if (open && S.phase === 'run') {
      S.doorAlarm = true;
      alarm('door');
    }
  };
  newPart('hriadel');
  return {
    S,
    load,
    run,
    hold,
    reset,
    advance,
    newPart: (k) => {
      reset();
      newPart(k);
      S.pos.w = Math.max(S.pos.w, 2000);
    },
    setDoor,
    alarm,
    progress: () => (S.prog?.blocks.length ? clamp((S.block + 1) / S.prog.blocks.length, 0, 1) : 0),
    toolTip: () => ({ ...S.pos }),
    toolDir,
    sOfCol: sOf,
  };
}

// ---------- meranie obrobku ----------
const raOf = (f, re) => (f > 0 && re > 0 ? ((f * f) / (32 * re)) * 1000 + 0.15 : null);
export function measurePart(S) {
  const P = S.part;
  if (!P) return null;
  const B = P.blank;
  const j = (s) => clamp(Math.round((s - B.s0) / P.ds), 0, P.ns - 1);
  const dAt = (s) => 2 * P.rmax[j(s)];
  const feats = (DRAWING[P.kind] || []).map((f) => {
    const a = dAt(f.seg[0] + 3),
      b = dAt((f.seg[0] + f.seg[1]) / 2),
      c = dAt(f.seg[1] - 3);
    const act = Math.max(a, b, c);
    let ra = 0;
    for (let s = f.seg[0]; s <= f.seg[1]; s += 5) {
      const v = raOf(P.raF[j(s)], P.raR[j(s)]);
      ra = Math.max(ra, v ?? 25);
    }
    const dev = act - f.nom;
    return {
      ...f,
      act,
      dev,
      taper: Math.max(a, b, c) - Math.min(a, b, c),
      raAct: ra,
      ok: dev <= f.hi + 1e-9 && dev >= f.lo - 1e-9,
      raOk: ra <= f.ra,
    };
  });
  const len = P.faceB - P.faceA;
  const slot = P.slots[0] || null;
  let keyway = null;
  if (slot) {
    const sMid = (slot.s0 + slot.s1) / 2;
    const kOpp = Math.round(((((slot.theta + Math.PI) % TAU) + TAU) % TAU) / (TAU / P.NT)) % P.NT;
    keyway = {
      width: slot.d + (slot.y1 - slot.y0),
      length: slot.s1 - slot.s0 + slot.d,
      start: slot.s0 - slot.d / 2,
      under: slot.x + P.R[j(sMid) * P.NT + kOpp],
    };
  }
  const axial = P.holes.filter((h) => !h.radial && h.exited);
  const radial = P.holes.filter((h) => h.radial);
  const pcd = axial.length ? (2 * axial.reduce((s, h) => s + h.rho, 0)) / axial.length : null;
  return {
    kind: P.kind,
    feats,
    len,
    lenNom: B.len,
    faceA: P.faceA,
    keyway,
    axial: axial.length,
    axialD: axial.length ? axial.reduce((s, h) => s + h.d, 0) / axial.length : null,
    pcd,
    cross: radial.map((h) => ({ s: h.s, d: h.d, through: h.x < -(2 * P.rmax[j(h.s)]) / 2 + 0.5 })),
    transfer: S.transfer,
    holder: S.holder,
  };
}

// ---------- kontroly úloh ----------
const f3 = (v) => (v == null || !Number.isFinite(v) ? '–' : v.toFixed(3));
export const integrexChecks = {
  program: (m) => {
    const p = m.part;
    return [
      { key: 'run', ok: !!m.done && !m.alarm, actual: m.alarm ? m.alarm : m.done ? 'M30' : '–' },
      { key: 'door', ok: !!m.done && !m.doorAlarm, actual: m.doorAlarm ? 'alarm' : 'OK' },
      { key: 'transfer', ok: !!p?.transfer && p.holder === 1, actual: p?.transfer ? 'SP1 → SP2' : '–' },
      { key: 'len', ok: !!p && Math.abs(p.len - 800) <= 0.1, actual: `${f3(p?.len)} mm` },
      {
        key: 'keyway',
        ok: !!p?.keyway && Math.abs(p.keyway.under - 109) <= 0.2 && Math.abs(p.keyway.width - 32) <= 0.062,
        actual: p?.keyway ? `${f3(p.keyway.width)} × ${f3(p.keyway.under)}` : '–',
      },
      {
        key: 'holes',
        ok: !!p && p.axial === 8 && p.cross.filter((c) => c.through).length === 2,
        actual: p ? `8×: ${p.axial}, ⌀16: ${p.cross.length}` : '–',
      },
    ];
  },
  korekcia: (m) => {
    const p = m.part;
    const fs = p?.feats || [];
    const by = (id) => fs.find((f) => f.id === id);
    const row = (id) => {
      const f = by(id);
      return {
        key: id,
        ok: !!m.done && !!f && f.ok && f.raOk,
        actual: f ? `${f3(f.act)} · Ra ${f.raAct.toFixed(2)}` : '–',
      };
    };
    return [
      { key: 'run', ok: !!m.done && !m.alarm, actual: m.alarm ? m.alarm : m.done ? 'M30' : '–' },
      { key: 'wear', ok: m.wear2 < -0.015, actual: `T02 X ${(m.wear2 ?? 0).toFixed(3)}` },
      row('d90'),
      row('d120'),
      row('d100'),
    ];
  },
  cap: (m) => {
    const p = m.part;
    const f = p?.feats?.find((q) => q.id === 'd60');
    return [
      { key: 'run', ok: !!m.done && !m.alarm && p?.kind === 'cap', actual: m.alarm ? m.alarm : m.done ? 'M30' : '–' },
      { key: 'd60', ok: !!f && f.ok, actual: f ? f3(f.act) : '–' },
      { key: 'face', ok: !!m.done && !!p && Math.abs(p.faceA) <= 0.1, actual: `Z ${f3(p?.faceA)}` },
    ];
  },
};
