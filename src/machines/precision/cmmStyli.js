// Snímače stroja ZEISS PRISMO: päť zostáv v zásobníku, ich guľôčky a výmena.
// Poloha guľôčky (off, mm) je od dosadacej plochy výmennej dosky; dir = smer ramena od drieku ku guľôčke.
const down = [0, 0, -1];
export const STYLI = {
  T1: { no: 1, r: 1, tips: [{ off: [0, 0, -50], dir: down, d: 3 }] },
  T2: { no: 2, r: 0.6, tips: [{ off: [0, 0, -100], dir: down, d: 1.5 }] },
  T3: { no: 3, r: 2.8, tips: [{ off: [0, 0, -100], dir: down, d: 8 }] },
  // zalomený 90°: driek 100 mm, rameno 40 mm dozadu (Y+)
  T4: { no: 4, r: 1, tips: [{ off: [0, 40, -100], dir: [0, 1, 0], d: 3 }] },
  // hviezdica: štyri ramená 25 mm
  T5: {
    no: 5,
    r: 0.7,
    tips: [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].map(([x, y]) => ({ off: [25 * x, 25 * y, -100], dir: [x, y, 0], d: 2 })),
  },
};
export const STYLUS_KEYS = Object.keys(STYLI);
export const tipKey = (tool, ix = 0) => `${tool}.${ix}`;
// označenie guľôčky v protokole: „2“, pri viacerých ramenách „5.1“
export const tipLabel = (key) => {
  const [t, i] = key.split('.');
  return STYLI[t].tips.length > 1 ? `${STYLI[t].no}.${+i + 1}` : String(STYLI[t].no);
};
export const tipOf = (tool, ix = 0) => (tool ? STYLI[tool].tips[ix] : { off: [0, 0, 0], dir: down, d: 0 });

// zásobník: doska snímača visí vo vidlici otvorenej dopredu; hodnoty sú poloha dosadacej plochy (mm)
export const RACK = {
  x: (tool) => 60 + (STYLI[tool].no - 1) * 90,
  y: 870,
  z: 200,
  front: 800, // nájazd pred vidlicu
  travel: 330, // výška prejazdu nad zásobníkom
  beam: { x: [0, 480], y: [893, 912], z: [186, 206] },
};

// výmena snímača ako dráha dosadacej plochy: odloženie do vidlice zepredu, nabratie zhora
export function exchange(from, to) {
  const out = [];
  if (from === to) return out;
  if (from) {
    const x = RACK.x(from);
    out.push(
      { at: [x, RACK.front, RACK.travel] },
      { at: [x, RACK.front, RACK.z] },
      { at: [x, RACK.y, RACK.z], slow: true, act: { tool: null } },
      { at: [x, RACK.y, RACK.travel] },
    );
  }
  if (to) {
    const x = RACK.x(to);
    out.push(
      { at: [x, RACK.y, RACK.travel] },
      { at: [x, RACK.y, RACK.z], slow: true, act: { tool: to } },
      { at: [x, RACK.front, RACK.z], slow: true },
      { at: [x, RACK.front, RACK.travel] },
    );
  }
  return out;
}

// body snímača pre kontrolu kolízie: [poloha, polomer]; m = poloha dosadacej plochy
export function stylusPoints(tool, m) {
  if (!tool) return [];
  const S = STYLI[tool],
    L = -S.tips[0].off[2],
    out = [];
  S.tips.forEach(({ off, d }) => {
    out.push([[m[0] + off[0], m[1] + off[1], m[2] + off[2]], d / 2]);
    const side = Math.hypot(off[0], off[1]);
    for (let s = 4; s < side; s += 4) {
      const k = 1 - s / side;
      out.push([[m[0] + off[0] * k, m[1] + off[1] * k, m[2] - L], S.r]);
    }
  });
  const straight = S.tips.length === 1 && !S.tips[0].off[0] && !S.tips[0].off[1];
  for (let z = straight ? 4 : 0; z < L; z += 4) out.push([[m[0], m[1], m[2] - L + z], S.r]);
  return out;
}
