// Signálny maják stroja: ktoré svetlo svieti a ktoré bliká, určuje stav stroja (význam farieb podľa
// EN 60204-1: červená = porucha, žltá = stroj čaká na obsluhu, zelená = beží).
//   off     stroj je vypnutý – nesvieti nič
//   ready   zapnutý a pripravený – žltá svieti
//   run     program beží – zelená svieti
//   wait    program stojí a čaká (FEED HOLD, M0, otvorené dvere počas programu) – žltá bliká
//   done    program skončil, obrobok treba vybrať – zelená bliká
//   alarm   alarm alebo núdzový STOP – červená bliká rýchlo
// Bez závislosti na scéne stroja; testované v tests/beacon.test.js.

export const BEACON = {
  off: {},
  ready: { yellow: 0 },
  run: { green: 0 },
  wait: { yellow: 1.1 },
  done: { green: 0.8 },
  alarm: { red: 2.2 },
};
const LIT = { red: 0xff2a1a, yellow: 0xffb81a, green: 0x2aff5a };

// svetlá zapnuté v čase t (s): hodnota v tabuľke je frekvencia blikania v Hz, 0 = svieti trvale
export const beaconLights = (state, t) => {
  const s = BEACON[state] || BEACON.off;
  return Object.fromEntries(
    ['red', 'yellow', 'green'].map((c) => [c, c in s && (s[c] === 0 || (t * s[c]) % 1 < 0.55)]),
  );
};

// stav majáka z bežných príznakov stroja
export const beaconState = ({ power = true, alarm = false, run = false, wait = false, done = false }) =>
  !power ? 'off' : alarm ? 'alarm' : run ? 'run' : wait ? 'wait' : done ? 'done' : 'ready';

// lamps = { red, yellow, green } – siete segmentov. Každý segment dostane vlastný materiál, aby sa so stavom
// nerozsvietili aj iné diely rovnakej farby (tlačidlá, výstražné štítky).
export function createBeacon(lamps) {
  const list = Object.entries(lamps)
    .filter(([, m]) => m)
    .map(([color, mesh]) => {
      const mat = (mesh.material = mesh.material.clone());
      mesh.userData.noMerge = true;
      mat.emissive.setHex(LIT[color]);
      mat.emissiveIntensity = 0;
      return { color, mat };
    });
  let time = 0,
    level = {};
  return {
    set(state, dt) {
      time += dt;
      const on = beaconLights(state, time);
      for (const { color, mat } of list) {
        // žiarovka nenabehne okamžite: krátky prechod je v 3D čitateľnejší než tvrdé preblikávanie
        const v = level[color] || 0,
          next = v + ((on[color] ? 1 : 0) - v) * Math.min(1, dt * 18);
        level[color] = next;
        mat.emissiveIntensity = next * 1.7;
      }
    },
  };
}
