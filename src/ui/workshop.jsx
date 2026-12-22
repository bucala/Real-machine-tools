// Dielňa v paneli úloh: technologický postup, upnutie a nulovanie, virtuálne meradlá, opotrebenie nástroja,
// údržba, diagnostika porúch, editor úloh zadávateľa, prehľad výsledkov zo súborov a odznaky.
// Všetko beží v prehliadači bez servera; úlohy a výsledky sa prenášajú súbormi JSON alebo odkazom.
import { useEffect, useMemo, useRef, useState } from 'react';
import { L } from '../core/i18n';
import { CUTTING, machineKind } from '../core/machineKinds';
import { CHIP_NAMES, MATERIALS, chipTempName } from '../core/process';
import { FAULTS, REMEDIES, TESTS, faultsFor, pickFault, runTest, scoreDiagnosis, testsFor } from '../core/faults';
import { SHAPES, checkSpeed, clampsFor, planOps, scorePlan } from '../core/techPlan';
import {
  INSTRUMENTS,
  caliperScale,
  judge,
  micrometerScale,
  reading,
  readingCorrect,
  suggestInstrument,
  suitable,
} from '../core/gauges';
import { isDue, maintItems, maintState, markDone } from '../core/maintenance';
import { RESULT_TYPE, newTask, summarize, toB64Url, toCSV, validateTask } from '../core/taskFile';
import { parseAct, parseReq } from './protocol';
import { downloadText } from '../core/download';
import { dec, escHtml as esc } from '../core/format';

const fmt = (v, d = 2) => dec(v, d);
const toNum = (s) => parseFloat(String(s).replace(',', '.'));
export const readJsonFiles = (files) =>
  Promise.all(
    Array.from(files || []).map(
      (f) =>
        new Promise((res) => {
          const rd = new FileReader();
          rd.onload = () => {
            try {
              res({ name: f.name, data: JSON.parse(rd.result) });
            } catch {
              res({ name: f.name, data: null });
            }
          };
          rd.onerror = () => res({ name: f.name, data: null });
          rd.readAsText(f);
        }),
    ),
  );

function Fold({ title, note, children, open = false }) {
  return (
    <details className="ws-fold" open={open}>
      <summary>
        <span>{title}</span>
        {note ? <span className="ws-note">{note}</span> : null}
      </summary>
      <div className="ws-body">{children}</div>
    </details>
  );
}
const Bar = ({ v, warn = 0.66, danger = 0.9 }) => (
  <span className="ws-bar" aria-hidden="true">
    <i
      style={{
        width: `${Math.round(Math.min(1, Math.max(0, v)) * 100)}%`,
        background: v >= danger ? 'var(--danger)' : v >= warn ? 'var(--warn)' : 'var(--accent)',
      }}
    />
  </span>
);

// ---------- technologický postup ----------
function TechPlanPanel({ machine, exam, onReport }) {
  const P = planOps(machine);
  const clamps = clampsFor(machine);
  const cutting = CUTTING.has(machineKind(machine));
  const [plan, setPlan] = useState({ order: [], shape: 'round', clamp: '', mat: 'steel', tool: 'hss', D: 40, n: 0 });
  const [res, setRes] = useState(null);
  const up = (k, v) => {
    setPlan((p) => ({ ...p, [k]: v }));
    setRes(null);
  };
  const move = (i, d) => {
    const o = plan.order.slice(),
      j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    up('order', o);
  };
  const evaluate = () => {
    const r = scorePlan(machine, plan);
    setRes(r);
    if (onReport) onReport({ pct: Math.round(r.pct), order: plan.order });
  };
  const sp = cutting ? checkSpeed(plan) : null;
  const left = Object.keys(P.ops).filter((o) => !plan.order.includes(o));
  return (
    <div className="text-sm" style={{ display: 'grid', gap: 8 }}>
      <p className="muted text-xs">
        {L(
          'Zostav poradie operácií, zvoľ upnutie a rezné podmienky ešte pred obrábaním. Postup sa vyhodnotí a zapíše do výsledku.',
          'Arrange the operations, choose clamping and cutting data before machining. The plan is assessed and written to the result.',
        )}
      </p>
      <ol className="ws-list">
        {plan.order.map((o, i) => (
          <li key={o}>
            <span>
              {i + 1}. {P.ops[o]()}
            </span>
            <span className="flex gap-1">
              <button type="button" className="btn ws-mini" onClick={() => move(i, -1)} aria-label={L('Vyššie', 'Up')}>
                ↑
              </button>
              <button type="button" className="btn ws-mini" onClick={() => move(i, 1)} aria-label={L('Nižšie', 'Down')}>
                ↓
              </button>
              <button
                type="button"
                className="btn ws-mini"
                onClick={() =>
                  up(
                    'order',
                    plan.order.filter((x) => x !== o),
                  )
                }
                aria-label={L('Odobrať', 'Remove')}
              >
                ✕
              </button>
            </span>
          </li>
        ))}
      </ol>
      {left.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {left.map((o) => (
            <button key={o} type="button" className="btn ws-mini" onClick={() => up('order', [...plan.order, o])}>
              + {P.ops[o]()}
            </button>
          ))}
        </div>
      )}
      {clamps && (
        <div className="ws-grid2">
          <label>
            {L('Tvar polotovaru', 'Blank shape')}
            <select className="sel" value={plan.shape} onChange={(e) => up('shape', e.target.value)}>
              {Object.entries(SHAPES()).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            {L('Upnutie', 'Clamping')}
            <select className="sel" value={plan.clamp} onChange={(e) => up('clamp', e.target.value)}>
              <option value="">—</option>
              {Object.entries(clamps).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.name()}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {cutting && (
        <div className="ws-grid2">
          <label>
            {L('Materiál obrobku', 'Workpiece material')}
            <select className="sel" value={plan.mat} onChange={(e) => up('mat', e.target.value)}>
              {Object.entries(MATERIALS()).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            {L('Materiál nástroja', 'Tool material')}
            <select className="sel" value={plan.tool} onChange={(e) => up('tool', e.target.value)}>
              <option value="hss">HSS</option>
              <option value="sk">{L('SK (spekaný karbid)', 'Carbide')}</option>
            </select>
          </label>
          <label>
            {L('Priemer D (mm)', 'Diameter D (mm)')}
            <input
              className="sel"
              type="number"
              min="1"
              value={plan.D}
              onChange={(e) => up('D', toNum(e.target.value))}
            />
          </label>
          <label>
            {L('Otáčky n (ot/min)', 'Speed n (rpm)')}
            <input
              className="sel"
              type="number"
              min="0"
              value={plan.n || ''}
              onChange={(e) => up('n', toNum(e.target.value))}
            />
          </label>
        </div>
      )}
      {cutting && !exam && sp && sp.hi > 0 && (
        <p className="text-xs muted">
          {L('Odporúčané otáčky', 'Recommended speed')}: {Math.round(sp.lo)} – {Math.round(sp.hi)} {L('ot/min', 'rpm')}
        </p>
      )}
      <button type="button" className="btn" onClick={evaluate} disabled={!plan.order.length}>
        {L('Vyhodnotiť postup', 'Assess the plan')}
      </button>
      {res && (
        <div className={`msg ${res.pct >= 75 ? 'msg-run' : res.pct >= 50 ? 'msg-warn' : 'msg-danger'}`} role="status">
          <span className="lamp" />
          <span>
            {L('Postup', 'Plan')}: <b>{Math.round(res.pct)} %</b>
            {res.bad.length > 0 &&
              ` · ${L('nesprávne poradie', 'wrong order')}: ${res.bad.map(([a, b]) => `${P.ops[b]()} ${L('pred', 'before')} ${P.ops[a]()}`).join(', ')}`}
            {res.missing > 0 && ` · ${L('chýbajúce operácie', 'missing operations')}: ${res.missing}`}
            {res.items.find((i) => i.key === 'clamp' && i.pts === 0) &&
              ` · ${L('nevhodné upnutie', 'unsuitable clamping')}`}
            {res.items.find((i) => i.key === 'speed' && i.pts === 0) &&
              ` · ${L('otáčky mimo rozsahu', 'speed out of range')}`}
          </span>
        </div>
      )}
    </div>
  );
}

// ---------- číselníkový odchýlkomer ----------
function Dial({ value, size = 120 }) {
  const a = ((value / 1) * 360 * Math.PI) / 180; // 1 otáčka = 1 mm, 100 dielikov po 0,01
  const c = size / 2,
    r = c - 6;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${fmt(value)} mm`}>
      <circle cx={c} cy={c} r={r} fill="var(--panel-2)" stroke="var(--border)" strokeWidth="3" />
      {Array.from({ length: 100 }, (_, i) => {
        const t = (i / 100) * 2 * Math.PI,
          l = i % 10 ? 5 : 10;
        return (
          <line
            key={i}
            x1={c + Math.sin(t) * r * 0.92}
            y1={c - Math.cos(t) * r * 0.92}
            x2={c + Math.sin(t) * (r * 0.92 - l)}
            y2={c - Math.cos(t) * (r * 0.92 - l)}
            stroke="var(--text)"
            strokeWidth={i % 10 ? 0.7 : 1.4}
          />
        );
      })}
      {[0, 10, 20, 30, 40, 50].map((n) => {
        const t = (n / 100) * 2 * Math.PI;
        return (
          <g key={n}>
            {[t, -t].map((tt, k) => (
              <text
                key={k}
                x={c + Math.sin(tt) * r * 0.62}
                y={c - Math.cos(tt) * r * 0.62 + 4}
                fontSize="9"
                textAnchor="middle"
                fill="var(--muted)"
              >
                {n}
              </text>
            ))}
          </g>
        );
      })}
      <line
        x1={c}
        y1={c}
        x2={c + Math.sin(a) * r * 0.8}
        y2={c - Math.cos(a) * r * 0.8}
        stroke="var(--danger)"
        strokeWidth="2"
      />
      <circle cx={c} cy={c} r="4" fill="var(--text)" />
    </svg>
  );
}

// ---------- upnutie a nulovanie ----------
const rnd = (a, b) => a + Math.random() * (b - a);
function RunoutSim({ onReport }) {
  // štvorčeľusťové skľučovadlo: excentricita obrobku (mm), čeľuste na 0°, 90°, 180°, 270°
  const [e, setE] = useState(() => [rnd(-0.3, 0.3), rnd(-0.3, 0.3)]);
  const [ang, setAng] = useState(0);
  const [step, setStep] = useState(0.05);
  const [done, setDone] = useState(false);
  const tir = 2 * Math.hypot(e[0], e[1]);
  const val = e[0] * Math.cos((ang * Math.PI) / 180) + e[1] * Math.sin((ang * Math.PI) / 180);
  const jaw = (k) => {
    const t = (k * Math.PI) / 2;
    setE(([x, y]) => [x - Math.cos(t) * step, y - Math.sin(t) * step]);
  };
  const finish = () => {
    setDone(true);
    if (onReport) onReport({ kind: 'runout', ok: tir <= 0.02, value: Math.round(tir * 1000) / 1000 });
  };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <p className="text-xs muted">
        {L(
          'Štvorčeľusťové skľučovadlo: otáčaj obrobkom, sleduj odchýlkomer a doťahuj protiľahlé čeľuste, kým hádzanie neklesne pod 0,02 mm.',
          'Four-jaw chuck: rotate the part, watch the indicator and tighten opposite jaws until the runout is below 0.02 mm.',
        )}
      </p>
      <div className="flex items-center gap-3">
        <Dial value={val} />
        <svg
          width="110"
          height="110"
          viewBox="-55 -55 110 110"
          role="img"
          aria-label={L('Čelný pohľad na skľučovadlo', 'Chuck front view')}
        >
          <circle r="50" fill="var(--panel-2)" stroke="var(--border)" />
          {[0, 1, 2, 3].map((k) => (
            <g key={k} transform={`rotate(${-k * 90 - ang})`}>
              <rect x="30" y="-7" width="18" height="14" fill="var(--muted)" />
              <text x="39" y="4" fontSize="9" textAnchor="middle" fill="var(--panel)">
                {k + 1}
              </text>
            </g>
          ))}
          <g transform={`rotate(${-ang})`}>
            <circle cx={e[0] * 60} cy={-e[1] * 60} r="22" fill="var(--accent-soft)" stroke="var(--accent)" />
          </g>
          <circle r="1.5" fill="var(--danger)" />
        </svg>
      </div>
      <label className="text-xs">
        {L('Natočenie obrobku', 'Part rotation')}: {ang}°
        <input
          className="range"
          type="range"
          min="0"
          max="359"
          value={ang}
          onChange={(e2) => setAng(+e2.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-1 items-center">
        <span className="text-xs muted">{L('Doťahovať čeľusť', 'Tighten jaw')}:</span>
        {[0, 1, 2, 3].map((k) => (
          <button key={k} type="button" className="btn ws-mini" disabled={done} onClick={() => jaw(k)}>
            {k + 1}
          </button>
        ))}
        <select
          className="sel ws-inline"
          value={step}
          onChange={(e2) => setStep(+e2.target.value)}
          aria-label={L('Krok', 'Step')}
        >
          <option value={0.1}>0,1 mm</option>
          <option value={0.05}>0,05 mm</option>
          <option value={0.01}>0,01 mm</option>
        </select>
      </div>
      <div className="flex gap-2 items-center">
        <button type="button" className="btn" onClick={finish} disabled={done}>
          {L('Hotovo – zaznamenať', 'Done – record')}
        </button>
        {done && (
          <span className={tir <= 0.02 ? 'ok-text' : 'bad-text'}>
            TIR {fmt(tir, 3)} mm {tir <= 0.02 ? '✓' : '✗'}
          </span>
        )}
      </div>
    </div>
  );
}
function ViseSim({ onReport }) {
  // vyrovnanie zveráka: uhlová chyba pevnej čeľuste (°), odchýlkomer prechádza po čeľusti 0 – 100 mm
  const [th, setTh] = useState(() => rnd(0.05, 0.25) * (Math.random() < 0.5 ? -1 : 1));
  const [x, setX] = useState(0);
  const [done, setDone] = useState(false);
  const dev = (xx) => xx * Math.tan((th * Math.PI) / 180);
  const over = Math.abs(dev(100));
  const tap = (d) => setTh((t) => t + d);
  // nulovanie hranovým snímačom Ø10: skutočná hrana obrobku v súradniciach stroja
  const [edge] = useState(() => Math.round(rnd(-140, -90) * 100) / 100);
  const [pos, setPos] = useState(-160);
  const [jog, setJog] = useState(1);
  const [zero, setZero] = useState(null);
  const touch = pos + 5 >= edge - 1e-9;
  const setZ = (sign) => setZero(Math.round((pos + sign * 5) * 1000) / 1000);
  const finish = () => {
    setDone(true);
    const zErr = zero == null ? null : Math.abs(zero - edge);
    if (onReport)
      onReport({
        kind: 'vise',
        ok: over <= 0.01 && zErr != null && zErr <= 0.01,
        value: Math.round(over * 1000) / 1000,
        zero: zErr,
      });
  };
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <b className="text-xs">1. {L('Vyrovnanie zveráka odchýlkomerom', 'Aligning the vice with a dial indicator')}</b>
      <div className="flex items-center gap-3">
        <Dial value={dev(x)} size={100} />
        <div className="text-xs" style={{ flex: 1 }}>
          <label>
            {L('Poloha odchýlkomeru po čeľusti', 'Indicator position along the jaw')}: {x} mm
            <input className="range" type="range" min="0" max="100" value={x} onChange={(e) => setX(+e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-1 mt-1">
            {[
              [-0.02, '◀◀'],
              [-0.005, '◀'],
              [0.005, '▶'],
              [0.02, '▶▶'],
            ].map(([d, t]) => (
              <button key={t} type="button" className="btn ws-mini" disabled={done} onClick={() => tap(d)}>
                {L('Poklep', 'Tap')} {t}
              </button>
            ))}
          </div>
        </div>
      </div>
      <b className="text-xs">2. {L('Nulovanie osi X hranovým snímačom Ø10', 'Zeroing X with a Ø10 edge finder')}</b>
      <div className="text-xs flex flex-wrap gap-1 items-center">
        <span className="tnum">
          X {L('stroja', 'machine')} {fmt(pos, 3)}
        </span>
        <span className={touch ? 'bad-text' : 'muted'}>
          {touch ? L('snímač vybočil', 'finder kicked out') : L('snímač sa točí sústredne', 'finder runs true')}
        </span>
      </div>
      <div className="flex flex-wrap gap-1 items-center">
        <button
          type="button"
          className="btn ws-mini"
          disabled={done}
          onClick={() => setPos((p) => Math.round((p - jog) * 1000) / 1000)}
        >
          X−
        </button>
        <button
          type="button"
          className="btn ws-mini"
          disabled={done}
          onClick={() => setPos((p) => Math.round((p + jog) * 1000) / 1000)}
        >
          X+
        </button>
        <select
          className="sel ws-inline"
          value={jog}
          onChange={(e) => setJog(+e.target.value)}
          aria-label={L('Krok', 'Step')}
        >
          <option value={10}>10 mm</option>
          <option value={1}>1 mm</option>
          <option value={0.1}>0,1 mm</option>
          <option value={0.01}>0,01 mm</option>
        </select>
        <button type="button" className="btn ws-mini" disabled={done} onClick={() => setZ(1)}>
          {L('Nula = poloha + r', 'Zero = position + r')}
        </button>
        <button type="button" className="btn ws-mini" disabled={done} onClick={() => setZ(-1)}>
          {L('Nula = poloha − r', 'Zero = position − r')}
        </button>
      </div>
      {zero != null && <p className="text-xs tnum">G54 X = {fmt(zero, 3)}</p>}
      <div className="flex gap-2 items-center flex-wrap">
        <button type="button" className="btn" onClick={finish} disabled={done}>
          {L('Hotovo – zaznamenať', 'Done – record')}
        </button>
        {done && (
          <span className="text-xs">
            <span className={over <= 0.01 ? 'ok-text' : 'bad-text'}>
              {L('zverák', 'vice')} {fmt(over, 3)} mm / 100 mm
            </span>{' '}
            ·{' '}
            <span className={zero != null && Math.abs(zero - edge) <= 0.01 ? 'ok-text' : 'bad-text'}>
              {L('chyba nuly', 'zero error')} {zero == null ? '—' : `${fmt(Math.abs(zero - edge), 3)} mm`}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
const CLAMP_STEPS = {
  grind: () => [
    L('Očistiť magnetickú dosku a obrobok od triesok', 'Clean the magnetic chuck and the part'),
    L(
      'Obrobok položiť cez viac pólov, malé diely podoprieť dorazom',
      'Place the part across several poles, back small parts with a stop',
    ),
    L('Zapnúť magnet a skúsiť posunúť obrobok rukou', 'Switch on the magnet and try to move the part by hand'),
    L('Nastaviť nulu dotykom kotúča (iskra) a zdvihnúť', 'Touch off with the wheel (spark) and lift'),
  ],
  form: () => [
    L('Skontrolovať rozmer a hrúbku prírezu', 'Check blank size and thickness'),
    L('Nastaviť doraz podľa výkresu a zaistiť ho', 'Set the stop to the drawing and lock it'),
    L('Plech priložiť k dorazu oboma rohmi', 'Lay the sheet against the stop with both corners'),
    L(
      'Ruky mimo pracovného priestoru, ovládanie oboma rukami / pedálom',
      'Hands outside the danger zone, two-hand / pedal control',
    ),
  ],
  weld: () => [
    L('Očistiť a zbaviť hrany okovín a mastnoty', 'Clean the edges of scale and grease'),
    L('Zložiť diely v prípravku, nastaviť medzeru', 'Fit the parts in the jig, set the gap'),
    L('Pripojiť zemniacu svorku čo najbližšie k zvaru', 'Attach the earth clamp close to the weld'),
    L('Stehovať a skontrolovať pravouhlosť', 'Tack and check squareness'),
  ],
  edm: () => [
    L('Upnúť obrobok na upínací rám, vyrovnať odchýlkomerom', 'Clamp the part on the frame, align with an indicator'),
    L('Vyrovnať drôt / elektródu kolmo', 'Align the wire / electrode perpendicular'),
    L('Nájsť hranu alebo stred dotykom', 'Find an edge or centre by touch'),
    L('Nastaviť nulový bod a výšku výplachu', 'Set the datum and the flushing height'),
  ],
  laser: () => [
    L('Skontrolovať rovinnosť a čistotu tabule', 'Check sheet flatness and cleanliness'),
    L('Založiť tabuľu k dorazom roštu', 'Load the sheet against the grate stops'),
    L('Kalibrácia výšky hlavy (kapacitný snímač)', 'Head height calibration (capacitive sensor)'),
    L('Vystredenie dýzy', 'Nozzle centring'),
  ],
  cmm: () => [
    L('Diel temperovať na 20 °C', 'Soak the part at 20 °C'),
    L('Upnúť bez deformácie, prístupné všetky znaky', 'Fixture without distortion, all features accessible'),
    L('Kalibrovať snímač na referenčnej guli', 'Calibrate the probe on the reference sphere'),
    L('Nasnímať rovinu, priamku a bod (3-2-1)', 'Probe plane, line and point (3-2-1)'),
  ],
  saw: () => [
    L('Materiál upnúť do zveráka nakrátko', 'Clamp the stock short in the vice'),
    L('Nastaviť dĺžku dorazom a zaistiť', 'Set the length with the stop and lock it'),
    L('Skontrolovať napnutie a smer zubov listu', 'Check blade tension and tooth direction'),
  ],
};
function ClampPanel({ machine, onReport }) {
  const k = machineKind(machine);
  const [checked, setChecked] = useState({});
  if (k === 'turn') return <RunoutSim onReport={onReport} />;
  if (k === 'mill' || k === 'cncmill' || k === 'drill' || k === 'shape') return <ViseSim onReport={onReport} />;
  const steps = (CLAMP_STEPS[k] || CLAMP_STEPS.form)();
  const all = steps.every((_, i) => checked[i]);
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      {steps.map((s, i) => (
        <label key={i} className="text-sm flex gap-2 items-start">
          <input
            type="checkbox"
            checked={!!checked[i]}
            onChange={(e) => {
              const n = { ...checked, [i]: e.target.checked };
              setChecked(n);
              if (onReport && steps.every((_, j) => n[j])) onReport({ kind: 'steps', ok: true });
            }}
          />
          <span>{s}</span>
        </label>
      ))}
      {all && <span className="ok-text text-xs">✓ {L('Upnutie pripravené', 'Clamping ready')}</span>}
    </div>
  );
}

// ---------- meradlá ----------
function CaliperSvg({ value }) {
  const s = caliperScale(value),
    k = 11,
    start = Math.max(0, s.mm - 6),
    w = 62 * k;
  const x0 = (s.value - start) * k + 10;
  return (
    <svg
      viewBox={`0 0 ${w + 20} 74`}
      width={w + 20}
      height="74"
      role="img"
      aria-label={L('Stupnica posuvného meradla', 'Caliper scale')}
    >
      <rect x="0" y="6" width={w + 20} height="30" fill="var(--panel-2)" stroke="var(--border)" />
      {Array.from({ length: 63 }, (_, i) => {
        const mm = start + i,
          x = i * k + 10;
        return (
          <g key={i}>
            <line
              x1={x}
              y1="36"
              x2={x}
              y2={mm % 10 === 0 ? 18 : mm % 5 === 0 ? 24 : 28}
              stroke="var(--text)"
              strokeWidth="0.8"
            />
            {mm % 10 === 0 && (
              <text x={x} y="15" fontSize="8" textAnchor="middle" fill="var(--text)">
                {mm / 10}
              </text>
            )}
          </g>
        );
      })}
      <rect x={x0 - 4} y="36" width={49 * k + 8} height="30" fill="var(--accent-soft)" stroke="var(--border)" />
      {Array.from({ length: 51 }, (_, j) => {
        const x = x0 + j * 0.98 * k;
        const match = j === s.vern;
        return (
          <g key={j}>
            <line
              x1={x}
              y1="36"
              x2={x}
              y2={j % 5 === 0 ? 50 : 44}
              stroke={match ? 'var(--danger)' : 'var(--text)'}
              strokeWidth={match ? 1.4 : 0.7}
            />
            {j % 5 === 0 && (
              <text x={x} y="60" fontSize="7" textAnchor="middle" fill="var(--muted)">
                {j / 5}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
function MicrometerSvg({ value }) {
  const s = micrometerScale(value),
    k = 12,
    start = Math.max(0, s.mm - 8);
  const xe = (s.mm + (s.half ? 0.5 : 0) - start) * k + 10;
  return (
    <svg viewBox="0 0 230 90" width="100%" role="img" aria-label={L('Stupnica mikrometra', 'Micrometer scale')}>
      <rect x="0" y="30" width={xe + 6} height="30" fill="var(--panel-2)" stroke="var(--border)" />
      <line x1="0" y1="45" x2={xe + 6} y2="45" stroke="var(--text)" />
      {Array.from({ length: 2 * (s.mm - start) + 2 }, (_, i) => {
        const v = start + i / 2,
          x = (v - start) * k + 10;
        if (x > xe + 0.5) return null;
        const whole = i % 2 === 0;
        return (
          <g key={i}>
            <line x1={x} y1="45" x2={x} y2={whole ? 35 : 55} stroke="var(--text)" strokeWidth="0.8" />
            {whole && v % 5 === 0 && (
              <text x={x} y="28" fontSize="8" textAnchor="middle" fill="var(--text)">
                {v}
              </text>
            )}
          </g>
        );
      })}
      <rect x={xe + 6} y="14" width="70" height="62" rx="4" fill="var(--accent-soft)" stroke="var(--border)" />
      {Array.from({ length: 11 }, (_, i) => {
        const d = (s.drum + i - 5 + 50) % 50,
          y = 45 - (i - 5) * 6;
        return (
          <g key={i}>
            <line
              x1={xe + 6}
              y1={y}
              x2={xe + (d % 5 === 0 ? 22 : 16)}
              y2={y}
              stroke={i === 5 ? 'var(--danger)' : 'var(--text)'}
              strokeWidth="0.8"
            />
            {d % 5 === 0 && (
              <text x={xe + 26} y={y + 3} fontSize="8" fill="var(--muted)">
                {d}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
function GaugeRow({ c, idx, exam, onResult }) {
  const req = parseReq(c.label),
    act = parseAct(c.actual);
  const tolW = req ? req.hi - req.lo : 0;
  const [inst, setInst] = useState(() => suggestInstrument(tolW));
  const [shown, setShown] = useState(false);
  const [entry, setEntry] = useState('');
  const [verdict, setVerdict] = useState('');
  const [out, setOut] = useState(null);
  if (!req || !act) return null;
  const value = act.v;
  const ok = suitable(inst, tolW);
  const check = () => {
    let r;
    if (inst === 'limit') {
      const j = judge(value, req, inst);
      r = { read: true, verdictOk: (verdict === 'ok') === j.ok, inTol: j.ok };
    } else {
      const v = toNum(entry);
      const right = Number.isFinite(v) && readingCorrect(v, value, inst);
      const inTol = judge(value, req, inst).ok;
      r = { read: right, verdictOk: (verdict === 'ok') === inTol, inTol, reading: reading(value, inst) };
    }
    r.suitable = ok;
    setOut(r);
    onResult(idx, r);
  };
  return (
    <div className="ws-gauge">
      <div className="text-sm">
        <b>{c.label}</b>
      </div>
      <div className="flex gap-1 items-center flex-wrap">
        <select
          className="sel ws-inline"
          value={inst}
          onChange={(e) => {
            setInst(e.target.value);
            setShown(false);
            setOut(null);
          }}
          aria-label={L('Meradlo', 'Instrument')}
        >
          {['caliper', 'micrometer', 'depth', 'limit', 'ruler'].map((i) => (
            <option key={i} value={i}>
              {INSTRUMENTS[i].name()}
            </option>
          ))}
        </select>
        <button type="button" className="btn ws-mini" onClick={() => setShown(true)}>
          {L('Priložiť meradlo', 'Apply instrument')}
        </button>
      </div>
      {!ok && !exam && (
        <p className="text-xs bad-text">
          {L(
            'Rozlíšenie meradla je na túto toleranciu príliš hrubé (pravidlo 1/10).',
            'The instrument resolution is too coarse for this tolerance (1/10 rule).',
          )}
        </p>
      )}
      {shown && (
        <div style={{ marginTop: 6 }}>
          {inst === 'micrometer' ? (
            <MicrometerSvg value={reading(value, inst)} />
          ) : inst === 'limit' ? (
            <p className="text-sm">
              {L('Strana DOBRÁ', 'GO side')}:{' '}
              <b>{judge(value, req, inst).go ? L('prejde', 'passes') : L('neprejde', 'does not pass')}</b> ·{' '}
              {L('strana ZLÁ', 'NO-GO side')}:{' '}
              <b>{judge(value, req, inst).nogo ? L('neprejde', 'does not pass') : L('prejde', 'passes')}</b>
            </p>
          ) : inst === 'ruler' ? (
            <p className="text-sm tnum">≈ {fmt(reading(value, inst), 1)} mm</p>
          ) : (
            <div className="ws-scroll" ref={(el) => el && (el.scrollLeft = 40)}>
              <CaliperSvg value={reading(value, inst)} />
            </div>
          )}
          <div className="flex gap-1 items-center flex-wrap mt-1">
            {inst !== 'limit' && (
              <input
                className="sel ws-inline"
                style={{ width: 100 }}
                inputMode="decimal"
                placeholder={L('odčítaná hodnota', 'reading')}
                value={entry}
                onChange={(e) => setEntry(e.target.value)}
                aria-label={L('Odčítaná hodnota v mm', 'Reading in mm')}
              />
            )}
            <select
              className="sel ws-inline"
              value={verdict}
              onChange={(e) => setVerdict(e.target.value)}
              aria-label={L('Rozhodnutie', 'Verdict')}
            >
              <option value="">{L('rozhodnutie…', 'verdict…')}</option>
              <option value="ok">{L('vyhovuje', 'conforms')}</option>
              <option value="bad">{L('nevyhovuje', 'does not conform')}</option>
            </select>
            <button type="button" className="btn ws-mini" onClick={check} disabled={!verdict}>
              {L('Zapísať', 'Record')}
            </button>
          </div>
          {out && (
            <p className="text-xs">
              {inst !== 'limit' && (
                <span className={out.read ? 'ok-text' : 'bad-text'}>
                  {out.read
                    ? L('odčítanie správne', 'reading correct')
                    : `${L('správne odčítanie', 'correct reading')} ${fmt(out.reading, inst === 'micrometer' ? 2 : 2)}`}
                </span>
              )}{' '}
              <span className={out.verdictOk ? 'ok-text' : 'bad-text'}>
                {out.verdictOk
                  ? L('rozhodnutie správne', 'verdict correct')
                  : L('rozhodnutie nesprávne', 'verdict wrong')}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
function GaugePanel({ checks, exam, onReport }) {
  const res = useRef({});
  const rows = checks.filter((c) => parseReq(c.label) && parseAct(c.actual));
  if (!rows.length)
    return (
      <p className="text-xs muted">
        {L(
          'Táto úloha nemá kótované rozmery s toleranciou na meranie.',
          'This exercise has no toleranced dimensions to measure.',
        )}
      </p>
    );
  const onResult = (i, r) => {
    res.current[i] = r;
    const all = Object.values(res.current);
    if (onReport)
      onReport({
        n: all.length,
        read: all.filter((x) => x.read).length,
        verdict: all.filter((x) => x.verdictOk).length,
        suitable: all.filter((x) => x.suitable).length,
      });
  };
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <p className="text-xs muted">
        {L(
          'Vyber meradlo podľa tolerancie, prilož ho na hotový obrobok, odčítaj hodnotu zo stupnice a rozhodni, či rozmer vyhovuje výkresu.',
          'Choose an instrument for the tolerance, apply it to the finished part, read the scale and decide whether the dimension conforms.',
        )}
      </p>
      {checks.map((c, i) =>
        parseReq(c.label) && parseAct(c.actual) ? (
          <GaugeRow key={`${i}-${c.label}`} c={c} idx={i} exam={exam} onResult={onResult} />
        ) : null,
      )}
    </div>
  );
}

// ---------- opotrebenie nástroja, chvenie, triesky ----------
function WearPanel({ apiRef, onWorn }) {
  const [p, setP] = useState(null);
  useEffect(() => {
    const tick = () => {
      try {
        setP(apiRef.current.process ? apiRef.current.process() : null);
      } catch {
        setP(null);
      }
    };
    tick();
    const h = setInterval(tick, 500);
    return () => clearInterval(h);
  }, [apiRef]);
  const critical = p?.level === 'critical';
  useEffect(() => onWorn(critical), [critical]);
  if (!p) return null;
  const used = Math.min(1.5, p.used || 0);
  return (
    <Fold title={L('Nástroj, chvenie a triesky', 'Tool, chatter and chips')} note={critical ? '⚠' : ''}>
      <div className="text-sm ws-kv">
        <span>{L('Nástroj', 'Tool')}</span>
        <span>
          {p.tool === 'sk' ? L('SK (spekaný karbid)', 'carbide') : 'HSS'} · vc {Math.round(p.vc || 0)} m/min
        </span>
        <span>{L('Trvanlivosť pri vc', 'Tool life at vc')}</span>
        <span>{Number.isFinite(p.life) ? `${fmt(p.life, 1)} min` : '—'}</span>
        <span>{L('Spotrebované', 'Used')}</span>
        <span>
          <Bar v={used} /> {Math.round(used * 100)} %
        </span>
        <span>{L('Opotrebenie chrbta VB', 'Flank wear VB')}</span>
        <span className={p.level === 'ok' ? '' : p.level === 'worn' ? 'warn-text' : 'bad-text'}>{fmt(p.VB, 2)} mm</span>
        <span>{L('Vplyv na rozmer', 'Effect on size')}</span>
        <span>
          +{fmt(p.dR * 2, 3)} mm {L('na priemere', 'on diameter')}
        </span>
        <span>{L('Drsnosť Ra', 'Roughness Ra')}</span>
        <span>{fmt(p.Ra, 2)} µm</span>
        <span>{L('Zaťaženie vretena', 'Spindle load')}</span>
        <span>
          <Bar v={(p.load || 0) / 100} /> {Math.round(p.load || 0)} %
        </span>
        <span>{L('Chvenie', 'Chatter')}</span>
        <span className={p.chatter > 0 ? 'bad-text' : ''}>
          <Bar v={p.chatter} warn={0.01} />{' '}
          {p.chatter > 0
            ? L('áno – zníž hĺbku, podopri obrobok, zmeň otáčky', 'yes – reduce depth, support the part, change speed')
            : L('stabilný rez', 'stable cut')}
        </span>
        <span>{L('Trieska', 'Chip')}</span>
        <span>
          <i
            className="ws-swatch"
            style={{ background: `#${(p.chip?.color ?? 0xbfc4c8).toString(16).padStart(6, '0')}` }}
          />{' '}
          {p.chip ? `${CHIP_NAMES()[p.chip.form]} · ${chipTempName(p.mat, p.chip.temp)}` : '—'}
        </span>
      </div>
      <div className="flex gap-2 mt-2 flex-wrap items-center">
        <button
          type="button"
          className="btn ws-mini"
          onClick={() => apiRef.current.replaceTool && apiRef.current.replaceTool()}
        >
          {L('Vymeniť / preostriť nástroj', 'Replace / regrind the tool')}
        </button>
        {apiRef.current.setToolMat && (
          <select
            className="sel ws-inline"
            value={p.tool}
            onChange={(e) => apiRef.current.setToolMat(e.target.value)}
            aria-label={L('Materiál nástroja', 'Tool material')}
          >
            <option value="hss">HSS</option>
            <option value="sk">{L('SK', 'Carbide')}</option>
          </select>
        )}
        <select
          className="sel ws-inline"
          value={p.speedup}
          onChange={(e) => apiRef.current.setWearSpeed && apiRef.current.setWearSpeed(+e.target.value)}
          aria-label={L('Zrýchlenie opotrebenia', 'Wear acceleration')}
        >
          <option value={1}>{L('skutočný čas', 'real time')}</option>
          <option value={10}>{L('opotrebenie ×10', 'wear ×10')}</option>
          <option value={60}>{L('opotrebenie ×60', 'wear ×60')}</option>
        </select>
      </div>
      <p className="text-xs muted mt-1">
        {L(
          'Model: Taylorova trvanlivosť, VB rastie so zábehom a koncom životnosti; tupý nôž zväčšuje rozmer, zhoršuje drsnosť a zaťažuje vreteno. Hodnoty sú orientačné.',
          'Model: Taylor tool life; VB grows with running-in and end of life; a blunt tool increases size, worsens roughness and loads the spindle. Values are indicative.',
        )}
      </p>
    </Fold>
  );
}

// ---------- údržba ----------
function MaintPanel({ machine, apiRef, onDue }) {
  const items = maintItems(machine);
  const [st, setSt] = useState(() => maintState(machine));
  const due = items.filter((i) => isDue(i, st[i.id]));
  useEffect(() => {
    if (apiRef?.current?.setMaintOverdue) apiRef.current.setMaintOverdue(due.length > 0);
    onDue(due.length);
  }, [due.length]);
  if (!items.length) return null;
  return (
    <Fold
      title={L('Údržba stroja', 'Machine maintenance')}
      note={due.length ? `${due.length} ${L('čaká', 'due')}` : '✓'}
    >
      <div style={{ display: 'grid', gap: 6 }}>
        {items.map((i) => {
          const d = isDue(i, st[i.id]);
          return (
            <label key={i.id} className="text-sm flex gap-2 items-start">
              <input type="checkbox" checked={!d} onChange={() => d && setSt(markDone(machine, i.id))} />
              <span>
                {i.label()}{' '}
                <span className="muted text-xs">· {i.days === 1 ? L('denne', 'daily') : L('týždenne', 'weekly')}</span>
              </span>
            </label>
          );
        })}
        {due.length > 0 ? (
          <p className="text-xs warn-text">
            {L(
              'Zanedbaná údržba zrýchľuje opotrebenie nástroja a zapíše sa do výsledku úlohy.',
              'Neglected maintenance speeds up tool wear and is written to the task result.',
            )}
          </p>
        ) : (
          <p className="text-xs ok-text">{L('Údržba je aktuálna.', 'Maintenance is up to date.')}</p>
        )}
      </div>
    </Fold>
  );
}

// ---------- poruchy a diagnostika ----------
function FaultPanel({ machine, fault: given, onReport }) {
  const [fault, setFault] = useState(given || null);
  const [log, setLog] = useState([]);
  const [guess, setGuess] = useState('');
  const [remedy, setRemedy] = useState('');
  const [res, setRes] = useState(null);
  useEffect(() => {
    if (given) {
      setFault(given);
      setLog([]);
      setRes(null);
    }
  }, [given]);
  const avail = faultsFor(machine),
    tests = testsFor(machine);
  if (!avail.length) return null;
  const start = () => {
    setFault(pickFault(machine));
    setLog([]);
    setGuess('');
    setRemedy('');
    setRes(null);
  };
  const run = (t) => {
    if (res || log.some((l) => l.t === t)) return;
    setLog((l) => [...l, { t, ...runTest(fault, t) }]);
  };
  const close = () => {
    const r = scoreDiagnosis({ fault, guess, remedy, tests: log.map((l) => l.t) });
    setRes(r);
    if (onReport) onReport({ fault, guess, remedy, pts: r.pts, minutes: r.minutes });
  };
  const minutes = log.reduce((s, l) => s + l.min, 0);
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {!fault ? (
        <>
          <p className="text-xs muted">
            {L(
              'Stroj dostane skrytú poruchu. Z príznakov a meraní urči príčinu a nápravu – každé meranie stojí čas. Zadávateľ môže poruchu predpísať v úlohe.',
              'The machine gets a hidden fault. Find the cause and remedy from symptoms and measurements – each check costs time. The assigner can prescribe the fault in a task.',
            )}
          </p>
          <button type="button" className="btn" onClick={start}>
            {L('Nácvik: náhodná skrytá porucha', 'Practice: random hidden fault')}
          </button>
        </>
      ) : (
        <>
          <div className="msg msg-warn" role="status">
            <span className="lamp" />
            <span>
              <b>{L('Hlásenie obsluhy', 'Operator report')}:</b> {FAULTS[fault].symptom()}
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {tests.map((t) => (
              <button
                key={t}
                type="button"
                className={`btn ws-mini ${log.some((l) => l.t === t) ? 'active' : ''}`}
                onClick={() => run(t)}
                disabled={!!res}
              >
                {TESTS[t].label()} · {TESTS[t].min} min
              </button>
            ))}
          </div>
          {log.length > 0 && (
            <ul className="ws-log">
              {log.map((l) => (
                <li key={l.t}>
                  <span>{TESTS[l.t].label()}</span>
                  <b className={res && l.abnormal ? 'bad-text' : ''}>{l.text}</b>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs muted tnum">
            {L('Čas diagnostiky', 'Diagnosis time')}: {minutes} min
          </p>
          <select
            className="sel"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            disabled={!!res}
            aria-label={L('Príčina', 'Cause')}
          >
            <option value="">{L('Príčina…', 'Cause…')}</option>
            {avail.map((f) => (
              <option key={f} value={f}>
                {FAULTS[f].name()}
              </option>
            ))}
          </select>
          <select
            className="sel"
            value={remedy}
            onChange={(e) => setRemedy(e.target.value)}
            disabled={!!res}
            aria-label={L('Náprava', 'Remedy')}
          >
            <option value="">{L('Náprava…', 'Remedy…')}</option>
            {avail.map((f) => (
              <option key={f} value={f}>
                {REMEDIES[f]()}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn active"
              style={{ flex: 1 }}
              onClick={close}
              disabled={!guess || !remedy || !!res}
            >
              {L('Uzavrieť diagnostiku', 'Close the diagnosis')}
            </button>
            {!given && (
              <button type="button" className="btn" onClick={start}>
                {L('Nová porucha', 'New fault')}
              </button>
            )}
          </div>
          {res && (
            <div
              className={`msg ${res.pts >= 80 ? 'msg-run' : res.pts >= 60 ? 'msg-warn' : 'msg-danger'}`}
              role="status"
            >
              <span className="lamp" />
              <span>
                {res.cause
                  ? L('Príčina správne.', 'Cause correct.')
                  : `${L('Skutočná príčina', 'Actual cause')}: ${FAULTS[fault].name()}.`}{' '}
                {res.fix
                  ? L('Náprava správne.', 'Remedy correct.')
                  : `${L('Správna náprava', 'Correct remedy')}: ${REMEDIES[fault]()}.`}{' '}
                <b>{res.pts} / 100</b> · {res.minutes} min
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ---------- odznaky ----------
const BADGE_KEY = 'rmt-badges';
const BADGES = {
  first: { icon: '★', name: () => L('Prvá vyhodnotená úloha', 'First assessed task') },
  flawless: { icon: '◆', name: () => L('Bez chyby (100 %, bez varovaní)', 'Flawless (100 %, no warnings)') },
  exam: { icon: '🎓', name: () => L('Skúška zvládnutá na 1 alebo 2', 'Exam passed with grade 1 or 2') },
  fast: {
    icon: '⏱',
    name: () => L('Rýchlo a presne (do polovice limitu, ≥ 90 %)', 'Fast and accurate (within half the limit, ≥ 90 %)'),
  },
  plan: { icon: '☰', name: () => L('Technológ – postup na 100 %', 'Process planner – plan at 100 %') },
  metro: { icon: '⌖', name: () => L('Metrológ – všetky merania správne', 'Metrologist – all measurements correct') },
  diag: { icon: '⚙', name: () => L('Diagnostik – porucha nájdená', 'Diagnostician – fault found') },
  maint: { icon: '✓', name: () => L('Údržba vykonaná pred prácou', 'Maintenance done before work') },
};
function readBadges() {
  try {
    return JSON.parse(localStorage.getItem(BADGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
export function award(ids) {
  const b = readBadges(),
    now = new Date().toISOString(),
    fresh = [];
  ids.forEach((id) => {
    if (BADGES[id] && !b[id]) {
      b[id] = now;
      fresh.push(id);
    }
  });
  try {
    localStorage.setItem(BADGE_KEY, JSON.stringify(b));
  } catch {
    /* bez uloženia */
  }
  return fresh;
}
export function BadgeRow({ fresh = [] }) {
  const b = readBadges();
  const got = Object.keys(BADGES).filter((k) => b[k]);
  if (!got.length) return null;
  return (
    <div className="ws-badges" aria-label={L('Odznaky', 'Badges')}>
      {got.map((k) => (
        <span key={k} className={`ws-badge ${fresh.includes(k) ? 'new' : ''}`} title={BADGES[k].name()}>
          {BADGES[k].icon} <span className="sr-only">{BADGES[k].name()}</span>
        </span>
      ))}
    </div>
  );
}

// ---------- osvedčenie ----------
export function buildCertificate(d) {
  return `<!doctype html><html lang="${L('sk', 'en')}"><meta charset="utf-8"><title>${esc(L('Osvedčenie', 'Certificate'))}</title>
<style>body{font-family:Georgia,serif;margin:0;background:#f3f1ea}main{max-width:820px;margin:40px auto;background:#fff;border:10px double #5a6b4a;padding:48px 56px;text-align:center}
h1{font-size:40px;margin:0 0 6px;letter-spacing:.06em}h2{font-weight:normal;margin:0 0 28px;color:#555}.name{font-size:30px;border-bottom:1px solid #999;display:inline-block;padding:0 30px 4px;margin:16px 0}
table{margin:24px auto;border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px}td{padding:4px 12px;text-align:left}td:first-child{color:#666}
.sign{display:flex;justify-content:space-between;margin-top:56px;font-family:Arial,sans-serif;font-size:13px}.sign div{border-top:1px solid #333;padding-top:4px;width:40%}
small{color:#888;font-family:Arial,sans-serif}@media print{body{background:#fff}main{margin:0}}</style>
<main><h1>${esc(L('OSVEDČENIE', 'CERTIFICATE'))}</h1><h2>Real machine tools · ${esc(L('skúška na simulátore', 'simulator exam'))}</h2>
<p>${esc(L('Potvrdzujeme, že', 'This certifies that'))}</p><div class="name">${esc(d.user || '………………………')}</div>
<p>${esc(L('úspešne vykonal(a) skúšobnú úlohu', 'has successfully completed the exam task'))}</p><p><b>${esc(d.task)}</b></p>
<table><tr><td>${esc(L('Stroj', 'Machine'))}</td><td>${esc(d.machine)}</td></tr><tr><td>${esc(L('Hodnotenie', 'Score'))}</td><td><b>${Math.round(d.pct)} % · ${esc(L('známka', 'grade'))} ${d.grade}</b></td></tr>
<tr><td>${esc(L('Čas', 'Time'))}</td><td>${Math.floor(d.secs / 60)}:${String(d.secs % 60).padStart(2, '0')}</td></tr><tr><td>${esc(L('Dátum', 'Date'))}</td><td>${esc(d.date)}</td></tr></table>
<div class="sign"><div>${esc(L('Podpis používateľa', 'User signature'))}</div><div>${esc(L('Podpis zadávateľa', 'Assigner signature'))}</div></div>
<p><small>${esc(L('Kontrolný súčet výsledku', 'Result checksum'))}: ${esc(d.sum)} · ${esc(L('Simulátor nenahrádza odbornú prax.', 'The simulator does not replace practical training.'))}</small></p></main></html>`;
}

// ---------- editor úloh zadávateľa a prehľad výsledkov ----------
function TaskEditor({ machine, tasks, measure, onUse }) {
  const [t, setT] = useState(() => newTask(machine, tasks[0]?.id || ''));
  const [msg, setMsg] = useState('');
  const base = tasks.find((x) => x.id === t.base);
  const baseChecks = useMemo(() => {
    if (!base) return [];
    try {
      return base.checks(measure() || {});
    } catch {
      return [];
    }
  }, [t.base]);
  const up = (k, v) => setT((o) => ({ ...o, [k]: v }));
  const setReq = (i, k, v) =>
    setT((o) => {
      const reqs = o.reqs.filter((r) => r.i !== i);
      const prev = o.reqs.find((r) => r.i === i) || { i };
      const pr = parseReq(baseChecks[i]?.label || '');
      const r = { ...(pr ? { lo: pr.lo, hi: pr.hi, nom: pr.nom } : {}), ...prev, [k]: v };
      return { ...o, reqs: [...reqs, r].sort((a, b) => a.i - b.i) };
    });
  const errs = validateTask(t);
  const link = () => `${window.location.origin}${window.location.pathname}#${machine}/zadanie=${toB64Url(t)}`;
  const flash = (s) => {
    setMsg(s);
    setTimeout(() => setMsg(''), 5000);
  };
  const faults = faultsFor(machine);
  return (
    <div style={{ display: 'grid', gap: 8 }} className="text-sm">
      <p className="text-xs muted">
        {L(
          'Zadávateľ vytvorí vlastnú úlohu zo vzorovej: zmení zadanie, tolerancie, limit a podmienky. Úloha sa uloží do súboru alebo odkazu – bez servera.',
          'The assigner creates a custom task from a template: changes the brief, tolerances, limit and conditions. The task is saved to a file or a link – no server.',
        )}
      </p>
      <label>
        {L('Vzorová úloha (výkres a polotovar)', 'Template task (drawing and blank)')}
        <select className="sel" value={t.base} onChange={(e) => setT({ ...t, base: e.target.value, reqs: [] })}>
          {tasks.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title()}
            </option>
          ))}
        </select>
      </label>
      <label>
        {L('Názov', 'Title')}
        <input
          className="sel"
          value={t.title}
          placeholder={base ? base.title() : ''}
          onChange={(e) => up('title', e.target.value)}
        />
      </label>
      <label>
        {L('Zadanie', 'Brief')}
        <textarea
          className="sel"
          rows={3}
          value={t.desc}
          placeholder={base ? base.desc() : ''}
          onChange={(e) => up('desc', e.target.value)}
        />
      </label>
      {baseChecks.length > 0 && (
        <div>
          <b className="text-xs">{L('Požiadavky a tolerancie', 'Requirements and tolerances')}</b>
          {baseChecks.map((c, i) => {
            const pr = parseReq(c.label),
              r = t.reqs.find((x) => x.i === i) || {};
            return (
              <div key={i} className="ws-req">
                <label className="flex gap-2 items-start">
                  <input
                    type="checkbox"
                    checked={r.use !== false}
                    onChange={(e) => setReq(i, 'use', e.target.checked)}
                  />
                  <span>{c.label}</span>
                </label>
                {pr && r.use !== false && (
                  <div className="flex gap-1 items-center text-xs">
                    {[
                      ['nom', L('menovitá', 'nominal')],
                      ['lo', L('dolná', 'lower')],
                      ['hi', L('horná', 'upper')],
                    ].map(([k, lab]) => (
                      <label key={k} className="flex gap-1 items-center">
                        {lab}
                        <input
                          className="sel ws-inline"
                          style={{ width: 76 }}
                          type="number"
                          step="any"
                          value={r[k] ?? pr[k]}
                          onChange={(e) => setReq(i, k, toNum(e.target.value))}
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="ws-grid2">
        <label>
          {L('Časový limit (min)', 'Time limit (min)')}
          <input
            className="sel"
            type="number"
            min="1"
            value={t.timeLimit ?? ''}
            onChange={(e) => up('timeLimit', e.target.value ? toNum(e.target.value) : null)}
          />
        </label>
        <label>
          {L('Skrytá porucha', 'Hidden fault')}
          <select className="sel" value={t.fault || ''} onChange={(e) => up('fault', e.target.value || null)}>
            <option value="">{L('žiadna', 'none')}</option>
            {faults.map((f) => (
              <option key={f} value={f}>
                {FAULTS[f].name()}
              </option>
            ))}
          </select>
        </label>
      </div>
      {[
        [
          'exam',
          L('Skúškový režim (bez nápovedy, hodnotenie po odovzdaní)', 'Exam mode (no hints, assessed on submission)'),
        ],
        ['plan', L('Vyžadovať technologický postup', 'Require a process plan')],
        ['clamp', L('Vyžadovať upnutie a nulovanie', 'Require clamping and zeroing')],
      ].map(([k, lab]) => (
        <label key={k} className="flex gap-2 items-start">
          <input type="checkbox" checked={!!t[k]} onChange={(e) => up(k, e.target.checked)} />
          <span>{lab}</span>
        </label>
      ))}
      <label>
        {L('Zadávateľ', 'Assigner')}
        <input className="sel" value={t.assigner} onChange={(e) => up('assigner', e.target.value)} />
      </label>
      {errs.length > 0 && <p className="text-xs bad-text">{errs.join(' ')}</p>}
      <div className="flex gap-1 flex-wrap">
        <button
          type="button"
          className="btn"
          disabled={errs.length > 0}
          onClick={() =>
            downloadText(
              JSON.stringify({ ...t, created: new Date().toISOString() }, null, 2),
              `uloha-${machine}-${t.base}.rmt.json`,
            )
          }
        >
          {L('Stiahnuť úlohu', 'Download task')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={errs.length > 0}
          onClick={() => {
            try {
              navigator.clipboard.writeText(link());
              flash(L('Odkaz je v schránke.', 'The link is on the clipboard.'));
            } catch {
              flash(link());
            }
          }}
        >
          {L('Kopírovať odkaz', 'Copy link')}
        </button>
        <button type="button" className="btn" disabled={errs.length > 0} onClick={() => onUse(t)}>
          {L('Vyskúšať', 'Try it')}
        </button>
      </div>
      {msg && (
        <p className="text-xs muted" role="status" style={{ wordBreak: 'break-all' }}>
          {msg}
        </p>
      )}
    </div>
  );
}
export function ResultsOverview() {
  const [rows, setRows] = useState([]);
  const [bad, setBad] = useState([]);
  const load = async (files) => {
    const got = await readJsonFiles(files);
    const ok = got.filter((g) => g.data && g.data.type === RESULT_TYPE).map((g) => g.data);
    setBad(got.filter((g) => !g.data || g.data.type !== RESULT_TYPE).map((g) => g.name));
    setRows((r) => summarize([...r, ...ok]));
  };
  return (
    <div style={{ display: 'grid', gap: 8 }} className="text-sm">
      <p className="text-xs muted">
        {L(
          'Načítaj súbory výsledkov (.rmt-vysledok.json), ktoré odovzdali používatelia. Kontrolný súčet odhalí ručnú úpravu súboru.',
          'Load the result files (.rmt-vysledok.json) submitted by users. The checksum reveals manual edits of a file.',
        )}
      </p>
      <label className="btn ws-file">
        {L('Načítať súbory výsledkov', 'Load result files')}
        <input type="file" accept=".json,application/json" multiple onChange={(e) => load(e.target.files)} />
      </label>
      {bad.length > 0 && (
        <p className="text-xs bad-text">
          {L('Nenačítané', 'Not loaded')}: {bad.join(', ')}
        </p>
      )}
      {rows.length > 0 && (
        <>
          <div style={{ overflowX: 'auto' }}>
            <table className="ws-table">
              <thead>
                <tr>
                  <th>{L('Používateľ', 'User')}</th>
                  <th>{L('Úloha', 'Task')}</th>
                  <th>%</th>
                  <th>{L('Zn.', 'Gr.')}</th>
                  <th>{L('Čas', 'Time')}</th>
                  <th>✓</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.user || '—'}</td>
                    <td>
                      {r.title}
                      {r.mode === 'exam' ? ' 🎓' : ''}
                    </td>
                    <td className="tnum">{Math.round(r.pct)}</td>
                    <td className="tnum">{r.grade}</td>
                    <td className="tnum">
                      {Math.floor(r.secs / 60)}:{String(r.secs % 60).padStart(2, '0')}
                    </td>
                    <td className={r.valid ? 'ok-text' : 'bad-text'}>{r.valid ? '✓' : '✗'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-1">
            <button type="button" className="btn" onClick={() => downloadText(toCSV(rows), 'vysledky.csv', 'text/csv')}>
              {L('Stiahnuť CSV', 'Download CSV')}
            </button>
            <button type="button" className="btn" onClick={() => setRows([])}>
              {L('Vyprázdniť', 'Clear')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- celá dielňa pod úlohami ----------
export function Workshop({ machine, tasks, apiRef, task, checks, exam, custom, onReport, onUseTask }) {
  // upozornenia zo zbalených častí sa ukážu v hlavičke; povinné časti úlohy Dielňu rozbalia
  const required = !!(custom?.plan || custom?.clamp || custom?.fault);
  const [worn, setWorn] = useState(false),
    [due, setDue] = useState(0);
  return (
    <details className="ws ws-main" open={required}>
      <summary>
        <span>{L('Dielňa', 'Workshop')}</span>
        <span className="ws-sub">
          {L('postup, upnutie, meradlá, údržba, poruchy', 'plan, clamping, gauges, maintenance, faults')}
        </span>
        {(required || worn || due > 0) && (
          <span className="ws-note">
            {[
              required && L('povinné časti', 'required parts'),
              worn && L('nástroj na výmenu', 'replace the tool'),
              due > 0 && `${L('údržba', 'maintenance')} ${due}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        )}
      </summary>
      <WearPanel apiRef={apiRef} onWorn={setWorn} />
      <Fold title={L('Technologický postup', 'Process plan')} note={custom?.plan ? L('povinný', 'required') : ''}>
        <TechPlanPanel machine={machine} exam={exam} onReport={(r) => onReport('plan', r)} />
      </Fold>
      <Fold
        title={L('Upnutie a nulovanie', 'Clamping and zeroing')}
        note={custom?.clamp ? L('povinné', 'required') : ''}
      >
        <ClampPanel machine={machine} onReport={(r) => onReport('clamp', r)} />
      </Fold>
      {task && (
        <Fold title={L('Meradlá a kontrola', 'Gauges and inspection')}>
          <GaugePanel checks={checks} exam={exam} onReport={(r) => onReport('gauges', r)} />
        </Fold>
      )}
      <MaintPanel machine={machine} apiRef={apiRef} onDue={setDue} />
      <Fold
        title={L('Poruchy a diagnostika', 'Faults and diagnostics')}
        note={custom?.fault ? L('zadaná porucha', 'assigned fault') : ''}
      >
        <FaultPanel machine={machine} fault={custom?.fault || null} onReport={(r) => onReport('diag', r)} />
      </Fold>
      {!exam && tasks.length > 0 && (
        <Fold title={L('Pre zadávateľa: editor úloh', 'For assigners: task editor')}>
          <TaskEditor
            machine={machine}
            tasks={tasks.filter((x) => !x.custom)}
            measure={() => (apiRef.current.measure ? apiRef.current.measure() : null)}
            onUse={onUseTask}
          />
        </Fold>
      )}
      {!exam && (
        <Fold title={L('Pre zadávateľa: prehľad výsledkov', 'For assigners: results overview')}>
          <ResultsOverview />
        </Fold>
      )}
    </details>
  );
}
