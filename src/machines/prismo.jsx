import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { beaconState, createBeacon } from '../core/beacon';
import { createCrash } from '../core/crash';
import { CrashDemo } from '../ui/crashDemo';
import { L, LL } from '../core/i18n';
import { approach, clamp } from '../core/util';
import { ExportSection, TaskSection } from '../ui/tools';
import { SectionInfo } from '../ui/sectionInfo';
import { WorkAreaButton } from '../ui/workAreaWindow';
import { BOOT_MS, PcScreen, drawPc } from '../ui/pc/prismoPc';
import { loadProtocols, storeProtocols } from '../ui/pc/protocols';
import {
  HelpFooter,
  PanelHeader,
  PartsSection,
  SceneView,
  SegRow,
  Slider,
  SoundToggle,
  Toggle,
  ViewSection,
  mkParts,
  useMachine,
  useTele,
  RunDock,
} from '../ui/common';
import { createClassicScene } from './classic/scaffold';
import { workAreaFeed } from '../core/workAreaFeed';
import { buildPrismo, t2w } from './precision/prismoModel';
import { PARTS, PRISMO, cmmChecks, collides, createCmm, gearNominal } from './precision/cmmProcess';
import { downloadText } from '../core/download';

// =====================================================================
// SÚRADNICOVÝ MERACÍ STROJ ZEISS PRISMO 7/9/5 – VAST XT gold, C99m, CALYPSO, ovládací panel s joystickmi
// =====================================================================
const PLANS = () => [
  ['kalibracia', L('Kalibrácia snímača', 'Stylus qualification')],
  ['vyrovnanie', L('Vyrovnanie (báza)', 'Base alignment')],
  ['teleso', L('Meranie telesa', 'Measure test block')],
  ['koleso', L('Ozubené koleso', 'Spur gear')],
];
const fmt = (v, d = 4) => (v >= 0 ? '+' : '') + v.toFixed(d);
const um = (v) => `${(v * 1000).toFixed(1)} µm`;

const prismoParts = () =>
  mkParts([
    [
      'podstavec',
      'Podstavec a granit',
      'Base and granite',
      'Granitová doska na bielom podstavci',
      'Granite plate on a white base',
      'Granitová doska je referenčná rovina stroja: tepelne stabilná, s mriežkou závitových otvorov na upínače. Biely podstavec s tmavým soklom nesie granit aj vyššiu pravú skriňu, v ktorej je vedenie a pohon osi Y; ľavý stĺp portálu jazdí po ľavom okraji granitu.',
      'The granite plate is the machine reference plane: thermally stable, with a grid of threaded holes for fixtures. The white base with a dark plinth carries the granite and the taller right housing with the Y guide and drive; the left bridge column runs on the left edge of the granite.',
    ],
    [
      'portal',
      'Portál a vozík',
      'Bridge and carriage',
      'Pohyblivý portál na vzduchových ložiskách',
      'Moving bridge on air bearings',
      'Portál (os Y, 900 mm) nesie nosník s čiernymi skladanými mechmi, po ktorom jazdí vozík (os X, 700 mm) s vysokým krytom osi Z a znakom ZEISS. Všetky osi plávajú na vzduchových ložiskách bez trenia – bez tlakového vzduchu sa nedajú pohnúť. Sklokeramické meradlá Robax s rozlíšením 200 nm.',
      'The bridge (Y axis, 900 mm) carries the beam with black bellows on which the carriage (X axis, 700 mm) with the tall Z housing and ZEISS logo runs. All axes float on frictionless air bearings – without compressed air they cannot move. Robax glass-ceramic scales with 200 nm resolution.',
    ],
    [
      'snimac',
      'Pinola a snímač',
      'Ram and probe',
      'Snímacia hlava VAST XT gold so snímačom Ø3 mm',
      'VAST XT gold probe head with a Ø3 mm stylus',
      'Biela pinola (os Z, 500 mm) nesie aktívnu skenovaciu hlavu VAST XT gold. Na nej je snímač dĺžky 50 mm s rubínovou guľôčkou Ø3 mm. Pred meraním sa kalibruje na referenčnej guli – zistí sa skutočný polomer guľôčky a jej poloha voči hlave. Pri náraze sa hlava vychýli a riadenie zastaví osi.',
      'The white ram (Z axis, 500 mm) carries the VAST XT gold active scanning head with a 50 mm stylus and a Ø3 mm ruby ball. Before measuring it is qualified on the reference sphere – the true ball radius and its position relative to the head are determined. On impact the head deflects and the control stops the axes.',
    ],
    [
      'panel',
      'Ovládací panel',
      'Control panel',
      'Ovládací panel s dvoma joystickmi',
      'Control panel with two joysticks',
      'Ľavý joystick posúva osi X a Y, pravý os Z. Otočný regulátor mení rýchlosť posuvu, tlačidlá spúšťajú a zastavujú CNC beh (zelené / červené), modré zaznamená bod, biele prepína pomalý posuv. Núdzový STOP so žltým krúžkom okamžite zastaví stroj.',
      'The left joystick moves X and Y, the right one Z. The knob sets the jog speed, the buttons start and stop the CNC run (green / red), blue records a point, white toggles slow jog. The emergency STOP with a yellow ring stops the machine immediately.',
    ],
    [
      'skenery',
      'Bezpečnostné skenery',
      'Safety scanners',
      'Laserové skenery ochrannej zóny (DGUV)',
      'Protective-zone laser scanners (DGUV)',
      'Dva skenery v rohoch podstavca strážia priestor okolo stroja. Keď počas CNC behu vstúpi obsluha do zóny (oranžové pole na podlahe), stroj spomalí na bezpečnú rýchlosť.',
      'Two scanners at the base corners guard the area around the machine. When the operator enters the zone during a CNC run (orange field on the floor) the machine slows to a safe speed.',
    ],
    [
      'vzduch',
      'Prívod vzduchu',
      'Air supply',
      'Regulátor tlaku s manometrom a ventilom',
      'Pressure regulator with gauge and valve',
      'Vzduchové ložiská potrebujú suchý stlačený vzduch okolo 6 bar. Modrým ventilom sa prívod otvára; pod 5,5 bar riadenie nedovolí pohyb osí.',
      'The air bearings need dry compressed air at about 6 bar. The blue valve opens the supply; below 5.5 bar the control does not allow axis movement.',
    ],
    [
      'gula',
      'Referenčná guľa a zásobník',
      'Reference sphere and rack',
      'Keramická referenčná guľa Ø30 mm',
      'Ceramic reference sphere Ø30 mm',
      'Kalibrovaná guľa s certifikovaným priemerom slúži na kalibráciu snímača. Vedľa je zásobník na výmenu snímačov (stojan s portmi).',
      'A calibrated sphere with a certified diameter is used to qualify the stylus. Next to it is the stylus change rack (stand with ports).',
    ],
    [
      'obrobok',
      'Obrobok',
      'Workpiece',
      'Skúšobné teleso alebo ozubené koleso',
      'Test block or spur gear',
      'Hliníkové teleso 200 × 140 × 60 mm s dierami Ø30 H7 a Ø20 alebo čelné ozubené koleso z = 24, m = 2,5 na stojane s tŕňom Ø20 mm. Poloha v upínači je známa len približne – presne ju určí vyrovnanie.',
      'An aluminium block 200 × 140 × 60 mm with Ø30 H7 and Ø20 holes, or a spur gear z = 24, m = 2.5 on a stand with a Ø20 mm mandrel. Its position in the fixture is only roughly known – the alignment determines it exactly.',
    ],
    [
      'pracovisko',
      'Pracovisko CALYPSO',
      'CALYPSO workstation',
      'Riadenie C99m a počítač s CALYPSO',
      'C99m controller and PC with CALYPSO',
      'Skriňa riadenia C99m s hlavným vypínačom, počítač s meracím programom: merací plán, vyrovnanie, výsledky a protokoly. Dvojklik na monitor v ručnom režime otvorí počítač na celú obrazovku. Maják na stole ukazuje stav stroja.',
      'The C99m controller cabinet with the main switch, and a PC with the measuring software: inspection plan, alignment, results and reports. Double-click the monitor in manual mode to open the computer full screen. The stack light on the desk shows the machine state.',
    ],
  ]);

// výkres úlohy
function CmmDrawing({ kind }) {
  const c = 'currentColor';
  if (kind === 'koleso') {
    const g = gearNominal();
    return (
      <svg viewBox="0 0 260 150" role="img" aria-label={L('Ozubené koleso', 'Spur gear')}>
        <circle cx="70" cy="75" r="56" fill="none" stroke={c} strokeWidth="1.5" strokeDasharray="5 3" />
        <circle cx="70" cy="75" r="62" fill="none" stroke={c} strokeWidth="1.5" />
        <circle cx="70" cy="75" r="16" fill="none" stroke={c} strokeWidth="1.5" />
        <text x="140" y="30" fontSize="11" fill={c}>
          z = 24 · m = 2,5 · α = 20°
        </text>
        <text x="140" y="50" fontSize="11" fill={c}>
          {L('Tŕň A Ø20 h7', 'Mandrel A Ø20 h7')}
        </text>
        <text x="140" y="70" fontSize="11" fill={c}>
          Fr ≤ 0,030 | A
        </text>
        <text x="140" y="90" fontSize="11" fill={c}>
          MdK {g.mdk.toFixed(3)} −0,02/−0,12
        </text>
        <text x="140" y="110" fontSize="11" fill={c}>
          {L('guľôčka Ø3 mm', 'ball Ø3 mm')}
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 260 150" role="img" aria-label={L('Skúšobné teleso', 'Test block')}>
      <rect x="20" y="25" width="200" height="100" fill="none" stroke={c} strokeWidth="1.5" />
      <circle cx="70" cy="75" r="15" fill="none" stroke={c} strokeWidth="1.5" />
      <circle cx="170" cy="75" r="10" fill="none" stroke={c} strokeWidth="1.5" />
      <line x1="70" y1="132" x2="170" y2="132" stroke={c} />
      <text x="105" y="145" fontSize="11" fill={c}>
        100 ±0,02
      </text>
      <text x="44" y="56" fontSize="11" fill={c}>
        Ø30 H7
      </text>
      <text x="140" y="60" fontSize="11" fill={c}>
        Ø20 +0,05
      </text>
      <text x="22" y="18" fontSize="11" fill={c}>
        {L('▱ 0,02 A · ○ 0,01 B1, B2 · 200 × 140 × 60', '▱ 0.02 A · ○ 0.01 B1, B2 · 200 × 140 × 60')}
      </text>
    </svg>
  );
}
const mkTask = (id, title, desc, kind) => {
  const labels = {
    home: () => L('Osi referencované', 'Axes referenced'),
    cal: () => L('Snímač kalibrovaný na referenčnej guli', 'Stylus qualified on the reference sphere'),
    ball: () => L('Efektívny Ø guľôčky v ±10 µm', 'Effective ball Ø within ±10 µm'),
    align: () => L('Vyrovnanie (báza) urobené pred meraním', 'Base alignment done before measuring'),
    temp: () => L('Meranie pri 19 – 22 °C', 'Measured at 19 – 22 °C'),
    report: () => L('Protokol so všetkými znakmi', 'Report with all characteristics'),
    nok: () => L('Diel správne vyhodnotený ako nevyhovujúci', 'Part correctly judged as not OK'),
    fr: () => L('Hádzanie Fr vyhodnotené', 'Runout Fr evaluated'),
  };
  return {
    id,
    title,
    desc,
    setup: {},
    drawing: kind ? () => <CmmDrawing kind={kind} /> : undefined,
    checks: (m) => cmmChecks[id](m).map((c) => ({ ...c, label: labels[c.key]() })),
  };
};
const CMM_TASK_LIST = [
  mkTask(
    'kalibracia',
    () => L('Kalibrácia snímača', 'Stylus qualification'),
    () =>
      L(
        'Zapni hlavný vypínač riadenia C99m, otvor prívod vzduchu a referencuj osi. Spusti plán Kalibrácia snímača – snímač nasníma referenčnú guľu v 9 bodoch a CALYPSO určí efektívny priemer guľôčky a jej polohu.',
        'Switch on the C99m main switch, open the air supply and reference the axes. Run the Stylus qualification plan – the stylus probes the reference sphere in 9 points and CALYPSO determines the effective ball diameter and its position.',
      ),
  ),
  mkTask(
    'teleso',
    () => L('Meranie skúšobného telesa', 'Measuring the test block'),
    () =>
      L(
        'Upni skúšobné teleso, kalibruj snímač a urob vyrovnanie (rovina A, diera B1 – počiatok, B2 – smer osi X). Pri teplote 19 – 22 °C spusti meranie telesa, prezri protokol a rozhodni, či diel vyhovuje výkresu.',
        'Clamp the test block, qualify the stylus and run the base alignment (plane A, hole B1 – origin, B2 – X direction). At 19 – 22 °C run the block measurement, check the report and decide whether the part meets the drawing.',
      ),
    'teleso',
  ),
  mkTask(
    'koleso',
    () => L('Hádzanie ozubeného kolesa', 'Gear runout'),
    () =>
      L(
        'Upni ozubené koleso na tŕni. Po kalibrácii spusti plán Ozubené koleso: snímač zmeria tŕň A (os) a vo všetkých 24 medzerách vystredí guľôčku. Z polôh guľôčky CALYPSO vyhodnotí hádzanie Fr a rozmer cez guľôčky MdK.',
        'Clamp the gear on the mandrel. After qualification run the Spur gear plan: the stylus measures mandrel A (axis) and centres the ball in all 24 gaps. From the ball positions CALYPSO evaluates runout Fr and the dimension over balls MdK.',
      ),
    'koleso',
  ),
];
const CMM_SAFETY = () => [
  L(
    'Pred CNC behom stojím mimo ochrannej zóny skenerov a nič neleží v dráhe portálu.',
    'Before a CNC run I stand outside the scanner zone and nothing lies in the bridge path.',
  ),
  L(
    'Obrobok je pevne upnutý; pri ručnom posuve joystickom idem k obrobku pomaly.',
    'The workpiece is firmly clamped; when jogging with the joystick I approach the part slowly.',
  ),
  L(
    'Pri kolízii alebo nečakanom pohybe stlačím núdzový STOP.',
    'In a collision or unexpected motion I press the emergency STOP.',
  ),
];
const ALARMS = () => ({
  power: L('Zapni hlavný vypínač riadenia C99m.', 'Switch on the C99m main switch.'),
  air: L(
    'Chýba tlakový vzduch pre vzduchové ložiská (min. 5,5 bar).',
    'No compressed air for the air bearings (min. 5.5 bar).',
  ),
  home: L('Osi nie sú referencované – spusti referencovanie.', 'Axes are not referenced – run the reference travel.'),
  cal: L(
    'Snímač nie je kalibrovaný – spusti Kalibráciu snímača.',
    'The stylus is not qualified – run Stylus qualification.',
  ),
  part: L('Upni obrobok, ku ktorému patrí merací plán.', 'Clamp the workpiece that belongs to the inspection plan.'),
  align: L('Najprv urob vyrovnanie (bázu) obrobku.', 'Run the base alignment of the part first.'),
  collision: L(
    'Kolízia snímača – hlava VAST sa vychýlila, osi zastavené. Odíď joystickom a daj Reset.',
    'Stylus collision – the VAST head deflected, axes stopped. Move away with the joystick and press Reset.',
  ),
  estop: L(
    'Núdzový STOP je stlačený – uvoľni ho a daj Reset.',
    'Emergency STOP is pressed – release it and press Reset.',
  ),
});
const reportHtml = (r) => {
  const rows = r.results
    .map(
      (x) =>
        `<tr><td>${L(x.sk, x.en)}</td><td>${x.nom.toFixed(4)}</td><td>${fmt(x.hi, 3)} / ${fmt(x.lo, 3)}</td><td>${x.act.toFixed(4)}</td><td>${fmt(x.dev)}</td><td style="color:${x.ok ? '#137a2c' : '#c0181f'}">${x.ok ? 'OK' : L('MIMO', 'OUT')}</td></tr>`,
    )
    .join('');
  return `<!doctype html><meta charset="utf-8"><title>CALYPSO</title><style>body{font:14px Arial;margin:24px}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px;text-align:right}td:first-child{text-align:left}</style><h2>ZEISS PRISMO 7/9/5 · ${L('Protokol merania', 'Measurement report')}</h2><p>${L('Plán', 'Plan')}: ${r.plan} · ${L('Teplota', 'Temperature')} ${r.temp.toFixed(1)} °C · ${L('Teplotná kompenzácia', 'Temperature compensation')}: ${r.comp ? L('áno', 'yes') : L('nie', 'no')}</p><table><tr><th>${L('Znak', 'Characteristic')}</th><th>${L('Menovitá', 'Nominal')}</th><th>${L('Tolerancia', 'Tolerance')}</th><th>${L('Skutočná', 'Actual')}</th><th>${L('Odchýlka', 'Deviation')}</th><th></th></tr>${rows}</table><p>${L('Výučbová simulácia – nie je to protokol CALYPSO.', 'Training simulation – not a CALYPSO report.')}</p>`;
};

function PrismoSimulator({ onBack, params }) {
  const mountRef = useRef(null),
    layerRef = useRef(null),
    tipRef = useRef(null);
  const init = {
    power: false,
    air: false,
    estop: false,
    plan: 'kalibracia',
    crashDemo: false,
    pc: 'off', // počítač: off → boot (5 s) → on
    pcApp: false,
    part: '',
    temp: 20.4,
    comp: true,
    ovr: 100,
    jogV: 50,
    slow: false,
    zone: false,
    ts: 4,
    verdict: '',
    manual: false,
  };
  const { ctl, ui, setUi, set, selected, selectPart, apiRef } = useMachine(init);
  const [hmi, setHmi] = useState(false),
    [wins, setWins] = useState([]),
    [protocols, setList] = useState(loadProtocols);
  const setProtocols = (fn) => setList((l) => storeProtocols(fn(l)));
  // systém nabehne aj vtedy, keď sa okno počítača medzitým zavrie
  useEffect(() => {
    if (ui.pc !== 'boot') return undefined;
    const t = setTimeout(() => set('pc', 'on'), BOOT_MS);
    return () => clearTimeout(t);
  }, [ui.pc]);
  const inspectOpen = wins.includes('inspect');
  useEffect(() => set('pcApp', inspectOpen), [inspectOpen]);
  useEffect(() => {
    apiRef.current.openHmi = () => setHmi(true);
  }, [apiRef]);
  const [tele, setTele] = useTele({
    phase: 'idle',
    homed: false,
    cal: null,
    aligned: false,
    tip: PRISMO.home,
    air: 0,
    alarm: null,
    results: [],
    report: null,
    progress: 0,
    pts: 0,
    time: 0,
    msg: null,
  });
  useEffect(() => {
    const c = ctl.current;
    return createClassicScene({
      mount: mountRef.current,
      layer: layerRef.current,
      tipEl: tipRef.current,
      c,
      apiRef,
      set,
      setUi,
      setTele,
      colors: [0xeef0f1, 0xd6dadd, 0x2b2d30],
      mats: {
        white: [0xf1f3f4, 0.48, 0.05],
        panelWhite: [0xe9ecee, 0.4, 0.05],
        grey: [0x9aa0a6, 0.5, 0.2],
        cab: [0xdfe3e6, 0.5, 0.1],
        carbon: [0x2a2c2e, 0.45, 0.3],
        ruby: [0xc2122a, 0.15, 0.1],
        ceramic: [0xf4f4ef, 0.2, 0.05],
        alu: [0xc9cdd1, 0.35, 0.75],
        gear: [0x8f969c, 0.32, 0.85],
        deskTop: [0xe7e7e2, 0.6, 0.05],
      },
      name: 'ZEISS PRISMO 7/9/5',
      sound: 'cmm',
      debugKey: '__prismo',
      orbitOptions: { maxDistance: 90, maxTargetY: 25 },
      stageOptions: { far: 400, floorSize: 300, gridSize: 200, fogNear: 110, fogFar: 300 },
      build: (x) => buildPrismoScene(x),
    });
  }, []);
  const parts = prismoParts();
  const act = (k, v) => apiRef.current.act?.[k]?.(v);
  const alarms = ALARMS();
  const statusMsg = tele.msg
    ? tele.msg
    : tele.alarm
      ? { kind: 'danger', text: alarms[tele.alarm] || tele.alarm }
      : !ui.power
        ? {
            kind: 'warn',
            text: L(
              'Riadenie je vypnuté – zapni hlavný vypínač C99m.',
              'The control is off – switch on the C99m main switch.',
            ),
          }
        : !tele.homed
          ? { kind: 'warn', text: L('Otvor vzduch a referencuj osi.', 'Open the air and reference the axes.') }
          : tele.phase === 'run' || tele.phase === 'home'
            ? { kind: 'run', text: `${L('CNC beh', 'CNC run')} – ${Math.round(tele.progress * 100)} %` }
            : tele.phase === 'done'
              ? {
                  kind: 'run',
                  text: L('Plán dokončený – výsledky sú v protokole.', 'Plan finished – results are in the report.'),
                }
              : {
                  kind: 'idle',
                  text: L('Vyber merací plán a spusti CNC štart.', 'Select an inspection plan and press CNC start.'),
                };
  const chips = [
    { color: ui.power ? '#3ee06c' : '#8b8f89', text: ui.power ? 'C99m' : L('vypnuté', 'off') },
    { color: tele.air >= PRISMO.airMin ? '#7fb6ff' : '#ff8a1f', text: `${tele.air.toFixed(1)} bar` },
    {
      color: tele.cal ? '#3ee06c' : '#ff8a1f',
      text: tele.cal ? L('snímač kalibrovaný', 'stylus qualified') : L('bez kalibrácie', 'not qualified'),
    },
  ];
  const T = PRISMO.temp,
    tempOk = ui.temp >= T[0] && ui.temp <= T[1];
  const jogBtn = (label, v) => (
    <button
      type="button"
      className="btn"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        apiRef.current.jog?.(v);
      }}
      onPointerUp={() => apiRef.current.jog?.([0, 0, 0])}
      onPointerCancel={() => apiRef.current.jog?.([0, 0, 0])}
    >
      {label}
    </button>
  );
  return (
    <div className="machine-app w-full flex flex-col md:flex-row">
      <SceneView
        mountRef={mountRef}
        layerRef={layerRef}
        tipRef={tipRef}
        ui={ui}
        set={set}
        parts={parts}
        selected={selected}
        selectPart={selectPart}
        chips={chips}
        onBack={onBack}
        apiRef={apiRef}
        tools={
          <button type="button" className="scene-btn" onClick={() => setHmi(true)}>
            {L('Počítač', 'Computer')}
          </button>
        }
        tips={[
          L(
            'V ručnom režime ťahaj ľavý joystick vodorovne (os X) a pravý zvisle (os Z); hlavný vypínač je na skrini C99m pod stolom, ventil vzduchu na pravej skrini stroja.',
            'In manual mode drag the left joystick horizontally (X axis) and the right one vertically (Z axis); the main switch is on the C99m cabinet under the desk, the air valve on the right machine housing.',
          ),
        ]}
      />
      {hmi && (
        <PrismoHmi
          apiRef={apiRef}
          ui={ui}
          tele={tele}
          set={set}
          onClose={() => setHmi(false)}
          pc={{ wins, setWins, protocols, setProtocols }}
        />
      )}
      <aside className="panel">
        <fieldset className="machine-settings" disabled={ui.unclamped}>
          <PanelHeader
            ui={ui}
            set={set}
            kicker={L('Simulátor · súradnicové meranie', 'Simulator · coordinate metrology')}
            title={L('Súradnicový merací stroj', 'Coordinate measuring machine')}
            sub={L(
              'Predloha: ZEISS PRISMO 7/9/5 – rozsahy X/Y/Z 700 / 900 / 500 mm, MPE_E 0,9 + L/350 µm, 19 – 22 °C, skenovacia hlava VAST XT gold, riadenie C99m, softvér CALYPSO. Odchýlky obrobkov a šum snímania sú výučbové. Mierka 1 : 100 mm.',
              'Modelled after the ZEISS PRISMO 7/9/5 – X/Y/Z ranges 700 / 900 / 500 mm, MPE_E 0.9 + L/350 µm, 19 – 22 °C, VAST XT gold scanning head, C99m controller, CALYPSO software. Workpiece deviations and probing noise are for training. Scale 1 : 100 mm.',
            )}
            rows={[
              ['X', `${tele.tip[0].toFixed(3)} mm`],
              ['Y', `${tele.tip[1].toFixed(3)} mm`],
              ['Z', `${tele.tip[2].toFixed(3)} mm`],
            ]}
            foot={[
              ui.part ? L(PARTS[ui.part].sk, PARTS[ui.part].en) : L('bez obrobku', 'no workpiece'),
              `${ui.temp.toFixed(1)} °C${tempOk ? '' : ' ⚠'}`,
            ]}
            status={statusMsg}
          />
          <CrashDemo
            onRun={() => act('crashDemo')}
            disabled={tele.phase === 'run' || tele.phase === 'home'}
            hit={ui.crashDemo && tele.alarm === 'collision'}
            happens={L(
              'Merací plán bez bezpečnej roviny: snímač zíde vedľa obrobku a prejde k ďalšiemu bodu priamo, nie ponad obrobok.',
              'An inspection plan without a safety plane: the stylus goes down beside the workpiece and moves straight to the next point instead of over the part.',
            )}
            cause={L(
              'V pláne chýba bezpečná výška medzi znakmi – driek a guľôčka narazili do boku obrobku rýchlosťou prejazdu.',
              'The plan has no clearance height between features – the stylus hit the side of the part at positioning speed.',
            )}
            prevent={L(
              'Bezpečnú kocku nastav nad najvyšší bod obrobku a upínača a nový plán prvý raz spusti so zníženou rýchlosťou. Po kolízii snímač odíď joystickom, daj Reset a znova ho nakalibruj.',
              'Set the safety cube above the highest point of the part and fixture and run a new plan at reduced speed the first time. After a collision move away with the joystick, press Reset and requalify the stylus.',
            )}
          />
          <TaskSection
            machine="prismo"
            tasks={CMM_TASK_LIST}
            apiRef={apiRef}
            params={params}
            status={statusMsg}
            onSetup={() => apiRef.current.newBlank?.()}
            safety={{ ui, set, runKey: 'running', items: CMM_SAFETY() }}
          />
          <div className="sec">
            <h2 className="sec-title mb-2">{L('Prevádzka', 'Operation')}</h2>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                className={`btn ${ui.power ? 'on' : ''}`}
                aria-pressed={ui.power}
                onClick={() => act('power')}
              >
                {ui.power ? L('Vypnúť C99m', 'C99m off') : L('Zapnúť C99m', 'C99m on')}
              </button>
              <button
                type="button"
                className={`btn ${ui.air ? 'on' : ''}`}
                aria-pressed={ui.air}
                onClick={() => act('air')}
              >
                {ui.air ? L('Zavrieť vzduch', 'Close air') : L('Otvoriť vzduch', 'Open air')}
              </button>
              <button type="button" className="btn" onClick={() => act('home')}>
                {L('Referencovať', 'Reference')}
              </button>
              <RunDock>
                <div className="cnc-run">
                  <button type="button" className="btn-run start" onClick={() => act('start')}>
                    {L('▶ CNC štart', '▶ CNC start')}
                  </button>
                  <button type="button" className="btn" onClick={() => act('hold')}>
                    {L('Zastaviť', 'Stop')}
                  </button>
                  <button type="button" className="btn" onClick={() => act('reset')}>
                    Reset
                  </button>
                </div>
              </RunDock>
              <button
                type="button"
                className={`btn ${ui.estop ? 'on' : ''}`}
                aria-pressed={ui.estop}
                onClick={() => act('estop')}
              >
                {ui.estop ? L('Uvoľniť STOP', 'Release STOP') : L('Núdzový STOP', 'Emergency STOP')}
              </button>
              <button type="button" className="btn col-span-2" onClick={() => setHmi(true)}>
                {L('Otvoriť počítač', 'Open the computer')}
              </button>
            </div>
            <SegRow
              label={L('Merací plán', 'Inspection plan')}
              value={ui.plan}
              options={PLANS()}
              onChange={(v) => set('plan', v)}
            />
            <SegRow
              label={L('Upnutý obrobok', 'Clamped workpiece')}
              value={ui.part}
              options={[
                ['', L('žiadny', 'none')],
                ['teleso', L('teleso', 'block')],
                ['koleso', L('koleso', 'gear')],
              ]}
              onChange={(v) => act('load', v)}
            />
            <Toggle
              on={ui.zone}
              label={L('Obsluha v ochrannej zóne skenerov', 'Operator inside the scanner zone')}
              onClick={() => set('zone', !ui.zone)}
            />
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Ručný posuv', 'Manual jog')}</h2>
              <SectionInfo title={L('Ručný posuv', 'Manual jog')}>
                <p>
                  {L(
                    'Podrž tlačidlo osi – stroj ide, kým ho držíš. Pri náraze snímača do obrobku, gule alebo granitu sa hlava VAST vychýli a riadenie zastaví osi (alarm kolízie, potom Reset).',
                    'Hold an axis button – the machine moves while you hold it. When the stylus hits the part, the sphere or the granite the VAST head deflects and the control stops the axes (collision alarm, then Reset).',
                  )}
                </p>
              </SectionInfo>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {jogBtn('X−', [-1, 0, 0])}
              {jogBtn('X+', [1, 0, 0])}
              {jogBtn('Y−', [0, -1, 0])}
              {jogBtn('Y+', [0, 1, 0])}
              {jogBtn('Z−', [0, 0, -1])}
              {jogBtn('Z+', [0, 0, 1])}
            </div>
            <Slider
              id="cjv"
              label={L('Rýchlosť posuvu', 'Jog speed')}
              unit="mm/s"
              min={5}
              max={150}
              step={5}
              value={ui.jogV}
              digits={0}
              onChange={(v) => set('jogV', v)}
            />
            <Slider
              id="covr"
              label={L('Override CNC', 'CNC override')}
              unit="%"
              min={10}
              max={100}
              step={10}
              value={ui.ovr}
              digits={0}
              onChange={(v) => set('ovr', v)}
            />
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Prostredie', 'Environment')}</h2>
              <SectionInfo title={L('Teplota a kompenzácia', 'Temperature and compensation')}>
                <p>
                  {L(
                    'Presnosť MPE_E 0,9 + L/350 µm platí pri 19 – 22 °C. Obrobok sa s teplotou rozťahuje (hliník 23,4 µm/m·K, oceľ 11,5 µm/m·K); teplotná kompenzácia CALYPSO prepočíta rozmery na 20 °C. Mimo rozsahu rastie rozptyl merania.',
                    'MPE_E 0.9 + L/350 µm applies at 19 – 22 °C. The workpiece expands with temperature (aluminium 23.4 µm/m·K, steel 11.5 µm/m·K); CALYPSO temperature compensation converts dimensions to 20 °C. Outside the range the measurement scatter grows.',
                  )}
                </p>
              </SectionInfo>
            </div>
            <Slider
              id="ctemp"
              label={L('Teplota v meracej miestnosti', 'Measuring room temperature')}
              unit="°C"
              min={16}
              max={28}
              step={0.1}
              value={ui.temp}
              digits={1}
              onChange={(v) => set('temp', v)}
            />
            <Toggle
              on={ui.comp}
              label={L('Teplotná kompenzácia obrobku', 'Workpiece temperature compensation')}
              onClick={() => set('comp', !ui.comp)}
            />
            <SegRow
              label={L('Zrýchlenie simulácie', 'Simulation speed')}
              value={ui.ts}
              options={[1, 4, 10, 20].map((v) => [v, `${v}×`])}
              onChange={(v) => set('ts', v)}
            />
          </div>
          <div className="sec">
            <h2 className="sec-title mb-2">{L('Výsledky merania', 'Measurement results')}</h2>
            {tele.results.length ? (
              <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
                <thead>
                  <tr className="muted">
                    <th className="text-left">{L('Znak', 'Characteristic')}</th>
                    <th className="text-right">{L('Skutočná', 'Actual')}</th>
                    <th className="text-right">{L('Odchýlka', 'Deviation')}</th>
                  </tr>
                </thead>
                <tbody>
                  {tele.results.map((r) => (
                    <tr key={r.id} style={{ color: r.ok ? 'var(--text)' : '#ff6b5e' }}>
                      <td>
                        {r.ok ? '✓ ' : '✗ '}
                        {L(r.sk, r.en)}
                      </td>
                      <td className="text-right">{r.kind === 'form' ? um(r.act) : r.act.toFixed(4)}</td>
                      <td className="text-right">{r.kind === 'form' ? `≤ ${um(r.hi)}` : fmt(r.dev)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm muted">{L('Zatiaľ bez výsledkov.', 'No results yet.')}</p>
            )}
            {tele.report && (
              <>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <button
                    type="button"
                    className={`btn ${ui.verdict === 'ok' ? 'on' : ''}`}
                    aria-pressed={ui.verdict === 'ok'}
                    onClick={() => set('verdict', 'ok')}
                  >
                    {L('Diel vyhovuje', 'Part OK')}
                  </button>
                  <button
                    type="button"
                    className={`btn ${ui.verdict === 'nok' ? 'on' : ''}`}
                    aria-pressed={ui.verdict === 'nok'}
                    onClick={() => set('verdict', 'nok')}
                  >
                    {L('Diel nevyhovuje', 'Part not OK')}
                  </button>
                </div>
                <button
                  type="button"
                  className="btn w-full mt-2"
                  onClick={() =>
                    downloadText(reportHtml(tele.report), `protokol-prismo-${tele.report.plan}.html`, 'text/html')
                  }
                >
                  {L('Stiahnuť protokol (HTML)', 'Download report (HTML)')}
                </button>
              </>
            )}
          </div>
          <ExportSection machine="prismo" apiRef={apiRef} canSave={false} canStl={false} />
          <ViewSection
            apiRef={apiRef}
            views={[
              ['celok', L('Celok', 'Overview')],
              ['obsluha', L('Miesto obsluhy', 'Operator')],
              ['snimac', L('Snímač', 'Probe')],
              ['panel', L('Ovládací panel', 'Control panel')],
              ['pracovisko', L('Pracovisko', 'Workstation')],
              ['zhora', L('Zhora', 'Top')],
            ]}
          />
          <PartsSection parts={parts} selected={selected} selectPart={selectPart} />
          <HelpFooter apiRef={apiRef} ui={ui} />
        </fieldset>
      </aside>
    </div>
  );
}

// ---------- CALYPSO na celú obrazovku: monitor so živou obrazovkou a replika ovládacieho panelu ----------
function JoyPad({ label, axes, apiRef, slot }) {
  const ref = useRef(null),
    [k, setK] = useState([0, 0]);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect(),
      x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1),
      y = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1);
    const v = [axes[0] ? x : 0, axes[1] ? y : 0];
    setK(v);
    apiRef.current.joy?.(slot, v);
  };
  const end = () => {
    setK([0, 0]);
    apiRef.current.joy?.(slot, [0, 0]);
  };
  return (
    <div className="prismo-joy">
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={Math.round((axes[0] ? k[0] : k[1]) * 100)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          move(e);
        }}
        onPointerMove={(e) => e.buttons && move(e)}
        onPointerUp={end}
        onPointerCancel={end}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1',
          borderRadius: '50%',
          background: 'radial-gradient(circle, #2b2f33 0 45%, #16181a 46% 100%)',
          touchAction: 'none',
          cursor: 'grab',
        }}
      >
        <i
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: `${50 + k[0] * 30}%`,
            top: `${50 - k[1] * 30}%`,
            width: '30%',
            height: '30%',
            transform: 'translate(-50%,-50%)',
            borderRadius: '50%',
            background: 'radial-gradient(circle at 40% 35%, #4a4f55, #0e0f10)',
            boxShadow: '0 4px 8px #0008',
          }}
        />
      </div>
      <span>{label}</span>
    </div>
  );
}
function PrismoHmi({ apiRef, ui, tele, set, onClose, pc }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });
    const key = (e) => {
      if (document.querySelector('.work-area-dialog[open], .caught')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('keydown', key, true);
      document.body.style.overflow = overflow;
      apiRef.current.joy?.(0, [0, 0]);
      apiRef.current.joy?.(1, [0, 0]);
    };
  }, []);
  const act = (k) => apiRef.current.act?.[k]?.();
  const message = ui.estop
    ? L('Núdzový STOP', 'Emergency STOP')
    : tele.alarm
      ? L('Alarm – Reset', 'Alarm – Reset')
      : { idle: 'READY', run: 'CNC', home: 'HOME', hold: 'HOLD', done: 'END' }[tele.phase] || '';
  const key = (k, label, cls, name) => (
    <button type="button" className={`prismo-key ${cls}`} aria-label={name} title={name} onClick={() => act(k)}>
      {label}
    </button>
  );
  return createPortal(
    <div
      className="hmi-fullscreen prismo-hmi"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prismo-hmi-title"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="hmi-full-toolbar">
        <strong id="prismo-hmi-title">
          ZEISS PRISMO 7/9/5 <span>{L('Počítač', 'Computer')}</span>
        </strong>
        <span className={`hmi-full-message ${tele.alarm || ui.estop ? 'alarm' : ''}`} role="status">
          {message}
        </span>
        <WorkAreaButton apiRef={apiRef} />
        <SoundToggle className="scene-btn" />
        <button
          ref={closeRef}
          type="button"
          className="scene-btn hmi-exit"
          onClick={onClose}
          aria-label={L('Späť k stroju', 'Back to machine')}
          title={L('Späť k stroju', 'Back to machine')}
        >
          ×
        </button>
      </header>
      <section className="prismo-monitor" aria-label={L('Monitor počítača', 'Computer monitor')}>
        <div className="prismo-bezel with-pc">
          <PcScreen apiRef={apiRef} ui={ui} tele={tele} set={set} {...pc} />
          <b>ZEISS</b>
        </div>
      </section>
      <section className="prismo-console" aria-label={L('Ovládací panel', 'Control panel')}>
        <JoyPad label={L('X / Y', 'X / Y')} axes={[1, 1]} apiRef={apiRef} slot={0} />
        <div className="prismo-keys">
          <div className="prismo-lcd" aria-live="polite">
            X {tele.tip[0].toFixed(3)} · Y {tele.tip[1].toFixed(3)} · Z {tele.tip[2].toFixed(3)}
          </div>
          <div className="prismo-keyrow">
            {key('start', '▶', 'go', L('CNC štart', 'CNC start'))}
            {key('hold', '■', 'stop', L('Zastaviť', 'Stop'))}
            {key('reset', '↺', 'plain', 'Reset')}
            <button
              type="button"
              className={`prismo-key plain ${ui.slow ? 'on' : ''}`}
              aria-pressed={ui.slow}
              aria-label={L('Pomalý posuv', 'Slow jog')}
              title={L('Pomalý posuv', 'Slow jog')}
              onClick={() => set('slow', !ui.slow)}
            >
              🐢
            </button>
            {key('home', '⌂', 'plain', L('Referencovať', 'Reference'))}
          </div>
          <label className="prismo-speed">
            {L('Rýchlosť', 'Speed')} {ui.jogV} mm/s
            <input
              type="range"
              min="5"
              max="150"
              step="5"
              value={ui.jogV}
              onChange={(e) => set('jogV', +e.target.value)}
            />
          </label>
          <button
            type="button"
            className={`prismo-estop ${ui.estop ? 'on' : ''}`}
            aria-pressed={ui.estop}
            aria-label={
              ui.estop ? L('Uvoľniť núdzový STOP', 'Release emergency STOP') : L('Núdzový STOP', 'Emergency STOP')
            }
            onClick={() => act('estop')}
          />
        </div>
        <JoyPad label="Z" axes={[0, 1]} apiRef={apiRef} slot={1} />
      </section>
    </div>,
    document.body,
  );
}

// ---------- obrazovka CALYPSO (kreslená do plátna, dotykové prvky) ----------
function drawCalypso(g, W, H, d) {
  g.fillStyle = '#e9edf1';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#20262d';
  g.fillRect(0, 0, W, 40);
  g.fillStyle = '#fff';
  g.font = 'bold 18px Arial';
  g.fillText('ZEISS CALYPSO', 14, 26);
  g.font = '15px Arial';
  g.fillText(`PRISMO 7/9/5 · ${d.planName}`, 170, 26);
  g.fillStyle = d.alarm ? '#e0413a' : d.phase === 'run' || d.phase === 'home' ? '#2fa34f' : '#3f7fd6';
  g.fillRect(W - 170, 8, 156, 24);
  g.fillStyle = '#fff';
  g.font = 'bold 14px Arial';
  g.fillText(d.alarm ? 'ALARM' : d.status, W - 160, 25);
  // ľavý stĺpec: postup
  g.fillStyle = '#fff';
  g.fillRect(10, 50, 230, 400);
  g.fillStyle = '#20262d';
  g.font = 'bold 14px Arial';
  g.fillText(d.tx.steps, 20, 72);
  d.steps.forEach(([t, ok, cur], i) => {
    const y = 100 + i * 34;
    g.fillStyle = ok ? '#2fa34f' : cur ? '#3f7fd6' : '#b8c0c8';
    g.beginPath();
    g.arc(30, y - 5, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.font = 'bold 12px Arial';
    g.fillText(ok ? '✓' : String(i + 1), 25.5, y - 1);
    g.fillStyle = '#20262d';
    g.font = cur ? 'bold 14px Arial' : '14px Arial';
    g.fillText(t, 48, y);
  });
  // stredný panel: pohľad zhora na obrobok a body
  g.fillStyle = '#fff';
  g.fillRect(250, 50, 330, 400);
  g.strokeStyle = '#c7ced6';
  g.strokeRect(250.5, 50.5, 330, 400);
  const k = 0.42,
    ox = 250 + 10,
    oy = 50 + 390;
  const P = (x, y) => [ox + x * k, oy - y * k];
  g.strokeStyle = '#d8dde2';
  for (let x = 0; x <= 700; x += 100) {
    const [a, b] = P(x, 0),
      [, c] = P(x, 900);
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(a, c);
    g.stroke();
  }
  d.outline.forEach((poly) => {
    g.strokeStyle = '#495462';
    g.lineWidth = 1.5;
    g.beginPath();
    poly.forEach(([x, y], i) => (i ? g.lineTo(...P(x, y)) : g.moveTo(...P(x, y))));
    g.closePath();
    g.stroke();
  });
  g.lineWidth = 1;
  g.fillStyle = '#2f7de0';
  d.pts.forEach(([x, y]) => {
    const [a, b] = P(x, y);
    g.fillRect(a - 1.5, b - 1.5, 3, 3);
  });
  const [tx, ty] = P(d.tip[0], d.tip[1]);
  g.strokeStyle = '#e0413a';
  g.beginPath();
  g.moveTo(tx - 7, ty);
  g.lineTo(tx + 7, ty);
  g.moveTo(tx, ty - 7);
  g.lineTo(tx, ty + 7);
  g.stroke();
  // pravý panel: znaky
  g.fillStyle = '#fff';
  g.fillRect(590, 50, 360, 400);
  g.fillStyle = '#20262d';
  g.font = 'bold 14px Arial';
  g.fillText(d.tx.results, 600, 72);
  g.font = '12px Arial';
  d.results.slice(0, 9).forEach((r, i) => {
    const y = 98 + i * 38;
    g.fillStyle = r.ok ? '#20262d' : '#c0181f';
    g.fillText(r.name, 600, y);
    g.textAlign = 'right';
    g.fillText(r.val, W - 18, y);
    g.textAlign = 'left';
    // tolerančný pás
    const x0 = 600,
      w = 200,
      span = r.hi - r.lo || 1,
      pos = clamp((r.dev - r.lo) / span, -0.1, 1.1);
    g.fillStyle = '#dfe5ea';
    g.fillRect(x0, y + 8, w, 8);
    g.fillStyle = r.ok ? '#2fa34f' : '#e0413a';
    g.fillRect(x0 + clamp(pos, 0, 1) * w - 2, y + 5, 4, 14);
  });
  // spodný riadok: poloha a prostredie
  g.fillStyle = '#20262d';
  g.fillRect(0, H - 108, W, 108);
  g.fillStyle = '#9fd7ff';
  g.font = '15px monospace';
  g.fillText(`X ${d.tip[0].toFixed(3)}   Y ${d.tip[1].toFixed(3)}   Z ${d.tip[2].toFixed(3)}`, 14, H - 82);
  g.fillStyle = '#e3e7eb';
  g.font = '14px Arial';
  g.fillText(d.envLine, 560, H - 82);
  d.widgets.forEach((w) => {
    g.fillStyle = w.on ? '#3f7fd6' : '#39424c';
    g.fillRect(w.x, w.y, w.w, w.h);
    g.fillStyle = '#fff';
    g.font = 'bold 14px Arial';
    const tw = g.measureText(w.label).width;
    g.fillText(w.label, w.x + (w.w - tw) / 2, w.y + w.h / 2 + 5);
  });
}

function buildPrismoScene(x) {
  const { kit, det, M, grp, v3, c, st, ctrl, push, say, anchors, views, apiRef } = x;
  const model = buildPrismo({ kit, det, M, grp });
  const cmm = createCmm();
  Object.assign(st, {
    air: 0,
    jog: [0, 0, 0],
    joy: [
      [0, 0],
      [0, 0],
    ],
    last: 0,
    partGroup: null,
    pts: 0,
  });
  // body na obrobku (zelené guľôčky)
  const MAXP = 64;
  const marks = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.022, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x2fd06a, toneMapped: false }),
    MAXP,
  );
  marks.count = 0;
  marks.userData.noMerge = true;
  x.scene.add(marks);
  const mtx = new THREE.Matrix4();
  // obrazovka CALYPSO
  const scr = (() => {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    cv.width = 960;
    cv.height = 570;
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    model.display.material.map = tx;
    model.display.material.color.set(0xffffff);
    model.display.material.needsUpdate = true;
    return { cv, tx };
  })();
  apiRef.current.getHmiCanvas = () => scr?.cv || null;
  const running = () => cmm.S.phase === 'run' || cmm.S.phase === 'home';
  const placePart = () => {
    Object.values(model.parts).forEach((g) => (g.visible = false));
    const p = cmm.S.part;
    if (!p) return;
    const g = model.parts[p.kind],
      P = PARTS[p.kind];
    const [cx, cy] =
      p.kind === 'teleso'
        ? [P.corner[0] + P.size[0] / 2 + p.pose.dx, P.corner[1] + P.size[1] / 2 + p.pose.dy]
        : [P.center[0] + p.pose.dx, P.center[1] + p.pose.dy];
    const [wx, wy, wz] = t2w(cx, cy, 0);
    g.position.set(wx, wy, wz);
    g.rotation.y = p.pose.rot;
    g.visible = true;
  };
  const act = {
    power: () => {
      if (running()) return say(L('Najprv zastav CNC beh.', 'Stop the CNC run first.'));
      push('power', !c.power);
      cmm.power(c.power);
    },
    air: () => push('air', !c.air),
    estop: () => {
      push('estop', !c.estop);
      if (c.estop) {
        cmm.hold();
        cmm.S.alarm = 'estop';
      }
    },
    home: () => {
      if (c.estop) return (cmm.S.alarm = 'estop');
      cmm.home();
    },
    start: () => {
      if (c.estop) return (cmm.S.alarm = 'estop');
      if (cmm.S.phase === 'hold') return cmm.resume();
      if (running()) return;
      cmm.run(c.plan);
      if (!cmm.S.alarm) push('verdict', '');
    },
    hold: () => cmm.hold(),
    reset: () => {
      if (c.estop) push('estop', false);
      cmm.reset();
    },
    load: (kind) => {
      if (running())
        return say(L('Počas CNC behu sa obrobok nemení.', 'The workpiece is not changed during a CNC run.'));
      if (cmm.S.tip[2] < 200)
        return say(L('Najprv zdvihni snímač nad 200 mm (Z+).', 'Raise the stylus above 200 mm first (Z+).'));
      push('part', kind);
      cmm.load(kind || null, 1);
      push('verdict', '');
      // plán sa prepne na prvý krok pre upnutý obrobok
      if (kind === 'teleso') push('plan', 'vyrovnanie');
      if (kind === 'koleso') push('plan', 'koleso');
      placePart();
    },
    plan: (p) => push('plan', p),
    // ukážka kolízie: zapne stroj, vzduch, zreferencuje osi, upne teleso a spustí plán bez bezpečnej roviny
    crashDemo: () => {
      if (running()) return;
      if (c.estop) push('estop', false);
      cmm.reset();
      if (!c.power) {
        push('power', true);
        cmm.power(true);
      }
      push('air', true);
      push('ts', 1);
      push('crashDemo', true);
      st.demo = true;
    },
  };
  apiRef.current.act = act;
  apiRef.current.toggleRun = () => (running() ? act.hold() : act.start());
  apiRef.current.newBlank = () => {
    if (!running()) cmm.load(c.part || null, 1);
    placePart();
  };
  // ručný posuv: tlačidlá v paneli, joysticky v HMI a v scéne
  apiRef.current.jog = (v) => (st.jog = v);
  apiRef.current.joy = (slot, v) => (st.joy[slot] = v);
  const blocked = (nx) => !!collides(cmm.S.part, nx);
  // ---------- dotyková obrazovka ----------
  const widgets = () => {
    const W = [],
      b = (x0, label, fn, on) => W.push({ x: x0, y: 570 - 56, w: 150, h: 40, label, fn, on });
    b(14, L('Referencovať', 'Reference'), act.home, cmm.S.phase === 'home');
    b(174, L('Kalibrácia', 'Qualify'), () => (push('plan', 'kalibracia'), act.start()), c.plan === 'kalibracia');
    b(334, L('Vyrovnanie', 'Alignment'), () => (push('plan', 'vyrovnanie'), act.start()), c.plan === 'vyrovnanie');
    b(494, L('CNC štart', 'CNC start'), act.start, cmm.S.phase === 'run');
    b(654, 'Stop', act.hold, cmm.S.phase === 'hold');
    b(814, 'Reset', act.reset, false);
    return W;
  };
  let lastW = [];
  const planName = () =>
    ({
      kalibracia: L('Kalibrácia snímača', 'Stylus qualification'),
      vyrovnanie: L('Vyrovnanie (báza)', 'Base alignment'),
      teleso: L('Meranie telesa', 'Test block'),
      koleso: L('Ozubené koleso', 'Spur gear'),
    })[c.plan];
  const outline = () => {
    const p = cmm.S.part;
    const polys = [];
    const [sx, sy] = PRISMO.sphere.pos;
    polys.push(
      Array.from({ length: 16 }, (_, i) => [
        sx + 15 * Math.cos((i / 16) * 6.283),
        sy + 15 * Math.sin((i / 16) * 6.283),
      ]),
    );
    if (!p) return polys;
    const P = PARTS[p.kind],
      cs = Math.cos(p.pose.rot),
      sn = Math.sin(p.pose.rot);
    if (p.kind === 'teleso') {
      const cx = P.corner[0] + 100 + p.pose.dx,
        cy = P.corner[1] + 70 + p.pose.dy;
      const T = (u, v) => [cx + (u - 100) * cs - (v - 70) * sn, cy + (u - 100) * sn + (v - 70) * cs];
      polys.push([T(0, 0), T(200, 0), T(200, 140), T(0, 140)]);
      P.holes.forEach((h) =>
        polys.push(
          Array.from({ length: 20 }, (_, i) =>
            T(h.x + (h.d / 2) * Math.cos((i / 20) * 6.283), h.y + (h.d / 2) * Math.sin((i / 20) * 6.283)),
          ),
        ),
      );
    } else {
      const [cx, cy] = [P.center[0] + p.pose.dx, P.center[1] + p.pose.dy];
      [32.5, 10].forEach((r) =>
        polys.push(
          Array.from({ length: 36 }, (_, i) => [
            cx + r * Math.cos((i / 36) * 6.283),
            cy + r * Math.sin((i / 36) * 6.283),
          ]),
        ),
      );
    }
    return polys;
  };
  const steps = () => {
    const S = cmm.S;
    const base = [
      [L('Vzduch a referencovanie', 'Air and referencing'), S.homed, S.phase === 'home'],
      [L('Kalibrácia snímača', 'Stylus qualification'), !!S.cal, S.plan === 'kalibracia' && running()],
    ];
    if (S.part?.kind === 'teleso')
      base.push(
        [L('Vyrovnanie: A, B1, B2', 'Alignment: A, B1, B2'), !!S.align, S.plan === 'vyrovnanie' && running()],
        [
          L('Meranie znakov telesa', 'Measure block features'),
          !!S.reports.find((r) => r.plan === 'teleso'),
          S.plan === 'teleso' && running(),
        ],
      );
    if (S.part?.kind === 'koleso')
      base.push([
        L('Tŕň A a 24 medzier', 'Mandrel A and 24 gaps'),
        !!S.reports.find((r) => r.plan === 'koleso'),
        S.plan === 'koleso' && running(),
      ]);
    base.push([L('Protokol', 'Report'), !!S.reports.length, false]);
    return base;
  };
  const drawScreen = () => {
    if (!scr) return;
    const g = scr.cv.getContext('2d');
    if (c.pc !== 'on' || !c.pcApp) {
      lastW = [];
      drawPc(g, 960, 570, c.pc, performance.now() / 1000);
    } else if (!c.power) {
      lastW = [];
      g.fillStyle = '#05080b';
      g.fillRect(0, 0, 960, 570);
      g.fillStyle = '#3a4048';
      g.font = '20px Arial';
      g.fillText(L('Riadenie C99m vypnuté', 'C99m controller off'), 360, 290);
    } else {
      lastW = widgets();
      const pts = Object.values(cmm.S.pts).flat();
      drawCalypso(g, 960, 570, {
        planName: planName(),
        phase: cmm.S.phase,
        status: { idle: 'READY', run: 'CNC RUN', home: 'HOME', hold: 'HOLD', done: 'END' }[cmm.S.phase],
        alarm: cmm.S.alarm,
        steps: steps(),
        outline: outline(),
        pts,
        tip: cmm.S.tip,
        results: cmm.S.results.map((r) => ({
          name: L(r.sk, r.en),
          ok: r.ok,
          dev: r.kind === 'form' ? r.act : r.dev,
          lo: r.kind === 'form' ? 0 : r.lo,
          hi: r.hi,
          val: r.kind === 'form' ? um(r.act) : `${r.act.toFixed(4)} (${fmt(r.dev)})`,
        })),
        envLine: `${c.temp.toFixed(1)} °C · ${st.air.toFixed(1)} bar · ${c.comp ? L('kompenzácia', 'compensation') : L('bez kompenzácie', 'no compensation')}`,
        tx: { steps: L('Merací plán', 'Inspection plan'), results: L('Znaky', 'Characteristics') },
        widgets: lastW,
      });
    }
    scr.tx.needsUpdate = true;
  };
  const hitAt = (px, py) => lastW.find((w) => px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h);
  apiRef.current.hmiPoint = (px, py) => {
    const w = hitAt(px, py);
    if (!w) return null;
    w.fn();
    return { id: w.label };
  };
  apiRef.current.hmiHover = (px, py) => !!hitAt(px, py);
  apiRef.current.paintHmi = drawScreen;
  // živý pohľad k snímaču (Priestor / Split)
  const look = new THREE.Vector3();
  apiRef.current.mountWorkArea = workAreaFeed({
    scene: x.scene,
    camera: x.camera,
    renderer: x.renderer,
    fov: 50,
    view: () => {
      model.ball.getWorldPosition(look);
      return [
        [look.x + 2.6, look.y + 1.6, look.z + 3.4],
        [look.x, look.y + 0.4, look.z],
      ];
    },
  });
  // ---------- ovládače v scéne ----------
  const B = model.panel.btn;
  const btn = (o, label, hint, action, read) => ctrl.reg({ type: 'button', label, hint, action, read }, o);
  btn(
    model.mainSw,
    LL('Hlavný vypínač C99m', 'C99m main switch'),
    LL('Zapne alebo vypne riadenie stroja.', 'Switches the machine control on or off.'),
    act.power,
    () => (c.power ? 'I' : '0'),
  );
  btn(
    model.valve,
    LL('Ventil stlačeného vzduchu', 'Compressed air valve'),
    LL(
      'Otvorí prívod vzduchu do vzduchových ložísk (asi 6 bar).',
      'Opens the air supply to the air bearings (about 6 bar).',
    ),
    act.air,
    () => `${st.air.toFixed(1)} bar`,
  );
  btn(
    model.panel.estopG,
    LL('Núdzový STOP', 'Emergency STOP'),
    LL('Okamžite zastaví všetky osi.', 'Stops all axes immediately.'),
    act.estop,
  );
  btn(
    B.start,
    LL('CNC štart', 'CNC start'),
    LL('Spustí alebo obnoví zvolený merací plán.', 'Starts or resumes the selected inspection plan.'),
    act.start,
  );
  btn(
    B.stop,
    LL('Stop', 'Stop'),
    LL('Zastaví CNC beh – pokračuje sa tlačidlom štart.', 'Stops the CNC run – continue with start.'),
    act.hold,
  );
  btn(
    B.enable,
    LL('Referencovanie', 'Reference travel'),
    LL('Prejde osami do referenčnej polohy.', 'Travels the axes to the reference position.'),
    act.home,
  );
  btn(
    B.probe,
    LL('Reset', 'Reset'),
    LL('Potvrdí alarm po kolízii alebo STOP.', 'Acknowledges the alarm after a collision or STOP.'),
    act.reset,
  );
  btn(
    B.slow,
    LL('Pomalý posuv', 'Slow jog'),
    LL('Prepne joysticky na pomalý posuv 10 mm/s.', 'Switches the joysticks to slow jog 10 mm/s.'),
    () => push('slow', !c.slow),
    () => (c.slow ? 'ON' : 'OFF'),
  );
  btn(
    model.panel.knob,
    LL('Regulátor rýchlosti', 'Speed knob'),
    LL('Mení rýchlosť posuvu joystickom (krok 25 mm/s).', 'Changes the joystick jog speed (25 mm/s steps).'),
    () => push('jogV', c.jogV >= 150 ? 25 : c.jogV + 25),
    () => `${c.jogV} mm/s`,
  );
  // joysticky: ľavý ťahom vodorovne (X), pravý zvisle (Z)
  const stickReg = (j, axis, slot) =>
    ctrl.reg(
      {
        type: 'slide',
        axis,
        label: slot ? LL('Joystick Z', 'Joystick Z') : LL('Joystick X / Y', 'Joystick X / Y'),
        hint: slot
          ? LL('Ťahaj zvisle – os Z.', 'Drag vertically – Z axis.')
          : LL('Ťahaj vodorovne – os X.', 'Drag horizontally – X axis.'),
        start: () => {},
        slide: (d) => (st.joy[slot] = slot ? [0, clamp(d / 0.4, -1, 1)] : [clamp(d / 0.6, -1, 1), 0]),
        end: () => (st.joy[slot] = [0, 0]),
      },
      j.g,
    );
  stickReg(model.panel.joyL, 'x', 0);
  stickReg(model.panel.joyR, 'y', 1);
  x.dom?.addEventListener('dblclick', (e) => {
    if (!c.manual) return;
    const hit = ctrl.pickAt(e.clientX, e.clientY);
    if (hit?.object !== model.display) return;
    e.preventDefault();
    apiRef.current.openHmi?.();
  });
  // ---------- pohľady a popisy ----------
  const tipW = () => {
    const [a, b2, cz] = t2w(...cmm.S.tip);
    return v3(a, b2, cz);
  };
  Object.assign(anchors, {
    podstavec: () => v3(-4.5, 6.0, 7.2),
    portal: () => v3(-5.0, 18.5, model.bridge.position.z),
    snimac: () => tipW().add(v3(0, 1.4, 0)),
    panel: () => v3(0.2, 7.4, 7.6),
    skenery: () => v3(-6.2, 2.2, 7.2),
    vzduch: () => v3(8.2, 5.6, 4.6),
    gula: () => v3(...t2w(640, 820, 170)),
    obrobok: () => v3(...t2w(350, 450, 80)),
    pracovisko: () => v3(13.4, 10.0, 4.6),
  });
  Object.assign(views, {
    celok: () => [
      [27, 25, 33],
      [2.5, 13, 0],
    ],
    obsluha: () => [
      [1.5, 15.5, 19],
      [0, 9.5, 0],
    ],
    snimac: () => {
      const t = tipW();
      return [[t.x + 5.2, t.y + 3.4, t.z + 6.8], [t.x, t.y + 0.6, t.z], true];
    },
    panel: () => [[0.2, 10.2, 11.2], [0.2, 6.9, 7.4], true],
    pracovisko: () => [[15.5, 13.5, 16.5], [13.4, 8.4, 4.4], true],
    zhora: () => [[0.5, 34, 6], [0.2, 8.2, 0], true],
  });
  // Pozrieť obrobok: pri nečinnom stroji so zdvihnutým snímačom
  const inspect = {
    workObj: () => (cmm.S.part ? model.parts[cmm.S.part.kind] : null),
    workSpot: () => v3(0.5, 11.5, 9.5),
    canInspect: () =>
      running()
        ? L(
            'Obrobok sa dá pozrieť, keď stroj nemeria.',
            'The workpiece can be inspected when the machine is not measuring.',
          )
        : !cmm.S.part
          ? L('Nie je upnutý žiadny obrobok.', 'No workpiece is clamped.')
          : cmm.S.tip[2] < 200
            ? L('Najprv zdvihni snímač nad 200 mm (Z+).', 'Raise the stylus above 200 mm first (Z+).')
            : null,
  };
  // ---------- slučka ----------
  const beacon = createBeacon(model.lamps);
  const crash = createCrash(x.scene, { scale: 0.6 });
  let last = 0;
  model.setTip(...cmm.S.tip);
  const update = (dt, t) => {
    // vzduch: tlak stúpa a klesá s ventilom
    st.air = approach(st.air, c.air ? PRISMO.air : 0, (c.air ? 3 : 2) * dt);
    cmm.setAir(st.air);
    cmm.setEnv({ temp: c.temp, comp: c.comp, slow: c.zone });
    if (c.estop && running()) cmm.hold();
    if (st.demo && !running() && st.air >= PRISMO.airMin + 0.3) {
      if (!cmm.S.homed || cmm.S.tip[2] < 200) cmm.home();
      else {
        if (!cmm.S.part) act.load('teleso');
        st.demo = false;
        cmm.runCrash();
        st.demoView = true;
      }
    }
    cmm.advance(dt * c.ts, c.ovr / 100);
    if ((cmm.S.alarm === 'collision') !== !!st.crashed) {
      st.crashed = cmm.S.alarm === 'collision';
      if (st.crashed) {
        crash.bang(tipW(), 0.35);
        if (st.demoView) apiRef.current.view?.('snimac');
        st.demoView = false;
      } else crash.clear();
    }
    crash.update(dt);
    beacon.set(
      beaconState({
        power: c.power,
        alarm: !!cmm.S.alarm || c.estop,
        run: running(),
        wait: cmm.S.phase === 'hold',
        done: cmm.S.phase === 'done',
      }),
      dt,
    );
    // ručný posuv (tlačidlá alebo joysticky), nie počas CNC behu
    const vmax = c.slow ? 10 : c.jogV;
    const v = [
      (st.jog[0] + st.joy[0][0]) * vmax,
      (st.jog[1] + st.joy[0][1]) * vmax,
      (st.jog[2] + st.joy[1][1]) * vmax,
    ].map((q) => clamp(q, -vmax, vmax));
    if (!c.estop && !cmm.S.collide && v.some((q) => q !== 0)) cmm.jog(v, dt, blocked);
    // joysticky sa vychýlia podľa povelu
    model.panel.joyL.stick.rotation.set(
      -st.joy[0][1] * 0.35 - st.jog[1] * 0.35,
      0,
      -st.joy[0][0] * 0.35 - st.jog[0] * 0.35,
    );
    model.panel.joyR.stick.rotation.set(-(st.joy[1][1] + st.jog[2]) * 0.35, 0, 0);
    model.setTip(...cmm.S.tip);
    model.panel.estop.position.y = c.estop ? -0.04 : 0;
    model.mainKnob.rotation.z = c.power ? -Math.PI / 2 : 0;
    model.valve.rotation.x = c.air ? 0 : Math.PI / 2;
    const na = Math.PI * 0.75 + (st.air / 10) * Math.PI * 1.5; // uhol stupnice manometra (0 – 10 bar)
    model.needle.rotation.x = Math.atan2(-Math.cos(na), -Math.sin(na));
    model.field.visible = c.power;
    model.field.material.opacity = c.zone && running() ? 0.32 : 0.1;
    // namerané body na obrobku
    const pts = Object.values(cmm.S.pts).flat();
    marks.count = Math.min(MAXP, pts.length);
    for (let i = 0; i < marks.count; i++) {
      const [a, b2, cz] = t2w(...pts[pts.length - marks.count + i]);
      mtx.makeTranslation(a, b2, cz);
      marks.setMatrixAt(i, mtx);
    }
    marks.instanceMatrix.needsUpdate = true;
    // dotyk: krátke rozsvietenie guľôčky
    model.ball.material.emissive?.setHex(cmm.S.touch < 0.12 ? 0x55ff99 : 0x000000);
    if (scr && t - last > 0.25) {
      last = t;
      drawScreen();
    }
  };
  const measure = () => ({
    homed: cmm.S.homed,
    cal: cmm.S.cal,
    align: cmm.S.align,
    reports: cmm.S.reports,
    verdict: c.verdict,
  });
  return {
    update,
    ...inspect,
    idleUpdate: (dt) => {
      st.air = approach(st.air, c.air ? PRISMO.air : 0, 3 * dt);
      cmm.setAir(st.air);
    },
    tele: () => ({
      phase: cmm.S.phase,
      homed: cmm.S.homed,
      cal: cmm.S.cal ? { d: cmm.S.cal.r * 2 } : null,
      aligned: !!cmm.S.align,
      tip: [...cmm.S.tip],
      air: st.air,
      alarm: cmm.S.alarm,
      results: cmm.S.results,
      report: cmm.S.reports[0] || null,
      progress: cmm.progress(),
      pts: Object.values(cmm.S.pts).flat().length,
      time: cmm.S.time,
    }),
    measure,
    sound: () => ({ motor: c.power ? (st.air > 3 ? 0.35 : 0.15) : 0, cut: running() ? 0.25 : 0 }),
  };
}

export { PrismoSimulator };
export default PrismoSimulator;
