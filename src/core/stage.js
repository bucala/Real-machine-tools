// Kamera (orbit) a spoločná scéna: renderer, prostredie, svetlá, podlaha.
import * as THREE from 'three';

// Farby sa v kóde prevádzajú do lineárneho priestoru ručne (convertSRGBToLinear) – automatický prevod
// three.js (od r152) by ich previedol druhýkrát, preto zostáva vypnutý ako v r128.
THREE.ColorManagement.enabled = false;
// Fyzikálne osvetlenie (od r155) nemá násobok π, ktorý mal pôvodný režim – intenzity sa preto násobia LIGHT_K.
const LIGHT_K = Math.PI;
import { clamp } from './util';
import { createAmbientShade } from './ambientShade';
import { backdrop, createContactShadow, createFloor, createHall } from './surroundings';

// práve zobrazená scéna – pre meranie výkonu (ui/perfOverlay.jsx číta globalThis.__rmtStage, aby menu
// nemuselo načítať three.js)
const activeStage = {
  get current() {
    return globalThis.__rmtStage || null;
  },
  set current(v) {
    globalThis.__rmtStage = v;
  },
};

// ---------- LOD: drobné diely menšie ako ~3 px sa nevykresľujú ----------
// Frustum.intersectsObject používa renderer aj tiene na orezanie objektov mimo záberu. Pre objekty označené
// userData.lodR (polomer v scéne) sa navyše vynechajú tie, ktorých obraz je menší ako LOD.minPx. Mení sa len
// vykresľovanie, nie viditeľnosť objektu (stav stroja zostáva nedotknutý). ?nolod vypne.
const LOD = { on: true, cam: new THREE.Vector3(), k: 1, minPx: 1.5, culled: 0 };
try {
  if (/[?&]nolod\b/.test(window.location.search)) LOD.on = false;
} catch (err) {
  /* ignorované */
}
const _lodV = new THREE.Vector3();
const _origIntersects = THREE.Frustum.prototype.intersectsObject;
THREE.Frustum.prototype.intersectsObject = function (o) {
  if (!_origIntersects.call(this, o)) return false;
  const r = o.userData && o.userData.lodR;
  if (LOD.on && r) {
    _lodV.setFromMatrixPosition(o.matrixWorld);
    const rw = r * o.matrixWorld.getMaxScaleOnAxis();
    if ((rw / Math.max(1e-3, _lodV.distanceTo(LOD.cam))) * LOD.k < LOD.minPx) {
      LOD.culled++;
      return false;
    }
  }
  return true;
};
const LOD_MAX_R = 0.06; // 6 mm v mierke 1 : 100
// označí malé statické siete (nie obrobok, nie zlúčené statické siete, nie inštancie)
function tagLod(scene) {
  let n = 0;
  const sc = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.mergedStatic || o.frustumCulled === false) return;
    for (let q = o; q; q = q.parent)
      if (q.userData && /^(obrobok|plech|profil|pas|zvarenec)$/.test(q.userData.part || '')) return;
    const g = o.geometry;
    if (!g) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    o.matrixWorld.decompose(_lodV, new THREE.Quaternion(), sc);
    const r = g.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z);
    if (r > 0 && r < LOD_MAX_R) {
      o.userData.lodR = g.boundingSphere.radius; // lokálny polomer – mierka sa berie pri kreslení
      n++;
    }
  });
  return n;
}

// ---------- ovládanie kamery ----------
function createOrbit(camera, dom, onUser, enabled, { maxDistance = 50, maxTargetY = 16 } = {}) {
  dom.style.touchAction = 'none';
  const target = new THREE.Vector3();
  const sph = { r: 20, theta: 0, phi: 1 };
  const sync = () => {
    const o = camera.position.clone().sub(target);
    sph.r = o.length();
    sph.theta = Math.atan2(o.x, o.z);
    sph.phi = Math.acos(clamp(o.y / sph.r, -1, 1));
  };
  const apply = () => {
    sph.phi = clamp(sph.phi, 0.03, 1.5);
    sph.r = clamp(sph.r, 4, maxDistance);
    const s = Math.sin(sph.phi);
    camera.position.set(
      target.x + sph.r * s * Math.sin(sph.theta),
      target.y + sph.r * Math.cos(sph.phi),
      target.z + sph.r * s * Math.cos(sph.theta),
    );
    camera.lookAt(target);
  };
  const vR = new THREE.Vector3(),
    vU = new THREE.Vector3();
  const pan = (dx, dy) => {
    camera.updateMatrix();
    vR.setFromMatrixColumn(camera.matrix, 0);
    vU.setFromMatrixColumn(camera.matrix, 1);
    const k = sph.r * 0.0017;
    target.addScaledVector(vR, -dx * k).addScaledVector(vU, dy * k);
    target.y = clamp(target.y, 0, maxTargetY);
  };
  const pts = new Map();
  let mode = null,
    pinch = 0,
    mid = null;
  const two = () => {
    const [a, b] = [...pts.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };
  const down = (e) => {
    if (!enabled()) return;
    if (e.cancelable) e.preventDefault();
    try {
      dom.setPointerCapture(e.pointerId);
    } catch (err) {
      /* ignorované */
    }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) mode = e.button === 2 || e.shiftKey ? 'pan' : 'rot';
    else if (pts.size === 2) {
      mode = 'pinch';
      const t = two();
      pinch = t.d;
      mid = t.m;
    }
  };
  const move = (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (!enabled()) {
      pts.clear();
      mode = null;
      return;
    }
    if (e.cancelable) e.preventDefault();
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (mode === 'rot') {
      sph.theta -= dx * 0.0065;
      sph.phi -= dy * 0.0065;
    } else if (mode === 'pan') pan(dx, dy);
    else if (mode === 'pinch' && pts.size >= 2) {
      const t = two();
      if (t.d > 0) sph.r *= pinch / t.d;
      pinch = t.d;
      pan(t.m.x - mid.x, t.m.y - mid.y);
      mid = t.m;
    } else return;
    onUser();
    apply();
  };
  const up = (e) => {
    pts.delete(e.pointerId);
    mode = pts.size === 1 ? 'rot' : null;
  };
  const wheel = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!enabled()) return;
    sph.r *= Math.exp(e.deltaY * 0.0012);
    onUser();
    apply();
  };
  const ctx = (e) => e.preventDefault();
  dom.addEventListener('pointerdown', down);
  dom.addEventListener('pointermove', move);
  dom.addEventListener('pointerup', up);
  dom.addEventListener('pointercancel', up);
  dom.addEventListener('wheel', wheel, { passive: false });
  dom.addEventListener('contextmenu', ctx);
  const dispose = () => {
    dom.removeEventListener('pointerdown', down);
    dom.removeEventListener('pointermove', move);
    dom.removeEventListener('pointerup', up);
    dom.removeEventListener('pointercancel', up);
    dom.removeEventListener('wheel', wheel);
    dom.removeEventListener('contextmenu', ctx);
  };
  return { target, sync, apply, dispose };
}

// ---------- spoločná scéna: renderer, prostredie, svetlá, podlaha ----------
// reach = vzdialenosť od stroja, kde sa podlaha úplne stratí v pozadí
function createStage(mount, { far = 200, floorSize = 140, reach = 34 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.style.display = 'block';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  let forceNext = true; // vynútené prekreslenie (zmena veľkosti, vzhľadu)
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, far);

  // jednoduché prostredie pre odlesky kovov
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(60, 30, 60),
      new THREE.MeshBasicMaterial({ color: 0x4d5450, side: THREE.BackSide }),
    ),
  );
  const envPanel = (x, y, z, w, h, col) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  envPanel(0, 14, 0, 34, 12, 0xffffff);
  envPanel(-26, 6, 12, 12, 9, 0xdde6ff);
  envPanel(22, 6, -18, 14, 9, 0xfff0dc);
  // úzke svetelné pásy – pretiahnuté odlesky na opracovaných plochách a valcoch
  for (let i = -2; i <= 2; i++) envPanel(i * 9, 12, 16, 3, 16, 0xffffff);
  envPanel(-20, 5, -20, 10, 14, 0xf4f8ff);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x3f4a3d, 0.24 * LIGHT_K));
  const sun = new THREE.DirectionalLight(0xffffff, 1.25 * LIGHT_K);
  sun.position.set(-8, 20, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 2.5; // mäkší okraj tieňa
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.35 * LIGHT_K);
  fill.position.set(12, 8, -10);
  scene.add(fill);

  // obrysové svetlo zozadu – len pri moderných strojoch (tmavé pozadie), odlíši hrany krytov
  const rim = new THREE.DirectionalLight(0xcfe0ff, 0);
  rim.position.set(-14, 18, -20);
  scene.add(rim);

  const { floor, setFade } = createFloor(floorSize, reach);
  scene.add(floor);
  const rawRender = renderer.render.bind(renderer);
  const contact = createContactShadow(renderer, rawRender, scene, reach);
  // zatienenie kútov; ?noao ho vypne, pri slabom hardvéri sa vypne samo
  let shade = createAmbientShade(renderer, rawRender, scene, { radius: reach > 60 ? 1.5 : 0.7 });
  const dropShade = () => {
    shade?.dispose();
    shade = null;
  };
  try {
    if (/[?&]noao\b/.test(window.location.search)) dropShade();
  } catch (err) {
    /* ignorované */
  }
  const paint = (c) => {
    rawRender(scene, c);
    const { calls, triangles } = renderer.info.render;
    shade?.draw(c, performance.now());
    return { calls, triangles };
  };
  let hall = null;
  const applyTheme = () => {
    const html = document.documentElement,
      cs = getComputedStyle(html);
    const v = (n, d) => (cs.getPropertyValue(n) || '').trim() || d;
    if (scene.background) scene.background.dispose();
    scene.background = backdrop(v('--scene-1', '#eef1ec'), v('--scene-2', '#c3cabf'));
    floor.material.color = new THREE.Color(v('--floor', '#b7bcb2')).convertSRGBToLinear().multiplyScalar(1.3);
    const light = html.dataset.skin === 'light' && !html.dataset.mode;
    contact.setStrength(light ? 0.55 : 0.85);
    if (hall) {
      scene.remove(hall.hall);
      hall.dispose();
      hall = null;
    }
    if (html.dataset.hall) {
      hall = createHall(html.dataset.mode ? 'modern' : light ? 'light' : 'classic', reach, floorSize);
      hall.mark(contact.bounds);
      scene.add(hall.hall);
    }
    rim.intensity = html.dataset.mode ? 0.5 * LIGHT_K : 0;
    setFade(!hall);
    forceNext = true;
  };
  applyTheme();
  const mo = new MutationObserver(applyTheme);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'data-mode', 'data-hall'] });
  const bakeContact = () => {
    if (contact.bake() && hall) hall.mark(contact.bounds);
    forceNext = true;
  };

  const resize = () => {
    const w = mount.clientWidth || 1,
      h = mount.clientHeight || 1;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(() => {
    resize();
    forceNext = true;
  });
  ro.observe(mount);
  resize();

  // ---------- vykresľovanie len pri zmene ----------
  // Simulácia beží v každom snímku, scéna sa však prekreslí len vtedy, keď sa v nej niečo zmenilo
  // (poloha, viditeľnosť, farba, jas, geometria, textúra), keď sa pohne kamera alebo keď používateľ
  // pracuje myšou či klávesnicou. Inak sa obnoví 4× za sekundu ako poistka. Tiene sa prepočítajú
  // len pri zmene scény – samotný pohyb kamery ich nemení.
  const IDLE_MS = 250,
    WAKE_MS = 600;
  let wakeUntil = 0,
    lastDraw = -1e9,
    lastScene = NaN,
    lastCam = NaN;
  const wake = () => {
    wakeUntil = performance.now() + WAKE_MS;
  };
  const INPUT = ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'input', 'change'];
  INPUT.forEach((ev) => window.addEventListener(ev, wake, { capture: true, passive: true }));
  const sceneSig = () => {
    let a = 0,
      b = 0,
      n = 0;
    const add = (v) => {
      n++;
      a += v * ((n % 89) + 1);
      b += v * ((n % 61) + 7);
    };
    scene.traverseVisible((o) => {
      add(o.id);
      const e = o.matrixWorld.elements;
      for (let i = 0; i < 16; i++) add(e[i]);
      if (o.isLight) add(o.intensity);
      if (o.isInstancedMesh) {
        add(o.count);
        add(o.instanceMatrix.version);
      }
      const g = o.geometry;
      if (g) {
        add(g.id);
        for (const k in g.attributes) add(g.attributes[k].version);
      }
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
      if (ms)
        for (const m of ms) {
          add(m.id);
          add(m.opacity);
          if (m.color) {
            add(m.color.r);
            add(m.color.g);
            add(m.color.b);
          }
          if (m.emissive) {
            add(m.emissive.r);
            add(m.emissive.g);
            add(m.emissive.b);
            add(m.emissiveIntensity);
          }
          if (m.map) add(m.map.version);
        }
    });
    return a * 1.000001 + b;
  };
  const camSig = (c) => {
    let a = 0;
    const e = c.matrixWorld.elements,
      p = c.projectionMatrix.elements;
    for (let i = 0; i < 16; i++) a += e[i] * (i + 1) + p[i] * (i + 17);
    return a;
  };
  const born = performance.now();
  let lodTagged = false,
    lodCount = 0,
    baked = false;
  scene.matrixWorldAutoUpdate = false; // matice sa aktualizujú tu, raz za snímok
  renderer.shadowMap.autoUpdate = false;
  renderer.render = (s, c) => {
    if (s !== scene) {
      rawRender(s, c);
      return;
    }
    scene.updateMatrixWorld();
    c.updateMatrixWorld();
    // VR / AR: snímku kreslí slučka relácie cez renderXR (hlava sa hýbe), nie slučka stroja
    if (renderer.xr.isPresenting) return;
    if (!baked) {
      baked = true;
      bakeContact();
    }
    const now = performance.now(),
      ss = sceneSig(),
      cs = camSig(c);
    const sceneChanged = forceNext || ss !== lastScene;
    if (!sceneChanged && cs === lastCam && now > wakeUntil && now - lastDraw < IDLE_MS) return;
    if (sceneChanged) renderer.shadowMap.needsUpdate = true;
    const gap = now - lastDraw,
      active = sceneChanged || cs !== lastCam || now <= wakeUntil;
    lastScene = ss;
    lastCam = cs;
    lastDraw = now;
    forceNext = false;
    if (!lodTagged && now - born > 1500) {
      lodTagged = true;
      lodCount = tagLod(scene);
      bakeContact(); // stroj už stojí v pracovnej polohe a statické siete sú zlúčené
    }
    LOD.cam.setFromMatrixPosition(c.matrixWorld);
    LOD.k = renderer.domElement.height / 2 / Math.tan(((c.fov || 38) * Math.PI) / 360);
    LOD.culled = 0;
    const info = paint(c);
    drawCount++;
    last = {
      ...info,
      at: now,
      lod: LOD.on ? LOD.culled : -1,
      lodTagged: lodCount,
    };
    adapt(active && prevActive ? gap : -1);
    prevActive = active;
  };
  // ---------- automatické zníženie kvality na slabom hardvéri ----------
  // ak scéna pri práci (súvislé kreslenie) dlhšie ako 3 s beží pod ~22 snímok/s, vypne sa najprv zatienenie kútov, potom sa zníži
  // rozlíšenie (pri displejoch s hustotou nad 1) a nakoniec sa vypnú tiene pracovných lámp; ?hq to vypne
  let quality = 0,
    ema = 16,
    slowMs = 0,
    prevActive = false;
  const keepHq = (() => {
    try {
      return /[?&]hq\b/.test(window.location.search);
    } catch (err) {
      return false;
    }
  })();
  const degrade = () => {
    if (shade) {
      dropShade();
      slowMs = 0;
      forceNext = true;
      return;
    }
    quality++;
    slowMs = 0;
    forceNext = true;
    if (quality === 1 && renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(1);
      resize();
      return;
    }
    if (quality === 1) quality = 2;
    scene.traverse((o) => {
      if (o.isSpotLight && o.castShadow) {
        o.castShadow = false;
        if (o.shadow.map) {
          o.shadow.map.dispose();
          o.shadow.map = null;
        }
      }
    });
  };
  function adapt(gap) {
    if (keepHq || quality >= 2 || gap < 0) return; // len pri súvislom kreslení (nie kontrolné 4× za s)
    gap = Math.min(gap, 1000);
    ema = ema * 0.9 + gap * 0.1;
    slowMs = ema > 45 ? slowMs + gap : Math.max(0, slowMs - gap);
    if (slowMs > 3000) degrade();
  }
  let drawCount = 0;
  let last = { calls: 0, triangles: 0, at: 0 };
  const stats = () => ({ draws: drawCount, quality, ...last });
  // snímka obrazovky: vykreslí sa hneď a obsah plátna sa prečíta v tej istej úlohe
  const snapshot = (cb) => {
    scene.updateMatrixWorld();
    paint(camera);
    renderer.domElement.toBlob((b) => cb(b), 'image/png');
  };

  const dispose = () => {
    ro.disconnect();
    mo.disconnect();
    INPUT.forEach((ev) => window.removeEventListener(ev, wake, { capture: true }));
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    });
    if (hall) hall.dispose();
    if (scene.background) scene.background.dispose();
    contact.dispose();
    dropShade();
    envRT.dispose();
    pmrem.dispose();
    if (activeStage.current && activeStage.current.renderer === renderer) activeStage.current = null;
    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch (err) {
      /* ignorované */
    }
    if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
  };
  try {
    if (/[?&]debug/.test(window.location.search)) window.__stage = { stats, bakeContact, bounds: contact.bounds };
  } catch (err) {
    /* ignorované */
  }
  // AR / VR (core/xr.js) a prezentačné okno (ui/presenter.js) pracujú s aktívnou scénou
  const renderNow = () => {
    scene.updateMatrixWorld();
    paint(camera);
  };
  const retagLod = () => {
    lodCount = tagLod(scene);
    forceNext = true;
  };
  // ---------- AR / VR ----------
  // rozmery celého stroja (bez podlahy a haly)
  const extent = () => {
    scene.updateMatrixWorld();
    const b = new THREE.Box3();
    return contact.measure(b, Infinity) ? b : null;
  };
  // v AR zmizne pozadie, podlaha aj hala, zostane len kontaktný tieň; vráti funkciu na obnovenie
  const enterXR = (ar) => {
    const bg = scene.background,
      fog = scene.fog,
      hidden = [];
    if (ar) {
      scene.background = null;
      scene.fog = null;
      scene.traverse((o) => {
        if (!o.userData.stageFloor || !o.visible || o.name === 'contact-shadow') return;
        o.visible = false;
        hidden.push(o);
      });
    }
    return () => {
      scene.background = bg;
      scene.fog = fog;
      hidden.forEach((o) => (o.visible = true));
      applyTheme();
      resize();
    };
  };
  // snímka v relácii: kamery sú už prepočítané do súradníc scény (core/xr.js)
  const renderXR = () => {
    scene.updateMatrixWorld();
    const c = renderer.xr.getCamera(),
      ss = sceneSig();
    if (ss !== lastScene) renderer.shadowMap.needsUpdate = true;
    lastScene = ss;
    LOD.cam.setFromMatrixPosition(c.matrixWorld);
    LOD.k = (window.innerHeight * (window.devicePixelRatio || 1) * c.projectionMatrix.elements[5]) / 2;
    LOD.culled = 0;
    rawRender(scene, camera);
  };
  activeStage.current = {
    renderer,
    scene,
    camera,
    dom: renderer.domElement,
    stats,
    renderNow,
    retagLod,
    extent,
    enterXR,
    renderXR,
  };
  return { renderer, scene, camera, dispose, stats, snapshot };
}

export { LIGHT_K, createOrbit, createStage };
