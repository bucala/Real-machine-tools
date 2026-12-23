import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { beaconState, createBeacon } from '../core/beacon';
import { createCrash } from '../core/crash';
import { createSmoke } from '../core/particles';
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
import { CLAD_MATS, HMI_PX, TOP, buildClad, c2w, curtainMats } from './precision/cladModel';
import { LOCKED, PARAM_NAMES, clock, drawHmi, drawHmiOff, drawRc } from './precision/cladHmi';
import { CLAD, PARAMS, PARTS, PART_IDS, cladChecks, createClad, defaults, layerTime } from './precision/cladProcess';

// =====================================================================
// NAVÁRAČKA Fronius Compact Cladding Cell HMI-T21 – TIG s horúcim drôtom, otočný stôl, stĺp s výložníkom
// =====================================================================
const dec = (v, d = 1) => v.toFixed(d).replace('.', ',');
const partName = (id) =>
  ({
    ventil: L('teleso ventilu', 'valve body'),
    blok: L('blok Ø200', 'block Ø200'),
    priruba: L('príruba', 'flange'),
  })[id] || L('bez dielu', 'no part');

const cladParts = () =>
  mkParts([
    [
      'stol',
      'Otočný stôl',
      'Turntable',
      'Otočný stôl s doskou Ø1 000 mm',
      'Turntable with a Ø1,000 mm faceplate',
      'Na oceľovú dosku s T-drážkami sa upína diel do priemeru 1 000 mm a hmotnosti 2 500 kg. Pri naváraní sa stôl otáča tak, aby sa miesto pod oblúkom pohybovalo stálou rýchlosťou navárania: na väčšom polomere preto pomalšie.',
      'The steel faceplate with T-slots takes parts up to 1,000 mm in diameter and 2,500 kg. During cladding the table turns so that the spot under the arc moves at a constant travel speed: slower on a larger radius.',
    ],
    [
      'stlp',
      'Stĺp',
      'Column',
      'Stĺp s krytým vedením zvislej osi',
      'Column with the covered vertical guide',
      'Tuhý podstavec nesie sťažeň, po ktorom jazdí výložník (os Z). Vedenie chránia čierne skladané mechy. Na tenkom ramene je vyvažovač, ktorý nadľahčuje hadice.',
      'A stiff base carries the mast on which the boom travels (Z axis). Black bellows protect the guide. The thin arm holds a balancer that takes the weight of the hoses.',
    ],
    [
      'vylozenie',
      'Výložník',
      'Boom',
      'Vodorovný výložník s prevodovkou',
      'Horizontal boom with gearbox',
      'Červený výložník posúva horák vodorovne (os X) a nastavuje ho na polomer otvoru alebo na začiatok čelnej plochy. Káble vedie energetická reťaz, na výložníku sedí jednotka horúceho drôtu.',
      'The red boom moves the torch horizontally (X axis) and sets it to the bore radius or to the start of the face. The cables run in an energy chain; the hot-wire unit sits on the boom.',
    ],
    [
      'horak',
      'Horák a podávač',
      'Torch and feeder',
      'Horák TIG s horúcim drôtom, pracovná dĺžka 1 m',
      'Hot-wire TIG torch, working length 1 m',
      'Oblúk horí medzi neroztavenou volfrámovou elektródou a dielom. Drôt zo zliatiny 625 sa predhreje vlastným prúdom, preto sa taví rýchlejšie a oblúk nemusí tak hlboko roztaviť základ. Na otvory je hlava zalomená 90°, na čelné plochy priama. Trubka vojde do otvorov od Ø25 mm.',
      'The arc burns between a non-consumable tungsten electrode and the part. The alloy 625 wire is preheated by its own current, so it melts faster and the arc does not have to melt the base so deeply. A 90° head is used for bores and a straight one for faces. The tube fits into bores from Ø25 mm.',
    ],
    [
      'odsavanie',
      'Odsávacie rameno',
      'Fume extraction arm',
      'Kĺbové rameno na odsávanie dymu',
      'Articulated fume extraction arm',
      'Hubica zachytáva zváračský dym pri zdroji. Dym z niklových zliatin obsahuje zdraviu škodlivý nikel a chróm, preto sa bez odsávania nenavára.',
      'The hood captures the welding fume at the source. Fume from nickel alloys contains harmful nickel and chromium, so cladding is never done without extraction.',
    ],
    [
      'rozvadzac',
      'Rozvádzač a zdroje',
      'Cabinet and power sources',
      'Riadenie, zváracie zdroje a chladič',
      'Control, power sources and cooler',
      'V skrini je riadenie a hlavný vypínač. Za stĺpom stoja dva zdroje: jeden pre oblúk TIG, druhý pre horúci drôt, a jednotka chladenia horáka s odsávaním. Všetko je na jednej plošine s plochou do 6 m², ktorú prenesie vysokozdvižný vozík.',
      'The cabinet holds the control and the main switch. Behind the column stand two power sources: one for the TIG arc, one for the hot wire, plus the torch cooling and extraction unit. Everything sits on one platform under 6 m² that a forklift can move.',
    ],
    [
      'plyn',
      'Argón',
      'Argon',
      'Fľaše argónu s redukčným ventilom',
      'Argon cylinders with regulator',
      'Argón chráni roztavený kov a rozžeravený drôt pred vzduchom. Pri malom prietoku vznikajú póry, pri príliš veľkom prúd plynu víri a prisáva vzduch.',
      'Argon shields the molten metal and the hot wire from air. Too little flow causes porosity; too much makes the flow turbulent and draws air in.',
    ],
    [
      'hmi',
      'Panel HMI-T21',
      'HMI-T21 panel',
      'Dotykový panel 21" s tlačidlami',
      '21" touch panel with push buttons',
      'Na obrazovke sa volia parametre, sleduje rez dielom (X-Ray View) a skutočné hodnoty prúdu, napätia, drôtu a teploty. Pod obrazovkou sú tlačidlá osí, predohrevu, štartu, zastavenia a núdzový STOP.',
      'The screen sets the parameters and shows the section through the part (X-Ray View) and the actual current, voltage, wire and temperature values. Below it are buttons for the axes, preheat, start and stop, and the emergency STOP.',
    ],
    [
      'rc',
      'Ovládač HMI-RC',
      'HMI-RC remote',
      'Ručný ovládač na stojane pri diele',
      'Hand-held remote on a stand next to the part',
      'Nastavuje sa ním horák priamo pri diele. Displej ukazuje polohu X, Z a uhol stola C.',
      'It is used to position the torch right at the part. The display shows the X and Z position and the table angle C.',
    ],
    [
      'zavesy',
      'Ochranné závesy',
      'Protective curtains',
      'Závesy proti žiareniu so strážením brány',
      'Radiation curtains with a guarded gate',
      'Červené pásy pohlcujú ultrafialové žiarenie oblúka. Predná brána na kolieskach je strážená spínačom: kým je otvorená, oblúk sa nezapáli, a jej otvorenie počas navárania oblúk zhasne.',
      'The red strips absorb the ultraviolet radiation of the arc. The front gate on wheels is guarded by a switch: while it is open the arc cannot start, and opening it during cladding extinguishes the arc.',
    ],
    [
      'obrobok',
      'Diel s návarom',
      'Part with overlay',
      'Diel z nízkolegovanej ocele s návarom zo zliatiny 625',
      'Low-alloy steel part with an alloy 625 overlay',
      'Lacný oceľový diel dostane len na namáhaných plochách vrstvu niklovej zliatiny odolnej proti korózii. Na výber je teleso ventilu s otvorom Ø150, blok s otvorom Ø200 a čelo príruby Ø140 – Ø340 mm.',
      'An inexpensive steel part gets a corrosion-resistant nickel alloy layer only on the exposed surfaces. Choose a valve body with a Ø150 bore, a block with a Ø200 bore or a flange face Ø140 – Ø340 mm.',
    ],
  ]);

const NEED = () => ({
  power: L('Zapni hlavný vypínač na rozvádzači.', 'Switch on the main switch on the cabinet.'),
  gas: L('Otvor ventil argónu.', 'Open the argon valve.'),
  cool: L('Zapni chladenie horáka a odsávanie.', 'Switch on torch cooling and extraction.'),
  home: L('Referencuj osi.', 'Reference the axes.'),
  part: L('Upni diel na stôl.', 'Clamp a part on the table.'),
  gate: L('Zatvor ochranný záves.', 'Close the protective curtain.'),
});
const ALARMS = () => ({
  power: L(
    'Výpadok napájania – oblúk zhasol. Zapni stroj a daj Reset.',
    'Power lost – the arc went out. Switch on and Reset.',
  ),
  gas: L(
    'Chýba argón – oblúk zhasol. Otvor ventil a daj Reset.',
    'No argon – the arc went out. Open the valve and Reset.',
  ),
  cool: L(
    'Chladenie horáka stojí – oblúk zhasol. Zapni ho a daj Reset.',
    'Torch cooling stopped – the arc went out. Switch it on and Reset.',
  ),
  gate: L(
    'Záves je otvorený – oblúk zhasol. Zatvor ho a daj Reset.',
    'The curtain is open – the arc went out. Close it and Reset.',
  ),
  collision: L(
    'Kolízia horáka s dielom – osi zastavené. Daj Reset, horák sa vytiahne nahor.',
    'Torch collision with the part – axes stopped. Press Reset, the torch is raised.',
  ),
  estop: L('Núdzový STOP je stlačený – uvoľni ho a daj Reset.', 'Emergency STOP is pressed – release it and Reset.'),
});
// čo chyba znamená a ako ju odstrániť
const DEFECTS = () => ({
  lof: [
    L('Neprievar', 'Lack of fusion'),
    L(
      'Zvýš prúd oblúka alebo zníž podávanie drôtu, krok drž okolo polovice šírky húsenice.',
      'Raise the arc current or lower the wire feed; keep the step around half the bead width.',
    ),
  ],
  por: [L('Póry', 'Porosity'), L('Prietok argónu nastav na 8 – 20 l/min.', 'Set the argon flow to 8 – 20 l/min.')],
  crack: [
    L('Riziko trhlín za studena', 'Cold cracking risk'),
    L('Diel pred naváraním predohrej aspoň na 120 °C.', 'Preheat the part to at least 120 °C before cladding.'),
  ],
  wire: [
    L('Drôt sa pretavil pred kúpeľom', 'Wire melted before the pool'),
    L('Zníž prúd horúceho drôtu alebo zrýchli podávanie.', 'Lower the hot-wire current or raise the wire feed.'),
  ],
  wave: [L('Vlny medzi húsenicami', 'Waves between beads'), L('Zmenši krok húseníc.', 'Reduce the bead step.')],
  crater: [
    L('Koncový kráter', 'End crater'),
    L(
      'Oblúk zhasol bez doznenia prúdu. Zastavuj tlačidlom Zastaviť, nie závesom ani núdzovým STOP.',
      'The arc went out without a current downslope. Stop with the Stop button, not with the curtain or the emergency STOP.',
    ),
  ],
});
const SAFETY = () => [
  L(
    'Predné závesy zatvorím a do oblúka sa nepozerám bez zváračskej kukly.',
    'I close the front curtains and never look into the arc without a welding helmet.',
  ),
  L(
    'Odsávanie beží: dym z niklovej zliatiny je zdraviu škodlivý.',
    'Extraction is running: nickel alloy fume is harmful.',
  ),
  L(
    'Diel je upnutý v T-drážkach a jeho hmotnosť neprekračuje nosnosť stola.',
    'The part is clamped in the T-slots and does not exceed the table load.',
  ),
  L('Predohriateho dielu sa dotýkam len v rukaviciach.', 'I touch the preheated part only with gloves.'),
];

// výkres: rez dielom so zónou navárania
function PartDrawing({ id }) {
  const P = PARTS[id],
    o = P.op,
    c = 'currentColor',
    R = Math.max(...P.outline.map((q) => q[0])),
    k = Math.min(150 / (2 * R), 150 / P.H),
    X = (r) => 90 + r * k,
    Y = (z) => 166 - z * k;
  const zone = (s) =>
    o.kind === 'bore'
      ? { x1: X(s * o.r), x2: X(s * o.r), y1: Y(o.z0), y2: Y(o.z1) }
      : { x1: X(s * o.r0), x2: X(s * o.r1), y1: Y(P.H), y2: Y(P.H) };
  const lines =
    o.kind === 'bore'
      ? [
          `Ø${o.r * 2}`,
          `${L('výška zóny', 'zone height')} ${o.z1 - o.z0} mm`,
          `${L('od', 'from')} ${o.z0} ${L('do', 'to')} ${o.z1} mm`,
        ]
      : [`Ø${o.r0 * 2} – Ø${o.r1 * 2}`, L('čelná plocha', 'face')];
  return (
    <svg viewBox="0 0 290 176" role="img" aria-label={partName(id)}>
      {[-1, 1].map((s) => (
        <g key={s}>
          <polygon
            points={P.outline.map(([r, z]) => `${X(s * r)},${Y(z)}`).join(' ')}
            fill="none"
            stroke={c}
            strokeWidth="1.3"
          />
          <line {...zone(s)} stroke="#f0a92c" strokeWidth="4" />
        </g>
      ))}
      <line x1="90" x2="90" y1="6" y2="172" stroke={c} strokeWidth="0.6" strokeDasharray="7 2 1.5 2" />
      {[...lines, L('návar: zliatina 625', 'overlay: alloy 625')].map((t, i) => (
        <text key={i} x="178" y={40 + i * 18} fontSize="10.5" fill={c}>
          {t}
        </text>
      ))}
    </svg>
  );
}
const mkTask = (id, part, title, desc) => {
  const labels = {
    done: () => L('Návar dokončený', 'Overlay finished'),
    two: () => L('Dokončené aspoň dve vrstvy', 'At least two layers finished'),
    pre: () => L('Diel predohriaty nad 120 °C', 'Part preheated above 120 °C'),
    h25: () => L('Najtenšie miesto aspoň 2,5 mm', 'Thinnest spot at least 2.5 mm'),
    h50: () => L('Najtenšie miesto aspoň 5 mm', 'Thinnest spot at least 5 mm'),
    fe10: () => L('Obsah Fe najviac 10 % (FE 10)', 'Fe content at most 10 % (FE 10)'),
    fe5: () => L('Obsah Fe najviac 5 % (FE 5)', 'Fe content at most 5 % (FE 5)'),
    inter: () => L('Medzivrstvová teplota najviac 200 °C', 'Interpass temperature at most 200 °C'),
    clean: () => L('Bez chýb návaru', 'No overlay defects'),
  };
  return {
    id,
    title,
    desc,
    setup: { part },
    drawing: () => <PartDrawing id={part} />,
    checks: (m) => cladChecks[id](m).map((c) => ({ ...c, label: labels[c.key]() })),
  };
};
const TASKS = [
  mkTask(
    'ventil',
    'ventil',
    () => L('Otvor ventilu: jedna vrstva', 'Valve bore: one layer'),
    () =>
      L(
        'Priprav stroj podľa krokov, predohrej teleso ventilu a navar v otvore Ø150 jednu vrstvu zliatiny 625. Skontroluj hrúbku a obsah železa, ktoré sa do návaru dostalo zo základného materiálu.',
        'Prepare the machine step by step, preheat the valve body and deposit one layer of alloy 625 in the Ø150 bore. Check the thickness and the iron that entered the overlay from the base material.',
      ),
  ),
  mkTask(
    'dve',
    'ventil',
    () => L('Otvor ventilu: dve vrstvy, trieda FE 5', 'Valve bore: two layers, class FE 5'),
    () =>
      L(
        'Prvá vrstva sa vždy zmieša s oceľou. Nastav dve vrstvy a over, že druhá leží na niklovej zliatine a obsah Fe klesne pod 5 %.',
        'The first layer always mixes with the steel. Set two layers and check that the second one lies on the nickel alloy so the Fe content drops below 5 %.',
      ),
  ),
  mkTask(
    'priruba',
    'priruba',
    () => L('Čelo príruby: strážená teplota', 'Flange face: controlled temperature'),
    () =>
      L(
        'Upni prírubu a navar na čelo dve vrstvy priamym horákom. Ľahký diel sa rýchlo ohreje, preto stroj medzi vrstvami čaká, kým teplota neklesne pod nastavenú medzivrstvovú hranicu. Sleduj aj otáčky stola: smerom von klesajú.',
        'Clamp the flange and deposit two layers on its face with the straight torch. The light part heats up quickly, so the machine waits between layers until the temperature drops below the set interpass limit. Watch the table speed too: it falls towards the outside.',
      ),
  ),
];
const reportHtml = (r) => {
  const D = DEFECTS(),
    N = PARAM_NAMES();
  const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  return `<!doctype html><meta charset="utf-8"><title>${L('Protokol návaru', 'Overlay report')}</title><style>body{font:14px Arial;margin:24px}table{border-collapse:collapse;margin-bottom:16px}td{border:1px solid #999;padding:4px 10px}</style><h2>${L('Protokol návaru', 'Overlay report')} · ${partName(r.part)}</h2><table>${[
    row(L('Vrstvy', 'Layers'), r.layers),
    row(L('Hrúbka stredná / najmenšia', 'Thickness mean / minimum'), `${dec(r.h, 2)} / ${dec(r.hmin, 2)} mm`),
    row(L('Obsah Fe na povrchu', 'Fe content at the surface'), `${dec(r.fe)} % ${r.cls}`),
    row(L('Zriedenie 1. vrstvy', 'Dilution of layer 1'), `${dec(r.dil * 100)} %`),
    row(L('Najvyššia teplota dielu', 'Highest part temperature'), `${dec(r.Tmax, 0)} °C`),
    row(L('Čas', 'Time'), clock(r.time)),
    row(L('Spotreba drôtu', 'Wire used'), `${dec(r.wire, 2)} kg`),
    row(
      L('Chyby', 'Defects'),
      r.defects.length
        ? r.defects.map(([k, q]) => `${D[k][0]} (${dec(q * 100, 0)} %)`).join(', ')
        : L('žiadne', 'none'),
    ),
  ].join('')}</table><table>${Object.keys(PARAMS)
    .map((k) => row(N[k][0], `${dec(r.params[k], PARAMS[k][4])} ${N[k][1]}`))
    .join(
      '',
    )}</table><p>${L('Výučbová simulácia – nie je to schválený postup navárania (WPS).', 'Training simulation – not an approved welding procedure (WPS).')}</p>`;
};

function NavarovackaSimulator({ onBack, params }) {
  const mountRef = useRef(null),
    layerRef = useRef(null),
    tipRef = useRef(null);
  const init = {
    ...defaults(),
    power: false,
    argon: false,
    cool: false,
    gateOn: false,
    estop: false,
    part: 'ventil', // diel je upnutý hneď po otvorení
    xray: false,
    map: false,
    ts: 60,
    jogV: 40,
    hmiTab: 'main',
    crashDemo: false,
    manual: false,
  };
  const { ctl, ui, setUi, set, selected, selectPart, apiRef } = useMachine(init);
  const [hmi, setHmi] = useState(false);
  useEffect(() => {
    apiRef.current.openHmi = () => setHmi(true);
  }, [apiRef]);
  const [tele, setTele] = useTele({
    phase: 'idle',
    sub: '',
    homed: false,
    heating: false,
    gate: 0,
    arc: false,
    alarm: null,
    q: { ...CLAD.home, c: 0 },
    T: 20,
    layer: 0,
    progress: 0,
    left: 0,
    rpm: 0,
    now: null,
    report: null,
    need: 'power',
    samples: 0,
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
      colors: [0x2b3138, 0x3a4149, 0x121315],
      mats: { ...CLAD_MATS, ...curtainMats() },
      name: 'Fronius Compact Cladding Cell',
      sound: 'clad',
      debugKey: '__clad',
      orbitOptions: { maxDistance: 130, maxTargetY: 34 },
      stageOptions: { far: 500, floorSize: 340, gridSize: 240, fogNear: 150, fogFar: 380 },
      build: (x) => buildCladScene(x),
    });
  }, []);
  const parts = cladParts();
  const act = (k, v) => apiRef.current.act?.[k]?.(v);
  const alarms = ALARMS(),
    need = NEED(),
    names = PARAM_NAMES(),
    busy = tele.phase === 'run' || tele.phase === 'home';
  const pre = ui.pre <= 20 || tele.T >= ui.pre - 5;
  const subText = {
    move: L('Horák nabieha na začiatok', 'Torch moving to the start'),
    cool: L('Čaká sa na medzivrstvovú teplotu', 'Waiting for the interpass temperature'),
    retract: L('Horák odchádza', 'Torch retracting'),
  }[tele.sub];
  const status = tele.msg
    ? tele.msg
    : ui.estop || tele.alarm
      ? { kind: 'danger', text: alarms[ui.estop ? 'estop' : tele.alarm] || tele.alarm }
      : tele.phase === 'home'
        ? { kind: 'run', text: L('Osi sa referencujú…', 'Axes are referencing…') }
        : tele.phase === 'run'
          ? {
              kind: 'run',
              text:
                tele.sub === 'weld'
                  ? `${L('Naváranie, vrstva', 'Cladding, layer')} ${tele.layer + 1} / ${ui.layers} – ${Math.round(tele.progress * 100)} %`
                  : subText,
            }
          : tele.phase === 'hold'
            ? {
                kind: 'warn',
                text: L(
                  'Naváranie je zastavené – pokračuj tlačidlom Spustiť naváranie.',
                  'Cladding is stopped – continue with Start cladding.',
                ),
              }
            : tele.phase === 'done'
              ? {
                  kind: 'run',
                  text: L(
                    'Návar je hotový – pozri výsledok kontroly.',
                    'The overlay is finished – see the inspection result.',
                  ),
                }
              : tele.need && tele.need !== 'gate'
                ? { kind: 'warn', text: need[tele.need] }
                : tele.heating
                  ? { kind: 'run', text: `${L('Predohrev', 'Preheating')} ${Math.round(tele.T)} / ${ui.pre} °C` }
                  : !pre
                    ? { kind: 'warn', text: L('Predohrej diel.', 'Preheat the part.') }
                    : tele.need
                      ? { kind: 'warn', text: need[tele.need] }
                      : {
                          kind: 'idle',
                          text: L('Stroj je pripravený – spusti naváranie.', 'The machine is ready – start cladding.'),
                        };
  const chips = [
    {
      color: tele.arc ? '#ffffff' : ui.power ? '#3ee06c' : '#8b8f89',
      text: tele.arc ? L('oblúk horí', 'arc on') : ui.power ? 'HMI-T21' : L('vypnuté', 'off'),
    },
    { color: tele.T > ui.inter ? '#ff5a4a' : tele.T > 60 ? '#ff9a3c' : '#7fb6ff', text: `${Math.round(tele.T)} °C` },
    {
      color: tele.gate > 0.98 ? '#3ee06c' : '#ff8a1f',
      text: tele.gate > 0.98 ? L('záves zatvorený', 'curtain closed') : L('záves otvorený', 'curtain open'),
    },
  ];
  const n = tele.now,
    r = tele.report,
    D = DEFECTS();
  const slider = (k, info) => (
    <Slider
      key={k}
      id={`clad-${k}`}
      label={names[k][0]}
      unit={names[k][1]}
      min={PARAMS[k][0]}
      max={PARAMS[k][1]}
      step={PARAMS[k][2]}
      digits={PARAMS[k][4]}
      value={ui[k]}
      disabled={busy && LOCKED.includes(k)}
      onChange={(v) => set(k, v)}
      {...info}
    />
  );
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
            <button type="button" className="scene-btn" onClick={() => apiRef.current.view?.('obluk')}>
              {L('Pohľad na oblúk', 'Arc view')}
            </button>
            <button
              type="button"
              className={`scene-btn ${ui.xray ? 'on' : ''}`}
              aria-pressed={ui.xray}
              onClick={() => set('xray', !ui.xray)}
            >
              X-Ray View
            </button>
            <button type="button" className="scene-btn" onClick={() => setHmi(true)}>
              HMI
            </button>
          </>
        }
        tips={[
          L(
            'X-Ray View rozreže diel v osi stola, aby bolo vidieť oblúk a húsenice vnútri otvoru. V ručnom režime klikni na hlavný vypínač, ventil argónu, tlačidlá pod obrazovkou alebo na madlo závesu.',
            'X-Ray View cuts the part along the table axis so you can see the arc and the beads inside the bore. In manual mode click the main switch, the argon valve, the buttons below the screen or the curtain handle.',
          ),
        ]}
      />
      {hmi && <CladHmi apiRef={apiRef} ui={ui} tele={tele} onClose={() => setHmi(false)} />}
      <aside className="panel">
        <fieldset className="machine-settings" disabled={ui.unclamped}>
          <PanelHeader
            ui={ui}
            set={set}
            kicker={L('Simulátor · naváranie', 'Simulator · weld cladding')}
            title={L('Navarovačka', 'Cladding cell')}
            sub={L(
              'Predloha: Fronius Compact Cladding Cell s riadením HMI-T21 – diel do Ø1 000 mm a 2 500 kg, otvory od Ø25 mm, horák s pracovnou dĺžkou 1 m, plošina do 6 m². Vzťahy medzi parametrami a návarom sú výučbové. Mierka 1 : 100 mm.',
              'Modelled after the Fronius Compact Cladding Cell with the HMI-T21 control – parts up to Ø1,000 mm and 2,500 kg, bores from Ø25 mm, torch working length 1 m, platform under 6 m². The relations between parameters and overlay are for training. Scale 1 : 100 mm.',
            )}
            rows={[
              ['X', `${dec(tele.q.x)} mm`],
              ['Z', `${dec(tele.q.z)} mm`],
              ['C', `${dec(tele.arc ? tele.rpm : 0, 2)} min⁻¹`],
            ]}
            foot={[partName(ui.part), `${Math.round(tele.T)} °C`]}
            status={status}
          />
          <CrashDemo
            onRun={() => act('crashDemo')}
            disabled={busy}
            hit={ui.crashDemo && tele.alarm === 'collision'}
            happens={L(
              'Diel nie je vystredený a program má zlý nulový bod: horák ide dole vedľa otvoru.',
              'The part is not centred and the program has a wrong zero point: the torch goes down beside the bore.',
            )}
            cause={L(
              'Nulový bod v osi X nesedel s osou stola o 125 mm, preto trubka horáka narazila do horného čela príruby.',
              'The X zero point was 125 mm off the table axis, so the torch tube hit the top face of the flange.',
            )}
            prevent={L(
              'Po upnutí diel vystreď odchýlkomerom a polohu over automatickým nájdením dielu. Nový program prvý raz pusti bez oblúka nad dielom a až potom do otvoru.',
              'After clamping, centre the part with an indicator and verify it with automatic part detection. Run a new program without the arc above the part first and only then inside the bore.',
            )}
          />
          <TaskSection
            machine="navarovacka"
            tasks={TASKS}
            apiRef={apiRef}
            params={params}
            status={status}
            onSetup={(t) => act('load', t.setup?.part || ui.part)}
            safety={{ ui, set, runKey: 'running', items: SAFETY() }}
          />
          <div className="sec">
            <h2 className="sec-title mb-2">{L('Prevádzka', 'Operation')}</h2>
            <StartSteps
              steps={[
                {
                  off: L('Zapnúť hlavný vypínač', 'Switch on the main switch'),
                  done: L('Napájanie zapnuté', 'Power on'),
                  on: ui.power,
                  onClick: () => act('power'),
                },
                {
                  off: L('Otvoriť argón', 'Open the argon'),
                  done: L('Argón otvorený', 'Argon open'),
                  on: ui.argon,
                  onClick: () => act('argon'),
                },
                {
                  off: L('Zapnúť chladenie a odsávanie', 'Switch on cooling and extraction'),
                  done: L('Chladenie a odsávanie bežia', 'Cooling and extraction running'),
                  on: ui.power && ui.cool,
                  onClick: () => act('cool'),
                },
                {
                  off: L('Referencovať osi', 'Reference the axes'),
                  done: L('Osi referencované', 'Axes referenced'),
                  busy: tele.phase === 'home' && L('Osi referencujú…', 'Referencing…'),
                  on: tele.homed,
                  onClick: () => act('home'),
                },
                {
                  off: `${L('Predohriať diel na', 'Preheat the part to')} ${ui.pre} °C`,
                  done: L('Diel predohriaty', 'Part preheated'),
                  busy: tele.heating && `${L('Predohrev', 'Preheating')} ${Math.round(tele.T)} °C…`,
                  on: pre,
                  onClick: () => act('preheat'),
                },
                {
                  off: L('Zatvoriť ochranný záves', 'Close the protective curtain'),
                  done: L('Záves zatvorený', 'Curtain closed'),
                  busy: ui.gateOn && tele.gate <= 0.98 && L('Záves sa zatvára…', 'The curtain is closing…'),
                  on: ui.gateOn && tele.gate > 0.98,
                  onClick: () => act('gate'),
                },
              ]}
              estop={ui.estop}
              onEstop={() => act('estop')}
            />
            <CycleRun
              start={L('Spustiť naváranie', 'Start cladding')}
              hold={L('Zastaviť', 'Stop')}
              running={tele.phase === 'run'}
              onStart={() => act('start')}
              onHold={() => act('hold')}
              onReset={() => act('reset')}
            />
            <SegRow
              label={L('Upnutý diel', 'Clamped part')}
              value={ui.part}
              options={PART_IDS.map((k) => [
                k,
                { ventil: L('ventil', 'valve'), blok: L('blok', 'block'), priruba: L('príruba', 'flange') }[k],
              ])}
              onChange={(v) => act('load', v)}
            />
            <SegRow
              label={L('Počet vrstiev', 'Number of layers')}
              value={ui.layers}
              options={[1, 2, 3].map((v) => [v, String(v)])}
              onChange={(v) => act('layers', v)}
            />
            <SegRow
              label={L('Zrýchlenie simulácie', 'Simulation speed')}
              value={ui.ts}
              options={[1, 20, 60, 120, 300].map((v) => [v, `${v}×`])}
              onChange={(v) => set('ts', v)}
            />
            <p className="text-sm muted">
              {ui.part && (
                <>
                  {L('Jedna vrstva trvá v skutočnosti asi', 'One layer really takes about')}{' '}
                  {clock(layerTime(PARTS[ui.part].op, ui))}
                  {busy && tele.left > 0 && `, ${L('zostáva', 'left')} ${clock(tele.left)}`}.
                </>
              )}
            </p>
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Parametre návaru', 'Overlay parameters')}</h2>
              <SectionInfo title={L('Ako parametre menia návar', 'How the parameters change the overlay')}>
                <p>
                  {L(
                    'Hrúbka vrstvy = podaný drôt delený rýchlosťou a krokom. Viac prúdu roztaví viac ocele, takže stúpne zriedenie a obsah Fe; málo prúdu spôsobí neprievar. Horúci drôt sa taví ľahšie, preto umožní viac podávania pri rovnakom oblúku. Krok húseníc drž okolo polovice ich šírky.',
                    'Layer thickness = wire fed divided by travel speed and step. More current melts more steel, so dilution and Fe content rise; too little causes lack of fusion. A hot wire melts more easily and allows more feed with the same arc. Keep the bead step around half the bead width.',
                  )}
                </p>
                <p>
                  {L(
                    'Hodnoty sú výučbové. V dielni platí schválený postup navárania (WPS).',
                    'The values are for training. In the workshop the approved welding procedure (WPS) applies.',
                  )}
                </p>
              </SectionInfo>
            </div>
            {['I', 'wf', 'ih', 'v', 'step', 'gas', 'pre', 'inter'].map((k) => slider(k))}
            {n && (
              <table className="w-full text-xs mb-2" style={{ borderCollapse: 'collapse' }}>
                <tbody>
                  {result(L('Hrúbka vrstvy', 'Layer thickness'), `${dec(n.h, 2)} mm`, n.hmin >= 2.5)}
                  {result(
                    L('Šírka húsenice / krok', 'Bead width / step'),
                    `${dec(n.w)} / ${dec(ui.step)} mm`,
                    !n.bad.includes('wave'),
                  )}
                  {result(L('Zriedenie', 'Dilution'), `${dec(n.dil * 100)} %`, n.dil < 0.12)}
                  {result(
                    L('Teplota drôtu', 'Wire temperature'),
                    `${dec(n.wireT, 0)} °C`,
                    !n.bad.includes('wire') && n.wireT >= 180,
                  )}
                  {result(L('Výkon navárania', 'Deposition rate'), `${dec(n.rate, 2)} kg/h`)}
                </tbody>
              </table>
            )}
            {n?.bad
              .filter((k) => k !== 'crack' || (tele.homed && !tele.heating && tele.T < CLAD.preMin))
              .map((k) => (
                <div key={k} className="msg msg-warn mb-2">
                  <span>
                    <strong>{D[k][0]}:</strong> {D[k][1]}
                  </span>
                </div>
              ))}
            <button
              type="button"
              className="btn w-full"
              onClick={() => setUi((u) => ({ ...u, ...defaults(), layers: u.layers }))}
              disabled={busy}
            >
              {L('Vrátiť odporúčané hodnoty', 'Restore recommended values')}
            </button>
          </div>
          <div className="sec">
            <h2 className="sec-title mb-2">{L('Kontrola návaru', 'Overlay inspection')}</h2>
            {r ? (
              <>
                <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
                  <tbody>
                    {result(L('Hrúbka spolu', 'Total thickness'), `${dec(r.h, 2)} mm`)}
                    {result(L('Najtenšie miesto', 'Thinnest spot'), `${dec(r.hmin, 2)} mm`, r.hmin >= 2.5)}
                    {result(L('Obsah Fe na povrchu', 'Fe content at the surface'), `${dec(r.fe)} % ${r.cls}`, !!r.cls)}
                    {result(L('Najvyššia teplota dielu', 'Highest part temperature'), `${dec(r.Tmax, 0)} °C`)}
                    {result(L('Čas navárania', 'Cladding time'), clock(r.time))}
                    {result(L('Spotreba drôtu', 'Wire used'), `${dec(r.wire, 2)} kg`)}
                  </tbody>
                </table>
                {r.defects.length ? (
                  r.defects.map(([k, q]) => (
                    <div key={k} className="msg msg-danger mt-2">
                      <span>
                        <strong>
                          {D[k][0]} ({q < 0.01 ? '< 1' : dec(q * 100, 0)} %):
                        </strong>{' '}
                        {D[k][1]}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm mt-2">{L('Bez zistených chýb.', 'No defects found.')}</p>
                )}
                <button
                  type="button"
                  className="btn w-full mt-2"
                  onClick={() => downloadText(reportHtml(r), `protokol-navar-${r.part}.html`, 'text/html')}
                >
                  {L('Stiahnuť protokol (HTML)', 'Download report (HTML)')}
                </button>
              </>
            ) : (
              <p className="text-sm muted">
                {L('Výsledok sa ukáže po dokončení návaru.', 'The result appears when the overlay is finished.')}
              </p>
            )}
            <Toggle
              on={ui.map}
              label={L('Mapa chýb na návare (zelená / červená)', 'Defect map on the overlay (green / red)')}
              onClick={() => set('map', !ui.map)}
            />
            <Toggle
              on={ui.xray}
              label={L('X-Ray View (rez dielom)', 'X-Ray View (section)')}
              onClick={() => set('xray', !ui.xray)}
            />
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Ručný posuv', 'Manual jog')}</h2>
              <SectionInfo title={L('Ručný posuv', 'Manual jog')}>
                <p>
                  {L(
                    'Podrž tlačidlo osi. X je vzdialenosť hrotu od osi stola, Z výška nad doskou, C otáčanie stola. Pri dotyku s dielom sa osi zastavia (alarm kolízie, potom Reset).',
                    'Hold an axis button. X is the distance of the tip from the table axis, Z the height above the faceplate, C the table rotation. On contact with the part the axes stop (collision alarm, then Reset).',
                  )}
                </p>
              </SectionInfo>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {jogBtn('X−', [-1, 0, 0])}
              {jogBtn('X+', [1, 0, 0])}
              {jogBtn('Z−', [0, -1, 0])}
              {jogBtn('Z+', [0, 1, 0])}
              {jogBtn('C−', [0, 0, -1])}
              {jogBtn('C+', [0, 0, 1])}
            </div>
            <Slider
              id="clad-jog"
              label={L('Rýchlosť posuvu', 'Jog speed')}
              unit="mm/s"
              min={5}
              max={150}
              step={5}
              value={ui.jogV}
              onChange={(v) => set('jogV', v)}
            />
          </div>
          <ExportSection machine="navarovacka" apiRef={apiRef} canSave={false} canStl={false} />
          <ViewSection
            apiRef={apiRef}
            views={[
              ['celok', L('Celok', 'Overview')],
              ['obluk', L('Oblúk', 'Arc')],
              ['diel', L('Diel', 'Part')],
              ['horak', L('Horák', 'Torch')],
              ['hmi', L('Panel HMI', 'HMI panel')],
              ['rozvadzac', L('Rozvádzač', 'Cabinet')],
              ['plyn', L('Argón', 'Argon')],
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

// ---------- HMI-T21 na celú obrazovku: dotyková obrazovka a tlačidlá panela ----------
function CladHmi({ apiRef, ui, tele, onClose }) {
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
  const key = (k, label, cls = '', on) => (
    <button type="button" className={`itx-key ${cls} ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => act(k)}>
      {label}
    </button>
  );
  return createPortal(
    <div
      className="hmi-fullscreen itx-hmi clad-hmi"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clad-hmi-title"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="hmi-full-toolbar">
        <strong id="clad-hmi-title">
          Fronius Compact Cladding Cell <span>HMI-T21</span>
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
      <section className="itx-screen" aria-label={L('Obrazovka HMI-T21', 'HMI-T21 screen')}>
        <div className="itx-bezel">
          <canvas
            ref={canvasRef}
            width={HMI_PX[0]}
            height={HMI_PX[1]}
            {...touch}
            aria-label={L('Dotyková obrazovka HMI-T21', 'HMI-T21 touch screen')}
          />
          <b>Fronius</b>
        </div>
      </section>
      <section className="itx-console" aria-label={L('Tlačidlá panela', 'Panel buttons')}>
        <div className="itx-lcd" aria-live="polite">
          X {dec(tele.q.x)} · Z {dec(tele.q.z)} · {Math.round(tele.T)} °C
        </div>
        <div className="itx-keys">
          {key('home', L('REFERENCOVAŤ', 'REFERENCE'))}
          {key('preheat', L('PREDOHREV', 'PREHEAT'), '', tele.heating)}
          {key('cool', L('CHLADENIE', 'COOLING'), '', ui.cool)}
          {key('gate', L('ZÁVES', 'CURTAIN'), '', ui.gateOn)}
          {key('start', L('SPUSTIŤ', 'START'), 'go')}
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
const statusWord = ({ phase, sub }) =>
  phase === 'run'
    ? { weld: L('NAVÁRANIE', 'CLADDING'), cool: L('CHLADNUTIE', 'COOLING DOWN'), move: L('NÁJAZD', 'APPROACH') }[sub] ||
      L('ODCHOD', 'RETRACT')
    : { idle: L('PRIPRAVENÉ', 'READY'), home: 'HOME', hold: L('ZASTAVENÉ', 'STOPPED'), done: L('HOTOVO', 'DONE') }[
        phase
      ] || '';

function buildCladScene(x) {
  const { kit, det, M, grp, v3, c, st, ctrl, push, say, anchors, views, apiRef } = x;
  x.renderer.localClippingEnabled = true; // rez dielom (X-Ray View)
  const model = buildClad({ kit, det, M, grp });
  const clad = createClad();
  const S = clad.S;
  Object.assign(st, { gate: 0, jog: [0, 0, 0], nudge: null, rev: -1, last: 0 });
  // obrazovka HMI a displej ručného ovládača
  const mkScreen = (w, h, mesh) => {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    mesh.material.map = tx;
    mesh.material.color.set(0xffffff);
    mesh.material.needsUpdate = true;
    return { cv, tx };
  };
  const scr = mkScreen(...HMI_PX, model.display),
    rcs = mkScreen(256, 160, model.rcDisplay);
  apiRef.current.getHmiCanvas = () => scr?.cv || null;
  const busyMsg = () => say(L('Najprv zastav naváranie.', 'Stop cladding first.'));
  const act = {
    power: () => {
      push('power', !c.power);
      clad.setPower(c.power);
      if (!c.power) push('cool', false);
    },
    argon: () => push('argon', !c.argon),
    cool: () => {
      if (!c.power) return say(NEED().power);
      push('cool', !c.cool);
    },
    home: () => {
      if (c.estop) return;
      if (!c.power) return say(NEED().power);
      clad.home();
    },
    preheat: () => {
      if (!c.power) return say(NEED().power);
      if (clad.busy()) return busyMsg();
      clad.preheat();
    },
    gate: () => push('gateOn', !c.gateOn),
    estop: () => {
      push('estop', !c.estop);
      if (c.estop) clad.estop();
    },
    start: () => {
      if (c.estop) return;
      const n = clad.start();
      if (n && !S.alarm) return say(NEED()[n]);
      // vnútro otvoru je vidieť len v reze
      if (!n && clad.tool() === 'bore' && !c.xray) push('xray', true);
      if (!n && S.T < Math.min(c.pre, CLAD.preMin))
        say(L('Diel je studený – v návare môžu vzniknúť trhliny.', 'The part is cold – the overlay may crack.'));
    },
    hold: () => clad.hold(),
    reset: () => {
      if (c.estop) push('estop', false);
      clad.reset();
      push('crashDemo', false);
    },
    load: (id) => {
      if (clad.busy()) return busyMsg();
      if (S.q.z < (PARTS[S.part]?.H || 0) + 40 || S.q.z < PARTS[id].H + 40)
        return say(
          L(
            'Najprv zdvihni horák nad diel (Z+ alebo Referencovať osi).',
            'Raise the torch above the part first (Z+ or Reference the axes).',
          ),
        );
      push('part', id);
      place(id);
    },
    layers: (n) => {
      if (clad.busy()) return busyMsg();
      push('layers', n);
    },
    crashDemo: () => {
      if (clad.busy()) return;
      if (c.estop) push('estop', false);
      clad.reset();
      if (!c.power) {
        push('power', true);
        clad.setPower(true);
      }
      push('argon', true);
      push('cool', true);
      push('gateOn', true);
      push('part', 'ventil');
      push('crashDemo', true);
      push('xray', false);
      st.demo = true;
      clad.home();
    },
  };
  const place = (id) => {
    clad.load(id);
    model.setPart(id);
    st.rev = S.rev;
  };
  apiRef.current.act = act;
  // štart v AR (ui/runControl.js): po dokončenom kuse najprv pripraví nový
  apiRef.current.ar = {
    renew: () => {
      if (S.phase !== 'done') return false;
      place(c.part);
      return true;
    },
  };
  apiRef.current.toggleRun = () => (clad.busy() ? act.hold() : act.start());
  apiRef.current.newBlank = () => !clad.busy() && place(c.part);
  apiRef.current.jog = (v) => (st.jog = v);

  // ---------- dotyková obrazovka ----------
  let hits = [];
  const steps = () => [
    [L('Napájanie', 'Power'), S.power],
    [L('Argón', 'Argon'), S.gas],
    [L('Chladenie a odsávanie', 'Cooling, extraction'), S.cool],
    [L('Osi referencované', 'Axes referenced'), S.homed],
    [L('Predohrev', 'Preheat'), S.T >= Math.min(c.pre, 300) - 5],
    [L('Záves zatvorený', 'Curtain closed'), S.gate],
  ];
  const drawScreen = () => {
    const word = c.estop ? 'STOP' : S.alarm ? 'ALARM' : statusWord(S);
    if (rcs) {
      drawRc(rcs.cv.getContext('2d'), { on: S.power, q: S.q, status: word });
      rcs.tx.needsUpdate = true;
    }
    if (!scr) return;
    const g = scr.cv.getContext('2d');
    if (!S.power) {
      hits = [];
      drawHmiOff(g);
    } else
      hits = drawHmi(g, {
        tab: c.hmiTab,
        job: S.part
          ? `${partName(S.part)} · ${clad.tool() === 'bore' ? L('otvor', 'bore') : L('čelná plocha', 'face')} · ERNiCrMo-3 Ø1,2`
          : '',
        status: word,
        alarm: S.alarm || c.estop,
        msg: S.alarm ? ALARMS()[S.alarm] : '',
        busy: clad.busy(),
        arc: S.arc,
        part: S.part,
        tool: clad.tool(),
        q: S.q,
        s: S.s,
        T: S.T,
        layer: S.layer,
        layers: S.layers,
        log: S.log,
        p: clad.p,
        now: clad.now(),
        rpm: clad.rpm(),
        progress: clad.progress(),
        left: clad.remaining(),
        layerTime: S.part ? layerTime(PARTS[S.part].op, clad.p) : 0,
        steps: steps(),
        keys: [
          ['home', L('Referencovať', 'Reference'), S.phase === 'home' ? 'on' : ''],
          ['preheat', L('Predohrev', 'Preheat'), S.heating ? 'on' : ''],
          ['cool', L('Chladenie', 'Cooling'), c.cool ? 'on' : ''],
          ['start', L('Spustiť', 'Start'), 'go'],
          ['hold', L('Zastaviť', 'Stop'), 'stop'],
          ['reset', 'Reset', ''],
          ['xray', 'X-Ray 3D', c.xray ? 'on' : ''],
        ],
      });
    scr.tx.needsUpdate = true;
  };
  const hitAt = (px, py) => hits.find((h) => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h);
  apiRef.current.hmiPoint = (px, py) => {
    const h = hitAt(px, py);
    if (!h) return null;
    const [kind, a, b] = h.id.split(':');
    if (kind === 'tab') push('hmiTab', a);
    else if (kind === 'set') {
      const [lo, hi, stp, , dg] = PARAMS[a];
      push(a, +Math.min(hi, Math.max(lo, c[a] + b * stp)).toFixed(dg));
    } else if (a === 'xray') push('xray', !c.xray);
    else act[a]();
    return { id: h.id };
  };
  apiRef.current.hmiHover = (px, py) => !!hitAt(px, py);
  apiRef.current.paintHmi = drawScreen;
  const arcView = () => {
    const [ax, ay] = c2w(S.q.x, S.q.z);
    return clad.tool() === 'bore'
      ? [
          [ax + 2.4, ay + 1.5, 4.4],
          [ax + 0.45, ay + 0.1, 0],
        ]
      : [
          [ax - 1.2, ay + 2.4, 4.6],
          [ax + 0.2, ay - 0.1, 0],
        ];
  };
  apiRef.current.mountWorkArea = workAreaFeed({
    scene: x.scene,
    camera: x.camera,
    renderer: x.renderer,
    fov: 42,
    view: arcView,
  });

  // ---------- ovládače v scéne ----------
  const btn = (o, label, hint, action, read) => ctrl.reg({ type: 'button', label, hint, action, read }, o);
  btn(
    model.mainSw,
    LL('Hlavný vypínač', 'Main switch'),
    LL('Zapne alebo vypne riadenie a zdroje.', 'Switches the control and the power sources on or off.'),
    act.power,
    () => (c.power ? 'I' : '0'),
  );
  btn(
    model.valve,
    LL('Ventil argónu', 'Argon valve'),
    LL('Otvorí prívod ochranného plynu.', 'Opens the shielding gas supply.'),
    act.argon,
    () => (c.argon ? `${c.gas} l/min` : '0'),
  );
  btn(
    model.handle,
    LL('Ochranný záves', 'Protective curtain'),
    LL(
      'Zatvorí alebo otvorí prednú bránu. Otvorenie počas navárania zhasne oblúk.',
      'Closes or opens the front gate. Opening it during cladding extinguishes the arc.',
    ),
    act.gate,
  );
  btn(
    model.estopG,
    LL('Núdzový STOP', 'Emergency STOP'),
    LL('Okamžite zhasne oblúk a zastaví osi.', 'Extinguishes the arc and stops the axes immediately.'),
    act.estop,
  );
  for (const [k, label, hint, fn] of [
    [
      'home',
      LL('Referencovať osi', 'Reference the axes'),
      LL('Prejde osami do východiskovej polohy.', 'Moves the axes to the home position.'),
      act.home,
    ],
    [
      'preheat',
      LL('Predohrev', 'Preheat'),
      LL('Ohreje diel na nastavenú teplotu.', 'Heats the part to the set temperature.'),
      act.preheat,
    ],
    [
      'cool',
      LL('Chladenie a odsávanie', 'Cooling and extraction'),
      LL('Zapne chladič horáka a odsávanie dymu.', 'Switches on the torch cooler and fume extraction.'),
      act.cool,
    ],
    ['reset', LL('Reset', 'Reset'), LL('Potvrdí alarm.', 'Acknowledges the alarm.'), act.reset],
    [
      'start',
      LL('Spustiť naváranie', 'Start cladding'),
      LL('Spustí naváranie alebo pokračuje po zastavení.', 'Starts cladding or continues after a stop.'),
      act.start,
    ],
    [
      'stop',
      LL('Zastaviť', 'Stop'),
      LL('Prúd doznie a oblúk zhasne bez kráteru.', 'The current ramps down and the arc ends without a crater.'),
      act.hold,
    ],
  ])
    btn(model.keyBtn[k], label, hint, fn);
  // tlačidlá ručného ovládača posunú os o 10 mm
  for (const [k, v, label] of [
    ['zUp', [0, 1], LL('Z +10 mm', 'Z +10 mm')],
    ['zDown', [0, -1], LL('Z −10 mm', 'Z −10 mm')],
    ['xMinus', [-1, 0], LL('X −10 mm', 'X −10 mm')],
    ['xPlus', [1, 0], LL('X +10 mm', 'X +10 mm')],
  ])
    btn(model.rcBtn[k], label, LL('Posunie horák o 10 mm.', 'Moves the torch by 10 mm.'), () => {
      if (!c.power) return say(NEED().power);
      st.nudge = { v, left: 10 };
    });
  const onDbl = (e) => {
    if (!c.manual) return;
    const hit = ctrl.pickAt(e.clientX, e.clientY);
    if (hit?.object !== model.display) return;
    e.preventDefault();
    apiRef.current.openHmi?.();
  };
  x.dom?.addEventListener('dblclick', onDbl);

  // ---------- pohľady a popisy ----------
  const tipW = () => v3(...c2w(S.q.x, S.q.z));
  Object.assign(anchors, {
    stol: () => v3(0, 6.2, 6.3),
    stlp: () => v3(11.5, 36, -3),
    vylozenie: () => v3(17, model.carriage.position.y + 0.8, -0.8),
    horak: () => v3(model.boom.position.x, model.carriage.position.y + 5, 0.6),
    odsavanie: () => v3(model.boom.position.x - 3.4, model.carriage.position.y - 7, 0.6),
    rozvadzac: () => v3(18.4, 13, 6.2),
    plyn: () => v3(-9.1, 12.5, -9),
    hmi: () => v3(-10.6, 14.4, 15.6),
    rc: () => v3(5.4, 10.6, 13),
    zavesy: () => v3(-13, 17, 4),
    obrobok: () => v3(1.4, TOP + (PARTS[S.part]?.H || 0) / 140, 2),
  });
  Object.assign(views, {
    celok: () => [
      [-11, 24.5, 55],
      [4.2, 18.5, 0],
    ],
    obluk: () => {
      const [p, t] = arcView();
      return [p, t, true];
    },
    diel: () => [[4.5, TOP + 7.5, 10.4], [0, TOP + 2.2, 0], true],
    horak: () => {
      const y = model.carriage.position.y;
      return [[-9, y + 2, 22], [0.4, y - 1.5, 0], true];
    },
    hmi: () => [[-6.8, 15.8, 26], [-10.4, 12.4, 15], true],
    rozvadzac: () => [[15, 14, 34], [18.4, 11.5, 5], true],
    plyn: () => [[-5, 18, 8], [-8.4, 13.6, -10], true],
    zhora: () => [[4, 78, 12], [5, 5, 0], true],
  });
  const inspect = {
    workObj: () => (S.part ? model.parts[S.part] : null),
    workSpot: () => v3(-2, 15, 24),
    canInspect: () =>
      clad.busy()
        ? L('Diel sa dá pozrieť, keď stroj stojí.', 'The part can be inspected when the machine is stopped.')
        : S.q.z < (PARTS[S.part]?.H || 0) + 40
          ? L(
              'Najprv zdvihni horák nad diel (Referencovať osi).',
              'Raise the torch above the part first (Reference the axes).',
            )
          : null,
    prepareInspect: () => model.setSection(false, S),
  };

  // ---------- slučka ----------
  const beacon = createBeacon(model.lamps),
    crash = createCrash(x.scene, { scale: 0.8 }),
    smoke = createSmoke(x.scene, 60, { from: 0.08, to: 0.7, alpha: 0.12 });
  const vel = v3(0, 0, 0);
  let puff = 0;
  place(c.part);
  const gateMove = (dt) => {
    st.gate = approach(st.gate, c.gateOn ? 1 : 0, dt / 2.2);
    const k = st.gate;
    model.setGate(k * k * (3 - 2 * k));
    if (S.gate !== st.gate > 0.98) clad.setGate(st.gate > 0.98);
  };
  const update = (dt, t) => {
    clad.setParams(c);
    if (S.gas !== c.argon) clad.setGas(c.argon);
    if (S.cool !== (c.cool && c.power)) clad.setCool(c.cool && c.power);
    gateMove(dt);
    if (st.demo && !clad.busy() && S.homed && S.gate) {
      st.demo = false;
      if (S.part !== 'ventil') place('ventil');
      clad.crash();
      apiRef.current.view?.('diel');
    }
    clad.advance(dt, c.ts);
    // ručný posuv: tlačidlá panela alebo krok z ovládača HMI-RC
    let j = st.jog;
    if (st.nudge) {
      const step = Math.min(st.nudge.left, 40 * dt);
      st.nudge.left -= step;
      j = [(st.nudge.v[0] * step) / dt, (st.nudge.v[1] * step) / dt, 0];
      if (st.nudge.left <= 1e-6) st.nudge = null;
    } else j = [j[0] * c.jogV, j[1] * c.jogV, j[2] * 0.6];
    if (!c.estop && S.alarm !== 'collision' && j.some((q) => q)) clad.jog(j, dt);
    // návar v scéne
    if (st.rev !== S.rev) {
      st.rev = S.rev;
      model.clearBeads();
    }
    model.updateBeads(S.part, S.samples, dt);
    model.beadMap(c.map);
    model.setPos(S.q, clad.tool());
    model.setSection(c.xray, S);
    model.setArc(S.arc, 0.93 + 0.07 * Math.sin(t * 31));
    if (S.arc) {
      model.spools.forEach((q) => (q.rotation.x += dt * 0.8));
      puff -= dt;
      if (puff <= 0) {
        puff = 0.09;
        // dym ťahá odsávacia hubica nahor doľava
        smoke.spawn(tipW(), vel.set(-0.35, 1.5, 0.08), 1.6);
      }
    }
    smoke.update(dt);
    if ((S.alarm === 'collision') !== !!st.crashed) {
      st.crashed = S.alarm === 'collision';
      if (st.crashed)
        crash.bang(v3(-(S.q.x - (clad.tool() === 'bore' ? CLAD.reach : 0)) / 100, TOP + S.q.z / 100, 0), 0.5);
      else crash.clear();
    }
    crash.update(dt);
    beacon.set(
      beaconState({
        power: c.power,
        alarm: !!S.alarm || c.estop,
        run: clad.busy(),
        wait: S.phase === 'hold',
        done: S.phase === 'done',
      }),
      dt,
    );
    model.mainKnob.rotation.z = c.power ? -Math.PI / 2 : 0;
    model.valveKnob.rotation.z = approach(model.valveKnob.rotation.z, c.argon ? Math.PI : 0, dt * 4);
    model.needle.rotation.z = approach(model.needle.rotation.z, c.argon ? -0.9 : 2.3, dt * 4);
    model.estop.position.z = c.estop ? -0.06 : 0;
    if (t - st.last > 0.15) {
      st.last = t;
      drawScreen();
    }
  };
  return {
    update,
    ...inspect,
    idleUpdate: (dt) => gateMove(dt),
    tele: () => ({
      phase: S.phase,
      sub: S.sub,
      homed: S.homed,
      heating: S.heating,
      gate: st.gate,
      arc: S.arc,
      alarm: S.alarm,
      q: { ...S.q },
      T: S.T,
      layer: S.layer,
      progress: clad.progress(),
      left: clad.remaining(),
      rpm: clad.rpm(),
      now: clad.now(),
      report: S.report,
      need: clad.need(),
      samples: S.samples.length,
    }),
    measure: () => ({ report: S.report, T: S.T }),
    sound: () => ({ motor: c.power ? (c.cool ? 0.45 : 0.12) : 0, cut: S.arc ? 0.8 : 0 }),
    dispose: () => x.dom?.removeEventListener('dblclick', onDbl),
    clad,
    model,
  };
}

export { NavarovackaSimulator };
export default NavarovackaSimulator;
