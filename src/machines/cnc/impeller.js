// Ukážkové programy pre MAS MCV 1000 SPRINT 5AX v jazyku HEIDENHAIN Klartext (iTNC 530): obežné koleso obrábané
// súvisle v piatich osiach (M128) a ukážka kolízie s domčekom kolísky. Dráhy sa počítajú z geometrie kolesa:
// náboj a vonkajší tvar sú rotačné plochy, lopatky sú zakrivené steny rovnobežné s osou kolesa.
import { L } from '../../core/i18n';
import { axisToAC } from './kin';

export const IMPELLER = {
  blades: 6,
  r0: 12, // začiatok lopatky pri náboji
  r1: 40, // polomer kolesa
  thick: 3.2, // hrúbka lopatky
  hub: 24, // hĺbka náboja na obvode
  sweep: 40, // zakrivenie lopatky od náboja po obvod (°)
};
const I = IMPELLER;
const D2R = Math.PI / 180;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// náboj: strmý pri strede, vodorovný na obvode; vonkajší tvar lopatiek: rovný pri strede, strmý na obvode
export const hubZ = (r) => {
  const u = clamp01((I.r1 - r) / (I.r1 - 10));
  return -I.hub + (I.hub - 2) * (1 - Math.sqrt(1 - u * u));
};
export const shroudZ = (r) => {
  const u = clamp01((r - 22) / (I.r1 + 4 - 22));
  return -1 - 15 * (1 - Math.sqrt(1 - u * u));
};
// stred lopatky v polárnom uhle (°) – pri náboji radiálna, k obvodu zahnutá dozadu
export const bladeAngle = (r) => -I.sweep * clamp01((r - I.r0) / (I.r1 - I.r0)) ** 1.3;

// výška stredu gule polomeru R, ktorá sa dotýka náboja zhora (rez rotačnou plochou)
function ballOnHub(r, R) {
  let z = -Infinity;
  for (let k = -1; k <= 1.0001; k += 0.05) z = Math.max(z, hubZ(r + k * R) + Math.sqrt(Math.max(0, 1 - k * k)) * R);
  return z;
}
const n3 = (v) => {
  const s = (Math.round(v * 1000) / 1000).toString();
  return v < 0 && s !== '-0' ? s : `+${s === '-0' ? '0' : s}`;
};

function buildImpeller() {
  const o = [
    'BEGIN PGM KOLESO MM',
    'BLK FORM 0.1 Z X-45 Y-45 Z-45',
    'BLK FORM 0.2 X+45 Y+45 Z+0',
    '* - OBEZNE KOLESO D80, 6 LOPATIEK, MCV 1000 SPRINT 5AX',
    '* - 1 CELO',
    'TOOL CALL 1 Z S6000 F1800',
    'L X-75 Y-22 R0 FMAX M3',
    'L Z+30 R0 FMAX M8',
    'L Z-1 R0 F1500',
    'L X+75 R0 F2200',
    'L Y+22',
    'L X-75',
    'L Z+50 R0 FMAX M5',
    '* - 2 OBVOD D80 HL. 28',
    'TOOL CALL 2 Z S9000 F1800',
    'L X+64 Y+0 R0 FMAX M3',
    'L Z+30 R0 FMAX',
    'CC X+0 Y+0',
  ];
  for (const z of [-7, -14, -21, -28]) {
    o.push(`L Z${n3(z)} R0 F1500`);
    // rohy kocky sa odoberú na dvoch väčších polomeroch, stena až na poslednom
    for (const r of [60, 54, 48]) o.push(`L X${n3(r)} Y+0 R0 F1800`, `C X${n3(r)} Y+0 DR-`);
    o.push('L X+64 Y+0 R0 F3000');
  }
  // vonkajší tvar lopatiek guľou Ø10: špirála od stredu k obvodu
  o.push('L Z+50 R0 FMAX M5', '* - 3 VONKAJSI TVAR LOPATIEK', 'TOOL CALL 8 Z S14000 F3000');
  const shroud = (allow, step, F) => {
    const R = 5,
      zc = (r) => {
        let z = -Infinity;
        for (let k = -1; k <= 1.0001; k += 0.1)
          z = Math.max(z, shroudZ(r + k * R) + Math.sqrt(Math.max(0, 1 - k * k)) * R);
        return z - R + allow;
      };
    o.push(`L X+18 Y+0 R0 FMAX M3`, 'L Z+5 R0 FMAX', `L Z${n3(zc(18))} R0 F800`);
    const turns = Math.ceil((I.r1 + 6 - 18) / step),
      per = 48;
    for (let i = 1; i <= turns * per; i++) {
      const r = 18 + (i * step) / per,
        a = (i * 360) / per;
      o.push(
        `L X${n3(r * Math.cos(a * D2R))} Y${n3(r * Math.sin(a * D2R))} Z${n3(zc(r))}${i === 1 ? ` R0 F${F}` : ''}`,
      );
    }
    o.push('L Z+50 R0 FMAX');
  };
  shroud(3.5, 4, 3000);
  shroud(0, 1.2, 3500);
  o.push('M5');

  // kanály medzi lopatkami: guľa Ø6, nástroj sa nakláňa po dotyčnici lopatky, A a C sa menia spolu s X, Y, Z
  o.push('* - 4 KANALY SUVISLE V 5 OSIACH (M128)', 'TOOL CALL 14 Z S16000 F2200', 'L A+0 C+0 R0 FMAX M3');
  o.push('L X+0 Y+0 R0 FMAX', 'L Z+40 R0 FMAX', 'M128');
  const R = 3,
    pitch = 360 / I.blades;
  let cPrev = 0;
  // bod dráhy: polomer r, priečna poloha w (0 – 1 od lopatky k lopatke), výška stredu gule zc
  const point = (r, w, zc, b) => {
    const e = 0.5,
      dA = ((bladeAngle(r + e) - bladeAngle(r - e)) * D2R) / (2 * e);
    // uhlová šírka polovice lopatky a polomeru gule; šikmá lopatka zaberá po obvode viac
    const half = ((I.thick / 2 + R) * Math.hypot(1, r * dA)) / r / D2R,
      a0 = bladeAngle(r) + half,
      a1 = bladeAngle(r) + pitch - half,
      ang = (b * pitch + a0 + (a1 - a0) * w) * D2R;
    // dotyčnica lopatky smerom od stredu
    const t = [Math.cos(ang) - r * dA * Math.sin(ang), Math.sin(ang) + r * dA * Math.cos(ang)],
      tl = Math.hypot(...t);
    // sklon rastie k náboju, kde je stena strmá
    const tilt = (8 + 14 * clamp01((I.r1 - r) / (I.r1 - I.r0))) * D2R;
    const v = [(Math.sin(tilt) * t[0]) / tl, (Math.sin(tilt) * t[1]) / tl, Math.cos(tilt)];
    const ac = axisToAC(v, cPrev, [0, 110]);
    cPrev = ac.c;
    const x = r * Math.cos(ang) - R * v[0],
      y = r * Math.sin(ang) - R * v[1],
      z = zc - R * v[2];
    return { x, y, z, a: ac.a, c: ac.c };
  };
  const line = (p, f = '') => `L X${n3(p.x)} Y${n3(p.y)} Z${n3(p.z)} A${n3(p.a)} C${n3(p.c)}${f}`;
  const rs = [];
  for (let r = I.r1 + 5; r >= 14.5; r -= 2) rs.push(r);
  for (let b = 0; b < I.blades; b++) {
    o.push(`* - KANAL ${b + 1}`);
    const top = point(rs[0], 0.5, 22, b);
    o.push(line(top, ' R0 FMAX'));
    const depth = 9;
    for (let k = 1; k <= depth; k++) {
      const zAt = (r) => {
        const zs = shroudZ(r) + R,
          zh = ballOnHub(r, R) + (k === depth ? 0 : 0.3);
        return zs + (zh - zs) * (k / depth);
      };
      // stredom dnu, po jednej stene von, po druhej dnu a stredom von; pri obvode je kanál širší – viac riadkov
      const passes = k === depth ? 13 : 7;
      const order = [0.5];
      for (let i = 1; i <= (passes - 1) / 2; i++) order.push(0.5 - i / (passes - 1), 0.5 + i / (passes - 1));
      order.forEach((w, i) => {
        const list = i % 2 ? [...rs].reverse() : rs;
        list.forEach((r, j) => {
          const f = j === 0 ? ` R0 F${i === 0 ? 1200 : 2200}` : j === 1 ? ' F2200' : '';
          o.push(line(point(r, w, zAt(r), b), f));
        });
      });
      // späť na obvod po dne posledného riadka
      if (order.length % 2 === 0) o.push(line(point(rs[0], 0.5, zAt(rs[0]), b)));
    }
    o.push(line(point(rs[0], 0.5, 22, b), ' R0 FMAX'));
  }
  o.push('L Z+40 R0 FMAX', 'M129', 'L Z+100 R0 FMAX', 'L A+0 C+0 R0 FMAX M5');
  // upínacia diera v náboji
  o.push(
    '* - 5 DIERA D8.5 V NABOJI',
    'TOOL CALL 5 Z S4500',
    'L X+0 Y+0 R0 FMAX M3',
    'L Z+30 R0 FMAX',
    'CYCL DEF 200 VRTANIE',
    'Q200=+2 ;BEZP. VZDIALENOST',
    'Q201=-34 ;HLBKA',
    'Q206=+350 ;POSUV PRISUVU',
    'Q202=+6 ;HLBKA PRISUVU',
    'Q210=+0 ;CAS ZOTRV. HORE',
    'Q203=-1 ;SURAD. POVRCHU',
    'Q204=+30 ;2. BEZP. VZDIAL.',
    'Q211=+0 ;CAS ZOTRV. DOLE',
    'L X+0 Y+0 R0 FMAX M99',
    'M5 M9',
    'L Z+100 R0 FMAX M30',
    'END PGM KOLESO MM',
  );
  return o.map((s, i) => `${i} ${s}`).join('\n');
}
let cache = null;
export const progImpeller = () => (cache ||= buildImpeller());

// predĺžená guľová fréza do hlbokých kanálov (miesto 14)
export const LONG_BALL = () => ({
  t: 14,
  name: L('Guľová fréza Ø6 predĺžená', 'Long ball mill Ø6'),
  kind: 'mill',
  d: 6,
  cr: 3,
  lc: 30,
  l: 130,
  s: 58,
  dh: 25,
  z: 2,
});

// ukážka kolízie: po kapse sa stôl odsunie na meranie, ale vreteno ostalo nízko – narazí doň domček kolísky
export const HOUSING_CRASH = () => ({
  id: 'crash',
  name: L('Ukážka kolízie: náraz do domčeka kolísky', 'Collision example: hitting the trunnion housing'),
  text: [
    'BEGIN PGM KOLIZIA MM',
    'BLK FORM 0.1 Z X-50 Y-40 Z-40',
    'BLK FORM 0.2 X+50 Y+40 Z+0',
    'TOOL CALL 3 Z S12000',
    'L X-10 Y-5 R0 FMAX M3',
    'L Z+2 R0 FMAX M8',
    'L Z-4 R0 F800',
    'L X+10 F1800',
    'L Y+5',
    'L X-10',
    'L Y-5',
    'L Z+5 R0 FMAX',
    '* - ODSUN STOLA NA MERANIE: CHYBA L Z+150 R0 FMAX',
    'L X+420 R0 FMAX',
    'M5 M9',
    'L Z+150 R0 FMAX M30',
    'END PGM KOLIZIA MM',
  ]
    .map((s, i) => `${i} ${s}`)
    .join('\n'),
});
