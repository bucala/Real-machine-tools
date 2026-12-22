import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { dressMachine } from './precision/cladding';
import * as THREE from 'three';
import { beaconState, createBeacon } from '../core/beacon';
import { createCrash } from '../core/crash';
import { CrashDemo } from '../ui/crashDemo';
import { L, LL } from '../core/i18n';
import { approach, clamp } from '../core/util';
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
import { AG, AGIE_BLUE, buildAgie } from './precision/agieModel';
import {
  BLANK,
  CUTF,
  DRAWING,
  PROGRAMS,
  WIRES,
  agieChecks,
  createCutF,
  cutRate,
  measurePart,
  techGap,
} from './precision/agieProcess';
import { downloadText } from '../core/download';

// =====================================================================
// DRÔTOVÁ ELEKTROERÓZIA Agie Charmilles CUT F 600 – rezanie strižníc mosadzným drôtom v deionizovanej vode,
// hlavný a dokončovacie rezy, kompenzácia drôtu, kužeľ U/V, automatické navliekanie, dotykové HMI na výšku
// =====================================================================
const fmt = (v, d = 3) => (v >= 0 ? '+' : '') + v.toFixed(d);

const agieParts = () =>
  mkParts([
    [
      'kryt',
      'Kapotáž a sokel',
      'Enclosure and base',
      'Biela predná časť so štítkom a oknami',
      'White front with nameplate and windows',
      'Čierny korpus so zaoblenými hranami a biela predná časť: dva biele stĺpy, čierny pás so štítkom, nad dverami pracovný priestor zhora otvorený pre žeriav, po bokoch pevne zasklený tmavým perforovaným presklením s modrým lemom, a nad ním biela hlava – most od zadnej skrine – so zaskleným oknom, za ktorým je pohon drôtu, a so žltým znakom; na pravom stĺpe sú dva manometre. Biely sokel s nízkym tmavým výrezom stojí na ráme s nivelačnými pätkami. Tenký maják vzadu vpravo ukazuje stav (zelená rez, žltá zastavenie, červená alarm).',
      'A black body with rounded edges and a white front: two white pillars, a black nameplate strip, above the door the work area, open from the top for crane loading and closed at the sides by fixed dark perforated glazing with a blue trim, and above it the white head – a bridge from the rear cabinet – with a glazed window showing the wire drive and a yellow logo; two pressure gauges sit on the right pillar. The white base with a low dark cut-out stands on a frame with levelling feet. A slim beacon at the rear right shows the state (green cutting, yellow stop, red alarm).',
    ],
    [
      'nadrz',
      'Pracovná nádrž',
      'Work tank',
      'Ponorné rezanie v deionizovanej vode',
      'Submerged cutting in deionised water',
      'Obrobok do 1 030 × 800 × 350 mm a 1 000 kg leží na nerezovom upínacom ráme. Pred rezom sa nádrž napustí (M80) – hladina 0 až 380 mm musí byť aspoň 10 mm nad obrobkom; pred otvorením dverí sa vypustí (M81). Dielektrikum 1 130 l sa filtruje dvoma filtrami a deionizuje živicou 20 l.',
      'A workpiece up to 1,030 × 800 × 350 mm and 1,000 kg rests on the stainless clamping frame. Before cutting the tank is filled (M80) – the level of 0 to 380 mm must be at least 10 mm above the workpiece; it is drained (M81) before the door is opened. The 1,130 l of dielectric is filtered by two filters and deionised by 20 l of resin.',
    ],
    [
      'dvere',
      'Spúšťacie dvere nádrže',
      'Drop-down tank door',
      'Predná stena nádrže s oknom',
      'Front tank wall with a window',
      'Dvojdielne dvere: horné tmavé perforované presklené čelo sa pri otvorení najprv zasunie za biele dvere s oknom lemovaným modrou a potom obe klesnú za čierny pás až na úroveň stola. Dvere sú zároveň prednou stenou nádrže. Otvoria sa len pri vypustenej nádrži a sú blokované – pri otvorení počas chodu sa generátor aj osi zastavia.',
      'A two-part door: when opened, the upper dark perforated glazed front first slides down behind the white door with its blue-trimmed window, then both drop behind the black strip down to the table level. The door is also the front wall of the tank. It opens only with the tank drained and it is interlocked – opening it during a run stops the generator and the axes.',
    ],
    [
      'osi',
      'Osi a vodiče drôtu',
      'Axes and wire guides',
      'X/Y 600 × 400 mm, Z 350 mm, U/V ±50 mm',
      'X/Y 600 × 400 mm, Z 350 mm, U/V ±50 mm',
      'Horná a dolná hlava sa pohybujú spolu v X/Y. Os Z nastavuje hornú trysku tesne nad obrobok (ideálne 0,1 mm) – väčšia medzera zhorší výplach, spomalí rez a zvýši riziko pretrhnutia drôtu. Osi U/V posúvajú horný vodič pre kužeľ do ±30° pri výške 50 mm. Rozlíšenie 0,1 µm, rýchlosť 0 – 3 m/min.',
      'The upper and lower heads move together in X/Y. The Z axis sets the upper nozzle just above the workpiece (ideally 0.1 mm) – a larger gap worsens flushing, slows the cut and raises the risk of wire breakage. The U/V axes shift the upper guide for tapers up to ±30° at 50 mm height. 0.1 µm resolution, speed 0 – 3 m/min.',
    ],
    [
      'cievka',
      'Cievka drôtu',
      'Wire spool',
      'Mosadzný drôt Ø0,05 – 0,30 mm',
      'Brass wire Ø0.05 – 0.30 mm',
      'Cievka a kladky sú v zasklenej komore bielej hlavy. Cievka 8 alebo 25 kg; štandardný drôt Ø0,20 a 0,25 mm. Navliekanie iWire potrebuje stlačený vzduch 6,5 – 8 bar a po pretrhnutí drôt navlečie priamo v reznej škáre.',
      'The spool and pulleys sit in the glazed chamber of the white head. An 8 or 25 kg spool; standard wire Ø0.20 and 0.25 mm. iWire threading needs 6.5 – 8 bar of compressed air and after a break it re-threads the wire directly in the kerf.',
    ],
    [
      'zadna',
      'Generátor a dielektrická jednotka',
      'Generator and dielectric unit',
      'Generátor IPG, filtre, živica',
      'IPG generator, filters, resin',
      'V čiernej zadnej skrini je generátor IPG (rezný výkon do 300 mm²/min, najlepšia drsnosť Ra 0,14 µm), regulácia Spark Track a ISPS, nádrž dielektrika, čerpadlá, filtre a nádoba s ionomeničovou živicou.',
      'The black rear cabinet holds the IPG generator (cutting rate up to 300 mm²/min, best roughness Ra 0.14 µm), Spark Track and ISPS control, the dielectric reservoir, pumps, filters and the ion-exchange resin vessel.',
    ],
    [
      'panel',
      'Ovládacia konzola AC CUT HMI',
      'AC CUT HMI console',
      'Dotykový displej na lomenom stojane',
      'Touch screen on an angled pedestal',
      'Konzola na bielom lomenom stojane vpravo vpredu, ktorý vychádza od päty stroja: dotykový displej s programom, technológiou a grafikou dráhy, pod ním odkladacia doska s klávesnicou, tlačidlami START / STOP / RESET a núdzovým STOP a zavesený diaľkový ovládač. Dvojklikom na displej sa otvorí na celú obrazovku.',
      'The console on the white angled pedestal at the front right, rising from the machine base: a touch screen with the program, technology and path graphics, below it a tray with a keyboard, START / STOP / RESET keys and the emergency STOP, and a hanging remote pendant. Double-click the display to open it full screen.',
    ],
    [
      'obrobok',
      'Obrobok – strižnica',
      'Workpiece – die plate',
      BLANK.sk,
      BLANK.en,
      'Z kalenej dosky sa vyreže otvor strižnice 40 × 24 mm s polomermi R4. Drôt začína v štartovacom otvore Ø5, po hlavnom reze sa odstrihne a odpad sa vyberie; dokončovacie rezy spresnia rozmer a zlepšia drsnosť.',
      'A 40 × 24 mm die opening with R4 radii is cut from the hardened plate. The wire starts in the Ø5 start hole, after the main cut it is cut and the slug is removed; trim cuts refine the size and improve the roughness.',
    ],
  ]);

// ---------- výkres ----------
function DieDrawing({ kind }) {
  const c = 'currentColor',
    d = DRAWING[kind] || DRAWING.strih;
  return (
    <svg viewBox="0 0 280 150" role="img" aria-label={L('Strižnica', 'Die plate')}>
      <rect x="20" y="15" width="200" height="120" fill="none" stroke={c} strokeWidth="1.2" />
      <rect x="70" y="45" width="100" height="60" rx="10" fill="none" stroke={c} strokeWidth="2" />
      <circle cx="120" cy="75" r="4" fill="none" stroke={c} strokeDasharray="2 2" />
      <text x="88" y="40" fontSize="11" fill={c}>
        40 ±{String(d.tol).replace('.', ',')}
      </text>
      <text x="176" y="80" fontSize="11" fill={c}>
        24
      </text>
      <text x="74" y="62" fontSize="10" fill={c}>
        R4
      </text>
      <text x="230" y="30" fontSize="10" fill={c}>
        Ra {String(d.ra).replace('.', ',')}
      </text>
      {d.taper && (
        <text x="230" y="46" fontSize="10" fill={c}>
          ∠ {String(d.taper[0]).replace('.', ',')}°
        </text>
      )}
      {d.corner && (
        <text x="230" y="62" fontSize="10" fill={c}>
          R ±0,005
        </text>
      )}
      <text x="24" y="146" fontSize="10" fill={c}>
        {L('1.2379 · 60 HRC · hrúbka 40', '1.2379 · 60 HRC · thickness 40')}
      </text>
    </svg>
  );
}
const mkTask = (id, title, desc) => {
  const labels = {
    run: () => L('Program dobehol do M30 bez alarmu', 'Program reached M30 without an alarm'),
    door: () => L('Dvere zatvorené počas rezu', 'Door closed during cutting'),
    w: () => L(`Šírka 40 ±${DRAWING[id].tol}`, `Width 40 ±${DRAWING[id].tol}`),
    h: () => L(`Výška 24 ±${DRAWING[id].tol}`, `Height 24 ±${DRAWING[id].tol}`),
    slug: () => L('Odpad vybratý z otvoru', 'Slug removed from the opening'),
    cuts: () => L('Hlavný rez a 2 dokončovacie rezy (E1–E3)', 'Main cut and 2 trim cuts (E1–E3)'),
    ra: () => L(`Drsnosť Ra ≤ ${DRAWING[id].ra}`, `Roughness Ra ≤ ${DRAWING[id].ra}`),
    corner: () => L('Rohy R4 ±0,005 (Dynamic Corner Control)', 'Corners R4 ±0.005 (Dynamic Corner Control)'),
    taper: () => L('Uvoľnenie 1,5° ±0,05° smerom dole', 'Relief 1.5° ±0.05° downwards'),
  };
  return {
    id,
    title,
    desc,
    setup: {},
    drawing: () => <DieDrawing kind={id} />,
    checks: (m) => agieChecks[id](m).map((c) => ({ ...c, label: (labels[c.key] || labels.w)() })),
  };
};
const AG_TASKS = [
  mkTask(
    'strih',
    () => L('Strižnica jedným rezom', 'Die opening in one cut'),
    () =>
      L(
        'Vyber program O6001, zapni hlavný vypínač a stlač CYCLE START. Program napustí nádrž, navlečie drôt v štartovacom otvore a vyreže otvor 40 × 24 hlavným rezom E1. Po M30 počkaj na vypustenie nádrže, otvor dvere a vyber odpad.',
        'Select program O6001, switch on the main switch and press CYCLE START. The program fills the tank, threads the wire in the start hole and cuts the 40 × 24 opening with main cut E1. After M30 wait for the tank to drain, open the door and remove the slug.',
      ),
  ),
  mkTask(
    'presnost',
    () => L('Presná strižnica – 3 rezy a korekcia', 'Precision die – 3 cuts and offset'),
    () =>
      L(
        'Program O6002: hlavný rez E1, pri M0 vyber odpad (nádrž sa vypustí, drôt je odstrihnutý), potom dokončovacie rezy E2 a E3. Nová dávka drôtu má väčšiu výbojovú medzeru – odmeraj prvý kus a zadaj korekciu E3 (otvor väčší o 0,008 → korekcia +0,004 na stranu). Nový polotovar obrob v tolerancii ±0,005 s Ra ≤ 0,45 a so zapnutým DCC.',
        'Program O6002: main cut E1, remove the slug at M0 (the tank is drained, the wire is cut), then trim cuts E2 and E3. A new wire lot has a larger spark gap – measure the first part and enter an E3 offset (opening 0.008 oversize → offset +0.004 per side). Machine a new blank within ±0.005 with Ra ≤ 0.45 and DCC on.',
      ),
  ),
  mkTask(
    'kuzel',
    () => L('Strižnica s uvoľnením 1,5°', 'Die with 1.5° relief'),
    () =>
      L(
        'Program O6003 reže kužeľ G51 A1.5 – horný vodič sa osami U/V posúva na stranu odpadu, takže otvor sa smerom dole rozširuje (uvoľnenie pre výstrižok). Dobehni program s hlavným a dokončovacím rezom a skontroluj uhol a rozmer hore.',
        'Program O6003 cuts a G51 A1.5 taper – the U/V axes shift the upper guide to the slug side so the opening widens downwards (relief for the blank). Run the program with a main and a trim cut and check the angle and the top size.',
      ),
  ),
];
const AG_SAFETY = () => [
  L(
    'Doska je upnutá na ráme, upínky nezasahujú do dráhy hornej trysky a štartovací otvor je v strede.',
    'The plate is clamped on the frame, the clamps are clear of the upper nozzle path and the start hole is in the centre.',
  ),
  L(
    'Počas rezu nesiaham do nádrže – v dielektriku je napätie generátora; dvere sa otvárajú len pri vypustenej nádrži.',
    'I do not reach into the tank during cutting – the dielectric carries generator voltage; the door is opened only with the tank drained.',
  ),
  L(
    'Odstrihnuté kúsky drôtu a odpad vyberám pri stojacom stroji a odkladám do nádoby na mosadz.',
    'Cut wire pieces and slugs are removed with the machine stopped and put in the brass bin.',
  ),
];
const ALARMS = () => ({
  door: L(
    'Dvere nádrže otvorené – blokovanie zastavilo generátor aj osi. Zatvor dvere a daj RESET.',
    'Tank door open – the interlock stopped the generator and the axes. Close the door and press RESET.',
  ),
  level: L(
    'Dielektrikum je nízko – obrobok musí byť ponorený aspoň 10 mm (M80).',
    'Dielectric level too low – the workpiece must be submerged by at least 10 mm (M80).',
  ),
  nowire: L('Rez bez navlečeného drôtu – chýba M20.', 'Cut without a threaded wire – M20 is missing.'),
  thread: L(
    'Navlečenie zlyhalo – drôt nie je nad štartovacím otvorom ani nad voľným priestorom.',
    'Threading failed – the wire is not above the start hole or a free area.',
  ),
  wirebreak: L(
    'Pretrhnutý drôt – navlečie sa v reznej škáre (Navliecť), potom CYCLE START. Skontroluj výšku trysky.',
    'Wire break – re-thread it in the kerf (Thread), then CYCLE START. Check the nozzle height.',
  ),
  slug: L(
    'Vyrezaný odpad je stále v otvore – odstrihni drôt (M60), vypusti nádrž a vyber ho.',
    'The cut slug is still in the opening – cut the wire (M60), drain the tank and remove it.',
  ),
  zcrash: L(
    'Kolízia: horná tryska narazila do obrobku (os Z).',
    'Collision: the upper nozzle hit the workpiece (Z axis).',
  ),
  rapid: L('Rýchloposuv G0 s navlečeným drôtom cez materiál.', 'G0 rapid move with a threaded wire through material.'),
  limit: L('Koncový spínač – cieľ mimo zdvihu osí.', 'Travel limit – target outside the axis strokes.'),
  uv: L('Kužeľ: posun U/V nad ±50 mm.', 'Taper: U/V shift over ±50 mm.'),
  air: L('Nízky tlak vzduchu pre navliekanie.', 'Low air pressure for threading.'),
  syntax: L('Chyba v programe – oprav blok a načítaj program.', 'Program error – fix the block and load the program.'),
  estop: L('Núdzový STOP – uvoľni ho a daj RESET.', 'Emergency STOP – release it and press RESET.'),
});

const reportHtml = (m, wireD) => {
  const rows = m.feats
    .map(
      (f) =>
        `<tr><td>${L(f.sk, f.en)}</td><td>${f.nom.toFixed(3)}</td><td>${f.tol >= 99 ? '–' : `±${f.tol}`}</td><td>${f.act.toFixed(4)}</td><td>${fmt(f.dev, 4)}</td><td style="color:${f.ok ? '#137a2c' : '#c0181f'}">${f.tol >= 99 ? '' : f.ok ? 'OK' : L('MIMO', 'OUT')}</td></tr>`,
    )
    .join('');
  const extra = [
    [L('Drsnosť Ra (µm)', 'Roughness Ra (µm)'), m.ra.toFixed(2)],
    [L('Presnosť rohov (mm)', 'Corner accuracy (mm)'), m.corner.toFixed(4)],
    [L('Súdkovitosť steny (mm)', 'Wall straightness (mm)'), m.straight.toFixed(4)],
    [L('Počet rezov / posledný', 'Cuts / last'), `${m.cuts} / E${m.lastE}`],
    [L('Drôt', 'Wire'), `Ø${wireD.toFixed(2)} mm`],
  ]
    .map(([a, b]) => `<tr><td>${a}</td><td colspan="5">${b}</td></tr>`)
    .join('');
  return `<!doctype html><meta charset="utf-8"><title>CUT F 600</title><style>body{font:14px Arial;margin:24px}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px;text-align:right}td:first-child{text-align:left}</style><h2>Agie Charmilles CUT F 600 · ${L('Meranie strižnice', 'Die measurement')}</h2><p>${L(BLANK.sk, BLANK.en)}</p><table><tr><th>${L('Znak', 'Characteristic')}</th><th>${L('Menovitá', 'Nominal')}</th><th>${L('Tolerancia', 'Tolerance')}</th><th>${L('Skutočná', 'Actual')}</th><th>${L('Odchýlka', 'Deviation')}</th><th></th></tr>${rows}${extra}</table><p>${L('Výučbová simulácia – nie je to protokol stroja.', 'Training simulation – not a machine report.')}</p>`;
};

function AgieSimulator({ onBack, params }) {
  const mountRef = useRef(null),
    layerRef = useRef(null),
    tipRef = useRef(null);
  const init = {
    power: false,
    estop: false,
    prog: 'strih',
    text: PROGRAMS()[0].text(),
    ts: 60,
  };
  const { ctl, ui, setUi, set, selected, selectPart, apiRef } = useMachine(init);
  const [hmi, setHmi] = useState(false);
  useEffect(() => {
    apiRef.current.openHmi = () => setHmi(true);
  }, [apiRef]);
  const [tele, setTele] = useTele({
    phase: 'idle',
    alarm: null,
    pos: { x: 0, y: 0, z: 120, u: 0, v: 0 },
    E: 1,
    speed: 0,
    cutting: false,
    level: 0,
    tank: false,
    wireOp: null,
    wire: false,
    wireD: 0.25,
    spool: 8,
    cond: 7,
    nozzle: 80,
    door: false,
    dcc: true,
    block: '',
    blockNo: -1,
    progress: 0,
    time: 0,
    corr: [0, 0, 0, 0, 0],
    offs: [0, 0, 0, 0, 0],
    maxE: 1,
    meas: null,
    progErr: [],
    slugFree: false,
    slugOut: false,
    breaks: 0,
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
      colors: [0xf3f4f2, 0xdfe2e3, 0x1b1d20],
      mats: {
        white: [0xf4f5f3, 0.45, 0.05],
        whiteGrey: [0xd9dcdf, 0.5, 0.1],
        darkGrey: [0x3a3d41, 0.55, 0.3],
        plinth: [0x1d1f22, 0.7, 0.1],
        steelInt: [0xb7bcc0, 0.35, 0.75],
        ramGrey: [0x8e9499, 0.42, 0.55],
        panelBody: [0x1b1d20, 0.5, 0.25],
        blueKey: [0x1f5fbf, 0.45, 0.05],
        keyGrey: [0x4a4e53, 0.55, 0.2],
        sigRed: [0x6a1410, 0.4, 0.05],
        sigYellow: [0x7a6510, 0.4, 0.05],
        sigGreen: [0x14501f, 0.4, 0.05],
        glass: new THREE.MeshStandardMaterial({
          color: 0x9fb4c4,
          transparent: true,
          opacity: 0.12,
          roughness: 0.05,
          metalness: 0.1,
          depthWrite: false,
        }),
      },
      name: 'Agie Charmilles CUT F 600',
      sound: 'wedm',
      debugKey: '__agie',
      orbitOptions: { maxDistance: 140, maxTargetY: 28 },
      stageOptions: { far: 600, floorSize: 400, gridSize: 240, fogNear: 140, fogFar: 400 },
      build: (x) => buildAgieScene(x),
    });
  }, []);
  const parts = agieParts();
  const act = (k, v) => apiRef.current.act?.[k]?.(v);
  const alarms = ALARMS();
  const running = tele.phase === 'run';
  const busy = tele.tank
    ? tele.level > 0 && tele.tankDir < 0
      ? L('Vypúšťa sa nádrž…', 'Draining the tank…')
      : L('Napúšťa sa nádrž…', 'Filling the tank…')
    : tele.wireOp === 'thread'
      ? L('Navliekanie drôtu iWire…', 'iWire threading…')
      : tele.wireOp === 'cut'
        ? L('Odstrihnutie drôtu…', 'Cutting the wire…')
        : null;
  const statusMsg = tele.msg
    ? tele.msg
    : tele.alarm
      ? { kind: 'danger', text: alarms[tele.alarm] || tele.alarm }
      : !ui.power
        ? {
            kind: 'warn',
            text: L('Stroj je vypnutý – zapni hlavný vypínač.', 'The machine is off – switch on the main switch.'),
          }
        : busy
          ? { kind: running ? 'run' : 'idle', text: busy }
          : running
            ? {
                kind: 'run',
                text: `${L('Rez', 'Cut')} E${tele.E} · ${tele.speed.toFixed(2)} mm/min – ${Math.round(tele.progress * 100)} %`,
              }
            : tele.phase === 'hold'
              ? { kind: 'warn', text: L('STOP – pokračuj CYCLE START.', 'STOP – continue with CYCLE START.') }
              : tele.phase === 'stop'
                ? {
                    kind: 'warn',
                    text: L(
                      'M0: otvor dvere, vyber odpad, zatvor dvere a stlač CYCLE START.',
                      'M0: open the door, remove the slug, close the door and press CYCLE START.',
                    ),
                  }
                : tele.phase === 'done'
                  ? {
                      kind: 'run',
                      text: L(
                        'Program dokončený (M30) – vyber odpad a odmeraj otvor.',
                        'Program finished (M30) – remove the slug and measure the opening.',
                      ),
                    }
                  : tele.door
                    ? {
                        kind: 'warn',
                        text: L('Zatvor dvere a stlač CYCLE START.', 'Close the door and press CYCLE START.'),
                      }
                    : { kind: 'idle', text: L('Pripravené – stlač CYCLE START.', 'Ready – press CYCLE START.') };
  const chips = [
    { color: ui.power ? '#3ee06c' : '#8b8f89', text: ui.power ? 'AC CUT HMI' : L('vypnuté', 'off') },
    {
      color: tele.door ? '#ff8a1f' : '#7fb6ff',
      text: tele.door ? L('dvere otvorené', 'door open') : L('dvere zatvorené', 'door closed'),
    },
    {
      color: tele.wire ? '#d8b04a' : '#8b8f89',
      text: `Ø${tele.wireD.toFixed(2)} ${tele.wire ? L('navlečený', 'threaded') : L('bez drôtu', 'no wire')}`,
    },
    { color: AGIE_BLUE, text: `${Math.round(tele.level)} mm` },
  ];
  const meas = tele.meas;
  const progs = PROGRAMS();
  const idle = !running && !tele.tank && !tele.wireOp;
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
            AC CUT HMI
          </button>
        }
        tips={[
          L(
            'Hlavný vypínač je na pravom stĺpe, konzola s displejom vpravo na ramene; madlom dverí nádrže sa dvere sklopia (len pri vypustenej nádrži).',
            'The main switch is on the right column, the display console on the arm at the right; the tank door handle tilts the door down (only with the tank drained).',
          ),
        ]}
      />
      {hmi && <AgieHmi apiRef={apiRef} ui={ui} tele={tele} onClose={() => setHmi(false)} />}
      <aside className="panel">
        <fieldset className="machine-settings" disabled={ui.unclamped}>
          <PanelHeader
            ui={ui}
            set={set}
            kicker={L('Simulátor · drôtová elektroerózia', 'Simulator · wire EDM')}
            title={L('Drôtová rezačka', 'Wire-cut EDM')}
            sub={L(
              'Predloha: Agie Charmilles CUT F 600 – osi X/Y/Z 600 × 400 × 350 mm, U/V ±50 mm, kužeľ ±30°/50 mm, obrobok do 1 030 × 800 × 350 mm a 1 000 kg, drôt Ø0,05 – 0,30 mm, generátor IPG do 300 mm²/min, Ra až 0,14 µm, deionizovaná voda 1 130 l. Technológia a presnosť sú výučbové. Mierka 1 : 100 mm.',
              'Modelled after the Agie Charmilles CUT F 600 – X/Y/Z axes 600 × 400 × 350 mm, U/V ±50 mm, taper ±30°/50 mm, workpiece up to 1,030 × 800 × 350 mm and 1,000 kg, wire Ø0.05 – 0.30 mm, IPG generator up to 300 mm²/min, Ra down to 0.14 µm, 1,130 l of deionised water. Technology and accuracy are for training. Scale 1 : 100 mm.',
            )}
            rows={[
              ['X', tele.pos.x.toFixed(3)],
              ['Y', tele.pos.y.toFixed(3)],
              ['Z', tele.pos.z.toFixed(1)],
            ]}
            foot={[
              `U ${tele.pos.u.toFixed(3)} · V ${tele.pos.v.toFixed(3)}`,
              `E${tele.E} · ${tele.speed.toFixed(2)} mm/min · ${L('tryska', 'nozzle')} ${tele.nozzle.toFixed(1)} mm`,
            ]}
            status={statusMsg}
          />
          <CrashDemo
            onRun={() => act('crashDemo')}
            disabled={running}
            hit={ui.prog === 'kolizia' && tele.alarm === 'zcrash'}
            happens={L(
              'Program O6009 je napísaný pre dosku hrubú 25 mm, upnutá je však doska 40 mm. Horná tryska zíde rýchloposuvom na 25,1 mm.',
              'Program O6009 is written for a 25 mm plate, but a 40 mm plate is clamped. The upper nozzle moves down at rapid to 25.1 mm.',
            )}
            cause={L(
              'Výška Z v programe je menšia ako skutočná hrúbka obrobku – tryska narazila zhora do dosky.',
              'The Z height in the program is lower than the real workpiece thickness – the nozzle hit the plate from above.',
            )}
            prevent={L(
              'Hrúbku zmeraj a Z zadaj ako hrúbku + 0,1 mm (G0 Z40.1). Po výmene obrobku príď k doske najprv ručne malým posuvom.',
              'Measure the thickness and enter Z as thickness + 0.1 mm (G0 Z40.1). After changing the workpiece approach the plate manually at low speed first.',
            )}
          />
          <TaskSection
            machine="agie"
            tasks={AG_TASKS}
            apiRef={apiRef}
            params={params}
            status={statusMsg}
            onSetup={() => apiRef.current.newBlank?.()}
            safety={{ ui, set, runKey: 'running', items: AG_SAFETY() }}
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
                className={`btn ${tele.door ? 'on' : ''}`}
                aria-pressed={tele.door}
                onClick={() => act('door')}
              >
                {tele.door ? L('Zatvoriť dvere', 'Close door') : L('Otvoriť dvere', 'Open door')}
              </button>
              <button type="button" className="btn" disabled={!idle} onClick={() => act('newBlank')}>
                {L('Nový polotovar', 'New blank')}
              </button>
              <RunDock>
                <div className="cnc-run">
                  <button type="button" className="btn-run start" onClick={() => act('start')}>
                    ▶ CYCLE START
                  </button>
                  <button type="button" className="btn" onClick={() => act('hold')}>
                    STOP
                  </button>
                  <button type="button" className="btn" onClick={() => act('reset')}>
                    RESET
                  </button>
                </div>
              </RunDock>
              <button type="button" className="btn" disabled={running} onClick={() => act('tank', true)}>
                {L('Napustiť (M80)', 'Fill (M80)')}
              </button>
              <button type="button" className="btn" disabled={running} onClick={() => act('tank', false)}>
                {L('Vypustiť (M81)', 'Drain (M81)')}
              </button>
              <button type="button" className="btn" disabled={!idle} onClick={() => act('slug')}>
                {L('Vybrať odpad', 'Remove slug')}
              </button>
              <button type="button" className="btn" disabled={!idle || tele.wire} onClick={() => act('thread')}>
                {L('Navliecť (M20)', 'Thread (M20)')}
              </button>
              <button type="button" className="btn" disabled={!idle || !tele.wire} onClick={() => act('cutWire')}>
                {L('Odstrihnúť (M60)', 'Cut wire (M60)')}
              </button>
              <button type="button" className="btn" disabled={!idle || tele.wire} onClick={() => act('center')}>
                {L('Do otvoru', 'To start hole')}
              </button>
              <button
                type="button"
                className={`btn ${ui.estop ? 'on' : ''}`}
                aria-pressed={ui.estop}
                onClick={() => act('estop')}
              >
                {ui.estop ? L('Uvoľniť STOP', 'Release STOP') : L('Núdzový STOP', 'Emergency STOP')}
              </button>
              <button type="button" className="btn col-span-2" onClick={() => setHmi(true)}>
                {L('Otvoriť AC CUT HMI', 'Open AC CUT HMI')}
              </button>
            </div>
            <SegRow
              label={L('Zrýchlenie simulácie', 'Simulation speed')}
              value={ui.ts}
              options={[1, 10, 60, 240].map((v) => [v, `${v}×`])}
              onChange={(v) => set('ts', v)}
            />
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Technológia', 'Technology')}</h2>
              <SectionInfo title={L('Offset drôtu', 'Wire offset')}>
                <p>
                  {L(
                    'Offset = polomer drôtu + výbojová medzera + prídavok pre ďalšie rezy. Riadenie ho počíta z drôtu a z počtu rezov v programe (najvyššie E). Korekciu zadávaš na stranu: ak je otvor strižnice o 0,008 mm väčší, drôt treba odsunúť od steny o 0,004 → korekcia +0,004 pri poslednom reze. Pri strižníku (vonkajšia kontúra) je znamienko opačné.',
                    'Offset = wire radius + spark gap + allowance for the following cuts. The control computes it from the wire and from the number of cuts in the program (highest E). The correction is per side: if the die opening is 0.008 mm oversize, the wire must move 0.004 away from the wall → +0.004 on the last cut. For a punch (outer contour) the sign is reversed.',
                  )}
                </p>
              </SectionInfo>
            </div>
            <SegRow
              label={L('Drôt (mosadz)', 'Wire (brass)')}
              value={tele.wireD}
              options={WIRES.map((d) => [d, `Ø${d.toFixed(2)}`])}
              onChange={(v) => act('wire', v)}
            />
            <Toggle on={tele.dcc} onClick={() => act('dcc')} label="Dynamic Corner Control" />
            <table className="w-full text-xs mt-2" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr className="muted">
                  <th className="text-left">{L('Rez', 'Cut')}</th>
                  <th className="text-right">Q mm²/min</th>
                  <th className="text-right">{L('Medzera', 'Gap')}</th>
                  <th className="text-right">Offset</th>
                  <th className="text-right">{L('Korekcia', 'Offset corr.')}</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4].map((e) => (
                  <tr key={e} style={{ opacity: e <= tele.maxE ? 1 : 0.5 }}>
                    <td>E{e}</td>
                    <td className="text-right">{cutRate(e, tele.wireD)}</td>
                    <td className="text-right">{techGap(e, tele.wireD).toFixed(3)}</td>
                    <td className="text-right">{tele.offs[e].toFixed(3)}</td>
                    <td className="text-right">
                      <input
                        type="number"
                        step="0.001"
                        aria-label={`E${e} ${L('korekcia', 'offset')}`}
                        value={tele.corr[e]}
                        disabled={running}
                        onChange={(ev) => act('corr', [e, +ev.target.value || 0])}
                        style={{ width: 70 }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs muted mt-2">
              {L('Cievka', 'Spool')} {tele.spool.toFixed(2)} kg · {L('vodivosť', 'conductivity')} {tele.cond.toFixed(1)}{' '}
              µS/cm · {L('pretrhnutia', 'breaks')} {tele.breaks}
            </p>
          </div>
          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Program (ISO)', 'Program (ISO)')}</h2>
              <SectionInfo title={L('Kódy programu', 'Program codes')}>
                <p>
                  {L(
                    'G92 X Y nulový bod v štartovacom otvore · G90/G91 · G0 rýchloposuv (bez drôtu v materiáli) · G1/G2/G3 rez (I J stred oblúka) · G41/G42 kompenzácia drôtu vľavo/vpravo, G40 zrušenie (nábeh a výbeh) · G51/G52 A kužeľ vľavo/vpravo, G50 zrušenie · Z výška hornej trysky nad stolom · E1 hlavný rez, E2–E4 dokončovacie rezy · M20 navliecť, M60 odstrihnúť drôt · M80/M81 napustiť/vypustiť nádrž · M0 stop · M30 koniec.',
                    'G92 X Y zero point in the start hole · G90/G91 · G0 rapid (no wire in material) · G1/G2/G3 cut (I J arc centre) · G41/G42 wire compensation left/right, G40 cancel (lead-in and lead-out) · G51/G52 A taper left/right, G50 cancel · Z upper nozzle height above the table · E1 main cut, E2–E4 trim cuts · M20 thread, M60 cut wire · M80/M81 fill/drain the tank · M0 stop · M30 end.',
                  )}
                </p>
              </SectionInfo>
            </div>
            <SegRow
              label={L('Program', 'Program')}
              value={ui.prog}
              options={progs.map((p) => [p.id, `${p.o} ${L(p.sk, p.en)}`])}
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
            <h2 className="sec-title mb-2">{L('Meranie otvoru', 'Opening measurement')}</h2>
            {meas ? (
              <>
                <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
                  <thead>
                    <tr className="muted">
                      <th className="text-left">{L('Znak', 'Characteristic')}</th>
                      <th className="text-right">{L('Skutočná', 'Actual')}</th>
                      <th className="text-right">{L('Odchýlka', 'Deviation')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {meas.feats.map((f) => (
                      <tr key={f.id} style={{ color: f.ok ? 'var(--text)' : '#ff6b5e' }}>
                        <td>
                          {f.tol >= 99 ? '· ' : f.ok ? '✓ ' : '✗ '}
                          {L(f.sk, f.en)}
                        </td>
                        <td className="text-right">{f.act.toFixed(f.id === 'taper' ? 2 : 4)}</td>
                        <td className="text-right">{f.tol >= 99 ? '' : fmt(f.dev, 4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs muted mt-2">
                  Ra {meas.ra.toFixed(2)} µm · {L('rohy', 'corners')} {meas.corner.toFixed(4)} · {L('stena', 'wall')}{' '}
                  {meas.straight.toFixed(4)} · {meas.cuts}× {L('rez', 'cut')} (E{meas.lastE})
                  {meas.slugOut ? '' : ` · ${L('odpad v otvore', 'slug in place')}`}
                </p>
                <button
                  type="button"
                  className="btn w-full mt-2"
                  onClick={() => downloadText(reportHtml(meas, tele.wireD), 'meranie-cut-f-600.html', 'text/html')}
                >
                  {L('Stiahnuť protokol (HTML)', 'Download report (HTML)')}
                </button>
              </>
            ) : (
              <p className="text-sm muted">
                {L(
                  'Meria sa po uzavretí kontúry pri stojacom stroji.',
                  'Measured once the contour is closed and the machine is stopped.',
                )}
              </p>
            )}
          </div>
          <ExportSection machine="agie" apiRef={apiRef} canSave={false} canStl={false} />
          <ViewSection
            apiRef={apiRef}
            views={[
              ['celok', L('Celok', 'Overview')],
              ['obsluha', L('Miesto obsluhy', 'Operator')],
              ['priestor', L('Pracovný priestor', 'Work area')],
              ['drot', L('Drôt', 'Wire')],
              ['panel', L('Konzola', 'Console')],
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

// ---------- AC CUT HMI na celú obrazovku: displej na výšku a tlačidlá konzoly ----------
function AgieHmi({ apiRef, ui, tele, onClose }) {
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
      : { idle: 'READY', run: 'AUTO', hold: 'STOP', stop: 'M0', done: 'M30' }[tele.phase] || '';
  const e = tele.maxE;
  return createPortal(
    <div
      className="hmi-fullscreen itx-hmi agie-hmi"
      role="dialog"
      aria-modal="true"
      aria-labelledby="agie-hmi-title"
      onKeyDown={(ev) => ev.stopPropagation()}
    >
      <header className="hmi-full-toolbar">
        <strong id="agie-hmi-title">
          Agie Charmilles CUT F 600 <span>AC CUT HMI</span>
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
      <section className="itx-screen" aria-label={L('Displej AC CUT HMI', 'AC CUT HMI display')}>
        <div className="itx-bezel">
          <canvas
            ref={canvasRef}
            width="600"
            height="800"
            {...touch}
            aria-label={L('Dotykový displej AC CUT HMI', 'AC CUT HMI touch screen')}
          />
          <b>
            AGIE <i>CHARMILLES</i>
          </b>
        </div>
      </section>
      <section className="itx-console" aria-label={L('Ovládacie tlačidlá', 'Control keys')}>
        <div className="itx-lcd" aria-live="polite">
          X {tele.pos.x.toFixed(3)} · Y {tele.pos.y.toFixed(3)} · U {tele.pos.u.toFixed(2)} · V {tele.pos.v.toFixed(2)}
        </div>
        <div className="itx-keys">
          <button type="button" className="itx-key go" onClick={() => act('start')}>
            CYCLE START
          </button>
          <button type="button" className="itx-key hold" onClick={() => act('hold')}>
            STOP
          </button>
          <button type="button" className="itx-key" onClick={() => act('reset')}>
            RESET
          </button>
          <button
            type="button"
            className={`itx-key ${tele.door ? 'on' : ''}`}
            aria-pressed={tele.door}
            onClick={() => act('door')}
          >
            {tele.door ? L('ZATVORIŤ DVERE', 'CLOSE DOOR') : L('OTVORIŤ DVERE', 'OPEN DOOR')}
          </button>
          <button type="button" className="itx-key" onClick={() => act('tank', true)}>
            {L('NAPUSTIŤ', 'FILL')}
          </button>
          <button type="button" className="itx-key" onClick={() => act('tank', false)}>
            {L('VYPUSTIŤ', 'DRAIN')}
          </button>
          <button type="button" className="itx-key" onClick={() => act('thread')}>
            {L('NAVLIECŤ', 'THREAD')}
          </button>
          <button type="button" className="itx-key" onClick={() => act('cutWire')}>
            {L('ODSTRIHNÚŤ', 'CUT WIRE')}
          </button>
          <button type="button" className="itx-key" onClick={() => act('slug')}>
            {L('ODPAD', 'SLUG')}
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
        <div className="itx-wear">
          <span>
            E{e} {L('kor.', 'corr.')} {(tele.corr[e] || 0).toFixed(3)}
          </span>
          <button
            type="button"
            className="itx-key"
            disabled={tele.phase === 'run'}
            onClick={() => act('corr', [e, +((tele.corr[e] || 0) - 0.001).toFixed(3)])}
          >
            −0,001
          </button>
          <button
            type="button"
            className="itx-key"
            disabled={tele.phase === 'run'}
            onClick={() => act('corr', [e, +((tele.corr[e] || 0) + 0.001).toFixed(3)])}
          >
            +0,001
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

// ---------- obrazovka AC CUT HMI (plátno 600 × 800) ----------
function drawAcHmi(g, W, H, d) {
  g.fillStyle = '#eef1f4';
  g.fillRect(0, 0, W, H);
  // hlavička
  g.fillStyle = '#1b2733';
  g.fillRect(0, 0, W, 54);
  g.fillStyle = '#f3c300';
  g.fillRect(0, 54, W, 3);
  g.fillStyle = '#fff';
  g.font = 'bold 20px Arial';
  g.textBaseline = 'middle';
  g.fillText('AC CUT HMI', 14, 27);
  g.font = '15px Arial';
  g.fillStyle = '#b9c6d2';
  g.fillText(d.prog, 150, 27);
  const col = d.alarm ? '#d0342c' : d.phase === 'run' ? '#2e9b4a' : d.phase === 'idle' ? '#5b6670' : '#d9a018';
  g.fillStyle = col;
  g.fillRect(W - 170, 11, 156, 32);
  g.fillStyle = '#fff';
  g.font = 'bold 15px Arial';
  g.textAlign = 'center';
  g.fillText(d.status, W - 92, 27);
  g.textAlign = 'left';
  let y = 64;
  if (d.alarm) {
    g.fillStyle = '#fde3e1';
    g.fillRect(0, y, W, 40);
    g.fillStyle = '#b0231c';
    g.font = 'bold 13px Arial';
    const t = d.alarmText.length > 78 ? `${d.alarmText.slice(0, 76)}…` : d.alarmText;
    g.fillText(t, 12, y + 20);
    y += 44;
  } else y += 4;
  const card = (x, yy, w, h, title) => {
    g.fillStyle = '#fff';
    g.fillRect(x, yy, w, h);
    g.strokeStyle = '#cfd6dd';
    g.strokeRect(x + 0.5, yy + 0.5, w - 1, h - 1);
    g.fillStyle = AGIE_BLUE;
    g.fillRect(x, yy, 4, h);
    g.fillStyle = '#5b6670';
    g.font = 'bold 12px Arial';
    g.fillText(title, x + 12, yy + 14);
  };
  // osi
  card(10, y, 290, 176, d.tx.axes);
  const ax = [
    ['X', d.pos.x, 3],
    ['Y', d.pos.y, 3],
    ['Z', d.pos.z, 2],
    ['U', d.pos.u, 3],
    ['V', d.pos.v, 3],
  ];
  ax.forEach(([k, v, n], i) => {
    const yy = y + 40 + i * 28;
    g.fillStyle = '#1b2733';
    g.font = 'bold 18px Arial';
    g.fillText(k, 24, yy);
    g.font = '20px monospace';
    g.textAlign = 'right';
    g.fillText(v.toFixed(n), 286, yy);
    g.textAlign = 'left';
  });
  // technológia
  card(310, y, 280, 176, d.tx.tech);
  const kv = (x, yy, k, v, c = '#1b2733') => {
    g.fillStyle = '#5b6670';
    g.font = '13px Arial';
    g.fillText(k, x, yy);
    g.fillStyle = c;
    g.font = 'bold 15px Arial';
    g.textAlign = 'right';
    g.fillText(v, x + 254, yy);
    g.textAlign = 'left';
  };
  kv(322, y + 38, d.tx.wire, `Ø${d.wireD.toFixed(2)} ${d.wire ? '●' : '○'}`, d.wire ? '#2e9b4a' : '#8b8f89');
  kv(322, y + 62, d.tx.cut, `E${d.E} · D ${d.off.toFixed(3)}`);
  kv(322, y + 86, 'Q', `${d.q} mm²/min`);
  kv(322, y + 110, d.tx.feed, `${d.speed.toFixed(2)} mm/min`, d.cutting ? '#1f5fbf' : '#1b2733');
  kv(322, y + 134, d.tx.nozzle, `${d.nozzle.toFixed(2)} mm`, d.nozzle > 1 ? '#d0342c' : '#1b2733');
  // iskrenie
  g.fillStyle = '#dfe5ea';
  g.fillRect(322, y + 150, 254, 12);
  if (d.cutting) {
    g.fillStyle = '#f39c12';
    g.fillRect(322, y + 150, 254 * (0.55 + 0.35 * Math.random()), 12);
  }
  y += 186;
  // dielektrikum a drôt
  card(10, y, 580, 92, d.tx.diel);
  const bar = (x, yy, w, frac, color, label) => {
    g.fillStyle = '#dfe5ea';
    g.fillRect(x, yy, w, 14);
    g.fillStyle = color;
    g.fillRect(x, yy, w * clamp(frac, 0, 1), 14);
    g.fillStyle = '#1b2733';
    g.font = '12px Arial';
    g.fillText(label, x, yy + 28);
  };
  bar(22, y + 26, 170, d.level / CUTF.tank, '#4f8fd6', `${d.tx.level} ${Math.round(d.level)} mm`);
  bar(210, y + 26, 170, d.cond / 30, d.cond > 20 ? '#d0342c' : '#2e9b4a', `${d.cond.toFixed(1)} µS/cm`);
  bar(398, y + 26, 180, d.spool / CUTF.spoolKg, '#d8b04a', `${d.tx.spool} ${d.spool.toFixed(2)} kg`);
  g.fillStyle = '#5b6670';
  g.font = '12px Arial';
  g.fillText(d.busy || d.tx.ready, 22, y + 80);
  y += 102;
  // grafika dráhy
  const gh = d.alarm ? 196 : 236;
  card(10, y, 580, gh, d.tx.graph);
  const gx = 300,
    gy = y + 20 + (gh - 24) / 2,
    sc = gh > 200 ? 6 : 5;
  g.save();
  g.beginPath();
  g.rect(14, y + 20, 572, gh - 24);
  g.clip();
  g.strokeStyle = '#d5dce3';
  g.lineWidth = 1;
  g.beginPath();
  for (let k = -25; k <= 25; k++) {
    g.moveTo(gx + k * 10 * sc, y + 20);
    g.lineTo(gx + k * 10 * sc, y + gh - 4);
  }
  for (let k = -5; k <= 5; k++) {
    g.moveTo(14, gy + k * 10 * sc);
    g.lineTo(586, gy + k * 10 * sc);
  }
  g.stroke();
  // doska a štartovací otvor
  g.strokeStyle = '#9aa3ad';
  g.lineWidth = 2;
  g.strokeRect(gx - 50 * sc, gy - 40 * sc, 100 * sc, 80 * sc);
  g.beginPath();
  g.arc(gx, gy, 2.5 * sc, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 1;
  if (d.contour.length) {
    g.strokeStyle = '#8aa0b5';
    g.setLineDash([5, 4]);
    g.beginPath();
    d.contour.forEach(([px, py], i) =>
      i ? g.lineTo(gx + px * sc, gy - py * sc) : g.moveTo(gx + px * sc, gy - py * sc),
    );
    g.stroke();
    g.setLineDash([]);
  }
  if (d.kerf.length > 1) {
    g.strokeStyle = '#1f5fbf';
    g.lineWidth = 2.5;
    g.beginPath();
    d.kerf.forEach(([px, py], i) => (i ? g.lineTo(gx + px * sc, gy - py * sc) : g.moveTo(gx + px * sc, gy - py * sc)));
    g.stroke();
  }
  g.fillStyle = d.wire ? '#d8b04a' : '#8b8f89';
  g.beginPath();
  g.arc(gx + d.pos.x * sc, gy - d.pos.y * sc, 5, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = '#5b6670';
  g.font = '11px Arial';
  g.fillText(d.tx.scale, 22, y + gh - 8);
  y += gh + 10;
  // program
  card(10, y, 580, 732 - y, d.tx.program);
  g.font = '13px monospace';
  d.lines.forEach((l, i) => {
    const yy = y + 32 + i * 15;
    if (l.cur) {
      g.fillStyle = '#d6e6fb';
      g.fillRect(14, yy - 8, 572, 15);
    }
    g.fillStyle = l.cur ? '#0d3a7a' : '#2a3640';
    g.fillText(`${String(l.n).padStart(3, ' ')}  ${l.t.slice(0, 64)}`, 20, yy);
  });
  // dotykové tlačidlá
  for (const w of d.widgets) {
    g.fillStyle = w.on ? AGIE_BLUE : '#2a3640';
    g.fillRect(w.x, w.y, w.w, w.h);
    g.fillStyle = '#fff';
    g.font = 'bold 13px Arial';
    g.textAlign = 'center';
    g.fillText(w.label, w.x + w.w / 2, w.y + w.h / 2);
    g.textAlign = 'left';
  }
}

// ---------- obrobok: doska s otvorom, stopa drôtu ----------
function createPlateView(parent) {
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x9ea4aa, roughness: 0.38, metalness: 0.75 });
  const cutMat = new THREE.MeshStandardMaterial({ color: 0x5e646a, roughness: 0.6, metalness: 0.6 });
  const kerfMat = new THREE.MeshBasicMaterial({ color: 0x15181b });
  let plate = null,
    kerf = null,
    key = '',
    kerfN = -1;
  const build = (P) => {
    if (plate) {
      parent.remove(plate);
      plate.geometry.dispose();
    }
    const s = new THREE.Shape();
    const w = P.W / 200,
      dd = P.D / 200;
    s.moveTo(-w, -dd);
    s.lineTo(w, -dd);
    s.lineTo(w, dd);
    s.lineTo(-w, dd);
    s.closePath();
    const hole = new THREE.Path();
    if (P.slugOut && P.contour) {
      P.contour.forEach(([x, y], i) => (i ? hole.lineTo(x / 100, y / 100) : hole.moveTo(x / 100, y / 100)));
      hole.closePath();
    } else hole.absarc(0, 0, P.hole / 200, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, { depth: P.H / 100, bevelEnabled: false, curveSegments: 24 });
    geo.rotateX(-Math.PI / 2);
    plate = new THREE.Mesh(geo, [plateMat, cutMat]);
    plate.castShadow = plate.receiveShadow = true;
    plate.userData.noMerge = true;
    parent.add(plate);
  };
  const buildKerf = (P) => {
    if (kerf) {
      parent.remove(kerf);
      kerf.geometry.dispose();
      kerf = null;
    }
    const K = P.kerf;
    if (K.length < 2) return;
    const top = P.H / 100 + 0.003,
      hw = 0.006,
      pos = [];
    for (let i = 0; i < K.length - 1; i++) {
      const [x0, y0] = K[i],
        [x1, y1] = K[i + 1];
      const l = Math.hypot(x1 - x0, y1 - y0) || 1,
        nx = (-(y1 - y0) / l) * hw * 100,
        ny = ((x1 - x0) / l) * hw * 100;
      const a = [(x0 + nx) / 100, -(y0 + ny) / 100],
        b = [(x0 - nx) / 100, -(y0 - ny) / 100],
        c = [(x1 + nx) / 100, -(y1 + ny) / 100],
        e = [(x1 - nx) / 100, -(y1 - ny) / 100];
      pos.push(a[0], top, a[1], b[0], top, b[1], c[0], top, c[1], b[0], top, b[1], e[0], top, e[1], c[0], top, c[1]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    kerf = new THREE.Mesh(geo, kerfMat);
    kerf.material.side = THREE.DoubleSide;
    kerf.userData.noMerge = true;
    parent.add(kerf);
  };
  return {
    update(P) {
      const k = `${P.rev}|${P.slugOut}`;
      if (k !== key) {
        key = k;
        build(P);
        kerfN = -1;
      }
      const n = P.slugOut ? 0 : P.kerf.length;
      if (n !== kerfN) {
        kerfN = n;
        if (P.slugOut) {
          if (kerf) {
            parent.remove(kerf);
            kerf = null;
          }
        } else buildKerf(P);
      }
    },
  };
}

// iskry pozdĺž drôtu v hrúbke obrobku
function createWireSparks(scene) {
  const N = 60,
    pos = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0x9fd0ff,
      size: 0.05,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  pts.frustumCulled = false;
  pts.userData.excludeFromExport = true;
  scene.add(pts);
  const light = new THREE.PointLight(0x9fd0ff, 0, 2.5, 2);
  scene.add(light);
  return {
    update(on, bot, top, h, t) {
      pts.visible = on;
      light.intensity = on ? 0.4 + 0.4 * Math.random() : 0;
      if (!on) return;
      for (let i = 0; i < N; i++) {
        const f = Math.random() * h,
          a = Math.random() * Math.PI * 2,
          r = 0.02 + Math.random() * 0.03;
        pos[i * 3] = bot.x + (top.x - bot.x) * f + Math.cos(a) * r;
        pos[i * 3 + 1] = bot.y + (top.y - bot.y) * f;
        pos[i * 3 + 2] = bot.z + (top.z - bot.z) * f + Math.sin(a) * r;
      }
      geo.attributes.position.needsUpdate = true;
      light.position.set(bot.x, bot.y + 0.2 + 0.05 * Math.sin(t * 40), bot.z);
    },
  };
}

function buildAgieScene(x) {
  const { kit, det, M, grp, v3, c, st, ctrl, push, say, anchors, views, apiRef } = x;
  const model = buildAgie({ kit, det, M, grp });
  dressMachine('agie', x.root, x.G);
  const cnc = createCutF();
  const beacon = createBeacon({ red: model.lamps[0], yellow: model.lamps[1], green: model.lamps[2] });
  const crash = createCrash(x.scene, { scale: 0.7 });
  const progById = (id) => PROGRAMS().find((p) => p.id === id) || PROGRAMS()[0];
  cnc.load({ id: c.prog, text: c.text });
  Object.assign(st, { doorU: 0, scrT: 0, plateT: 0, spoolA: 0 });
  const plate = createPlateView(model.partG);
  const sparks = createWireSparks(x.scene);
  const running = () => cnc.S.phase === 'run';
  const A = ALARMS();
  // displej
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

  const refuse = {
    power: L('Najprv zapni hlavný vypínač.', 'Switch on the main switch first.'),
    run: L('Najprv zastav chod programu.', 'Stop the program run first.'),
    door: L('Najprv otvor dvere nádrže.', 'Open the tank door first.'),
    level: L(
      'Dvere sú stenou nádrže – najprv vypusti dielektrikum (M81).',
      'The door is the tank wall – drain the dielectric first (M81).',
    ),
    wire: L('Najprv odstrihni drôt (M60).', 'Cut the wire first (M60).'),
    nowire: L('Drôt nie je navlečený.', 'The wire is not threaded.'),
    thread: L(
      'Navliecť sa dá len nad štartovacím otvorom alebo voľným priestorom.',
      'Threading is possible only above the start hole or a free area.',
    ),
    none: L('V otvore nie je voľný odpad.', 'There is no free slug in the opening.'),
    busy: L('Drôt sa práve navlieka alebo strihá.', 'The wire is being threaded or cut.'),
    air: A.air,
  };
  const tell = (r, ok, kind = 'info') => (r ? say(refuse[r] || r) : ok && say(ok, kind));
  const act = {
    power: () => {
      if (running()) return say(refuse.run);
      push('power', !c.power);
      cnc.S.power = c.power;
      if (!c.power) cnc.reset();
    },
    door: () => {
      const r = cnc.setDoor(!cnc.S.door);
      if (r) say(refuse[r]);
    },
    estop: () => {
      push('estop', !c.estop);
      if (c.estop) {
        cnc.hold();
        cnc.alarm('estop');
        cnc.S.tank = null;
      }
    },
    start: () => {
      if (!c.power) return say(refuse.power);
      if (c.estop) return cnc.alarm('estop');
      if (cnc.S.phase === 'done' || cnc.S.phase === 'idle') {
        if (cnc.S.prog?.text !== c.text) cnc.load({ id: c.prog, text: c.text });
      }
      const r = cnc.run();
      if (r === 'door') say(L('Zatvor dvere nádrže.', 'Close the tank door.'));
      else if (r === 'syntax') say(A.syntax);
      else if (r === 'alarm') say(L('Najprv daj RESET.', 'Press RESET first.'));
    },
    hold: () => cnc.hold(),
    reset: () => {
      if (c.estop) push('estop', false);
      cnc.reset();
    },
    tank: (fill) => {
      if (running()) return say(refuse.run);
      const r = cnc.tank(fill);
      if (r === 'door') return say(L('Najprv zatvor dvere nádrže.', 'Close the tank door first.'));
      tell(r);
    },
    thread: () => tell(cnc.thread()),
    cutWire: () => tell(cnc.cutWire()),
    center: () => tell(cnc.center()),
    slug: () => tell(cnc.removeSlug(), L('Odpad vybratý – otvor je voľný.', 'Slug removed – the opening is free.')),
    newBlank: () => {
      const r = cnc.newPart();
      tell(r, L(`Upnutý nový polotovar: ${BLANK.sk}`, `New blank clamped: ${BLANK.en}`));
    },
    prog: (id) => {
      if (running()) return;
      const p = progById(id);
      const text = p.text();
      push('prog', p.id);
      push('text', text);
      c.text = text;
      cnc.load({ id: p.id, text });
      cnc.reset();
    },
    // ukážka kolízie: tryska hore, zatvorené dvere, program O6009
    crashDemo: () => {
      if (running()) return;
      if (c.estop) act.reset();
      cnc.reset();
      push('power', true);
      cnc.S.power = true;
      act.prog('kolizia');
      cnc.newPart();
      cnc.S.pos.z = 90;
      if (cnc.S.door) cnc.setDoor(false);
      push('ts', 1);
      apiRef.current.view?.('priestor');
      act.start();
    },
    loadProg: () => {
      if (running()) return;
      const errs = cnc.load({ id: c.prog, text: c.text });
      cnc.reset();
      say(
        errs.length
          ? L(`Program má ${errs.length} chybných blokov.`, `The program has ${errs.length} faulty blocks.`)
          : L('Program načítaný.', 'Program loaded.'),
        errs.length ? 'warn' : 'info',
      );
    },
    corr: ([e, v]) => {
      if (running()) return;
      cnc.S.corr[e] = clamp(Math.round(v * 1000) / 1000, -0.1, 0.1);
    },
    wire: (d) => {
      const r = cnc.setWire(d);
      if (r === 'wire')
        say(
          L(
            'Drôt sa mení po odstrihnutí (M60) a pri stojacom stroji.',
            'Change the wire after cutting it (M60) with the machine stopped.',
          ),
        );
    },
    dcc: () => {
      if (running()) return;
      cnc.S.dcc = !cnc.S.dcc;
    },
  };
  apiRef.current.act = act;
  apiRef.current.toggleRun = () => (running() ? act.hold() : act.start());
  apiRef.current.newBlank = () => cnc.freshPart();

  // ---------- dotyková obrazovka ----------
  const widgets = () => {
    const W = [],
      b = (i, label, fn, on) => W.push({ x: 10 + i * 98, y: 742, w: 92, h: 48, label, fn, on });
    b(0, 'START', act.start, running());
    b(1, 'STOP', act.hold, cnc.S.phase === 'hold');
    b(2, 'RESET', act.reset, false);
    b(3, L('NAVLIECŤ', 'THREAD'), act.thread, !!cnc.S.wireOp);
    b(4, cnc.S.level > 1 ? 'M81' : 'M80', () => act.tank(!(cnc.S.level > 1)), !!cnc.S.tank);
    b(5, L('DVERE', 'DOOR'), act.door, cnc.S.door);
    return W;
  };
  let lastW = [];
  let contourCache = { text: null, pts: [] };
  const progContour = () => {
    const P = cnc.S.prog;
    if (!P) return [];
    if (contourCache.text !== P.text) {
      const pts = [];
      for (const o of cnc.S.ops) if (o.t === 'move' && o.kind) pts.push(...o.nom);
      contourCache = { text: P.text, pts };
    }
    return contourCache.pts;
  };
  const progLines = () => {
    const P = cnc.S.prog;
    if (!P) return [];
    const lines = P.text.split('\n');
    const cur = cnc.S.phase === 'idle' ? -1 : cnc.curLine();
    const from = clamp(cur - 2, 0, Math.max(0, lines.length - 6));
    return lines.slice(from, from + 6).map((t, i) => ({ n: from + i + 1, t, cur: from + i === cur }));
  };
  const drawScreen = () => {
    if (!scr) return;
    const g = scr.cv.getContext('2d');
    const S = cnc.S;
    if (!c.power) {
      lastW = [];
      g.fillStyle = '#05070a';
      g.fillRect(0, 0, 600, 800);
      g.fillStyle = '#3a4048';
      g.font = '20px Arial';
      g.fillText(L('Riadenie vypnuté', 'Control off'), 210, 400);
    } else {
      lastW = widgets();
      const w = cnc.toW();
      const dz = [S.wo[0] - CUTF.zero[0], S.wo[1] - CUTF.zero[1]];
      drawAcHmi(g, 600, 800, {
        prog: S.prog ? progById(S.prog.id).o : '----',
        phase: S.phase,
        status: S.alarm ? 'ALARM' : { idle: 'READY', run: 'AUTO', hold: 'STOP', stop: 'M0 STOP', done: 'M30' }[S.phase],
        alarm: S.alarm,
        alarmText: S.alarm ? A[S.alarm] || S.alarm : '',
        pos: { x: w[0], y: w[1], z: S.pos.z, u: S.pos.u, v: S.pos.v },
        wire: S.wire,
        wireD: S.wireD,
        E: S.E,
        off: cnc.offsetOf(S.E),
        q: cutRate(S.E, S.wireD),
        speed: S.speed,
        cutting: S.cutting,
        nozzle: S.nozzle,
        level: S.level,
        cond: S.cond,
        spool: S.spool,
        busy: S.tank
          ? S.tank.target > S.level
            ? L('Napúšťa sa nádrž…', 'Filling the tank…')
            : L('Vypúšťa sa nádrž…', 'Draining the tank…')
          : S.wireOp
            ? S.wireOp.kind === 'thread'
              ? L('Navliekanie drôtu iWire…', 'iWire threading…')
              : L('Odstrihnutie drôtu…', 'Cutting the wire…')
            : null,
        contour: progContour(),
        kerf: S.part.kerf.map(([px, py]) => [px - dz[0], py - dz[1]]),
        lines: progLines(),
        widgets: lastW,
        tx: {
          axes: L('Osi (obrobok) mm', 'Axes (workpiece) mm'),
          tech: L('Technológia', 'Technology'),
          wire: L('Drôt', 'Wire'),
          cut: L('Rez / offset', 'Cut / offset'),
          feed: L('Posuv', 'Feed'),
          nozzle: L('Tryska nad obrobkom', 'Nozzle above part'),
          diel: L('Dielektrikum a drôt', 'Dielectric and wire'),
          level: L('Hladina', 'Level'),
          spool: L('Cievka', 'Spool'),
          ready: L('Spark Track · ISPS · iWire pripravené', 'Spark Track · ISPS · iWire ready'),
          graph: L('Dráha drôtu – pohľad zhora', 'Wire path – top view'),
          scale: L('mierka 1 dielik = 10 mm · modrá = rezná škára', 'scale 1 div = 10 mm · blue = kerf'),
          program: L('Program', 'Program'),
        },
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
  // živý pohľad do pracovného priestoru
  apiRef.current.mountWorkArea = workAreaFeed({
    scene: x.scene,
    camera: x.camera,
    renderer: x.renderer,
    fov: 55,
    view: () => {
      const b = model.wireBot;
      return [
        [b.x + 1.6, b.y + 1.9, b.z + 2.6],
        [b.x, b.y + 0.2, b.z],
      ];
    },
  });

  // ---------- ovládače v scéne ----------
  const btn = (o, label, hint, action, read) => ctrl.reg({ type: 'button', label, hint, action, read }, o);
  btn(
    model.mainSw,
    LL('Hlavný vypínač', 'Main switch'),
    LL('Zapne alebo vypne stroj, generátor a riadenie.', 'Switches the machine, generator and control on or off.'),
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
    LL('STOP', 'STOP'),
    LL('Zastaví rez – pokračuje sa CYCLE START.', 'Stops the cut – continue with CYCLE START.'),
    act.hold,
  );
  btn(
    model.keys.reset,
    LL('RESET', 'RESET'),
    LL('Zruší alarm a vráti program na začiatok.', 'Clears the alarm and rewinds the program.'),
    act.reset,
  );
  btn(
    model.estopG,
    LL('Núdzový STOP', 'Emergency STOP'),
    LL('Okamžite vypne generátor a zastaví osi.', 'Switches off the generator and stops the axes immediately.'),
    act.estop,
  );
  btn(
    model.handle,
    LL('Madlo dverí nádrže', 'Tank door handle'),
    LL(
      'Sklopí alebo zatvorí dvere – len pri vypustenej nádrži.',
      'Tilts down or closes the door – only with the tank drained.',
    ),
    act.door,
    () => (cnc.S.door ? L('otvorené', 'open') : L('zatvorené', 'closed')),
  );
  x.dom?.addEventListener('dblclick', (e) => {
    const hit = ctrl.pickAt(e.clientX, e.clientY);
    if (hit?.object !== model.display) return;
    e.preventDefault();
    apiRef.current.openHmi?.();
  });

  // ---------- pohľady a popisy ----------
  const FR = AG.FRONT;
  Object.assign(anchors, {
    kryt: () => v3(0, 26.3, FR - 0.1),
    zadna: () => v3(AG.W, 12, -16),
    nadrz: () => v3(4.5, AG.TY + 1.5, FR),
    dvere: () => v3(-4, 12.5, FR + 0.3),
    osi: () => model.wireTop.clone().add(v3(0, 1.5, 0)),
    cievka: () => v3(-1.0, 24.5, FR - 0.6),
    panel: () => v3(12.4, 16.3, FR + 2.0),
    obrobok: () => v3(0, AG.TY + 0.5, AG.ZC + 0.4),
  });
  Object.assign(views, {
    celok: () => [
      [22, 26, 48],
      [0, 12, 0],
    ],
    obsluha: () => [
      [6, 16.5, 24],
      [2, 13, 2],
    ],
    priestor: () => [[2.6, AG.TY + 4.2, 6.6], [0, AG.TY + 0.4, AG.ZC], true],
    drot: () => {
      const b = model.wireBot;
      return [[b.x + 1.3, b.y + 2.4, b.z + 2.2], [b.x, b.y + 0.35, b.z], true];
    },
    panel: () => [[10.6, 15.0, 19.5], [12.4, 15.2, FR + 1.8], true],
    zhora: () => [[0, 52, 6], [0, 10, 0], true],
  });
  const inspect = {
    workObj: () => model.partG,
    workSpot: () => v3(0, 14, 14),
    canInspect: () =>
      running() || cnc.S.phase === 'hold'
        ? L(
            'Obrobok sa dá pozrieť, keď stroj stojí (RESET).',
            'The workpiece can be inspected when the machine is stopped (RESET).',
          )
        : !cnc.S.door
          ? L('Najprv vypusti nádrž a otvor dvere.', 'Drain the tank and open the door first.')
          : null,
  };

  // ---------- slučka ----------
  const update = (dt, t) => {
    const S = cnc.S;
    S.power = c.power;
    if (c.estop && running()) cnc.hold();
    cnc.advance(dt * c.ts);
    st.doorU = approach(st.doorU, S.door ? 1 : 0, dt * 0.8);
    model.setDoor(st.doorU);
    model.setLevel(S.level);
    model.setAxes(S.pos.x, S.pos.y, S.pos.z, S.pos.u, S.pos.v, S.wire);
    if (S.gen) st.spoolA += dt * 0.6;
    model.spool.rotation.x = st.spoolA;
    if (S.part && t - st.plateT > (running() ? 0.3 : 0.08)) {
      st.plateT = t;
      plate.update(S.part);
    }
    sparks.update(S.cutting && running(), model.wireBot, model.wireTop, (S.part?.H || 40) / Math.max(1, S.pos.z), t);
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
    if ((S.alarm === 'zcrash') !== !!st.crashed) {
      st.crashed = S.alarm === 'zcrash';
      if (st.crashed) crash.bang(model.wireTop, 0.7);
      else crash.clear();
    }
    crash.update(dt);
    model.estop.position.y = c.estop ? -0.06 : 0;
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
  });
  let measC = null,
    measK = '';
  const tele = () => {
    const S = cnc.S;
    const key = `${S.phase}|${S.part?.rev}|${S.alarm}|${S.dcc}|${S.wireD}`;
    if (S.phase !== 'run' && key !== measK) {
      measK = key;
      measC = measurePart(S);
    }
    if (S.phase === 'run') measC = null;
    const bl = S.prog?.blocks.find((b) => b.line === cnc.curLine());
    const w = cnc.toW();
    return {
      phase: S.phase,
      alarm: S.alarm,
      pos: { x: w[0], y: w[1], z: S.pos.z, u: S.pos.u, v: S.pos.v },
      E: S.E,
      speed: S.speed,
      cutting: S.cutting,
      level: S.level,
      tank: !!S.tank,
      tankDir: S.tank ? Math.sign(S.tank.target - S.level) : 0,
      wireOp: S.wireOp?.kind || null,
      wire: S.wire,
      wireD: S.wireD,
      spool: S.spool,
      cond: S.cond,
      nozzle: S.nozzle,
      door: S.door,
      dcc: S.dcc,
      block: bl && S.phase !== 'idle' ? bl.raw.trim() : '',
      blockNo: bl && S.phase !== 'idle' ? bl.line : -1,
      progress: cnc.progress(),
      time: S.time,
      corr: [...S.corr],
      offs: [0, 1, 2, 3, 4].map((e) => (e ? cnc.offsetOf(e) : 0)),
      maxE: S.maxE || 1,
      meas: measC,
      progErr: S.prog?.errors || [],
      slugFree: !!S.part?.slugFree,
      slugOut: !!S.part?.slugOut,
      breaks: S.breaks,
    };
  };
  return {
    update,
    ...inspect,
    tele,
    measure,
    sound: () => ({
      motor: c.power ? 0.22 + (cnc.S.tank ? 0.25 : 0) + (cnc.S.gen ? 0.1 : 0) : 0,
      cut: cnc.S.cutting && running() ? 0.45 : 0,
    }),
  };
}

export { AgieSimulator };
export default AgieSimulator;
