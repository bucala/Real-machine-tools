// Protokoly na počítači pri meracom stroji: dva hotové vzory a protokoly, ktoré si používateľ uloží z meraní.
import { L, LOCALE } from '../../core/i18n';
import { escHtml } from '../../core/format';

const KEY = 'rmt-pc-protocols',
  MAX = 20;
const row = (id, sk, en, nom, lo, hi, act, kind = 'size') => ({
  id,
  sk,
  en,
  nom,
  lo,
  hi,
  act,
  dev: act - nom,
  ok: act >= nom + lo - 1e-9 && act <= nom + hi + 1e-9,
  kind,
});

export const samples = () => [
  {
    id: 'vzor-1',
    file: '2026-12-04_teleso_0147.pdf',
    part: L('Skúšobné teleso 200 × 140 × 60', 'Test block 200 × 140 × 60'),
    number: 'VK-200-140-60',
    order: '2026/0147',
    by: 'M. Urban',
    date: '2026-12-04T09:42:00',
    temp: 20.2,
    comp: true,
    note: L('Bez výhrad.', 'No remarks.'),
    results: [
      row('A.flat', 'Rovinnosť A', 'Flatness A', 0, 0, 0.02, 0.0061, 'form'),
      row('B1.d', 'Ø B1', 'Ø B1', 30, 0, 0.021, 30.0094),
      row('B1.r', 'Kruhovitosť B1', 'Roundness B1', 0, 0, 0.01, 0.0032, 'form'),
      row('B2.d', 'Ø B2', 'Ø B2', 20, 0, 0.05, 20.0187),
      row('B2.r', 'Kruhovitosť B2', 'Roundness B2', 0, 0, 0.01, 0.0041, 'form'),
      row('L12', 'Vzdialenosť B1 – B2', 'Distance B1 – B2', 100, -0.02, 0.02, 100.0048),
    ],
  },
  {
    id: 'vzor-2',
    file: '2026-12-11_koleso_0152.pdf',
    part: L('Ozubené koleso m 2,5, z 24', 'Spur gear m 2.5, z 24'),
    number: 'OK-25-24',
    order: '2026/0152',
    by: 'P. Hudec',
    date: '2026-12-11T13:05:00',
    temp: 20.6,
    comp: true,
    note: L(
      'Hádzanie ozubenia mimo tolerancie – skontrolovať upínací tŕň na odvaľovačke, diel do nezhodných.',
      'Gear runout out of tolerance – check the clamping mandrel on the hobbing machine, move the part to nonconforming stock.',
    ),
    results: [
      row('A.d', 'Ø tŕňa A', 'Ø mandrel A', 20, -0.013, 0, 19.9942),
      row('Fr', 'Hádzanie ozubenia Fr', 'Gear runout Fr', 0, 0, 0.03, 0.0438, 'form'),
      row('MdK', 'Rozmer cez guľôčky MdK', 'Dimension over balls MdK', 66.1452, -0.12, -0.02, 66.0887),
    ],
  },
  {
    id: 'vzor-3',
    file: '2026-12-18_skrina_0158.pdf',
    part: L('Ložisková skriňa 180 × 130 × 90', 'Bearing housing 180 × 130 × 90'),
    number: 'LS-180-130-90',
    order: '2026/0158',
    by: 'M. Urban',
    date: '2026-12-18T10:20:00',
    temp: 20.1,
    comp: true,
    note: L(
      'Merané piatimi snímačmi: priame Ø1,5, Ø3 a Ø8, zalomený 90° a hviezdica. Bez výhrad.',
      'Measured with five styli: straight Ø1.5, Ø3 and Ø8, angled 90° and star. No remarks.',
    ),
    results: [
      row('A.flat', 'Rovinnosť A', 'Flatness A', 0, 0, 0.02, 0.0072, 'form'),
      row('B.d', 'Ø B', 'Ø B', 60, 0, 0.03, 60.0138),
      row('B.r', 'Kruhovitosť B', 'Roundness B', 0, 0, 0.01, 0.0046, 'form'),
      row('C.d', 'Ø C', 'Ø C', 36, 0, 0.025, 36.0109),
      row('C.co', 'Súosovosť C – B', 'Coaxiality C – B', 0, 0, 0.02, 0.0083, 'form'),
      row('D.d', 'Ø D (priemer zo 4)', 'Ø D (mean of 4)', 9, 0, 0.1, 9.0512),
      row('D1.p', 'Poloha D1', 'Position D1', 0, 0, 0.1, 0.0314, 'form'),
      row('D2.p', 'Poloha D2', 'Position D2', 0, 0, 0.1, 0.0271, 'form'),
      row('D3.p', 'Poloha D3', 'Position D3', 0, 0, 0.1, 0.0406, 'form'),
      row('D4.p', 'Poloha D4', 'Position D4', 0, 0, 0.1, 0.0188, 'form'),
      row('E.d', 'Ø E', 'Ø E', 24, 0, 0.021, 24.0091),
      row('E.h', 'Os E od roviny A', 'Axis E from plane A', 25, -0.05, 0.05, 25.0117),
      row('F.d', 'Ø F', 'Ø F', 16, 0, 0.018, 16.0064),
      row('G.d', 'Ø G', 'Ø G', 16, 0, 0.018, 16.0079),
      row('FG.co', 'Súosovosť F – G', 'Coaxiality F – G', 0, 0, 0.03, 0.0125, 'form'),
    ],
  },
];

// názov meraného znaku a súčiastky v jazyku aplikácie
export const charName = (r) => {
  // „S.d@5.1“ = znak kalibrácie s číslom snímača
  const [id, at] = r.id.split('@'),
    hole = /^(D\d)\.p$/.exec(id);
  if (hole) return `${L('Poloha', 'Position')} ${hole[1]}`;
  const name = {
    'S.d': L('Ø guľôčky snímača (efektívny)', 'Stylus ball Ø (effective)'),
    'S.f': L('Tvar referenčnej gule', 'Reference sphere form'),
    'A.flat': L('Rovinnosť A', 'Flatness A'),
    'B1.r': L('Kruhovitosť B1', 'Roundness B1'),
    'B2.r': L('Kruhovitosť B2', 'Roundness B2'),
    L12: L('Vzdialenosť B1 – B2', 'Distance B1 – B2'),
    'A.d': L('Ø tŕňa A', 'Ø mandrel A'),
    Fr: L('Hádzanie ozubenia Fr', 'Gear runout Fr'),
    MdK: L('Rozmer cez guľôčky MdK', 'Dimension over balls MdK'),
    'B.r': L('Kruhovitosť B', 'Roundness B'),
    'C.co': L('Súosovosť C – B', 'Coaxiality C – B'),
    'D.d': L('Ø D (priemer zo 4)', 'Ø D (mean of 4)'),
    'E.h': L('Os E od roviny A', 'Axis E from plane A'),
    'FG.co': L('Súosovosť F – G', 'Coaxiality F – G'),
  }[id];
  return name ? name + (at ? ` · ${at}` : '') : L(r.sk, r.en);
};
export const partName = (kind) =>
  ({
    koleso: () => L('Ozubené koleso m 2,5, z 24', 'Spur gear m 2.5, z 24'),
    skrina: () => L('Ložisková skriňa 180 × 130 × 90', 'Bearing housing 180 × 130 × 90'),
  })[kind]?.() || L('Skúšobné teleso 200 × 140 × 60', 'Test block 200 × 140 × 60');
// snímače v zásobníku a meracie plány
export const stylusName = (key) =>
  ({
    T1: L('Priamy Ø3, dĺžka 50', 'Straight Ø3, length 50'),
    T2: L('Priamy Ø1,5, dĺžka 100', 'Straight Ø1.5, length 100'),
    T3: L('Priamy Ø8, dĺžka 100', 'Straight Ø8, length 100'),
    T4: L('Zalomený 90° Ø3, rameno 40', 'Angled 90° Ø3, arm 40'),
    T5: L('Hviezdica 4 × Ø2, ramená 25', 'Star 4 × Ø2, arms 25'),
  })[key] || L('Prázdna hlava', 'Empty head');
export const planName = (plan) =>
  ({
    kalibracia: L('Kalibrácia nasadeného snímača', 'Qualify the mounted stylus'),
    sustava: L('Kalibrácia všetkých snímačov', 'Qualify all styli'),
    vyrovnanie: L('Vyrovnanie (báza)', 'Base alignment'),
    teleso: L('Meranie telesa', 'Measure test block'),
    skrina: L('Meranie ložiskovej skrine', 'Measure bearing housing'),
    koleso: L('Ozubené koleso', 'Spur gear'),
    vymena: L('Výmena snímača', 'Stylus change'),
  })[plan] || '';
export const PLAN_IDS = ['kalibracia', 'sustava', 'vyrovnanie', 'teleso', 'skrina', 'koleso'];
export const PART_IDS = ['skrina', 'teleso', 'koleso'];

export const verdictOk = (p) => p.results.length > 0 && p.results.every((r) => r.ok);

export function loadProtocols() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((p) => p?.id && Array.isArray(p.results)).slice(0, MAX) : [];
  } catch {
    return [];
  }
}
export function storeProtocols(list) {
  const v = list.slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* bez úložiska ostanú len do zatvorenia stroja */
  }
  return v;
}

// protokol z posledného merania; meno súboru: dátum_plán_zákazka
export function makeProtocol(report, form, now = new Date()) {
  const p2 = (v) => String(v).padStart(2, '0'),
    day = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`,
    tag =
      (form.order || '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') ||
      p2(now.getHours()) + p2(now.getMinutes());
  return {
    id: `m-${now.getTime()}`,
    file: `${day}_${report.plan}_${tag}.pdf`,
    part: form.part,
    number: form.number,
    order: form.order,
    by: form.by,
    note: form.note,
    date: now.toISOString(),
    temp: report.temp,
    comp: report.comp,
    results: report.results.map(({ id, sk, en, nom, lo, hi, act, dev, ok, kind }) => ({
      id,
      sk,
      en,
      nom,
      lo,
      hi,
      act,
      dev,
      ok,
      kind,
    })),
  };
}

export const dateText = (iso) =>
  new Date(iso).toLocaleString(LOCALE(), {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
const num = (v, d) =>
  v.toLocaleString(LOCALE(), { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false });
export const signed = (v, d = 4) => (v >= 0 ? '+' : '−') + num(Math.abs(v), d);
// hodnoty riadku protokolu ako text
export const cells = (r) => ({
  nom: r.kind === 'form' ? '–' : num(r.nom, 3),
  tol: r.kind === 'form' ? `≤ ${num(r.hi, 3)}` : `${signed(r.hi, 3)} / ${signed(r.lo, 3)}`,
  act: num(r.act, 4),
  dev: r.kind === 'form' ? '–' : signed(r.dev),
});

export function protocolHtml(p) {
  const e = (v) => escHtml(String(v ?? '')),
    ok = verdictOk(p),
    line = (k, v) => `<tr><td>${e(k)}</td><td>${e(v)}</td></tr>`;
  const rows = p.results
    .map((r) => {
      const c = cells(r);
      return `<tr><td>${e(charName(r))}</td><td>${c.nom}</td><td>${c.tol}</td><td>${c.act}</td><td>${c.dev}</td><td class="${r.ok ? 'ok' : 'no'}">${r.ok ? 'OK' : e(L('MIMO', 'OUT'))}</td></tr>`;
    })
    .join('');
  return `<!doctype html><meta charset="utf-8"><title>${e(p.file)}</title><style>body{font:14px Arial;margin:24px;color:#1d242b}table{border-collapse:collapse;margin:12px 0}td,th{border:1px solid #9aa3ab;padding:4px 9px;text-align:right}td:first-child{text-align:left}.ok{color:#137a2c}.no{color:#c0181f;font-weight:bold}</style><h2>${e(L('Protokol merania', 'Measurement report'))} · ZEISS PRISMO 7/9/5</h2><table>${line(L('Diel', 'Part'), p.part)}${line(L('Číslo výkresu', 'Drawing number'), p.number)}${line(L('Zákazka', 'Order'), p.order)}${line(L('Meral/a', 'Measured by'), p.by)}${line(L('Dátum', 'Date'), dateText(p.date))}${line(L('Teplota', 'Temperature'), `${num(p.temp, 1)} °C`)}${line(L('Teplotná kompenzácia', 'Temperature compensation'), p.comp ? L('áno', 'yes') : L('nie', 'no'))}</table><table><tr><th>${e(L('Znak', 'Characteristic'))}</th><th>${e(L('Menovitá', 'Nominal'))}</th><th>${e(L('Tolerancia', 'Tolerance'))}</th><th>${e(L('Skutočná', 'Actual'))}</th><th>${e(L('Odchýlka', 'Deviation'))}</th><th></th></tr>${rows}</table><p class="${ok ? 'ok' : 'no'}">${e(ok ? L('Diel vyhovuje', 'Part OK') : L('Diel nevyhovuje', 'Part not OK'))}</p><p>${e(p.note)}</p><p>${e(L('Výučbová simulácia – nie je to skutočný protokol.', 'Training simulation – not a real report.'))}</p>`;
}
