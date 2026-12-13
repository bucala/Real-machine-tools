// AR / VR náhľad stroja cez WebXR (okuliare, telefón s ARCore). Stroj sa zobrazí v skutočnej veľkosti
// (scéna je v mierke 1 : 100 mm → 1 jednotka = 0,1 m) pred používateľom; v AR bez podlahy a pozadia.
// Slučky strojov bežia cez requestAnimationFrame – počas relácie ich spúšťa slučka WebXR (window.rAF
// sa v imerzívnej relácii nevolá), po skončení sa vráti pôvodný stav. Bez servera, len v prehliadači.

const stage = () => globalThis.__rmtStage || null;
export async function xrSupport() {
  const xr = typeof navigator !== 'undefined' && navigator.xr;
  if (!xr || !xr.isSessionSupported) return { ar: false, vr: false };
  const q = async (m) => {
    try {
      return await xr.isSessionSupported(m);
    } catch {
      return false;
    }
  };
  return { ar: await q('immersive-ar'), vr: await q('immersive-vr') };
}

let active = null;
export const xrActive = () => !!active;
export async function startXR(mode, { onEnd } = {}) {
  const st = stage();
  if (!st || active || !navigator.xr) return false;
  const { renderer, scene } = st;
  const session = await navigator.xr.requestSession(mode === 'ar' ? 'immersive-ar' : 'immersive-vr', {
    optionalFeatures: ['local-floor'],
  });
  const saved = {
    scale: scene.scale.clone(),
    pos: scene.position.clone(),
    bg: scene.background,
    fog: scene.fog,
    hidden: [],
    raf: window.requestAnimationFrame,
    caf: window.cancelAnimationFrame,
  };
  // skutočná veľkosť, stroj 2,5 m pred používateľom
  scene.scale.setScalar(0.1);
  scene.position.set(0, 0, -2.5);
  if (mode === 'ar') {
    scene.background = null;
    scene.fog = null;
    scene.traverse((o) => {
      if (o.userData && o.userData.stageFloor && o.visible) {
        o.visible = false;
        saved.hidden.push(o);
      }
    });
  }
  // rAF strojov spúšťa slučka WebXR
  let queue = [],
    id = 1;
  window.requestAnimationFrame = (cb) => {
    queue.push({ cb, id });
    return id++;
  };
  window.cancelAnimationFrame = (h) => {
    queue = queue.filter((q) => q.id !== h);
  };
  renderer.xr.enabled = true;
  try {
    renderer.xr.setReferenceSpaceType('local-floor');
  } catch {
    /* ignorované */
  }
  const end = () => {
    if (!active) return;
    active = null;
    renderer.setAnimationLoop(null);
    renderer.xr.enabled = false;
    window.requestAnimationFrame = saved.raf;
    window.cancelAnimationFrame = saved.caf;
    scene.scale.copy(saved.scale);
    scene.position.copy(saved.pos);
    scene.background = saved.bg;
    scene.fog = saved.fog;
    saved.hidden.forEach((o) => (o.visible = true));
    const q = queue;
    queue = [];
    q.forEach(({ cb }) => saved.raf(cb));
    if (onEnd) onEnd();
  };
  session.addEventListener('end', end);
  await renderer.xr.setSession(session);
  active = { session, end };
  renderer.setAnimationLoop((t) => {
    const q = queue;
    queue = [];
    q.forEach(({ cb }) => cb(t));
    st.renderNow();
  });
  return true;
}
export function stopXR() {
  if (active) active.session.end().catch(() => active && active.end());
}
