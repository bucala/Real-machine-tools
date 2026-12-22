// Spoločné prvky rozhrania simulátorov.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { L, PrefsCtx } from '../core/i18n';
import { dec } from '../core/format';
import { logNear } from '../core/util';
import { MachineDownload } from './machineDownload';
import { SectionInfo } from './sectionInfo';
import { PerfOverlay } from './perfOverlay';
import { openPresenter } from './presenter';
import { xrSupport, startXR, xrActive } from '../core/xr';

// ---------- spoločné prvky rozhrania ----------
// telemetria pre panel: nový stav sa nastaví len pri skutočnej zmene – stojaci stroj panel neprekresľuje
const same = (a, b, deep = true) => {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-4;
  if (!deep || !a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) || Array.isArray(b))
    return false;
  for (const k in a) if (!same(a[k], b[k], false)) return false;
  for (const k in b) if (!(k in a)) return false;
  return true;
};
function useTele(init) {
  const [tele, setRaw] = useState(init);
  const set = useRef((next) => setRaw((prev) => (same(prev, next) ? prev : next))).current;
  return [tele, set];
}

const visible = (el) => el && !el.disabled && el.getClientRects().length > 0;
// hlavné tlačidlo chodu: smerové (Vzad / Stop / Vpred), cyklus (štart / stop posuvu) alebo prepínač štart / stop
function runButton() {
  const panel = document.querySelector('.machine-app .panel') || document;
  const row = panel.querySelector('.run-row');
  if (row) {
    const on = row.querySelector('.btn-run.start.is-on');
    return on ? row.querySelector('.btn-run.stop') : [...row.querySelectorAll('.btn-run.start')].at(-1);
  }
  const cycle = panel.querySelector('.cnc-run');
  if (cycle)
    return cycle.dataset.running === 'true' ? cycle.querySelectorAll('button')[1] : cycle.querySelector('button');
  return [...panel.querySelectorAll('.btn-run')].find(visible);
}
function shortcut(e, ctl, set) {
  if (e.key === ' ') {
    if (e.target?.tagName === 'BUTTON') return false; // medzerník na tlačidle ho stlačí sám
    const b = runButton();
    if (!visible(b)) return false;
    b.click();
    return true;
  }
  if (/^[1-9]$/.test(e.key)) {
    const b = [...document.querySelectorAll('.machine-app [data-key="view"]')][Number(e.key) - 1];
    if (!b) return false;
    b.click();
    return true;
  }
  if (['+', '=', '-', '_'].includes(e.key)) {
    const seg = document.querySelector('.machine-app [data-key="speed"] .seg');
    if (!seg) return false;
    const opts = [...seg.querySelectorAll('button')],
      i = opts.findIndex((b) => b.classList.contains('on')),
      next = opts[Math.max(0, Math.min(opts.length - 1, i + (e.key === '+' || e.key === '=' ? 1 : -1)))];
    if (next && next !== opts[i]) next.click();
    return true;
  }
  if (e.key === 'l' || e.key === 'L') {
    if (!ctl.current.labels && ctl.current.manual) set('manual', false);
    set('labels', !ctl.current.labels);
    return true;
  }
  if (e.key === 'i' || e.key === 'I' || e.key === '?') {
    const b = document.querySelector('.machine-app .help-btn');
    if (!b) return false;
    b.click();
    return true;
  }
  return false;
}
// zoznam pre Pomocníka
const SHORTCUTS = () => [
  ['M', L('ručné ovládanie / kamera (Esc späť na kameru)', 'manual control / camera (Esc back to camera)')],
  [L('medzerník', 'Space'), L('štart / stop – hlavné tlačidlo chodu', 'start / stop – main run button')],
  ['1 – 9', L('pohľady kamery v poradí z panela', 'camera views in panel order')],
  ['+ / −', L('zrýchlenie simulácie', 'simulation speed')],
  ['L', L('názvy častí stroja', 'machine part names')],
  ['I / ?', L('Pomocník', 'Help')],
];

function useMachine(init) {
  const ctl = useRef({ labels: false, unclamped: false, ...init, highlight: null });
  const [ui, setUi] = useState({ labels: false, unclamped: false, ...init });
  const [selected, setSelected] = useState(null);
  const apiRef = useRef({});
  const set = (k, v) => {
    ctl.current[k] = v;
    setUi((u) => ({ ...u, [k]: v }));
  };
  const selectPart = (k) => {
    const next = ctl.current.highlight === k ? null : k;
    ctl.current.highlight = next;
    setSelected(next);
  };
  apiRef.current.onPick = (k) => {
    ctl.current.highlight = k;
    setSelected(k);
  };
  // jednotné klávesové skratky všetkých strojov (zoznam v Pomocníkovi – SHORTCUTS):
  // M ručné ovládanie, Esc späť na kameru, medzerník štart / stop, 1 – 9 pohľady, + / − zrýchlenie simulácie,
  // L názvy častí, I alebo ? Pomocník. Skratky klikajú na tie isté tlačidlá ako myš (rovnaké podmienky a hlášky).
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target && e.target.tagName;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (tag === 'INPUT' && e.target.type !== 'range') ||
        e.target?.closest?.('[aria-modal="true"], dialog[open], .hmi-fullscreen, .tool-library')
      )
        return;
      if (e.key === 'm' || e.key === 'M') {
        if (!ctl.current.unclamped) set('manual', !ctl.current.manual);
      } else if (e.key === 'Escape' && ctl.current.manual) set('manual', false);
      else if (shortcut(e, ctl, set)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return { ctl, ui, setUi, set, selected, selectPart, apiRef };
}

const pl = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v) : undefined); // popis pre protokol
function Slider({ id, label, value, min, max, step, unit, onChange, actual, disabled, digits = 0 }) {
  return (
    <div className="mb-3" data-param={pl(label)} data-val={`${dec(value, digits)} ${unit || ''}`.trim()}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="tnum muted text-xs">
          {actual != null && (
            <span>
              {L('skut.', 'act.')} {dec(actual, digits)} ·{' '}
            </span>
          )}
          <span className="ink font-semibold text-sm">
            {dec(value, digits)} {unit}
          </span>
        </span>
      </label>
      <input
        id={id}
        className="range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

// výber z odstupňovaných hodnôt prevodovky (otáčky, posuvy); locked = preradenie nie je dovolené (vreteno sa točí)
function StepSelect({ id, label, values, value, unit, onChange, locked, lockNote, fmt = (v) => String(v) }) {
  const cur = values[logNear(values, value)];
  return (
    <div className="mb-3" data-param={pl(label)} data-val={`${fmt(cur)} ${unit || ''}`.trim()}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-sm mb-1">
        <span className="font-semibold">{label}</span>
        <span className="ink font-semibold text-sm tnum">
          {fmt(cur)} {unit}
        </span>
      </label>
      <select id={id} className="sel" value={cur} disabled={locked} onChange={(e) => onChange(Number(e.target.value))}>
        {values.map((v) => (
          <option key={v} value={v}>
            {fmt(v)} {unit}
          </option>
        ))}
      </select>
      {locked && lockNote && (
        <p className="text-xs mt-1" style={{ color: 'var(--warn)' }}>
          {lockNote}
        </p>
      )}
    </div>
  );
}
const GEAR_LOCK = () =>
  L(
    'Otáčky sa preraďujú len pri stojacom vretene – najprv ho zastav.',
    'Speeds can only be changed with the spindle stopped – stop it first.',
  );

function Toggle({ on, onClick, label, noParam }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between w-full text-sm py-1 gap-3 text-left"
      aria-pressed={on}
      data-param={noParam ? undefined : pl(label)}
      data-val={on ? L('áno', 'yes') : L('nie', 'no')}
    >
      <span className="font-semibold">{label}</span>
      <span className={`sw ${on ? 'on' : ''}`}>
        <i />
      </span>
    </button>
  );
}

function Seg({ value, options, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button
          key={String(v)}
          type="button"
          className={value === v ? 'on' : ''}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

// Prezentácia na projektor (druhé okno) a AR/VR náhľad (WebXR, zobrazí sa len ak to zariadenie podporuje)
function SceneShare() {
  const [xr, setXr] = useState({ ar: false, vr: false });
  const [note, setNote] = useState('');
  useEffect(() => {
    let alive = true;
    xrSupport().then((s) => alive && setXr(s));
    return () => {
      alive = false;
    };
  }, []);
  const go = async (mode) => {
    if (xrActive()) return;
    try {
      const ok = await startXR(mode);
      if (!ok) setNote(L('Scéna ešte nie je pripravená.', 'The scene is not ready yet.'));
    } catch {
      setNote(L('Relácia AR/VR sa nedala spustiť.', 'Could not start the AR/VR session.'));
    }
  };
  return (
    <>
      <button
        type="button"
        className="scene-btn"
        style={{ padding: '3px 8px', minHeight: 26 }}
        title={L(
          'Prezentácia – živý obraz stroja v novom okne pre projektor alebo druhý monitor',
          'Presentation – live view of the machine in a new window for a projector or second screen',
        )}
        aria-label={L('Prezentácia v novom okne', 'Presentation in a new window')}
        onClick={() => {
          if (!openPresenter())
            setNote(
              L(
                'Prehliadač zablokoval nové okno – povoľ vyskakovacie okná.',
                'The browser blocked the new window – allow pop-ups.',
              ),
            );
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{ display: 'block' }}
        >
          <rect x="3" y="4" width="18" height="12" rx="1" />
          <path d="M12 16v4M8 20h8" />
        </svg>
      </button>
      {xr.ar && (
        <button
          type="button"
          className="scene-btn"
          onClick={() => go('ar')}
          title={L('Stroj v rozšírenej realite (AR)', 'Machine in augmented reality (AR)')}
        >
          AR
        </button>
      )}
      {xr.vr && (
        <button
          type="button"
          className="scene-btn"
          onClick={() => go('vr')}
          title={L('Stroj vo virtuálnej realite (VR)', 'Machine in virtual reality (VR)')}
        >
          VR
        </button>
      )}
      {note && (
        <span className="chip" role="status" onClick={() => setNote('')}>
          {note}
        </span>
      )}
    </>
  );
}

function SoundToggle({ className = 'btn' }) {
  const { prefs, setPref } = React.useContext(PrefsCtx);
  return (
    <button
      type="button"
      className={`${className} ${prefs.sound ? 'active' : ''}`}
      style={{ padding: '3px 8px', minHeight: 26 }}
      aria-pressed={!!prefs.sound}
      title={prefs.sound ? L('Vypnúť zvuk', 'Mute') : L('Zapnúť zvuk strojov', 'Turn machine sound on')}
      aria-label={L('Zvuk strojov', 'Machine sound')}
      onClick={() => setPref('sound', !prefs.sound)}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ display: 'block' }}
      >
        <path d="M4 9h4l5-4v14l-5-4H4z" />
        {prefs.sound ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
      </svg>
    </button>
  );
}

// nastavenia v lište scény: vzhľad, jazyk a okolie stroja (moderné stroje majú vlastný čierny vzhľad)
function SettingsButton() {
  const { prefs, setPref } = React.useContext(PrefsCtx);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const modern = document.documentElement.dataset.mode === 'modern';
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const key = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      ref.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div ref={ref} className="settings pointer-events-auto">
      <button
        type="button"
        className={`scene-btn settings-btn ${open ? 'on' : ''}`}
        aria-expanded={open}
        aria-label={L('Nastavenia: vzhľad, jazyk, okolie', 'Settings: skin, language, surroundings')}
        title={L('Nastavenia', 'Settings')}
        onClick={() => setOpen((v) => !v)}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
          style={{ display: 'block' }}
        >
          <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
          <circle cx="16" cy="7" r="2.6" />
          <circle cx="8" cy="17" r="2.6" />
        </svg>
      </button>
      {open && (
        <div className="settings-pop" role="group" aria-label={L('Nastavenia', 'Settings')}>
          {!modern && (
            <div className="settings-row">
              <span>{L('Vzhľad', 'Skin')}</span>
              <SkinSwatches />
            </div>
          )}
          <div className="settings-row">
            <span>{L('Jazyk', 'Language')}</span>
            <LangSeg />
          </div>
          <Toggle
            noParam
            on={!!prefs.hall}
            label={L('Výrobná hala okolo stroja', 'Workshop hall around the machine')}
            onClick={() => setPref('hall', !prefs.hall)}
          />
        </div>
      )}
    </div>
  );
}

// prepínač vzhľadu (skin) a jazyka
function SkinSwatches() {
  const { prefs, setPref } = React.useContext(PrefsCtx);
  const skins = [
    ['green', '#4f7f3b', L('Zelený', 'Green')],
    ['dark', '#2b3138', L('Tmavý', 'Dark')],
    ['light', '#e9ece5', L('Svetlý', 'Light')],
  ];
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={L('Vzhľad', 'Skin')}>
      {skins.map(([k, col, name]) => (
        <button
          key={k}
          type="button"
          className={`swatch ${prefs.skin === k ? 'on' : ''}`}
          style={{ background: col }}
          aria-pressed={prefs.skin === k}
          aria-label={name}
          title={name}
          onClick={() => setPref('skin', k)}
        />
      ))}
    </div>
  );
}
function LangSeg() {
  const { prefs, setPref } = React.useContext(PrefsCtx);
  return (
    <Seg
      label={L('Jazyk', 'Language')}
      value={prefs.lang}
      options={['sk', 'cs', 'en', 'de', 'hu'].map((k) => [k, k.toUpperCase()])}
      onChange={(v) => setPref('lang', v)}
    />
  );
}
function PrefBar() {
  return (
    <div className="flex items-center gap-2">
      <SkinSwatches />
      <LangSeg />
      <SoundToggle />
    </div>
  );
}

// pomocník v scéne: ovládanie kamery, ručné ovládanie, polotovar a tipy – otvára sa ikonou „i“ pri štítkoch stavu
const splitHint = (h) => (typeof h === 'string' ? h.split(' · ') : null);
const HELP_CAMERA = () => [
  [L('Ťahanie', 'Drag'), L('otáčanie pohľadu', 'orbit the view')],
  [L('Koliesko', 'Wheel'), L('priblíženie a vzdialenie', 'zoom in and out')],
  [L('Pravé tlačidlo / Shift', 'Right button / Shift'), L('posun pohľadu', 'pan the view')],
  [
    L('Klik na časť', 'Click a part'),
    L('zvýrazní ju a zobrazí popis v paneli', 'highlights it and shows its description in the panel'),
  ],
  [L('Dotyk', 'Touch'), L('1 prst otáča, 2 prsty približujú a posúvajú', '1 finger orbits, 2 fingers zoom and pan')],
  ['M', L('prepne na ručné ovládanie prvkov stroja', 'switches to manual control of the machine')],
];
const HELP_MANUAL = () => [
  [L('Ťahanie', 'Drag'), L('ručné kolesá, kľuky a páky', 'handwheels, cranks and levers')],
  [L('Klik', 'Click'), L('tlačidlá, vypínače a pedále', 'buttons, switches and pedals')],
  [
    L('Koliesko', 'Wheel'),
    L('točí prvkom pod kurzorom (nahor = pridať)', 'turns the element under the cursor (up = increase)'),
  ],
  [L('Kurzor nad prvkom', 'Hover'), L('zobrazí jeho názov a nastavenú hodnotu', 'shows its name and current value')],
  [
    'M / Esc',
    L('pohľad je zamknutý – kameru vráti M alebo Esc', 'the view is locked – M or Esc returns to the camera'),
  ],
];
const HELP_TIPS = () => [
  L(
    'Úlohu vyber v paneli – zadanie, výkres a kontrola požiadaviek sa priebežne vyhodnocujú; „Vyexportovať protokol“ stiahne protokol s nastavením stroja, nameranými hodnotami, odchýlkami a hodnotením.',
    'Pick a task in the panel – the brief, drawing and requirement checks are evaluated live; “Export report” downloads a report with the machine settings, measured values, deviations and assessment.',
  ),
  L(
    'Pri stojacom stroji sa nástroj do materiálu nezareže – reže sa len za chodu.',
    'With the machine stopped the tool does not cut into the material – it cuts only while running.',
  ),
  L(
    'Pohľady v paneli (Celok, Detail …) vrátia kameru do pripravenej polohy.',
    'The views in the panel (Overview, Detail …) return the camera to a preset position.',
  ),
  L(
    'Obrobok sa dá uložiť v prehliadači a neskôr znova upnúť, alebo stiahnuť ako STL.',
    'The workpiece can be saved in the browser and clamped again later, or downloaded as STL.',
  ),
];
function HelpRows({ rows }) {
  return (
    <dl className="help-rows">
      {rows.map(([k, v]) => (
        <React.Fragment key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
function SceneHelp({ onClose, hint, manualLabel, manualHint, tips, canUnclamp, workLabels, onPerf }) {
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const cam = splitHint(hint);
  return (
    <div className="scene-help pointer-events-auto" role="dialog" aria-label={L('Pomocník', 'Help')}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <b className="sec-title">{L('Pomocník', 'Help')}</b>
        <button type="button" className="help-x" onClick={onClose} aria-label={L('Zavrieť', 'Close')}>
          ×
        </button>
      </div>
      {onPerf && (
        <button type="button" className="btn mb-2" onClick={onPerf}>
          {L('Meranie výkonu (FPS)', 'Performance test (FPS)')}
        </button>
      )}
      <h3>{L('Ovládanie kamery', 'Camera control')}</h3>
      {cam ? (
        <ul>
          {cam.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      ) : (
        <HelpRows rows={HELP_CAMERA()} />
      )}
      <h3>{manualLabel || L('Ručné ovládanie', 'Manual control')}</h3>
      {manualHint ? <p>{manualHint}</p> : <HelpRows rows={HELP_MANUAL()} />}
      <h3>{L('Klávesové skratky', 'Keyboard shortcuts')}</h3>
      <HelpRows rows={SHORTCUTS()} />
      {canUnclamp && (
        <>
          <h3>{L('Polotovar', 'Workpiece')}</h3>
          <p>
            {L(
              `Tlačidlo „${workLabels ? workLabels[0] : 'Pozrieť obrobok'}“ vyberie obrobok zo stroja – ťahaním ho otáčaš, kolieskom približuješ, „${workLabels ? workLabels[1] : 'Upnúť späť'}“ ho vráti na miesto.`,
              `“${workLabels ? workLabels[0] : 'Inspect workpiece'}” takes the work out of the machine – drag to rotate it, scroll to zoom, “${workLabels ? workLabels[1] : 'Clamp back'}” puts it back.`,
            )}
          </p>
        </>
      )}
      <h3>{L('Tipy', 'Tips')}</h3>
      <ul>
        {[...(tips || []), ...HELP_TIPS()].map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

function SceneView({
  mountRef,
  layerRef,
  tipRef,
  ui,
  set,
  parts,
  selected,
  selectPart,
  chips,
  onBack,
  apiRef,
  canUnclamp = true,
  workLabels,
  workBelowModes = false,
  overlay,
  hint,
  manualLabel,
  manualHint,
  tools,
  tips,
}) {
  const inspect = ui.unclamped;
  const [help, setHelp] = useState(false);
  // úzka scéna (mobil, úzke rozdelenie obrazovky): štítky stavu len ako kontrolky, ďalšie tlačidlá pod „⋯“,
  // aby tlačidlá nezakrývali väčšinu 3D scény
  const wrapRef = useRef(null);
  const [narrow, setNarrow] = useState(false);
  const [more, setMore] = useState(false);
  const [perf, setPerf] = useState(() => {
    try {
      return /[?&]perf\b/.test(window.location.search);
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setNarrow(el.clientWidth < 560));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!narrow) setMore(false);
  }, [narrow]);
  const closeHelp = React.useCallback(() => setHelp(false), []);
  const workButton = canUnclamp && (
    <button
      type="button"
      className={`scene-btn ${inspect ? 'on' : ''}`}
      aria-pressed={inspect}
      onClick={() => apiRef.current.toggleWork && apiRef.current.toggleWork()}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 7h16v10H4zM8 7V4h8v3" />
      </svg>
      {workLabels
        ? workLabels[inspect ? 1 : 0]
        : inspect
          ? L('Upnúť späť', 'Clamp back')
          : L('Pozrieť obrobok', 'Inspect workpiece')}
    </button>
  );
  return (
    <div ref={wrapRef} className={`scene-wrap relative flex-1 overflow-hidden ${narrow ? 'scene-narrow' : ''}`}>
      <div ref={mountRef} className="absolute inset-0" />
      <div
        ref={layerRef}
        className={`absolute inset-0 pointer-events-none overflow-hidden ${ui.labels && !ui.manual && !inspect ? '' : 'hidden'}`}
      >
        {parts.map((p) => (
          <button
            key={p.key}
            type="button"
            data-part={p.key}
            onClick={() => selectPart(p.key)}
            className={`part-label ${selected === p.key ? 'is-active' : ''}`}
          >
            {p.short}
          </button>
        ))}
      </div>
      {overlay}
      {ui.manual && <div className="manual-frame" />}
      {perf && <PerfOverlay onClose={() => setPerf(false)} />}
      <div ref={tipRef} className="ctl-tip" />
      <div className="absolute left-3 top-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
        <div className="flex flex-col items-start gap-2" style={{ minWidth: 0 }}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="scene-btn"
              onClick={onBack}
              aria-label={L('Späť na výber stroja', 'Back to machine selection')}
            >
              ← {L('Menu', 'Menu')}
            </button>
            {chips.map((ch) =>
              narrow ? (
                <span key={ch.text} className="chip chip-compact" role="img" aria-label={ch.text} title={ch.text}>
                  <span className="lamp" style={{ color: ch.color }} />
                </span>
              ) : (
                <span key={ch.text} className="chip">
                  <span className="lamp" style={{ color: ch.color }} />
                  {ch.text}
                </span>
              ),
            )}
            <button
              type="button"
              className={`scene-btn help-btn ${help ? 'on' : ''}`}
              aria-pressed={help}
              aria-label={L('Pomocník: ovládanie a tipy', 'Help: controls and tips')}
              title={L('Ovládanie a tipy', 'Controls and tips')}
              onClick={() => setHelp((v) => !v)}
            >
              i
            </button>
            <SoundToggle className="scene-btn" />
            <SceneShare />
            <SettingsButton />
          </div>
          {help && (
            <SceneHelp
              onClose={closeHelp}
              hint={hint}
              manualLabel={manualLabel}
              manualHint={manualHint}
              tips={tips}
              canUnclamp={canUnclamp}
              workLabels={workLabels}
              onPerf={() => {
                setPerf(true);
                setHelp(false);
              }}
            />
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap justify-end items-center gap-2">
            <div
              className="mode-seg pointer-events-auto"
              role="group"
              aria-label={L('Režim ovládania', 'Control mode')}
            >
              <button
                type="button"
                className={ui.manual ? '' : 'on'}
                aria-pressed={!ui.manual}
                onClick={() => set('manual', false)}
                aria-label={L('Ovládanie kamery', 'Camera control')}
                title={L('Ovládanie kamery (M)', 'Camera control (M)')}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 8h4l2-3h6l2 3h4v11H3z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                <span className="hidden lg:inline">{L('Ovládanie kamery', 'Camera control')}</span>
                <span className="lg:hidden">{L('Kamera', 'Camera')}</span>
              </button>
              <button
                type="button"
                className={ui.manual ? 'on' : ''}
                aria-pressed={ui.manual}
                disabled={inspect}
                onClick={() => set('manual', true)}
                aria-label={manualLabel || L('Ručné ovládanie', 'Manual control')}
                title={L('Ručné ovládanie prvkov stroja (M)', 'Manual control of machine elements (M)')}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v8M14 11.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 4 15.5L3 12a1.5 1.5 0 0 1 2.7-1.2L8 14" />
                </svg>
                <span className="hidden lg:inline">{manualLabel || L('Ručné ovládanie', 'Manual control')}</span>
                <span className="lg:hidden">{manualLabel || L('Ručne', 'Manual')}</span>
              </button>
            </div>
            {!narrow && !workBelowModes && workButton}
            {narrow && (workButton || tools) && (
              <button
                type="button"
                className={`scene-btn more-btn ${more ? 'on' : ''}`}
                aria-expanded={more}
                aria-label={L('Ďalšie tlačidlá scény', 'More scene buttons')}
                title={L('Ďalšie tlačidlá', 'More buttons')}
                onClick={() => setMore((v) => !v)}
              >
                ⋯
              </button>
            )}
          </div>
          {/* ďalšie tlačidlá v scéne pod hlavným riadkom – pri zalomení sa posunú nadol, neprekrývajú sa */}
          {(!narrow || more) && (
            <div
              className={`flex justify-end gap-2 ${narrow ? 'flex-col items-end' : 'flex-wrap'}`}
              style={{ zIndex: 6 }}
            >
              {(narrow || workBelowModes) && workButton}
              {tools}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// chod tam a späť (vzad / stop / vpred) v rovnakom štýle ako hlavné tlačidlo Štart / Stop
function DirRun({ value, onChange, labels }) {
  const [lb, ls, lf] = labels || [L('Vzad', 'Reverse'), L('Stop', 'Stop'), L('Vpred', 'Forward')];
  return (
    <div className="run-row" role="group" aria-label={L('Smer chodu', 'Drive direction')}>
      <button
        type="button"
        className={`btn-run start ${value === -1 ? 'is-on' : ''}`}
        aria-pressed={value === -1}
        onClick={() => onChange(value === -1 ? 0 : -1)}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true" className="shrink-0">
          <path d="M10 1 2 6l8 5z" />
        </svg>
        {lb}
      </button>
      <button
        type="button"
        className={`btn-run stop ${value === 0 ? 'is-on' : ''}`}
        aria-pressed={value === 0}
        onClick={() => onChange(0)}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true" className="shrink-0">
          <rect x="1" y="1" width="10" height="10" />
        </svg>
        {ls}
      </button>
      <button
        type="button"
        className={`btn-run start ${value === 1 ? 'is-on' : ''}`}
        aria-pressed={value === 1}
        onClick={() => onChange(value === 1 ? 0 : 1)}
      >
        {lf}
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true" className="shrink-0">
          <path d="m2 1 8 5-8 5z" />
        </svg>
      </button>
    </div>
  );
}

function PartLabelsButton({ ui, set }) {
  return (
    <button
      type="button"
      className={`btn part-labels-toggle ${ui.labels ? 'active' : ''}`}
      aria-pressed={!!ui.labels}
      title={L('Názvy častí stroja', 'Machine part names')}
      onClick={() => {
        if (!ui.labels && ui.manual) set('manual', false);
        set('labels', !ui.labels);
      }}
    >
      {L('Názvy častí', 'Part names')}
    </button>
  );
}

// Lišta chodu: hlavné tlačidlá Štart / Stop zostávajú viditeľné pri posúvaní panela (na mobile aj pod scénou).
// Stroj zabalí svoje tlačidlá do <RunDock>, zobrazia sa na mieste <RunDockSlot> hneď pod hlavičkou panela.
function RunDockSlot() {
  return <div className="run-dock" data-run-dock="" />;
}
function RunDock({ children }) {
  const [host, setHost] = useState(null);
  useLayoutEffect(() => {
    setHost(document.querySelector('.machine-app [data-run-dock]'));
  });
  return host ? createPortal(children, host) : null;
}

function PanelHeader({ kicker, title, sub, rows, foot, status, ui, set }) {
  return (
    <>
      <div className="sec">
        <p className="sec-title" style={{ letterSpacing: '.12em' }}>
          {kicker}
        </p>
        <div className="section-heading mt-2">
          <h1 className="app-title" tabIndex={-1}>
            {title}
          </h1>
          <PartLabelsButton ui={ui} set={set} />
          <SectionInfo title={title}>
            <p>{sub}</p>
          </SectionInfo>
        </div>
        <div className="dro mt-3 tnum">
          {rows.map(([l, v]) => (
            <div key={l} className="dro-row">
              <span>{l}</span>
              <b>{v}</b>
            </div>
          ))}
          <div className="dro-sub">
            {foot.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </div>
        <div
          className={`msg msg-${status.kind}`}
          role="status"
          aria-live={status.kind === 'run' || status.kind === 'idle' ? 'off' : 'polite'}
        >
          <span className="lamp" />
          {status.text}
        </div>
      </div>
      <RunDockSlot />
    </>
  );
}

function ViewSection({ views, apiRef }) {
  return (
    <div className="sec">
      <h2 className="sec-title mb-2">{L('Pohľad', 'View')}</h2>
      <div className="flex flex-wrap gap-2">
        {views.map(([k, l]) => (
          <button
            key={k}
            type="button"
            className="btn"
            data-key="view"
            onClick={() => apiRef.current.view && apiRef.current.view(k)}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

function PartsSection({ parts, selected, selectPart }) {
  const sel = parts.find((p) => p.key === selected);
  return (
    <div className="sec">
      <div className="flex items-center justify-between mb-2">
        <div className="section-heading">
          <h2 className="sec-title">{L('Časti stroja', 'Machine parts')}</h2>
          <SectionInfo title={L('Časti stroja', 'Machine parts')}>
            <p>
              {L(
                'Vyber časť zo zoznamu alebo klikni na ňu v modeli – zvýrazní sa a zobrazí sa jej popis.',
                'Pick a part from the list or click it in the model – it is highlighted and its description is shown.',
              )}
            </p>
          </SectionInfo>
        </div>
        {selected && (
          <button type="button" className="text-xs muted underline" onClick={() => selectPart(selected)}>
            {L('Zrušiť výber', 'Clear selection')}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {parts.map((p) => (
          <button
            key={p.key}
            type="button"
            className={`part-btn ${selected === p.key ? 'active' : ''}`}
            onClick={() => selectPart(p.key)}
          >
            {p.short}
          </button>
        ))}
      </div>
      {sel && (
        <div className="desc">
          <div className="font-semibold mb-1">{sel.name}</div>
          <div>{sel.desc}</div>
        </div>
      )}
    </div>
  );
}

// časti stroja: [kľúč, krátky SK, krátky EN, názov SK, názov EN, popis SK, popis EN]
const mkParts = (rows) =>
  rows.map(([key, ss, se, ns, ne, ds, de]) => ({ key, short: L(ss, se), name: L(ns, ne), desc: L(ds, de) }));

// sekcia polotovaru: voľby rozmeru a tvaru + tlačidlo na upnutie nového kusu
function BlankSection({ title, children, onApply, applyLabel, note }) {
  return (
    <div className="sec">
      <div className="section-heading">
        <h2 className="sec-title">{title || L('Polotovar', 'Workpiece')}</h2>
        {note && (
          <SectionInfo title={title || L('Polotovar', 'Workpiece')}>
            <p>{note}</p>
          </SectionInfo>
        )}
      </div>
      {children}
      <button type="button" className="btn mt-1 w-full" onClick={onApply}>
        {applyLabel || L('Upnúť nový polotovar', 'Clamp a new workpiece')}
      </button>
    </div>
  );
}

function SegRow({ label, value, options, onChange, noParam, shortcut }) {
  const cur = options.find(([v]) => v === value);
  return (
    <div
      data-key={shortcut}
      className="flex items-center justify-between text-sm gap-2 mb-3"
      data-param={noParam ? undefined : pl(label)}
      data-val={cur ? pl(cur[1]) : undefined}
    >
      <span className="font-semibold">{label}</span>
      <Seg label={label} value={value} options={options} onChange={onChange} />
    </div>
  );
}

function HelpFooter({ apiRef, ui }) {
  return (
    <div className="sec machine-download-footer" style={{ borderBottom: 0 }}>
      <MachineDownload apiRef={apiRef} disabled={ui.unclamped} className="btn" />
    </div>
  );
}

export {
  PartLabelsButton,
  BlankSection,
  DirRun,
  GEAR_LOCK,
  HelpFooter,
  PanelHeader,
  PartsSection,
  PrefBar,
  RunDock,
  RunDockSlot,
  SceneView,
  Seg,
  SegRow,
  Slider,
  SoundToggle,
  StepSelect,
  Toggle,
  ViewSection,
  mkParts,
  useMachine,
  useTele,
};
