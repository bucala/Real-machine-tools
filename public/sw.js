// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-2aba60b0d7c6';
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
  "/assets/core3d-CWC0TBc2.js",
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-DBpcTSPr.js",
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
  "/assets/CncCore-CqVNahI8.js",
  "/assets/agie-BOx_oulv.js",
  "/assets/amada-BhzubjyF.js",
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
  "/assets/bbj-CulHAdxj.js",
  "/assets/bbt-PxnosQjv.js",
  "/assets/bender-C1tWB-qI.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-CnJ1tEiv.js",
  "/assets/buchar-CzbPq6pC.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/bystronic-DLPIj52u.js",
  "/assets/core3d-CWC0TBc2.js",
  "/assets/cylgrind-CKMt-Cl_.js",
  "/assets/detail-C07K1Lib.js",
  "/assets/drill-DOGUo36W.js",
  "/assets/fgu-CNtqvTmM.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-OTLGgEe_.js",
  "/assets/folder-C3eym0yw.js",
  "/assets/grinder-CXXrl5QB.js",
  "/assets/guides-DNuCWz7H.js",
  "/assets/hermle-RyyXcCA8.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-DfLAw40p.js",
  "/assets/horiz-BtvqbudA.js",
  "/assets/hov-CM9GKrjL.js",
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-DBpcTSPr.js",
  "/assets/integrex-CdqpqE5m.js",
  "/assets/karusel-BMPxLip3.js",
  "/assets/lathe-9WpHkmYr.js",
  "/assets/machineExport-DypAMOGM.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-BkZjDqnE.js",
  "/assets/mill-Xq5S1SZD.js",
  "/assets/modelKit-h98jN4Ij.js",
  "/assets/modernTasks-DYBd54le.js",
  "/assets/oscar-PSnj3OIn.js",
  "/assets/pasovka-CGDXfEPP.js",
  "/assets/plate-BjJ31i9D.js",
  "/assets/precisionDetail-BNb5zga6.js",
  "/assets/press-DkK5hZb-.js",
  "/assets/prismo-Caw9bGHV.js",
  "/assets/profiles-C890FMt6.js",
  "/assets/radial-4iCCC2m6.js",
  "/assets/roeders-BsDJGoY5.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-Cdi5eBUE.js",
  "/assets/scaffold-8KaBW6Yj.js",
  "/assets/sceneOptimize-CF-CFAOz.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-DoyM-3lI.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-ByQKXUV1.js",
  "/assets/sketch2-D_RrULyW.js",
  "/assets/slotter-DjeM_Nfv.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-CExV8u_7.js",
  "/assets/step-C6Wel-oa.js",
  "/assets/stockMesh-DtMVbr97.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-BKYmsUHG.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-CxhCkBa4.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-HA9XiLsD.js",
  "/assets/workAreaFeed-BuaDsVIb.js",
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
