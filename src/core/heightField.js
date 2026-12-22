// Výšková mapa obrobku pre frézky, brúsku a obrážačku. Dno rezu je presné v každom uzle; steny sú presné vďaka tomu,
// že na každej hrane mriežky je uložené miesto, kde ju pretína okraj nástroja: uzly na hornom aj dolnom okraji
// steny sa pri kreslení posunú presne naň. Stena je zvislá a na rozmer nezávisle od hustoty siete, takže zodpovedá
// aj export STEP a STL.
import * as THREE from 'three';
import { clamp } from './util';

// ---------- výšková mapa obrobku: horná plocha + bočné steny, obrobené miesta sú svetlé ----------
function createHeightField({ NX, NZ, W, D, H, raw, cut, mat, init, base = 0 }) {
  const VN = (NX + 1) * (NZ + 1),
    dX = W / NX,
    dZ = D / NZ;
  const hgt = new Float32Array(VN).fill(H),
    mask = new Uint8Array(VN),
    // poloha steny na hrane uzol → susedný uzol v smere X (párne) a Z (nepárne): 0 = žiadna, 0–1 = podiel hrany,
    // záporná = dno pri stene stúpa (guľová fréza), posúva sa len horný okraj
    walls = new Float32Array(VN * 2),
    corner = new Uint8Array(VN); // uzol v pravouhlom rohu nástroja
  const fill0 = () => {
    if (!init) {
      hgt.fill(H);
      return;
    }
    for (let j = 0; j <= NZ; j++)
      for (let i = 0; i <= NX; i++) hgt[j * (NX + 1) + i] = init(-W / 2 + i * dX, -D / 2 + j * dZ);
  };
  fill0();
  // dva okrajové prstence: vonkajší (spodok bočnej steny) a vnútorný (horná hrana steny) – stena má vlastné vrcholy,
  // takže farba obrobenej plochy sa neprelieva na boky
  const GX = NX + 5,
    GZ = NZ + 5,
    pos = new Float32Array(GX * GZ * 3),
    col = new Float32Array(GX * GZ * 3),
    idx = [];
  for (let j = 0; j < GZ - 1; j++)
    for (let i = 0; i < GX - 1; i++) {
      const a = j * GX + i,
        d = a + GX;
      idx.push(a, d, a + 1, a + 1, d, d + 1);
    }
  const STEP = 2e-4; // výškový rozdiel, ktorý je už stena (0,02 mm)
  // vlastné steny uzla (i, j): posun na stenu shift a kind: 0 žiadna, 1 jedna stena alebo oblúk, 2 pravouhlý roh
  const shift = [0, 0];
  const wallKind = (i, j) => {
    const v = j * (NX + 1) + i,
      h = hgt[v];
    let up = 0,
      low = 0;
    shift[0] = shift[1] = 0;
    // posun po hrane mriežky z uzla n v smere osi a (0 = X, 1 = Z)
    const along = (n, a, sgn) => {
      const t = Math.abs(walls[(sgn > 0 ? n : n - (a ? NX + 1 : 1)) * 2 + a]);
      return t ? (sgn > 0 ? t : t - 1) * (a ? dZ : dX) : Infinity;
    };
    for (let a = 0; a < 2; a++) {
      const n = a ? NZ : NX,
        c = a ? j : i,
        st = a ? NX + 1 : 1;
      for (const sgn of [1, -1]) {
        if (c + sgn < 0 || c + sgn > n) continue;
        const w = walls[(sgn > 0 ? v : v - st) * 2 + a],
          dh = hgt[v + sgn * st] - h;
        if (!w || Math.abs(dh) < STEP || (w < 0 && dh > 0)) continue;
        const d = along(v, a, sgn);
        if (!shift[a] || Math.abs(d) < Math.abs(shift[a])) shift[a] = d;
        if (dh > 0) low |= 1 << a;
        else up |= 1 << a;
      }
    }
    if (!low && !up) return 0;
    if (!shift[0] || !shift[1]) return 1;
    if (low && up) return 1;
    if (low) {
      if (corner[v]) return 2;
    } else {
      // výčnelok: roh je len tam, kde obe steny pokračujú rovno aj vedľa uzla
      const p = shift[0] > 0 ? 1 : -1,
        q = shift[1] > 0 ? 1 : -1;
      if (i - p < 0 || i - p > NX || j - q < 0 || j - q > NZ) return 2;
      if (
        Math.abs(along(v - q * (NX + 1), 0, p) - shift[0]) < 1e-3 * dX &&
        Math.abs(along(v - p, 1, q) - shift[1]) < 1e-3 * dZ
      )
        return 2;
    }
    // oblúk nástroja: najbližší bod tetivy medzi oboma priesečníkmi
    const [x, z] = shift,
      k = (x * z) / (x * x + z * z);
    shift[0] = k * z;
    shift[1] = k * x;
    return 1;
  };
  const wallShift = (i, j) => {
    if (wallKind(i, j)) return;
    // uzol oproti pravouhlému rohu dostane ten istý bod
    for (const p of [1, -1])
      for (const q of [1, -1]) {
        if (i + p < 0 || i + p > NX || j + q < 0 || j + q > NZ) continue;
        const v = j * (NX + 1) + i;
        if (Math.abs(hgt[v + p + q * (NX + 1)] - hgt[v]) < STEP) continue;
        if (wallKind(i + p, j + q) !== 2 || shift[0] * p > 0 || shift[1] * q > 0) continue;
        shift[0] += p * dX;
        shift[1] += q * dZ;
        return;
      }
    shift[0] = shift[1] = 0;
  };
  // uhlopriečka bunky s jedným uzlom v inej výške: v pravouhlom rohu ide cezeň, pri oblúku medzi jeho susedmi
  const flipped = (i, j) => {
    if (i < 0 || j < 0 || i >= NX || j >= NZ) return false;
    const v = j * (NX + 1) + i,
      n = [
        [i, j, hgt[v]],
        [i + 1, j + 1, hgt[v + NX + 2]],
        [i + 1, j, hgt[v + 1]],
        [i, j + 1, hgt[v + NX + 1]],
      ],
      same = (a, b) => Math.abs(n[a][2] - n[b][2]) < STEP;
    const odd = same(2, 3)
      ? same(0, 2) !== same(1, 2)
        ? same(0, 2)
          ? 1
          : 0
        : -1
      : same(0, 1) && same(2, 0) !== same(3, 0)
        ? same(2, 0)
          ? 3
          : 2
        : -1;
    if (odd < 0) return false;
    return odd < 2 === (wallKind(n[odd][0], n[odd][1]) === 2);
  };
  const writeCells = (iiA, iiB, jjA, jjB) => {
    const ix = geo.index.array;
    for (let jj = Math.max(1, jjA); jj <= Math.min(GZ - 3, jjB); jj++)
      for (let ii = Math.max(1, iiA); ii <= Math.min(GX - 3, iiB); ii++) {
        const a = jj * GX + ii,
          d = a + GX,
          flip = flipped(ii - 2, jj - 2);
        const o = (jj * (GX - 1) + ii) * 6;
        ix[o] = a;
        ix[o + 1] = d;
        ix[o + 2] = flip ? d + 1 : a + 1;
        ix[o + 3] = flip ? a : a + 1;
        ix[o + 4] = flip ? d + 1 : d;
        ix[o + 5] = flip ? a + 1 : d + 1;
      }
  };
  {
    const c0 = 0,
      c1 = GX - 1,
      c2 = (GZ - 1) * GX,
      c3 = GZ * GX - 1;
    idx.push(c0, c1, c2, c1, c3, c2);
  } // spodná plocha – plný kváder
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const RAW = new THREE.Color(raw).convertSRGBToLinear(),
    CUT = new THREE.Color(cut).convertSRGBToLinear();
  // zmenená oblasť v uzloch [i0, i1, j0, j1] – po reze sa prestavuje len ona
  let dirty = null;
  const writeVerts = (iiA, iiB, jjA, jjB) => {
    for (let jj = jjA; jj <= jjB; jj++)
      for (let ii = iiA; ii <= iiB; ii++) {
        const i = clamp(ii - 2, 0, NX),
          j = clamp(jj - 2, 0, NZ),
          ring = ii === 0 || jj === 0 || ii === GX - 1 || jj === GZ - 1;
        const edge = ii === 1 || jj === 1 || ii === GX - 2 || jj === GZ - 2;
        const k = jj * GX + ii,
          vi = j * (NX + 1) + i,
          c3 = !ring && !edge && mask[vi] ? CUT : RAW;
        // na obvode sa posúva len horná plocha, bočná stena polotovaru drží rozmer
        wallShift(i, j);
        pos[k * 3] = -W / 2 + i * dX + (ii < 2 || ii > GX - 3 ? 0 : shift[0]);
        pos[k * 3 + 1] = ring ? base : hgt[vi];
        pos[k * 3 + 2] = -D / 2 + j * dZ + (jj < 2 || jj > GZ - 3 ? 0 : shift[1]);
        col[k * 3] = c3.r;
        col[k * 3 + 1] = c3.g;
        col[k * 3 + 2] = c3.b;
      }
  };
  // rozsahy sa do nahratia do GPU hromadia (three.js ich pri nahratí zlúči a vymaže)
  const setRange = (attr, off, cnt) => {
    attr.addUpdateRange(off, cnt);
    attr.needsUpdate = true;
  };
  const rebuild = (full = false) => {
    if (full || !dirty) {
      writeVerts(0, GX - 1, 0, GZ - 1);
      writeCells(0, GX - 1, 0, GZ - 1);
      geo.index.clearUpdateRanges();
      geo.index.needsUpdate = true;
      dirty = null;
      ['position', 'color'].forEach((n) => {
        geo.attributes[n].clearUpdateRanges();
        geo.attributes[n].needsUpdate = true;
      });
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
      return;
    }
    // o dva uzly širšie: posunú sa aj susedné uzly na okraji steny a uzly oproti rohom
    const i0 = Math.max(0, dirty[0] - 2),
      i1 = Math.min(NX, dirty[1] + 2),
      j0 = Math.max(0, dirty[2] - 2),
      j1 = Math.min(NZ, dirty[3] + 2);
    dirty = null;
    const iiA = i0 === 0 ? 0 : i0 + 2,
      iiB = i1 === NX ? GX - 1 : i1 + 2,
      jjA = j0 === 0 ? 0 : j0 + 2,
      jjB = j1 === NZ ? GZ - 1 : j1 + 2;
    writeVerts(iiA, iiB, jjA, jjB);
    writeCells(iiA, iiB, jjA, jjB);
    setRange(geo.attributes.position, jjA * GX * 3, (jjB - jjA + 1) * GX * 3);
    setRange(geo.attributes.color, jjA * GX * 3, (jjB - jjA + 1) * GX * 3);
    const cA = Math.min(jjA, GZ - 2) * (GX - 1) * 6;
    setRange(geo.index, cA, (Math.min(jjB, GZ - 2) + 1) * (GX - 1) * 6 - cA);
    // spodná plocha sa nemení – jej rohy ležia na vonkajšom prstenci, ktorý má stálu výšku (base)
  };
  mat.flatShading = true; // ostré hrany stien bez výpočtu normál
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // uzly v obdĺžniku [x0, x1] × [z0, z1] v súradniciach obrobku (stred = 0)
  const eachRect = (x0, x1, z0, z1, fn) => {
    // tolerancia 1e-9: uzol presne na hrane obdĺžnika nesmie vypadnúť kvôli zaokrúhleniu
    const i0 = Math.max(0, Math.ceil((x0 + W / 2) / dX - 1e-9)),
      i1 = Math.min(NX, Math.floor((x1 + W / 2) / dX + 1e-9));
    const j0 = Math.max(0, Math.ceil((z0 + D / 2) / dZ - 1e-9)),
      j1 = Math.min(NZ, Math.floor((z1 + D / 2) / dZ + 1e-9));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) fn(j * (NX + 1) + i, -W / 2 + i * dX, -D / 2 + j * dZ);
  };
  // rez nástrojom v obdĺžniku [x0, x1] × [z0, z1]; bottom(x, z) = výška spodku nástroja, mimo nástroja Infinity.
  // Vráti súčet úbytkov výšky v uzloch.
  let buf = new Float32Array(1024);
  const carve = (x0, x1, z0, z1, bottom, eps = 1e-7) => {
    const i0 = Math.max(0, Math.ceil((x0 + W / 2) / dX - 1e-9) - 1),
      i1 = Math.min(NX, Math.floor((x1 + W / 2) / dX + 1e-9) + 1);
    const j0 = Math.max(0, Math.ceil((z0 + D / 2) / dZ - 1e-9) - 1),
      j1 = Math.min(NZ, Math.floor((z1 + D / 2) / dZ + 1e-9) + 1);
    if (i0 > i1 || j0 > j1) return 0;
    const E = 1e-9,
      at = (x, z) => (x < x0 - E || x > x1 + E || z < z0 - E || z > z1 + E ? Infinity : Math.max(0, bottom(x, z)));
    const w = i1 - i0 + 1,
      size = w * (j1 - j0 + 1);
    if (buf.length < size) buf = new Float32Array(size * 2);
    let removed = 0,
      touched = null;
    for (let j = j0, o = 0; j <= j1; j++)
      for (let i = i0; i <= i1; i++, o++) {
        const y = at(-W / 2 + i * dX, -D / 2 + j * dZ),
          v = j * (NX + 1) + i;
        buf[o] = y;
        if (y >= hgt[v] + STEP / 2) continue;
        if (!touched) touched = [i, i, j, j];
        touched[0] = Math.min(touched[0], i);
        touched[1] = Math.max(touched[1], i);
        touched[3] = j;
      }
    if (!touched) return 0;
    // steny: hrana, ktorej jeden uzol nástroj prešiel a druhý, vyšší, ostal mimo neho
    for (let j = j0, o = 0; j <= j1; j++)
      for (let i = i0; i <= i1; i++, o++) {
        const v = j * (NX + 1) + i,
          y = buf[o];
        if (y > hgt[v] + STEP / 2) continue;
        const lowered = y < hgt[v] - STEP,
          x = -W / 2 + i * dX,
          z = -D / 2 + j * dZ,
          found = [0, 0];
        for (let a = 0; a < 2; a++)
          for (const sgn of [1, -1]) {
            const ni = i + (a ? 0 : sgn),
              nj = j + (a ? sgn : 0);
            if (ni < i0 || ni > i1 || nj < j0 || nj > j1) continue;
            const u = nj * (NX + 1) + ni,
              top = hgt[u];
            if (buf[(nj - j0) * w + ni - i0] < top - STEP || top < y + STEP) continue;
            const len = a ? dZ : dX,
              under = (t) => at(x + (a ? 0 : sgn * t * len), z + (a ? sgn * t * len : 0));
            let lo = 0,
              hi = 1;
            for (let n = 0; n < 14; n++) {
              const m = (lo + hi) / 2;
              if (under(m) < top - STEP) lo = m;
              else hi = m;
            }
            const e = (sgn > 0 ? v : u) * 2 + a,
              edge = under(lo);
            if (edge > top - 2 * STEP && under(Math.min(1, hi + 0.02)) < Infinity) continue; // plynulý prechod, nie stena
            const old = Math.abs(walls[e]),
              reach = old ? (sgn > 0 ? old : 1 - old) : 0, // kam siahala stena doteraz (od nižšieho uzla)
              t = Math.min(1 - 1e-4, Math.max(1e-4, lowered ? lo : Math.max(lo, reach)));
            walls[e] = (sgn > 0 ? t : 1 - t) * (edge > y + STEP ? -1 : 1);
            found[a] = sgn * t * len;
          }
        if (lowered) corner[v] = 0;
        if (found[0] && found[1] && at(x + found[0] * 0.98, z + found[1] * 0.98) < Infinity) corner[v] = 1;
      }
    for (let j = j0, o = 0; j <= j1; j++)
      for (let i = i0; i <= i1; i++, o++) {
        const v = j * (NX + 1) + i,
          y = buf[o];
        if (y >= hgt[v] - eps) continue;
        removed += hgt[v] - y;
        hgt[v] = y;
        mask[v] = 1;
      }
    dirty = dirty
      ? [
          Math.min(dirty[0], touched[0]),
          Math.max(dirty[1], touched[1]),
          Math.min(dirty[2], touched[2]),
          Math.max(dirty[3], touched[3]),
        ]
      : touched;
    return removed;
  };
  const reset = () => {
    fill0();
    mask.fill(0);
    walls.fill(0);
    corner.fill(0);
    rebuild(true);
  };
  const dispose = () => geo.dispose();
  rebuild(true);
  return { hgt, mask, walls, corner, mesh, rebuild, reset, eachRect, cut: carve, dispose, W, D, H, NX, NZ };
}

export { createHeightField };
