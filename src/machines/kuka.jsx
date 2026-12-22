import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { beaconState, createBeacon } from '../core/beacon';
import { createCrash } from '../core/crash';
import { downloadText } from '../core/download';
import { L, LL } from '../core/i18n';
import { approach } from '../core/util';
import { workAreaFeed } from '../core/workAreaFeed';
import { CrashDemo } from '../ui/crashDemo';
import { SectionInfo } from '../ui/sectionInfo';
import { ExportSection, TaskSection } from '../ui/tools';
import { useTouchScreen } from '../ui/touchScreen';
import { WorkAreaButton } from '../ui/workAreaWindow';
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
} from '../ui/common';
import { CycleRun, StartSteps } from '../ui/runPanel';
import { createClassicScene } from './classic/scaffold';
import {
  PARAM_NAMES,
  clock,
  drawFswHmi,
  drawFswOff,
  num as dec,
  partName,
  subName,
  spindleAmps,
} from './precision/fswHmi';
import { FSW_MATS, FSW_PX, buildFsw, fswGlass } from './precision/fswModel';
import {
  FSW,
  PARAMS,
  PARTS,
  PART_IDS,
  SHOULDER,
  createFsw,
  fswChecks,
  programs,
  seamLength,
  weldTime,
} from './precision/fswProcess';
import { HOME_Q, kukaAngles, toWorld } from './precision/fswRobot';

// =====================================================================
// KUKA cell4_FSW – robotická bunka na trecie zváranie s premiešaním: KR 300 R2800-2 MT a dva stoly
// =====================================================================
const shortPart = (id) =>
  ({
    chladic: L('chladič', 'cooler'),
    vana: L('dno vane', 'tray floor'),
    plechy: L('plechy', 'sheets'),
  })[id];

const fswParts = () =>
  mkParts([
    [
      'robot',
      'Robot',
      'Robot',
      'Šesťosový robot KR 300 R2800-2 MT',
      'Six-axis robot KR 300 R2800-2 MT',
      'Robot radu KR FORTEC ultra s nosnosťou 300 kg a dosahom 2 800 mm. Vyhotovenie MT je tuhšie, lebo nástroj musí pri trecom zváraní tlačiť na diel silou až 10 kN. V smere Z riadi robot silu, v smeroch X a Y polohu.',
      'A KR FORTEC ultra robot with a 300 kg payload and 2,800 mm reach. The MT version is stiffer because in friction stir welding the tool has to press on the part with up to 10 kN. The robot controls force in Z and position in X and Y.',
    ],
    [
      'hlava',
      'Hlava FSW',
      'FSW head',
      'Vreteno s nástrojom: rameno a hrot',
      'Spindle with the tool: shoulder and pin',
      'Vreteno otáča nástrojom z nástrojovej ocele. Hrot sa vnorí do spoja a premieša obe strany, rameno trením ohrieva povrch a drží materiál dole. Materiál sa neroztaví: zmäkne pri 80 – 90 % teploty tavenia. Netreba plyn ani prídavný drôt a nevzniká dym ani oslnenie.',
      'The spindle turns a tool-steel tool. The pin plunges into the joint and stirs both sides, the shoulder heats the surface by friction and holds the material down. The metal does not melt: it softens at 80 – 90 % of the melting temperature. No gas or filler wire is needed and there is no fume or glare.',
    ],
    [
      'stoly',
      'Zváracie stoly',
      'Worktables',
      'Dva stoly, zváracia plocha 1 250 × 880 mm',
      'Two worktables, welding area 1,250 × 880 mm',
      'Každý stôl má vlastné dvere. Kým robot zvára na jednom, na druhom sa vymieňa diel, preto robot takmer nestojí. Prípravok musí diel držať pevne: sila nástroja by plechy inak roztlačila od seba.',
      'Each table has its own door. While the robot welds on one, the part on the other is changed, so the robot is hardly ever idle. The fixture must hold the part firmly, otherwise the tool force would push the sheets apart.',
    ],
    [
      'obrobok',
      'Diel so zvarom',
      'Welded part',
      'Hliníkový diel zo zliatiny EN AW-6082',
      'Aluminium part made of EN AW-6082',
      'Na výber je chladič s vekom, dno batériovej vane zo štyroch profilov a dva plechy 5 mm. Zvar spoznáš podľa oblúkových stôp ramena. Na konci zostane diera po hrote, preto sa zvar končí mimo namáhaného miesta.',
      'Choose a cooler with a lid, a battery tray floor made of four profiles or two 5 mm sheets. The weld shows curved marks of the shoulder. The pin leaves a hole at the end, so the weld is ended outside the loaded area.',
    ],
    [
      'dvere',
      'Rolovacie dvere',
      'Roll doors',
      'Rolovacie dvere so svetelnou závorou',
      'Roll doors with a light curtain',
      'Dvere stola, na ktorom robot pracuje, sú zamknuté. Druhé sa dajú otvoriť, lebo bezpečné riadenie KUKA.SafeOperation nepustí robota k otvorenému stolu.',
      'The door of the table where the robot works is locked. The other one can be opened because the safe control KUKA.SafeOperation keeps the robot away from the open table.',
    ],
    [
      'plot',
      'Oplotenie',
      'Fence',
      'Polykarbonátové oplotenie so servisnou bránou',
      'Polycarbonate fence with a maintenance gate',
      'Priehľadné výplne oddeľujú obsluhu od robota. Servisná brána má zámok (žltý) a otvorí sa až po zastavení robota. Bunka zaberá 5 600 × 4 600 mm.',
      'Transparent panes separate the operator from the robot. The maintenance gate has a lock (yellow) and opens only when the robot has stopped. The cell takes 5,600 × 4,600 mm.',
    ],
    [
      'krc',
      'Riadenie robota',
      'Robot controller',
      'Skriňa KR C5 triplecab so softvérom KSS 8.7',
      'KR C5 triplecab with KSS 8.7 software',
      'Riadi pohony šiestich osí a vreteno. Na dverách je hlavný vypínač.',
      'It controls the drives of the six axes and the spindle. The main switch is on the door.',
    ],
    [
      'rozvadzac',
      'Rozvádzač a médiá',
      'Cabinet and media',
      'Rozvádzač bunky s PLC a prívod médií',
      'Cell cabinet with PLC and media supply',
      'Programovateľný automat Siemens série 1500 spája robota, dvere, upínanie a bezpečnosť. Vedľa je jednotka stlačeného vzduchu pre upínky a chladenie vretena.',
      'A Siemens 1500 series PLC links the robot, doors, clamping and safety. Next to it is the compressed air unit for the clamps and the spindle cooling.',
    ],
    [
      'hmi',
      'Panel HMI',
      'HMI panel',
      'HMI Advanced 23,4" pri dverách',
      'HMI Advanced 23.4" by the doors',
      'Obsluha tu vyberá diely, zatvára dvere a spúšťa zváranie. Monitorovanie PCD kreslí otáčky, posuv, silu a teplotu a porovnáva ich s hranicami.',
      'Here the operator selects parts, closes the doors and starts welding. PCD monitoring plots speed, feed, force and temperature and compares them with the limits.',
    ],
    [
      'konzola',
      'Konzola s IPC',
      'IPC console',
      'Priemyselný počítač s monitorom a smartPADom',
      'Industrial PC with monitor and smartPAD',
      'Počítač ukladá údaje o každom zvare. Na boku visí smartPAD, ktorým sa robot programuje a ručne posúva.',
      'The PC stores data on every weld. The smartPAD hanging on its side is used to program and jog the robot.',
    ],
    [
      'cistenie',
      'Stanica nástroja',
      'Tool station',
      'Čistenie, meranie a zásobník nástrojov',
      'Tool cleaning, measuring and rack',
      'Na stacionárne rameno sa lepí hliník, preto ho kefa v bielej stanici čistí. Snímač na stĺpiku kontroluje dĺžku hrotu a odhalí zlomený hrot, v stojane sú náhradné nástroje.',
      'Aluminium sticks to a stationary shoulder, so the brush in the white station cleans it. The sensor on the post checks the pin length and detects a broken pin; spare tools stand in the rack.',
    ],
    [
      'manipulator',
      'Manipulátor',
      'Load manipulator',
      'Ručný manipulátor na vkladanie dielov',
      'Manual manipulator for loading parts',
      'Kĺbové rameno nadľahčí ťažký diel a obsluha ho uloží do prípravku. Dosiahne na oba stoly.',
      'The articulated arm carries the weight of a heavy part while the operator places it in the fixture. It reaches both tables.',
    ],
  ]);

const NEED = () => ({
  power: L('Zapni hlavný vypínač na skrini KR C5.', 'Switch on the main switch on the KR C5 cabinet.'),
  media: L('Otvor stlačený vzduch a chladenie vretena.', 'Open the compressed air and the spindle cooling.'),
  part: L('Vlož na stôl diel.', 'Load a part on the table.'),
  clamp: L('Upni diel v prípravku.', 'Clamp the part in the fixture.'),
  door: L('Zatvor rolovacie dvere stola.', 'Close the roll door of the table.'),
  drives: L('Zapni pohony robota.', 'Switch on the robot drives.'),
  home: L('Presuň robota do základnej polohy.', 'Move the robot to the home position.'),
  broken: L('Hrot je zlomený – vymeň nástroj.', 'The pin is broken – change the tool.'),
  finished: L(
    'Diel na tomto stole je hotový. Vlož nový diel alebo zváraj druhý stôl.',
    'The part on this table is finished. Load a new part or weld the other table.',
  ),
});
const ALARMS = () => ({
  power: L(
    'Výpadok napájania – robot stojí. Zapni ho a daj Reset.',
    'Power lost – the robot stopped. Switch on and Reset.',
  ),
  media: L(
    'Chýba chladenie vretena – robot stojí. Otvor médiá a daj Reset.',
    'No spindle cooling – the robot stopped. Open the media and Reset.',
  ),
  collision: L(
    'Kolízia nástroja s prípravkom – pohony sa vypli. Daj Reset, zapni pohony a presuň robota do základnej polohy.',
    'The tool hit the fixture – the drives switched off. Reset, switch on the drives and move the robot home.',
  ),
  pin: L(
    'Hrot sa zlomil v studenom materiáli. Predĺž výdrž alebo zníž rýchlosť, daj Reset a vymeň nástroj.',
    'The pin broke in cold material. Extend the dwell or lower the speed, Reset and change the tool.',
  ),
  estop: L('Núdzový STOP je stlačený – uvoľni ho a daj Reset.', 'Emergency STOP is pressed – release it and Reset.'),
});
// čo chyba znamená a ako ju odstrániť
const DEFECTS = () => ({
  tunnel: [
    L('Tunel vo zvare', 'Tunnel defect'),
    L(
      'Materiál je studený alebo málo stlačený. Pridaj otáčky, zníž rýchlosť alebo zvýš prítlačnú silu.',
      'The material is too cold or not pressed enough. Raise the spindle speed, lower the welding speed or raise the axial force.',
    ),
  ],
  flash: [
    L('Výronky na okraji', 'Flash at the edge'),
    L(
      'Materiál je príliš mäkký alebo ho rameno vytláča. Zníž silu alebo otáčky, prípadne zrýchli posuv.',
      'The material is too soft or the shoulder squeezes it out. Lower the force or the spindle speed, or feed faster.',
    ),
  ],
  root: [
    L('Neprevarený koreň', 'Lack of penetration'),
    L('Hrot je krátky na hrúbku spoja. Zvoľ dlhší hrot.', 'The pin is too short for the joint. Choose a longer pin.'),
  ],
  deep: [
    L('Hrot prešiel až do podložky', 'Pin reached the backing'),
    L(
      'Hrot je dlhý alebo je sila veľká. Zvoľ kratší hrot.',
      'The pin is too long or the force too high. Choose a shorter pin.',
    ),
  ],
  off: [
    L('Zvar vedľa spoja', 'Weld off the joint'),
    L(
      'Diel nesedí v prípravku presne. Zapni laserové hľadanie polohy spoja.',
      'The part does not sit exactly in the fixture. Switch on laser seam detection.',
    ),
  ],
  hole: [
    L('Diera po hrote vo zvare', 'Pin hole in the weld'),
    L(
      'Zváranie sa prerušilo uprostred zvaru. Nástroj sa má vytiahnuť až na konci dráhy.',
      'Welding was interrupted in the middle of the seam. The tool should be retracted only at the end of the path.',
    ),
  ],
});
const SAFETY = () => [
  L(
    'Dvere stola, na ktorom sa bude zvárať, zatvorím a do bunky nevstupujem.',
    'I close the door of the table to be welded and do not enter the cell.',
  ),
  L(
    'Servisnú bránu otváram len pri vypnutých a zamknutých pohonoch.',
    'I open the maintenance gate only with the drives off and locked.',
  ),
  L(
    'Diel je upnutý všetkými upínkami, na dráhe nástroja nič neleží.',
    'All clamps hold the part and nothing lies on the tool path.',
  ),
  L(
    'Zvar a nástroj sú po zváraní horúce – používam rukavice.',
    'The weld and the tool are hot after welding – I wear gloves.',
  ),
];

// výkres: pôdorys dielu so zvarmi
function PartDrawing({ id }) {
  const P = PARTS[id],
    [w, h] = P.size,
    k = Math.min(176 / w, 128 / h),
    X = (x) => 100 + x * k,
    Y = (y) => 84 - y * k;
  const seam = (s) => {
    const pts = [];
    for (let u = 0; u <= s.len; u += Math.max(4, s.len / 160)) pts.push(s.at(u));
    pts.push(s.at(s.len));
    return pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  };
  const end = P.seams[0].at(P.seams[0].len);
  const lines = [
    `${w} × ${h} mm`,
    `${L('hrúbka spoja', 'joint thickness')} ${P.t} mm`,
    `${P.seams.length}× ${L('zvar', 'seam')}, ${Math.round(seamLength(id))} mm`,
    'EN AW-6082',
  ];
  return (
    <svg viewBox="0 0 320 168" role="img" aria-label={partName(id)}>
      <rect
        x={X(-w / 2)}
        y={Y(h / 2)}
        width={w * k}
        height={h * k}
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      {P.seams.map((s, i) => (
        <polyline key={i} points={seam(s)} fill="none" stroke="#ff7a2e" strokeWidth="3.2" strokeLinejoin="round" />
      ))}
      <circle cx={X(end[0])} cy={Y(end[1])} r="3.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      {lines.map((t, i) => (
        <text key={t} x="204" y={44 + i * 20} fontSize="11" fill="currentColor">
          {t}
        </text>
      ))}
    </svg>
  );
}
const mkTask = (id, title, desc) => {
  const labels = {
    done: () => L('Všetky zvary dokončené', 'All seams finished'),
    heat: () =>
      `${L('Teplota pod nástrojom', 'Temperature under the tool')} ${Math.round(0.8 * FSW.Tm)} – ${Math.round(0.9 * FSW.Tm)} °C`,
    off: () => L('Hrot ide po spoji (odchýlka do 0,6 mm)', 'The pin follows the joint (within 0.6 mm)'),
    tight: () => L('Tesný zvar po celom obvode', 'Leak-tight weld all around'),
    eff: () => L('Pevnosť zvaru aspoň 70 % základného materiálu', 'Weld strength at least 70 % of the base material'),
    root: () => L('Prevarený koreň', 'Full penetration'),
    time: () => L('Zváranie trvá najviac 240 s', 'Welding takes at most 240 s'),
    clean: () => L('Bez chýb', 'No defects'),
  };
  return {
    id,
    title,
    desc,
    setup: { part: id },
    drawing: () => <PartDrawing id={id} />,
    checks: (m) => fswChecks(id, m).map((c) => ({ ...c, label: labels[c.key]() })),
  };
};
const TASKS = [
  mkTask(
    'chladic',
    () => L('Chladič: tesný zvar veka', 'Cooler: leak-tight lid weld'),
    () =>
      L(
        'Priprav bunku podľa krokov a zvar veko chladiča po celom obvode. Diel nesedí v prípravku presne, preto nechaj laser najprv nájsť polohu spoja. Kvapalina nesmie unikať, zvar teda nesmie mať tunel ani dieru po hrote.',
        'Prepare the cell step by step and weld the cooler lid all around. The part does not sit exactly in the fixture, so let the laser find the joint first. The coolant must not leak, so the weld must have no tunnel and no pin hole.',
      ),
  ),
  mkTask(
    'plechy',
    () => L('Plechy 5 mm: správny nástroj', '5 mm sheets: the right tool'),
    () =>
      L(
        'Zvar dva plechy na tupo. Hrot musí byť len o málo kratší ako hrúbka plechu, inak koreň ostane neprevarený. Over pevnosť zvaru.',
        'Butt weld two sheets. The pin must be only slightly shorter than the sheet thickness, otherwise the root is not joined. Check the weld strength.',
      ),
  ),
  mkTask(
    'vana',
    () => L('Dno vane: rýchlejšie bez chýb', 'Tray floor: faster without defects'),
    () =>
      L(
        'Tri dlhé zvary trvajú s odporúčaným programom vyše 5 minút. Zrýchli zváranie tak, aby stačilo 240 s. Pri vyššej rýchlosti materiál chladne, preto uprav aj otáčky.',
        'With the recommended program the three long seams take over 5 minutes. Speed up the welding to 240 s or less. The material gets colder at a higher speed, so adjust the spindle speed too.',
      ),
  ),
];
const reportHtml = (r) => {
  const D = DEFECTS(),
    N = PARAM_NAMES();
  const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`,
    rng = (q, d) => `${dec(q[0], d)} – ${dec(q[1], d)}`;
  return `<!doctype html><meta charset="utf-8"><title>${L('Protokol zvaru FSW', 'FSW weld report')}</title><style>body{font:14px Arial;margin:24px}table{border-collapse:collapse;margin-bottom:16px}td{border:1px solid #999;padding:4px 10px}</style><h2>${L('Protokol zvaru FSW', 'FSW weld report')} · ${partName(r.part)}</h2><table>${[
    row(L('Stôl', 'Table'), r.table + 1),
    row(L('Zvary', 'Seams'), `${r.seams}× · ${Math.round(r.len)} mm`),
    row(L('Čas zvárania', 'Welding time'), clock(r.time)),
    row(L('Teplota pod nástrojom', 'Temperature under the tool'), `${rng(r.T, 0)} °C`),
    row(L('Prítlačná sila', 'Axial force'), `${rng(r.F, 2)} kN`),
    row(L('Odchýlka hrotu od spoja', 'Pin offset from the joint'), `${dec(Math.abs(r.err), 2)} mm`),
    row(L('Pevnosť voči základnému materiálu', 'Strength versus the base material'), `${Math.round(r.eff * 100)} %`),
    row(L('Tesnosť', 'Leak tightness'), r.tight ? L('áno', 'yes') : L('nie', 'no')),
    row(L('Chyby', 'Defects'), r.defects.length ? r.defects.map(([k]) => D[k][0]).join(', ') : L('žiadne', 'none')),
  ].join('')}</table><table>${Object.keys(PARAMS)
    .map((k) => row(N[k][0], `${dec(r.params[k], PARAMS[k][3])} ${N[k][1]}`))
    .join('')}${row(L('Dĺžka hrotu', 'Pin length'), `${dec(r.params.pin, 1)} mm`)}</table><p>${L(
    'Výučbová simulácia – nie je to schválený postup zvárania (WPS).',
    'Training simulation – not an approved welding procedure (WPS).',
  )}</p>`;
};
const statusWord = ({ phase, sub }) =>
  phase === 'run'
    ? subName(sub).toUpperCase()
    : { idle: L('PRIPRAVENÉ', 'READY'), home: 'HOME', hold: L('ZASTAVENÉ', 'STOPPED'), done: L('HOTOVO', 'DONE') }[
        phase
      ] || '';
const SPEEDS = [1, 5, 20, 60];

function KukaSimulator({ onBack, params }) {
  const mountRef = useRef(null),
    layerRef = useRef(null),
    tipRef = useRef(null);
  const init = {
    power: false,
    media: false,
    estop: false,
    door0: false,
    door1: false,
    part0: 'chladic', // diely sú vložené hneď po otvorení
    part1: 'vana',
    table: 0,
    prog: programs(),
    seam: true,
    both: false,
    heat: false,
    map: false,
    ts: 5,
    jogV: 60,
    hmiTab: 'act',
    crashDemo: false,
    manual: false,
  };
  const { ctl, ui, setUi, set, selected, selectPart, apiRef } = useMachine(init);
  const [hmi, setHmi] = useState(false);
  useEffect(() => {
    apiRef.current.openHmi = () => setHmi(true);
  }, [apiRef]);
  const blank = (part) => ({ part, clamped: false, door: 0, progress: 0, left: 0, report: null, found: null, n: 0 });
  const [tele, setTele] = useTele({
    phase: 'idle',
    sub: '',
    k: 0,
    alarm: null,
    drives: false,
    homed: false,
    broken: false,
    T: 20,
    F: 0,
    axes: kukaAngles(HOME_Q),
    pos: [0, 0, 0],
    tables: [blank('chladic'), blank('vana')],
    now: null,
    need: 'power',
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
      colors: [0x3c4750, 0x232a30, 0x15171a],
      mats: { ...FSW_MATS, ...fswGlass() },
      name: 'KUKA cell4_FSW',
      sound: 'fsw',
      debugKey: '__fsw',
      orbitOptions: { maxDistance: 140, maxTargetY: 34 },
      stageOptions: { far: 520, floorSize: 380, gridSize: 260, fogNear: 160, fogFar: 400 },
      build: (x) => buildFswScene(x),
    });
  }, []);
  const parts = fswParts();
  const act = (k, v) => apiRef.current.act?.[k]?.(v);
  const alarms = ALARMS(),
    need = NEED(),
    names = PARAM_NAMES(),
    D = DEFECTS(),
    k = ui.table,
    T = tele.tables[k],
    run = tele.phase === 'run',
    busy = run || tele.phase === 'home',
    mine = run && tele.k === k, // robot práve zvára na zvolenom stole
    p = ui.prog[T.part],
    n = tele.now,
    r = T.report;
  const setP = (key, v) => set('prog', { ...ui.prog, [T.part]: { ...p, [key]: v } });
  const doorOn = ui[`door${k}`];
  const status = tele.msg
    ? tele.msg
    : ui.estop || tele.alarm
      ? { kind: 'danger', text: alarms[ui.estop ? 'estop' : tele.alarm] || tele.alarm }
      : tele.phase === 'home'
        ? { kind: 'run', text: L('Robot sa presúva…', 'The robot is moving…') }
        : run
          ? {
              kind: 'run',
              text: `${L('Stôl', 'Table')} ${tele.k + 1}: ${subName(tele.sub).toLowerCase()} – ${Math.round(tele.tables[tele.k].progress * 100)} %`,
            }
          : tele.phase === 'hold' && !tele.need
            ? {
                kind: 'warn',
                text: L(
                  'Zváranie je prerušené a vo zvare ostala diera. Pokračuj tlačidlom Spustiť zváranie.',
                  'Welding is interrupted and a hole remains in the weld. Continue with Start welding.',
                ),
              }
            : r
              ? {
                  kind: 'run',
                  text: L(
                    'Diel je zvarený – pozri výsledok kontroly, otvor dvere a vymeň ho.',
                    'The part is welded – see the inspection result, open the door and change it.',
                  ),
                }
              : tele.need
                ? { kind: 'warn', text: need[tele.need] }
                : tele.broken
                  ? { kind: 'warn', text: need.broken }
                  : {
                      kind: 'idle',
                      text: L('Bunka je pripravená – spusti zváranie.', 'The cell is ready – start welding.'),
                    };
  const chips = [
    {
      color: tele.drives ? '#3ee06c' : ui.power ? '#ffd23c' : '#8b8f89',
      text: tele.drives ? L('pohony zapnuté', 'drives on') : ui.power ? 'KR C5' : L('vypnuté', 'off'),
    },
    { color: tele.T > 300 ? '#ff7a3c' : '#7fb6ff', text: `${Math.round(tele.T)} °C` },
    ...[0, 1].map((i) => ({
      color: tele.tables[i].door > 0.98 ? '#3ee06c' : '#ff8a1f',
      text: `${L('dvere', 'door')} ${i + 1} ${tele.tables[i].door > 0.98 ? L('zatvorené', 'closed') : L('otvorené', 'open')}`,
    })),
  ];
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
  const result = (label, value, ok) => (
    <tr style={{ color: ok === false ? '#ff6b5e' : 'var(--text)' }}>
      <td>
        {ok === undefined ? '' : ok ? '✓ ' : '✗ '}
        {label}
      </td>
      <td className="text-right tnum">{value}</td>
    </tr>
  );
  return (
    <div className="machine-app modern-app w-full flex flex-col md:flex-row">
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
          <>
            <button type="button" className="scene-btn" onClick={() => apiRef.current.view?.('zvar')}>
              {L('Pohľad na zvar', 'Weld view')}
            </button>
            <button
              type="button"
              className={`scene-btn ${ui.heat ? 'on' : ''}`}
              aria-pressed={ui.heat}
              onClick={() => set('heat', !ui.heat)}
            >
              {L('Teplotná mapa', 'Temperature map')}
            </button>
            <button type="button" className="scene-btn" onClick={() => setHmi(true)}>
              HMI
            </button>
          </>
        }
        tips={[
          L(
            'Hliník pri 500 °C viditeľne nežiari, preto teplotu ukáže až teplotná mapa. V ručnom režime klikni na hlavný vypínač, ventil vzduchu, tlačidlá pri dverách alebo pod obrazovkou HMI.',
            'Aluminium does not glow visibly at 500 °C, so only the temperature map shows the heat. In manual mode click the main switch, the air valve, the buttons by the doors or below the HMI screen.',
          ),
        ]}
      />
      {hmi && <FswHmi apiRef={apiRef} ui={ui} tele={tele} onClose={() => setHmi(false)} />}
      <aside className="panel">
        <fieldset className="machine-settings" disabled={ui.unclamped}>
          <PanelHeader
            ui={ui}
            set={set}
            kicker={L('Simulátor · trecie zváranie', 'Simulator · friction stir welding')}
            title={L('Robotická bunka FSW', 'Robotic FSW cell')}
            sub={L(
              'Predloha: KUKA cell4_FSW midsize single – robot KR 300 R2800-2 MT, dva stoly so zváracou plochou 1 250 × 880 mm, riadenie KR C5 triplecab, pôdorys 5 600 × 4 600 mm. Vzťahy medzi parametrami a zvarom sú výučbové. Mierka 1 : 100 mm.',
              'Modelled after the KUKA cell4_FSW midsize single – KR 300 R2800-2 MT robot, two tables with a 1,250 × 880 mm welding area, KR C5 triplecab controller, footprint 5,600 × 4,600 mm. The relations between parameters and weld are for training. Scale 1 : 100 mm.',
            )}
            rows={[
              ['X', `${dec(tele.pos[0], 1)} mm`],
              ['Y', `${dec(tele.pos[1], 1)} mm`],
              ['Z', `${dec(tele.pos[2], 1)} mm`],
              ['F', `${dec(tele.F, 1)} kN`],
            ]}
            foot={[`${L('Stôl', 'Table')} ${tele.k + 1}`, `${Math.round(tele.T)} °C`]}
            status={status}
          />
          <CrashDemo
            onRun={() => act('crashDemo')}
            disabled={busy}
            hit={ui.crashDemo && tele.alarm === 'collision'}
            happens={L(
              'V prípravku je iný diel, ako čaká program: robot ide dole na miesto, kde stojí upínka.',
              'The fixture holds a different part than the program expects: the robot goes down where a clamp stands.',
            )}
            cause={L(
              'Program nezodpovedal vloženému prípravku, preto nástroj narazil do upínky. Robot zastavil, keď vzrástla sila.',
              'The program did not match the fixture, so the tool hit a clamp. The robot stopped when the force rose.',
            )}
            prevent={L(
              'Prípravok musí hlásiť riadeniu svoj kód a program sa podľa neho vyberie sám. Nový program prvý raz pusti pomaly a vyššie nad dielom.',
              'The fixture has to report its code to the control so that the program is selected automatically. Run a new program slowly and above the part first.',
            )}
          />
          <TaskSection
            machine="kuka"
            tasks={TASKS}
            apiRef={apiRef}
            params={params}
            status={status}
            onSetup={(t) => act('load', { k, part: t.setup?.part || T.part })}
            safety={{ ui, set, runKey: 'running', items: SAFETY() }}
          />
          <div className="sec">
            <h2 className="sec-title mb-2">{L('Prevádzka', 'Operation')}</h2>
            <SegRow
              label={L('Pracovať so stolom', 'Work with table')}
              value={k}
              options={[0, 1].map((v) => [v, `${L('Stôl', 'Table')} ${v + 1}`])}
              onChange={(v) => act('table', v)}
            />
            <StartSteps
              steps={[
                {
                  off: L('Zapnúť hlavný vypínač', 'Switch on the main switch'),
                  done: L('Napájanie zapnuté', 'Power on'),
                  on: ui.power,
                  onClick: () => act('power'),
                },
                {
                  off: L('Otvoriť vzduch a chladenie', 'Open air and cooling'),
                  done: L('Vzduch a chladenie otvorené', 'Air and cooling open'),
                  on: ui.media,
                  onClick: () => act('media'),
                },
                {
                  off: `${L('Upnúť diel na stole', 'Clamp the part on table')} ${k + 1}`,
                  done: `${L('Diel upnutý na stole', 'Part clamped on table')} ${k + 1}`,
                  on: T.clamped,
                  disabled: mine,
                  onClick: () => act('clamp', k),
                },
                {
                  off: `${L('Zatvoriť dvere', 'Close door')} ${k + 1}`,
                  done: `${L('Zatvorené dvere', 'Closed door')} ${k + 1}`,
                  busy: doorOn && T.door <= 0.98 && L('Dvere sa zatvárajú…', 'The door is closing…'),
                  on: doorOn && T.door > 0.98,
                  disabled: mine,
                  onClick: () => act('door', k),
                },
                {
                  off: L('Zapnúť pohony robota', 'Switch on the robot drives'),
                  done: L('Pohony zapnuté', 'Drives on'),
                  on: tele.drives,
                  onClick: () => act('drives'),
                },
                {
                  off: L('Robot do základnej polohy', 'Robot to the home position'),
                  done: L('Robot je pripravený', 'Robot ready'),
                  busy: tele.phase === 'home' && L('Robot sa presúva…', 'The robot is moving…'),
                  on: tele.homed,
                  onClick: () => act('home'),
                },
              ]}
              estop={ui.estop}
              onEstop={() => act('estop')}
            />
            <CycleRun
              start={L('Spustiť zváranie', 'Start welding')}
              hold={L('Zastaviť', 'Stop')}
              running={run}
              onStart={() => act('start', k)}
              onHold={() => act('hold')}
              onReset={() => act('reset')}
            />
            <SegRow
              label={`${L('Diel na stole', 'Part on table')} ${k + 1}`}
              value={T.part}
              options={PART_IDS.map((q) => [q, shortPart(q)])}
              onChange={(v) => act('load', { k, part: v })}
            />
            <div className="op-grid">
              <button type="button" className="btn" disabled={mine} onClick={() => act('load', { k, part: T.part })}>
                {L('Vložiť nový diel', 'Load a new part')}
              </button>
              <button type="button" className="btn" disabled={busy || !tele.broken} onClick={() => act('tool')}>
                {L('Vymeniť zlomený nástroj', 'Change the broken tool')}
              </button>
            </div>
            <Toggle
              on={ui.both}
              label={L('Po dokončení pokračovať na druhom stole', 'Continue on the other table when finished')}
              onClick={() => set('both', !ui.both)}
            />
            <SegRow
              label={L('Zrýchlenie simulácie', 'Simulation speed')}
              value={ui.ts}
              options={SPEEDS.map((v) => [v, `${v}×`])}
              onChange={(v) => set('ts', v)}
            />
            <p className="text-sm muted">
              {L('Zváranie dielu trvá v skutočnosti asi', 'Welding the part really takes about')}{' '}
              {clock(weldTime(T.part, p))}
              {mine && `, ${L('zostáva', 'left')} ${clock(T.left)}`}.
            </p>
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">
                {L('Program zvaru', 'Weld program')}: {shortPart(T.part)}
              </h2>
              <SectionInfo title={L('Ako parametre menia zvar', 'How the parameters change the weld')}>
                <p>
                  {L(
                    'Teplo vzniká trením. Viac otáčok materiál zohreje, vyššia rýchlosť zvárania ho nestihne prehriať. Dobrý zvar vzniká pri 80 – 90 % teploty tavenia: v studenom materiáli ostane tunel, v horúcom rameno vytláča výronky.',
                    'Heat comes from friction. A higher spindle speed heats the material, a higher welding speed gives it less time to heat up. A good weld forms at 80 – 90 % of the melting temperature: cold material leaves a tunnel, hot material is squeezed out as flash.',
                  )}
                </p>
                <p>
                  {L(
                    'Hrot má byť asi o 0,3 mm kratší ako hrúbka spoja. Rameno sa zaborí 0,1 – 0,2 mm a stlačí materiál za hrotom, pomáha tomu náklon 1 – 3°. Hodnoty sú výučbové, v dielni platí schválený postup zvárania (WPS).',
                    'The pin should be about 0.3 mm shorter than the joint thickness. The shoulder sinks in by 0.1 – 0.2 mm and forges the material behind the pin; a tilt of 1 – 3° helps. The values are for training; in the workshop the approved welding procedure (WPS) applies.',
                  )}
                </p>
              </SectionInfo>
            </div>
            {Object.entries(PARAMS).map(([key, q]) => (
              <Slider
                key={key}
                id={`fsw-${key}`}
                label={names[key][0]}
                unit={names[key][1]}
                min={q[0]}
                max={q[1]}
                step={q[2]}
                digits={q[3]}
                value={p[key]}
                disabled={mine}
                onChange={(v) => setP(key, v)}
              />
            ))}
            <SegRow
              label={L('Dĺžka hrotu / rameno', 'Pin length / shoulder')}
              value={p.pin}
              options={Object.entries(SHOULDER).map(([a, b]) => [+a, `${dec(+a, 1)} / Ø${b}`])}
              onChange={(v) => !mine && setP('pin', v)}
            />
            <SegRow
              label={L('Rameno nástroja', 'Tool shoulder')}
              value={p.kind}
              options={[
                ['rot', L('rotujúce', 'rotating')],
                ['stat', L('stacionárne', 'stationary')],
              ]}
              onChange={(v) => !mine && setP('kind', v)}
            />
            <Toggle
              on={ui.seam}
              label={L('Laserové hľadanie polohy spoja', 'Laser seam detection')}
              onClick={() => set('seam', !ui.seam)}
            />
            {n && (
              <table className="w-full text-xs mb-2" style={{ borderCollapse: 'collapse' }}>
                <tbody>
                  {result(
                    L('Teplota pod nástrojom', 'Temperature under the tool'),
                    `${Math.round(n.T)} °C (${Math.round(n.ratio * 100)} % ${L('tavenia', 'of melting')})`,
                    n.ratio >= 0.785 && n.ratio <= 0.9,
                  )}
                  {result(
                    L('Potrebná prítlačná sila', 'Required axial force'),
                    `${dec(n.need, 1)} kN`,
                    n.q >= 0.8 && n.q <= 1.3,
                  )}
                  {result(
                    L('Od hrotu po spodok spoja', 'From pin to joint bottom'),
                    `${dec(n.root, 2)} mm`,
                    n.root <= 0.35 && n.root >= 0.03,
                  )}
                  {result(L('Posuv na otáčku', 'Feed per revolution'), `${dec(n.feed, 2)} mm`, !n.snap)}
                  {result(L('Krútiaci moment', 'Torque'), `${dec(n.M, 1)} Nm`)}
                  {result(L('Prúd vretena', 'Spindle current'), `${dec(spindleAmps(p.n, n.M), 1)} A`)}
                  {result(L('Tepelný príkon', 'Heat input'), `${dec(n.heat / 1000, 2)} kJ/mm`)}
                </tbody>
              </table>
            )}
            {n?.snap && (
              <div className="msg msg-warn mb-2">
                <span>
                  {L(
                    'Posuv na otáčku je príliš veľký – hrot sa zlomí. Pridaj otáčky alebo zníž rýchlosť.',
                    'The feed per revolution is too high – the pin will break. Raise the spindle speed or lower the welding speed.',
                  )}
                </span>
              </div>
            )}
            {n?.bad
              .filter((q) => q !== 'off')
              .map((q) => (
                <div key={q} className="msg msg-warn mb-2">
                  <span>
                    <strong>{D[q][0]}:</strong> {D[q][1]}
                  </span>
                </div>
              ))}
            <button
              type="button"
              className="btn w-full"
              onClick={() => set('prog', { ...ui.prog, [T.part]: { ...PARTS[T.part].rec } })}
              disabled={mine}
            >
              {L('Vrátiť odporúčané hodnoty', 'Restore recommended values')}
            </button>
          </div>
          <div className="sec">
            <h2 className="sec-title mb-2">
              {L('Kontrola zvaru', 'Weld inspection')}: {L('stôl', 'table')} {k + 1}
            </h2>
            {r ? (
              <>
                <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
                  <tbody>
                    {result(
                      L('Pevnosť voči základnému materiálu', 'Strength versus the base material'),
                      `${Math.round(r.eff * 100)} %`,
                      r.eff >= 0.7,
                    )}
                    {result(
                      L('Tesnosť', 'Leak tightness'),
                      r.tight ? L('tesný', 'tight') : L('netesný', 'leaking'),
                      r.tight,
                    )}
                    {result(
                      L('Odchýlka hrotu od spoja', 'Pin offset from the joint'),
                      `${dec(Math.abs(r.err), 2)} mm`,
                      Math.abs(r.err) <= FSW.offMax,
                    )}
                    {result(L('Najvyššia teplota', 'Highest temperature'), `${Math.round(r.T[1])} °C`)}
                    {result(L('Čas zvárania', 'Welding time'), clock(r.time))}
                    {result(L('Dĺžka zvarov', 'Seam length'), `${Math.round(r.len)} mm`)}
                  </tbody>
                </table>
                {r.defects.length ? (
                  r.defects.map(([q, share]) => (
                    <div key={q} className="msg msg-danger mt-2">
                      <span>
                        <strong>
                          {D[q][0]} {q !== 'hole' && `(${share < 0.01 ? '< 1' : Math.round(share * 100)} %)`}:
                        </strong>{' '}
                        {D[q][1]}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm mt-2">{L('Bez zistených chýb.', 'No defects found.')}</p>
                )}
                <button
                  type="button"
                  className="btn w-full mt-2"
                  onClick={() => downloadText(reportHtml(r), `protokol-fsw-${r.part}.html`, 'text/html')}
                >
                  {L('Stiahnuť protokol (HTML)', 'Download report (HTML)')}
                </button>
              </>
            ) : (
              <p className="text-sm muted">
                {L('Výsledok sa ukáže po dokončení zvarov.', 'The result appears when the seams are finished.')}
              </p>
            )}
            <Toggle
              on={ui.heat}
              label={L('Teplotná mapa na zvare', 'Temperature map on the weld')}
              onClick={() => set('heat', !ui.heat)}
            />
            <Toggle
              on={ui.map}
              label={L('Mapa chýb na zvare (zelená / červená)', 'Defect map on the weld (green / red)')}
              onClick={() => set('map', !ui.map)}
            />
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Ručný posuv', 'Manual jog')}</h2>
              <SectionInfo title={L('Ručný posuv', 'Manual jog')}>
                <p>
                  {L(
                    'Najprv naveď robota nad stôl, potom podrž tlačidlo osi. X ide pozdĺž dverí, Y k robotu, Z nahor; nula je v strede hornej plochy dielu. Pri dotyku sa pohony vypnú (Reset a znova zapnúť pohony).',
                    'First move the robot above the table, then hold an axis button. X runs along the door, Y towards the robot, Z up; zero is the centre of the top face of the part. On contact the drives switch off (Reset and switch the drives on again).',
                  )}
                </p>
              </SectionInfo>
            </div>
            <button type="button" className="btn w-full mb-2" disabled={busy} onClick={() => act('above', k)}>
              {L('Naviesť robota nad stôl', 'Move the robot above table')} {k + 1}
            </button>
            <div className="grid grid-cols-6 gap-1">
              {jogBtn('X−', [-1, 0, 0])}
              {jogBtn('X+', [1, 0, 0])}
              {jogBtn('Y−', [0, -1, 0])}
              {jogBtn('Y+', [0, 1, 0])}
              {jogBtn('Z−', [0, 0, -1])}
              {jogBtn('Z+', [0, 0, 1])}
            </div>
            <Slider
              id="fsw-jog"
              label={L('Rýchlosť posuvu', 'Jog speed')}
              unit="mm/s"
              min={5}
              max={250}
              step={5}
              value={ui.jogV}
              onChange={(v) => set('jogV', v)}
            />
            <p className="text-xs muted tnum">{tele.axes.map((a, i) => `A${i + 1} ${dec(a, 1)}°`).join(' · ')}</p>
          </div>
          <ExportSection machine="kuka" apiRef={apiRef} canSave={false} canStl={false} />
          <ViewSection
            apiRef={apiRef}
            views={[
              ['celok', L('Celok', 'Overview')],
              ['zvar', L('Zvar', 'Weld')],
              ['stol1', `${L('Stôl', 'Table')} 1`],
              ['stol2', `${L('Stôl', 'Table')} 2`],
              ['robot', 'Robot'],
              ['obsluha', L('Od obsluhy', 'Operator side')],
              ['hmi', L('Panel HMI', 'HMI panel')],
              ['skrine', L('Rozvádzače', 'Cabinets')],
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

// ---------- HMI Advanced na celú obrazovku: dotyková obrazovka a tlačidlá panela ----------
function FswHmi({ apiRef, ui, tele, onClose }) {
  const canvasRef = useRef(null),
    closeRef = useRef(null);
  const paint = () => {
    apiRef.current.paintHmi?.();
    const src = apiRef.current.getHmiCanvas?.(),
      cv = canvasRef.current;
    if (src && cv) cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  };
  const touch = useTouchScreen(apiRef, paint);
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus({ preventScroll: true });
    const key = (e) => {
      if (document.querySelector('.work-area-dialog[open]')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', key, true);
    let raf,
      last = -1;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 100) return;
      last = now;
      paint();
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', key, true);
      document.body.style.overflow = overflow;
    };
  }, []);
  const act = (k, v) => apiRef.current.act?.[k]?.(v);
  const key = (k, label, cls = '', on, v) => (
    <button type="button" className={`itx-key ${cls} ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => act(k, v)}>
      {label}
    </button>
  );
  return createPortal(
    <div
      className="hmi-fullscreen itx-hmi fsw-hmi"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fsw-hmi-title"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="hmi-full-toolbar">
        <strong id="fsw-hmi-title">
          KUKA cell4_FSW <span>HMI Advanced</span>
        </strong>
        <span className={`hmi-full-message ${tele.alarm || ui.estop ? 'alarm' : ''}`} role="status">
          {ui.estop
            ? L('Núdzový STOP', 'Emergency STOP')
            : tele.alarm
              ? L('Alarm – Reset', 'Alarm – Reset')
              : statusWord(tele)}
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
      <section className="itx-screen" aria-label={L('Obrazovka HMI Advanced', 'HMI Advanced screen')}>
        <div className="itx-bezel">
          <canvas
            ref={canvasRef}
            width={FSW_PX[0]}
            height={FSW_PX[1]}
            {...touch}
            aria-label={L('Dotyková obrazovka HMI Advanced', 'HMI Advanced touch screen')}
          />
          <b>KUKA</b>
        </div>
      </section>
      <section className="itx-console" aria-label={L('Tlačidlá panela', 'Panel buttons')}>
        <div className="itx-lcd" aria-live="polite">
          {L('STÔL', 'TABLE')} {ui.table + 1} · {Math.round(tele.tables[ui.table].progress * 100)} % ·{' '}
          {Math.round(tele.T)} °C
        </div>
        <div className="itx-keys">
          {key('drives', L('POHONY', 'DRIVES'), '', tele.drives)}
          {key('home', L('ZÁKLADNÁ POLOHA', 'HOME POSITION'))}
          {key('clamp', L('UPNÚŤ', 'CLAMP'), '', tele.tables[ui.table].clamped, ui.table)}
          {key('door', L('DVERE', 'DOOR'), '', ui[`door${ui.table}`], ui.table)}
          {key('start', L('SPUSTIŤ', 'START'), 'go', false, ui.table)}
          {key('hold', L('ZASTAVIŤ', 'STOP'), 'hold')}
          {key('reset', 'RESET')}
        </div>
        <button
          type="button"
          className={`prismo-estop itx-estop ${ui.estop ? 'on' : ''}`}
          aria-pressed={ui.estop}
          aria-label={
            ui.estop ? L('Uvoľniť núdzový STOP', 'Release emergency STOP') : L('Núdzový STOP', 'Emergency STOP')
          }
          onClick={() => act('estop')}
        />
      </section>
    </div>,
    document.body,
  );
}

function buildFswScene(x) {
  const { kit, det, M, grp, v3, c, st, ctrl, push, say, anchors, views, apiRef } = x;
  const model = buildFsw({ kit, det, M, grp });
  const fsw = createFsw();
  const S = fsw.S;
  Object.assign(st, { door: [0, 0], clamp: [0, 0], jog: [0, 0, 0], rev: [-1, -1], last: 0, tool: '' });
  // HMI pri dverách a monitor konzoly ukazujú ten istý obraz
  let scr = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    [cv.width, cv.height] = FSW_PX;
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    for (const m of [model.display, model.monitor]) {
      m.material.map = tx;
      m.material.color.set(0xffffff);
      m.material.needsUpdate = true;
    }
    scr = { cv, tx };
  }
  apiRef.current.getHmiCanvas = () => scr?.cv || null;
  const other = (k) => 1 - k;
  const place = (k, part) => {
    if (!fsw.load(k, part)) return false;
    model.tables[k].setPart(part, S.tables[k].off);
    st.rev[k] = S.tables[k].rev;
    return true;
  };
  const lockedMsg = () =>
    say(
      L(
        'Na tomto stole sa zvára – dvere a upínanie sú zamknuté.',
        'This table is being welded – door and clamps are locked.',
      ),
    );
  const act = {
    table: (k) => push('table', k),
    power: () => {
      push('power', !c.power);
      fsw.setPower(c.power);
    },
    media: () => {
      push('media', !c.media);
      fsw.setMedia(c.media);
    },
    clamp: (k = c.table) => {
      if (S.tables[k].clamped && c[`door${k}`])
        return say(L('Najprv otvor dvere stola.', 'Open the door of the table first.'));
      const n = fsw.clamp(k);
      if (n === 'locked') lockedMsg();
      else if (n) say(NEED()[n]);
    },
    door: (k = c.table) => {
      if (fsw.locked(k)) return lockedMsg();
      push(`door${k}`, !c[`door${k}`]);
    },
    drives: () => {
      if (c.estop) return say(ALARMS().estop);
      const n = fsw.setDrives();
      if (n === 'busy') say(L('Najprv zastav robota.', 'Stop the robot first.'));
      else if (n && !S.alarm) say(NEED()[n]);
    },
    home: () => {
      if (c.estop) return;
      const n = fsw.home();
      if (n && !S.alarm) say(NEED()[n]);
    },
    above: (k = c.table) => {
      const n = fsw.above(k);
      if (n && !S.alarm) say(NEED()[n]);
    },
    estop: () => {
      push('estop', !c.estop);
      if (c.estop) fsw.estop();
    },
    start: (k = c.table) => {
      if (c.estop) return;
      push('table', k);
      const n = fsw.start(k);
      if (n && !S.alarm) say(NEED()[n]);
    },
    hold: () => fsw.hold(),
    reset: () => {
      if (c.estop) push('estop', false);
      fsw.reset();
      push('crashDemo', false);
    },
    tool: () => fsw.changeTool(),
    load: ({ k, part }) => {
      if (fsw.locked(k)) return lockedMsg();
      if (S.k === k && Math.abs(S.w[0]) > 3)
        return say(L('Najprv presuň robota do základnej polohy.', 'Move the robot to the home position first.'));
      push(`door${k}`, false); // diel sa mení pri otvorených dverách
      push(`part${k}`, part);
      place(k, part);
    },
    crashDemo: () => {
      if (fsw.busy()) return;
      if (c.estop) push('estop', false);
      fsw.reset();
      push('power', true);
      fsw.setPower(true);
      push('media', true);
      fsw.setMedia(true);
      if (!S.tables[0].clamped) fsw.clamp(0, true);
      push('door0', true);
      push('table', 0);
      push('crashDemo', true);
      fsw.setDrives(true);
      fsw.home();
      st.demo = true;
    },
  };
  apiRef.current.act = act;
  // štart v AR (ui/runControl.js): po dokončenom kuse najprv pripraví nový
  apiRef.current.ar = {
    renew: () => {
      if (!S.tables[c.table].report || fsw.locked(c.table)) return false;
      act.load({ k: c.table, part: S.tables[c.table].part });
      return true;
    },
  };
  apiRef.current.toggleRun = () => (fsw.busy() ? act.hold() : act.start());
  apiRef.current.newBlank = () => act.load({ k: c.table, part: S.tables[c.table].part });
  apiRef.current.jog = (v) => (st.jog = v);

  // ---------- dotyková obrazovka ----------
  let hits = [];
  const msgText = (m) => {
    const A = ALARMS();
    if (m.key === 'found')
      return `${L('Laser našiel spoj, posun', 'Laser found the joint, shift')} ${dec(m.data, 2)} mm`;
    if (m.key === 'ok' || m.key === 'nok')
      return `${L('Stôl', 'Table')} ${m.data.table + 1}, ${partName(m.data.part)}: ${m.key === 'ok' ? L('zvary v poriadku', 'seams OK') : L('zvar nie je v poriadku', 'seam not OK')}`;
    return A[m.key] || m.key;
  };
  const drawScreen = () => {
    if (!scr) return;
    const g = scr.cv.getContext('2d');
    if (!S.power) {
      hits = [];
      drawFswOff(g);
    } else {
      const need = fsw.need(c.table),
        run = S.phase === 'run';
      hits = drawFswHmi(g, {
        tab: c.hmiTab,
        k: c.table,
        active: run,
        activeK: S.k,
        locked: fsw.locked(c.table),
        sub: S.sub,
        homed: S.homed,
        alarm: !!S.alarm || c.estop,
        msg: S.alarm
          ? ALARMS()[S.alarm]
          : run
            ? L('Diel sa zvára…', 'Part in process…')
            : S.tables[c.table].report
              ? L('Diel je hotový.', 'The part is finished.')
              : need
                ? NEED()[need]
                : L('Pripravené na zváranie.', 'Ready to weld.'),
        T: S.T,
        F: S.F,
        prog: c.prog,
        axes: kukaAngles(S.q),
        opts: { seam: c.seam, both: c.both, heat: c.heat, map: c.map },
        msgs: S.msgs.slice(0, 13).map((m) => ({ ...m, time: m.at || '', text: msgText(m) })),
        tables: S.tables.map((t, k) => ({
          ...t,
          doorOn: c[`door${k}`],
          progress: fsw.progress(k),
          left: fsw.remaining(k),
        })),
      });
    }
    scr.tx.needsUpdate = true;
  };
  const hitAt = (px, py) => hits.find((h) => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h);
  apiRef.current.hmiPoint = (px, py) => {
    const h = hitAt(px, py);
    if (!h) return null;
    const [kind, a, b] = h.id.split(':'),
      part = S.tables[c.table].part,
      setP = (key, v) => push('prog', { ...c.prog, [part]: { ...c.prog[part], [key]: v } });
    if (kind === 'tab') push('hmiTab', a);
    else if (kind === 'set') {
      const [lo, hi, stp, dg] = PARAMS[a];
      setP(a, +Math.min(hi, Math.max(lo, c.prog[part][a] + b * stp)).toFixed(dg));
    } else if (kind === 'pin') setP('pin', +a);
    else if (kind === 'kind') setP('kind', a);
    else if (kind === 'opt') push(a, !c[a]);
    else if (kind === 'load') act.load({ k: +a, part: b });
    else act[kind](+a);
    return { id: h.id };
  };
  apiRef.current.hmiHover = (px, py) => !!hitAt(px, py);
  apiRef.current.paintHmi = drawScreen;
  // pohľad na nástroj: kamera vnútri bunky medzi dielom a dverami
  const weldView = () => {
    const [lx, ly, lz] = Math.abs(S.w[0]) > 3 ? fsw.local(S.k) : [0, 0, 0],
      k = Math.abs(S.w[0]) > 3 ? S.k : c.table;
    return [toWorld(k, [lx - 190, ly - 330, 185]), toWorld(k, [lx + 25, ly, Math.min(60, Math.max(18, lz * 0.5))])];
  };
  apiRef.current.mountWorkArea = workAreaFeed({
    scene: x.scene,
    camera: x.camera,
    renderer: x.renderer,
    fov: 40,
    view: weldView,
  });

  // ---------- ovládače v scéne ----------
  const btn = (o, label, hint, action, read) => ctrl.reg({ type: 'button', label, hint, action, read }, o);
  btn(
    model.mainSw,
    LL('Hlavný vypínač', 'Main switch'),
    LL('Zapne alebo vypne riadenie robota a bunky.', 'Switches the robot and cell control on or off.'),
    act.power,
    () => (c.power ? 'I' : '0'),
  );
  btn(
    model.valve,
    LL('Stlačený vzduch a chladenie', 'Compressed air and cooling'),
    LL('Otvorí vzduch pre upínky a chladenie vretena.', 'Opens the air for the clamps and the spindle cooling.'),
    act.media,
    () => (c.media ? '6 bar' : '0 bar'),
  );
  model.tables.forEach((t, k) => {
    btn(
      t.bDoor,
      LL('Rolovacie dvere', 'Roll door'),
      LL('Zatvorí alebo otvorí dvere tohto stola.', 'Closes or opens the door of this table.'),
      () => act.door(k),
    );
    btn(
      t.bClamp,
      LL('Upínanie', 'Clamping'),
      LL('Upne alebo uvoľní diel na tomto stole.', 'Clamps or releases the part on this table.'),
      () => act.clamp(k),
    );
  });
  btn(
    model.smartPad,
    LL('smartPAD', 'smartPAD'),
    LL('Navedie robota nad zvolený stôl na ručný posuv.', 'Moves the robot above the selected table for jogging.'),
    () => act.above(),
  );
  btn(
    model.estopG,
    LL('Núdzový STOP', 'Emergency STOP'),
    LL('Okamžite zastaví robota a vypne pohony.', 'Stops the robot immediately and switches the drives off.'),
    act.estop,
  );
  for (const [key, label, hint, fn] of [
    [
      'drives',
      LL('Pohony robota', 'Robot drives'),
      LL('Zapne alebo vypne pohony.', 'Switches the drives on or off.'),
      act.drives,
    ],
    [
      'home',
      LL('Základná poloha', 'Home position'),
      LL('Presunie robota do základnej polohy.', 'Moves the robot to the home position.'),
      act.home,
    ],
    [
      'door',
      LL('Dvere zvoleného stola', 'Door of the selected table'),
      LL('Zatvorí alebo otvorí dvere zvoleného stola.', 'Closes or opens the door of the selected table.'),
      () => act.door(),
    ],
    ['reset', LL('Reset', 'Reset'), LL('Potvrdí alarm.', 'Acknowledges the alarm.'), act.reset],
    [
      'start',
      LL('Spustiť zváranie', 'Start welding'),
      LL('Spustí zváranie na zvolenom stole.', 'Starts welding on the selected table.'),
      () => act.start(),
    ],
    [
      'stop',
      LL('Zastaviť', 'Stop'),
      LL('Vytiahne nástroj a zastaví robota.', 'Retracts the tool and stops the robot.'),
      act.hold,
    ],
  ])
    btn(model.keyBtn[key], label, hint, fn);
  const onDbl = (e) => {
    if (!c.manual) return;
    const hit = ctrl.pickAt(e.clientX, e.clientY);
    if (hit?.object !== model.display && hit?.object !== model.monitor) return;
    e.preventDefault();
    apiRef.current.openHmi?.();
  };
  x.dom?.addEventListener('dblclick', onDbl);

  // ---------- pohľady a popisy ----------
  const at = (o, dx = 0, dy = 0, dz = 0) => o.localToWorld(v3(dx, dy, dz)),
    tab = (k, p) => v3(...toWorld(k, p));
  Object.assign(anchors, {
    robot: () => at(model.axes.arm, 1.5, 7, 0),
    hlava: () => at(model.head, 0, 0, 5),
    stoly: () => tab(0, [-500, -480, -300]),
    obrobok: () => tab(c.table, [0, 40, 10]),
    dvere: () => v3(-21, 28, 17.3),
    plot: () => v3(27, 14, -8),
    krc: () => v3(13.6, 17, -29.8),
    rozvadzac: () => v3(4.4, 16, -28.8),
    konzola: () => v3(-6.6, 13, -26.4),
    hmi: () => v3(4, 15.6, 22),
    cistenie: () => v3(-12.4, 9.6, -9),
    manipulator: () => v3(-2.4, 25, 20.4),
  });
  const table = (k) => () => [toWorld(k, [-330, 1450, 1250]), toWorld(k, [0, -60, 0]), true];
  Object.assign(views, {
    celok: () => [
      [-37, 45, -62],
      [0.5, 9.5, 1],
    ],
    zvar: () => {
      const [p, t] = weldView();
      return [p, t, true];
    },
    stol1: table(0),
    stol2: table(1),
    robot: () => [[-24, 24, -16], [0, 13, 3], true],
    obsluha: () => [
      [-14, 30, 72],
      [0, 14, 6],
    ],
    hmi: () => [[5.6, 16.4, 31], [3.9, 14.2, 21.8], true],
    skrine: () => [[-10, 20, -56], [4, 10, -26], true],
    zhora: () => [[0, 88, -2], [0, 5, 0.5], true],
  });
  const inspect = {
    workObj: () => {
      const t = S.tables[c.table];
      return t.part ? model.tables[c.table].parts[t.part] : null;
    },
    workSpot: () => v3(...toWorld(c.table, [0, -1900, 500])),
    canInspect: () =>
      fsw.locked(c.table) || (S.k === c.table && Math.abs(S.w[0]) > 3)
        ? L(
            'Diel sa dá pozrieť, keď robot od stola odíde.',
            'The part can be inspected when the robot has left the table.',
          )
        : null,
  };

  // ---------- slučka ----------
  const beacon = createBeacon(model.lamps),
    crash = createCrash(x.scene, { scale: 0.9 });
  [0, 1].forEach((k) => place(k, c[`part${k}`]));
  const doors = (dt) => {
    for (const k of [0, 1]) {
      st.door[k] = approach(st.door[k], c[`door${k}`] ? 1 : 0, dt / 1.8);
      const q = st.door[k];
      model.tables[k].setDoor(q * q * (3 - 2 * q));
      if (S.tables[k].door !== q > 0.98) fsw.setDoor(k, q > 0.98);
      st.clamp[k] = approach(st.clamp[k], S.tables[k].clamped ? 1 : 0, dt / 0.5);
      model.tables[k].setClamp(st.clamp[k]);
    }
  };
  const update = (dt, t) => {
    fsw.setProg(c.prog);
    fsw.setSeam(c.seam);
    doors(dt);
    if (st.demo && !fsw.busy() && S.homed && S.tables[0].door) {
      st.demo = false;
      fsw.crash();
      apiRef.current.view?.('zvar');
    }
    const prev = S.phase;
    fsw.advance(dt, c.ts);
    // druhý stôl sa zvára hneď, ak je pripravený
    if (prev === 'run' && S.phase === 'done' && c.both) {
      const k = other(S.k);
      if (!S.tables[k].report && !fsw.need(k)) act.start(k);
    }
    if (!c.estop && st.jog.some((q) => q)) {
      if (!S.drives) say(NEED().drives);
      else
        fsw.jog(
          S.k,
          st.jog.map((q) => q * c.jogV * dt),
        );
    }
    for (const m of S.msgs) {
      if (m.at) break;
      m.at = new Date().toLocaleTimeString('sk-SK');
    }
    model.setPose(S.q);
    model.laser(S.laser);
    const p = fsw.par(S.k) || c.prog.chladic,
      key = `${p.pin}${p.kind}${S.broken}`;
    if (key !== st.tool) {
      st.tool = key;
      model.setTool(p);
      model.pin.visible = !S.broken;
    }
    if (S.spin) model.spin.rotation.z += Math.min(((p.n * 2 * Math.PI) / 60) * dt, 0.9);
    S.tables.forEach((q, k) => {
      const m = model.tables[k];
      if (st.rev[k] !== q.rev) {
        st.rev[k] = q.rev;
        m.seam.clear();
      }
      m.seam.setView(c.map, c.heat);
      m.seam.update(q.samples, dt * Math.min(c.ts, 20) * 0.35);
      m.setHoles(q.holes);
    });
    if ((S.alarm === 'collision') !== !!st.crashed) {
      st.crashed = S.alarm === 'collision';
      if (st.crashed) crash.bang(v3(...S.w), 0.7);
      else crash.clear();
    }
    crash.update(dt);
    beacon.set(
      beaconState({
        power: c.power,
        alarm: !!S.alarm || c.estop,
        run: fsw.busy(),
        wait: S.phase === 'hold',
        done: S.phase === 'done',
      }),
      dt,
    );
    model.mainKnob.rotation.z = c.power ? -Math.PI / 2 : 0;
    model.valveKnob.rotation.z = approach(model.valveKnob.rotation.z, c.media ? 0 : -Math.PI / 2, dt * 5);
    model.needle.rotation.z = approach(model.needle.rotation.z, c.media ? -0.7 : 2.3, dt * 4);
    model.estop.position.z = c.estop ? -0.06 : 0;
    if (t - st.last > 0.15) {
      st.last = t;
      drawScreen();
    }
  };
  return {
    update,
    ...inspect,
    idleUpdate: doors,
    tele: () => ({
      phase: S.phase,
      sub: S.sub,
      k: S.k,
      alarm: S.alarm,
      drives: S.drives,
      homed: S.homed,
      broken: S.broken,
      T: S.T,
      F: S.F,
      axes: kukaAngles(S.q),
      pos: fsw.local(S.k),
      tables: S.tables.map((q, k) => ({
        part: q.part,
        clamped: q.clamped,
        door: st.door[k],
        progress: fsw.progress(k),
        left: fsw.remaining(k),
        report: q.report,
        found: q.found,
        n: q.samples.length,
      })),
      now: fsw.now(c.table),
      need: fsw.need(c.table),
    }),
    measure: () => ({ reports: S.tables.map((q) => q.report) }),
    sound: () => ({
      motor: S.drives ? (fsw.busy() ? 0.5 : 0.2) : c.media ? 0.08 : 0,
      cut: S.spin && ['plunge', 'dwell', 'weld'].includes(S.sub) ? 0.7 : 0,
    }),
    dispose: () => x.dom?.removeEventListener('dblclick', onDbl),
    fsw,
    model,
  };
}

export { KukaSimulator };
export default KukaSimulator;
