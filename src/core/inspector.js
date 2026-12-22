// Výber a zvýraznenie dielov, popisy v scéne, predvolené pohľady.
import * as THREE from 'three';
import { createOrbit } from './stage';
import { REDUCED_MOTION } from './i18n';
import { clamp } from './util';

// ---------- výber a zvýraznenie dielov, popisy, predvolené pohľady ----------
function createInspector({
  dom,
  mount,
  camera,
  root,
  G,
  anchors,
  labelEls,
  views,
  enabled,
  onPick,
  blockPick,
  onHL,
  orbitOptions,
}) {
  const tween = { active: false };
  let now = 0;
  const orbit = createOrbit(
    camera,
    dom,
    () => {
      tween.active = false;
    },
    enabled,
    orbitOptions,
  );
  // prelet kamery oblúkom okolo stroja (nie priamo cez stroj); dĺžka podľa veľkosti pohybu.
  // Pri zapnutom obmedzení pohybu v systéme sa pohľad prepne hneď.
  const fly = (tp, tt) => {
    const sa = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target)),
      sb = new THREE.Spherical().setFromVector3(tp.clone().sub(tt));
    let dTheta = (sb.theta - sa.theta) % (2 * Math.PI);
    if (dTheta > Math.PI) dTheta -= 2 * Math.PI;
    if (dTheta < -Math.PI) dTheta += 2 * Math.PI;
    const travel =
      Math.abs(dTheta) + Math.abs(sb.phi - sa.phi) + Math.abs(Math.log(Math.max(1e-3, sb.radius) / sa.radius));
    Object.assign(tween, {
      active: true,
      t0: now,
      dur: REDUCED_MOTION ? 0 : clamp(0.55 + travel * 0.45, 0.6, 1.6),
      ft: orbit.target.clone(),
      tp: tp.clone(),
      tt: tt.clone(),
      sa,
      sb,
      dTheta,
    });
  };
  const flySph = new THREE.Spherical();
  const viewFactor = () => clamp(1.65 / camera.aspect, 1, 2.3);
  const goView = (name, instant) => {
    const [p, tg, fixed] = views[name]();
    const tt = new THREE.Vector3(...tg);
    const tp = new THREE.Vector3(...p)
      .sub(tt)
      .multiplyScalar(fixed ? 1 : viewFactor())
      .add(tt);
    if (instant) {
      tween.active = false;
      camera.position.copy(tp);
      orbit.target.copy(tt);
      orbit.sync();
      orbit.apply();
      return;
    }
    fly(tp, tt);
  };

  const ray = new THREE.Raycaster();
  let downAt = null;
  const onDown = (e) => {
    downAt = [e.clientX, e.clientY];
  };
  const onUp = (e) => {
    if (!downAt) return;
    if (blockPick() || !enabled()) {
      downAt = null;
      return;
    } // klik na ovládací prvok ani ručné ovládanie nevyberá časť
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    downAt = null;
    if (moved > 5) return;
    const rect = dom.getBoundingClientRect();
    camera.updateMatrixWorld();
    ray.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      ),
      camera,
    );
    let key = null;
    for (const h of ray.intersectObjects(root.children, true)) {
      let o = h.object;
      while (o && !o.userData.part) o = o.parent;
      if (o) {
        key = o.userData.part;
        break;
      }
    }
    onPick(key);
  };
  dom.addEventListener('pointerdown', onDown);
  dom.addEventListener('pointerup', onUp);

  let hlKey = null,
    hlMeshes = [];
  const applyHL = (key) => {
    hlMeshes.forEach((m) => {
      m.material.dispose();
      m.material = m.userData.om;
    });
    hlMeshes = [];
    hlKey = key;
    if (key && G[key]) {
      G[key].traverse((o) => {
        if (!o.isMesh || o.userData.mergedInto) return; // skrytá pôvodná sieť zlúčenej skupiny
        let p = o;
        while (p && !p.userData.part) p = p.parent;
        if (!p || p.userData.part !== key) return;
        o.userData.om = o.material;
        const m2 = o.material.clone();
        if (m2.emissive) m2.emissive.setHex(0xff8a1f);
        o.material = m2;
        hlMeshes.push(o);
      });
    }
    onHL();
  };

  const update = (t, c) => {
    now = t;
    // v ručnom ovládaní sa vybraná časť nezvýrazňuje – svietia len ovládacie prvky
    const want = c.manual || c.unclamped ? null : c.highlight;
    if (want !== hlKey) applyHL(want);
    if (hlMeshes.length) {
      const k = 0.3 + 0.22 * Math.sin(t * 5);
      hlMeshes.forEach((m) => {
        if (m.material.emissive) m.material.emissiveIntensity = k;
      });
    }
    if (tween.active) {
      const k = tween.dur > 0 ? clamp((t - tween.t0) / tween.dur, 0, 1) : 1,
        e = k * k * k * (k * (6 * k - 15) + 10);
      orbit.target.lerpVectors(tween.ft, tween.tt, e);
      if (k >= 1) camera.position.copy(tween.tp);
      else {
        const { sa, sb, dTheta } = tween;
        flySph.set(
          Math.exp(Math.log(sa.radius) * (1 - e) + Math.log(sb.radius) * e),
          sa.phi + (sb.phi - sa.phi) * e,
          sa.theta + dTheta * e,
        );
        camera.position.setFromSpherical(flySph).add(orbit.target);
      }
      camera.lookAt(orbit.target);
      if (k >= 1) {
        tween.active = false;
        orbit.sync();
      }
    }
    // popisy: celé pixely a zmena štýlu len pri skutočnej zmene – inak text pri pohybe kamery bliká
    if (c.labels && !c.manual && !c.unclamped) {
      const w = mount.clientWidth,
        h = mount.clientHeight;
      camera.updateMatrixWorld();
      for (const el of labelEls) {
        const v = anchors[el.dataset.part]().project(camera);
        const vis = !(v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1);
        if (el._vis !== vis) {
          el._vis = vis;
          el.style.visibility = vis ? 'visible' : 'hidden';
          el.style.pointerEvents = vis ? 'auto' : 'none';
        }
        if (!vis) continue;
        const px = Math.round(((v.x + 1) / 2) * w - el.offsetWidth / 2),
          py = Math.round(((1 - v.y) / 2) * h - el.offsetHeight * 1.3);
        if (el._px !== px || el._py !== py) {
          el._px = px;
          el._py = py;
          el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
        }
      }
    }
  };
  const pose = () => ({ p: camera.position.clone(), t: orbit.target.clone() });
  const dispose = () => {
    orbit.dispose();
    dom.removeEventListener('pointerdown', onDown);
    dom.removeEventListener('pointerup', onUp);
    hlMeshes.forEach((m) => {
      m.material.dispose();
      m.material = m.userData.om;
    });
    hlMeshes = [];
  };
  return { goView, update, pose, flyTo: fly, hl: () => hlMeshes, dispose };
}

export { createInspector };
