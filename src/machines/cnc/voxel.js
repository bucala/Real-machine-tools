// Polotovar ako voxelové pole so znamienkovou vzdialenosťou (kladná v materiáli) v ráme stola (mm).
// Úber: f = min(f, d_nástroja) – rotačný nástroj ľubovoľne natočený (plochý, toroidný, guľový, kužeľový hrot),
// takže funguje aj 5-osé obrábanie s podrezaniami. Tvar však neurčuje mriežka: na každej hrane mriežky, ktorú
// povrch pretína, je uložený presný priesečník s nástrojom a normála plochy („Hermitove dáta“). Sieť sa z nich
// skladá metódou dual contouring – roviny, valce aj ostré hrany vychádzajú s odchýlkou v stotinách milimetra,
// nezávisle od rozlíšenia. Povrch sa počíta po blokoch 16³, obnovujú sa len zmenené bloky.
// Bez three.js – testované v tests/cnc.test.js a tests/stockAccuracy.test.js.
import { tapLead } from './tooling';

const CH = 16,
  UNIT = 2048, // dielov vzdialenosti na jeden krok mriežky
  LIM = 32767,
  T1 = 65534; // rozsah uloženej polohy priesečníka (0 = neplatný)
export function createStock({ min, max, res }) {
  const pad = 2,
    nx = Math.ceil((max[0] - min[0]) / res) + 2 * pad + 1,
    ny = Math.ceil((max[1] - min[1]) / res) + 2 * pad + 1,
    nz = Math.ceil((max[2] - min[2]) / res) + 2 * pad + 1;
  const o = [min[0] - pad * res, min[1] - pad * res, min[2] - pad * res],
    q = res / UNIT; // q = mm na jednotku hodnoty
  const f = new Int16Array(nx * ny * nz);
  const cx = Math.ceil(nx / CH),
    cy = Math.ceil(ny / CH),
    cz = Math.ceil(nz / CH);
  const dirty = new Uint8Array(cx * cy * cz).fill(1);
  const boxSdf = (x, y, z) => {
    // kladná vnútri polotovaru
    const dx = Math.min(x - min[0], max[0] - x),
      dy = Math.min(y - min[1], max[1] - y),
      dz = Math.min(z - min[2], max[2] - z);
    if (dx >= 0 && dy >= 0 && dz >= 0) return Math.min(dx, dy, dz);
    const ox = Math.max(0, -dx),
      oy = Math.max(0, -dy),
      oz = Math.max(0, -dz);
    return -Math.hypot(ox, oy, oz);
  };
  const quant = (v) => (v > LIM ? LIM : v < -LIM ? -LIM : Math.round(v));
  const fillBox = () => {
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++)
          f[i + nx * (j + ny * k)] = quant(boxSdf(o[0] + i * res, o[1] + j * res, o[2] + k * res) / q);
  };
  fillBox();
  const vox = res * res * res;
  let removed = 0;

  // ---------------- priesečníky povrchu s hranami mriežky ----------------
  // uzol (i, j, k) vlastní hrany do +x, +y, +z; pre každú: poloha (0 = žiadna) a normála von z materiálu
  // (oktaédrické kódovanie). Pole sa zakladá len pre bloky, cez ktoré povrch prechádza.
  const edges = new Map();
  const STR = [1, nx, nx * ny];
  const edgeAt = (i, j, k, a, make) => {
    const id = (i >> 4) + cx * ((j >> 4) + cy * (k >> 4));
    let arr = edges.get(id);
    if (!arr) {
      if (!make) return null;
      edges.set(id, (arr = new Uint16Array(CH * CH * CH * 9)));
    }
    edgeAt.o = (((i & 15) + CH * ((j & 15) + CH * (k & 15))) * 3 + a) * 3;
    return arr;
  };
  const setEdge = (arr, e, t, x, y, z) => {
    const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
    let u = x / s,
      v = y / s;
    if (z < 0) {
      const u0 = u;
      u = (1 - Math.abs(v)) * (u0 >= 0 ? 1 : -1);
      v = (1 - Math.abs(u0)) * (v >= 0 ? 1 : -1);
    }
    arr[e] = 1 + Math.round(Math.min(1, Math.max(0, t)) * T1);
    arr[e + 1] = Math.round((u + 1) * 32767);
    arr[e + 2] = Math.round((v + 1) * 32767);
  };
  const N = [0, 0, 0];
  const getNormal = (arr, e) => {
    let u = arr[e + 1] / 32767 - 1,
      v = arr[e + 2] / 32767 - 1;
    const z = 1 - Math.abs(u) - Math.abs(v);
    if (z < 0) {
      const u0 = u;
      u = (1 - Math.abs(v)) * (u0 >= 0 ? 1 : -1);
      v = (1 - Math.abs(u0)) * (v >= 0 ? 1 : -1);
    }
    const l = Math.hypot(u, v, z) || 1;
    N[0] = u / l;
    N[1] = v / l;
    N[2] = z / l;
  };
  // priesečníky nedotknutého kvádra: hrana v smere osi a pretína len steny kolmé na a
  const boxEdges = () => {
    const D = [nx, ny, nz];
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const id = i + nx * (j + ny * k),
            c = [i, j, k];
          for (let a = 0; a < 3; a++) {
            if (c[a] >= D[a] - 1) continue;
            const s0 = f[id] > 0;
            if (s0 === f[id + STR[a]] > 0) continue;
            const wall = s0 ? max[a] : min[a],
              arr = edgeAt(i, j, k, a, true);
            setEdge(
              arr,
              edgeAt.o,
              (wall - o[a]) / res - c[a],
              a === 0 ? (s0 ? 1 : -1) : 0,
              a === 1 ? (s0 ? 1 : -1) : 0,
              a === 2 ? (s0 ? 1 : -1) : 0,
            );
          }
        }
  };
  boxEdges();

  // nástroj: tip (špička), v (jednotková os smerom k vretenu), t = { kind, d, cr, tip, lc }
  const toolDist = (t) => {
    const R = t.d / 2,
      cr = Math.min(t.cr || 0, R),
      lc = t.lc;
    if (t.kind === 'cone') {
      const h = ((t.tip || 118) * Math.PI) / 360,
        ch = Math.cos(h),
        sh = Math.sin(h);
      return (z, r) => Math.max(r * ch - z * sh, r - R, z - lc);
    }
    if (t.kind === 'tap') {
      // závitník: valec Ø d s kužeľovým nábehom (tooling.js)
      const { rt, lead } = tapLead(t),
        h = Math.atan2(R - rt, lead),
        ch = Math.cos(h),
        sh = Math.sin(h);
      return (z, r) => Math.max((r - rt) * ch - z * sh, r - R, -z, z - lc);
    }
    return (z, r) => {
      let d;
      if (z < cr) {
        const rr = Math.max(r - (R - cr), 0),
          dz = z - cr;
        d = Math.sqrt(rr * rr + dz * dz) - cr;
      } else d = Math.max(r - R, -z); // vnútri: aj vzdialenosť k čelu – presná hĺbka dna (nie o pol voxelu hlbšie)
      return d > z - lc ? d : z - lc;
    };
  };
  const clampBox = (lo, hi) => ({
    i0: Math.max(0, Math.floor((lo[0] - o[0]) / res)),
    i1: Math.min(nx - 1, Math.ceil((hi[0] - o[0]) / res)),
    j0: Math.max(0, Math.floor((lo[1] - o[1]) / res)),
    j1: Math.min(ny - 1, Math.ceil((hi[1] - o[1]) / res)),
    k0: Math.max(0, Math.floor((lo[2] - o[2]) / res)),
    k1: Math.min(nz - 1, Math.ceil((hi[2] - o[2]) / res)),
  });
  // obal valca okolo úsečky tip + v·⟨z0, z1⟩ s rezervou jedného kroku mriežky
  const cylBox = (tip, v, R, z0, z1) => {
    const e0 = [tip[0] + v[0] * z0, tip[1] + v[1] * z0, tip[2] + v[2] * z0],
      e1 = [tip[0] + v[0] * z1, tip[1] + v[1] * z1, tip[2] + v[2] * z1];
    const ext = (a) => R * Math.sqrt(Math.max(0, 1 - a * a)) + res;
    return [
      [0, 1, 2].map((a) => Math.min(e0[a], e1[a]) - ext(v[a])),
      [0, 1, 2].map((a) => Math.max(e0[a], e1[a]) + ext(v[a])),
    ];
  };
  const markDirty = (b) => {
    if (!b) return;
    for (let k = Math.max(0, Math.floor((b.k0 - 1) / CH)); k <= Math.min(cz - 1, Math.floor((b.k1 + 1) / CH)); k++)
      for (let j = Math.max(0, Math.floor((b.j0 - 1) / CH)); j <= Math.min(cy - 1, Math.floor((b.j1 + 1) / CH)); j++)
        for (let i = Math.max(0, Math.floor((b.i0 - 1) / CH)); i <= Math.min(cx - 1, Math.floor((b.i1 + 1) / CH)); i++)
          dirty[i + cx * (j + cy * k)] = 1;
  };
  // odobratie telesa zadaného znamienkovou vzdialenosťou dist(x, y, z) (záporná v telese) v obale ⟨lo, hi⟩ (mm)
  let buf = new Float64Array(4096);
  const P = [0, 0, 0];
  const G = [0, 0, 0],
    kinked = new Set(); // hrany mriežky, ktorých normála leží na zlome dvoch plôch
  // smer do nástroja (vonkajšia normála obrobku); false, ak bod leží na zlome dvoch plôch
  const gradient = (dist, x, y, z, h) => {
    G[0] = dist(x - h, y, z) - dist(x + h, y, z);
    G[1] = dist(x, y - h, z) - dist(x, y + h, z);
    G[2] = dist(x, y, z - h) - dist(x, y, z + h);
    return Math.hypot(G[0], G[1], G[2]) > 1.995 * h;
  };
  const carve = (lo, hi, dist) => {
    const b = clampBox(lo, hi);
    const { i0, i1, j0, j1, k0, k1 } = b;
    if (i0 > i1 || j0 > j1 || k0 > k1) return { n: 0, ops: 0, changed: false };
    const wx = i1 - i0 + 1,
      wy = j1 - j0 + 1,
      total = wx * wy * (k1 - k0 + 1);
    if (buf.length < total) buf = new Float64Array(total * 2);
    let n = 0,
      ops = 0,
      touched = false,
      w = 0;
    for (let k = k0; k <= k1; k++) {
      const z = o[2] + k * res;
      for (let j = j0; j <= j1; j++) {
        const y = o[1] + j * res;
        let idx = i0 + nx * (j + ny * k);
        for (let i = i0; i <= i1; i++, idx++, w++) {
          // hlboko v už odobranom priestore sa nič nezmení (sused takého uzla nemôže byť v materiáli)
          if (f[idx] < -1.5 * UNIT) {
            buf[w] = 1;
            continue;
          }
          const d = dist(o[0] + i * res, y, z);
          buf[w] = d;
          if (d < 0) touched = true;
          if (d > res * 2) continue;
          ops++;
          const val = d / q,
            cur = f[idx];
          if (val < cur) {
            const next = quant(val);
            if (cur > 0 && next <= 0) n++;
            f[idx] = next;
          }
        }
      }
    }
    if (!touched) return { n, ops, changed: false };
    // nové priesečníky: hrana s jedným koncom v materiáli (p) a druhým v nástroji (s)
    let changed = false;
    const W = [1, wx, wx * wy],
      h = res * 1e-3;
    w = 0;
    for (let k = k0; k <= k1; k++)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++, w++) {
          const idx = i + nx * (j + ny * k),
            in0 = f[idx] > 0;
          for (let a = 0; a < 3; a++) {
            if (a === 0 ? i === i1 : a === 1 ? j === j1 : k === k1) continue;
            if (in0 === f[idx + STR[a]] > 0) continue;
            const da = buf[w],
              db = buf[w + W[a]];
            const dOut = in0 ? db : da;
            if (dOut > q) continue; // vonkajší koniec nie je v nástroji – povrch tu nemení on
            // koreň dist na hrane (t od uzla i, j, k); da a db majú opačné znamienko
            let ta = 0,
              tb = 1,
              fa = da,
              fb = db,
              // uzol presne na ploche nástroja (rovina prechádza mriežkou) = priesečník v tomto uzle
              t = dOut >= 0 === in0 ? 1 : 1e-9;
            const base = [o[0] + i * res, o[1] + j * res, o[2] + k * res];
            if (fa * fb < 0)
              for (let it = 0; it < 24; it++) {
                t = it % 4 === 3 ? (ta + tb) / 2 : ta + ((tb - ta) * fa) / (fa - fb);
                P[0] = base[0];
                P[1] = base[1];
                P[2] = base[2];
                P[a] += t * res;
                const v = dist(P[0], P[1], P[2]);
                if (Math.abs(v) < 1e-6) break;
                if (v < 0 === fa < 0) {
                  ta = t;
                  fa = v;
                } else {
                  tb = t;
                  fb = v;
                }
              }
            const arr = edgeAt(i, j, k, a, true),
              e = edgeAt.o;
            let same = false;
            if (arr[e]) {
              const old = (arr[e] - 1) / T1;
              if (in0 ? t > old + 1e-4 : t < old - 1e-4) continue;
              if (Math.abs(t - old) <= 1e-4) {
                // tá istá plocha; prepíše sa len normála zapísaná na zlome
                if (!kinked.has(idx * 3 + a)) continue;
                same = true;
              }
            }
            P[0] = base[0];
            P[1] = base[1];
            P[2] = base[2];
            P[a] += t * res;
            // na hrane nástroja (dno × plášť) je normála zmesou dvoch plôch: vezme sa čistá z tesného okolia
            const clean = gradient(dist, P[0], P[1], P[2], h);
            if (clean) kinked.delete(idx * 3 + a);
            else {
              if (same) continue;
              kinked.add(idx * 3 + a);
              for (let s = 0; s < 6; s++) {
                const v = s & 1 ? 8 * h : -8 * h;
                if (gradient(dist, P[0] + (s < 2 ? v : 0), P[1] + (s >> 1 === 1 ? v : 0), P[2] + (s > 3 ? v : 0), h))
                  break;
              }
            }
            setEdge(arr, e, t, G[0], G[1], G[2]);
            changed = true;
          }
        }
    if (n || changed) markDirty(b);
    removed += n;
    return { n, ops, changed };
  };
  // úber nástrojom v jednej polohe, alebo pri posune z tip0 do tip bez zmeny osi (presný objem prejdený nástrojom)
  const cut = (tip, v, t, tip0 = null) => {
    const td = toolDist(t),
      R = t.d / 2;
    let [lo, hi] = cylBox(tip, v, R, 0, t.lc);
    if (!tip0) {
      return carve(lo, hi, (x, y, z) => {
        const px = x - tip[0],
          py = y - tip[1],
          pz = z - tip[2],
          a = px * v[0] + py * v[1] + pz * v[2],
          r2 = px * px + py * py + pz * pz - a * a;
        return td(a, r2 > 0 ? Math.sqrt(r2) : 0);
      });
    }
    const [lo0, hi0] = cylBox(tip0, v, R, 0, t.lc);
    lo = lo.map((q0, a) => Math.min(q0, lo0[a]));
    hi = hi.map((q0, a) => Math.max(q0, hi0[a]));
    const d = [tip[0] - tip0[0], tip[1] - tip0[1], tip[2] - tip0[2]],
      da = d[0] * v[0] + d[1] * v[1] + d[2] * v[2],
      l = [d[0] - da * v[0], d[1] - da * v[1], d[2] - da * v[2]],
      l2 = l[0] * l[0] + l[1] * l[1] + l[2] * l[2];
    return carve(lo, hi, (x, y, z) => {
      // najbližšia poloha nástroja na dráhe (kolmo na os); pri zápichu tá hlbšia
      const px = x - tip0[0],
        py = y - tip0[1],
        pz = z - tip0[2];
      let s = da < 0 ? 1 : 0;
      if (l2 > 1e-12) {
        s = (px * l[0] + py * l[1] + pz * l[2]) / l2;
        s = s < 0 ? 0 : s > 1 ? 1 : s;
      }
      const qx = px - s * d[0],
        qy = py - s * d[1],
        qz = pz - s * d[2],
        a = qx * v[0] + qy * v[1] + qz * v[2],
        r2 = qx * qx + qy * qy + qz * qz - a * a;
      return td(a, r2 > 0 ? Math.sqrt(r2) : 0);
    });
  };
  // Nerotujúca hranolová elektróda (hĺbiaca elektroerózia): odoberie kváder ⟨lo, hi⟩
  const cutBox = (lo, hi) =>
    carve(
      lo.map((v) => v - res),
      hi.map((v) => v + res),
      (x, y, z) => {
        const dx = Math.max(lo[0] - x, x - hi[0]),
          dy = Math.max(lo[1] - y, y - hi[1]),
          dz = Math.max(lo[2] - z, z - hi[2]),
          m = Math.max(dx, dy, dz);
        return m <= 0 ? m : Math.hypot(Math.max(0, dx), Math.max(0, dy), Math.max(0, dz));
      },
    );
  // pre každý voxel vo valci okolo osi: callback(index, z, r) – kontrola kolízie
  const scan = (tip, v, R, z0, z1, fn) => {
    const { i0, i1, j0, j1, k0, k1 } = clampBox(...cylBox(tip, v, R, z0, z1));
    for (let k = k0; k <= k1; k++) {
      const pz = o[2] + k * res - tip[2];
      for (let j = j0; j <= j1; j++) {
        const py = o[1] + j * res - tip[1],
          base = nx * (j + ny * k);
        for (let i = i0; i <= i1; i++) {
          const px = o[0] + i * res - tip[0],
            z = px * v[0] + py * v[1] + pz * v[2];
          if (z < z0 || z > z1) continue;
          const r2 = px * px + py * py + pz * pz - z * z,
            r = r2 > 0 ? Math.sqrt(r2) : 0;
          if (r <= R) fn(base + i, z, r);
        }
      }
    }
  };
  // kolízia driekom alebo držiakom: počet voxelov materiálu (s rezervou) v danom valci
  const hits = (tip, v, R, z0, z1) => {
    let n = 0;
    scan(tip, v, R, z0, z1, (idx) => {
      if (f[idx] > UNIT / 2) n++;
    });
    return n;
  };
  // ---------------- sieť povrchu (dual contouring) ----------------
  const at = (i, j, k) => f[i + nx * (j + ny * k)];
  // 12 hrán bunky: posun uzla, ktorý hranu vlastní, a os hrany
  const EDGES = [
    [0, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
    [0, 1, 1, 0],
    [0, 0, 0, 1],
    [1, 0, 0, 1],
    [0, 0, 1, 1],
    [1, 0, 1, 1],
    [0, 0, 0, 2],
    [1, 0, 0, 2],
    [0, 1, 0, 2],
    [1, 1, 0, 2],
  ];
  const X = [0, 0, 0, 0, 0, 0]; // priesečník hrany: poloha v krokoch mriežky a normála
  const crossing = (i, j, k, a) => {
    const v0 = at(i, j, k),
      v1 = f[i + nx * (j + ny * k) + STR[a]];
    if (v0 > 0 === v1 > 0) return false;
    const arr = edgeAt(i, j, k, a, false),
      e = edgeAt.o;
    let t;
    if (arr && arr[e]) {
      t = (arr[e] - 1) / T1;
      getNormal(arr, e);
    } else {
      // bez uloženého priesečníka (práca uložená staršou verziou): interpolácia vzdialenostného poľa
      t = v0 / (v0 - v1);
      const g = (di, dj, dk) =>
        at(Math.min(nx - 1, i + di), Math.min(ny - 1, j + dj), Math.min(nz - 1, k + dk)) -
        at(Math.max(0, i - di), Math.max(0, j - dj), Math.max(0, k - dk));
      const gx = g(1, 0, 0),
        gy = g(0, 1, 0),
        gz = g(0, 0, 1),
        l = Math.hypot(gx, gy, gz) || 1;
      N[0] = -gx / l;
      N[1] = -gy / l;
      N[2] = -gz / l;
    }
    X[0] = i;
    X[1] = j;
    X[2] = k;
    X[a] += t;
    X[3] = N[0];
    X[4] = N[1];
    X[5] = N[2];
    return true;
  };
  // vrchol bunky (i, j, k): bod s najmenšou vzdialenosťou od dotykových rovín všetkých priesečníkov
  const solveCell = (i, j, k) => {
    const ns = [];
    let mx = 0,
      my = 0,
      mz = 0,
      m = 0;
    const pts = [];
    for (const [di, dj, dk, a] of EDGES) {
      if (!crossing(i + di, j + dj, k + dk, a)) continue;
      pts.push(X[0] - i, X[1] - j, X[2] - k);
      ns.push(X[3], X[4], X[5]);
      mx += X[0] - i;
      my += X[1] - j;
      mz += X[2] - k;
      m++;
    }
    if (!m) {
      return null;
    }
    mx /= m;
    my /= m;
    mz /= m;
    const l = 0.001 * m;
    let a00 = l,
      a01 = 0,
      a02 = 0,
      a11 = l,
      a12 = 0,
      a22 = l,
      b0 = 0,
      b1 = 0,
      b2 = 0;
    for (let e = 0; e < m * 3; e += 3) {
      const u = ns[e],
        v = ns[e + 1],
        w = ns[e + 2],
        d = u * (pts[e] - mx) + v * (pts[e + 1] - my) + w * (pts[e + 2] - mz);
      a00 += u * u;
      a01 += u * v;
      a02 += u * w;
      a11 += v * v;
      a12 += v * w;
      a22 += w * w;
      b0 += u * d;
      b1 += v * d;
      b2 += w * d;
    }
    const c00 = a11 * a22 - a12 * a12,
      c01 = a02 * a12 - a01 * a22,
      c02 = a01 * a12 - a02 * a11,
      det = a00 * c00 + a01 * c01 + a02 * c02,
      c11 = a00 * a22 - a02 * a02,
      c12 = a01 * a02 - a00 * a12,
      c22 = a00 * a11 - a01 * a01;
    const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const px = cl(mx + (c00 * b0 + c01 * b1 + c02 * b2) / det),
      py = cl(my + (c01 * b0 + c11 * b1 + c12 * b2) / det),
      pz = cl(mz + (c02 * b0 + c12 * b1 + c22 * b2) / det);
    return { x: o[0] + (i + px) * res, y: o[1] + (j + py) * res, z: o[2] + (k + pz) * res, ns, out: [] };
  };
  const meshChunk = (ci, cj, ck) => {
    const x0 = ci * CH,
      y0 = cj * CH,
      z0 = ck * CH,
      S = CH + 1;
    const cells = new Map(),
      pos = [],
      nor = [],
      raw = [],
      idx = [];
    const cell = (i, j, k) => {
      if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return null;
      const key = i - x0 + 1 + S * (j - y0 + 1 + S * (k - z0 + 1));
      let c = cells.get(key);
      if (c === undefined) cells.set(key, (c = solveCell(i, j, k)));
      return c;
    };
    // vrchol pre plochu s normálou (u, v, w): hladké plochy zdieľajú vrchol, na ostrej hrane má každá plocha svoj
    const corner = (c, u, v, w, isRaw) => {
      let sx = 0,
        sy = 0,
        sz = 0;
      for (let e = 0; e < c.ns.length; e += 3)
        if (c.ns[e] * u + c.ns[e + 1] * v + c.ns[e + 2] * w > 0.8) {
          sx += c.ns[e];
          sy += c.ns[e + 1];
          sz += c.ns[e + 2];
        }
      const l = Math.hypot(sx, sy, sz);
      if (l > 0) {
        sx /= l;
        sy /= l;
        sz /= l;
      } else {
        sx = u;
        sy = v;
        sz = w;
      }
      for (const e of c.out) if (e[4] === isRaw && e[0] * sx + e[1] * sy + e[2] * sz > 0.9995) return e[3];
      const id = pos.length / 3;
      pos.push(c.x, c.y, c.z);
      nor.push(sx, sy, sz);
      raw.push(isRaw);
      c.out.push([sx, sy, sz, id, isRaw]);
      return id;
    };
    const fit = (a, b, c, u, v, w) => {
      // zhoda normály trojuholníka s normálou plochy
      const ax = b.x - a.x,
        ay = b.y - a.y,
        az = b.z - a.z,
        bx = c.x - a.x,
        by = c.y - a.y,
        bz = c.z - a.z,
        gx = ay * bz - az * by,
        gy = az * bx - ax * bz,
        gz = ax * by - ay * bx,
        l = Math.hypot(gx, gy, gz);
      return l < 1e-9 ? 1 : (gx * u + gy * v + gz * w) / l;
    };
    const quad = (a, b, c, d, flip, axis, i, j, k) => {
      if (!a || !b || !c || !d) return;
      crossing(i, j, k, axis);
      const u = X[3],
        v = X[4],
        w = X[5];
      const isRaw =
        Math.abs(boxSdf(o[0] + X[0] * res, o[1] + X[1] * res, o[2] + X[2] * res)) < 0.004 &&
        Math.abs(axis === 0 ? u : axis === 1 ? v : w) > 0.999
          ? 1
          : 0;
      if (flip) [b, d] = [d, b];
      const ia = corner(a, u, v, w, isRaw),
        ib = corner(b, u, v, w, isRaw),
        ic = corner(c, u, v, w, isRaw),
        id = corner(d, u, v, w, isRaw);
      // uhlopriečka, pri ktorej trojuholníky lepšie sledujú skutočnú plochu (neprerezáva hrany)
      const d1 = Math.min(fit(a, b, c, u, v, w), fit(a, c, d, u, v, w)),
        d2 = Math.min(fit(a, b, d, u, v, w), fit(b, c, d, u, v, w));
      if (d1 >= d2 - 1e-6) idx.push(ia, ib, ic, ia, ic, id);
      else idx.push(ia, ib, id, ib, ic, id);
    };
    for (let k = z0; k < Math.min(z0 + CH, nz - 1); k++)
      for (let j = y0; j < Math.min(y0 + CH, ny - 1); j++)
        for (let i = x0; i < Math.min(x0 + CH, nx - 1); i++) {
          const v0 = at(i, j, k) > 0;
          if (j > 0 && k > 0 && v0 !== at(i + 1, j, k) > 0)
            quad(cell(i, j - 1, k - 1), cell(i, j, k - 1), cell(i, j, k), cell(i, j - 1, k), !v0, 0, i, j, k);
          if (i > 0 && k > 0 && v0 !== at(i, j + 1, k) > 0)
            quad(cell(i - 1, j, k - 1), cell(i - 1, j, k), cell(i, j, k), cell(i, j, k - 1), !v0, 1, i, j, k);
          if (i > 0 && j > 0 && v0 !== at(i, j, k + 1) > 0)
            quad(cell(i - 1, j - 1, k), cell(i, j - 1, k), cell(i, j, k), cell(i - 1, j, k), !v0, 2, i, j, k);
        }
    return {
      pos: new Float32Array(pos),
      nor: new Float32Array(nor),
      raw: new Uint8Array(raw),
      idx: new Uint32Array(idx),
    };
  };
  // celý povrch pre CAD: jeden vrchol na bunku, štvoruholník na každý priesečník hrany mriežky s povrchom
  // a k nemu presný bod a normála skutočnej plochy (hp, hn) – z nich core/surfaceBrep.js zostaví plochy
  const surface = () => {
    const ids = new Map(),
      points = [],
      quads = [],
      hp = [],
      hn = [];
    const vertex = (i, j, k) => {
      if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return -1;
      const key = i + nx * (j + ny * k);
      let id = ids.get(key);
      if (id === undefined) {
        const c = solveCell(i, j, k);
        id = c ? points.push([c.x, c.y, c.z]) - 1 : -1;
        ids.set(key, id);
      }
      return id;
    };
    const quad = (list, flip, axis, i, j, k) => {
      const q = list.map(([a, b, c]) => vertex(a, b, c));
      if (q.some((v) => v < 0)) return;
      crossing(i, j, k, axis);
      hp.push([o[0] + X[0] * res, o[1] + X[1] * res, o[2] + X[2] * res]);
      hn.push([X[3], X[4], X[5]]);
      quads.push(flip ? [q[0], q[3], q[2], q[1]] : q);
    };
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const v0 = at(i, j, k) > 0;
          if (j && k && v0 !== at(i + 1, j, k) > 0)
            quad(
              [
                [i, j - 1, k - 1],
                [i, j, k - 1],
                [i, j, k],
                [i, j - 1, k],
              ],
              !v0,
              0,
              i,
              j,
              k,
            );
          if (i && k && v0 !== at(i, j + 1, k) > 0)
            quad(
              [
                [i - 1, j, k - 1],
                [i - 1, j, k],
                [i, j, k],
                [i, j, k - 1],
              ],
              !v0,
              1,
              i,
              j,
              k,
            );
          if (i && j && v0 !== at(i, j, k + 1) > 0)
            quad(
              [
                [i - 1, j - 1, k],
                [i, j - 1, k],
                [i, j, k],
                [i - 1, j, k],
              ],
              !v0,
              2,
              i,
              j,
              k,
            );
        }
    return { points, quads, hp, hn };
  };
  const takeDirty = (limit = Infinity, prio = null) => {
    const out = [];
    const list = [];
    for (let i = 0; i < dirty.length; i++) if (dirty[i]) list.push(i);
    if (prio) {
      const pc = [
        Math.floor((prio[0] - o[0]) / res / CH),
        Math.floor((prio[1] - o[1]) / res / CH),
        Math.floor((prio[2] - o[2]) / res / CH),
      ];
      const dd = (id) => {
        const i = id % cx,
          j = Math.floor(id / cx) % cy,
          k = Math.floor(id / (cx * cy));
        return Math.abs(i - pc[0]) + Math.abs(j - pc[1]) + Math.abs(k - pc[2]);
      };
      list.sort((a, b) => dd(a) - dd(b));
    }
    for (const id of list.slice(0, limit)) {
      dirty[id] = 0;
      out.push({ id, ...meshChunk(id % cx, Math.floor(id / cx) % cy, Math.floor(id / (cx * cy))) });
    }
    return out;
  };
  const volume = () => {
    let n = 0;
    for (let i = 0; i < f.length; i++) if (f[i] > 0) n++;
    return n * vox;
  };
  const inside = (p) => {
    // je bod v materiáli?
    const i = Math.round((p[0] - o[0]) / res),
      j = Math.round((p[1] - o[1]) / res),
      k = Math.round((p[2] - o[2]) / res);
    if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return false;
    return f[i + nx * (j + ny * k)] > 0;
  };
  // znamienková vzdialenosť v mm (kladná v materiáli) s trilineárnou interpoláciou – na meranie obrobku
  const sdfAt = (p) => {
    const gx = (p[0] - o[0]) / res,
      gy = (p[1] - o[1]) / res,
      gz = (p[2] - o[2]) / res;
    const i = Math.floor(gx),
      j = Math.floor(gy),
      k = Math.floor(gz);
    if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return -4 * res;
    const fx = gx - i,
      fy = gy - j,
      fz = gz - k,
      at = (a, b, c) => f[i + a + nx * (j + b + ny * (k + c))];
    const l = (a, b, t) => a + (b - a) * t;
    const v = l(
      l(l(at(0, 0, 0), at(1, 0, 0), fx), l(at(0, 1, 0), at(1, 1, 0), fx), fy),
      l(l(at(0, 0, 1), at(1, 0, 1), fx), l(at(0, 1, 1), at(1, 1, 1), fx), fy),
      fz,
    );
    return v * q;
  };
  // obnova uloženého obrobku rovnakých rozmerov (rozpracovaná práca); staršie uloženia majú hrubšie pole Int8
  // bez priesečníkov – tie sa dopočítajú interpoláciou
  const threads = []; // vyrezané závity (core/thread.js) – skrutkovica je jemnejšia než mriežka, preto má vlastnú plochu
  const restore = (field, removedVolume, savedEdges = null, savedThreads = null, savedBare = null) => {
    if (!field || field.length !== f.length) return false;
    const old = field instanceof Int8Array ? UNIT / 32 : 1;
    for (let i = 0; i < f.length; i++) f[i] = field[i] * old;
    edges.clear();
    if (savedEdges) for (const [id, arr] of savedEdges) edges.set(id, arr.slice());
    removed = removedVolume / vox;
    threads.splice(0, threads.length, ...(savedThreads || []));
    bare = null;
    if (savedBare) makeBare(savedBare);
    dirty.fill(1);
    return true;
  };
  // Presný STEP potrebuje na mieste závitu len predvŕtanú dieru so skosením: pri prvom závite sa preto odloží
  // kópia obrobku, ktorú menia všetky ďalšie rezy okrem závitníkov.
  let bare = null;
  const makeBare = (saved) => {
    bare = createStock({ min, max, res });
    bare.restore(saved.field, saved.removed, saved.edges);
  };
  const cutAll = (tip, v, t, from) => {
    if (t.kind === 'tap') {
      if (!bare) makeBare({ field: f, removed: 0, edges });
    } else bare?.cut(tip, v, t, from);
    return cut(tip, v, t, from);
  };
  return {
    threads,
    untapped: () => bare || { surface },
    bare: () => bare && { field: bare.field.slice(), edges: bare.edges, removed: 0 },
    restore,
    carve,
    cut: cutAll,
    cutBox,
    hits,
    takeDirty,
    surface,
    volume,
    inside,
    sdfAt,
    removed: () => removed * vox,
    vox,
    res,
    min,
    max,
    dims: [nx, ny, nz],
    chunks: [cx, cy, cz],
    o,
    field: f,
    edges,
    boxSdf,
  };
}
