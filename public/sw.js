// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-5ab5d21ed3ea';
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
  "/assets/core3d-CmeJ7FB2.js",
  "/assets/index-BHkt-hcQ.js",
  "/assets/index-h-zkv7kw.css",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/util-BIqoJFFx.js"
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
  "/assets/CncCore-Cdzs2Wtd.js",
  "/assets/agie-DrDTBnG1.js",
  "/assets/amada-D2zLJKZJ.js",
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
  "/assets/bbj-By7-ZeAr.js",
  "/assets/bbt-C4jVaABd.js",
  "/assets/bender-DM9lDQsO.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-Nxa-SOfO.js",
  "/assets/buchar-DQA4eU60.js",
  "/assets/bystronic-B3mkzMx0.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/core3d-CmeJ7FB2.js",
  "/assets/cs-mnGSiYME.js",
  "/assets/cylgrind-CQj1uKu6.js",
  "/assets/de-__z1YuB3.js",
  "/assets/detail-CSeC0LAI.js",
  "/assets/drill-8Edwfe9l.js",
  "/assets/fgu-DmSuFMa-.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-D3fNCs8p.js",
  "/assets/folder-CrY2K4l1.js",
  "/assets/grinder-aeX_2sBe.js",
  "/assets/guides-DG-O7li5.js",
  "/assets/hermle-DhA5csUe.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-BF626g1T.js",
  "/assets/horiz-DmLFWn5P.js",
  "/assets/hov-CdX9c56h.js",
  "/assets/hu-C9bZcY5N.js",
  "/assets/index-BHkt-hcQ.js",
  "/assets/index-h-zkv7kw.css",
  "/assets/integrex-DNK37NvV.js",
  "/assets/karusel-CQrWWQJv.js",
  "/assets/lathe-40MOqH9V.js",
  "/assets/machineExport-DPqXkR6L.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-BIbxQVyW.js",
  "/assets/mill-BJDS28ic.js",
  "/assets/modelKit-B8lkqb_D.js",
  "/assets/modernTasks-CKYjMiwS.js",
  "/assets/oscar-BJY9Tgxy.js",
  "/assets/pasovka-DZrAny2e.js",
  "/assets/plate-vZ1XzVnZ.js",
  "/assets/precisionDetail-_hYuw-3e.js",
  "/assets/press-Ce4eTDyx.js",
  "/assets/prismo-Bg2OgIKe.js",
  "/assets/profiles-DKUMPTci.js",
  "/assets/radial-CgRk6lfi.js",
  "/assets/roeders-BX8dlYcM.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-CZxaeyGm.js",
  "/assets/scaffold-B1Zlf3t0.js",
  "/assets/sceneOptimize-BHMmi7qf.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-ErCFbG0o.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-D1N1W8RF.js",
  "/assets/sketch2-mAuvysfE.js",
  "/assets/slotter-COJbKF3x.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DaHRmtDP.js",
  "/assets/step-cSEdXw69.js",
  "/assets/stockMesh-B_liSGoJ.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-DZi23ufc.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-BNg91Bj6.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-BCPHrkvO.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-CzH0_v_2.js",
  "/assets/workshop-Bca0Teou.js",
  "/assets/workshopPage-Bh_A20Dn.js"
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
