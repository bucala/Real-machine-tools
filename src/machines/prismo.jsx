import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SCREEN } from './precision/prismoDesk';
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
import { BOOT_MS, PcScreen, drawPc } from '../ui/pc/prismoPc';
import { PLAN_IDS, charName, loadProtocols, partName, planName, storeProtocols, stylusName } from '../ui/pc/protocols';
import { HOUSING } from './precision/cmmHousing';
import { STYLI, STYLUS_KEYS, tipKey, tipLabel } from './precision/cmmStyli';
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
import { workAreaFeed } from '../core/workAreaFeed';
import { buildPrismo, t2w } from './precision/prismoModel';
import { PARTS, PRISMO, cmmChecks, collides, createCmm, gearNominal, pcNeed } from './precision/cmmProcess';
import { downloadText } from '../core/download';

// =====================================================================
// SÚRADNICOVÝ MERACÍ STROJ ZEISS PRISMO 7/9/5 – VAST XT gold, C99m, CALYPSO, ovládací panel s joystickmi
// =====================================================================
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
      'Portál (os Y, 900 mm) nesie nosník s čiernymi skladanými mechmi, po ktorom jazdí vozík (os X, 700 mm) s vysokým krytom osi Z a znakom ZEISS. Všetky osi plávajú na vzduchových ložiskách bez trenia – bez tlakového vzduchu sa nedajú pohnúť. Sklokeramické meradlá Robax s rozlíšením 200 nm. Maják na pravom stĺpe ukazuje stav stroja.',
      'The bridge (Y axis, 900 mm) carries the beam with black bellows on which the carriage (X axis, 700 mm) with the tall Z housing and ZEISS logo runs. All axes float on frictionless air bearings – without compressed air they cannot move. Robax glass-ceramic scales with 200 nm resolution. The signal light on the right column shows the machine state.',
    ],
    [
      'snimac',
      'Pinola a snímač',
      'Ram and probe',
      'Snímacia hlava VAST XT gold s výmennými snímačmi',
      'VAST XT gold probe head with exchangeable styli',
      'Biela pinola (os Z, 500 mm) nesie aktívnu skenovaciu hlavu VAST XT gold. Na magnetickej doske sa strieda päť snímačov: priame s rubínovou guľôčkou Ø1,5, Ø3 a Ø8 mm, zalomený 90° na vodorovné diery a hviezdica so štyrmi guľôčkami Ø2 mm. Každá guľôčka sa pred meraním kalibruje na referenčnej guli – zistí sa jej skutočný polomer a poloha voči hlave. Pri náraze sa hlava vychýli a riadenie zastaví osi.',
      'The white ram (Z axis, 500 mm) carries the VAST XT gold active scanning head whose magnetic plate takes five styli: straight ones with a Ø1.5, Ø3 and Ø8 mm ruby ball, an angled 90° one for horizontal bores and a star with four Ø2 mm balls. Every ball is qualified on the reference sphere before measuring – its true radius and position relative to the head are determined. On impact the head deflects and the control stops the axes.',
    ],
    [
      'panel',
      'Ovládací panel',
      'Control panel',
      'Ovládací panel s dvoma joystickmi',
      'Control panel with two joysticks',
      'Ľavý joystick posúva osi X a Y, pravý os Z. Otočný regulátor mení rýchlosť posuvu, tlačidlá spúšťajú a zastavujú meranie (zelené / červené), modré zaznamená bod, biele prepína pomalý posuv. Núdzový STOP so žltým krúžkom okamžite zastaví stroj.',
      'The left joystick moves X and Y, the right one Z. The knob sets the jog speed, the buttons start and stop the measurement (green / red), blue records a point, white toggles slow jog. The emergency STOP with a yellow ring stops the machine immediately.',
    ],
    [
      'skenery',
      'Bezpečnostné skenery',
      'Safety scanners',
      'Laserové skenery ochrannej zóny (DGUV)',
      'Protective-zone laser scanners (DGUV)',
      'Dva skenery v rohoch podstavca strážia priestor okolo stroja. Keď počas merania vstúpi obsluha do zóny (oranžové pole na podlahe), stroj spomalí na bezpečnú rýchlosť.',
      'Two scanners at the base corners guard the area around the machine. When the operator enters the zone during a measurement (orange field on the floor) the machine slows to a safe speed.',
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
      'Kalibrovaná guľa s certifikovaným priemerom slúži na kalibráciu snímača. Vľavo vzadu je zásobník s piatimi snímačmi: hlava odloží snímač do vidlice zepredu a nový naberie zhora.',
      'A calibrated sphere with a certified diameter is used to qualify the stylus. At the back left is the rack with five styli: the head puts a stylus into the fork from the front and picks up the new one from above.',
    ],
    [
      'obrobok',
      'Obrobok',
      'Workpiece',
      'Ložisková skriňa, skúšobné teleso alebo ozubené koleso',
      'Bearing housing, test block or spur gear',
      'Vzorový diel je hliníková ložisková skriňa 180 × 130 × 90 mm: osadená diera Ø60 / Ø36 H7, štyri diery Ø9 v základni, predná diera Ø24 H7 a dve súosé bočné diery Ø16 H7. Ďalej hliníkové teleso 200 × 140 × 60 mm s dierami Ø30 H7 a Ø20 alebo čelné ozubené koleso z = 24, m = 2,5 na stojane s tŕňom Ø20 mm. Poloha v upínači je známa len približne – presne ju určí vyrovnanie.',
      'The sample part is an aluminium bearing housing 180 × 130 × 90 mm: stepped bore Ø60 / Ø36 H7, four Ø9 holes in the base, a front bore Ø24 H7 and two coaxial side bores Ø16 H7. Also an aluminium block 200 × 140 × 60 mm with Ø30 H7 and Ø20 holes, or a spur gear z = 24, m = 2.5 on a stand with a Ø20 mm mandrel. Its position in the fixture is only roughly known – the alignment determines it exactly.',
    ],
    [
      'pracovisko',
      'Pracovisko CALYPSO',
      'CALYPSO workstation',
      'Riadenie C99m a počítač s CALYPSO',
      'C99m controller and PC with CALYPSO',
      'Skriňa riadenia C99m s hlavným vypínačom, počítač s meracím programom: merací plán, vyrovnanie, výsledky a protokoly. Dvojklik na monitor v ručnom režime otvorí počítač na celú obrazovku. Pred meraním zapni počítač a spusti program ZEISS INSPECT.',
      'The C99m controller cabinet with the main switch, and a PC with the measuring software: inspection plan, alignment, results and reports. Double-click the monitor in manual mode to open the computer full screen.. Switch on the computer and start ZEISS INSPECT before measuring.',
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
  if (kind === 'skrina') return <HousingDrawing />;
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
// výkres vzorového dielu: pohľad zhora a rez A – A
function HousingDrawing() {
  const c = 'currentColor',
    k = 0.78,
    B = HOUSING.bores,
    line = { fill: 'none', stroke: c, strokeWidth: 1.3 },
    axis = { stroke: c, strokeWidth: 0.6, strokeDasharray: '7 2 1.5 2' };
  const T = (x, y) => [14 + x * k, 120 - y * k], // pohľad zhora
    S = (x, z) => [14 + x * k, 222 - z * k]; // rez zvislou rovinou cez os
  const [cx, cy] = T(90, 65);
  const txt = (x, y, t, a = 'start') => (
    <text x={x} y={y} fontSize="9" fill={c} textAnchor={a}>
      {t}
    </text>
  );
  const poly = (pts) => pts.map((p) => S(...p).join(',')).join(' ');
  return (
    <svg viewBox="0 0 290 236" role="img" aria-label={L('Ložisková skriňa', 'Bearing housing')}>
      <rect x={T(0, 130)[0]} y={T(0, 130)[1]} width={180 * k} height={130 * k} rx={14 * k} {...line} />
      <rect x={T(40, 105)[0]} y={T(40, 105)[1]} width={100 * k} height={80 * k} {...line} />
      {[60, 36].map((d) => (
        <circle key={d} cx={cx} cy={cy} r={(d / 2) * k} {...line} />
      ))}
      {['D1', 'D2', 'D3', 'D4'].map((id) => {
        const [x, y] = T(B[id].c[0], B[id].c[1]);
        return (
          <g key={id}>
            <circle cx={x} cy={y} r={4.5 * k} {...line} />
            {txt(x + 5.5, y - 4, id)}
          </g>
        );
      })}
      <line x1="8" x2={20 + 180 * k} y1={cy} y2={cy} {...axis} />
      <line x1={cx} x2={cx} y1="12" y2="230" {...axis} />
      {/* rez */}
      <polyline
        points={poly([
          [72, 0],
          [0, 0],
          [0, 25],
          [40, 25],
          [40, 57],
        ])}
        {...line}
      />
      <polyline
        points={poly([
          [40, 73],
          [40, 90],
          [60, 90],
          [60, 73],
        ])}
        {...line}
      />
      <polyline
        points={poly([
          [40, 57],
          [60, 57],
          [60, 50],
          [72, 50],
          [72, 0],
        ])}
        {...line}
      />
      <polyline
        points={poly([
          [40, 73],
          [60, 73],
        ])}
        {...line}
      />
      <polyline
        points={poly([
          [108, 0],
          [180, 0],
          [180, 25],
          [140, 25],
          [140, 57],
          [120, 57],
          [120, 50],
          [108, 50],
          [108, 0],
        ])}
        {...line}
      />
      <polyline
        points={poly([
          [140, 73],
          [140, 90],
          [120, 90],
          [120, 73],
          [140, 73],
        ])}
        {...line}
      />
      <polyline
        points={poly([
          [72, 0],
          [108, 0],
        ])}
        {...line}
      />
      <polyline
        points={poly([
          [60, 90],
          [120, 90],
        ])}
        {...line}
      />
      <polyline
        points={poly([
          [72, 50],
          [108, 50],
        ])}
        {...line}
      />
      <circle cx={S(90, 65)[0]} cy={S(90, 65)[1]} r={12 * k} {...line} />
      <line x1={S(28, 0)[0]} x2={S(152, 0)[0]} y1={S(0, 65)[1]} y2={S(0, 65)[1]} {...axis} />
      {txt(cx + 26, S(0, 90)[1] - 3, 'A')}
      {txt(S(30, 0)[0], S(0, 62)[1], 'G', 'end')}
      {txt(S(146, 0)[0], S(0, 62)[1], 'F')}
      {txt(S(103, 0)[0], S(0, 74)[1], 'E')}
      {[
        L('A: rovinnosť 0,02', 'A: flatness 0.02'),
        L('B: Ø60 H7 · kruh. 0,01', 'B: Ø60 H7 · round. 0.01'),
        L('C: Ø36 H7 · súos. 0,02 B', 'C: Ø36 H7 · coax. 0.02 B'),
        L('D: 4 × Ø9 +0,1', 'D: 4 × Ø9 +0.1'),
        L('poloha 0,1 · 150 × 100', 'position 0.1 · 150 × 100'),
        L('E: Ø24 H7 · 25 ±0,05 od A', 'E: Ø24 H7 · 25 ±0.05 from A'),
        L('F, G: Ø16 H7', 'F, G: Ø16 H7'),
        L('súosovosť F – G 0,03', 'coaxiality F – G 0.03'),
      ].map((t, i) => (
        <g key={i}>{txt(162, 26 + i * 14, t)}</g>
      ))}
      {txt(162, 156, '180 × 130 × 90')}
    </svg>
  );
}
const mkTask = (id, title, desc, kind) => {
  const labels = {
    home: () => L('Osi referencované', 'Axes referenced'),
    cal: () => L('Snímač kalibrovaný na referenčnej guli', 'Stylus qualified on the reference sphere'),
    ball: () => L('Efektívny Ø guľôčky v ±10 µm', 'Effective ball Ø within ±10 µm'),
    cals: () => L('Kalibrované všetky snímače, ktoré plán použije', 'All styli used by the plan qualified'),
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
        'Zapni hlavný vypínač riadenia C99m, otvor prívod vzduchu, zapni počítač, spusti ZEISS INSPECT a referencuj osi. Spusti plán Kalibrácia snímača – snímač nasníma referenčnú guľu v 9 bodoch a CALYPSO určí efektívny priemer guľôčky a jej polohu.',
        'Switch on the C99m main switch, open the air supply, switch on the computer, start ZEISS INSPECT and reference the axes. Run the Stylus qualification plan – the stylus probes the reference sphere in 9 points and CALYPSO determines the effective ball diameter and its position.',
      ),
  ),
  mkTask(
    'teleso',
    () => L('Meranie skúšobného telesa', 'Measuring the test block'),
    () =>
      L(
        'Upni skúšobné teleso a pri teplote 19 – 22 °C spusti meranie. Stroj diel najprv vyrovná (rovina A, diera B1 – počiatok, B2 – smer osi X) a potom zmeria. Prezri protokol a rozhodni, či diel vyhovuje výkresu.',
        'Clamp the test block and start measuring at 19 – 22 °C. The machine first aligns the part (plane A, hole B1 – origin, B2 – X direction) and then measures it. Check the report and decide whether the part meets the drawing.',
      ),
    'teleso',
  ),
  mkTask(
    'skrina',
    () => L('Vzorový diel: ložisková skriňa', 'Sample part: bearing housing'),
    () =>
      L(
        'Upni ložiskovú skriňu a spusti meranie. Stroj diel najprv vyrovná a potom si sám berie snímače zo zásobníka: priame snímače Ø3, Ø8 a Ø1,5 zmerajú rovinu a zvislé diery, zalomený 90° prednú dieru a hviezdica obe bočné diery bez otočenia dielu. Potom rozhodni, či diel vyhovuje výkresu.',
        'Clamp the bearing housing and start measuring. The machine first aligns the part and then takes the styli from the rack by itself: the straight Ø3, Ø8 and Ø1.5 styli measure the plane and the vertical bores, the angled 90° stylus the front bore and the star both side bores without turning the part. Then decide whether the part meets the drawing.',
      ),
    'skrina',
  ),
  mkTask(
    'koleso',
    () => L('Hádzanie ozubeného kolesa', 'Gear runout'),
    () =>
      L(
        'Upni ozubené koleso na tŕni a spusti meranie: snímač zmeria tŕň A (os) a vo všetkých 24 medzerách vystredí guľôčku. Z polôh guľôčky CALYPSO vyhodnotí hádzanie Fr a rozmer cez guľôčky MdK.',
        'Clamp the gear on the mandrel and start measuring: the stylus measures mandrel A (axis) and centres the ball in all 24 gaps. From the ball positions CALYPSO evaluates runout Fr and the dimension over balls MdK.',
      ),
    'koleso',
  ),
];
const CMM_SAFETY = () => [
  L(
    'Pred meraním stojím mimo ochrannej zóny skenerov a nič neleží v dráhe portálu.',
    'Before measuring I stand outside the scanner zone and nothing lies in the bridge path.',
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
  cals: L(
    'Niektorý snímač pre tento plán nie je kalibrovaný – spusti Kalibráciu všetkých snímačov.',
    'A stylus used by this plan is not qualified – run Qualify all styli.',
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
// meranie riadi program na počítači, preto bez neho štart neprejde
const NEED = () => ({
  pc: L('Zapni počítač pri stroji.', 'Switch on the computer at the machine.'),
  app: L('Spusti na počítači program ZEISS INSPECT.', 'Start ZEISS INSPECT on the computer.'),
});
const reportHtml = (r) => {
  const rows = r.results
    .map(
      (x) =>
        `<tr><td>${charName(x)}</td><td>${x.nom.toFixed(4)}</td><td>${fmt(x.hi, 3)} / ${fmt(x.lo, 3)}</td><td>${x.act.toFixed(4)}</td><td>${fmt(x.dev)}</td><td style="color:${x.ok ? '#137a2c' : '#c0181f'}">${x.ok ? 'OK' : L('MIMO', 'OUT')}</td></tr>`,
    )
    .join('');
  return `<!doctype html><meta charset="utf-8"><title>CALYPSO</title><style>body{font:14px Arial;margin:24px}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px;text-align:right}td:first-child{text-align:left}</style><h2>ZEISS PRISMO 7/9/5 · ${L('Protokol merania', 'Measurement report')}</h2><p>${L('Plán', 'Plan')}: ${planName(r.plan)} · ${L('Teplota', 'Temperature')} ${r.temp.toFixed(1)} °C · ${L('Teplotná kompenzácia', 'Temperature compensation')}: ${r.comp ? L('áno', 'yes') : L('nie', 'no')}</p><table><tr><th>${L('Znak', 'Characteristic')}</th><th>${L('Menovitá', 'Nominal')}</th><th>${L('Tolerancia', 'Tolerance')}</th><th>${L('Skutočná', 'Actual')}</th><th>${L('Odchýlka', 'Deviation')}</th><th></th></tr>${rows}</table><p>${L('Výučbová simulácia – nie je to protokol CALYPSO.', 'Training simulation – not a CALYPSO report.')}</p>`;
};

function PrismoSimulator({ onBack, params }) {
  const mountRef = useRef(null),
    layerRef = useRef(null),
    tipRef = useRef(null);
  const init = {
    power: false,
    air: false,
    estop: false,
    plan: 'skrina', // meria sa upnutý diel; kalibrácia a vyrovnanie sú samostatné plány
    crashDemo: false,
    pc: 'off', // počítač: off → boot (5 s) → on
    pcApp: false,
    part: 'skrina', // vzorový kontrolný diel je upnutý hneď po otvorení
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
    // program na počítači: spustenie a zatvorenie bez otvorenia celej obrazovky (false zavrie všetky okná)
    apiRef.current.runInspect = (on) => setWins((w) => (on ? [...w.filter((q) => q !== 'inspect'), 'inspect'] : []));
  }, [apiRef]);
  const [tele, setTele] = useTele({
    phase: 'idle',
    homed: false,
    cal: null,
    tool: 'T1',
    cals: [],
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
  const airOk = tele.air >= PRISMO.airMin,
    pcOn = ui.pc === 'on';
  const nextStep = !ui.air
    ? L('Otvor prívod vzduchu.', 'Open the air supply.')
    : !pcOn
      ? ui.pc === 'boot'
        ? L('Počítač štartuje…', 'The computer is starting…')
        : NEED().pc
      : !ui.pcApp
        ? NEED().app
        : !tele.homed
          ? L('Referencuj osi.', 'Reference the axes.')
          : '';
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
        : tele.phase !== 'run' && tele.phase !== 'home' && nextStep
          ? { kind: 'warn', text: nextStep }
          : tele.phase === 'run' || tele.phase === 'home'
            ? {
                kind: 'run',
                text: `${planName(tele.plan) || L('Meranie', 'Measuring')} – ${Math.round(tele.progress * 100)} %`,
              }
            : tele.phase === 'done'
              ? {
                  kind: 'run',
                  text: L('Plán dokončený – výsledky sú v protokole.', 'Plan finished – results are in the report.'),
                }
              : {
                  kind: 'idle',
                  text: ui.part
                    ? L(
                        'Stroj je pripravený – spusti meranie dielu.',
                        'The machine is ready – start measuring the part.',
                      )
                    : L('Upni diel, ktorý chceš merať.', 'Clamp the part you want to measure.'),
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
              ui.part ? partName(ui.part) : L('bez obrobku', 'no workpiece'),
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
            <StartSteps
              steps={[
                {
                  off: L('Zapnúť riadenie C99m', 'Switch on the C99m'),
                  done: L('Riadenie C99m zapnuté', 'C99m on'),
                  on: ui.power,
                  onClick: () => act('power'),
                },
                {
                  off: L('Otvoriť vzduch', 'Open air'),
                  done: L('Vzduch otvorený', 'Air open'),
                  busy: ui.air && !airOk && `${L('Vzduch', 'Air')} ${tele.air.toFixed(1)} bar…`,
                  on: ui.air && airOk,
                  onClick: () => act('air'),
                },
                {
                  off: L('Zapnúť počítač', 'Switch on the computer'),
                  done: L('Počítač zapnutý', 'Computer on'),
                  busy: ui.pc === 'boot' && L('Počítač štartuje…', 'The computer is starting…'),
                  on: pcOn,
                  onClick: () => act('pc'),
                },
                {
                  off: L('Spustiť ZEISS INSPECT', 'Start ZEISS INSPECT'),
                  done: L('ZEISS INSPECT beží', 'ZEISS INSPECT running'),
                  on: pcOn && ui.pcApp,
                  onClick: () => act('app'),
                },
                {
                  off: L('Referencovať osi', 'Reference the axes'),
                  done: L('Osi referencované', 'Axes referenced'),
                  busy: tele.phase === 'home' && L('Osi referencujú…', 'Referencing…'),
                  on: tele.homed,
                  onClick: () => act('home'),
                },
              ]}
              estop={ui.estop}
              onEstop={() => act('estop')}
            />
            <CycleRun
              start={L('Spustiť meranie', 'Start measuring')}
              running={tele.phase === 'run'}
              hold={L('Zastaviť', 'Stop')}
              onStart={() => act('start')}
              onHold={() => act('hold')}
              onReset={() => act('reset')}
            />
            <button type="button" className="btn w-full" onClick={() => setHmi(true)}>
              {L('Otvoriť obrazovku počítača', 'Open the computer screen')}
            </button>
            <p className="text-sm font-semibold mt-3 mb-2" id="cmm-plan">
              {L('Merací plán', 'Inspection plan')}
            </p>
            <div className="grid grid-cols-2 gap-2 mb-2" role="group" aria-labelledby="cmm-plan">
              {PLAN_IDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`btn ${ui.plan === k ? 'on' : ''}`}
                  aria-pressed={ui.plan === k}
                  onClick={() => set('plan', k)}
                >
                  {planName(k)}
                </button>
              ))}
            </div>
            <SegRow
              label={L('Upnutý obrobok', 'Clamped workpiece')}
              value={ui.part}
              options={[
                ['', L('žiadny', 'none')],
                ['skrina', L('skriňa', 'housing')],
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
              <h2 className="sec-title mb-2">{L('Snímače', 'Styli')}</h2>
              <SectionInfo title={L('Snímače a zásobník', 'Styli and rack')}>
                <p>
                  {L(
                    'Veľká guľôčka je tuhšia a menej citlivá na drsnosť, malá sa zmestí do úzkych dier. Zalomený snímač dosiahne na vodorovné diery, hviezdica na protiľahlé steny bez otáčania dielu. Meracie plány si snímač vymenia samy. Stroj si pamätá poslednú kalibráciu; novú na referenčnej guli spustíš plánom Kalibrácia.',
                    'A large ball is stiffer and less sensitive to roughness, a small one fits into narrow holes. The angled stylus reaches horizontal bores, the star opposite walls without turning the part. The inspection plans change the stylus themselves. The machine remembers the last qualification; run a Qualify plan for a new one on the reference sphere.',
                  )}
                </p>
              </SectionInfo>
            </div>
            <ul className="cmm-styli">
              {STYLUS_KEYS.map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    className={`btn ${tele.tool === k ? 'on' : ''}`}
                    aria-pressed={tele.tool === k}
                    disabled={tele.phase === 'run' || tele.phase === 'home'}
                    onClick={() => act('change', k)}
                  >
                    <StylusIcon id={k} />
                    <span>
                      <b>{STYLI[k].no}</b> {stylusName(k)}
                      <small className={tele.cals.includes(k) ? 'ok' : ''}>
                        {tele.tool === k ? `${L('v hlave', 'on the head')} · ` : ''}
                        {tele.cals.includes(k) ? L('kalibrovaný', 'qualified') : L('nekalibrovaný', 'not qualified')}
                      </small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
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
              label={L('Rýchlosť merania', 'Measuring speed')}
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
                        {charName(r)}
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
              ['zasobnik', L('Zásobník snímačov', 'Stylus rack')],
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

// schéma snímača na tlačidle
function StylusIcon({ id }) {
  const S = STYLI[id],
    L0 = -S.tips[0].off[2] * 0.3,
    r = Math.max(1.6, S.tips[0].d * 0.42);
  const arms =
    id === 'T4'
      ? [[12, 0]]
      : id === 'T5'
        ? [
            [-9, 0],
            [9, 0],
            [-5, 4],
            [5, -4],
          ]
        : [[0, 0]];
  return (
    <svg viewBox="-15 -5 30 44" width="26" height="38" aria-hidden="true">
      <rect x="-7" y="-4" width="14" height="4" rx="1" fill="#aeb6bd" />
      <line x1="0" y1="0" x2="0" y2={L0} stroke="#aeb6bd" strokeWidth={id === 'T3' ? 3 : 1.6} />
      {arms.map(([x, y], i) => (
        <g key={i}>
          <line x1="0" y1={L0} x2={x} y2={L0 + y} stroke="#aeb6bd" strokeWidth="1.3" />
          <circle cx={x} cy={L0 + y} r={r} fill="#e0344c" />
        </g>
      ))}
    </svg>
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
      : { idle: 'READY', run: L('MERANIE', 'MEASURING'), home: 'HOME', hold: 'HOLD', done: 'END' }[tele.phase] || '';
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
          <b>hp</b>
        </div>
      </section>
      <section className="prismo-console" aria-label={L('Ovládací panel', 'Control panel')}>
        <JoyPad label={L('X / Y', 'X / Y')} axes={[1, 1]} apiRef={apiRef} slot={0} />
        <div className="prismo-keys">
          <div className="prismo-lcd" aria-live="polite">
            X {tele.tip[0].toFixed(3)} · Y {tele.tip[1].toFixed(3)} · Z {tele.tip[2].toFixed(3)}
          </div>
          <div className="prismo-keyrow">
            {key('start', '▶', 'go', L('Spustiť meranie', 'Start measuring'))}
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
  // celý stôl, pri meraní dielu výrez okolo neho
  const [vx, vy, k] = d.view,
    ox = 415 - vx * k,
    oy = 250 + vy * k;
  const P = (x, y) => [ox + x * k, oy - y * k];
  g.save();
  g.beginPath();
  g.rect(251, 51, 329, 398);
  g.clip();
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
  g.restore();
  g.fillStyle = '#20262d';
  g.font = '12px Arial';
  g.fillText(d.stylus, 258, 443, 314);
  // pravý panel: znaky
  g.fillStyle = '#fff';
  g.fillRect(590, 50, 360, 400);
  g.fillStyle = '#20262d';
  g.font = 'bold 14px Arial';
  g.fillText(d.tx.results, 600, 72);
  g.font = '12px Arial';
  const rowH = d.results.length > 9 ? Math.min(38, 352 / d.results.length) : 38,
    dense = rowH < 30;
  if (dense) g.font = '11px Arial';
  d.results.forEach((r, i) => {
    const y = 94 + i * rowH;
    g.fillStyle = r.ok ? '#20262d' : '#c0181f';
    g.fillText(r.name, 600, y);
    g.textAlign = 'right';
    g.fillText(r.val, W - 18, y);
    g.textAlign = 'left';
    // tolerančný pás
    const x0 = 600,
      w = dense ? 342 : 200,
      span = r.hi - r.lo || 1,
      pos = clamp((r.dev - r.lo) / span, -0.1, 1.1);
    g.fillStyle = '#dfe5ea';
    const by = dense ? 4 : 8,
      bh = dense ? 4 : 8;
    g.fillRect(x0, y + by, w, bh);
    g.fillStyle = r.ok ? '#2fa34f' : '#e0413a';
    g.fillRect(x0 + clamp(pos, 0, 1) * w - 2, y + by - 2, 4, bh + (dense ? 3 : 6));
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
  dressMachine('prismo', x.root, x.G);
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
  const MAXP = 96;
  const marks = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.022, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x2fd06a, toneMapped: false }),
    MAXP,
  );
  marks.count = 0;
  marks.userData.noMerge = true;
  marks.frustumCulled = false; // body pribúdajú počas merania
  x.scene.add(marks);
  const mtx = new THREE.Matrix4();
  // obrazovka CALYPSO
  const scr = (() => {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    cv.width = 960;
    cv.height = 570;
    // monitor HP je 21 : 9 – vedľa meracieho programu je okno s výsledkami
    const wide = document.createElement('canvas');
    [wide.width, wide.height] = SCREEN.px;
    const tx = new THREE.CanvasTexture(wide);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    model.display.material.map = tx;
    model.display.material.color.set(0xffffff);
    model.display.material.needsUpdate = true;
    return { cv, tx, wide };
  })();
  apiRef.current.getHmiCanvas = () => scr?.cv || null;
  const running = () => cmm.S.phase === 'run' || cmm.S.phase === 'home';
  const placePart = () => {
    Object.values(model.parts).forEach((g) => (g.visible = false));
    const p = cmm.S.part;
    if (!p) return;
    const g = model.parts[p.kind],
      P = PARTS[p.kind];
    const [cx, cy] = P.corner
      ? [P.corner[0] + P.size[0] / 2 + p.pose.dx, P.corner[1] + P.size[1] / 2 + p.pose.dy]
      : [P.center[0] + p.pose.dx, P.center[1] + p.pose.dy];
    const [wx, wy, wz] = t2w(cx, cy, 0);
    g.position.set(wx, wy, wz);
    g.rotation.y = p.pose.rot;
    g.visible = true;
  };
  // plán riadi program ZEISS INSPECT na zapnutom počítači
  const measuring = () => cmm.S.phase === 'run' && !!cmm.S.plan;
  const act = {
    power: () => {
      if (running()) return say(L('Najprv zastav meranie.', 'Stop the measurement first.'));
      push('power', !c.power);
      cmm.power(c.power);
    },
    air: () => push('air', !c.air),
    pc: () => {
      if (c.pc === 'boot') return;
      st.msg = null; // splnený krok ruší staré upozornenie
      if (c.pc === 'off') return push('pc', 'boot');
      if (measuring()) return say(L('Najprv zastav meranie.', 'Stop the measurement first.'));
      apiRef.current.runInspect(false);
      push('pc', 'off');
    },
    app: () => {
      if (c.pc !== 'on')
        return say(c.pc === 'boot' ? L('Počítač ešte štartuje.', 'The computer is still starting.') : NEED().pc);
      if (measuring()) return say(L('Najprv zastav meranie.', 'Stop the measurement first.'));
      st.msg = null;
      apiRef.current.runInspect(!c.pcApp);
    },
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
      if (cmm.S.phase === 'hold' && !cmm.S.plan) return cmm.resume(); // prerušené referencovanie
      if (c.power && pcNeed(c)) return say(NEED()[pcNeed(c)]);
      if (cmm.S.phase === 'hold') return cmm.resume();
      if (running()) return;
      cmm.measure(c.plan);
      if (!cmm.S.alarm) push('verdict', '');
    },
    hold: () => cmm.hold(),
    reset: () => {
      if (c.estop) push('estop', false);
      cmm.reset();
    },
    load: (kind) => {
      if (running())
        return say(L('Počas merania sa obrobok nemení.', 'The workpiece is not changed during a measurement.'));
      if (cmm.S.tip[2] < 200)
        return say(L('Najprv zdvihni snímač nad 200 mm (Z+).', 'Raise the stylus above 200 mm first (Z+).'));
      push('part', kind);
      cmm.load(kind || null, 1);
      push('verdict', '');
      if (kind) push('plan', kind); // zvolí sa meranie upnutého dielu
      placePart();
    },
    plan: (p) => push('plan', p),
    change: (tool) => {
      if (c.estop) return (cmm.S.alarm = 'estop');
      if (!running()) cmm.change(tool);
    },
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
      push('pc', 'on');
      apiRef.current.runInspect(true);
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
  const blocked = (nx) => !!collides(cmm.S.part, nx, cmm.S.tool, cmm.S.ix);
  // ---------- dotyková obrazovka ----------
  const widgets = () => {
    const W = [],
      b = (x0, label, fn, on) => W.push({ x: x0, y: 570 - 56, w: 150, h: 40, label, fn, on });
    b(14, L('Referencovať', 'Reference'), act.home, cmm.S.phase === 'home');
    b(174, L('Kalibrácia', 'Qualify'), () => (push('plan', 'kalibracia'), act.start()), c.plan === 'kalibracia');
    b(334, L('Vyrovnanie', 'Alignment'), () => (push('plan', 'vyrovnanie'), act.start()), c.plan === 'vyrovnanie');
    b(494, L('Spustiť meranie', 'Measure'), act.start, cmm.S.phase === 'run');
    b(654, 'Stop', act.hold, cmm.S.phase === 'hold');
    b(814, 'Reset', act.reset, false);
    return W;
  };
  let lastW = [];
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
    if (P.corner) {
      const [W, D] = P.size,
        cx = P.corner[0] + W / 2 + p.pose.dx,
        cy = P.corner[1] + D / 2 + p.pose.dy;
      const T = (u, v) => [cx + (u - W / 2) * cs - (v - D / 2) * sn, cy + (u - W / 2) * sn + (v - D / 2) * cs];
      const rect = (x0, x1, y0, y1) => polys.push([T(x0, y0), T(x1, y0), T(x1, y1), T(x0, y1)]);
      rect(0, W, 0, D);
      const holes =
        P.holes ||
        Object.values(HOUSING.bores)
          .filter((h) => h.axis === 'z')
          .map((h) => ({ x: h.c[0], y: h.c[1], d: h.d }));
      if (p.kind === 'skrina') {
        // teleso skrine a priebeh vodorovných dier
        rect(...HOUSING.body.x, ...HOUSING.body.y);
        rect(78, 102, 25, 35);
        rect(120, 140, 57, 73);
        rect(40, 60, 57, 73);
      }
      holes.forEach((h) =>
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
  // snímače, ktoré majú kalibrované všetky guľôčky
  const calibrated = () => STYLUS_KEYS.filter((t) => STYLI[t].tips.every((_, ix) => cmm.S.cals[tipKey(t, ix)]));
  const view = () => {
    const p = cmm.S.part;
    if (!p || !['vyrovnanie', p.kind].includes(cmm.S.plan)) return [350, 450, 0.42];
    const P = PARTS[p.kind];
    return P.corner ? [P.corner[0] + P.size[0] / 2, P.corner[1] + P.size[1] / 2, 1.42] : [...P.center, 3];
  };
  const steps = () => {
    const S = cmm.S;
    const base = [
      [L('Vzduch a referencovanie', 'Air and referencing'), S.homed, S.phase === 'home'],
      S.part?.kind === 'skrina'
        ? [L('Kalibrácia 5 snímačov', 'Qualify 5 styli'), calibrated().length === 5, S.plan === 'sustava' && running()]
        : [L('Kalibrácia snímača', 'Stylus qualification'), !!S.cal, S.plan === 'kalibracia' && running()],
    ];
    if (S.part?.kind === 'skrina')
      base.push(
        [L('Vyrovnanie: A, B, čelo', 'Alignment: A, B, front'), !!S.align, S.plan === 'vyrovnanie' && running()],
        [
          L('Rovina a diery skrine', 'Housing plane and bores'),
          !!S.reports.find((r) => r.plan === 'skrina'),
          S.plan === 'skrina' && running(),
        ],
      );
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
        planName: planName(cmm.S.plan === 'vymena' && running() ? 'vymena' : c.plan),
        view: view(),
        stylus: cmm.S.tool ? `${tipLabel(tipKey(cmm.S.tool, cmm.S.ix))} · ${stylusName(cmm.S.tool)}` : stylusName(null),
        phase: cmm.S.phase,
        status: { idle: 'READY', run: L('MERANIE', 'MEASURING'), home: 'HOME', hold: 'HOLD', done: 'END' }[cmm.S.phase],
        alarm: cmm.S.alarm,
        steps: steps(),
        outline: outline(),
        pts,
        tip: cmm.S.tip,
        results: cmm.S.results.map((r) => ({
          name: charName(r),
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
    drawWide();
    scr.tx.needsUpdate = true;
  };
  // zakrivený monitor pri stroji: vľavo merací program, vpravo náhľad protokolu; plocha počítača je na celú šírku
  const drawWide = () => {
    const g = scr.wide.getContext('2d'),
      [W, H] = SCREEN.px;
    if (c.pc !== 'on' || !c.pcApp) return drawPc(g, W, H, c.pc, performance.now() / 1000);
    g.fillStyle = '#05080b';
    g.fillRect(0, 0, W, H);
    if (!c.power) return g.drawImage(scr.cv, (W - 960) / 2, 0);
    g.drawImage(scr.cv, 0, 0);
    g.fillStyle = '#3a4550';
    g.fillRect(964, 0, W - 964, H);
    g.fillStyle = '#fff';
    g.fillRect(982, 16, W - 1000, H - 32);
    g.fillStyle = '#12309a';
    g.fillRect(982, 16, W - 1000, 8);
    g.font = 'bold 22px Arial';
    g.fillText(L('Protokol', 'Report'), 1000, 56);
    g.fillStyle = '#4b5661';
    g.font = '14px Arial';
    g.fillText(planName(c.plan), 1000, 80, W - 1040);
    const list = cmm.S.results.slice(-20);
    list.forEach((q, i) => {
      const y = 112 + i * 21;
      g.fillStyle = i % 2 ? '#fff' : '#eef2f5';
      g.fillRect(992, y - 15, W - 1020, 21);
      g.fillStyle = q.ok ? '#1d8a43' : '#c62a20';
      g.fillRect(998, y - 9, 9, 9);
      g.fillStyle = '#1d252c';
      g.fillText(charName(q), 1016, y, 200);
      g.textAlign = 'right';
      g.fillText(q.kind === 'form' ? um(q.act) : q.act.toFixed(4), W - 34, y, 110);
      g.textAlign = 'left';
    });
    if (!list.length) {
      g.fillStyle = '#7b8791';
      g.fillText(L('Zatiaľ bez výsledkov', 'No results yet'), 1000, 116, W - 1040);
    }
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
    LL('Spustiť meranie', 'Start measuring'),
    LL('Spustí alebo obnoví zvolený merací plán.', 'Starts or resumes the selected inspection plan.'),
    act.start,
  );
  btn(
    B.stop,
    LL('Stop', 'Stop'),
    LL(
      'Zastaví meranie – pokračuje sa tlačidlom Spustiť meranie.',
      'Stops the measurement – continue with Start measuring.',
    ),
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
    pracovisko: () => v3(14.6, 14.6, 4.0),
  });
  let lit = null;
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
    zasobnik: () => [[1.6, 13.4, 3.2], [-0.9, 9.6, -4.2], true],
    panel: () => [[0.2, 10.2, 11.2], [0.2, 6.9, 7.4], true],
    pracovisko: () => [[18.8, 17.0, 30], [15.8, 9.8, 4.2], true],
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
  model.setTip(...cmm.S.tip, cmm.S.tool, cmm.S.ix);
  cmm.restoreCals();
  cmm.load(c.part || null, 1);
  placePart();
  const update = (dt, t) => {
    // vzduch: tlak stúpa a klesá s ventilom
    st.air = approach(st.air, c.air ? PRISMO.air : 0, (c.air ? 3 : 2) * dt);
    cmm.setAir(st.air);
    cmm.setEnv({ temp: c.temp, comp: c.comp, slow: c.zone });
    if (c.estop && running()) cmm.hold();
    // zatvorený program alebo vypnutý počítač meranie pozastaví
    if (measuring() && cmm.S.plan !== 'vymena' && pcNeed(c)) {
      cmm.hold();
      say(
        L(
          'Program ZEISS INSPECT nebeží – meranie je pozastavené.',
          'ZEISS INSPECT is not running – measurement paused.',
        ),
      );
    }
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
    // po kalibrácii alebo vyrovnaní sa zvolí meranie dielu, aby ďalší štart nemeral znova guľu
    const done = cmm.S.phase === 'done';
    if (done && !st.done && cmm.S.part && cmm.S.plan === c.plan && c.plan !== cmm.S.part.kind)
      push('plan', cmm.S.part.kind);
    st.done = done;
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
    // ručný posuv (tlačidlá alebo joysticky), nie počas merania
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
    model.setTip(...cmm.S.tip, cmm.S.tool, cmm.S.ix);
    model.panel.estop.position.y = c.estop ? -0.04 : 0;
    model.pcLed.material.color.setHex(c.pc === 'off' ? 0x24282b : 0xf4f9ff);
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
    const ball = model.ball;
    if (lit && lit !== ball) lit.material.emissive.setHex(0x000000);
    lit = ball;
    ball.material.emissive.setHex(cmm.S.touch < 0.12 ? 0x55ff99 : 0x000000);
    if (scr && t - last > 0.25) {
      last = t;
      drawScreen();
    }
  };
  const measure = () => ({
    homed: cmm.S.homed,
    cal: cmm.S.cal,
    cals: cmm.S.cals,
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
      cal: cmm.S.cals[tipKey(cmm.S.tool || 'T1', cmm.S.ix)] || null,
      tool: cmm.S.tool,
      plan: cmm.S.plan,
      cals: calibrated(),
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
