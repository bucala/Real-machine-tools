// Okolie stroja: pozadie s mäkkým prechodom, betónová podlaha, ktorá sa stráca do pozadia, kontaktný tieň pod
// strojom a voliteľná hala. Klasické stroje majú zelené okolie (ako staré stroje TOS), moderné čierne –
// farby určujú premenné --scene-1, --scene-2 a --floor v app.css.
import * as THREE from 'three';

const canvas = (w, h) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext('2d')];
};
// slabý šum proti pásikom v prechodoch
const dither = (g, w, h, amp) => {
  const id = g.getImageData(0, 0, w, h),
    a = id.data;
  for (let i = 0; i < a.length; i += 4) {
    const n = (Math.random() - 0.5) * amp;
    a[i] += n;
    a[i + 1] += n;
    a[i + 2] += n;
  }
  g.putImageData(id, 0, 0);
};
const srgb = (cv) => {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// ---------- pozadie ----------
function backdrop(inner, outer) {
  const S = 512,
    [cv, g] = canvas(S, S);
  const gr = g.createRadialGradient(S / 2, S * 0.44, S * 0.04, S / 2, S * 0.46, S * 0.74);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  dither(g, S, S, 3);
  return srgb(cv);
}

// ---------- podlaha ----------
function floorTexture() {
  const S = 1024,
    [cv, g] = canvas(S, S);
  g.fillStyle = '#d2d2d2';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * S,
      y = Math.random() * S,
      r = 40 + Math.random() * 170,
      c = Math.random() < 0.5 ? '0,0,0' : '255,255,255';
    // škvrna presahujúca okraj sa zopakuje na druhej strane, aby dlaždice nadväzovali
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        const X = x + ox,
          Y = y + oy;
        if (X + r < 0 || X - r > S || Y + r < 0 || Y - r > S) continue;
        const q = g.createRadialGradient(X, Y, 0, X, Y, r);
        q.addColorStop(0, `rgba(${c},.03)`);
        q.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = q;
        g.fillRect(X - r, Y - r, 2 * r, 2 * r);
      }
  }
  dither(g, S, S, 14);
  // dilatačné škáry 2 × 2 dosky na dlaždicu
  g.strokeStyle = 'rgba(0,0,0,.34)';
  g.lineWidth = 3;
  g.beginPath();
  for (const v of [0, S / 2, S]) {
    g.moveTo(v, 0);
    g.lineTo(v, S);
    g.moveTo(0, v);
    g.lineTo(S, v);
  }
  g.stroke();
  const t = srgb(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 2;
  return t;
}
function createFloor(size, reach) {
  const map = floorTexture(),
    tile = reach > 60 ? 60 : 24;
  map.repeat.set(size / tile, size / tile);
  const uFade = { value: new THREE.Vector2(reach * 0.36, reach) };
  // Lambert: podlaha zaberá väčšinu obrazu a odlesky na nej nevidno – výpočet je oveľa lacnejší
  const mat = new THREE.MeshLambertMaterial({
    color: 0x999999,
    map,
    transparent: true,
    depthWrite: false,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uFade = uFade;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFloorP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloorP = position.xy;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFloorP;\nuniform vec2 uFade;')
      // za dosahom podlahy sa nič nevidí – osvetlenie sa tam nepočíta
      .replace(
        '#include <map_fragment>',
        'if (dot(vFloorP, vFloorP) > uFade.y * uFade.y) discard;\n#include <map_fragment>',
      )
      .replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(uFade.x, uFade.y, length(vFloorP));',
      );
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = -20; // pred ostatnými priehľadnými plochami (sklá)
  floor.userData.stageFloor = true;
  // v hale siaha podlaha až po steny
  const setFade = (on) => uFade.value.set(on ? reach * 0.36 : 1e5, on ? reach : 2e5);
  return { floor, setFade };
}

// ---------- kontaktný tieň ----------
// pohľad kolmo zospodu na spodok stroja: čím je diel bližšie k podlahe, tým tmavší tieň; raz sa vykreslí
// do textúry a rozmaže
const BLUR_F = `
varying vec2 vUv;
uniform sampler2D map;
uniform vec2 dir;
void main() {
  float s = 0.0, w = 0.0;
  for (int i = -8; i <= 8; i++) {
    float k = exp(-float(i * i) / 24.0);
    s += texture2D(map, vUv + dir * float(i)).a * k;
    w += k;
  }
  gl_FragColor = vec4(0.0, 0.0, 0.0, s / w);
}`;
const UV_V = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
function createContactShadow(renderer, rawRender, scene, reach) {
  const S = 512,
    unit = reach > 60 ? 2.2 : 1; // väčšie moderné stroje majú vyššie podstavce
  const opts = { depthBuffer: true };
  const a = new THREE.WebGLRenderTarget(S, S, opts),
    b = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false });
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
      'float cd = 1.0 - fragCoordZ; gl_FragColor = vec4( 0.0, 0.0, 0.0, cd * cd );',
    );
  };
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, dir: { value: new THREE.Vector2() } },
    vertexShader: UV_V,
    fragmentShader: BLUR_F,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene().add(quad),
    quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uK = { value: 0.8 };
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: a.texture }, k: uK },
      vertexShader:
        'varying vec2 vUv;\nvoid main() { vUv = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 vUv;\nuniform sampler2D map;\nuniform float k;\nvoid main() { gl_FragColor = vec4(0.0, 0.0, 0.0, texture2D(map, vUv).a * k); }',
      transparent: true,
      depthWrite: false,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.006;
  plane.renderOrder = -19;
  plane.visible = false;
  plane.userData.stageFloor = true;
  plane.name = 'contact-shadow';
  scene.add(plane);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1.6 * unit);
  cam.rotation.x = Math.PI / 2;

  // pôdorys stroja: siete, ktoré vrhajú tieň a sú nízko nad podlahou
  const bounds = new THREE.Box3();
  // maxY = len diely, ktoré začínajú pod touto výškou (tieň); bez obmedzenia celý stroj (AR / VR)
  const measure = (out = bounds, maxY = 1.6 * unit) => {
    out.makeEmpty();
    const bx = new THREE.Box3(),
      lim = reach * 1.1;
    scene.traverseVisible((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.castShadow || o.userData.stageFloor || o.userData.mergedInto) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bx.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (bx.isEmpty() || bx.min.y > maxY || Math.abs(bx.min.x) > lim || Math.abs(bx.max.x) > lim) return;
      if (Math.abs(bx.min.z) > lim || Math.abs(bx.max.z) > lim) return;
      out.union(bx);
    });
    return !out.isEmpty();
  };
  const bake = () => {
    if (!measure()) return false;
    const pad = 2.4 * unit,
      w = bounds.max.x - bounds.min.x + 2 * pad,
      d = bounds.max.z - bounds.min.z + 2 * pad,
      cx = (bounds.max.x + bounds.min.x) / 2,
      cz = (bounds.max.z + bounds.min.z) / 2;
    plane.scale.set(w, d, 1);
    plane.position.x = cx;
    plane.position.z = cz;
    Object.assign(cam, { left: -w / 2, right: w / 2, top: d / 2, bottom: -d / 2 });
    cam.position.set(cx, 0.01, cz);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // priehľadné diely, častice a okolie sa do tieňa nepočítajú
    const hidden = [];
    scene.traverseVisible((o) => {
      const m = o.material;
      if (!m) return;
      if (o.userData.stageFloor || o.isInstancedMesh || o.isPoints || o.isLine || (!Array.isArray(m) && m.transparent))
        hidden.push(o);
    });
    hidden.forEach((o) => (o.visible = false));
    const bg = scene.background,
      env = scene.environment,
      col = new THREE.Color(),
      alpha = renderer.getClearAlpha();
    renderer.getClearColor(col);
    scene.background = null;
    scene.environment = null;
    scene.overrideMaterial = depth;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(a);
    renderer.clear();
    rawRender(scene, cam);
    scene.overrideMaterial = null;
    const soft = 0.05 * unit;
    for (const r of [1, 2.2]) {
      blurMat.uniforms.map.value = a.texture;
      blurMat.uniforms.dir.value.set((soft * r) / w, 0);
      renderer.setRenderTarget(b);
      rawRender(quadScene, quadCam);
      blurMat.uniforms.map.value = b.texture;
      blurMat.uniforms.dir.value.set(0, (soft * r) / d);
      renderer.setRenderTarget(a);
      rawRender(quadScene, quadCam);
    }
    renderer.setRenderTarget(null);
    renderer.setClearColor(col, alpha);
    scene.background = bg;
    scene.environment = env;
    hidden.forEach((o) => (o.visible = true));
    plane.visible = true;
    return true;
  };
  const dispose = () => {
    a.dispose();
    b.dispose();
    depth.dispose();
    blurMat.dispose();
    quad.geometry.dispose();
  };
  return { bake, bounds, measure, setStrength: (k) => (uK.value = k), dispose };
}

// ---------- hala (voliteľná) ----------
const HALL = {
  // klasická dielňa: zelený olejový sokel, omietka, oceľové okná
  classic: { wall: '#59635a', dado: '#33493a', line: '#1f2d24', col: '#46544a', glass: '#a9bdb4', ceil: '#232a25' },
  // moderná hala: grafitové panely a LED pásy
  modern: { wall: '#16181b', dado: '#101214', line: '#060708', col: '#1f2226', glass: '#dfe8f2', ceil: '#0b0c0e' },
  light: { wall: '#d6dad2', dado: '#a9b8a4', line: '#8c9887', col: '#c3c9bf', glass: '#ffffff', ceil: '#c9cec5' },
};
function wallTexture(kind) {
  const W = 2048,
    H = 1024,
    [cv, g] = canvas(W, H),
    c = HALL[kind];
  g.fillStyle = c.wall;
  g.fillRect(0, 0, W, H);
  const bays = 4,
    bw = W / bays;
  if (kind === 'modern') {
    // zvislé panely so škárami a svetelnými pásmi
    g.strokeStyle = c.line;
    g.lineWidth = 3;
    for (let i = 0; i <= 16; i++) {
      g.beginPath();
      g.moveTo((i * W) / 16, 0);
      g.lineTo((i * W) / 16, H);
      g.stroke();
    }
    for (let i = 0; i < bays; i++) {
      const x = i * bw + bw / 2;
      const gl = g.createRadialGradient(x, H * 0.22, 10, x, H * 0.22, bw * 0.62);
      gl.addColorStop(0, 'rgba(190,210,235,.20)');
      gl.addColorStop(1, 'rgba(190,210,235,0)');
      g.fillStyle = gl;
      g.fillRect(i * bw, 0, bw, H * 0.7);
      g.fillStyle = c.glass;
      g.fillRect(x - bw * 0.36, H * 0.215, bw * 0.72, 9);
    }
  } else {
    for (let i = 0; i < bays; i++) {
      const x = i * bw + bw * 0.17,
        w = bw * 0.66,
        y = H * 0.16,
        h = H * 0.36;
      const gl = g.createLinearGradient(0, y, 0, y + h);
      gl.addColorStop(0, c.glass);
      gl.addColorStop(1, c.wall);
      g.fillStyle = gl;
      g.fillRect(x, y, w, h);
      g.fillStyle = c.line;
      for (let k = 0; k <= 5; k++) g.fillRect(x + (w * k) / 5 - 3, y, 6, h);
      for (let k = 0; k <= 4; k++) g.fillRect(x, y + (h * k) / 4 - 3, w, 6);
      g.fillRect(x - 8, y + h, w + 16, 12); // parapet
    }
  }
  // sokel a nosné stĺpy
  g.fillStyle = c.dado;
  g.fillRect(0, H * 0.68, W, H * 0.32);
  g.fillStyle = c.line;
  g.fillRect(0, H * 0.68 - 4, W, 8);
  for (let i = 0; i <= bays; i++) {
    g.fillStyle = c.col;
    g.fillRect(i * bw - 26, 0, 52, H);
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(i * bw + 26, 0, 14, H);
  }
  // stmavenie pri strope a podlahe
  const sh = g.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, 'rgba(0,0,0,.45)');
  sh.addColorStop(0.3, 'rgba(0,0,0,.05)');
  sh.addColorStop(0.8, 'rgba(0,0,0,.1)');
  sh.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = sh;
  g.fillRect(0, 0, W, H);
  dither(g, W, H, 5);
  const t = srgb(cv);
  t.anisotropy = 4;
  return t;
}
// miestnosť viditeľná len zvnútra – stena medzi kamerou a strojom sa nekreslí
function createHall(kind, reach, floorSize) {
  const hall = new THREE.Group();
  const R = Math.min(reach * 1.35, floorSize / 2),
    H = R * 0.86;
  const map = wallTexture(kind);
  const wall = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, toneMapped: false });
  const ceil = new THREE.MeshBasicMaterial({
    color: new THREE.Color(HALL[kind].ceil).convertSRGBToLinear(),
    side: THREE.BackSide,
    toneMapped: false,
  });
  const none = new THREE.MeshBasicMaterial({ visible: false });
  const box = new THREE.Mesh(new THREE.BoxGeometry(2 * R, H, 2 * R), [wall, wall, ceil, none, wall, wall]);
  box.position.y = H / 2;
  hall.add(box);
  // žlté čiary okolo pracoviska
  const lineMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(kind === 'modern' ? '#c8ccd2' : '#d8a61c').convertSRGBToLinear(),
    roughness: 0.7,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const lines = new THREE.Group();
  hall.add(lines);
  const mark = (b) => {
    lines.children.slice().forEach((m) => {
      m.geometry.dispose();
      lines.remove(m);
    });
    if (b.isEmpty()) return;
    const u = reach > 60 ? 2.2 : 1,
      m = 5 * u,
      t = 0.7 * u,
      x0 = b.min.x - m,
      x1 = b.max.x + m,
      z0 = b.min.z - m,
      z1 = b.max.z + m;
    const strip = (xa, xb, za, zb) => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa, zb - za), lineMat);
      o.rotation.x = -Math.PI / 2;
      o.position.set((xa + xb) / 2, 0.008, (za + zb) / 2);
      o.receiveShadow = true;
      o.renderOrder = -18;
      lines.add(o);
    };
    strip(x0, x1, z0, z0 + t);
    strip(x0, x1, z1 - t, z1);
    strip(x0, x0 + t, z0 + t, z1 - t);
    strip(x1 - t, x1, z0 + t, z1 - t);
    lines.traverse((o) => (o.userData.stageFloor = true));
  };
  hall.traverse((o) => (o.userData.stageFloor = true));
  const dispose = () => {
    hall.traverse((o) => o.geometry && o.geometry.dispose());
    [wall, ceil, none, lineMat].forEach((m) => m.dispose());
    map.dispose();
  };
  return { hall, mark, dispose };
}

export { backdrop, createContactShadow, createFloor, createHall };
