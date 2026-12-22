// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-cee2d5dcd4ab';
const PRECACHE = [
  "/",
  "/apple-touch-icon.png",
  "/boot.css",
  "/boot.js",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/manifest.webmanifest",
  "/presenter.css",
  "/presenter.html",
  "/assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2",
  "/assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2",
  "/assets/barlow-condensed-latin-ext-600-normal-18ESti3H.woff2",
  "/assets/barlow-condensed-latin-ext-700-normal-CwuXbfVR.woff2",
  "/assets/barlow-latin-400-normal-qiz4-Cze.woff2",
  "/assets/barlow-latin-500-normal-BPAOfeC8.woff2",
  "/assets/barlow-latin-600-normal-DILqtrty.woff2",
  "/assets/barlow-latin-700-normal-A9pxMQ4z.woff2",
  "/assets/barlow-latin-ext-400-normal-HxX4XjxC.woff2",
  "/assets/barlow-latin-ext-500-normal-DOaysfXq.woff2",
  "/assets/barlow-latin-ext-600-normal-B8NK_A3D.woff2",
  "/assets/barlow-latin-ext-700-normal-BLuWmldJ.woff2",
  "/assets/core3d-CVH3g0Hz.js",
  "/assets/index-DSEp16Cs.css",
  "/assets/index-E_iP7Dd6.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/util-iv5g5B-k.js"
];
const ALL = [
  "/",
  "/apple-touch-icon.png",
  "/boot.css",
  "/boot.js",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/manifest.webmanifest",
  "/presenter.css",
  "/presenter.html",
  "/assets/CncCore-C1eIxBLU.css",
  "/assets/CncCore-DJHP9JIc.js",
  "/assets/agie-OvX7umCI.js",
  "/assets/amada-Dr-TFDQW.js",
  "/assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2",
  "/assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2",
  "/assets/barlow-condensed-latin-ext-600-normal-18ESti3H.woff2",
  "/assets/barlow-condensed-latin-ext-700-normal-CwuXbfVR.woff2",
  "/assets/barlow-latin-400-normal-qiz4-Cze.woff2",
  "/assets/barlow-latin-500-normal-BPAOfeC8.woff2",
  "/assets/barlow-latin-600-normal-DILqtrty.woff2",
  "/assets/barlow-latin-700-normal-A9pxMQ4z.woff2",
  "/assets/barlow-latin-ext-400-normal-HxX4XjxC.woff2",
  "/assets/barlow-latin-ext-500-normal-DOaysfXq.woff2",
  "/assets/barlow-latin-ext-600-normal-B8NK_A3D.woff2",
  "/assets/barlow-latin-ext-700-normal-BLuWmldJ.woff2",
  "/assets/bbj-DA4X2E6a.js",
  "/assets/bbt-CWwhIOrE.js",
  "/assets/bender-58JWqdyV.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-D_68B1vC.js",
  "/assets/buchar-DVHnV9CG.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/bystronic-Dv9NO5ia.js",
  "/assets/core3d-CVH3g0Hz.js",
  "/assets/cs-xibjJMYR.js",
  "/assets/cylgrind-CRdR6J7X.js",
  "/assets/de-DjMCGXcV.js",
  "/assets/detail-BzUF3cr0.js",
  "/assets/drill-D4K-1dVQ.js",
  "/assets/fgu-BASkvCpc.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-TraPXiGe.js",
  "/assets/folder-Dm26P4dF.js",
  "/assets/grinder-PfGrQEtY.js",
  "/assets/guides-CmEHmhsS.js",
  "/assets/hermle-DABqlBAn.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-C7y7K6aa.js",
  "/assets/horiz-ByAzvT7M.js",
  "/assets/hov-HGjDcNoe.js",
  "/assets/hu-CWyeduCV.js",
  "/assets/index-DSEp16Cs.css",
  "/assets/index-E_iP7Dd6.js",
  "/assets/integrex-DRHdNjok.js",
  "/assets/karusel-LEexiYtl.js",
  "/assets/lathe-GHn0dUDg.js",
  "/assets/machineExport-D-jvYz0b.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-wlUXcsSW.js",
  "/assets/mill-BNa2fi3P.js",
  "/assets/modelKit-C1yJciSi.js",
  "/assets/modernTasks-CmWMW8Qh.js",
  "/assets/oscar-YNwv-WTF.js",
  "/assets/pasovka-C4YgzFj_.js",
  "/assets/plate-CHLEbeq0.js",
  "/assets/precisionDetail-BUyYcyuo.js",
  "/assets/press-CEdokjap.js",
  "/assets/prismo-BxvULt2x.js",
  "/assets/profiles-CAt4s6hT.js",
  "/assets/radial-Dl5WAo5I.js",
  "/assets/roeders-Vw6UpzXp.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-Dlsq_YXd.js",
  "/assets/scaffold-B7fdvLX-.js",
  "/assets/sceneOptimize-Ga67x0Mr.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-jbOlIZ-a.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-53M2L3bw.js",
  "/assets/sketch2-CkFkLvm5.js",
  "/assets/slotter-DFkpRjEd.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-IjqyqJit.js",
  "/assets/step-ZFVC5C8R.js",
  "/assets/stockMesh-CeWotwxy.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-IDIVTkjI.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-DQIHBYUt.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-BvAbbzf2.js",
  "/assets/workAreaFeed-B24XPmjT.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workshop-4RqmljwM.js",
  "/assets/workshopPage-CP_RNMjf.js"
];
const FULL = '/__rmt-offline-all'; // značka: používateľ si uložil všetky stroje

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

const cacheAll = async (report) => {
  const c = await caches.open(CACHE),
    missing = [];
  for (const f of ALL) if (!(await c.match(f))) missing.push(f);
  let done = ALL.length - missing.length;
  report?.(done, ALL.length);
  for (let i = 0; i < missing.length; i += 6) {
    await c.addAll(missing.slice(i, i + 6));
    done += Math.min(6, missing.length - i);
    report?.(done, ALL.length);
  }
  await c.put(FULL, new Response('1'));
};

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const keys = (await caches.keys()).filter((k) => k.startsWith('rmt-') && k !== CACHE);
      const cache = await caches.open(CACHE),
        wanted = new Set(ALL);
      let full = false;
      for (const k of keys) {
        const old = await caches.open(k);
        // hashované súbory, ktoré sa nezmenili, netreba sťahovať znova
        for (const req of await old.keys()) {
          const path = new URL(req.url).pathname;
          if (path === FULL) full = true;
          else if (path !== '/' && wanted.has(path) && !(await cache.match(req)))
            await cache.put(req, await old.match(req));
        }
        await caches.delete(k);
      }
      await self.clients.claim();
      if (full)
        cacheAll().catch(() => {
          /* bez siete – doplní sa pri ďalšej návšteve */
        });
    })(),
  );
});

self.addEventListener('message', (e) => {
  if (e.data?.type !== 'cache-all') return;
  const reply = (msg) => e.source?.postMessage(msg);
  e.waitUntil(
    cacheAll((done, total) => reply({ type: 'cache-all-progress', done, total }))
      .then(() => reply({ type: 'cache-all-done', ok: true }))
      .catch(() => reply({ type: 'cache-all-done', ok: false })),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // stránka: najprv sieť (nová verzia po nasadení), bez siete uložená kópia
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy));
          }
          return res;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }
  // ostatné súbory: z vyrovnávacej pamäte, inak zo siete (hashované súbory sa uložia – otvorený stroj funguje offline)
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && url.pathname.startsWith('/assets/')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
