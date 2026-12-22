// AR / VR náhľad stroja cez WebXR (okuliare, telefón s ARCore) v skutočnej veľkosti alebo zmenšený.
// AR: telefón nájde podlahu (hit-test), na nej sa ukáže pôdorys stroja a ťuknutie ho tam postaví – prednou
// hranou na zvolenom mieste a čelom k používateľovi. VR: stroj stojí hneď pred používateľom.
//
// Scéna zostáva vo vlastných súradniciach (1 jednotka = 100 mm); do nich sa prepočítajú kamery relácie. Svetlá,
// tiene aj výpočty polôh v strojoch tak fungujú rovnako ako na obrazovke.
//
// Slučky strojov bežia cez requestAnimationFrame – počas relácie ich spúšťa slučka WebXR (window.rAF sa
// v imerzívnej relácii nemusí volať), po skončení sa vráti pôvodný stav. Bez servera, len v prehliadači.
import * as THREE from 'three';

const UNIT = 0.1; // m na jednotku scény
const UP = new THREE.Vector3(0, 1, 0);
export const XR_SCALES = [1, 0.5, 0.2, 0.1];

const stage = () => globalThis.__rmtStage || null;

// ---------- výpočty umiestnenia (tests/xr.test.js) ----------
// čelo stroja (+Z) sa otočí k používateľovi
export const facing = (spot, eye) => Math.atan2(eye.x - spot.x, eye.z - spot.z);
// výška podlahy, keď ju zariadenie nenašlo: nula referenčného priestoru platí, len ak je telefón zjavne nad ňou
export const guessFloor = (eyeY) => (eyeY > 0.7 ? 0 : eyeY - 1.3);
// miesto na podlahe pred používateľom v smere pohľadu
export function spotAhead(eye, quat, dist, floor) {
  const d = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);
  d.y = 0;
  if (d.lengthSq() < 1e-4) d.set(0, 0, -1); // pohľad kolmo nadol
  d.normalize();
  return new THREE.Vector3(eye.x + d.x * dist, floor, eye.z + d.z * dist);
}
// matica kamery v metroch → súradnice scény; place = { pos, yaw, k }, anchor = stred prednej hrany stroja
export function toScene(m, place, anchor) {
  const p = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    s = new THREE.Vector3(),
    turn = new THREE.Quaternion().setFromAxisAngle(UP, -place.yaw);
  m.decompose(p, q, s);
  p.sub(place.pos)
    .applyQuaternion(turn)
    .multiplyScalar(1 / (UNIT * place.k))
    .add(anchor);
  return m.compose(p, q.premultiply(turn), s.set(1, 1, 1));
}
// otočenie okolo stredu stroja (nie okolo prednej hrany – stroj by sa otočil cez používateľa); depth v metroch
export function turned(place, angle, depth) {
  const half = (depth * place.k) / 2,
    mid = new THREE.Vector3(0, 0, -half).applyAxisAngle(UP, place.yaw).add(place.pos),
    yaw = place.yaw + angle;
  return { ...place, yaw, pos: new THREE.Vector3(0, 0, half).applyAxisAngle(UP, yaw).add(mid) };
}
// rozmery stroja v metroch (šírka, hĺbka, výška)
export function machineSize() {
  const b = stage()?.extent?.();
  if (!b) return null;
  return { w: (b.max.x - b.min.x) * UNIT, d: (b.max.z - b.min.z) * UNIT, h: b.max.y * UNIT };
}

// ---------- pôdorys, obrys a šípka na podlahe ----------
function createGhost(size) {
  const scene = new THREE.Scene(),
    g = new THREE.Group(),
    box = new THREE.Group();
  const mat = (color, opacity) =>
    new THREE.MeshBasicMaterial({
      color,
      opacity,
      transparent: true,
      depthTest: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.12, 40), mat(0x39d98a, 0.95)),
    area = new THREE.Mesh(new THREE.PlaneGeometry(size.w, size.d), mat(0x39d98a, 0.18)),
    edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(size.w, size.h, size.d)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, toneMapped: false }),
    );
  // šípka pred strojom ukazuje, odkiaľ sa obsluhuje
  const s = new THREE.Shape();
  [
    [-0.14, 0.12],
    [0.14, 0.12],
    [0, 0.34],
  ].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(s), mat(0x39d98a, 0.95));
  for (const m of [ring, area]) m.rotation.x = -Math.PI / 2;
  arrow.rotation.x = Math.PI / 2; // hrot smeruje k používateľovi (+Z)
  area.position.set(0, 0.002, -size.d / 2);
  edge.position.set(0, size.h / 2, -size.d / 2);
  box.add(area, edge);
  g.add(ring, arrow, box);
  scene.add(g);
  return {
    scene,
    set(place) {
      g.visible = !!place;
      if (!place) return;
      g.position.copy(place.pos);
      g.rotation.y = place.yaw;
      box.scale.setScalar(place.k);
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    },
  };
}

let active = null;

// root = prvok s ovládaním v AR (dom-overlay), onState({ phase: 'search' | 'aim' | 'placed', … }), onEnd()
// Vráti ovládanie relácie, alebo null, ak scéna ešte nie je pripravená.
export async function startXR(mode, { root = null, scale = 1, onState, onEnd } = {}) {
  const st = stage();
  if (!st || active || !navigator.xr) return null;
  const { renderer, camera } = st,
    b = st.extent(),
    size = machineSize();
  if (!b) return null;
  const ar = mode === 'ar';
  const anchor = new THREE.Vector3((b.min.x + b.max.x) / 2, 0, b.max.z);
  active = { pending: true };

  // rAF strojov spúšťa táto slučka; kým sa relácia povoľuje, poháňa ju ešte obrazovka
  const raf = window.requestAnimationFrame,
    caf = window.cancelAnimationFrame;
  let queue = [],
    id = 1,
    live = false;
  const run = (t) => {
    const q = queue;
    queue = [];
    q.forEach(({ cb }) => cb(t));
  };
  const pump = (t) => {
    if (live || !active) return;
    run(t);
    raf.call(window, pump);
  };
  window.requestAnimationFrame = (cb) => {
    queue.push({ cb, id });
    return id++;
  };
  window.cancelAnimationFrame = (h) => {
    queue = queue.filter((q) => q.id !== h);
    caf.call(window, h);
  };
  raf.call(window, pump);
  const releaseLoop = () => {
    window.requestAnimationFrame = raf;
    window.cancelAnimationFrame = caf;
    const q = queue;
    queue = [];
    q.forEach(({ cb }) => raf.call(window, cb));
  };

  let session = null;
  try {
    session = await navigator.xr.requestSession(ar ? 'immersive-ar' : 'immersive-vr', {
      optionalFeatures: ['local-floor', ...(ar ? ['hit-test'] : []), ...(ar && root ? ['dom-overlay'] : [])],
      ...(ar && root ? { domOverlay: { root } } : {}),
    });
  } catch (err) {
    active = null;
    releaseLoop();
    throw err;
  }

  const cam0 = {
    pos: camera.position.clone(),
    quat: camera.quaternion.clone(),
    near: camera.near,
    far: camera.far,
    fov: camera.fov,
    zoom: camera.zoom,
  };
  const leave = st.enterXR(ar);
  const ghost = createGhost(size);
  renderer.xr.enabled = true;
  renderer.xr.cameraAutoUpdate = false;

  let place = null, // { pos, yaw, k }
    aim = null, // kandidát pri umiestňovaní
    k = scale,
    placing = true,
    hitSource = null,
    hitTest = false,
    phase = '',
    searchAt = performance.now();
  const tell = (p) => {
    const slow = p === 'search' && performance.now() - searchAt > 5000,
      sig = `${p}${slow}${k}`;
    if (sig === phase) return;
    phase = sig;
    onState?.({ phase: p, scale: k, slow });
  };
  const eye = new THREE.Vector3(),
    look = new THREE.Quaternion(),
    tmpS = new THREE.Vector3();
  const ahead = () => {
    const pos = spotAhead(eye, look, ar ? 1.5 : 1.2, aim ? aim.pos.y : guessFloor(eye.y));
    return { pos, yaw: facing(pos, eye), k };
  };
  // vodorovná plocha pod stredom obrazu
  const hitFloor = (frame, ref) => {
    for (const h of frame.getHitTestResults(hitSource)) {
      const p = h.getPose(ref);
      if (!p) continue;
      const e = p.transform.matrix;
      if (e[5] > 0.9 && e[13] < eye.y - 0.25) return new THREE.Vector3(e[12], e[13], e[14]);
    }
    return null;
  };
  const put = (p) => {
    if (!p) return;
    place = { pos: p.pos.clone(), yaw: p.yaw, k };
    placing = false;
    renderer.shadowMap.needsUpdate = true;
    tell('placed');
  };
  const frame = (t, f) => {
    run(t);
    const ref = renderer.xr.getReferenceSpace(),
      seen = f && ref && f.getViewerPose(ref);
    // blízka a vzdialená rovina: 0,1 – 40 m, v jednotkách toho, čo sa kreslí
    const u = placing ? 1 : 1 / (UNIT * place.k);
    camera.near = 0.1 * u;
    camera.far = 40 * u;
    renderer.xr.updateCamera(camera);
    const xc = renderer.xr.getCamera();
    xc.matrixWorld.decompose(eye, look, tmpS);
    if (placing && seen) {
      if (hitSource) {
        const p = hitFloor(f, ref);
        if (p) {
          if (aim) aim.pos.lerp(p, aim.pos.distanceTo(p) > 1 ? 1 : 0.35);
          else aim = { pos: p };
          aim.yaw = facing(aim.pos, eye);
          aim.k = k;
        }
        tell(aim ? 'aim' : 'search');
      } else if (!hitTest) {
        aim = ahead();
        if (ar) tell('aim');
        else put(aim);
      }
    }
    if (placing) {
      ghost.set(aim);
      renderer.render(ghost.scene, camera);
      return;
    }
    for (const c of [xc, ...xc.cameras]) {
      toScene(c.matrixWorld, place, anchor);
      c.matrixWorldInverse.copy(c.matrixWorld).invert();
    }
    camera.matrixWorld.copy(xc.matrixWorld);
    camera.matrixWorldInverse.copy(xc.matrixWorldInverse);
    camera.matrixWorld.decompose(camera.position, camera.quaternion, tmpS);
    st.renderXR();
  };

  const finish = () => {
    if (!active) return;
    active = null;
    live = false;
    renderer.xr.setAnimationLoop(null);
    hitSource?.cancel?.();
    renderer.xr.enabled = false;
    renderer.xr.cameraAutoUpdate = true;
    camera.position.copy(cam0.pos);
    camera.quaternion.copy(cam0.quat);
    Object.assign(camera, { near: cam0.near, far: cam0.far, fov: cam0.fov, zoom: cam0.zoom });
    camera.updateProjectionMatrix();
    ghost.dispose();
    leave();
    releaseLoop();
    onEnd?.();
  };
  try {
    const has = (n) => !session.enabledFeatures || session.enabledFeatures.includes(n);
    renderer.xr.setReferenceSpaceType(has('local-floor') ? 'local-floor' : 'local');
    await renderer.xr.setSession(session);
    // až po setSession: three.js musí po skončení relácie upratať ako prvé
    session.addEventListener('end', finish);
    if (ar && session.requestHitTestSource && has('hit-test')) {
      hitTest = true;
      session
        .requestReferenceSpace('viewer')
        .then((space) => session.requestHitTestSource({ space }))
        .then((src) => {
          hitSource = src;
        })
        .catch(() => {
          hitTest = false;
        });
    }
  } catch (err) {
    session.end().catch(() => {});
    finish();
    throw err;
  }
  session.addEventListener('select', () => placing && put(aim));
  active = {
    // znova vybrať miesto
    move() {
      placing = true;
      aim = null;
      searchAt = performance.now();
      phase = '';
    },
    // postaviť bez nájdenej podlahy
    here: () => put(ahead()),
    turn(deg) {
      if (place) place = turned(place, (deg * Math.PI) / 180, size.d);
    },
    lift(m) {
      if (place) place.pos.y += m;
    },
    setScale(v) {
      k = v;
      if (place) place.k = v;
      if (!placing) tell('placed');
    },
    end: () => session.end().catch(() => {}),
  };
  live = true;
  // priamo slučka relácie: renderer.setAnimationLoop by spustil aj bežnú slučku cez presmerovaný rAF
  renderer.xr.setAnimationLoop(frame);
  return active;
}
