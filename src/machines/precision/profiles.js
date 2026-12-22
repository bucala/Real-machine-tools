import { L } from '../../core/i18n';
// Dimensions transcribed from the supplied manufacturer catalogues. Scene units = 100 mm.
export const RXU = {
  id: 'rxu1001',
  brand: 'Röders',
  name: 'RXU 1001 DSH',
  controller: 'RMS6 · ISO training interface',
  K: 1,
  table: 600,
  mag: 24,
  hA: 101,
  X: [-400, 400],
  Y: [-450, 405],
  nose: [76, 576],
  A: [-115, 115],
  rapid: 60000,
  rapidZ: 60000,
  vA: 90,
  vC: 180,
  smax: 24000,
  mmax: 67,
  // Catalogue supplies torque, not a spindle power curve. Load is an educational estimate.
  pmax: Infinity,
  tc: 6,
  tcY: 350,
  maxToolDiameter: 35,
  maxToolLength: 250,
  weight: 21000,
  maxWorkpiece: 800,
  envelope: [3500, 5300, 3550],
  source: 'Röders catalogue, supplied PDF pp. 58–59; Ø600 round table variant',
};
export function validateRxuTool(tool) {
  if (tool.d > RXU.maxToolDiameter)
    throw new Error(
      L(
        'RXU 1001 DSH · štandardné vreteno: nástroj max. Ø35 mm.',
        'RXU 1001 DSH · standard spindle: tool max. Ø35 mm.',
      ),
    );
  if (tool.l > RXU.maxToolLength)
    throw new Error(
      L('Výukový profil RXU: dĺžka nástroja max. 250 mm.', 'RXU training profile: tool length max. 250 mm.'),
    );
}
// KOVOSVIT MAS, katalóg MCV str. 11, 13, 16 – 17. Stôl s kolískou ide v osiach X a Y (krížový stôl), vreteník len
// v osi Z. Kinematika programu je preto rovnaká ako pri strojoch, kde sa hýbe nástroj, len pohyb ukazuje stôl.
// Výkres pracovného priestoru: X 880 mm, z toho 530 mm vpravo od osi otočného stola; čelo vretena 20 – 540 mm nad stolom.
const MCV_AXIS = 60; // výška osi kolísky nad plochou stola – odhad z výkresu
export const MCV = {
  id: 'mcv1000',
  brand: 'KOVOSVIT MAS',
  name: 'MCV 1000 SPRINT 5AX',
  controller: 'HEIDENHAIN · iTNC 530',
  K: 1,
  screen: 'itnc',
  pivotY: 12.5 + MCV_AXIS / 100, // plocha stola 1 250 mm nad podlahou
  table: 520,
  mag: 30,
  hA: MCV_AXIS,
  X: [-350, 530],
  Y: [-295, 295],
  nose: [20 - MCV_AXIS, 540 - MCV_AXIS],
  A: [-110, 110],
  rapid: 40000,
  rapidZ: 40000,
  vA: (12 * 360) / 60,
  vC: (20 * 360) / 60, // 12 a 20 ot/min
  smax: 18000,
  pmax: 35,
  mmax: 120, // Siemens 25 / 35 kW, 86 / 120 Nm (S1 / S6-40 %)
  tc: 4,
  tcY: 250,
  maxToolDiameter: 125,
  maxToolLength: 350,
  maxWorkpiece: 400,
  weight: 13000,
  // domčeky kolísky v súradniciach stroja (mm od osi stola a osi A): vreteno ani nástroj do nich nesmú naraziť
  guard: [
    { x: [-640, -330], y: 200, top: 135 },
    { x: [330, 690], y: 200, top: 135 },
  ],
};
export function validateMcvTool(tool) {
  if (tool.d > MCV.maxToolDiameter)
    throw new Error(
      L('MCV 1000: nástroj max. Ø125 mm (susedné miesta prázdne).', 'MCV 1000: tool max. Ø125 mm (neighbours empty).'),
    );
  if (tool.l > MCV.maxToolLength)
    throw new Error(L('MCV 1000: dĺžka nástroja max. 350 mm.', 'MCV 1000: tool length max. 350 mm.'));
}
// kontrola nástroja podľa stroja; Hermle nemá v simulátore obmedzenie
export const validateTool = (id, tool) =>
  id === RXU.id ? validateRxuTool(tool) : id === MCV.id ? validateMcvTool(tool) : undefined;
export const RXU_PROGRAM = `%
O1001 (ROEDERS - ISO TRAINING POST)
(T3 D=10. CR=0. - flat end mill)
G21 G90 G17 G40 G49 G80
T3 M6
S16000 M3
G54 G43 H3
G0 X0 Y0 Z20
M8
G0 Z2
G1 Z-2 F180
G1 X10 F900
G2 X10 Y0 I-10 J0
G1 X0
G0 Z20
M5 M9
G53 G0 Z0
M30
%`;

// Manufacturer EX500 web specification, screenshots supplied by the user 2026-11-05.
// The separate EXD catalogue describes EDM drilling and is NOT the source for this sinker.
export const EX500 = {
  id: 'ex500',
  brand: 'OSCARMAX',
  name: 'EX 500',
  X: [-250, 250],
  Y: [-200, 200],
  Z: 450,
  table: [850, 450],
  workpiece: [1020, 710],
  tankHeight: 355,
  chuck: [130, 480],
  maxWorkpiece: 2300,
  maxElectrode: 200,
  weight: 3000,
  current: 60,
  powerKva: 10,
  tankLitres: 850,
  filterMicrons: 20,
  filters: 6,
  envelope: [2493, 2810.5, 2778],
  structure: 'column-moving',
  source: 'https://www.oscaredm.com/en-US/p182-die-sinker-electrical-discharge-machine-ex-500',
};
