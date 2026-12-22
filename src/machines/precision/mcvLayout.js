// MAS MCV 1000 SPRINT 5AX – hlavné polohy modelu. Jednotka scény = 100 mm; os vretena je v x = 0, z = 0, y od podlahy.
// Pevné údaje sú z katalógu (dráhy, výška stola, výška stroja 3 300 mm), rozmery plechov podľa snímok na str. 1, 9 a 11.
export const MCV_LAYOUT = {
  left: -13.5,
  right: 13.5,
  front: 9.0,
  rear: -15.5,
  trayBottom: 2.6,
  baseTop: 9.6,
  roof: 22.72,
  panelTop: 23.2, // biely ľavý panel je vyšší než dvere a strecha za nimi
  coverTop: 33,
  panelRight: -4.5,
  // ľavé krídlo sa odsunie za biely panel, vidno z neho len pás s madlom; pravé pole ostáva na mieste (podľa fotografií)
  doors: [
    { x: -4.5, z: 9.42, travel: 7.7 },
    { x: 4.5, z: 9.02, travel: 0 },
  ],
  leaf: { width: 9, bottom: 9.65, top: 22.68, overlap: 0.4 },
  drum: { x: -10, y: 24, r: 4.5 },
  arm: { x: -3.6, r: 3.6 },
  stand: { x: 19.4, z: 7.4 },
};
// fázy výmeny ramenom (podiel času výmeny v cnc/sim.js: 0,3 – 0,4 zíde vreteník, 0,4 – 0,7 je vreteno prázdne)
const ramp = (u, a, b) => {
  const k = Math.max(0, Math.min(1, (u - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export function armPhase(u) {
  return {
    pocket: ramp(u, 0.06, 0.28) - ramp(u, 0.82, 0.98), // sklopenie čakacieho miesta zásobníka
    turn: ramp(u, 0.3, 0.39) * 90 + ramp(u, 0.47, 0.6) * 180 + ramp(u, 0.7, 0.8) * 90, // z parkovania, výmena, späť (°)
    down: ramp(u, 0.4, 0.46) - ramp(u, 0.61, 0.69), // vytiahnutie nástrojov z kužeľov
    carry: u >= 0.4 && u < 0.7, // rameno nesie oba nástroje
    swapped: u >= 0.7, // starý nástroj je v čakacom mieste
  };
}
