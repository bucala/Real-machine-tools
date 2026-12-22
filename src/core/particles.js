// Častice: triesky, iskry so žiarou, dym, kvapky a hmla emulzie.
import * as THREE from 'three';
import { TAU } from './util';

// ---------- mäkké body (žiara iskier, dym) ----------
// Jedno vykreslenie pre všetky častice: body otočené ku kamere s hladkým okrajom, veľkosť je v jednotkách scény.
const SPRITE_V = `
attribute float aSize;
attribute float aAlpha;
attribute float aAge;
uniform float uH;
varying float vA;
varying float vAge;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uH * projectionMatrix[1][1] / max(0.001, -mv.z), 0.0, 220.0);
  vA = aAlpha;
  vAge = aAge;
}`;
const SPRITE_F = `
uniform vec3 uHot;
uniform vec3 uCool;
varying float vA;
varying float vAge;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = 1.0 - smoothstep(0.0, 1.0, r);
  gl_FragColor = vec4(mix(uHot, uCool, vAge), a * a * vA);
}`;
function createSprites(scene, n, { hot, cool = hot, additive = false }) {
  const pos = new Float32Array(n * 3),
    size = new Float32Array(n),
    alpha = new Float32Array(n),
    age = new Float32Array(n);
  const geo = new THREE.BufferGeometry();
  const attrs = [
    ['position', pos, 3],
    ['aSize', size, 1],
    ['aAlpha', alpha, 1],
    ['aAge', age, 1],
  ].map(([k, a, i]) => {
    const at = new THREE.BufferAttribute(a, i).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(k, at);
    return at;
  });
  geo.setDrawRange(0, 0);
  const uH = { value: 400 };
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uHot: { value: new THREE.Color(hot) }, uCool: { value: new THREE.Color(cool) }, uH },
      vertexShader: SPRITE_V,
      fragmentShader: SPRITE_F,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }),
  );
  pts.frustumCulled = false;
  pts.visible = false;
  pts.userData.excludeFromExport = true;
  const buf = new THREE.Vector2();
  pts.onBeforeRender = (r) => {
    uH.value = r.getDrawingBufferSize(buf).y / 2;
  };
  scene.add(pts);
  let k = 0,
    shown = 0;
  return {
    begin: () => (k = 0),
    put(p, s, a, g = 0) {
      if (k >= n) return;
      pos[k * 3] = p.x;
      pos[k * 3 + 1] = p.y;
      pos[k * 3 + 2] = p.z;
      size[k] = s;
      alpha[k] = a;
      age[k++] = g;
    },
    end() {
      if (!k && !shown) return;
      shown = k;
      pts.visible = k > 0;
      geo.setDrawRange(0, k);
      attrs.forEach((at) => (at.needsUpdate = true));
    },
  };
}

// ---------- častice: triesky a iskry ----------
// Všetky častice jedného druhu sú jeden InstancedMesh (jedno vykreslenie). Každá častica má vlastný
// pomocný Object3D (ch.m) na výpočet polohy a natočenia; do GPU sa zapíšu len živé častice.
// glow = { size, time, always } – mäkká žiara: iskry žiaria stále (always), triesky len chvíľu po odrezaní
// a len ak je rez horúci (heat 0 – 1 nastavuje stroj); streak = častica sa natiahne v smere letu (iskry)
const FWD = new THREE.Vector3(0, 0, 1);
function createParticles(scene, geo, mat, n, shadow = true, { glow = null, streak = false } = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = shadow;
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const halo = glow ? createSprites(scene, n, { hot: 0xffd27a, cool: 0xff4a10, additive: true }) : null;
  const dir = new THREE.Vector3();
  const list = [];
  for (let i = 0; i < n; i++)
    list.push({ m: new THREE.Object3D(), v: new THREE.Vector3(), w: new THREE.Vector3(), life: 0, rest: false, g: 14 });
  let idx = 0;
  // scale = [x, y, z] mení tvar častice (napr. dlhá stužková / lámaná trieska), inak 1
  const spawn = (p, v, life, g = 14, spin = 20, tag = 0, scale = null) => {
    const ch = list[idx++ % n];
    ch.m.position.copy(p);
    if (scale) ch.m.scale.set(scale[0], scale[1], scale[2]);
    else ch.m.scale.set(1, 1, 1);
    ch.v.copy(v);
    ch.w.set(Math.random() * spin, Math.random() * spin, Math.random() * spin);
    Object.assign(ch, { life, g, rest: false, tag, age: 0, span: life, heat: glow?.always ? 1 : P.heat });
  };
  const update = (dt, floorAt, onLand) => {
    let alive = 0,
      moving = false;
    if (halo) halo.begin();
    for (const ch of list) {
      if (ch.life <= 0) continue;
      ch.life -= dt;
      ch.age += dt;
      if (ch.life <= 0) continue;
      if (!ch.rest) {
        moving = true;
        ch.v.y -= ch.g * dt;
        ch.m.position.addScaledVector(ch.v, dt);
        if (streak) {
          const sp = ch.v.length();
          ch.m.quaternion.setFromUnitVectors(FWD, dir.copy(ch.v).multiplyScalar(1 / Math.max(1e-6, sp)));
          ch.m.scale.z = Math.min(3, 0.4 + sp * 0.35);
        } else {
          ch.m.rotation.x += ch.w.x * dt;
          ch.m.rotation.y += ch.w.y * dt;
          ch.m.rotation.z += ch.w.z * dt;
        }
        const fy = floorAt(ch.m.position);
        if (ch.m.position.y <= fy && ch.v.y < 0) {
          ch.m.position.y = fy;
          ch.rest = true;
          if (onLand) onLand(ch);
        }
      }
      if (ch.life > 0) {
        ch.m.updateMatrix();
        mesh.setMatrixAt(alive++, ch.m.matrix);
        if (halo && ch.heat > 0.02) {
          const k = ch.age / (glow.time || ch.span);
          if (k < 1) halo.put(ch.m.position, glow.size * (1 - 0.35 * k), ch.heat * (1 - k), k);
        }
      }
    }
    if (halo) halo.end();
    if (moving || alive !== mesh.count) {
      mesh.count = alive;
      mesh.instanceMatrix.needsUpdate = true;
    } // ležiace častice sa neprepisujú
  };
  const P = { spawn, update, mesh, heat: 0 };
  return P;
}
// žeravosť triesky pre žiaru podľa teploty v °C (pod 300 °C nesvieti, nad 650 °C naplno)
const chipHeat = (temp) => Math.min(1, Math.max(0, (temp - 300) / 350)) * 0.8;

// ---------- iskry (brúsky, buchar, laser, zváranie) ----------
const NO_FLOOR = () => -1e6;
function createSparks(scene, n = 160, { size = 0.012, glow = 0.16, g = 9 } = {}) {
  const P = createParticles(
    scene,
    new THREE.BoxGeometry(size, size, size * 6),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }),
    n,
    false,
    { glow: { size: glow, always: true }, streak: true },
  );
  return {
    spawn: (p, v, life, grav = g) => P.spawn(p, v, life, grav, 0),
    update: (dt, floorAt = NO_FLOOR) => P.update(dt, floorAt, (ch) => (ch.life = Math.min(ch.life, 0.1))),
    mesh: P.mesh,
  };
}

// ---------- dym ----------
// obláčiky, ktoré stúpajú, rastú a strácajú sa
function createSmoke(scene, n = 120, { color = 0xb4b8bc, alpha = 0.16, from = 0.1, to = 0.9 } = {}) {
  const S = createSprites(scene, n, { hot: color });
  const list = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, span: 1 }));
  let idx = 0;
  return {
    spawn(p, v, span) {
      const q = list[idx++ % n];
      q.p.copy(p);
      q.v.copy(v);
      q.life = q.span = span;
    },
    update(dt) {
      S.begin();
      for (const q of list) {
        if (q.life <= 0) continue;
        q.life -= dt;
        if (q.life <= 0) continue;
        q.v.multiplyScalar(Math.exp(-0.5 * dt));
        q.p.addScaledVector(q.v, dt);
        const k = 1 - q.life / q.span;
        S.put(q.p, from + (to - from) * Math.sqrt(k), alpha * Math.min(1, k * 8) * (1 - k));
      }
      S.end();
    },
  };
}

// ---------- kvapky a hmla chladiacej emulzie ----------
function createDrops(scene, n = 260) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xcfeaff,
    transparent: true,
    opacity: 0.7,
    roughness: 0.05,
    metalness: 0,
    emissive: 0x3a6f92,
    emissiveIntensity: 0.45,
    depthWrite: false,
  });
  const P = createParticles(scene, new THREE.SphereGeometry(0.016, 6, 4), mat, n, false);
  const tmpP = new THREE.Vector3(),
    tmpV = new THREE.Vector3();
  // pri dopade sa kvapka rozstrekne na dve menšie (tag 1), tie už len zmiznú
  const land = (ch) => {
    ch.life = Math.min(ch.life, 0.12);
    if (ch.tag === 0 && Math.random() < 0.6) {
      for (let k = 0; k < 2; k++) {
        const a = Math.random() * TAU,
          s = 0.4 + Math.random() * 0.6;
        P.spawn(
          tmpP.copy(ch.m.position).setY(ch.m.position.y + 0.01),
          tmpV.set(Math.cos(a) * s, 0.6 + Math.random() * 0.6, Math.sin(a) * s),
          0.35,
          9,
          0,
          1,
        );
      }
    }
  };
  return {
    spawn: (p, v, life = 1.2, g = 9.8) => P.spawn(p, v, life, g, 0, 0),
    update: (dt, floorAt) => P.update(dt, floorAt, land),
    mat,
  };
}

export { chipHeat, createDrops, createParticles, createSmoke, createSparks };
