// Stránka #dielna: výrobná linka (postup dielu cez viac strojov – časy, úzke miesto, cena za kus) a prehľad
// výsledkov načítaných zo súborov (.rmt-vysledok.json). Bez servera – všetko sa ukladá do súborov.
import { useState } from 'react';
import { L } from '../core/i18n';
import { dec } from '../core/format';
import { drillTime, lineSummary, millTime, sawTime, turnTime } from '../core/prodLine';
import { machineKind } from '../core/machineKinds';
import { PrefBar } from './common';
import { ResultsOverview, readJsonFiles } from './workshop';
import { downloadText } from '../core/download';

const LINE_TYPE = 'rmt-linka';
const KINDS = () => ({
  saw: L('pílenie', 'sawing'),
  turn: L('sústruženie', 'turning'),
  mill: L('frézovanie', 'milling'),
  drill: L('vŕtanie', 'drilling'),
  manual: L('zadaný čas', 'given time'),
});
// predvolené parametre pre výpočet strojného času podľa druhu operácie
const DEF = {
  saw: { D: 50, rate: 40 },
  turn: { L: 120, D: 50, allowance: 3, ap: 1.5, f: 0.25, vc: 180 },
  mill: { L: 200, D: 16, z: 4, fz: 0.06, vc: 140, passes: 2 },
  drill: { depth: 25, D: 10, f: 0.18, vc: 28, holes: 4 },
  manual: { t: 3 },
};
const PARAMS = () => ({
  saw: [
    ['D', L('Ø tyče (mm)', 'Bar Ø (mm)')],
    ['rate', L('výkon (cm²/min)', 'rate (cm²/min)')],
  ],
  turn: [
    ['L', L('dĺžka (mm)', 'length (mm)')],
    ['D', 'Ø (mm)'],
    ['allowance', L('prídavok (mm)', 'allowance (mm)')],
    ['ap', 'ap (mm)'],
    ['f', L('f (mm/ot)', 'f (mm/rev)')],
    ['vc', 'vc (m/min)'],
  ],
  mill: [
    ['L', L('dráha (mm)', 'path (mm)')],
    ['D', L('Ø frézy (mm)', 'cutter Ø (mm)')],
    ['z', L('zuby', 'teeth')],
    ['fz', 'fz (mm)'],
    ['vc', 'vc (m/min)'],
    ['passes', L('prechody', 'passes')],
  ],
  drill: [
    ['depth', L('hĺbka (mm)', 'depth (mm)')],
    ['D', 'Ø (mm)'],
    ['f', L('f (mm/ot)', 'f (mm/rev)')],
    ['vc', 'vc (m/min)'],
    ['holes', L('diery', 'holes')],
  ],
  manual: [['t', L('čas (min/ks)', 'time (min/pc)')]],
});
const cycleOf = (o) => {
  const p = o.p || {};
  if (o.kind === 'saw') return sawTime(p);
  if (o.kind === 'turn') return turnTime(p);
  if (o.kind === 'mill') return millTime(p);
  if (o.kind === 'drill') return drillTime(p);
  return Math.max(0, +p.t || 0);
};
const kindFor = (id) => {
  const k = machineKind(id);
  return k === 'turn'
    ? 'turn'
    : k === 'mill' || k === 'cncmill'
      ? 'mill'
      : k === 'drill'
        ? 'drill'
        : k === 'saw'
          ? 'saw'
          : 'manual';
};
const EXAMPLE = () => [
  {
    name: L('Delenie tyče', 'Cut bar to length'),
    machine: 'pila',
    kind: 'saw',
    p: { ...DEF.saw },
    setup: 5,
    handling: 0.5,
    rate: 25,
  },
  {
    name: L('Sústruženie', 'Turning'),
    machine: 'sustruh',
    kind: 'turn',
    p: { ...DEF.turn },
    setup: 20,
    handling: 1,
    rate: 38,
  },
  {
    name: L('Frézovanie drážky', 'Milling a slot'),
    machine: 'freza',
    kind: 'mill',
    p: { ...DEF.mill },
    setup: 25,
    handling: 1,
    rate: 40,
  },
  {
    name: L('Vŕtanie dier', 'Drilling holes'),
    machine: 'vrtacka',
    kind: 'drill',
    p: { ...DEF.drill },
    setup: 10,
    handling: 0.5,
    rate: 30,
  },
  {
    name: L('Brúsenie Ø', 'Grinding Ø'),
    machine: 'gulato',
    kind: 'manual',
    p: { t: 4 },
    setup: 15,
    handling: 1,
    rate: 45,
  },
];
const n1 = (v, d = 1) => (Number.isFinite(v) ? dec(v, d) : '–');
const hm = (min) => {
  if (!Number.isFinite(min)) return '–';
  const h = Math.floor(min / 60),
    m = Math.round(min - h * 60);
  return h ? `${h} h ${m} min` : `${m} min`;
};
const num = (v) => {
  const x = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(x) ? x : 0;
};

function LinePanel({ machines }) {
  const [ops, setOps] = useState(EXAMPLE);
  const [batch, setBatch] = useState(50);
  const [material, setMaterial] = useState(4.5);
  const [note, setNote] = useState('');
  const upd = (i, patch) => setOps((os) => os.map((o, k) => (k === i ? { ...o, ...patch } : o)));
  const move = (i, d) =>
    setOps((os) => {
      const j = i + d;
      if (j < 0 || j >= os.length) return os;
      const c = os.slice();
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const calc = ops.map((o) => ({ ...o, cycle: cycleOf(o) }));
  const s = lineSummary(calc, { batch: Math.max(1, Math.round(num(batch))), material: num(material) });
  const name = (id) => machines.find((m) => m.id === id)?.name || id;
  const K = KINDS(),
    P = PARAMS();

  const exportLine = () =>
    downloadText(
      JSON.stringify({ type: LINE_TYPE, v: 1, batch: num(batch), material: num(material), ops }, null, 2),
      'linka.rmt-linka.json',
    );
  const importLine = async (files) => {
    const [f] = await readJsonFiles(files);
    const d = f && f.data;
    if (!d || d.type !== LINE_TYPE || !Array.isArray(d.ops)) {
      setNote(
        L('Súbor nie je výrobná linka (.rmt-linka.json).', 'The file is not a production line (.rmt-linka.json).'),
      );
      return;
    }
    setOps(
      d.ops.slice(0, 30).map((o) => ({
        name: String(o.name || '').slice(0, 80),
        machine: String(o.machine || ''),
        kind: KINDS()[o.kind] ? o.kind : 'manual',
        p: { ...(DEF[o.kind] || DEF.manual), ...(o.p || {}) },
        setup: num(o.setup),
        handling: num(o.handling),
        rate: num(o.rate),
      })),
    );
    if (d.batch) setBatch(d.batch);
    if (d.material != null) setMaterial(d.material);
    setNote(L('Linka načítaná.', 'Line loaded.'));
  };
  const csv = () => {
    const head = [
      L('Operácia', 'Operation'),
      L('Stroj', 'Machine'),
      L('Príprava (min)', 'Setup (min)'),
      L('Čas na kus (min)', 'Time per piece (min)'),
      L('Spolu (min)', 'Total (min)'),
      L('Sadzba (€/h)', 'Rate (€/h)'),
      L('Náklad na kus (€)', 'Cost per piece (€)'),
    ];
    const rows = s.rows.map((r) => [
      r.name,
      name(r.machine),
      r.setup,
      dec(r.unit, 2),
      dec(r.total, 1),
      r.rate,
      dec(r.costPc, 2),
    ]);
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    downloadText(`\ufeff${[head, ...rows].map((r) => r.map(esc).join(';')).join('\r\n')}`, 'linka.csv', 'text/csv');
  };

  return (
    <section className="ws-page mt-6" aria-labelledby="line-h">
      <h2 id="line-h" className="sec-title">
        {L('Výrobná linka', 'Production line')}
      </h2>
      <p className="muted text-sm" style={{ maxWidth: '75ch' }}>
        {L(
          'Zostav postup dielu cez stroje simulátora. Strojné časy sa počítajú z rezných podmienok, k nim sa pripočíta manipulácia a príprava (nastavenie) stroja. Výsledok ukáže úzke miesto, takt, priebežnú dobu dávky a cenu za kus.',
          'Build the routing of a part through the simulator machines. Machine times are computed from the cutting data, plus handling and machine setup. The result shows the bottleneck, takt time, batch lead time and cost per piece.',
        )}
      </p>
      <div className="flex flex-wrap gap-3 items-end mt-4 line-batch">
        <label className="ws-cam-f">
          <span>{L('Dávka (ks)', 'Batch (pcs)')}</span>
          <input type="number" min="1" value={batch} onChange={(e) => setBatch(e.target.value)} />
        </label>
        <label className="ws-cam-f">
          <span>{L('Materiál (€/ks)', 'Material (€/pc)')}</span>
          <input type="number" min="0" step="0.1" value={material} onChange={(e) => setMaterial(e.target.value)} />
        </label>
        <button
          type="button"
          className="btn"
          onClick={() =>
            setOps((os) => [
              ...os,
              {
                name: L('Nová operácia', 'New operation'),
                machine: 'freza',
                kind: 'mill',
                p: { ...DEF.mill },
                setup: 15,
                handling: 1,
                rate: 35,
              },
            ])
          }
        >
          + {L('Operácia', 'Operation')}
        </button>
        <button type="button" className="btn" onClick={() => setOps(EXAMPLE())}>
          {L('Príklad', 'Example')}
        </button>
      </div>

      <div className="line-ops mt-3">
        {ops.map((o, i) => (
          <div key={i} className={`line-op ${i === s.bottle ? 'bottle' : ''}`}>
            <div className="line-op-head">
              <b className="tnum">{(i + 1) * 10}</b>
              <input
                className="line-name"
                value={o.name}
                aria-label={L('Názov operácie', 'Operation name')}
                onChange={(e) => upd(i, { name: e.target.value })}
              />
              <select
                value={o.machine}
                aria-label={L('Stroj', 'Machine')}
                onChange={(e) => {
                  const k = kindFor(e.target.value);
                  upd(i, { machine: e.target.value, kind: k, p: { ...DEF[k] } });
                }}
              >
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                value={o.kind}
                aria-label={L('Výpočet času', 'Time calculation')}
                onChange={(e) => upd(i, { kind: e.target.value, p: { ...DEF[e.target.value] } })}
              >
                {Object.entries(K).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <span className="flex gap-1">
                <button
                  type="button"
                  className="btn"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label={L('Posunúť vyššie', 'Move up')}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => move(i, 1)}
                  disabled={i === ops.length - 1}
                  aria-label={L('Posunúť nižšie', 'Move down')}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setOps((os) => os.filter((_, k) => k !== i))}
                  aria-label={L('Odstrániť operáciu', 'Remove operation')}
                >
                  ✕
                </button>
              </span>
            </div>
            <div className="ws-cam-grid mt-1">
              {P[o.kind].map(([k, label]) => (
                <label key={k} className="ws-cam-f">
                  <span>{label}</span>
                  <input
                    type="number"
                    step="any"
                    value={o.p[k]}
                    onChange={(e) => upd(i, { p: { ...o.p, [k]: num(e.target.value) } })}
                  />
                </label>
              ))}
              <label className="ws-cam-f">
                <span>{L('príprava (min)', 'setup (min)')}</span>
                <input type="number" min="0" value={o.setup} onChange={(e) => upd(i, { setup: num(e.target.value) })} />
              </label>
              <label className="ws-cam-f">
                <span>{L('manipulácia (min/ks)', 'handling (min/pc)')}</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={o.handling}
                  onChange={(e) => upd(i, { handling: num(e.target.value) })}
                />
              </label>
              <label className="ws-cam-f">
                <span>{L('sadzba (€/h)', 'rate (€/h)')}</span>
                <input type="number" min="0" value={o.rate} onChange={(e) => upd(i, { rate: num(e.target.value) })} />
              </label>
            </div>
            <p className="tnum text-xs mt-1 muted">
              {L('strojný čas', 'machine time')} {n1(calc[i].cycle, 2)} min · {L('na kus', 'per piece')}{' '}
              {n1(s.rows[i]?.unit, 2)} min · {n1(s.rows[i]?.costPc, 2)} €/{L('ks', 'pc')}
            </p>
          </div>
        ))}
      </div>

      {s.rows.length > 0 && (
        <div className="line-result mt-4">
          <h3 className="sec-title" style={{ fontSize: 14 }}>
            {L(
              'Vyťaženie strojov (čas na kus voči úzkemu miestu)',
              'Machine utilisation (time per piece vs. bottleneck)',
            )}
          </h3>
          <div className="line-bars" role="list">
            {s.rows.map((r, i) => (
              <div key={i} className="line-bar-row" role="listitem">
                <span className="line-bar-label">
                  {(i + 1) * 10} · {r.name}
                </span>
                <span className="line-bar-track">
                  <i
                    style={{
                      width: `${Math.round(s.util[i] * 100)}%`,
                      background: i === s.bottle ? 'var(--warn)' : 'var(--accent)',
                    }}
                  />
                </span>
                <span className="tnum line-bar-val">
                  {n1(r.unit, 2)} min · {Math.round(s.util[i] * 100)} %
                </span>
              </div>
            ))}
          </div>
          <dl className="line-kpi mt-3">
            <div>
              <dt>{L('Úzke miesto', 'Bottleneck')}</dt>
              <dd>
                {s.rows[s.bottle]?.name} ({name(s.rows[s.bottle]?.machine)})
              </dd>
            </div>
            <div>
              <dt>{L('Takt', 'Takt time')}</dt>
              <dd className="tnum">
                {n1(s.takt, 2)} min · {n1(s.perHour, 1)} {L('ks/h', 'pcs/h')}
              </dd>
            </div>
            <div>
              <dt>{L('Priebežná doba – celá dávka naraz', 'Lead time – whole batch at once')}</dt>
              <dd className="tnum">{hm(s.leadBatch)}</dd>
            </div>
            <div>
              <dt>{L('Priebežná doba – kus po kuse', 'Lead time – one-piece flow')}</dt>
              <dd className="tnum">{hm(s.leadFlow)}</dd>
            </div>
            <div>
              <dt>{L('Cena za kus', 'Cost per piece')}</dt>
              <dd className="tnum">{n1(s.costPc, 2)} €</dd>
            </div>
            <div>
              <dt>{L('Cena dávky', 'Batch cost')}</dt>
              <dd className="tnum">{n1(s.costBatch, 2)} €</dd>
            </div>
          </dl>
          <p className="muted text-xs mt-2" style={{ maxWidth: '75ch' }}>
            {L(
              'Tip: úzke miesto skráti paralelný stroj, lepšie rezné podmienky alebo rozdelenie operácie. Pri malej dávke rozhoduje čas prípravy – porovnaj cenu za kus pri dávke 5 a 500 ks.',
              'Tip: shorten the bottleneck with a parallel machine, better cutting data or by splitting the operation. With small batches the setup time dominates – compare the cost per piece for 5 and 500 pcs.',
            )}
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className="btn" onClick={exportLine}>
          {L('Uložiť linku', 'Save line')}
        </button>
        <label className="btn ws-file">
          {L('Načítať linku…', 'Load line…')}
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              importLine(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
        <button type="button" className="btn" onClick={csv}>
          CSV
        </button>
      </div>
      {note && <p className="muted text-xs mt-1">{note}</p>}
    </section>
  );
}

export default function WorkshopPage({ onBack, machines, tab = 'linka', onTab }) {
  return (
    <main className="menu">
      <div className="menu-inner">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button type="button" className="modern-back" onClick={onBack}>
            ← {L('Menu strojov', 'Machine menu')}
          </button>
          <PrefBar />
        </div>
        <h1 className="menu-title" tabIndex={-1}>
          {L('Dielňa', 'Workshop')}
        </h1>
        <div className="mode-seg mt-3" role="tablist" aria-label={L('Dielňa', 'Workshop')}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'linka'}
            className={tab === 'linka' ? 'on' : ''}
            onClick={() => onTab('linka')}
          >
            {L('Výrobná linka', 'Production line')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'vysledky'}
            className={tab === 'vysledky' ? 'on' : ''}
            onClick={() => onTab('vysledky')}
          >
            {L('Výsledky zo súborov', 'Results from files')}
          </button>
        </div>
        {tab === 'vysledky' ? (
          <section className="ws-page mt-6">
            <p className="muted text-sm" style={{ maxWidth: '75ch' }}>
              {L(
                'Zadávateľ tu načíta súbory výsledkov (.rmt-vysledok.json), ktoré používatelia uložili po vyhodnotení úlohy. Kontrolný súčet odhalí ručne upravené súbory. Prehľad sa dá uložiť ako CSV.',
                'The assigner loads the result files (.rmt-vysledok.json) that users saved after an exercise was assessed. A checksum reveals hand-edited files. The overview can be saved as CSV.',
              )}
            </p>
            <ResultsOverview />
          </section>
        ) : (
          <LinePanel machines={machines} />
        )}
      </div>
    </main>
  );
}
