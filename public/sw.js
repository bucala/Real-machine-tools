// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-96993650d7c9';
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
  "/assets/core3d-ts8DaRkC.js",
  "/assets/index-B-h8dpM2.css",
  "/assets/index-BMmv_90y.js",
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
  "/assets/CncCore-CKtQMyTm.css",
  "/assets/CncCore-K4tiPgSE.js",
  "/assets/agie-BKWJ4-wf.js",
  "/assets/amada-eAxSKZca.js",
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
  "/assets/bbj-DebVap85.js",
  "/assets/bbt-B528dM6H.js",
  "/assets/bender-JPRsNZtb.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-Dfn0hS-y.js",
  "/assets/buchar-B_IzOLgs.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/bystronic-xno8Jx4n.js",
  "/assets/core3d-ts8DaRkC.js",
  "/assets/cylgrind-DFgWDmZi.js",
  "/assets/detail-C8jRFMSd.js",
  "/assets/drill-3fnkW6Hu.js",
  "/assets/fgu-DVt5CLKC.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-BGfqRR1t.js",
  "/assets/folder-DhM_yRYW.js",
  "/assets/grinder-tI4g0SHk.js",
  "/assets/guides-CEOoEkJG.js",
  "/assets/hermle-BEsx0lEX.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-BjD_h6Ht.js",
  "/assets/horiz-CozYCzn0.js",
  "/assets/hov-CoDD3el-.js",
  "/assets/index-B-h8dpM2.css",
  "/assets/index-BMmv_90y.js",
  "/assets/integrex-DDl4iY-C.js",
  "/assets/karusel-DWU0Xr5h.js",
  "/assets/lathe-DxiJOzhu.js",
  "/assets/machineExport-DtME_afQ.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-DEAgqHIL.js",
  "/assets/mill-B18INoWm.js",
  "/assets/modelKit-P-SYWW3K.js",
  "/assets/modernTasks-BuZoDkuM.js",
  "/assets/oscar-C1anXBxw.js",
  "/assets/pasovka-B4olwRwG.js",
  "/assets/plate-DVmP7pMc.js",
  "/assets/precisionDetail-6UpD78R6.js",
  "/assets/press-C0YqIpuB.js",
  "/assets/prismo-DnXpgNiU.js",
  "/assets/profiles-BPraJzfv.js",
  "/assets/radial-CW6_ChMg.js",
  "/assets/roeders-4PPxfXEp.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-pFTHRWK6.js",
  "/assets/scaffold-C4j7xIzq.js",
  "/assets/sceneOptimize-uVC31iP2.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-B17jvkJu.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-tGm-m_7e.js",
  "/assets/sketch2-DJBd5hS9.js",
  "/assets/slotter-Cevz1HZg.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DH5LMgH1.js",
  "/assets/step-BVfBW-RO.js",
  "/assets/stockMesh-D8Js_fSa.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-5TdNU1gO.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-B6O-yaGd.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-Cs3L3SPH.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-Cf0FgUyk.js"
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
