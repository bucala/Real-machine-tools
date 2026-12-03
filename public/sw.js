// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-7468c58ae230';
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
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-CdGG1qHk.js",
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
  "/assets/CncCore-DGaVwGlQ.js",
  "/assets/agie-CY8jvz2j.js",
  "/assets/amada-BZtHJlPX.js",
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
  "/assets/bbj-CCftdLaJ.js",
  "/assets/bbt-BW1yNb77.js",
  "/assets/bender-_13OB4lj.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-DKrNQrz_.js",
  "/assets/buchar-8cEI1V5D.js",
  "/assets/bystronic-CqTQ2Vc_.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/core3d-DqOYbW_l.js",
  "/assets/cylgrind-DdsMbvVT.js",
  "/assets/detail-YuqOUtT2.js",
  "/assets/drill-D1n28zvT.js",
  "/assets/fgu-D1mGDBdS.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-BCkh5V8D.js",
  "/assets/folder-BpbPk70J.js",
  "/assets/grinder-BtajR2tM.js",
  "/assets/guides-C24P6zN8.js",
  "/assets/hermle-CezX0wM5.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-G2cXS6g1.js",
  "/assets/horiz-DkqDcH_k.js",
  "/assets/hov-BXzFYGVu.js",
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-CdGG1qHk.js",
  "/assets/integrex-BRkdOjRL.js",
  "/assets/karusel-D4SxOSSN.js",
  "/assets/lathe-C1OC0RX_.js",
  "/assets/machineExport-ZOgsCJsU.js",
  "/assets/machineExport.worker-Csk2pWCh.js",
  "/assets/machineWorkInspect-Dw38J-td.js",
  "/assets/mill-Cnhm8hSH.js",
  "/assets/modelKit-BMNoY0Lg.js",
  "/assets/modernTasks-lr_q1Mu-.js",
  "/assets/oscar-DLS_HO0j.js",
  "/assets/pasovka-Sqxrzjq8.js",
  "/assets/plate-Yqnypene.js",
  "/assets/press-CzKuqUkc.js",
  "/assets/prismo-CNC66PVD.js",
  "/assets/profiles-XwYQ-Bdl.js",
  "/assets/radial-Cz1UZNkm.js",
  "/assets/roeders-BNYrCTMg.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-V8d2FA3x.js",
  "/assets/scaffold-63U90F4N.js",
  "/assets/sceneOptimize-CJPGxQp5.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-CTJSrPjm.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-CZvb3xZ_.js",
  "/assets/sketch2-CxuNKKnA.js",
  "/assets/slotter-B4r6bfh6.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-mywjFhX-.js",
  "/assets/step-Cxl3gRQn.js",
  "/assets/stockMesh-Bc7M1PVO.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/toolPicker-eCC-Ty2D.js",
  "/assets/touchScreen-mpKtGtv7.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-CjUCoTsl.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-DuH8InST.js"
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
