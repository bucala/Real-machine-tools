// Fyzika rezu pre dielňu: opotrebenie nástroja (Taylorova rovnica), drsnosť, chvenie a vzhľad triesky.
// Čisté funkcie bez three.js – testované v tests/process.test.js. Hodnoty sú orientačné (zjednodušený model).
import { L } from './i18n';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// odporúčaná rezná rýchlosť vc v m/min podľa obrábaného materiálu a materiálu nástroja (orientačné hodnoty)
export const VC = {
  steel: { hss: [20, 30], sk: [120, 180] },
  brass: { hss: [50, 80], sk: [150, 250] },
  alu: { hss: [100, 200], sk: [250, 450] },
  wood: { hss: [600, 1500], sk: [600, 1500] },
  cast: { hss: [15, 25], sk: [80, 140] },
  stainless: { hss: [12, 20], sk: [90, 150] },
};
export const MATERIALS = () => ({
  steel: L('oceľ', 'steel'),
  brass: L('mosadz', 'brass'),
  alu: L('hliník', 'aluminium'),
  wood: L('drevo', 'wood'),
  cast: L('liatina', 'cast iron'),
  stainless: L('nehrdzavejúca oceľ', 'stainless steel'),
});
export const nFromVc = (vc, d) => (1000 * vc) / (Math.PI * d);
export const vcFromN = (n, d) => (Math.PI * d * n) / 1000;

// ---------- trvanlivosť a opotrebenie ----------
// Taylor: vc · T^n = C → T = (C / vc)^(1/n) v minútach rezu. C je rezná rýchlosť pre trvanlivosť 1 min.
const TAYLOR = {
  hss: { n: 0.125, C: { steel: 50, brass: 110, alu: 250, wood: 1500, cast: 40, stainless: 32 } },
  sk: { n: 0.25, C: { steel: 354, brass: 480, alu: 850, wood: 2400, cast: 300, stainless: 230 } },
};
export const VB_MAX = 0.3; // kritické opotrebenie chrbta VB v mm (koniec trvanlivosti)
export function toolLife(vc, mat = 'steel', tool = 'hss') {
  const t = TAYLOR[tool] || TAYLOR.hss,
    C = t.C[mat] || t.C.steel;
  if (!(vc > 0)) return Infinity;
  return Math.pow(C / vc, 1 / t.n);
}
// priebeh opotrebenia v závislosti od spotrebovanej časti trvanlivosti u (0 – 1+):
// zábeh (rýchly nárast), lineárna oblasť a prudký nárast pred koncom trvanlivosti
export function vbFromUse(u) {
  const x = Math.max(0, u);
  return VB_MAX * (0.25 * (1 - Math.exp(-8 * x)) + 0.6 * x + 0.15 * Math.pow(Math.max(0, (x - 0.85) / 0.15), 3));
}
// faktor zrýchlenia opotrebenia: bez chladenia (oceľ, nehrdzavejúca) ×1,4, zanedbaná údržba ×1,2, chvenie až ×1,6
export function wearFactor({ mat = 'steel', coolant = true, maintOverdue = false, chatter = 0 } = {}) {
  let k = 1;
  if (!coolant && (mat === 'steel' || mat === 'stainless')) k *= 1.4;
  if (maintOverdue) k *= 1.2;
  k *= 1 + 0.6 * clamp(chatter, 0, 1);
  return k;
}
// jeden krok: state = { used } (podiel trvanlivosti); dtMin = minúty rezu; speedup = zrýchlenie ukážky
export function wearStep(state, dtMin, { vc, mat, tool, speedup = 1, ...f } = {}) {
  const T = toolLife(vc, mat, tool);
  const used = state.used + (Number.isFinite(T) ? (dtMin * speedup * wearFactor({ mat, ...f })) / T : 0);
  const VB = vbFromUse(used);
  return { used, VB, broken: VB > 0.45 || state.broken === true };
}
// dôsledky opotrebenia: polomer obrobku narastie o VB · tg α (uhol chrbta 6°), drsnosť a zaťaženie vretena rastú
export function wearEffects(VB) {
  const r = clamp(VB / VB_MAX, 0, 2);
  return {
    dR: VB * Math.tan((6 * Math.PI) / 180),
    raK: 1 + 1.5 * Math.pow(r, 1.5),
    loadK: 1 + 0.8 * r,
    level: VB < 0.2 ? 'ok' : VB <= VB_MAX ? 'worn' : 'critical',
  };
}
// teoretická drsnosť Ra v µm pri sústružení: f² / (32 · rε)
export function roughness({ f = 0.2, rEps = 0.8, VB = 0, chatter = 0 } = {}) {
  const ra = ((f * f) / (32 * Math.max(0.05, rEps))) * 1000;
  return ra * wearEffects(VB).raK * (1 + 2.5 * clamp(chatter, 0, 1));
}

// ---------- chvenie ----------
// Zjednodušený diagram stability: medzná hĺbka rezu klesá so štíhlosťou obrobku (L/D) a vyložením nástroja,
// stúpa v „lalokoch stability“ pri určitých otáčkach. risk > 1 = chvenie (rastie s prekročením).
const A_LIM = { steel: 3, stainless: 2.2, cast: 4, brass: 5, alu: 6, wood: 12 };
export function chatter({ ap = 1, mat = 'steel', slender = 1, overhang = 1, rpm = 500, supported = false } = {}) {
  const s = supported ? slender / 3 : slender;
  const stiff = 1 / Math.pow(1 + Math.max(0, s - 1) / 3, 2) / Math.max(1, overhang);
  const lobe = 1 + 0.45 * Math.cos((2 * Math.PI * rpm) / 700);
  const lim = (A_LIM[mat] || A_LIM.steel) * stiff * lobe;
  const risk = ap / Math.max(0.01, lim);
  return { lim, risk, level: clamp(risk - 1, 0, 1), freq: 420 + 380 * clamp(1 / Math.max(0.2, s), 0, 1) };
}
// vlnitosť povrchu pri chvení (mm na polomere) v bode x (mm) – pre zápis do profilu obrobku
export function chatterRipple(level, x, freqMm = 1.6) {
  if (!(level > 0)) return 0;
  return 0.04 * level * Math.sin((2 * Math.PI * x) / freqMm) + 0.015 * level * Math.sin((2 * Math.PI * x) / 0.37);
}

// ---------- vzhľad triesky ----------
// teplota triesky: rastie s reznou rýchlosťou a posuvom, chladenie ju zníži
const TK = { steel: 30, stainless: 36, cast: 22, brass: 14, alu: 11, wood: 3 };
export function chipTemp({ mat = 'steel', vc = 30, f = 0.2, coolant = false } = {}) {
  return (
    20 + (TK[mat] || 30) * Math.sqrt(Math.max(0, vc)) * Math.pow(Math.max(0.01, f) / 0.2, 0.3) * (coolant ? 0.75 : 1)
  );
}
// nábehové farby ocele podľa teploty, ostatné materiály majú vlastnú farbu
export function chipColor(mat, temp) {
  if (mat === 'brass') return temp > 260 ? 0xc79a4a : 0xe6c068;
  if (mat === 'alu') return 0xd8dde2;
  if (mat === 'cast') return 0x55585c;
  if (mat === 'wood') return 0xc9a46a;
  if (temp < 200) return 0xbfc4c8;
  if (temp < 240) return 0xd9b86a;
  if (temp < 290) return 0xa8743a;
  if (temp < 330) return 0x6f4a8c;
  return 0x3b5fa8;
}
// tvar triesky: liatina a mosadz sa lámu, pri malom posuve a hĺbke vzniká dlhá stužková trieska (nebezpečná)
export function chipForm({ mat = 'steel', f = 0.2, ap = 1 } = {}) {
  if (mat === 'cast') return 'needle';
  if (mat === 'wood') return 'curl';
  if (mat === 'brass') return 'segment';
  if (f < 0.1 && ap < 1) return 'ribbon';
  if (f >= 0.25 || ap >= 2) return 'segment';
  return 'helix';
}
// mierka častice (x, y, z) pre tvar triesky – geometria častíc je spoločná, mení sa len mierka
export const CHIP_SCALE = {
  ribbon: [0.5, 0.7, 2.4],
  helix: [1, 1, 1.2],
  segment: [0.8, 1.2, 0.5],
  needle: [0.35, 0.9, 0.3],
  curl: [1.3, 0.6, 1.4],
};
export const CHIP_NAMES = () => ({
  ribbon: L('dlhá stužková (nebezpečná, zle sa láme)', 'long ribbon (dangerous, does not break)'),
  helix: L('skrutkovitá', 'helical'),
  segment: L('lámaná krátka (vhodná)', 'short broken (good)'),
  needle: L('drobivá elementárna', 'fragmented'),
  curl: L('hobliny', 'shavings'),
});
export const chipTempName = (mat, temp) =>
  mat !== 'steel' && mat !== 'stainless'
    ? L('vlastná farba materiálu', 'own material colour')
    : temp < 200
      ? L('strieborná (do 200 °C)', 'silver (below 200 °C)')
      : temp < 240
        ? L('slamovožltá (200 – 240 °C)', 'straw yellow (200 – 240 °C)')
        : temp < 290
          ? L('hnedá (240 – 290 °C)', 'brown (240 – 290 °C)')
          : temp < 330
            ? L('fialová (290 – 330 °C)', 'purple (290 – 330 °C)')
            : L('modrá (nad 330 °C)', 'blue (above 330 °C)');
export function chipLook(p) {
  const temp = chipTemp(p),
    form = chipForm(p);
  return { temp, form, color: chipColor(p.mat, temp), scale: CHIP_SCALE[form] };
}
