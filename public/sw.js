// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-6cd3c0ef8724';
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
  "/assets/core3d-DqOYbW_l.js",
  "/assets/index-CNB5vS61.js",
  "/assets/index-CYMDM-9Q.css",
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
  "/assets/CncCore-C3M-Pwdw.js",
  "/assets/CncCore-CKtQMyTm.css",
  "/assets/amada-DO5V6NyF.js",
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
  "/assets/bbj-CuZpLywc.js",
  "/assets/bbt-CH78iAm5.js",
  "/assets/bender-DO40-yEi.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-2mV4MLh8.js",
  "/assets/buchar-CFq895_U.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/bystronic-eY41Kxnn.js",
  "/assets/core3d-DqOYbW_l.js",
  "/assets/cylgrind-q_oVtCsA.js",
  "/assets/detail-YuqOUtT2.js",
  "/assets/drill-D2K1_qaE.js",
  "/assets/fgu-CUdswrSj.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-BFwnN08U.js",
  "/assets/folder-BvqTLTCQ.js",
  "/assets/grinder-uqZgYReL.js",
  "/assets/guides-BRYO45St.js",
  "/assets/hermle-3m6wRy5s.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-CyP9QQFe.js",
  "/assets/horiz-DA47HsHm.js",
  "/assets/hov-DLxGryEq.js",
  "/assets/index-CNB5vS61.js",
  "/assets/index-CYMDM-9Q.css",
  "/assets/integrex-BMV5uhye.js",
  "/assets/karusel-B1G-R0Dz.js",
  "/assets/lathe-kN_9ZbKh.js",
  "/assets/machineExport-ZOgsCJsU.js",
  "/assets/machineExport.worker-Csk2pWCh.js",
  "/assets/machineWorkInspect-Dw38J-td.js",
  "/assets/mill-Dd3nT0LA.js",
  "/assets/modelKit-BMNoY0Lg.js",
  "/assets/modernTasks-D-6Mv1HI.js",
  "/assets/oscar-BzM2tlCX.js",
  "/assets/pasovka-D-Ycqo1j.js",
  "/assets/plate-DD5xpIdL.js",
  "/assets/press-WyeZ2r6y.js",
  "/assets/prismo-Q6PxSZP9.js",
  "/assets/profiles-ByX59JL-.js",
  "/assets/radial-JficTTTp.js",
  "/assets/roeders-DeRrMbGN.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-3EWcShPX.js",
  "/assets/scaffold-Du6-fIc7.js",
  "/assets/sceneOptimize-CJPGxQp5.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-I_9yOZXI.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-B-tL7K-s.js",
  "/assets/sketch2-BbvBfF5Q.js",
  "/assets/slotter-C22L5QBu.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-mywjFhX-.js",
  "/assets/step-kKc2J4Wv.js",
  "/assets/stockMesh-Bc7M1PVO.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker--BTPTsIg.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-mpKtGtv7.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-KrQCgvYD.js",
  "/assets/workAreaFeed-BmSs0nqe.js",
  "/assets/workAreaFeed-CCzFg1YG.css"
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
