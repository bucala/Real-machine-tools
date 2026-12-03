import { SectionInfo } from '../ui/sectionInfo';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createControls } from '../core/controls';
import { createHeightField } from '../core/heightField';
import { L, LL } from '../core/i18n';
import { exportStep } from '../core/step';
import { createInspector } from '../core/inspector';
import { baseMats, createLamp, makeKit, mkTex, std } from '../core/kit';
import { createParticles } from '../core/particles';
import { createStage } from '../core/stage';
import { TAU, approach, clamp, fanAngles, logNear } from '../core/util';
import { createWorkInspect } from '../core/workInspect';
import { exportStl } from '../core/export';
import { grooveInfo, hfInfo } from '../core/hfMath';
import { createSound } from '../core/sound';
import { ExportSection, TaskSection, fromB64, toB64 } from '../ui/tools';
import { ShaperDrawing } from '../ui/sketch';
import {
  BlankSection,
  HelpFooter,
  PanelHeader,
  PartsSection,
  SceneView,
  Seg,
  SegRow,
  Slider,
  Toggle,
  ViewSection,
  mkParts,
  useMachine,
  useTele,
} from '../ui/common';
import {
  SHAPER,
  SHAPER_SPEEDS,
  SHAPER_TOOLS,
  SH_K,
  crankR,
  cutSpeed,
  isForward,
  ramPos,
  shaperChecks,
  toolLift,
} from './shaperMath';

// =====================================================================
// OBRÁŽAČKA STRIGON GH400 – vodorovná kulisová obrážačka (šeping) so zdvihom 30 – 420 mm
// =====================================================================
// mierka 1 = 100 mm; smykadlo ide v osi X (dopredu = +X k stolu), stôl sa posúva priečne v osi Z a zvisle v osi Y
const SH = {
  CX: -4.6,
  PY: 2.0, // os kulisy (otočný bod) a stred veľkého kolesa je SH_K.d nad ním
  TT: 5.4,
  VX: 1.4, // výška stola, stred zveráka v osi X
  TIP_DX: 0.4,
  TIP_Y0: 6.95, // špička noža voči čelu smykadla pri nulovom prísuve
  JAW: 0.85, // horná hrana čeľustí nad stolom
  P0: 5.6, // čelo smykadla voči osi kulisy, keď je stred zdvihu špičky nad stredom zveráka
};
// volič zdvihov navrchu skrine: 8 polôh vejárovito k obsluhe
const SH_SPEED_ANG = fanAngles(8, 2.0).map((a) => a + Math.PI);
// krížový joystick: dole, vľavo, neutrál, vpravo, hore
const JS_POS = ['d', 'l', '0', 'r', 'u'],
  JS_ANG = [-1, -0.5, 0, 0.5, 1];
const jsH = (v) => (v === 'r' ? 1 : v === 'l' ? -1 : 0),
  jsV = (v) => (v === 'u' ? 1 : v === 'd' ? -1 : 0);
const jsText = (v) =>
  ({
    l: L('← stôl priečne', '← table cross'),
    r: L('stôl priečne →', 'table cross →'),
    u: L('↑ stôl hore', '↑ table up'),
    d: L('↓ stôl dole', '↓ table down'),
  })[v] || L('neutrál', 'neutral');
const TOOL_LIST = [
  ['ubr', 'Ubierací nôž', 'Roughing tool'],
  ['hlad', 'Hladiaci nôž 8 mm', 'Finishing tool 8 mm'],
  ['drazk6', 'Drážkovací nôž 6 mm', 'Slotting tool 6 mm'],
  ['drazk10', 'Drážkovací nôž 10 mm', 'Slotting tool 10 mm'],
];
const toolName = (id) => {
  const t = TOOL_LIST.find(([k]) => k === id);
  return t ? L(t[1], t[2]) : id;
};

const shaperParts = () =>
  mkParts([
    [
      'podstavec',
      'Podstavec',
      'Base',
      'Podstavec',
      'Base',
      'Liatinový podstavec nesie stojan a vpredu vedenie pätky opierky stola. Vzadu je hlavný motor 2,2 kW. Celý stroj váži 1150 kg.',
      'The cast-iron base carries the column and, at the front, the way for the table-support foot. The 2.2 kW main motor sits at the back. The whole machine weighs 1150 kg.',
    ],
    [
      'stojan',
      'Stojan',
      'Column',
      'Skriňový stojan',
      'Box column',
      'V stojane je prevodovka s ôsmimi stupňami (14 – 160 dvojzdvihov za minútu) a kulisový mechanizmus. Stupeň sa volí čiernym voličom navrchu zaoblenej skrine na strane obsluhy. Hore sú vedenia smykadla, vpredu zvislé vedenia priečnika. Bočný kryt je odkrytý, aby bolo vidno kulisu.',
      'The column houses the eight-speed gearbox (14 – 160 double strokes per minute) and the slotted-link drive. The speed is chosen with the black selector on top of the rounded housing on the operator side. The ram ways are on top, the vertical cross-rail ways at the front. The side cover is open so that the link can be seen.',
    ],
    [
      'kulisa',
      'Kulisa',
      'Slotted link',
      'Kulisový mechanizmus',
      'Slotted-link mechanism',
      'Veľké ozubené koleso má čap v radiálnej drážke. Čap posúva kameň v kulise, ktorá sa kýve okolo spodného čapu a hore ťahá smykadlo. Vzdialenosť čapu od stredu určuje dĺžku zdvihu. Pracovný zdvih trvá asi 230° otáčky kolesa, spätný len 130° – spätný chod je rýchlejší.',
      'The bull gear carries a crank pin in a radial slot. The pin drives a block in the slotted link, which swings about its lower pivot and moves the ram at the top. The pin radius sets the stroke length. The cutting stroke takes about 230° of a turn, the return only 130° – a quick return.',
    ],
    [
      'smykadlo',
      'Smykadlo',
      'Ram',
      'Smykadlo',
      'Ram',
      'Rúrkové smykadlo sa pohybuje tam a späť po vedeniach stojana. Poloha zdvihu sa nastavuje štvorhranom navrchu smykadla pri stojacom stroji a zaisťuje sa pákou a hviezdicovými maticami na bočnej lište.',
      'The tubular ram moves back and forth on the column ways. The stroke position is set with the square shaft on top of the ram with the machine stopped and locked by the lever and the star nuts on the side bar.',
    ],
    [
      'hlava',
      'Nožová hlava',
      'Tool head',
      'Nožová hlava so sklopnou doskou',
      'Tool head with clapper box',
      'Na čele smykadla je otočná doska (natočenie hlavy 120°) a suport noža s kolieskom jemného zvislého prísuvu 80 mm (1 otáčka = 4 mm). Nôž do prierezu 20 × 32 mm je upnutý v sklopnej doske: pri spätnom zdvihu sa nadvihne a kĺže po obrobku bez rezania.',
      'The ram front carries the swivel plate (head swivel 120°) and the tool slide with the fine down-feed handwheel, 80 mm travel (1 turn = 4 mm). The tool, up to 20 × 32 mm, is clamped in the clapper box: on the return stroke it lifts and slides over the work without cutting.',
    ],
    [
      'stol',
      'Stôl',
      'Table',
      'Skriňový stôl s priečnikom',
      'Box table and cross rail',
      'Skriňový stôl 400 × 300 × 335 mm má T-drážky navrchu aj na bokoch. Posúva sa po priečniku (os Z, šírka obrážania do 500 mm) a s priečnikom zvisle (os Y). Posuvy sú motorické, nezávislé od hlavného motora: krížový joystick vľavo / vpravo zapína posuv o 0 – 2 mm na dvojzdvih alebo rýchloposuv 1300 mm/min, hore / dole rýchloposuv 356 mm/min. Ručne sa stôl posúva kľukami. Teleskopická opierka ho podopiera zospodu.',
      'The 400 × 300 × 335 mm box table has T-slots on top and on its sides. It moves along the cross rail (Z axis, shaping width up to 500 mm) and with the rail up and down (Y axis). The feeds are motor driven, independent of the main motor: the cross joystick left / right switches on the 0 – 2 mm feed per double stroke or the 1300 mm/min rapid, up / down the 356 mm/min rapid. By hand the table is moved with the cranks. A telescopic support props it from below.',
    ],
    [
      'zverak',
      'Zverák',
      'Vise',
      'Strojný zverák',
      'Machine vise',
      'Obrobok leží na rovnobežných podložkách tak, aby vyčnieval nad čeľuste. Nôž nesmie zasiahnuť čeľuste.',
      'The workpiece sits on parallels so that it stands above the jaws. The tool must not hit the jaws.',
    ],
    [
      'obrobok',
      'Obrobok',
      'Workpiece',
      'Obrobok',
      'Workpiece',
      'Oceľový hranol. Nôž odoberá materiál len pri pracovnom zdvihu; obrobená plocha je svetlá.',
      'Steel block. The tool cuts only on the cutting stroke; the machined surface is bright.',
    ],
    [
      'rozvadzac',
      'Rozvádzač',
      'Control box',
      'Elektrický rozvádzač',
      'Electrical box',
      'Otočný hlavný vypínač GANZ s červenou rukoväťou, tlačidlá Štart (biele) a Stop (červené) a núdzový STOP. Pod rozvádzačom je krížový joystick posuvov stola.',
      'GANZ rotary main switch with a red handle, Start (white) and Stop (red) buttons and the emergency stop. Below the box is the cross joystick of the table feeds.',
    ],
  ]);

// priečny rez obrobku so zadaným tvarom (mm)
const SHAPER_TASKS = [
  {
    id: 'rovina',
    title: () => L('Obrobenie roviny o 2 mm', 'Shaping a flat face by 2 mm'),
    desc: () =>
      L(
        'Hranol 160 × 80 × 50 mm. Ubieracím nožom zníž celú hornú plochu o 2 ±0,1 mm. Zdvih nastav o 20 – 30 mm dlhší ako obrobok, nôž sa dotkne plochy, potom prisuň o 2 mm, spusti smykadlo a joystickom vľavo alebo vpravo zapni posuv stola 0,5 – 1 mm na dvojzdvih. Pri väčšom posuve zostanú ryhy hlbšie ako tolerancia.',
        'Block 160 × 80 × 50 mm. With the roughing tool lower the whole top face by 2 ±0.1 mm. Set the stroke 20 – 30 mm longer than the work, touch the face, feed the tool down 2 mm, start the ram and switch on the table feed of 0.5 – 1 mm per double stroke with the joystick left or right. A larger feed leaves ridges deeper than the tolerance.',
      ),
    setup: { bL: 160, bW: 80, bH: 50, tool: 'ubr', S: 190, pos: 0 },
    drawing: () => <ShaperDrawing kind="rovina" />,
    labels: {
      share: () => L('Plocha znížená o 2 ±0,1 mm (≥ 95 %)', 'Face lowered by 2 ±0.1 mm (≥ 95 %)'),
      max: () => L('Nikde hlbšie ako 2,1 mm', 'Nowhere deeper than 2.1 mm'),
    },
  },
  {
    id: 'drazka',
    title: () => L('Drážka pre pero 10 × 5 mm', 'Keyway slot 10 × 5 mm'),
    desc: () =>
      L(
        'Hranol 160 × 80 × 50 mm. Drážkovacím nožom 10 mm vyobrážaj v strede šírky drážku hĺbky 5 ±0,15 mm cez celú dĺžku. Joystick nechaj v neutráli, nôž prisúvaj kolieskom hlavy po 0,5 – 1 mm na dvojzdvih (viac ako 1,5 mm naraz nôž nezvládne).',
        'Block 160 × 80 × 50 mm. With the 10 mm slotting tool shape a slot 5 ±0.15 mm deep along the whole length, centred in the width. Keep the joystick in neutral and feed the tool down with the head handwheel by 0.5 – 1 mm per double stroke (more than 1.5 mm at once stalls the tool).',
      ),
    setup: { bL: 160, bW: 80, bH: 50, tool: 'drazk10', S: 190, pos: 0, tz: 0 },
    drawing: () => <ShaperDrawing kind="drazka" />,
    labels: {
      depth: () => L('Hĺbka drážky 5 ±0,15 mm', 'Slot depth 5 ±0.15 mm'),
      width: () => L('Šírka drážky 10 mm', 'Slot width 10 mm'),
      len: () => L('Drážka cez celú dĺžku (≥ 95 %)', 'Slot along the whole length (≥ 95 %)'),
      center: () => L('Drážka v strede šírky', 'Slot centred in the width'),
    },
  },
  {
    id: 'osadenie',
    title: () => L('Osadenie 30 × 10 mm', 'Shoulder 30 × 10 mm'),
    desc: () =>
      L(
        'Hranol 160 × 80 × 50 mm. Pozdĺž jednej hrany vyobrážaj osadenie šírky 30 mm a hĺbky 10 ±0,2 mm; zvyšok plochy nechaj neporušený. Ber po 2 – 4 mm s posuvom stola joystickom, stôl medzi prechodmi vráť rýchloposuvom, posledný prechod jemne.',
        'Block 160 × 80 × 50 mm. Along one edge shape a shoulder 30 mm wide and 10 ±0.2 mm deep; leave the rest of the face untouched. Take 2 – 4 mm per pass with the joystick table feed, return the table at rapid between passes, finish with a light pass.',
      ),
    setup: { bL: 160, bW: 80, bH: 50, tool: 'ubr', S: 190, pos: 0 },
    drawing: () => <ShaperDrawing kind="osadenie" />,
    labels: {
      step: () => L('Osadenie 30 mm hlboké 10 ±0,2 mm (≥ 90 %)', '30 mm shoulder 10 ±0.2 mm deep (≥ 90 %)'),
      rest: () => L('Zvyšok plochy neporušený (≥ 95 %)', 'Rest of the face untouched (≥ 95 %)'),
    },
  },
].map((t) => ({ ...t, checks: (m) => shaperChecks[t.id](m).map((c) => ({ ...c, label: t.labels[c.key]() })) }));
const SHAPER_SAFETY = () => [
  L(
    'Nôž je upnutý v sklopnej doske s čo najkratším vyložením.',
    'The tool is clamped in the clapper box with the shortest overhang.',
  ),
  L(
    'Obrobok je pevne vo zveráku, kľúč od zveráka je odložený.',
    'The workpiece is firm in the vise, the vise handle is put away.',
  ),
  L(
    'Zdvih a jeho poloha sú nastavené pri stojacom stroji – nôž nenarazí na zverák.',
    'Stroke length and position were set with the machine stopped – the tool will not hit the vise.',
  ),
  L(
    'Mám okuliare a nestojím pred smykadlom v smere zdvihu.',
    'I wear glasses and do not stand in front of the ram in the stroke direction.',
  ),
];

function ShaperSimulator({ onBack, params }) {
  const mountRef = useRef(null),
    layerRef = useRef(null),
    tipRef = useRef(null);
  const init = {
    power: true,
    run: false,
    manual: false,
    cover: false,
    light: true,
    n: 20,
    S: 190,
    pos: 0,
    d: 50,
    tz: 0,
    ty: 0,
    js: '0',
    feed: 0.8,
    tool: 'ubr',
    bL: 160,
    bW: 80,
    bH: 50,
  };
  const { ctl, ui, setUi, set, selected, selectPart, apiRef } = useMachine(init);
  const [tele, setTele] = useTele({
    ram: 0,
    phi: 0,
    v: 0,
    d: 0,
    tz: 0,
    ty: 0,
    msg: null,
    cutting: false,
    fwd: true,
    running: false,
  });

  useEffect(() => {
    const mount = mountRef.current,
      layer = layerRef.current,
      tipEl = tipRef.current;
    const c = ctl.current;
    const { CX, PY, TT, VX, TIP_DX, TIP_Y0, JAW, P0 } = SH,
      CY = PY + SH_K.d;
    const { renderer, scene, camera, dispose: disposeStage, snapshot } = createStage(mount);
    const snd = createSound('shaper');
    const dom = renderer.domElement;
    const M = {
      ...baseMats(0x7d97a3, 0x67808c, 0x4c5f69),
      work: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.32,
        metalness: 0.75,
        flatShading: true,
        side: THREE.DoubleSide,
      }),
      chip: std(0x6b5a48, 0.45, 0.6),
      inner: std(0x2b2f2c, 0.8, 0.1),
      gear: std(0x5d6468, 0.45, 0.7),
      hss: std(0xd9dde0, 0.25, 0.9),
      lampShade: std(0x7d97a3, 0.5, 0.2),
      wayDark: std(0x5e5249, 0.35, 0.6),
      tableTop: std(0x8f989d, 0.35, 0.7),
    };
    const kit = makeKit(M);
    const { add, box, cylX, cylY, cylZ, ball, hitProxy, handwheel, crank } = kit;
    const root = new THREE.Group();
    scene.add(root);
    apiRef.current.machineModel = { root, name: L('Vodorovná obrážačka', 'Shaping machine') };
    const G = {};
    const grp = (k, parent = root) => {
      const g = new THREE.Group();
      g.userData.part = k;
      parent.add(g);
      G[k] = g;
      return g;
    };
    const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

    // ---------- podstavec s motorom ----------
    const base = grp('podstavec');
    box(base, -7.4, -0.6, 0, 0.5, -2.0, 2.0, M.greenDark);
    box(base, -0.6, 3.6, 0, 0.5, -3.2, 3.2, M.greenDark); // predná časť nesie opierku stola
    box(base, -7.3, 3.5, 0.5, 0.56, -1.9, 1.9, M.green);
    box(base, 2.05, 2.75, 0.5, 0.54, -3.1, 3.1, M.wayDark); // vedenie pätky opierky
    box(base, -8.3, -7.2, 0.5, 0.75, -0.7, 0.7, M.greenDeep); // konzola motora
    cylX(base, 0.55, 0.55, -8.4, -7.2, 1.3, 0, M.green, 28); // elektromotor 2,2 kW
    cylX(base, 0.5, 0.45, -8.62, -8.4, 1.3, 0, M.greenDark, 28);
    box(base, -7.9, -7.5, 1.8, 2.05, -0.25, 0.25, M.greenDark); // svorkovnica
    // ---------- stojan: bok na strane obsluhy má okno ku kulise ----------
    const col = grp('stojan');
    box(col, -7.0, -6.8, 0.5, 8.4, -1.5, 1.5, M.green);
    box(col, -0.8, -0.6, 0.5, 8.4, -1.5, 1.5, M.green);
    box(col, -7.0, -0.6, 8.2, 8.4, -1.5, 1.5, M.green);
    box(col, -7.0, -0.6, 0.5, 8.4, -1.5, -1.3, M.green);
    box(col, -6.8, -0.8, 0.6, 8.2, -1.3, -1.25, M.inner); // tmavá vnútorná stena
    box(col, -6.8, -6.2, 0.5, 8.2, 1.3, 1.5, M.green);
    box(col, -3.0, -0.8, 0.5, 8.2, 1.3, 1.5, M.green);
    box(col, -6.2, -3.0, 0.5, 1.2, 1.3, 1.5, M.green);
    box(col, -6.2, -3.0, 7.8, 8.2, 1.3, 1.5, M.green);
    const cover = box(col, -6.2, -3.0, 1.2, 7.8, 1.42, 1.5, M.green); // bočný kryt kulisy
    box(col, -7.1, -0.5, 8.2, 8.3, -1.6, 1.6, M.greenDark); // horná rímsa stojana
    box(col, -7.0, -0.6, 8.3, 8.46, -1.1, -0.8, M.ways);
    box(col, -7.0, -0.6, 8.3, 8.46, 0.8, 1.1, M.ways); // vedenia smykadla
    for (let i = 0; i < 7; i++) box(col, -7.02, -7.0, 1.0 + i * 0.2, 1.08 + i * 0.2, -0.9, 0.9, M.inner); // vetranie
    // zaoblená skriňa prevodovky na zadnej strane
    cylZ(col, 1.2, 1.2, -1.95, -1.5, -5.0, 3.2, M.green, 40);
    cylZ(col, 1.22, 1.22, -1.98, -1.93, -5.0, 3.2, M.greenDark, 40);
    cylZ(col, 0.62, 0.58, -2.22, -1.98, -5.0, 3.2, M.green, 32);
    // zvislé vedenia priečnika na čele stojana
    box(col, -0.62, -0.42, 0.56, 8.2, -1.15, -0.7, M.wayDark);
    box(col, -0.62, -0.42, 0.56, 8.2, 0.7, 1.15, M.wayDark);
    // ---------- kulisový mechanizmus ----------
    const kul = grp('kulisa', col);
    const bull = new THREE.Group();
    bull.position.set(CX, CY, 0.3);
    kul.add(bull);
    cylZ(bull, 1.75, 1.75, -0.14, 0.14, 0, 0, M.gear, 48);
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * TAU,
        t = add(bull, new THREE.BoxGeometry(0.12, 0.14, 0.26), M.gear, Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0);
      t.rotation.z = a;
    }
    box(bull, -0.09, 0.09, 0.05, 1.5, 0.14, 0.17, M.inner); // radiálna drážka čapu
    const pin = cylZ(bull, 0.13, 0.13, 0.14, 0.42, 0, 1, M.steel, 16);
    const pinion = new THREE.Group();
    pinion.position.set(CX + 2.25, CY - 0.55, 0.3);
    kul.add(pinion);
    cylZ(pinion, 0.42, 0.42, -0.12, 0.12, 0, 0, M.steelDark, 20);
    box(pinion, -0.05, 0.05, -0.45, 0.45, -0.13, 0.13, M.inner);
    const lnk = new THREE.Group();
    lnk.position.set(CX, PY, 0.62);
    kul.add(lnk);
    box(lnk, -0.24, 0.24, 0, SH_K.Lk - 0.1, -0.09, 0.09, M.steelDark);
    box(lnk, -0.08, 0.08, 0.6, SH_K.Lk - 0.5, 0.09, 0.1, M.inner);
    cylZ(kul, 0.2, 0.2, 0.45, 0.8, CX, PY, M.steel, 16);
    const stone = add(kul, new THREE.BoxGeometry(0.2, 0.36, 0.16), M.black); // kameň v kulise
    const topBlock = add(kul, new THREE.BoxGeometry(0.5, 0.3, 0.3), M.steelDark);
    // ---------- strana obsluhy: skriňa voliča zdvihov, rozvádzač, joystick ----------
    // zaoblená skriňa prevodovky s čiernym voličom 8 stupňov navrchu
    cylY(col, 0.5, 0.5, 2.0, 4.2, -1.85, 1.95, M.green, 32);
    box(col, -2.35, -1.35, 2.0, 4.2, 1.5, 1.95, M.green);
    cylY(col, 0.53, 0.53, 4.2, 4.28, -1.85, 1.95, M.greenDark, 32);
    const dialG = new THREE.Group();
    dialG.position.set(-1.85, 4.28, 1.95);
    dialG.rotation.x = -Math.PI / 2; // lokálna os Z smeruje hore
    col.add(dialG);
    if (typeof document !== 'undefined') {
      const tex = mkTex(
        256,
        256,
        (g, w) => {
          g.fillStyle = '#7d939d';
          g.fillRect(0, 0, w, w);
          g.fillStyle = '#f2f2ee';
          g.font = 'bold 26px sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          SHAPER_SPEEDS.forEach((n, i) => {
            const a = SH_SPEED_ANG[i],
              px = -Math.sin(a) * 0.8,
              py = Math.cos(a) * 0.8;
            g.fillText(String(n), ((px + 1) / 2) * w, (1 - (py + 1) / 2) * w);
          });
        },
        1,
        1,
      );
      add(
        dialG,
        new THREE.CircleGeometry(0.5, 40),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
        0,
        0,
        0.002,
      );
    }
    const levN = new THREE.Group();
    dialG.add(levN);
    cylZ(levN, 0.25, 0.22, 0, 0.14, 0, 0, M.black, 32);
    box(levN, -0.05, 0.05, 0, 0.36, 0.14, 0.2, M.black); // rukoväť voliča
    box(levN, -0.015, 0.015, 0.2, 0.34, 0.2, 0.205, M.white); // ukazovateľ
    hitProxy(levN, 0.28, 0, 0.1, 0.12);
    // rozvádzač: otočný hlavný vypínač GANZ, tlačidlá
    const box2 = grp('rozvadzac', col);
    box(box2, -2.85, -1.05, 4.95, 6.6, 1.5, 1.64, M.green);
    box(box2, -2.8, -1.1, 5.0, 6.55, 1.64, 1.65, M.greenDark);
    box(box2, -2.15, -1.45, 6.38, 6.5, 1.65, 1.66, M.white); // štítok
    const pbtn = (x, y, m) => {
      const g = new THREE.Group();
      g.position.set(x, y, 1.7);
      box2.add(g);
      cylZ(g, 0.11, 0.11, 0, 0.07, 0, 0, m, 20);
      hitProxy(g, 0.15, 0, 0, 0.05);
      return g;
    };
    box(box2, -1.72, -1.28, 5.45, 6.2, 1.65, 1.7, M.black); // tlačidlová skrinka
    const bStart = pbtn(-1.5, 6.0, M.white),
      bStop = pbtn(-1.5, 5.65, M.red);
    const lampRun = std(0x1f5f33, 0.4, 0.1);
    ball(box2, 0.06, -1.5, 5.35, 1.66, lampRun);
    const eStop = new THREE.Group();
    eStop.position.set(-2.3, 5.3, 1.65);
    box2.add(eStop);
    box(box2, -2.55, -2.05, 5.05, 5.55, 1.65, 1.66, M.yellow);
    cylZ(eStop, 0.08, 0.08, 0, 0.07, 0, 0, M.steelDark, 16);
    cylZ(eStop, 0.17, 0.16, 0.07, 0.15, 0, 0, M.red, 24);
    hitProxy(eStop, 0.22, 0, 0, 0.1);
    const mainSw = new THREE.Group();
    mainSw.position.set(-2.3, 6.0, 1.67);
    box2.add(mainSw);
    cylZ(box2, 0.24, 0.24, 1.65, 1.67, -2.3, 6.0, M.white, 28);
    cylZ(mainSw, 0.15, 0.15, 0, 0.08, 0, 0, M.black, 24);
    box(mainSw, -0.05, 0.05, -0.24, 0.24, 0.08, 0.2, M.red); // červená rukoväť GANZ
    // kľuka dĺžky zdvihu (štvorhran na boku stojana)
    cylZ(col, 0.08, 0.08, 1.5, 1.62, -1.8, 7.3, M.steel, 4);
    const crS = crank(col, 0.32, -1.8, 7.3, 1.66);
    // krížový joystick posuvov na kulise so štrbinou v tvare kríža
    box(col, -1.25, -0.72, 4.48, 5.02, 1.5, 1.62, M.greenDark);
    box(col, -1.2, -0.77, 4.72, 4.78, 1.62, 1.625, M.black);
    box(col, -1.015, -0.955, 4.53, 4.97, 1.62, 1.625, M.black);
    const jsP = new THREE.Group();
    jsP.position.set(-0.985, 4.75, 1.62);
    col.add(jsP);
    cylZ(jsP, 0.08, 0.05, 0, 0.07, 0, 0, M.black, 16);
    cylZ(jsP, 0.035, 0.03, 0.05, 0.46, 0, 0, M.steel, 12);
    ball(jsP, 0.08, 0, 0, 0.5, M.black);
    hitProxy(jsP, 0.16, 0, 0, 0.42);
    // kľuka zvislého posuvu stola
    cylZ(col, 0.08, 0.08, 1.5, 1.62, -1.0, 1.7, M.steel, 4);
    const crY = crank(col, 0.3, -1.0, 1.7, 1.66);
    // ---------- rúrkové smykadlo s nožovou hlavou ----------
    const ram = grp('smykadlo');
    box(ram, -6.4, 0, 8.46, 8.85, -0.7, 0.7, M.green); // spodok s rybinovým vedením
    cylX(ram, 0.55, 0.55, -6.4, 0, 9.1, 0, M.green, 36);
    cylX(ram, 0.56, 0.56, -6.43, -6.4, 9.1, 0, M.greenDark, 36);
    // bočná lišta s hviezdicovými maticami upínania polohy
    box(ram, -6.2, -0.3, 8.95, 9.2, -0.84, -0.62, M.wayDark);
    [-4.9, -2.1].forEach((x) => {
      cylZ(ram, 0.05, 0.05, -0.98, -0.84, x, 9.07, M.steel, 8);
      cylZ(ram, 0.13, 0.13, -1.05, -0.97, x, 9.07, M.black, 5);
    });
    // navrchu: puzdro skrutky polohy zdvihu so štvorhranom a upínacia páka
    cylY(ram, 0.2, 0.2, 9.5, 9.78, -2.6, 0.15, M.greenDark, 24);
    const posH = new THREE.Group();
    posH.position.set(-2.6, 9.78, 0.15);
    posH.rotation.x = -Math.PI / 2;
    ram.add(posH);
    cylZ(posH, 0.06, 0.06, 0, 0.08, 0, 0, M.steel, 4);
    const crP = crank(posH, 0.26, 0, 0, 0.06);
    cylY(ram, 0.07, 0.07, 9.55, 9.75, -3.5, -0.2, M.steel, 10);
    box(ram, -3.5, -3.0, 9.71, 9.77, -0.23, -0.17, M.steel);
    ball(ram, 0.07, -2.95, 9.74, -0.2, M.black);
    box(ram, -1.6, -1.1, 9.4, 9.62, -0.3, 0.3, M.greenDark); // kryt pred hlavou
    const head = grp('hlava', ram);
    cylX(head, 0.6, 0.6, 0, 0.12, 9.0, 0, M.greenDark, 32); // otočná doska hlavy (±60°)
    box(head, 0.12, 0.34, 7.95, 9.6, -0.32, 0.32, M.green); // vedenie suportu
    cylY(head, 0.17, 0.17, 9.6, 9.95, 0.23, 0, M.green, 20); // puzdro skrutky prísuvu
    box(head, 0.38, 0.4, 9.7, 9.85, -0.06, 0.06, M.yellow);
    const slide = new THREE.Group();
    head.add(slide);
    box(slide, 0.34, 0.56, 7.85, 9.25, -0.28, 0.28, M.greenDark);
    const hwG = new THREE.Group();
    hwG.position.set(0.23, 10.08, 0);
    hwG.rotation.x = -Math.PI / 2;
    head.add(hwG);
    cylY(head, 0.05, 0.05, 9.95, 10.08, 0.23, 0, M.steel, 10);
    const wD = handwheel(hwG, 0.26, 0, 0, 0, 'z', 0.16);
    const clap = new THREE.Group();
    clap.position.set(0.56, 7.9, 0);
    slide.add(clap);
    box(clap, -0.36, 0.08, -0.56, 0, -0.27, 0.27, M.green); // sklopná doska
    cylX(clap, 0.07, 0.07, 0.08, 0.1, -0.28, 0, M.inner, 16);
    box(clap, -0.28, -0.02, -0.52, -0.12, 0.27, 0.32, M.steelDark); // nožový držiak
    cylZ(clap, 0.04, 0.04, 0.32, 0.38, -0.15, -0.3, M.black, 8);
    const toolG = new THREE.Group();
    clap.add(toolG);
    const buildTool = (id) => {
      while (toolG.children.length) {
        const o = toolG.children.pop();
        o.geometry.dispose();
      }
      const t = SHAPER_TOOLS[id],
        w = Math.max(0.03, t.w / 100);
      box(toolG, -0.19, -0.07, -0.82, -0.2, -0.06, 0.06, M.hss);
      box(toolG, -0.16, -0.04, -0.95, -0.8, -w / 2, w / 2, M.hss);
    };
    buildTool(c.tool);
    // ---------- priečnik (zvisle prestaviteľný), skriňový stôl, opierka, zverák ----------
    const rail = new THREE.Group();
    rail.userData.part = 'stol';
    root.add(rail);
    box(rail, -0.45, -0.1, TT - 1.45, TT - 0.25, -3.6, 3.6, M.greenDark);
    box(rail, -0.1, -0.06, TT - 0.52, TT - 0.3, -3.6, 3.6, M.wayDark);
    box(rail, -0.1, -0.06, TT - 1.4, TT - 1.18, -3.6, 3.6, M.wayDark);
    cylZ(rail, 0.06, 0.06, 3.6, 3.68, -0.27, TT - 0.85, M.steel, 4);
    const crZ = crank(rail, 0.36, -0.27, TT - 0.85, 3.7); // kľuka priečneho posuvu
    const tbl = grp('stol');
    box(tbl, -0.06, 0.15, TT - 1.6, TT - 0.1, -1.0, 1.0, M.greenDark); // sane na priečniku
    box(tbl, 0.15, 3.15, TT - 3.35, TT - 0.04, -2.0, 2.0, M.green); // skriňový stôl 400 × 300 × 335 mm
    box(tbl, 0.15, 3.15, TT - 0.04, TT, -2.0, 2.0, M.tableTop);
    [-1.2, -0.4, 0.4, 1.2].forEach((z) => box(tbl, 0.15, 3.15, TT - 0.01, TT + 0.004, z - 0.07, z + 0.07, M.inner));
    [0.8, 1.55, 2.3].forEach((dy) => box(tbl, 3.15, 3.154, TT - dy - 0.06, TT - dy + 0.06, -1.95, 1.95, M.inner));
    [0.8, 1.55].forEach((dy) =>
      [-1, 1].forEach((s) =>
        box(tbl, 0.2, 3.1, TT - dy - 0.06, TT - dy + 0.06, s * 2.0 - 0.002, s * 2.0 + 0.002, M.inner),
      ),
    );
    // teleskopická opierka stola s pätkou na vedení podstavca
    cylY(tbl, 0.24, 0.24, TT - 3.55, TT - 3.35, 2.4, 0, M.greenDark, 20);
    const sup = add(tbl, new THREE.CylinderGeometry(0.15, 0.15, 1, 16), M.steel, 2.4, 0, 0);
    const supFoot = add(tbl, new THREE.BoxGeometry(0.7, 0.08, 0.7), M.greenDark, 2.4, 0, 0);
    const vise = grp('zverak', tbl);
    const wk = { L: 1.6, W: 0.8, H: 0.5, par: 0.1 };
    let hf = null,
      jawM = null;
    box(vise, VX - 1.2, VX + 1.2, TT, TT + 0.35, -0.9, 0.9, M.steelDark);
    const jawF = box(vise, VX - 1.0, VX + 1.0, TT + 0.35, TT + JAW, -1, -0.8, M.steelDark);
    cylZ(vise, 0.07, 0.07, 0.9, 1.35, VX, TT + 0.2, M.steel, 10);
    const parL = box(vise, VX - 0.7, VX + 0.7, TT + 0.35, TT + 0.45, -0.3, -0.2, M.steel),
      parR = box(vise, VX - 0.7, VX + 0.7, TT + 0.35, TT + 0.45, 0.2, 0.3, M.steel);
    // spodok obrobku voči stolu (lokálne) a v scéne (so zvislou polohou stola)
    const wbLocal = () => TT + 0.35 + wk.par;
    const workBottom = () => wbLocal() + st.ty;
    const makeWork = () => {
      if (hf) {
        vise.remove(hf.mesh);
        hf.dispose();
      }
      if (jawM) {
        vise.remove(jawM);
        jawM.geometry.dispose();
      }
      wk.par = Math.max(0.05, JAW - 0.35 + 0.15 - wk.H); // obrobok vyčnieva nad čeľuste aspoň 15 mm
      const NX = Math.round(wk.L * 50),
        NZ = Math.round(wk.W * 200);
      hf = createHeightField({ NX, NZ, W: wk.L, D: wk.W, H: wk.H, raw: 0x585d62, cut: 0xdfe4e8, mat: M.work });
      hf.mesh.position.set(VX, wbLocal(), 0);
      hf.mesh.userData.part = 'obrobok';
      vise.add(hf.mesh);
      G.obrobok = hf.mesh;
      jawF.position.z = -wk.W / 2 - 0.1;
      jawM = box(vise, VX - 1.0, VX + 1.0, TT + 0.35, TT + JAW, wk.W / 2, wk.W / 2 + 0.2, M.steelDark);
      [parL, parR].forEach((p, i) => {
        p.scale.set(Math.min(1, wk.L / 1.5), Math.max(0.1, wk.par / 0.1), 1);
        p.position.set(VX, TT + 0.35 + wk.par / 2, (i ? 1 : -1) * (wk.W / 2 - 0.1));
      });
    };
    makeWork();
    const chips = createParticles(scene, new THREE.TorusGeometry(0.02, 0.006, 4, 8, 4.2), M.chip, 260);
    const lamp = createLamp(scene, col, kit, M, {
      base: v3(-1.0, 8.3, -1.55),
      elbow: v3(0.2, 10.2, -1.9),
      head: v3(1.0, 9.4, -1.45),
      aim: v3(VX, TT + 0.8, 0),
      angle: 0.5,
      power: 2.6,
    });

    // ---------- stav ----------
    const st = {
      phi: 0,
      w: 0,
      ram: 0,
      d: c.d / 100,
      tz: c.tz / 100,
      ty: c.ty / 100,
      lift: 0,
      fwd: true,
      msg: null,
      cutT: -9,
      last: null,
      cuts: 0,
      fed: false,
      short: false,
    };
    let t = 0,
      last = performance.now(),
      teleT = 0,
      dirty = false,
      lastBuild = 0,
      chipAcc = 0;
    const flags = {};
    const say = (text, kind = 'warn') => {
      st.msg = { text, kind, until: t + 2.8 };
    };
    const sayOnce = (key, cond, text, kind) => {
      if (cond && !flags[key]) say(text, kind);
      flags[key] = cond;
    };
    const tool = () => SHAPER_TOOLS[c.tool] || SHAPER_TOOLS.ubr;
    const rOf = () => crankR(clamp(c.S, SHAPER.S[0], SHAPER.S[1]) / 100);
    // špička noža voči obrobku: [x od stredu, z od stredu, y od spodku obrobku]
    const tipRel = (ramX, d, tz, lift = 0, ty = st.ty) => [
      ramX + TIP_DX + lift * 0.9 - VX,
      -tz,
      TIP_Y0 - d + lift * 0.1 - wbLocal() - ty,
    ];
    const ramFront = (phi) => CX + P0 + c.pos / 100 + ramPos(phi, rOf()).x;
    // najväčšie vniknutie noža do materiálu v pásme x0 – x1
    const pen = (x0, x1, rz, ry) => {
      let m = -1;
      const T = tool();
      hf.eachRect(x0, x1, rz - 0.2, rz + 0.2, (k, x, z) => {
        const p = hf.hgt[k] - (ry + toolLift(T, (z - rz) * 100) / 100);
        if (p > m) m = p;
      });
      return m;
    };
    const cut = (x0, x1, rz, ry) => {
      let rem = 0;
      const T = tool();
      hf.cutRect(x0, x1, rz - 0.2, rz + 0.2, (k, x, z) => {
        const lim = Math.max(0, ry + toolLift(T, (z - rz) * 100) / 100);
        if (hf.hgt[k] > lim + 1e-7) {
          rem += hf.hgt[k] - lim;
          hf.hgt[k] = lim;
          hf.mask[k] = 1;
        }
      });
      return rem;
    };
    // čeľuste zveráka: nôž pod hornou hranou čeľustí v ich priečnom pásme
    const hitsJaw = (rx, rz, ry) =>
      ry + wbLocal() < TT + JAW + 0.005 &&
      Math.abs(rx) < 1.05 &&
      Math.abs(rz) > wk.W / 2 - 0.004 &&
      Math.abs(rz) < wk.W / 2 + 0.22;

    // ---------- pohľady, popisy, výber ----------
    const anchors = {
      podstavec: () => v3(2.6, 0.55, 1.9),
      stojan: () => v3(-6.6, 8.5, 1.5),
      kulisa: () => v3(CX + 0.9, CY + 1.9, 0.9),
      smykadlo: () => v3(st.ram - 3.2, 9.6, 0.6),
      hlava: () => v3(st.ram + 0.7, 9.2, 0.35),
      stol: () => v3(3.15, TT - 0.6 + st.ty, st.tz + 2.0),
      zverak: () => v3(VX + 1.1, TT + 0.5 + st.ty, st.tz + 0.9),
      obrobok: () => v3(VX + 0.5, workBottom() + wk.H + 0.05, st.tz),
      rozvadzac: () => v3(-1.95, 6.6, 1.65),
    };
    const views = {
      celok: () => [
        [8.5, 12, 15],
        [-1.8, 5.5, 0],
      ],
      noz: () => [[VX + 2.4, TT + 3.3 + st.ty, st.tz + 3.4], [VX + 0.1, TT + 1.0 + st.ty, st.tz], true],
      kulisa: () => [[CX + 0.6, 5.2, 9.5], [CX, 5.0, 0.3], true],
      zhora: () => [[VX - 0.5, 15.5, 2.5], [VX - 0.5, TT, 0], true],
      panel: () => [[-0.4, 6.4, 7.6], [-1.6, 4.6, 1.6], true],
    };
    const insp = createInspector({
      dom,
      mount,
      camera,
      root,
      G,
      anchors,
      views,
      labelEls: Array.from(layer.querySelectorAll('[data-part]')),
      enabled: () => !c.manual && !c.unclamped,
      onPick: (k) => apiRef.current.onPick(k),
      blockPick: () => ctrl.isUsed() || c.unclamped,
      onHL: () => ctrl.invalidate(),
    });
    const ctrl = createControls({ dom, mount, camera, root, tipEl, c, getT: () => t, getHL: insp.hl });
    const { push, pend } = ctrl;
    apiRef.current.view = (n) => insp.goView(n, false);
    apiRef.current.measure = () => ({ info: hfInfo(hf) });
    apiRef.current.save = () =>
      c.unclamped
        ? null
        : { v: 1, wk: { L: wk.L, W: wk.W, H: wk.H }, NX: hf.NX, NZ: hf.NZ, hgt: toB64(hf.hgt), mask: toB64(hf.mask) };
    apiRef.current.load = (r) => {
      if (!r || r.v !== 1) return false;
      push('bL', Math.round(r.wk.L * 100));
      push('bW', Math.round(r.wk.W * 100));
      push('bH', Math.round(r.wk.H * 100));
      if (!apiRef.current.newBlank()) return false;
      if (hf.NX !== r.NX || hf.NZ !== r.NZ) return false;
      hf.hgt.set(fromB64(r.hgt, Float32Array));
      hf.mask.set(fromB64(r.mask, Uint8Array));
      hf.rebuild(true);
      return true;
    };
    apiRef.current.exportStl = () => exportStl(hf.mesh);
    apiRef.current.snapshot = snapshot;
    apiRef.current.exportStep = async () => {
      if (c.running || c.drive || c.wheel || c.work)
        throw new Error(
          L('Najprv zastav stroj a potom exportuj obrobok.', 'Stop the machine before exporting the workpiece.'),
        );
      return exportStep(hf.mesh);
    };
    const running = () => st.w > 0.05;
    const wi = createWorkInspect({
      scene,
      camera,
      dom,
      insp,
      c,
      getObj: () => hf.mesh,
      getSpot: () => v3(2.6, 8.4, 4.2),
      onState: (v) => {
        push('unclamped', v);
        push('manual', c.manual);
      },
    });
    apiRef.current.toggleWork = () => {
      if (wi.phase() === 'in' && (c.run || running())) {
        say(
          L(
            'Obrobok sa vyberá len pri stojacom stroji.',
            'The workpiece can only be removed with the machine stopped.',
          ),
        );
        return;
      }
      if (!wi.toggle())
        say(L('Počkaj, kým sa dokončí pohyb polotovaru.', 'Wait until the workpiece movement finishes.'), 'info');
    };
    apiRef.current.newBlank = () => {
      if (c.unclamped) {
        say(L('Najprv upni polotovar späť.', 'Clamp the workpiece back first.'));
        return false;
      }
      if (c.run || running()) {
        say(
          L(
            'Polotovar sa mení len pri stojacom stroji.',
            'The workpiece can only be changed with the machine stopped.',
          ),
        );
        return false;
      }
      wk.L = c.bL / 100;
      wk.W = c.bW / 100;
      wk.H = c.bH / 100;
      makeWork();
      st.last = null;
      // nôž nad nový obrobok
      const [rx, rz, ry] = tipRel(st.ram, st.d, st.tz);
      if (Math.abs(rx) < wk.L / 2 + 0.03 && pen(rx - 0.02, rx + 0.02, rz, ry) > 0) {
        st.d = Math.max(0, TIP_Y0 - workBottom() - wk.H - 0.1);
        push('d', Math.round(st.d * 1000) / 10);
      }
      say(L('Vo zveráku je nový polotovar.', 'A new workpiece is in the vise.'), 'info');
      return true;
    };
    apiRef.current.setTool = (id) => {
      if (c.run || running()) {
        say(L('Nôž sa mení len pri stojacom stroji.', 'The tool can only be changed with the machine stopped.'));
        return false;
      }
      buildTool(id);
      return true;
    };

    // ---------- ručné ovládanie ----------
    const needPower = (fn) => () => {
      if (!c.power) say(L('Najprv zapni hlavný vypínač.', 'Switch on the main switch first.'));
      else fn();
    };
    const stopped = (what) => {
      if (c.run || running()) {
        say(L(`${what} sa nastavuje len pri stojacom stroji.`, `${what} is only set with the machine stopped.`));
        return false;
      }
      return true;
    };
    ctrl.reg(
      {
        type: 'lever',
        angles: [0, -Math.PI / 2],
        minR: 0.2,
        label: LL('Hlavný vypínač', 'Main switch'),
        hint: LL('0 = vypnuté, I = zapnuté.', '0 = off, I = on.'),
        getIdx: () => (c.power ? 1 : 0),
        onSet: (i) => {
          push('power', i === 1);
          if (!i) push('run', false);
        },
        read: () => (c.power ? 'I' : '0'),
      },
      mainSw,
    );
    ctrl.reg(
      {
        type: 'button',
        label: LL('ŠTART', 'START'),
        hint: LL('Rozbehne motor – smykadlo sa začne pohybovať.', 'Starts the motor – the ram begins to move.'),
        action: needPower(() => push('run', true)),
      },
      bStart,
    );
    ctrl.reg(
      {
        type: 'button',
        label: LL('STOP', 'STOP'),
        hint: LL('Zastaví motor.', 'Stops the motor.'),
        action: () => push('run', false),
      },
      bStop,
    );
    ctrl.reg(
      {
        type: 'button',
        label: LL('Núdzový STOP', 'Emergency STOP'),
        hint: LL('Okamžite zastaví stroj a vypne posuv.', 'Stops the machine at once and the feed.'),
        action: () => {
          push('run', false);
          push('js', '0');
          say(L('Núdzové zastavenie.', 'Emergency stop.'), 'danger');
        },
      },
      eStop,
    );
    ctrl.reg(
      {
        type: 'lever',
        angles: SH_SPEED_ANG,
        minR: 0.25,
        label: LL('Volič počtu dvojzdvihov', 'Stroke-rate selector'),
        hint: LL(
          'Čierny volič navrchu skrine: 8 stupňov 14 – 160 dvojzdvihov za minútu, preraďuje sa pri stojacom stroji.',
          'Black selector on top of the gearbox: 8 steps 14 – 160 double strokes per minute, shifted with the machine stopped.',
        ),
        getIdx: () => logNear(SHAPER_SPEEDS, c.n),
        onSet: (i) => {
          if (stopped(L('Počet zdvihov', 'The stroke rate'))) push('n', SHAPER_SPEEDS[i]);
        },
        read: () => `${c.n} / min`,
      },
      levN,
    );
    ctrl.reg(
      {
        type: 'wheel',
        minR: 0.25,
        inc: -1,
        label: LL('Dĺžka zdvihu', 'Stroke length'),
        hint: LL(
          'Štvorhran na boku stojana posúva čap na kolese kulisy. Len pri stojacom stroji.',
          'The square shaft on the column side moves the crank pin. Only with the machine stopped.',
        ),
        guard: () => stopped(L('Zdvih', 'The stroke')),
        turn: (d) => push('S', clamp(Math.round(c.S - d * 20), SHAPER.S[0], SHAPER.S[1])),
        read: () => `${c.S} mm`,
      },
      crS,
    );
    ctrl.reg(
      {
        type: 'wheel',
        minR: 0.3,
        inc: -1,
        label: LL('Kľuka priečneho posuvu stola', 'Table cross-feed crank'),
        hint: LL('1 otáčka = 5 mm.', '1 turn = 5 mm.'),
        turn: (d) => push('tz', clamp(Math.round((c.tz - (d * 5) / TAU) * 10) / 10, SHAPER.tz[0], SHAPER.tz[1])),
        read: () => `Z ${(st.tz * 100).toFixed(1)} mm`,
      },
      crZ,
    );
    ctrl.reg(
      {
        type: 'wheel',
        minR: 0.2,
        inc: -1,
        label: LL('Koliesko prísuvu noža', 'Tool down-feed handwheel'),
        hint: LL(
          'V smere hodinových ručičiek nôž klesá. 1 otáčka = 4 mm, dielik 0,04 mm, jemný prísuv hlavy 80 mm.',
          'Clockwise lowers the tool. 1 turn = 4 mm, one division 0.04 mm, fine head feed 80 mm.',
        ),
        turn: (d) => push('d', clamp(Math.round((c.d - (d * 4) / TAU) * 100) / 100, SHAPER.d[0], SHAPER.d[1])),
        read: () => `${(st.d * 100).toFixed(2)} mm`,
      },
      wD,
    );
    const jsK = {
      type: 'lever',
      angles: JS_ANG,
      minR: 0.2,
      label: LL('Krížový joystick posuvov', 'Cross feed joystick'),
      hint: LL(
        'Vľavo / vpravo: pri bežiacom smykadle posuv stola o nastavený krok na každý dvojzdvih, pri stojacom rýchloposuv 1300 mm/min. Hore / dole: rýchloposuv stola 356 mm/min (len pri stojacom smykadle).',
        'Left / right: with the ram running the table feeds by the set step on every double stroke, with the ram stopped it traverses at 1300 mm/min. Up / down: table rapid 356 mm/min (only with the ram stopped).',
      ),
      getIdx: () => Math.max(0, JS_POS.indexOf(c.js)),
      onSet: (i) => push('js', JS_POS[i]),
      read: () => jsText(c.js),
    };
    ctrl.reg(jsK, jsP);
    ctrl.reg(
      {
        type: 'wheel',
        minR: 0.25,
        inc: -1,
        label: LL('Kľuka zvislého posuvu stola', 'Table elevating crank'),
        hint: LL(
          '1 otáčka = 4 mm. Rýchlejšie stôl prestavíš joystickom hore / dole.',
          '1 turn = 4 mm. The joystick up / down moves the table faster.',
        ),
        turn: (d) => push('ty', clamp(Math.round((c.ty + (d * 4) / TAU) * 10) / 10, SHAPER.ty[0], SHAPER.ty[1])),
        read: () => `Y ${(st.ty * 100).toFixed(1)} mm`,
      },
      crY,
    );
    ctrl.reg(
      {
        type: 'wheel',
        minR: 0.2,
        inc: -1,
        label: LL('Poloha zdvihu', 'Stroke position'),
        hint: LL(
          'Štvorhran navrchu smykadla posúva smykadlo voči kulise. Len pri stojacom stroji.',
          'The square shaft on top of the ram shifts the ram against the link. Only with the machine stopped.',
        ),
        guard: () => stopped(L('Poloha zdvihu', 'The stroke position')),
        turn: (d) => push('pos', clamp(Math.round(c.pos - d * 10), -150, 150)),
        read: () => `${c.pos > 0 ? '+' : ''}${c.pos} mm`,
      },
      crP,
    );
    ctrl.reg(
      {
        type: 'button',
        still: true,
        label: LL('Pracovná lampa', 'Work lamp'),
        hint: LL('Klik zapne alebo vypne lampu.', 'Click to switch the lamp on or off.'),
        action: () => push('light', !c.light),
      },
      lamp.shade,
    );
    insp.goView('celok', true);

    // ---------- hlavná slučka ----------
    let raf;
    const tmp = v3(0, 0, 0);
    const loop = (nowMs) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (nowMs - last) / 1000);
      last = nowMs;
      t += dt;
      wi.update(dt);
      if (!c.power && c.run) push('run', false);
      const r = rOf(),
        wTarget = c.run && c.power ? (c.n / 60) * TAU : 0;
      st.w = approach(st.w, wTarget, (wTarget > st.w ? 3 : 6) * dt);

      // ručné polohy: prísuv a priečny posuv s kontrolou dotyku (pri stojacom stroji nôž nevnikne do materiálu)
      // krížový joystick: rýchloposuvy stola pri stojacom smykadle (cieľ sa posúva, kým ho stôl stíha)
      const h = jsH(c.js),
        vY = jsV(c.js);
      if (vY && (c.run || running())) {
        push('js', '0');
        say(
          L(
            'Zvislý rýchloposuv stola len pri stojacom smykadle.',
            'The vertical table rapid works only with the ram stopped.',
          ),
        );
      } else if ((h || vY) && !c.power) {
        push('js', '0');
        say(L('Najprv zapni hlavný vypínač.', 'Switch on the main switch first.'));
      } else if (h && !c.run && !running() && Math.abs(c.tz / 100 - st.tz) < 0.02) {
        const nz = clamp(c.tz + (h * SHAPER.rapidZ * dt) / 60, SHAPER.tz[0], SHAPER.tz[1]);
        if (nz === c.tz) {
          push('js', '0');
          say(L('Stôl je na konci priečnika.', 'The table is at the end of the rail.'), 'info');
        } else {
          c.tz = nz;
          pend.tz = Math.round(nz * 10) / 10;
        }
      } else if (vY && Math.abs(c.ty / 100 - st.ty) < 0.02) {
        const ny = clamp(c.ty + (vY * SHAPER.rapidY * dt) / 60, SHAPER.ty[0], SHAPER.ty[1]);
        if (ny === c.ty) {
          push('js', '0');
          say(L('Stôl je v krajnej výške.', 'The table is at its height limit.'), 'info');
        } else {
          c.ty = ny;
          pend.ty = Math.round(ny * 10) / 10;
        }
      }
      const dNew = approach(st.d, clamp(c.d, SHAPER.d[0], SHAPER.d[1]) / 100, 0.6 * dt),
        zNew = approach(st.tz, clamp(c.tz, SHAPER.tz[0], SHAPER.tz[1]) / 100, 0.8 * dt),
        yNew = approach(st.ty, clamp(c.ty, SHAPER.ty[0], SHAPER.ty[1]) / 100, 0.3 * dt);
      if (dNew !== st.d || zNew !== st.tz || yNew !== st.ty) {
        const [rx, rz0, ry0] = tipRel(st.ram, st.d, st.tz),
          inX = Math.abs(rx) < wk.L / 2 + 0.005;
        const p0 = inX && !c.unclamped ? pen(rx - 0.02, rx + 0.02, rz0, ry0) : -1;
        const okAt = (d, z, y) => {
          const [, rz, ry] = tipRel(st.ram, d, z, 0, y);
          if (hitsJaw(rx, rz, ry)) return 'jaw';
          if (!inX || c.unclamped) return null;
          const p = pen(rx - 0.02, rx + 0.02, rz, ry);
          return p <= Math.max(0, p0) + 1e-6 ? null : 'mat';
        };
        let why = okAt(dNew, zNew, yNew);
        if (!why) {
          st.d = dNew;
          st.tz = zNew;
          st.ty = yNew;
        } else {
          if (!okAt(st.d, zNew, st.ty)) st.tz = zNew;
          if (!okAt(dNew, st.tz, st.ty)) st.d = dNew;
          if (!okAt(st.d, st.tz, yNew)) st.ty = yNew;
          if (why === 'mat')
            sayOnce(
              'matStill',
              true,
              L(
                'Nôž je nad obrobkom – pri stojacom smykadle sa do materiálu nezareže. Vyjdi smykadlom za obrobok alebo spusti stroj.',
                'The tool is over the work – with the ram stopped it cannot cut into the material. Move the ram past the work or start the machine.',
              ),
              'warn',
            );
          if (why === 'jaw')
            sayOnce(
              'jawStill',
              true,
              L('Nôž by narazil do čeľuste zveráka.', 'The tool would hit the vise jaw.'),
              'danger',
            );
        }
        if (!why) {
          flags.matStill = false;
          flags.jawStill = false;
        }
        wD.rotation.z = (-st.d / 0.04) * TAU;
        crZ.rotation.z = ((st.tz * 100) / 5) * TAU;
        crY.rotation.z = (-(st.ty * 100) / 4) * TAU;
      }

      // kulisa a smykadlo
      const prevRam = st.ram;
      st.phi += st.w * dt;
      const fwd = isForward(st.phi, r);
      // začiatok pracovného zdvihu: joystickom zapnutý posuv stola o krok na dvojzdvih
      if (fwd && !st.fwd && st.w > 0.05) {
        st.cuts++;
        // zadná úvrať presne (pri vysokom počte zdvihov by snímka zachytila smykadlo až za ňou)
        const [rx] = tipRel(ramFront(0) - clamp(c.S, SHAPER.S[0], SHAPER.S[1]) / 200, st.d, st.tz);
        sayOnce(
          'short',
          rx > -wk.L / 2 - 0.01,
          L(
            'Spätný zdvih nevyjde za obrobok – zväčši zdvih alebo posuň jeho polohu dozadu.',
            'The return stroke does not clear the work – lengthen the stroke or move its position back.',
          ),
          'warn',
        );
        if (h && c.feed > 0) {
          const nz = clamp(c.tz + h * c.feed, SHAPER.tz[0], SHAPER.tz[1]);
          if (nz === c.tz) {
            push('js', '0');
            say(
              L(
                'Stôl je na konci priečnika – posuv sa vypol.',
                'The table reached the end of the rail – the feed switched off.',
              ),
              'info',
            );
          } else {
            c.tz = nz;
            st.tz = nz / 100;
            pend.tz = nz;
            crZ.rotation.z = ((st.tz * 100) / 5) * TAU;
          }
        }
      }
      st.fwd = fwd;
      st.ram = ramFront(st.phi);
      const th = ramPos(st.phi, r).th;
      if (!running()) st.ram = ramFront(st.phi);

      // obrábanie pri pracovnom zdvihu; pri spätnom sa sklopná doska nadvihne
      const [rx0] = tipRel(prevRam, st.d, st.tz),
        [rx1, rz, ry] = tipRel(st.ram, st.d, st.tz);
      let rem = 0;
      const lo = Math.min(rx0, rx1),
        hi = Math.max(rx0, rx1),
        overWork = hi > -wk.L / 2 && lo < wk.L / 2 && !c.unclamped;
      if (running() && fwd && rx1 > rx0 && overWork) {
        if (hitsJaw(rx1, rz, ry)) {
          push('run', false);
          st.w = 0;
          say(
            L(
              'Nôž narazil do čeľuste zveráka! Stroj zastavený – zdvihni nôž alebo posuň stôl.',
              'The tool hit the vise jaw! Machine stopped – raise the tool or move the table.',
            ),
            'danger',
          );
        } else {
          const p = pen(lo, hi, rz, ry);
          if (p > tool().max / 100 + 0.0005) {
            push('run', false);
            st.w = 0;
            say(
              L(
                `Príliš veľký záber (${(p * 100).toFixed(1).replace('.', ',')} mm) – ${toolName(c.tool).toLowerCase()} zvládne najviac ${String(tool().max).replace('.', ',')} mm na zdvih. Stroj zastavený, zdvihni nôž.`,
                `Cut too deep (${(p * 100).toFixed(1)} mm) – the ${toolName(c.tool).toLowerCase()} takes at most ${tool().max} mm per stroke. Machine stopped, raise the tool.`,
              ),
              'danger',
            );
          } else if (p > 0) rem = cut(lo, hi, rz, ry);
        }
      }
      if (rem > 0) {
        st.cutT = t;
        dirty = true;
        chipAcc += dt * 40;
        while (chipAcc >= 1) {
          chipAcc -= 1;
          chips.spawn(
            v3(st.ram + TIP_DX + 0.05, TIP_Y0 - st.d + 0.03, 0),
            v3(0.8 + Math.random() * 1.2, 0.8 + Math.random() * 1.2, (Math.random() - 0.5) * 1.2),
            6 + Math.random() * 4,
          );
        }
      }
      // sklopná doska: pri spätnom zdvihu nad obrobkom sa nôž nadvihne
      const dragging =
        running() && !fwd && Math.abs(rx1) < wk.L / 2 + 0.02 && pen(rx1 - 0.02, rx1 + 0.02, rz, ry + 0.002) > -0.004;
      st.lift = approach(st.lift, dragging ? 0.12 : 0, 2 * dt);
      const cutting = t - st.cutT < 0.3;
      if (dirty && t - lastBuild > 0.08) {
        hf.rebuild();
        dirty = false;
        lastBuild = t;
      }

      // pohyb skupín
      ram.position.x = st.ram;
      slide.position.y = -st.d;
      clap.rotation.z = st.lift;
      tbl.position.set(0, st.ty, st.tz);
      rail.position.y = st.ty;
      // teleskopická opierka siaha od stola po vedenie na podstavci (lokálne súradnice stola)
      const supBot = 0.62 - st.ty,
        supTop = TT - 3.55;
      sup.scale.y = Math.max(0.02, supTop - supBot);
      sup.position.y = (supTop + supBot) / 2;
      supFoot.position.y = 0.58 - st.ty;
      bull.rotation.z = -st.phi;
      pinion.rotation.z = st.phi * 4.3;
      pin.position.set(0, r, 0.28);
      pin.scale.set(1, 1, 1);
      lnk.rotation.z = -th;
      const pinW = tmp.set(Math.sin(st.phi) * r, Math.cos(st.phi) * r, 0);
      stone.position.set(CX + pinW.x, CY + pinW.y, 0.72);
      stone.rotation.z = -th;
      topBlock.position.set(CX + SH_K.Lk * Math.tan(th), PY + SH_K.Lk, 0.62);
      cover.visible = c.cover;
      lampRun.emissive.setHex(running() ? 0x22dd55 : 0);
      chips.update(dt, (q) => {
        if (Math.abs(q.x - VX) < 1.2 && Math.abs(q.z - st.tz) < 0.9)
          return Math.abs(q.z - st.tz) < wk.W / 2 && Math.abs(q.x - VX) < wk.L / 2
            ? workBottom() + wk.H
            : TT + 0.35 + st.ty;
        return Math.abs(q.z - st.tz) < 2.0 && q.x > 0.15 && q.x < 3.15 ? TT + st.ty : 0.56;
      });
      lamp.update(c.light);

      crS.rotation.z = -c.S / 20;
      crP.rotation.z = -c.pos / 10;
      ctrl.update(dt);
      // joystick: uhol páky (jedna os ovládača) → náklon v krížovej kulise
      {
        const f = jsK.angle / 0.5,
          T = 0.38,
          af = Math.abs(f),
          hx = af <= 1 ? f * T : Math.sign(f) * (2 - af) * T,
          vy = af <= 1 ? 0 : Math.sign(f) * (af - 1) * T;
        jsP.rotation.set(-vy, hx, 0);
      }
      insp.update(t, c);
      if (t - teleT > 0.1) {
        teleT = t;
        setTele({
          ram: st.ram,
          phi: st.phi,
          v: cutSpeed(c.S, c.n, r),
          d: st.d * 100,
          tz: st.tz * 100,
          ty: st.ty * 100,
          cutting,
          fwd,
          running: running(),
          msg: st.msg && st.msg.until > t ? st.msg : null,
        });
        if (Object.keys(pend).length) {
          const p = { ...pend };
          Object.keys(pend).forEach((k) => delete pend[k]);
          setUi((u) => ({ ...u, ...p }));
        }
      }
      snd.update({
        motor: (st.w / ((160 / 60) * TAU)) * 0.8 + (st.w > 0.05 ? 0.2 : 0),
        cut: cutting && running() ? (fwd ? 0.8 : 0.15) : 0,
      });
      renderer.render(scene, camera);
    };
    try {
      if (/[?&]debug/.test(window.location.search)) window.__shaper = { st, c, hf: () => hf, tipRel, wk, ctrl };
    } catch (err) {
      /* ignorované */
    }
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      snd.dispose();
      ctrl.dispose();
      insp.dispose();
      wi.dispose();
      try {
        if (window.__shaper && window.__shaper.st === st) delete window.__shaper;
      } catch (err) {
        /* ignorované */
      }
      disposeStage();
    };
  }, []);

  const parts = shaperParts();
  const info = apiRef.current.measure ? apiRef.current.measure().info : null;
  const g = info && ui.tool.startsWith('drazk') ? grooveInfo(info, 2) : null;
  const r = crankR(ui.S / 100),
    v = cutSpeed(ui.S, ui.n, r);
  const fmt = (x, d = 1) => L(x.toFixed(d).replace('.', ','), x.toFixed(d));
  const setupTask = (task) => {
    if (ui.run || tele.running) return;
    Object.entries(task.setup).forEach(([k, val]) => {
      if (k === 'tool') {
        if (apiRef.current.setTool && apiRef.current.setTool(val)) set('tool', val);
      } else set(k, val);
    });
    set('d', 50);
    set('js', '0');
    set('ty', 0);
    if (apiRef.current.newBlank) apiRef.current.newBlank();
  };
  const statusMsg = tele.msg
    ? tele.msg
    : ui.unclamped
      ? { kind: 'info', text: L('Obrobok je vybratý zo zveráka.', 'The workpiece is out of the vise.') }
      : tele.cutting && tele.running
        ? {
            kind: 'run',
            text: `${L('Obrážanie', 'Shaping')} – ${ui.n} ${L('dvojzdvihov/min', 'double strokes/min')}, v ≈ ${fmt(v)} m/min, ${L('prísuv', 'down-feed')} ${fmt(tele.d, 2)} mm`,
          }
        : !ui.power
          ? { kind: 'warn', text: L('Hlavný vypínač je vypnutý.', 'The main switch is off.') }
          : tele.running
            ? {
                kind: 'run',
                text: L(
                  'Smykadlo beží. Prisuň nôž kolieskom na hlave a joystickom vľavo / vpravo zapni posuv stola.',
                  'The ram is running. Feed the tool down with the head handwheel and switch on the table feed with the joystick left / right.',
                ),
              }
            : {
                kind: 'idle',
                text: L(
                  'Stroj stojí. Nastav zdvih a jeho polohu, potom spusti stroj.',
                  'The machine is stopped. Set the stroke length and position, then start the machine.',
                ),
              };
  const chips = [
    {
      color: tele.running ? '#3ee06c' : '#8b8f89',
      text: tele.running ? `${ui.n} ${L('dvojzdvihov/min', 'double strokes/min')}` : L('Stojí', 'Stopped'),
    },
  ];
  if (tele.running)
    chips.push({
      color: tele.fwd ? '#ffb340' : '#7fb6ff',
      text: tele.fwd ? L('Pracovný zdvih', 'Cutting stroke') : L('Spätný zdvih', 'Return stroke'),
    });
  if (jsH(ui.js) && tele.running)
    chips.push({
      color: '#7fb6ff',
      text: `${L('Posuv', 'Feed')} ${fmt(ui.feed, 2)} mm ${jsH(ui.js) > 0 ? '→' : '←'}`,
    });
  else if (ui.js !== '0' && !tele.running) chips.push({ color: '#ffd166', text: L('Rýchloposuv', 'Rapid') });
  const busy = ui.run || tele.running;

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
      />
      <aside className="panel">
        <fieldset className="machine-settings" disabled={ui.unclamped}>
          <PanelHeader
            ui={ui}
            set={set}
            kicker={L('Simulátor · obrážačka', 'Simulator · shaper')}
            title={L('Vodorovná obrážačka', 'Horizontal shaper')}
            sub={L(
              'Predloha: Strigon GH400 – zdvih 30 – 420 mm, 14 – 160 dvojzdvihov/min, motor 2,2 kW, hmotnosť 1150 kg. Smykadlo poháňa kulisa, stôl posúvajú motory ovládané krížovým joystickom.',
              'Modelled after the Strigon GH400 – stroke 30 – 420 mm, 14 – 160 double strokes/min, 2.2 kW motor, 1150 kg. The ram is driven by the slotted link, the table by motors controlled with a cross joystick.',
            )}
            rows={[
              [L('Zdvih mm', 'Stroke mm'), String(ui.S)],
              [L('Prísuv mm', 'Feed mm'), tele.d.toFixed(2)],
              [L('Stôl Z / Y', 'Table Z / Y'), `${tele.tz.toFixed(1)} / ${tele.ty.toFixed(1)}`],
            ]}
            foot={[`${ui.n} ${L('dvojzdvihov/min', 'double strokes/min')} · v ≈ ${fmt(v)} m/min`, toolName(ui.tool)]}
            status={statusMsg}
          />

          <TaskSection
            machine="obrazacka"
            tasks={SHAPER_TASKS}
            apiRef={apiRef}
            params={params}
            status={statusMsg}
            onSetup={setupTask}
            safety={{ ui, set, runKey: 'run', items: SHAPER_SAFETY() }}
          />

          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Hlavný chod', 'Main drive')}</h2>
              <SectionInfo title={L('Hlavný chod', 'Main drive')}>
                <p className="text-xs muted" style={{ color: v > 25 ? 'var(--warn)' : undefined }}>
                  {L(
                    `Priemerná rezná rýchlosť pri pracovnom zdvihu ${fmt(v)} m/min (oceľ nožom HSS: 10 – 20 m/min). Pracovný zdvih trvá ${Math.round(((Math.PI + 2 * Math.asin(r / SH_K.d)) / TAU) * 360)}° otáčky kolesa.`,
                    `Mean cutting speed on the cutting stroke ${fmt(v)} m/min (steel with HSS: 10 – 20 m/min). The cutting stroke takes ${Math.round(((Math.PI + 2 * Math.asin(r / SH_K.d)) / TAU) * 360)}° of the wheel turn.`,
                  )}
                  {busy
                    ? ` ${L('Prevodovka sa preraďuje len pri stojacom stroji.', 'The gearbox is shifted only with the machine stopped.')}`
                    : ''}
                </p>
              </SectionInfo>
            </div>
            <button
              type="button"
              className={`btn-run ${ui.run ? 'stop' : 'start'}`}
              onClick={() => {
                if (!ui.run && !ui.power) set('power', true);
                set('run', !ui.run);
              }}
            >
              {ui.run ? L('■ Stop', '■ Stop') : L('▶ Štart', '▶ Start')}
            </button>
            <div className="mt-2">
              <Toggle
                on={ui.power}
                label={L('Hlavný vypínač', 'Main switch')}
                onClick={() => {
                  const val = !ui.power;
                  set('power', val);
                  if (!val) set('run', false);
                }}
              />
              <Toggle
                on={!ui.cover}
                label={L('Odkrytý bok – vidno kulisu', 'Side open – link visible')}
                onClick={() => set('cover', !ui.cover)}
              />
              <Toggle
                on={ui.light}
                label={L('Pracovné osvetlenie', 'Work light')}
                onClick={() => set('light', !ui.light)}
              />
            </div>
            <div className="text-sm mb-3 seg-wide">
              <div className="font-semibold mb-1">{L('Dvojzdvihy/min', 'Double strokes/min')}</div>
              <Seg
                label={L('Dvojzdvihy/min', 'Double strokes/min')}
                value={ui.n}
                options={SHAPER_SPEEDS.map((n) => [n, String(n)])}
                onChange={(n) => {
                  if (!busy) set('n', n);
                }}
              />
            </div>
            <p className="text-xs muted" style={{ color: v > 25 ? 'var(--warn)' : undefined }}>
              {L('Rezná rýchlosť', 'Cutting speed')}: {fmt(v)} m/min
              {busy ? ` · ${L('Prevodovka uzamknutá', 'Gearbox locked')}` : ''}
            </p>
          </div>

          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Zdvih smykadla', 'Ram stroke')}</h2>
              <SectionInfo title={L('Zdvih smykadla', 'Ram stroke')}>
                <p className="text-xs muted">
                  {L(
                    `Obrobok je dlhý ${ui.bL} mm – zdvih nastav o 20 – 30 mm dlhší, aby nôž pred rezom vyšiel za obrobok. Mení sa len pri stojacom stroji.`,
                    `The work is ${ui.bL} mm long – set the stroke 20 – 30 mm longer so that the tool clears the work before each cut. Only changed with the machine stopped.`,
                  )}
                </p>
              </SectionInfo>
            </div>
            <Slider
              id="shs"
              label={L('Dĺžka zdvihu', 'Stroke length')}
              unit="mm"
              min={SHAPER.S[0]}
              max={SHAPER.S[1]}
              step={5}
              value={ui.S}
              onChange={(val) => set('S', val)}
              disabled={busy}
            />
            <Slider
              id="shp"
              label={L('Poloha zdvihu (stred voči zveráku)', 'Stroke position (centre to vise)')}
              unit="mm"
              min={-150}
              max={150}
              step={5}
              value={ui.pos}
              onChange={(val) => set('pos', val)}
              disabled={busy}
            />
          </div>

          <div className="sec">
            <div className="section-heading">
              <h2 className="sec-title mb-2">{L('Nôž a posuvy', 'Tool and feeds')}</h2>
              <SectionInfo title={L('Nôž a posuvy', 'Tool and feeds')}>
                <p className="text-xs muted">
                  {L(
                    'Posuvy stola sú motorické, nezávislé od hlavného motora, a ovláda ich krížový joystick. Vľavo / vpravo pri bežiacom smykadle posunie stôl na začiatku každého pracovného zdvihu o 0 – 2 mm, pri stojacom smykadle ide stôl rýchloposuvom 1300 mm/min. Hore / dole zdvíha alebo spúšťa stôl rýchlosťou 356 mm/min. Ubieracím nožom 0,5 – 1 mm na dvojzdvih, hladiacim do 2 mm; drážkovacím nožom daj joystick do neutrálu a prisúvaj nôž.',
                    'The table feeds are motor driven, independent of the main motor, and controlled by the cross joystick. Left / right with the ram running moves the table by 0 – 2 mm at the start of every cutting stroke; with the ram stopped the table traverses at 1300 mm/min. Up / down raises or lowers the table at 356 mm/min. Roughing tool 0.5 – 1 mm per double stroke, finishing tool up to 2 mm; with the slotting tool put the joystick to neutral and feed the tool down.',
                  )}
                </p>
              </SectionInfo>
            </div>
            <div className="grid grid-cols-2 gap-1.5 mb-3">
              {TOOL_LIST.map(([id, sk, en]) => (
                <button
                  key={id}
                  type="button"
                  className={`tool-slot ${ui.tool === id ? 'on' : ''}`}
                  aria-pressed={ui.tool === id}
                  disabled={busy}
                  onClick={() => {
                    if (apiRef.current.setTool && apiRef.current.setTool(id)) set('tool', id);
                  }}
                >
                  <b>{L(sk, en)}</b>
                  {L(
                    `záber do ${String(SHAPER_TOOLS[id].max).replace('.', ',')} mm`,
                    `cut up to ${SHAPER_TOOLS[id].max} mm`,
                  )}
                </button>
              ))}
            </div>
            <Slider
              id="shd"
              label={L('Prísuv noža (koliesko na hlave)', 'Tool down-feed (head handwheel)')}
              unit="mm"
              min={SHAPER.d[0]}
              max={SHAPER.d[1]}
              step={0.04}
              value={ui.d}
              actual={tele.d}
              digits={2}
              onChange={(val) => set('d', val)}
            />
            <div className="flex flex-wrap gap-2 mb-3">
              {[-1, -0.2, 0.2, 0.5, 1, 2].map((x) => (
                <button
                  key={x}
                  type="button"
                  className="btn"
                  onClick={() => set('d', clamp(Math.round((ui.d + x) * 100) / 100, SHAPER.d[0], SHAPER.d[1]))}
                >
                  {x > 0 ? '+' : ''}
                  {fmt(x, x % 1 ? 1 : 0)}
                </button>
              ))}
            </div>
            <Slider
              id="shz"
              label={L('Stôl priečne Z', 'Table cross Z')}
              unit="mm"
              min={SHAPER.tz[0]}
              max={SHAPER.tz[1]}
              step={0.5}
              value={ui.tz}
              actual={tele.tz}
              digits={1}
              onChange={(val) => set('tz', val)}
              disabled={ui.js !== '0'}
            />
            <Slider
              id="shy"
              label={L('Stôl zvisle Y', 'Table height Y')}
              unit="mm"
              min={SHAPER.ty[0]}
              max={SHAPER.ty[1]}
              step={0.5}
              value={ui.ty}
              actual={tele.ty}
              digits={1}
              onChange={(val) => set('ty', val)}
              disabled={ui.js !== '0' || busy}
            />
            <SegRow
              label={L('Joystick', 'Joystick')}
              value={ui.js}
              options={[
                ['l', '←'],
                ['d', '↓'],
                ['0', '0'],
                ['u', '↑'],
                ['r', '→'],
              ]}
              onChange={(val) => set('js', val)}
            />
            <p className="text-xs muted">{jsText(ui.js)}</p>
            <Slider
              id="shf"
              label={L('Posuv na dvojzdvih', 'Feed per double stroke')}
              unit="mm"
              min={SHAPER.feed[0]}
              max={SHAPER.feed[1]}
              step={0.05}
              value={ui.feed}
              digits={2}
              onChange={(val) => set('feed', val)}
            />
          </div>

          <div className="sec">
            <h2 className="sec-title mb-2">{L('Meranie', 'Measurement')}</h2>
            {info && info.cover > 0 ? (
              <div className="text-sm tnum" style={{ lineHeight: 1.6 }}>
                <div>
                  {L('Obrobené', 'Machined')}: <b>{Math.round(info.cover * 100)} %</b> {L('plochy', 'of the face')}
                </div>
                <div>
                  {L('Hĺbka', 'Depth')}:{' '}
                  <b>
                    {info.cutMin.toFixed(2)} – {info.cutMax.toFixed(2)} mm
                  </b>
                </div>
                {g && g.cover > 0 && (
                  <div>
                    {L('Drážka', 'Slot')}:{' '}
                    <b>
                      {fmt(g.width, 1)} × {fmt(g.depth, 2)} mm
                    </b>
                    , {L('stred', 'centre')} {fmt(g.center, 1)} mm
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs muted">
                {L('Plocha zatiaľ nie je obrobená.', 'The face has not been machined yet.')}
              </p>
            )}
          </div>

          <BlankSection
            onApply={() => {
              if (apiRef.current.newBlank) apiRef.current.newBlank();
            }}
            applyLabel={L('Upnúť nový polotovar', 'Clamp a new workpiece')}
            note={L(
              'Oceľový hranol vo zveráku na rovnobežných podložkách; dĺžka v smere zdvihu.',
              'Steel block in the vise on parallels; length along the stroke.',
            )}
          >
            <Slider
              id="sbl"
              label={L('Dĺžka', 'Length')}
              unit="mm"
              min={80}
              max={250}
              step={10}
              value={ui.bL}
              onChange={(val) => set('bL', val)}
            />
            <Slider
              id="sbw"
              label={L('Šírka', 'Width')}
              unit="mm"
              min={40}
              max={120}
              step={5}
              value={ui.bW}
              onChange={(val) => set('bW', val)}
            />
            <Slider
              id="sbh"
              label={L('Výška', 'Height')}
              unit="mm"
              min={30}
              max={80}
              step={5}
              value={ui.bH}
              onChange={(val) => set('bH', val)}
            />
          </BlankSection>

          <ExportSection machine="obrazacka" apiRef={apiRef} />
          <ViewSection
            apiRef={apiRef}
            views={[
              ['celok', L('Celok', 'Overview')],
              ['noz', L('Detail noža', 'Tool detail')],
              ['kulisa', L('Kulisa', 'Slotted link')],
              ['zhora', L('Zhora', 'Top')],
              ['panel', L('Rozvádzač', 'Control box')],
            ]}
          />
          <PartsSection parts={parts} selected={selected} selectPart={selectPart} />
          <HelpFooter apiRef={apiRef} ui={ui} />
        </fieldset>
      </aside>
    </div>
  );
}

export { ShaperSimulator };
export default ShaperSimulator;
