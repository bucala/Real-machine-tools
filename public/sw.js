// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-b8e46314b699';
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
  "/assets/index-B98prKH6.js",
  "/assets/index-DHq259cn.css",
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
  "/assets/CncCore-Ckg1jCKI.js",
  "/assets/agie-6jPOlnC5.js",
  "/assets/amada-CnB7Eu4N.js",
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
  "/assets/bbj-Dl4K5jF4.js",
  "/assets/bbt-CTMC0cnz.js",
  "/assets/bender-pnzyyBgg.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-uCWz_9ie.js",
  "/assets/buchar-DD7hL5xs.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/bystronic-Dck26Jq7.js",
  "/assets/core3d-CWC0TBc2.js",
  "/assets/cylgrind-DcLo5TT4.js",
  "/assets/detail-C07K1Lib.js",
  "/assets/drill-CxRLBFEF.js",
  "/assets/fgu-CNAedSWK.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-BXeRppFY.js",
  "/assets/folder-DdQNHhDt.js",
  "/assets/grinder-BWDvwpgg.js",
  "/assets/guides-Bl-Tq5_3.js",
  "/assets/hermle-CSZXHyOY.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-2jjzW6fN.js",
  "/assets/horiz-W_gZY29C.js",
  "/assets/hov-D7RjLCq8.js",
  "/assets/index-B98prKH6.js",
  "/assets/index-DHq259cn.css",
  "/assets/integrex-dmazeV2j.js",
  "/assets/karusel-DM8GeZCU.js",
  "/assets/lathe-B_01yl_l.js",
  "/assets/machineExport-DypAMOGM.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-BkZjDqnE.js",
  "/assets/mill-C23CXlX0.js",
  "/assets/modelKit-h98jN4Ij.js",
  "/assets/modernTasks-DVkd4MuO.js",
  "/assets/oscar-BMB6n9Fp.js",
  "/assets/pasovka-C1gvyRAC.js",
  "/assets/plate-DccPjIhX.js",
  "/assets/precisionDetail-BNb5zga6.js",
  "/assets/press-B9-HU9ek.js",
  "/assets/prismo-DY_H-0ax.js",
  "/assets/profiles-MnTWwM43.js",
  "/assets/radial-g2fEXRjW.js",
  "/assets/roeders-fUQwbqG6.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-DUSnYiHA.js",
  "/assets/scaffold-qoVkaoOS.js",
  "/assets/sceneOptimize-CF-CFAOz.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-BrhZ0lQ4.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-CdFOgE5i.js",
  "/assets/sketch2-BmixKqy7.js",
  "/assets/slotter-sBS6Wjvw.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-CExV8u_7.js",
  "/assets/step-DNmNqQyS.js",
  "/assets/stockMesh-DtMVbr97.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-C7s4ArKZ.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-CxhCkBa4.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-BAfRM5CI.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-DwYLSlwo.js"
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
