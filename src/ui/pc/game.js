// Malá strieľačka na počítači pri meracom stroji: vlastný vykresľovač lúčmi (raycasting), steny, príšera a zbraň
// sú kreslené výpočtom – bez cudzích obrázkov a zvukov.
export const GW = 320,
  GH = 200;
const VIEW = 168, // výška obrazu nad stavovým riadkom
  FOV = 0.66;
export const MAP = [
  '1111111111111111',
  '1000000200000001',
  '1000000200000001',
  '1003300000033001',
  '1003000000003001',
  '1000000220000001',
  '1220000220000221',
  '1000000000000001',
  '1000300000030001',
  '1000300000030001',
  '1000000222000001',
  '1000000000000001',
  '1111111111111111',
];
export const solid = (x, y) => (MAP[Math.floor(y)]?.[Math.floor(x)] ?? '1') !== '0';

// dĺžka lúča po prvú stenu (DDA); vráti { d, side, tile, u }
export function castRay(px, py, dx, dy) {
  let mx = Math.floor(px),
    my = Math.floor(py),
    side = 0;
  const ax = Math.abs(1 / (dx || 1e-9)),
    ay = Math.abs(1 / (dy || 1e-9)),
    sx = dx < 0 ? -1 : 1,
    sy = dy < 0 ? -1 : 1;
  let tx = (dx < 0 ? px - mx : mx + 1 - px) * ax,
    ty = (dy < 0 ? py - my : my + 1 - py) * ay;
  for (let i = 0; i < 64; i++) {
    if (tx < ty) ((tx += ax), (mx += sx), (side = 0));
    else ((ty += ay), (my += sy), (side = 1));
    if (solid(mx + 0.5, my + 0.5)) break;
  }
  const d = side ? ty - ay : tx - ax,
    u = side ? px + d * dx : py + d * dy;
  return { d, side, tile: +(MAP[my]?.[mx] ?? 1), u: u - Math.floor(u) };
}

const rnd = (x, y, s) => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
// textúry stien 64 × 64: tehla, plech s nitmi, zelený kameň
function textures() {
  return [1, 2, 3].map((k) => {
    const t = new Uint8Array(64 * 64 * 3);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const n = rnd(x, y, k) * 0.22 + rnd(x >> 2, y >> 2, k) * 0.2;
        let c;
        if (k === 1) {
          const row = y >> 4,
            joint = y % 16 < 2 || (x + (row % 2) * 16) % 32 < 2;
          c = joint ? [52, 44, 40] : [128, 52, 38];
        } else if (k === 2) {
          const edge = x % 32 < 2 || y % 32 < 2,
            rivet = Math.hypot((x % 32) - 6, (y % 32) - 6) < 2.2;
          c = edge ? [40, 42, 46] : rivet ? [170, 172, 176] : [96, 100, 108];
        } else c = rnd(x >> 3, y >> 3, 9) > 0.5 ? [66, 92, 52] : [54, 78, 46];
        const i = (y * 64 + x) * 3;
        for (let q = 0; q < 3; q++) t[i + q] = Math.max(0, Math.min(255, c[q] * (0.72 + n)));
      }
    return t;
  });
}
// príšera 24 × 28 z písmen (vlastná kresba)
const IMP = [
  '......a..........a......',
  '.....ab..........ba.....',
  '.....abb........bba.....',
  '......abbccccccbba......',
  '.......cccccccccc.......',
  '......cccccccccccc......',
  '......ccyycccyyccc......',
  '......ccyrcccyrccc......',
  '......cccccccccccc......',
  '.......ccddddddcc.......',
  '.......cdwdwdwddc.......',
  '........dddddddd........',
  '....ccc..cccccc..ccc....',
  '...cccccccccccccccccc...',
  '..cccccccceeeecccccccc..',
  '..ccc.ccceeeeeeccc.ccc..',
  '..cc..ccceeeeeeccc..cc..',
  '.ccc..ccceeeeeeccc..ccc.',
  '.cc...cccceeeecccc...cc.',
  '.ww...cccccccccccc...ww.',
  '......cccccccccccc......',
  '......ccccc..ccccc......',
  '......cccc....cccc......',
  '......cccc....cccc......',
  '.....cccc......cccc.....',
  '.....ccc........ccc.....',
  '....cccc........cccc....',
  '....wwww........wwww....',
];
const INK = {
  a: [214, 200, 170],
  b: [150, 134, 104],
  c: [138, 60, 40],
  d: [48, 8, 8],
  e: [176, 96, 62],
  w: [236, 226, 200],
  y: [255, 224, 64],
  r: [220, 30, 20],
};

export function createGame() {
  const tex = textures(),
    depth = new Float32Array(GW);
  const S = {
    x: 2.5,
    y: 7.5,
    a: 0,
    keys: {},
    t: 0,
    bob: 0,
    fire: 0,
    ammo: 50,
    health: 100,
    moved: false,
    mobs: [
      { x: 8.5, y: 7.4, hp: 3, hit: 0 },
      { x: 12.5, y: 9.2, hp: 3, hit: 0 },
      { x: 11.5, y: 2.5, hp: 3, hit: 0 },
    ],
  };
  const press = (k, on) => {
    S.keys[k] = on;
    if (on && k === 'fire' && S.fire <= 0 && S.ammo > 0) {
      S.fire = 0.28;
      S.ammo--;
      const hit = S.mobs
        .filter((m) => m.hp > 0)
        .map((m) => {
          const dx = m.x - S.x,
            dy = m.y - S.y,
            d = Math.hypot(dx, dy);
          let da = Math.atan2(dy, dx) - S.a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          return { m, d, off: Math.abs(Math.tan(da)) * d, front: Math.abs(da) < 1 };
        })
        .filter((q) => q.front && q.off < 0.4 && castRay(S.x, S.y, Math.cos(S.a), Math.sin(S.a)).d > q.d)
        .sort((p, q) => p.d - q.d)[0];
      if (hit) ((hit.m.hp -= 1), (hit.m.hit = 0.15));
    }
  };
  // vráti true pri prvom pohybe hráča
  const step = (dt) => {
    S.t += dt;
    S.fire = Math.max(0, S.fire - dt);
    const k = S.keys,
      turn = (k.right ? 1 : 0) - (k.left ? 1 : 0),
      go = (k.up ? 1 : 0) - (k.down ? 1 : 0),
      side = (k.sr ? 1 : 0) - (k.sl ? 1 : 0);
    S.a += turn * 2.4 * dt;
    if (go || side) {
      const v = 3 * dt,
        nx = S.x + (Math.cos(S.a) * go - Math.sin(S.a) * side) * v,
        ny = S.y + (Math.sin(S.a) * go + Math.cos(S.a) * side) * v,
        pad = 0.22;
      if (!solid(nx + Math.sign(nx - S.x) * pad, S.y)) S.x = nx;
      if (!solid(S.x, ny + Math.sign(ny - S.y) * pad)) S.y = ny;
      S.bob += dt * 9;
    }
    for (const m of S.mobs) {
      m.hit = Math.max(0, m.hit - dt);
      if (m.hp <= 0) continue;
      const dx = S.x - m.x,
        dy = S.y - m.y,
        d = Math.hypot(dx, dy);
      if (d > 1.3 && d < 9) {
        const nx = m.x + (dx / d) * 0.7 * dt,
          ny = m.y + (dy / d) * 0.7 * dt;
        if (!solid(nx, m.y)) m.x = nx;
        if (!solid(m.x, ny)) m.y = ny;
      }
    }
    const first = !S.moved && !!(turn || go || side);
    if (first) S.moved = true;
    return first;
  };
  // obraz do poľa RGBA 320 × 200 (stavový riadok kreslí drawHud)
  const render = (out) => {
    const dx = Math.cos(S.a),
      dy = Math.sin(S.a),
      px = -dy * FOV,
      py = dx * FOV,
      mid = VIEW / 2 + Math.sin(S.bob) * 1.5;
    const put = (x, y, r, g, b) => {
      const i = (y * GW + x) * 4;
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = 255;
    };
    const flash = S.fire > 0.2 ? 1.35 : 1;
    for (let y = 0; y < VIEW; y++) {
      // strop a podlaha s perspektívou
      const p = y - mid,
        d = (VIEW * 0.5) / Math.max(1, Math.abs(p)),
        s = Math.min(1, 1.5 / d) * flash;
      const wx = S.x + d * (dx - px),
        wy = S.y + d * (dy - py),
        ux = (2 * d * px) / GW,
        uy = (2 * d * py) / GW;
      for (let x = 0; x < GW; x++) {
        const cx = Math.floor((wx + ux * x) * 2),
          cy = Math.floor((wy + uy * x) * 2),
          q = ((cx + cy) & 1 ? 0.8 : 1) * s;
        if (p < 0) put(x, y, 46 * q, 40 * q, 44 * q);
        else put(x, y, 92 * q, 74 * q, 58 * q);
      }
    }
    for (let x = 0; x < GW; x++) {
      const cam = (2 * x) / GW - 1,
        r = castRay(S.x, S.y, dx + px * cam, dy + py * cam),
        h = VIEW / Math.max(0.05, r.d),
        top = mid - h / 2,
        t = tex[r.tile - 1] || tex[0],
        u = Math.floor(r.u * 64),
        shade = Math.min(1, 2.6 / (r.d + 1)) * (r.side ? 0.78 : 1) * flash;
      depth[x] = r.d;
      for (let y = Math.max(0, Math.ceil(top)); y < Math.min(VIEW, top + h); y++) {
        const i = (Math.floor(((y - top) / h) * 64) * 64 + u) * 3;
        put(x, y, Math.min(255, t[i] * shade), Math.min(255, t[i + 1] * shade), Math.min(255, t[i + 2] * shade));
      }
    }
    const inv = 1 / (px * dy - dx * py);
    for (const m of [...S.mobs].sort((p, q) => Math.hypot(q.x - S.x, q.y - S.y) - Math.hypot(p.x - S.x, p.y - S.y))) {
      const rx = m.x - S.x,
        ry = m.y - S.y,
        tx = inv * (dy * rx - dx * ry),
        ty = inv * (-py * rx + px * ry);
      if (ty < 0.3) continue;
      const cx = (GW / 2) * (1 + tx / ty),
        full = VIEW / ty,
        dead = m.hp <= 0,
        h = full * (dead ? 0.22 : 0.82),
        w = full * 0.7,
        y1 = mid + full / 2,
        y0 = y1 - h,
        s = Math.min(1, 3 / (ty + 1)) * flash;
      for (let x = Math.max(0, Math.floor(cx - w / 2)); x < Math.min(GW, cx + w / 2); x++) {
        if (depth[x] < ty) continue;
        const u = Math.min(23, Math.max(0, Math.floor(((x - cx + w / 2) / w) * 24)));
        for (let y = Math.max(0, Math.floor(y0)); y < Math.min(VIEW, y1); y++) {
          const c = INK[IMP[Math.min(27, Math.max(0, Math.floor(((y - y0) / h) * 28)))][u]];
          if (c) put(x, y, m.hit ? 255 : c[0] * s, m.hit ? 210 : c[1] * s, m.hit ? 190 : c[2] * s);
        }
      }
    }
  };
  return { S, press, step, render };
}

// zbraň a stavový riadok sa kreslia na hotový obraz
export function drawHud(g, S, labels) {
  const sway = Math.sin(S.bob / 2) * 4,
    kick = S.fire > 0 ? S.fire * 26 : 0,
    x = GW / 2 + sway,
    y = VIEW + kick;
  g.save();
  g.beginPath();
  g.rect(0, 0, GW, VIEW);
  g.clip();
  if (S.fire > 0.18) {
    g.fillStyle = '#ffd34a';
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 8 : 19,
        a = (i / 16) * Math.PI * 2;
      g.lineTo(x + r * Math.cos(a), y - 52 + r * Math.sin(a));
    }
    g.fill();
    g.fillStyle = '#fff6d0';
    g.beginPath();
    g.arc(x, y - 52, 7, 0, 7);
    g.fill();
  }
  g.fillStyle = '#23262b';
  g.fillRect(x - 7, y - 50, 14, 40);
  g.fillStyle = '#4b5058';
  g.fillRect(x - 5, y - 50, 4, 40);
  g.fillStyle = '#15171a';
  g.fillRect(x - 11, y - 24, 22, 26);
  g.fillStyle = '#5a3a22';
  g.fillRect(x - 16, y - 13, 32, 16);
  g.fillStyle = '#c98f66';
  g.fillRect(x - 21, y - 10, 13, 14);
  g.fillRect(x + 8, y - 10, 13, 14);
  g.restore();
  g.fillStyle = '#5b5f66';
  g.fillRect(0, VIEW, GW, GH - VIEW);
  g.fillStyle = '#7d828a';
  g.fillRect(0, VIEW, GW, 2);
  g.textAlign = 'center';
  [
    [S.ammo, labels.ammo, 45],
    [`${S.health}%`, labels.health, 115],
    [S.mobs.filter((m) => m.hp > 0).length, labels.left, 270],
  ].forEach(([v, name, cx]) => {
    g.fillStyle = '#d32a1c';
    g.font = 'bold 17px monospace';
    g.fillText(String(v), cx, VIEW + 18);
    g.fillStyle = '#d9dce0';
    g.font = '7px Arial';
    g.fillText(name, cx, VIEW + 28);
  });
  // tvár operátora
  g.fillStyle = '#2b2e33';
  g.fillRect(178, VIEW + 3, 28, 27);
  g.fillStyle = '#d9a37c';
  g.fillRect(184, VIEW + 9, 16, 17);
  g.fillStyle = '#e8b414';
  g.fillRect(182, VIEW + 5, 20, 6);
  g.fillStyle = '#1b1b1b';
  g.fillRect(187, VIEW + 15, 3, 2);
  g.fillRect(194, VIEW + 15, 3, 2);
  g.fillRect(188, VIEW + 21, 8, 1);
  g.textAlign = 'left';
}
