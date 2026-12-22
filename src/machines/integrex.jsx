import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { L, LL } from '../core/i18n';
import { approach, clamp } from '../core/util';
import { beaconState, createBeacon } from '../core/beacon';
import { createCrash } from '../core/crash';
import { shaftBrep, shaftFeatures, shaftMesh } from '../core/shaftModel';
import { exportExactStep } from '../core/step';
import { createParticles } from '../core/particles';
import { CrashDemo } from '../ui/crashDemo';
import { ExportSection, TaskSection } from '../ui/tools';
import { SectionInfo } from '../ui/sectionInfo';
import { WorkAreaButton } from '../ui/workAreaWindow';
import { useTouchScreen } from '../ui/touchScreen';
import {
  HelpFooter,
  PanelHeader,
  PartsSection,
  SceneView,
  SegRow,
  Slider,
  SoundToggle,
  ViewSection,
  mkParts,
  useMachine,
  useTele,
  RunDock,
} from '../ui/common';
import { createClassicScene } from './classic/scaffold';
import { workAreaFeed } from '../core/workAreaFeed';
import { IM, MAZAK_ORANGE, buildIntegrex, m2w } from './precision/integrexModel';
import {
  BLANKS,
  CRASHES,
  MATERIAL,
  PROGRAMS,
  createIntegrex,
  integrexChecks,
  measurePart,
} from './precision/integrexProcess';
import { downloadText } from '../core/download';

// =====================================================================
// MULTIFUNKČNÝ STROJ MAZAK INTEGREX e-500H-S 3000U – sústruženie a frézovanie na jedno upnutie,
// druhé vreteno s prenosom obrobku, frézovacia hlava s osou B, riadenie MAZATROL SmoothAi (EIA/ISO kód)
// =====================================================================
const fmt = (v, d = 3) => (v >= 0 ? '+' : '') + v.toFixed(d);
const rad = (d) => (d * Math.PI) / 180;

const integrexParts = () =>
  mkParts([
    [
      'kryt',
      'Kapotáž a lôžko',
      'Enclosure and bed',
      'Uzavretý pracovný priestor s nerezovými stenami',
      'Enclosed work area with stainless walls',
      'Biela kapotáž na čiernom sokli s chrómovou lištou uzatvára lôžko dlhé pre obrábanie do 3 048 mm (verzia 3000U). Zadná stena pracovného priestoru je sendvič z brúsených nerezových panelov s nitovanými krycími lištami v čiernom ráme, s bielym pásom s LED svetlom a čiernym horným vedením stĺpa; šikmé nerezové kryty odvádzajú triesky a emulziu k šneku. Vzadu je stroj čierny: rozvádzač s dvojkrídlovými dverami, zámkami, okienkom a klimatizáciou, káblový žľab, servisné dvere, mazací agregát, hydraulika, nádrž emulzie a článkový dopravník triesok s vozíkom. Signálny stĺpik vľavo hore ukazuje stav (zelená beh, žltá zastavenie, červená alarm).',
      'The white enclosure on a black base with a chrome edge trim covers a bed long enough for machining up to 3,048 mm (3000U version). The rear wall of the work area is a sandwich of brushed stainless panels with riveted cover strips in a black frame, with a white band carrying an LED light and a black top guide for the column; sloped stainless covers carry chips and coolant to the auger. The rear of the machine is black: an electrical cabinet with double doors, locks, a window and a cooling unit, a cable duct, service doors, a lubrication unit, hydraulics, a coolant tank and a hinged-belt chip conveyor with a cart. The signal tower at the top left shows the state (green run, yellow stop, red alarm).',
    ],
    [
      'dvere',
      'Posuvné dvere',
      'Sliding doors',
      'Dvojité krídla s oknami a blokovaním',
      'Double leaves with windows and interlock',
      'Štyri lesklé krídla s oranžovo-čiernym prechodom (dve na každej strane) sa horným okrajom ohýbajú veľkým polomerom až na strechu; pri otvorení sa zasunú za seba a spolu so štrbinou v streche uvoľnia celý pracovný priestor pre žeriav. Dvere sú blokované: pri otvorení počas chodu riadenie zastaví vretená aj posuvy a hlási alarm.',
      'Four glossy leaves with an orange-to-black gradient (two per side) curve over the roof with a large radius at the top; when opened they telescope behind each other and, with the slot in the roof, expose the whole work area for crane loading. The doors are interlocked: opening them during a run stops the spindles and feeds and raises an alarm.',
    ],
    [
      'sp1',
      'Hlavné vreteno',
      'Main spindle',
      'Vreteno 3 300 min⁻¹, 30 kW, skľučovadlo 15"',
      'Spindle 3,300 min⁻¹, 30 kW, 15" chuck',
      'Hlavné vreteno so skľučovadlom 15" (Ø381 mm) drží obrobok pri operácii OP10. Pri sústružení sa otáča (konštantná rezná rýchlosť G96, obmedzenie G50), pri frézovaní sa zabrzdí a polohuje ako os C (M200).',
      'The main spindle with a 15" chuck (Ø381 mm) holds the workpiece in operation OP10. When turning it rotates (constant cutting speed G96, limit G50); for milling it is braked and positioned as a C axis (M200).',
    ],
    [
      'sp2',
      'Druhé vreteno (os W)',
      'Second spindle (W axis)',
      'Druhé vreteno na osi W, zdvih 2 463 mm',
      'Second spindle on the W axis, 2,463 mm travel',
      'Druhé vreteno prejde po osi W k obrobku, upne ho (M168), hlavné vreteno sa uvoľní (M69) a obrobok sa prenesie. V operácii OP20 sa obrába druhá strana – hotový diel na jedno upnutie („Done-in-One“).',
      'The second spindle travels along the W axis to the workpiece, clamps it (M168), the main spindle releases (M69) and the part is transferred. Operation OP20 machines the other side – a finished part in one setup ("Done-in-One").',
    ],
    [
      'hlava',
      'Frézovacia hlava s osou B',
      'Milling head with B axis',
      'Vreteno 10 000 min⁻¹, 37 kW, os B −30° až +210°',
      'Spindle 10,000 min⁻¹, 37 kW, B axis −30° to +210°',
      'Hlava so zabudovaným motorom vretena sa pohybuje v osiach X (zvisle), Y (naprieč, 500 mm) a Z (pozdĺž lôžka) a natáča sa v osi B. Pri B90° smeruje nástroj nadol (sústruženie, drážky, priečne diery), pri B0° k hlavnému a pri B180° k druhému vretenu (čelné diery). Sústružnícke nože sa upínajú do toho istého vretena.',
      'The head with a built-in spindle motor moves in X (vertical), Y (across, 500 mm) and Z (along the bed) and swivels in B. At B90° the tool points down (turning, slots, cross holes), at B0° toward the main and at B180° toward the second spindle (face holes). Turning tools are clamped in the same spindle.',
    ],
    [
      'zasobnik',
      'Zásobník nástrojov',
      'Tool magazine',
      'Automatická výmena nástrojov – 40 miest',
      'Automatic tool changer – 40 pockets',
      'Zásobník v pravej skrini (štandardne 40 miest, voliteľne 80 alebo 120) vymení nástroj príkazom T.. M6. Počas výmeny musí stáť frézovacie vreteno.',
      'The magazine in the right cabinet (40 pockets as standard, optionally 80 or 120) changes the tool with T.. M6. The milling spindle must be stopped during the change.',
    ],
    [
      'panel',
      'Ovládací panel SmoothAi',
      'SmoothAi control panel',
      'MAZATROL SmoothAi s dotykovým displejom',
      'MAZATROL SmoothAi with touch screen',
      'Čierny panel s chrómovým zaobleným rámom na otočnom stojane pred dverami: horný široký displej (vyťaženie, zaťaženie vretien, životnosť nástrojov, výroba), oranžový pás MAZATROL SmoothAi, dotykový displej na výšku (polohy, program, zaťaženie vretien, korekcie nástrojov), klávesnica s oranžovými popismi, CYCLE START, FEED HOLD, RESET, tlačidlo dverí, núdzový STOP, prepínače korekcií posuvu, vretena a rýchloposuvu, kľúčový spínač a zavesený ručný ovládač s kolieskom na špirálovom kábli. Dvojklik na displej otvorí SmoothAi na celú obrazovku.',
      'Black panel with a rounded chrome frame on a swivel stand in front of the doors: a wide upper display (utilisation, spindle loads, tool life, production), the orange MAZATROL SmoothAi band, a portrait touch screen (positions, program, spindle loads, tool offsets), a keypad with orange legends, CYCLE START, FEED HOLD, RESET, door key, emergency STOP, feed, spindle and rapid override switches, a key switch and a hand-held pendant with a handwheel on a coiled cable. Double-click the display to open SmoothAi full screen.',
    ],
    [
      'obrobok',
      'Obrobok',
      'Workpiece',
      'Hriadeľ s prírubou z ocele C45',
      'Flanged shaft from C45 steel',
      'Polotovar Ø170 × 810 mm sa obrobí na hriadeľ dĺžky 800 mm s čapmi Ø90 h6 a Ø100 h6, Ø120 h7, prírubou Ø165 s 8 dierami Ø18, drážkou pre pero 32 × 11 a dvoma priečnymi dierami Ø16 – všetko na jedno upnutie s prenosom medzi vretenami.',
      'A Ø170 × 810 mm blank becomes an 800 mm shaft with Ø90 h6 and Ø100 h6 journals, Ø120 h7, a Ø165 flange with 8 Ø18 holes, a 32 × 11 keyway and two Ø16 cross holes – all in one setup with a transfer between spindles.',
    ],
  ]);

// ---------- výkres ----------
function ShaftDrawing({ kind }) {
  const c = 'currentColor';
  if (kind === 'cap')
    return (
      <svg viewBox="0 0 260 120" role="img" aria-label={L('Čap', 'Pin')}>
        <path d="M20 40 h80 v-12 h80 v64 h-80 v-12 h-80 z" fill="none" stroke={c} strokeWidth="1.5" />
        <text x="30" y="34" fontSize="11" fill={c}>
          Ø60 h7 · Ra 1,6
        </text>
        <text x="110" y="110" fontSize="11" fill={c}>
          {L('Ø80 – polotovar', 'Ø80 – blank')}
        </text>
        <text x="20" y="110" fontSize="11" fill={c}>
          80
        </text>
      </svg>
    );
  return (
    <svg viewBox="0 0 300 140" role="img" aria-label={L('Hriadeľ s prírubou', 'Flanged shaft')}>
      <path
        d="M10 52 h28 v-8 h62 v-16 h20 v16 h90 v8 h0 z M10 52 v36 h28 v8 h62 v16 h20 v-16 h90 v-8 v-36"
        fill="none"
        stroke={c}
        strokeWidth="1.5"
      />
      <rect x="52" y="44" width="40" height="6" fill={c} opacity=".5" />
      <circle cx="24" cy="70" r="3" fill="none" stroke={c} />
      <circle cx="175" cy="70" r="3" fill="none" stroke={c} />
      <text x="8" y="20" fontSize="10" fill={c}>
        Ø90 h6
      </text>
      <text x="50" y="20" fontSize="10" fill={c}>
        Ø120 h7
      </text>
      <text x="100" y="14" fontSize="10" fill={c}>
        Ø165 · 8× Ø18 / Ø145
      </text>
      <text x="170" y="34" fontSize="10" fill={c}>
        Ø100 h6
      </text>
      <text x="40" y="126" fontSize="10" fill={c}>
        {L('pero 32 × 11 (109 ±0,2) · 2× Ø16', 'key 32 × 11 (109 ±0.2) · 2× Ø16')}
      </text>
      <text x="200" y="126" fontSize="10" fill={c}>
        800 ±0,1
      </text>
    </svg>
  );
}
const mkTask = (id, title, desc, kind) => {
  const labels = {
    run: () => L('Program dobehol do M30 bez alarmu', 'Program reached M30 without an alarm'),
    door: () => L('Dvere zatvorené počas celého chodu', 'Doors closed during the whole run'),
    transfer: () => L('Obrobok prenesený do druhého vretena', 'Workpiece transferred to the second spindle'),
    len: () => L('Dĺžka 800 ±0,1 mm', 'Length 800 ±0.1 mm'),
    keyway: () => L('Drážka 32 N9, rozmer pod drážkou 109 ±0,2', 'Keyway 32 N9, dimension under key 109 ±0.2'),
    holes: () => L('8 dier Ø18 v prírube a 2 priečne diery Ø16', '8 Ø18 flange holes and 2 Ø16 cross holes'),
    wear: () => L('Korekcia opotrebenia T02 zadaná', 'T02 wear offset entered'),
    d90: () => L('Čap A Ø90 h6, Ra ≤ 0,8', 'Journal A Ø90 h6, Ra ≤ 0.8'),
    d120: () => L('Ø120 h7, Ra ≤ 1,6', 'Ø120 h7, Ra ≤ 1.6'),
    d100: () => L('Čap B Ø100 h6, Ra ≤ 0,8', 'Journal B Ø100 h6, Ra ≤ 0.8'),
    d60: () => L('Čap Ø60 h7, Ra ≤ 1,6', 'Pin Ø60 h7, Ra ≤ 1.6'),
    face: () => L('Čelo zarovnané na Z0 ±0,1', 'Face trued to Z0 ±0.1'),
  };
  return {
    id,
    title,
    desc,
    setup: {},
    drawing: () => <ShaftDrawing kind={kind} />,
    checks: (m) => integrexChecks[id](m).map((c) => ({ ...c, label: labels[c.key]() })),
  };
};
const ITX_TASKS = [
  mkTask(
    'cap',
    () => L('Prvý diel: čap Ø60 h7', 'First part: pin Ø60 h7'),
    () =>
      L(
        'Vyber program O2000 Čap, zapni hlavný vypínač, zatvor dvere a stlač CYCLE START. Po dobehnutí odmeraj Ø60: ak je mimo tolerancie, zadaj korekciu opotrebenia T02 v osi X (napr. −0,030), vlož nový polotovar a obrob ďalší kus.',
        'Select program O2000 Pin, switch on the main switch, close the doors and press CYCLE START. When it finishes, measure Ø60: if it is out of tolerance, enter a T02 wear offset in X (e.g. −0.030), load a new blank and machine another piece.',
      ),
    'cap',
  ),
  mkTask(
    'program',
    () => L('Hriadeľ na jedno upnutie (OP10 + OP20)', 'Shaft in one setup (OP10 + OP20)'),
    () =>
      L(
        'Spusti program O1000: OP10 v hlavnom vretene (čelo, hrubovanie, dokončenie, drážka pre pero osou C, priečna diera), prenos do druhého vretena (W, M168, M69) a OP20 (druhá strana, priečna diera, 8 dier v prírube s B180°). Dvere musia zostať zatvorené.',
        'Run program O1000: OP10 in the main spindle (face, roughing, finishing, keyway with the C axis, cross hole), transfer to the second spindle (W, M168, M69) and OP20 (second side, cross hole, 8 flange holes at B180°). The doors must stay closed.',
      ),
    'hriadel',
  ),
  mkTask(
    'korekcia',
    () => L('Hriadeľ v tolerancii – korekcia nástroja', 'Shaft in tolerance – tool offset'),
    () =>
      L(
        'Dokončovacia doštička T02 je opotrebovaná a priemery vychádzajú väčšie. Odmeraj prvý hriadeľ, zadaj korekciu opotrebenia T02 X podľa odchýlky (priemer), vlož nový polotovar a obrob hriadeľ tak, aby čapy Ø90 h6, Ø100 h6 a Ø120 h7 boli v tolerancii.',
        'Finishing insert T02 is worn and diameters come out oversize. Measure the first shaft, enter a T02 X wear offset from the deviation (diameter), load a new blank and machine a shaft with journals Ø90 h6, Ø100 h6 and Ø120 h7 in tolerance.',
      ),
    'hriadel',
  ),
];
const ITX_SAFETY = () => [
  L(
    'Obrobok je pevne upnutý, kľúč od skľučovadla je vybratý a v pracovnom priestore nič neleží.',
    'The workpiece is firmly clamped, the chuck key is removed and nothing lies in the work area.',
  ),
  L(
    'Dvere sú zatvorené; počas chodu ich neotváram – blokovanie zastaví stroj.',
    'The doors are closed; I do not open them during a run – the interlock stops the machine.',
  ),
  L(
    'Pred prvým behom programu kontrolujem dráhy v simulácii a zníženom posuve.',
    'Before the first program run I check the paths in simulation and at reduced feed.',
  ),
];
const ALARMS = () => ({
  door: L(
    'Dvere sú otvorené – blokovanie zastavilo stroj. Zatvor dvere a daj RESET.',
    'Doors open – the interlock stopped the machine. Close the doors and press RESET.',
  ),
  rapid: L('Kolízia: rýchloposuv G0 do materiálu.', 'Collision: G0 rapid move into material.'),
  turnstop: L(
    'Rez sústružníckym nožom bez otáčania obrobku (M3, režim sústruženia M202).',
    'Turning cut without workpiece rotation (M3, turning mode M202).',
  ),
  toolstop: L(
    'Rez stojacou frézou alebo vrtákom – zapni frézovacie vreteno M203.',
    'Cut with a stationary mill or drill – start the milling spindle M203.',
  ),
  cmode: L(
    'Frézovanie pri otáčajúcom sa obrobku – zastav vreteno a zapni režim osi C (M200).',
    'Milling a rotating workpiece – stop the spindle and enable C-axis mode (M200).',
  ),
  cmodeOn: L(
    'Režim osi C sa zapína pri stojacom vretene (M5).',
    'C-axis mode is enabled with the spindle stopped (M5).',
  ),
  cmodeSpin: L(
    'Vreteno je v režime osi C – vypni ho M202.',
    'The spindle is in C-axis mode – switch it off with M202.',
  ),
  cnotmode: L('Polohovanie osi C bez režimu M200.', 'C-axis positioning without M200 mode.'),
  headpart: L(
    'Kolízia: držiak nástroja alebo frézovacia hlava narazila do obrobku.',
    'Collision: the tool holder or the milling head hit the workpiece.',
  ),
  headchuck: L(
    'Kolízia: držiak nástroja alebo frézovacia hlava narazila do skľučovadla.',
    'Collision: the tool holder or the milling head hit the chuck.',
  ),
  chuck1: L('Kolízia nástroja so skľučovadlom hlavného vretena.', 'Tool collision with the main spindle chuck.'),
  chuck2: L('Kolízia nástroja so skľučovadlom druhého vretena.', 'Tool collision with the second spindle chuck.'),
  limit: L('Koncový spínač – cieľ mimo zdvihu osí.', 'Travel limit – target outside the axis strokes.'),
  notool: L('Nástroj nie je v zásobníku.', 'Tool not in the magazine.'),
  atcspin: L(
    'Výmena nástroja pri otáčajúcom sa frézovacom vretene – najprv M205.',
    'Tool change with the milling spindle running – M205 first.',
  ),
  millturn: L(
    'Frézovacie vreteno sa nezapína so sústružníckym nožom.',
    'The milling spindle is not started with a turning tool.',
  ),
  unclamped: L('Obrobok nie je upnutý vo vybranom vretene.', 'The workpiece is not clamped in the selected spindle.'),
  both: L(
    'Obrobok je upnutý v oboch vretenách – otáčanie nie je dovolené.',
    'The workpiece is clamped in both spindles – rotation is not allowed.',
  ),
  spinclamp: L(
    'Skľučovadlo sa neovláda pri otáčajúcom sa vretene.',
    'The chuck is not operated with the spindle running.',
  ),
  grip: L(
    'Druhé vreteno nezachytilo obrobok – skontroluj polohu W.',
    'The second spindle did not grip the workpiece – check W.',
  ),
  drop: L(
    'Uvoľnenie by spôsobilo pád obrobku – najprv upni druhé vreteno.',
    'Releasing would drop the workpiece – clamp the second spindle first.',
  ),
  pull: L('Pohyb W pri upnutí v oboch vretenách – najprv M69.', 'W motion while clamped in both spindles – M69 first.'),
  wcrash: L('Kolízia druhého vretena s obrobkom.', 'Second spindle collided with the workpiece.'),
  syntax: L('Chyba v programe – oprav blok a načítaj program.', 'Program error – fix the block and load the program.'),
  estop: L('Núdzový STOP – uvoľni ho a daj RESET.', 'Emergency STOP – release it and press RESET.'),
});

const reportHtml = (m) => {
  const rows = m.feats
    .map(
      (f) =>
        `<tr><td>${L(f.sk, f.en)}</td><td>${f.nom.toFixed(3)}</td><td>${fmt(f.hi)} / ${fmt(f.lo)}</td><td>${f.act.toFixed(4)}</td><td>${fmt(f.dev, 4)}</td><td>${f.raAct.toFixed(2)}</td><td style="color:${f.ok ? '#137a2c' : '#c0181f'}">${f.ok ? 'OK' : L('MIMO', 'OUT')}</td></tr>`,
    )
    .join('');
  const extra = [
    [L('Dĺžka', 'Length'), `${m.len.toFixed(3)} mm`],
    m.keyway && [
      L('Drážka pre pero (šírka × rozmer pod drážkou)', 'Keyway (width × under key)'),
      `${m.keyway.width.toFixed(3)} × ${m.keyway.under.toFixed(3)} mm`,
    ],
    [
      L('Diery v prírube', 'Flange holes'),
      `${m.axial}${m.pcd ? ` × Ø${m.axialD.toFixed(2)} / Ø${m.pcd.toFixed(2)}` : ''}`,
    ],
    [L('Priečne diery', 'Cross holes'), String(m.cross.length)],
  ]
    .filter(Boolean)
    .map(([a, b]) => `<tr><td>${a}</td><td colspan="6">${b}</td></tr>`)
    .join('');
  return `<!doctype html><meta charset="utf-8"><title>INTEGREX</title><style>body{font:14px Arial;margin:24px}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px;text-align:right}td:first-child{text-align:left}</style><h2>MAZAK INTEGREX e-500H-S · ${L('Meranie obrobku', 'Workpiece measurement')}</h2><p>${L(MATERIAL.sk, MATERIAL.en)}</p><table><tr><th>${L('Znak', 'Characteristic')}</th><th>${L('Menovitá', 'Nominal')}</th><th>${L('Tolerancia', 'Tolerance')}</th><th>${L('Skutočná', 'Actual')}</th><th>${L('Odchýlka', 'Deviation')}</th><th>Ra µm</th><th></th></tr>${rows}${extra}</table><p>${L('Výučbová simulácia – nie je to protokol stroja.', 'Training simulation – not a machine report.')}</p>`;
};

function IntegrexSimulator({ onBack, params }) {
  const mountRef = useRef(null),
    layerRef = useRef(null),
    tipRef = useRef(null);
  const init = {
    power: false,
    door: true,
    estop: false,
    prog: 'hriadel',
    text: PROGRAMS()[0].text(),
    ts: 20,
    ovr: 100,
    manual: false,
  };
  const { ctl, ui, setUi, set, selected, selectPart, apiRef } = useMachine(init);
  const [hmi, setHmi] = useState(false);
  useEffect(() => {
    apiRef.current.openHmi = () => setHmi(true);
  }, [apiRef]);
  const [tele, setTele] = useTele({
    phase: 'idle',
    alarm: null,
    pos: { x: 350, y: 0, z: 1200, b: 90, w: 2800 },
    c: [0, 0],
    rpm: [0, 0],
    mill: 0,
    load: [0, 0],
    tool: null,
    block: '',
    blockNo: -1,
    progress: 0,
    time: 0,
    tools: [],
    meas: null,
    progErr: [],
    holder: 0,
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
      colors: [0xf2f3f1, 0xdfe2e3, 0x2a2c2f],
      mats: {
        white: [0xf3f4f2, 0.45, 0.05],
        whiteGrey: [0xdcdfe1, 0.5, 0.1],
        darkGrey: [0x3a3d41, 0.55, 0.3],
        plinth: [0x232527, 0.7, 0.1],
        steelInt: [0xb7bcc0, 0.35, 0.75],
        chuck: [0xc6cbcf, 0.28, 0.85],
        jaw: [0x9ea4a9, 0.35, 0.8],
        ramGrey: [0x8e9499, 0.42, 0.55],
        panelBody: [0x1b1d20, 0.5, 0.25],
        orangeTrim: [0xe8501b, 0.45, 0.1],
        blueKey: [0x2f6fd0, 0.45, 0.05],
        keyGrey: [0x4a4e53, 0.55, 0.2],
        coolTube: [0x2f6fd0, 0.4, 0.2],
        carbide: [0x6f757b, 0.3, 0.85],
        sigRed: [0x6a1410, 0.4, 0.05],
        sigYellow: [0x7a6510, 0.4, 0.05],
        sigGreen: [0x14501f, 0.4, 0.05],
        lampLight: new THREE.MeshBasicMaterial({ color: 0xf4f8ff, toneMapped: false }),
        glass: new THREE.MeshStandardMaterial({
          color: 0x9fb4c4,
          transparent: true,
          opacity: 0.28,
          roughness: 0.05,
          metalness: 0.1,
          depthWrite: false,
        }),
        steelPart: [0xbfc4c8, 0.3, 0.85],
      },
      name: 'MAZAK INTEGREX e-500H-S',
      sound: 'turnmill',
      debugKey: '__integrex',
      orbitOptions: { maxDistance: 160, maxTargetY: 30 },
      stageOptions: { far: 700, floorSize: 500, gridSize: 300, fogNear: 160, fogFar: 460 },
      build: (x) => buildIntegrexScene(x),
    });
  }, []);
  const parts = integrexParts();
  const act = (k, v) => apiRef.current.act?.[k]?.(v);
  const alarms = ALARMS();
  const running = tele.phase === 'run';
  const statusMsg = tele.msg
    ? tele.msg
    : tele.alarm
      ? { kind: 'danger', text: alarms[tele.alarm] || tele.alarm }
      : !ui.power
        ? {
            kind: 'warn',
            text: L('Stroj je vypnutý – zapni hlavný vypínač.', 'The machine is off – switch on the main switch.'),
          }
        : running
          ? { kind: 'run', text: `${L('Automatický chod', 'Automatic run')} – ${Math.round(tele.progress * 100)} %` }
          : tele.phase === 'hold'
            ? { kind: 'warn', text: L('FEED HOLD – pokračuj CYCLE START.', 'FEED HOLD – continue with CYCLE START.') }
            : tele.phase === 'stop'
              ? {
                  kind: 'warn',
                  text: L('Programový stop M0 – pokračuj CYCLE START.', 'Program stop M0 – continue with CYCLE START.'),
                }
              : tele.phase === 'done'
                ? {
                    kind: 'run',
                    text: L(
                      'Program dokončený (M30) – odmeraj obrobok.',
                      'Program finished (M30) – measure the workpiece.',
                    ),
                  }
                : ui.door
                  ? {
                      kind: 'warn',
                      text: L('Zatvor dvere a stlač CYCLE START.', 'Close the doors and press CYCLE START.'),
                    }
                  : { kind: 'idle', text: L('Pripravené – stlač CYCLE START.', 'Ready – press CYCLE START.') };
  const chips = [
    { color: ui.power ? '#3ee06c' : '#8b8f89', text: ui.power ? 'SmoothAi' : L('vypnuté', 'off') },
    {
      color: ui.door ? '#ff8a1f' : '#7fb6ff',
      text: ui.door ? L('dvere otvorené', 'doors open') : L('dvere zatvorené', 'doors closed'),
    },
    { color: '#e8501b', text: tele.tool ? `T${String(tele.tool.t).padStart(2, '0')}` : 'T--' },
  ];
  const meas = tele.meas;
  const progs = PROGRAMS();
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
            SmoothAi
          </button>
        }
        tips={[
          L(
            'Hlavný vypínač je na ľavom kryte, ovládací panel SmoothAi stojí pred pravými dverami; rukoväťou krídla sa dvere otvárajú a zatvárajú.',
            'The main switch is on the left cover, the SmoothAi control panel stands in front of the right doors; the leaf handle opens and closes the doors.',
          ),
        ]}
      />
      {hmi && <IntegrexHmi apiRef={apiRef} ui={ui} tele={tele} set={set} onClose={() => setHmi(false)} />}
      <aside className="panel">
        <fieldset className="machine-settings" disabled={ui.unclamped}>
          <PanelHeader
            ui={ui}
            set={set}
            kicker={L('Simulátor · multifunkčné obrábanie', 'Simulator · multi-tasking machining')}
            title={L('Sústružnícko-frézovacie centrum', 'Multi-tasking turn-mill centre')}
            sub={L(
              'Predloha: MAZAK INTEGREX e-500H-S 3000U – max. Ø obrábania 820 mm, dĺžka 3 048 mm, os Y 500 mm, vretená 3 300 min⁻¹ / 30 kW, frézovacie vreteno 10 000 min⁻¹ / 37 kW, os B 240°, 40 nástrojov, MAZATROL SmoothAi. Program je zjednodušený EIA/ISO kód; rezné sily, opotrebenie a priehyb sú výučbové. Mierka 1 : 100 mm.',
              'Modelled after the MAZAK INTEGREX e-500H-S 3000U – max. machining Ø 820 mm, length 3,048 mm, Y axis 500 mm, spindles 3,300 min⁻¹ / 30 kW, milling spindle 10,000 min⁻¹ / 37 kW, B axis 240°, 40 tools, MAZATROL SmoothAi. The program is simplified EIA/ISO code; cutting forces, wear and deflection are for training. Scale 1 : 100 mm.',
            )}
            rows={[
              ['X', `${(tele.pos.x * 2).toFixed(3)}`],
              ['Z', `${tele.pos.z.toFixed(3)}`],
              ['W', `${tele.pos.w.toFixed(1)}`],
            ]}
            foot={[
              `S1 ${Math.round(tele.rpm[0])} · S2 ${Math.round(tele.rpm[1])} · M ${Math.round(tele.mill)} min⁻¹`,
              `B ${tele.pos.b.toFixed(1)}°`,
            ]}
            status={statusMsg}
          />
          <CrashDemo
            onRun={() => act('crashDemo')}
            disabled={running}
            hit={ui.prog === 'kolizia' && CRASHES.includes(tele.alarm)}
            happens={L(
              'Program O3000 vŕta diery v prírube hotového hriadeľa. Vrták T08 je v krátkom držiaku, takže sa k prírube dostane len tak, že hlava príde až k čelu hriadeľa.',
              'Program O3000 drills holes in the flange of a finished shaft. Drill T08 sits in a short holder, so it can reach the flange only if the head comes right up to the end face of the shaft.',
            )}
            cause={L(
              'Vrták s držiakom má vyloženie 230 mm, čap pred prírubou je dlhý 360 mm – držiak a hlava už nemajú kam ísť.',
              'The drill with its holder reaches 230 mm, the journal in front of the flange is 360 mm long – the holder and head have nowhere to go.',
            )}
            prevent={L(
              'V programe prepíš T08 na T07 (predĺžený štíhly držiak, vyloženie 500 mm) a pred spustením porovnaj vyloženie nástroja s hĺbkou, do ktorej má dosiahnuť. O1000 ho už používa.',
              'Change T08 to T07 in the program (extended slim holder, 500 mm reach) and compare the tool reach with the required depth before starting. O1000 already uses it.',
            )}
          />
          <TaskSection
            machine="integrex"
            tasks={ITX_TASKS}
            apiRef={apiRef}
            params={params}
            status={statusMsg}
            onSetup={() => apiRef.current.newBlank?.()}
            safety={{ ui, set, runKey: 'running', items: ITX_SAFETY() }}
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
                {ui.power ? L('Vypnúť', 'Power off') : L('Zapnúť', 'Power on')}
              </button>
              <button
                type="button"
                className={`btn ${ui.door ? 'on' : ''}`}
                aria-pressed={ui.door}
                onClick={() => act('door')}
              >
                {ui.door ? L('Zatvoriť dvere', 'Close doors') : L('Otvoriť dvere', 'Open doors')}
              </button>
              <button type="button" className="btn" onClick={() => act('newBlank')}>
                {L('Nový polotovar', 'New blank')}
              </button>
              <RunDock>
                <div className="cnc-run">
                  <button type="button" className="btn-run start" onClick={() => act('start')}>
                    ▶ CYCLE START
                  </button>
                  <button type="button" className="btn" onClick={() => act('hold')}>
                    FEED HOLD
                  </button>
                  <button type="button" className="btn" onClick={() => act('reset')}>
                    RESET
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
                {L('Otvoriť SmoothAi', 'Open SmoothAi')}
              </button>
            </div>
            <Slider
              id="iovr"
              label={L('Override posuvu', 'Feed override')}
              unit="%"
              min={10}
              max={150}
              step={10}
              value={ui.ovr}
              digits={0}
              onChange={(v) => set('ovr', v)}
            />
            <SegRow
              label={L('Zrýchlenie simulácie', 'Simulation speed')}
              value={ui.ts}
              options={[1, 5, 20, 60, 120].map((v) => [v, `${v}×`])}
              onChange={(v) => set('ts', v)}
            />
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Program (EIA/ISO)', 'Program (EIA/ISO)')}</h2>
              <SectionInfo title={L('Kódy programu', 'Program codes')}>
                <p>
                  {L(
                    'G0/G1 X(priemer) Y Z B W F · G94 mm/min, G95 mm/ot · G96 S konštantná rezná rýchlosť, G50 S obmedzenie otáčok · M901/M902 hlavné/druhé vreteno (G54/G55, v druhom vretene je Z zrkadlové) · M3/M5 vreteno obrobku · M200 režim osi C, M202 sústruženie · M203/M205 frézovacie vreteno · T.. M6 výmena nástroja · G83 čelné a G87 radiálne vŕtanie (R, Q, F), G80 · M68/M69 a M168/M169 upnutie/uvoľnenie SP1/SP2 · M8/M9 chladenie · M0 stop · M30 koniec.',
                    'G0/G1 X(diameter) Y Z B W F · G94 mm/min, G95 mm/rev · G96 S constant cutting speed, G50 S speed limit · M901/M902 main/second spindle (G54/G55, Z is mirrored in the second spindle) · M3/M5 workpiece spindle · M200 C-axis mode, M202 turning · M203/M205 milling spindle · T.. M6 tool change · G83 face and G87 radial drilling (R, Q, F), G80 · M68/M69 and M168/M169 clamp/unclamp SP1/SP2 · M8/M9 coolant · M0 stop · M30 end.',
                  )}
                </p>
              </SectionInfo>
            </div>
            <SegRow
              label={L('Program', 'Program')}
              value={ui.prog}
              options={progs.map((p) => [p.id, L(p.sk, p.en)])}
              onChange={(v) => act('prog', v)}
            />
            <textarea
              className="w-full mt-2"
              rows={9}
              spellCheck={false}
              aria-label={L('Text programu', 'Program text')}
              value={ui.text}
              disabled={running}
              onChange={(e) => set('text', e.target.value)}
              style={{
                fontFamily: 'monospace',
                fontSize: 12,
                background: '#0f1317',
                color: '#d7f2ff',
                border: '1px solid #2c343c',
                borderRadius: 6,
                padding: 6,
              }}
            />
            <div className="grid grid-cols-2 gap-2 mt-2">
              <button type="button" className="btn" disabled={running} onClick={() => act('loadProg')}>
                {L('Načítať do riadenia', 'Load into control')}
              </button>
              <button type="button" className="btn" disabled={running} onClick={() => act('prog', ui.prog)}>
                {L('Pôvodný program', 'Original program')}
              </button>
            </div>
            <p className="text-xs muted mt-2" aria-live="polite">
              {tele.progErr.length
                ? tele.progErr.map((e) => `${e.line + 1}: ${L(e.sk, e.en)}`).join(' · ')
                : tele.blockNo >= 0
                  ? `${L('Blok', 'Block')} ${tele.blockNo + 1}: ${tele.block}`
                  : L('Program načítaný v riadení.', 'Program loaded in the control.')}
            </p>
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Korekcie nástrojov', 'Tool offsets')}</h2>
              <SectionInfo title={L('Korekcia opotrebenia', 'Wear offset')}>
                <p>
                  {L(
                    'Korekcia X je v priemere: ak čap meria o 0,03 mm viac, zadaj X −0,030. Korekcia Z posúva čelo. Platí od ďalšieho rezu nástrojom.',
                    'The X offset is on diameter: if a journal measures 0.03 mm oversize, enter X −0.030. The Z offset shifts the face. It applies from the next cut with the tool.',
                  )}
                </p>
              </SectionInfo>
            </div>
            <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr className="muted">
                  <th className="text-left">T</th>
                  <th className="text-left">{L('Nástroj', 'Tool')}</th>
                  <th>X</th>
                  <th>Z</th>
                </tr>
              </thead>
              <tbody>
                {tele.tools.map((t) => (
                  <tr key={t.t}>
                    <td>T{String(t.t).padStart(2, '0')}</td>
                    <td>{L(t.sk, t.en)}</td>
                    <td>
                      <input
                        type="number"
                        step="0.001"
                        aria-label={`T${t.t} X`}
                        value={t.wx}
                        disabled={running}
                        onChange={(e) => act('wear', [t.t, 'wx', +e.target.value || 0])}
                        style={{ width: 70 }}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="0.001"
                        aria-label={`T${t.t} Z`}
                        value={t.wz}
                        disabled={running}
                        onChange={(e) => act('wear', [t.t, 'wz', +e.target.value || 0])}
                        style={{ width: 70 }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="sec">
            <h2 className="sec-title mb-2">{L('Meranie obrobku', 'Workpiece measurement')}</h2>
            {meas ? (
              <>
                <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
                  <thead>
                    <tr className="muted">
                      <th className="text-left">{L('Znak', 'Characteristic')}</th>
                      <th className="text-right">{L('Skutočná', 'Actual')}</th>
                      <th className="text-right">{L('Odchýlka', 'Deviation')}</th>
                      <th className="text-right">Ra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {meas.feats.map((f) => (
                      <tr key={f.id} style={{ color: f.ok ? 'var(--text)' : '#ff6b5e' }}>
                        <td>
                          {f.ok ? '✓ ' : '✗ '}
                          {L(f.sk, f.en)}
                        </td>
                        <td className="text-right">{f.act.toFixed(3)}</td>
                        <td className="text-right">{fmt(f.dev)}</td>
                        <td className="text-right">{f.raAct >= 25 ? '–' : f.raAct.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs muted mt-2">
                  {L('Dĺžka', 'Length')} {meas.len.toFixed(3)} mm
                  {meas.keyway
                    ? ` · ${L('drážka', 'keyway')} ${meas.keyway.width.toFixed(3)} × ${meas.keyway.under.toFixed(3)}`
                    : ''}
                  {` · ${L('diery', 'holes')} ${meas.axial} + ${meas.cross.length}`}
                </p>
                <button
                  type="button"
                  className="btn w-full mt-2"
                  onClick={() => downloadText(reportHtml(meas), 'meranie-integrex.html', 'text/html')}
                >
                  {L('Stiahnuť protokol (HTML)', 'Download report (HTML)')}
                </button>
              </>
            ) : (
              <p className="text-sm muted">
                {L('Meria sa pri stojacom stroji.', 'Measured when the machine is stopped.')}
              </p>
            )}
          </div>
          <ExportSection machine="integrex" apiRef={apiRef} canSave={false} canStl={false} />
          <ViewSection
            apiRef={apiRef}
            views={[
              ['celok', L('Celok', 'Overview')],
              ['obsluha', L('Miesto obsluhy', 'Operator')],
              ['priestor', L('Pracovný priestor', 'Work area')],
              ['hlava', L('Nástroj', 'Tool')],
              ['sp2', L('Druhé vreteno', 'Second spindle')],
              ['panel', L('Ovládací panel', 'Control panel')],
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

// ---------- MAZATROL SmoothAi na celú obrazovku: displej (na výšku) a replika tlačidiel ----------
function IntegrexHmi({ apiRef, ui, tele, set, onClose }) {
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
      if (now - last < 80) return;
      last = now;
      const src = apiRef.current.getHmiCanvas?.(),
        cv = canvasRef.current;
      if (src && cv) cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', key, true);
      document.body.style.overflow = overflow;
    };
  }, []);
  const act = (k, v) => apiRef.current.act?.[k]?.(v);
  const message = ui.estop
    ? L('Núdzový STOP', 'Emergency STOP')
    : tele.alarm
      ? L('Alarm – RESET', 'Alarm – RESET')
      : { idle: 'READY', run: 'AUTO', hold: 'FEED HOLD', stop: 'M0', done: 'M30' }[tele.phase] || '';
  const t2 = tele.tools.find((t) => t.t === 2);
  return createPortal(
    <div
      className="hmi-fullscreen itx-hmi"
      role="dialog"
      aria-modal="true"
      aria-labelledby="itx-hmi-title"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="hmi-full-toolbar">
        <strong id="itx-hmi-title">
          MAZAK INTEGREX e-500H-S <span>MAZATROL SmoothAi</span>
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
      <section className="itx-screen" aria-label={L('Displej SmoothAi', 'SmoothAi display')}>
        <div className="itx-bezel">
          <canvas
            ref={canvasRef}
            width="600"
            height="800"
            {...touch}
            aria-label={L('Dotykový displej SmoothAi', 'SmoothAi touch screen')}
          />
          <b>
            MAZATROL <i>SmoothAi</i>
          </b>
        </div>
      </section>
      <section className="itx-console" aria-label={L('Ovládacie tlačidlá', 'Control keys')}>
        <div className="itx-lcd" aria-live="polite">
          X {(tele.pos.x * 2).toFixed(3)} · Z {tele.pos.z.toFixed(3)} · B {tele.pos.b.toFixed(1)}
        </div>
        <div className="itx-keys">
          <button type="button" className="itx-key go" onClick={() => act('start')}>
            CYCLE START
          </button>
          <button type="button" className="itx-key hold" onClick={() => act('hold')}>
            FEED HOLD
          </button>
          <button type="button" className="itx-key" onClick={() => act('reset')}>
            RESET
          </button>
          <button
            type="button"
            className={`itx-key ${ui.door ? 'on' : ''}`}
            aria-pressed={ui.door}
            onClick={() => act('door')}
          >
            {ui.door ? L('ZATVORIŤ DVERE', 'CLOSE DOOR') : L('OTVORIŤ DVERE', 'OPEN DOOR')}
          </button>
          <button type="button" className="itx-key" onClick={() => act('newBlank')}>
            {L('POLOTOVAR', 'BLANK')}
          </button>
          <button
            type="button"
            className={`itx-key ${ui.power ? 'on' : ''}`}
            aria-pressed={ui.power}
            onClick={() => act('power')}
          >
            POWER
          </button>
        </div>
        <label className="itx-ovr">
          FEED {ui.ovr} %
          <input
            type="range"
            min="10"
            max="150"
            step="10"
            value={ui.ovr}
            onChange={(e) => set('ovr', +e.target.value)}
          />
        </label>
        <div className="itx-wear">
          <span>T02 X {t2 ? t2.wx.toFixed(3) : '–'}</span>
          <button
            type="button"
            className="itx-key"
            disabled={tele.phase === 'run'}
            onClick={() => act('wear', [2, 'wx', +((t2?.wx || 0) - 0.005).toFixed(3)])}
          >
            −0,005
          </button>
          <button
            type="button"
            className="itx-key"
            disabled={tele.phase === 'run'}
            onClick={() => act('wear', [2, 'wx', +((t2?.wx || 0) + 0.005).toFixed(3)])}
          >
            +0,005
          </button>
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

// ---------- obrazovka SmoothAi (plátno 600 × 800) ----------
function drawSmoothAi(g, W, H, d) {
  g.fillStyle = '#121418';
  g.fillRect(0, 0, W, H);
  // hlavička
  g.fillStyle = '#1d2026';
  g.fillRect(0, 0, W, 50);
  g.fillStyle = '#f2f2f2';
  g.font = 'bold 19px Arial';
  g.fillText('MAZATROL', 14, 32);
  g.fillStyle = MAZAK_ORANGE;
  g.font = 'italic bold 19px Arial';
  g.fillText('SmoothAi', 122, 32);
  g.fillStyle = '#9aa3ad';
  g.font = '13px Arial';
  g.fillText(`${d.prog} · ${d.mode}`, 230, 31);
  g.fillStyle = d.alarm ? '#d23a31' : d.phase === 'run' ? '#2e9b4a' : '#5a6470';
  g.fillRect(W - 132, 11, 120, 28);
  g.fillStyle = '#fff';
  g.font = 'bold 14px Arial';
  g.textAlign = 'center';
  g.fillText(d.alarm ? 'ALARM' : d.status, W - 72, 30);
  g.textAlign = 'left';
  // polohy
  g.fillStyle = '#1a1d22';
  g.fillRect(10, 60, W - 20, 196);
  const ax = [
    ['X', d.pos.x * 2, 3],
    ['Y', d.pos.y, 3],
    ['Z', d.pos.zp, 3],
    ['B', d.pos.b, 3],
    ['C', d.c, 3],
    ['W', d.pos.w, 3],
  ];
  ax.forEach(([k, v, n], i) => {
    const x = 24 + (i % 2) * 290,
      y = 98 + Math.floor(i / 2) * 58;
    g.fillStyle = MAZAK_ORANGE;
    g.font = 'bold 22px Arial';
    g.fillText(k, x, y);
    g.fillStyle = '#f4f6f8';
    g.font = 'bold 28px monospace';
    g.textAlign = 'right';
    g.fillText(v.toFixed(n), x + 250, y);
    g.textAlign = 'left';
  });
  g.fillStyle = '#7d8792';
  g.font = '12px Arial';
  g.fillText(d.tx.posNote, 24, 248);
  // vretená a zaťaženie
  const bar = (y, label, rpm, load) => {
    g.fillStyle = '#c9d0d7';
    g.font = 'bold 14px Arial';
    g.fillText(label, 20, y);
    g.font = '14px monospace';
    g.fillText(`${Math.round(rpm)} min-1`, 120, y);
    g.fillStyle = '#2a2f36';
    g.fillRect(260, y - 13, 260, 14);
    g.fillStyle = load > 0.9 ? '#d23a31' : load > 0.6 ? '#e3a21a' : '#2fa34f';
    g.fillRect(260, y - 13, (260 * clamp(load, 0, 1.2)) / 1.2, 14);
    g.fillStyle = '#c9d0d7';
    g.fillText(`${Math.round(load * 100)} %`, 530, y);
  };
  bar(290, 'SP1', d.rpm[0], d.holder === 1 ? 0 : d.load[0]);
  bar(316, 'SP2', d.rpm[1], d.holder === 1 ? d.load[0] : 0);
  bar(342, 'MILL', d.mill, d.load[1]);
  g.fillStyle = '#c9d0d7';
  g.font = '14px Arial';
  g.fillText(d.toolLine, 20, 372);
  // program
  g.fillStyle = '#0d0f12';
  g.fillRect(10, 384, W - 20, 214);
  g.font = '14px monospace';
  d.lines.forEach((l, i) => {
    const y = 404 + i * 19;
    if (l.cur) {
      g.fillStyle = '#3a2a1f';
      g.fillRect(12, y - 14, W - 24, 19);
    }
    g.fillStyle = l.cur ? '#ffd2b8' : '#a9b6c2';
    g.fillText(`${String(l.n).padStart(4, ' ')}  ${l.t.slice(0, 58)}`, 18, y);
  });
  if (d.alarm) {
    g.fillStyle = '#d23a31';
    g.fillRect(10, 384, W - 20, 26);
    g.fillStyle = '#fff';
    g.font = 'bold 13px Arial';
    g.fillText(d.alarmText.slice(0, 74), 16, 402);
  }
  // bočný pohľad (digitálne dvojča): profil obrobku a nástroj
  g.fillStyle = '#16191e';
  g.fillRect(10, 606, W - 20, 120);
  // mierka podľa obrobku a nástroja (krátky čap aj dlhý hriadeľ), polomer v rovnakej mierke, najviac ±48 px
  const zEnd = Math.max(d.pos.z, ...d.profile.map(([zm]) => zm), d.holder === 1 ? d.pos.w : 0);
  const k = (W - 52) / clamp(zEnd + 120, 300, 3400),
    rMax = Math.max(1, d.pos.x, ...d.profile.map(([, r]) => r)),
    kr = Math.min(k, 48 / rMax),
    ox = 26,
    oy = 672;
  g.fillStyle = '#5b636c';
  g.fillRect(ox - 8, oy - 24, 8, 48); // SP1
  if (ox + d.pos.w * k < W - 18) g.fillRect(ox + d.pos.w * k, oy - 24, 8, 48); // SP2
  g.fillStyle = '#c3cad1';
  d.profile.forEach(([zm, r]) => g.fillRect(ox + zm * k, oy - r * kr, Math.max(1, k * 10), 2 * r * kr));
  g.fillStyle = MAZAK_ORANGE;
  g.beginPath();
  g.arc(ox + Math.min(d.pos.z * k, W - 40), oy - Math.min(d.pos.x * kr, 52), 4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#7d8792';
  g.font = '12px Arial';
  g.fillText(d.tx.twin, 18, 620);
  // dotykové tlačidlá
  d.widgets.forEach((w) => {
    g.fillStyle = w.on ? MAZAK_ORANGE : '#2a2f36';
    g.fillRect(w.x, w.y, w.w, w.h);
    g.fillStyle = '#fff';
    g.font = 'bold 13px Arial';
    g.textAlign = 'center';
    g.fillText(w.label, w.x + w.w / 2, w.y + w.h / 2 + 5);
    g.textAlign = 'left';
  });
}

// ---------- obrobok: valcové pole polomerov → sieť ----------
// Presné prvky (core/shaftModel.js); keď sa rozpracovaný tvar nedá zapísať prvkami, kreslí sa pole polomerov
// v riadkoch, kde sa profil mení.
function createStockView(parent, mat) {
  let mesh = null,
    part = null,
    rev = -1;
  const raw = (P) => {
    const j0 = Math.max(0, Math.round((P.faceA - P.blank.s0) / P.ds)),
      j1 = Math.min(P.ns - 1, Math.round((P.faceB - P.blank.s0) / P.ds)),
      rows = new Set([j0, j1]);
    for (let j = j0 + 1, last = j0; j <= j1; j++)
      if (Math.abs(P.rmax[j] - P.rmax[last]) > 0.05 || j - last >= 60) (rows.add(j - 1), rows.add(j), (last = j));
    for (const h of P.holes)
      if (h.radial) for (let x = -h.d; x <= h.d; x++) rows.add(Math.round((h.s + x - P.blank.s0) / P.ds));
    for (const h of P.slots)
      for (let x = h.s0 - h.d; x <= h.s1 + h.d; x += 2) rows.add(Math.round((x - P.blank.s0) / P.ds));
    const js = [...rows].filter((j) => j >= j0 && j <= j1).sort((a, b) => a - b),
      K = P.NT + 1,
      pos = [],
      idx = [];
    [js[0], ...js, js.at(-1)].forEach((j, q, all) => {
      const pad = !q || q === all.length - 1;
      for (let k = 0; k < K; k++) {
        const r = pad ? 0 : P.R[j * P.NT + (k % P.NT)] / 100,
          th = (k / P.NT) * Math.PI * 2,
          i = q * K + k;
        pos.push(-(P.blank.s0 + j * P.ds) / 100, r * Math.cos(th), r * Math.sin(th));
        if (q < all.length - 1 && k < P.NT) idx.push(i, i + K, i + 1, i + K, i + K + 1, i + 1);
      }
    });
    return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
  };
  const update = (P) => {
    if (P === part && P.rev === rev) return false;
    part = P;
    rev = P.rev;
    const F = shaftFeatures(P),
      g = F ? shaftMesh(F, P.faceA) : raw(P);
    if (!mesh) {
      mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.noMerge = true;
      mesh.frustumCulled = false;
      parent.add(mesh);
    }
    mesh.geometry.dispose();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(g.pos, 3));
    geo.setIndex(new THREE.BufferAttribute(g.idx, 1));
    if (g.nor) geo.setAttribute('normal', new THREE.BufferAttribute(g.nor, 3));
    else geo.computeVertexNormals();
    geo.computeBoundingSphere();
    mesh.geometry = geo;
    return true;
  };
  // presný STEP; null = tvar sa nedá zapísať prvkami a vyvezie sa sieť
  const step = () => {
    const F = part && shaftFeatures(part),
      model = F && shaftBrep(F);
    return model ? exportExactStep(model, { description: 'Machined steel shaft' }) : null;
  };
  return { update, step, mesh: () => mesh };
}

function buildIntegrexScene(x) {
  const { kit, det, M, grp, v3, c, st, ctrl, push, say, anchors, views, apiRef } = x;
  const model = buildIntegrex({ kit, det, M, grp });
  const cnc = createIntegrex();
  const progById = (id) => PROGRAMS().find((p) => p.id === id) || PROGRAMS()[0];
  cnc.load({ id: c.prog, text: c.text });
  cnc.S.ovr = 1;
  Object.assign(st, { doorU: c.door ? 1 : 0, rot: [0, 0], toolRot: 0, lastTool: null, chipT: 0, scrT: 0, meshT: 0 });
  const partMat = new THREE.MeshStandardMaterial({ color: 0xbfc4c8, roughness: 0.3, metalness: 0.85 });
  const stock = createStockView(model.partG, partMat);
  // triesky
  const chips = createParticles(
    x.scene,
    new THREE.BoxGeometry(0.05, 0.012, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.4, metalness: 0.7 }),
    260,
    false,
  );
  const beacon = createBeacon({ red: model.lamps[0], yellow: model.lamps[1], green: model.lamps[2] });
  const crash = createCrash(x.scene, { scale: 1.3 });
  const running = () => cnc.S.phase === 'run';
  const toolLen = () => (IM.NOSE + (cnc.S.tool?.len || 150)) / 100;
  // displej SmoothAi
  const scr = (() => {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    cv.width = 600;
    cv.height = 800;
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    model.display.material.map = tx;
    model.display.material.color.set(0xffffff);
    model.display.material.needsUpdate = true;
    return { cv, tx };
  })();
  apiRef.current.getHmiCanvas = () => scr?.cv || null;

  const act = {
    power: () => {
      if (running()) return say(L('Najprv zastav chod programu.', 'Stop the program run first.'));
      push('power', !c.power);
      cnc.S.power = c.power;
      if (!c.power) cnc.reset();
    },
    door: () => {
      push('door', !c.door);
      cnc.setDoor(c.door);
    },
    estop: () => {
      push('estop', !c.estop);
      if (c.estop) {
        cnc.hold();
        cnc.alarm('estop');
      }
    },
    start: () => {
      if (!c.power) return say(L('Najprv zapni hlavný vypínač.', 'Switch on the main switch first.'));
      if (c.estop) return cnc.alarm('estop');
      if (cnc.S.phase === 'done' || cnc.S.phase === 'idle') {
        if (cnc.S.prog?.text !== c.text) cnc.load({ id: c.prog, text: c.text });
      }
      const r = cnc.run();
      if (r === 'part') say(L('Vlož polotovar.', 'Load a blank.'));
    },
    hold: () => cnc.hold(),
    reset: () => {
      if (c.estop) push('estop', false);
      cnc.reset();
    },
    newBlank: () => {
      if (running()) return say(L('Počas chodu sa polotovar nemení.', 'The blank is not changed during a run.'));
      if (!c.door)
        return say(L('Otvor dvere – polotovar sa vkladá žeriavom.', 'Open the doors – the blank is loaded by crane.'));
      cnc.newPart(progById(c.prog).blank);
      say(
        L(
          `Upnutý nový polotovar: ${BLANKS[progById(c.prog).blank].sk}`,
          `New blank clamped: ${BLANKS[progById(c.prog).blank].en}`,
        ),
        'info',
      );
    },
    prog: (id) => {
      if (running()) return;
      const p = progById(id);
      const text = p.text();
      push('prog', p.id);
      push('text', text);
      c.text = text;
      cnc.load({ id: p.id, text });
      if (cnc.S.part?.kind !== p.blank && cnc.S.phase !== 'run') {
        cnc.newPart(p.blank);
      }
    },
    // ukážka kolízie: pripraví stroj, upne predsústružený hriadeľ a spustí O3000
    crashDemo: () => {
      if (running()) return;
      if (c.estop) act.reset();
      cnc.reset();
      push('power', true);
      cnc.S.power = true;
      push('door', false);
      cnc.setDoor(false);
      act.prog('kolizia');
      cnc.newPart(progById('kolizia').blank);
      push('ts', 1);
      st.demoView = true;
      apiRef.current.view?.('priestor');
      act.start();
    },
    loadProg: () => {
      if (running()) return;
      const errs = cnc.load({ id: c.prog, text: c.text });
      say(
        errs.length
          ? L(`Program má ${errs.length} chybných blokov.`, `The program has ${errs.length} faulty blocks.`)
          : L('Program načítaný.', 'Program loaded.'),
        errs.length ? 'warn' : 'info',
      );
    },
    wear: ([t, k, v]) => {
      if (running()) return;
      const T = cnc.S.tools.find((q) => q.t === t);
      if (T) T[k] = clamp(v, -1, 1);
    },
  };
  apiRef.current.act = act;
  apiRef.current.toggleRun = () => (running() ? act.hold() : act.start());
  apiRef.current.newBlank = () => {
    if (!running()) cnc.newPart(progById(c.prog).blank);
  };

  // ---------- dotyková obrazovka ----------
  const widgets = () => {
    const W = [],
      b = (i, label, fn, on) => W.push({ x: 10 + i * 98, y: 740, w: 92, h: 48, label, fn, on });
    b(0, 'START', act.start, running());
    b(1, 'HOLD', act.hold, cnc.S.phase === 'hold');
    b(2, 'RESET', act.reset, false);
    b(3, L('DVERE', 'DOOR'), act.door, c.door);
    b(4, 'T02 X−', () => act.wear([2, 'wx', +(cnc.S.tools[1].wx - 0.005).toFixed(3)]), false);
    b(5, 'T02 X+', () => act.wear([2, 'wx', +(cnc.S.tools[1].wx + 0.005).toFixed(3)]), false);
    return W;
  };
  let lastW = [];
  const progLines = () => {
    const P = cnc.S.prog;
    if (!P) return [];
    const lines = P.text.split('\n');
    const cur = P.blocks[cnc.S.block]?.line ?? -1;
    const from = clamp(cur - 4, 0, Math.max(0, lines.length - 10));
    return lines.slice(from, from + 10).map((t, i) => ({ n: from + i + 1, t, cur: from + i === cur }));
  };
  const drawScreen = () => {
    if (!scr) return;
    const g = scr.cv.getContext('2d');
    if (!c.power) {
      lastW = [];
      g.fillStyle = '#05070a';
      g.fillRect(0, 0, 600, 800);
      g.fillStyle = '#3a4048';
      g.font = '20px Arial';
      g.fillText(L('Riadenie vypnuté', 'Control off'), 210, 400);
    } else {
      lastW = widgets();
      const S = cnc.S,
        P = S.part;
      const zp = P ? (S.sel === 1 ? P.z0 - P.blank.len - S.pos.z : S.pos.z - P.z0) : S.pos.z;
      const profile = [];
      if (P) for (let j = 0; j < P.ns; j += 50) profile.push([P.z0 - cnc.sOfCol(j), P.rmax[j]]);
      const T = S.tool;
      drawSmoothAi(g, 600, 800, {
        prog: S.prog ? `O${{ cap: 2000, kolizia: 3000 }[S.prog.id] || 1000}` : '----',
        mode: S.sel ? 'SP2 G55' : 'SP1 G54',
        phase: S.phase,
        status: { idle: 'READY', run: 'AUTO RUN', hold: 'FEED HOLD', stop: 'M0 STOP', done: 'M30' }[S.phase],
        alarm: S.alarm,
        alarmText: S.alarm ? ALARMS()[S.alarm] || S.alarm : '',
        pos: { ...S.pos, zp },
        c: S.sp[S.holder === 1 ? 1 : 0].c,
        rpm: [S.sp[0].rpm, S.sp[1].rpm],
        mill: S.mill.rpm,
        load: [S.load.sp, S.load.mill],
        holder: S.holder,
        toolLine: T
          ? `T${String(T.t).padStart(2, '0')} ${L(T.sk, T.en)} · X ${T.wx.toFixed(3)} Z ${T.wz.toFixed(3)}`
          : L('bez nástroja', 'no tool'),
        lines: progLines(),
        profile,
        tx: {
          posNote: L('X v priemere · Z v súradniciach obrobku', 'X on diameter · Z in workpiece coordinates'),
          twin: L('Digitálne dvojča – profil obrobku a nástroj', 'Digital twin – workpiece profile and tool'),
        },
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
  // živý pohľad do pracovného priestoru (Priestor / Split)
  const tipV = new THREE.Vector3();
  const tipWorld = () => tipV.set(...m2w(cnc.S.pos.z, cnc.S.pos.x, cnc.S.pos.y));
  apiRef.current.mountWorkArea = workAreaFeed({
    scene: x.scene,
    camera: x.camera,
    renderer: x.renderer,
    fov: 62,
    view: () => {
      const t = tipWorld();
      return [
        [t.x + 3.6, IM.AX + 4.2, 6.4],
        [t.x, IM.AX + 0.4, 0],
      ];
    },
  });

  // ---------- ovládače v scéne ----------
  const btn = (o, label, hint, action, read) => ctrl.reg({ type: 'button', label, hint, action, read }, o);
  btn(
    model.mainSw,
    LL('Hlavný vypínač', 'Main switch'),
    LL('Zapne alebo vypne stroj a riadenie.', 'Switches the machine and the control on or off.'),
    act.power,
    () => (c.power ? 'I' : '0'),
  );
  btn(
    model.keys.start,
    LL('CYCLE START', 'CYCLE START'),
    LL('Spustí alebo obnoví program.', 'Starts or resumes the program.'),
    act.start,
  );
  btn(
    model.keys.hold,
    LL('FEED HOLD', 'FEED HOLD'),
    LL('Zastaví posuvy – pokračuje sa CYCLE START.', 'Stops the feeds – continue with CYCLE START.'),
    act.hold,
  );
  btn(
    model.keys.reset,
    LL('RESET', 'RESET'),
    LL('Zruší alarm a vráti program na začiatok.', 'Clears the alarm and rewinds the program.'),
    act.reset,
  );
  btn(
    model.keys.door,
    LL('Dvere', 'Door'),
    LL('Otvorí alebo zatvorí posuvné dvere.', 'Opens or closes the sliding doors.'),
    act.door,
    () => (c.door ? L('otvorené', 'open') : L('zatvorené', 'closed')),
  );
  btn(
    model.estopG,
    LL('Núdzový STOP', 'Emergency STOP'),
    LL('Okamžite zastaví všetky osi a vretená.', 'Stops all axes and spindles immediately.'),
    act.estop,
  );
  btn(
    model.knob,
    LL('Override posuvu', 'Feed override'),
    LL('Mení override posuvu po 10 %.', 'Changes the feed override in 10 % steps.'),
    () => push('ovr', c.ovr >= 150 ? 10 : c.ovr + 10),
    () => `${c.ovr} %`,
  );
  [model.leaves[1][0], model.leaves[2][0]].forEach((g) =>
    btn(
      g,
      LL('Rukoväť dverí', 'Door handle'),
      LL('Otvorí alebo zatvorí dvere.', 'Opens or closes the doors.'),
      act.door,
      () => (c.door ? L('otvorené', 'open') : L('zatvorené', 'closed')),
    ),
  );
  x.dom?.addEventListener('dblclick', (e) => {
    const hit = ctrl.pickAt(e.clientX, e.clientY);
    if (hit?.object !== model.display) return;
    e.preventDefault();
    apiRef.current.openHmi?.();
  });

  // ---------- pohľady a popisy ----------
  Object.assign(anchors, {
    kryt: () => v3(-27, 22, IM.FRONT),
    dvere: () => v3(model.leaves[3][0].position.x, 20, IM.FRONT),
    sp1: () => v3(IM.X0 - 1, IM.AX + 2.4, 1),
    sp2: () => v3(model.sp2Car.position.x + 2, IM.AX + 3.6, 1),
    hlava: () =>
      tipWorld()
        .clone()
        .add(v3(0, 3.2, 0)),
    zasobnik: () => v3(20.7, 21, IM.FRONT),
    panel: () => v3(6.6, 17.5, IM.FRONT + 2.2),
    obrobok: () => v3(IM.X0 + (cnc.S.part ? cnc.S.part.z0 - 400 : 400) / 100, IM.AX + 1.2, 0.5),
  });
  Object.assign(views, {
    celok: () => [
      [16, 30, 66],
      [-3, 12, 0],
    ],
    obsluha: () => [
      [0, 17, 24],
      [-3, 12.5, 0],
    ],
    priestor: () => [[-7, 16.2, 6.8], [-11.5, 11.4, -1.5], true],
    hlava: () => {
      const t = tipWorld();
      return [[t.x + 3.4, t.y + 2.2, 6.2], [t.x, t.y, 0], true];
    },
    sp2: () => {
      const xs = model.sp2Car.position.x;
      return [[xs - 3.2, IM.AX + 3.6, 6.4], [xs, IM.AX + 0.5, 0], true];
    },
    panel: () => [[6.0, 15.5, 17.5], [6.6, 13.6, IM.FRONT + 2.0], true],
    zhora: () => [[-2, 70, 8], [-2, 10, 0], true],
  });
  // Pozrieť obrobok: pri stojacom stroji
  const inspect = {
    cnc,
    workObj: () => model.partG,
    exportStep: () => stock.step(),
    workSpot: () => v3(-2, 15, 16),
    canInspect: () =>
      running() || cnc.S.phase === 'hold'
        ? L(
            'Obrobok sa dá pozrieť, keď stroj stojí (RESET).',
            'The workpiece can be inspected when the machine is stopped (RESET).',
          )
        : !c.door
          ? L('Najprv otvor dvere.', 'Open the doors first.')
          : null,
  };

  // ---------- slučka ----------
  const jet = model.jet;
  const yAxis = new THREE.Vector3(0, 1, 0),
    jetDir = new THREE.Vector3(),
    jetFrom = new THREE.Vector3();
  const update = (dt, t) => {
    const S = cnc.S;
    S.power = c.power;
    S.ovr = c.ovr / 100;
    if (c.estop && running()) cnc.hold();
    if (S.door !== c.door) cnc.setDoor(c.door);
    cnc.advance(dt * c.ts);
    // dvere
    st.doorU = approach(st.doorU, c.door ? 1 : 0, dt * 0.6);
    model.setDoor(st.doorU);
    // hlava: poloha osi B a špičky
    const T = S.tool;
    if (T !== st.lastTool) {
      model.setTool(T);
      st.lastTool = T;
    }
    const Lw = toolLen(),
      b = rad(S.pos.b);
    const [tx, ty, tz] = m2w(S.pos.z, S.pos.x, S.pos.y);
    const px = tx + Lw * Math.cos(b),
      py = ty + Lw * Math.sin(b);
    model.colZ.position.x = px;
    model.ySlide.position.z = tz;
    model.ram.position.y = py;
    model.bHead.rotation.z = b - Math.PI / 2;
    if (S.mill.rpm) st.toolRot += (S.mill.rpm / 60) * Math.PI * 2 * dt * Math.min(c.ts, 1);
    model.toolMount.rotation.y = st.toolRot % (Math.PI * 2);
    // druhé vreteno a obrobok
    model.sp2Car.position.x = IM.X0 + S.pos.w / 100;
    model.sync(); // teleskopické kryty osi W a mech osi Y
    const P = S.part;
    for (let i = 0; i < 2; i++) {
      const sp = S.sp[i];
      if (sp.rpm) st.rot[i] += (sp.rpm / 60) * Math.PI * 2 * dt * Math.min(c.ts, 1) * (sp.dir || 1);
      else st.rot[i] = rad(sp.c);
    }
    model.chuck1.spin.rotation.x = st.rot[0];
    model.chuck2.spin.rotation.x = -st.rot[1];
    if (P) {
      model.partG.visible = true;
      model.partG.position.set(IM.X0 + P.z0 / 100, IM.AX, 0);
      model.partG.rotation.x = S.holder === 1 ? st.rot[1] : st.rot[0];
      const rA = P.rmax[clamp(Math.round((P.faceA + 35 - P.blank.s0) / P.ds), 0, P.ns - 1)];
      const rB = P.rmax[clamp(Math.round((P.faceB - 35 - P.blank.s0) / P.ds), 0, P.ns - 1)];
      model.chuck1.set(S.sp[0].clamped && S.holder !== 1 ? rB / 100 : rB / 100 + 0.25);
      model.chuck2.set(S.sp[1].clamped ? rA / 100 : 0.9);
      if (t - st.meshT > (running() ? 0.12 : 0.05)) {
        st.meshT = t;
        stock.update(P);
      }
    } else model.partG.visible = false;
    // chladenie: prúd z dýzy k špičke
    jet.visible = S.coolant && running() && !!T;
    if (jet.visible) {
      jetFrom.set(0.72, -2.75, 0.5);
      jetDir.set(0, -Lw, 0).sub(jetFrom);
      const len = jetDir.length();
      jet.position.copy(jetFrom).addScaledVector(jetDir, 0.5);
      jet.quaternion.setFromUnitVectors(yAxis, jetDir.normalize());
      jet.scale.set(1, len, 1);
    }
    // triesky
    if (S.cutting && running() && t - st.chipT > 0.03) {
      st.chipT = t;
      const p = tipWorld();
      for (let i = 0; i < 2; i++)
        chips.spawn(
          p,
          new THREE.Vector3((Math.random() - 0.3) * 3, Math.random() * 2.5, (Math.random() - 0.5) * 2.5),
          2.5,
          12,
          25,
        );
    }
    chips.update(dt, () => IM.OPY0 + 0.05);
    // signálny stĺpik a tlačidlá
    beacon.set(
      beaconState({
        power: c.power,
        alarm: !!S.alarm || c.estop,
        run: running(),
        wait: ['hold', 'stop'].includes(S.phase),
        done: S.phase === 'done',
      }),
      dt,
    );
    // náraz: iskry a značka v mieste dotyku
    if ((S.crash?.n || 0) !== (st.crashN || 0)) {
      st.crashN = S.crash?.n || 0;
      if (S.crash?.at) {
        crash.bang(v3(...m2w(...S.crash.at)));
        if (st.demoView) apiRef.current.view?.('hlava');
        st.demoView = false;
      } else crash.clear();
    }
    crash.update(dt);
    model.estop.position.z = c.estop ? -0.06 : 0;
    model.mainKnob.rotation.z = c.power ? -Math.PI / 2 : 0;
    if (scr && t - st.scrT > 0.25) {
      st.scrT = t;
      drawScreen();
    }
  };
  const measure = () => ({
    done: cnc.S.phase === 'done',
    alarm: cnc.S.alarm,
    doorAlarm: !!cnc.S.doorAlarm,
    part: measurePart(cnc.S),
    wear2: cnc.S.tools.find((q) => q.t === 2)?.wx ?? 0,
  });
  let measC = null,
    measK = '';
  const tele = () => {
    const S = cnc.S;
    const key = `${S.phase}|${S.part?.rev}|${S.alarm}`;
    if (S.phase !== 'run' && key !== measK) {
      measK = key;
      measC = S.part ? measurePart(S) : null;
    }
    if (S.phase === 'run') measC = null;
    const bl = S.prog?.blocks[S.block];
    return {
      phase: S.phase,
      alarm: S.alarm,
      pos: { ...S.pos },
      c: [S.sp[0].c, S.sp[1].c],
      rpm: [S.sp[0].rpm, S.sp[1].rpm],
      mill: S.mill.rpm,
      load: [S.load.sp, S.load.mill],
      tool: S.tool ? { t: S.tool.t } : null,
      block: bl ? bl.raw.trim() : '',
      blockNo: bl ? bl.line : -1,
      progress: cnc.progress(),
      time: S.time,
      tools: S.tools.map((q) => ({ t: q.t, sk: q.sk, en: q.en, wx: q.wx, wz: q.wz })),
      meas: measC,
      progErr: S.prog?.errors || [],
      holder: S.holder,
    };
  };
  return {
    update,
    ...inspect,
    tele,
    measure,
    sound: () => ({
      motor: c.power ? 0.2 + Math.min(0.6, (cnc.S.sp[0].rpm + cnc.S.sp[1].rpm) / 3000 + cnc.S.mill.rpm / 8000) : 0,
      cut: cnc.S.cutting && running() ? 0.35 + Math.min(0.5, cnc.S.load.sp + cnc.S.load.mill) : 0,
    }),
  };
}

export { IntegrexSimulator };
export default IntegrexSimulator;
