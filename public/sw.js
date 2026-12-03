// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-6b1cd7fa7633';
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
  "/assets/core3d-psFkBlhJ.js",
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-zqtQoRsk.js",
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
  "/assets/CncCore-CKtQMyTm.css",
  "/assets/CncCore-ClRCm3t5.js",
  "/assets/agie-ByUMLnmZ.js",
  "/assets/amada-C-11Mdlu.js",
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
  "/assets/bbj-6j_ZQ5Ab.js",
  "/assets/bbt-6RHSnD5P.js",
  "/assets/bender-ClwavlOh.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-CSPRo0Pj.js",
  "/assets/buchar-DyWoHzK0.js",
  "/assets/bystronic-CPYH3Xf4.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/core3d-psFkBlhJ.js",
  "/assets/cylgrind-BNcwx7bR.js",
  "/assets/detail-fdeB65BG.js",
  "/assets/drill-DjMhaNSy.js",
  "/assets/fgu-iyKJlY1g.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-ZWAdujb4.js",
  "/assets/folder-Dgwfqa2m.js",
  "/assets/grinder-X1BsXwZW.js",
  "/assets/guides-CWZ2n-J8.js",
  "/assets/hermle-CYQGdXCq.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-DefwqiBo.js",
  "/assets/horiz-CaRtKe7E.js",
  "/assets/hov-CDHhCLhk.js",
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-zqtQoRsk.js",
  "/assets/integrex-C0t21a-X.js",
  "/assets/karusel-B2X3Sctn.js",
  "/assets/lathe-Ddephgum.js",
  "/assets/machineExport-C1-j0QHO.js",
  "/assets/machineExport.worker-Csk2pWCh.js",
  "/assets/machineWorkInspect-3DIaZwXX.js",
  "/assets/mill-DQ1p96O8.js",
  "/assets/modelKit-0PzPGDrC.js",
  "/assets/modernTasks-CZSp04am.js",
  "/assets/oscar-CvOV6ZFs.js",
  "/assets/pasovka-Dj87vWeM.js",
  "/assets/plate-n8gzMBd5.js",
  "/assets/precisionDetail-BvMu3ne4.js",
  "/assets/press-Dfkatqxr.js",
  "/assets/prismo-CL5Eq17B.js",
  "/assets/profiles-DtFR_EgL.js",
  "/assets/radial-Bfk1x4wu.js",
  "/assets/roeders-DtzjK3IW.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-DdkxNMs8.js",
  "/assets/scaffold-nG_B_gMP.js",
  "/assets/sceneOptimize-CwH5F_5z.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-Co3E5-dF.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-I6aBIrge.js",
  "/assets/sketch2-DNvvPGwq.js",
  "/assets/slotter-DreZNjhe.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DoEKfNeV.js",
  "/assets/step-CXG3pnwC.js",
  "/assets/stockMesh-CdCKKKV0.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/toolPicker-XzH8KOHB.js",
  "/assets/touchScreen-C6u2ucvB.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-CN4F04te.js",
  "/assets/workAreaFeed-3o2-TqXH.js",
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
