// Kinematika robota KR 300 R2800-2 MT a rozloženie bunky KUKA cell4_FSW. Bez three.js; mierka 1 = 100 mm.
// Dosah 2 800 mm je z podkladov výrobcu, dĺžky ramien a poloha stolov sú odhad podľa obrázkov.
// Uhly q = [A1 otočenie stĺpa, A2 náklon ramena od zvislice, sklon predlaktia, A4, A5]; robot stojí v počiatku.
export const ROBOT = {
  H: 10.45, // výška ramenného kĺbu
  off: 5, // vyloženie ramenného kĺbu od osi A1
  L2: 13,
  L3: 10,
  flange: 2.9, // od stredu zápästia po prírubu
  tool: 6.4, // vreteno s nástrojom po rameno nástroja
};
const D = ROBOT.flange + ROBOT.tool;
export const HOME_Q = [0, -0.42, 0.12, 0, Math.PI / 2 + 0.12];

// dva stoly natočené k rolovacím dverám; počiatok = stred hornej plochy dielu
const TH = (25 * Math.PI) / 180;
export const TOP = 11;
export const TABLES = [
  { o: [-13, TOP, 11], th: -TH },
  { o: [13, TOP, 11], th: TH },
];
// súradnice stola (mm; x pozdĺž dverí, y k robotu, z nahor) ↔ scéna
export const toWorld = (k, [x, y, z]) => {
  const { o, th } = TABLES[k],
    c = Math.cos(th),
    s = Math.sin(th);
  return [o[0] + (x * c - y * s) / 100, o[1] + z / 100, o[2] + (-x * s - y * c) / 100];
};
export const toLocal = (k, w) => {
  const { o, th } = TABLES[k],
    c = Math.cos(th),
    s = Math.sin(th),
    dx = w[0] - o[0],
    dz = w[2] - o[2];
  return [(dx * c - dz * s) * 100, (-dx * s - dz * c) * 100, (w[1] - o[1]) * 100];
};
// smer v súradniciach stola → scéna
export const dirWorld = (k, [x, y, z]) => {
  const { th } = TABLES[k],
    c = Math.cos(th),
    s = Math.sin(th);
  return [x * c - y * s, z, -x * s - y * c];
};
export const unit = (v) => {
  const n = Math.hypot(...v) || 1;
  return v.map((q) => q / n);
};

// p = rameno nástroja (scéna), a = os nástroja smerom k prírube; null = mimo dosahu
export function ik(p, a) {
  const w = p.map((v, i) => v + a[i] * D),
    q1 = Math.atan2(w[0], w[2]),
    r = Math.hypot(w[0], w[2]) - ROBOT.off,
    h = w[1] - ROBOT.H,
    d = Math.hypot(r, h);
  if (d > ROBOT.L2 + ROBOT.L3 - 0.02 || d < Math.abs(ROBOT.L2 - ROBOT.L3) + 0.5) return null;
  const el = Math.atan2(h, r),
    b = Math.acos((ROBOT.L2 ** 2 + d * d - ROBOT.L3 ** 2) / (2 * ROBOT.L2 * d));
  const up = el + b, // lakeť hore: uhol ramena od vodorovnej
    q2 = Math.PI / 2 - up,
    phi = Math.atan2(h - ROBOT.L2 * Math.sin(up), r - ROBOT.L2 * Math.cos(up));
  // smer príruby v súradniciach predlaktia (Z = os predlaktia)
  const s1 = Math.sin(q1),
    c1 = Math.cos(q1),
    f = a.map((v) => -v),
    fx = f[0] * c1 - f[2] * s1,
    fr = f[0] * s1 + f[2] * c1,
    fy = f[1] * Math.cos(phi) - fr * Math.sin(phi),
    fz = f[1] * Math.sin(phi) + fr * Math.cos(phi);
  return [q1, q2, phi, Math.atan2(fx, -fy), Math.acos(Math.max(-1, Math.min(1, fz)))];
}
export function fk([q1, q2, phi, q4, q5]) {
  const s5 = Math.sin(q5),
    fx = s5 * Math.sin(q4),
    fy = -s5 * Math.cos(q4),
    fz = Math.cos(q5);
  const f1 = fy * Math.cos(phi) + fz * Math.sin(phi),
    fr = -fy * Math.sin(phi) + fz * Math.cos(phi),
    s1 = Math.sin(q1),
    c1 = Math.cos(q1);
  const f = [fx * c1 + fr * s1, f1, -fx * s1 + fr * c1];
  const r = ROBOT.off + ROBOT.L2 * Math.sin(q2) + ROBOT.L3 * Math.cos(phi),
    h = ROBOT.H + ROBOT.L2 * Math.cos(q2) + ROBOT.L3 * Math.sin(phi);
  const w = [r * s1, h, r * c1];
  return { p: w.map((v, i) => v + f[i] * D), a: f.map((v) => -v), wrist: w };
}
// uhly osí v zvyklostiach riadenia KUKA (A2 = −90° zvisle, A3 = 90° predlaktie vodorovne), v stupňoch
export const kukaAngles = ([q1, q2, phi, q4, q5]) => {
  const g = 180 / Math.PI;
  return [-q1 * g, q2 * g - 90, 90 - (q2 + phi) * g, -q4 * g, q5 * g, 0];
};
