// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-f16d4b83f744';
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
  "/assets/index-Bv-9kwKF.css",
  "/assets/index-CLb0RTBK.js",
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
  "/assets/CncCore-BYqoJBry.js",
  "/assets/CncCore-CKtQMyTm.css",
  "/assets/agie-DhMtYFj6.js",
  "/assets/amada-BhEGgmTu.js",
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
  "/assets/bbj-zW0k2twC.js",
  "/assets/bbt-C8fqC_4A.js",
  "/assets/bender-Cx7hDlzA.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-JzD3N0NW.js",
  "/assets/buchar-MUDqMeLI.js",
  "/assets/bystronic-Bu5oMAVf.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/core3d-CmeJ7FB2.js",
  "/assets/cs-mnGSiYME.js",
  "/assets/cylgrind-Ct0tZ1ua.js",
  "/assets/de-__z1YuB3.js",
  "/assets/detail-iMuAbcfN.js",
  "/assets/drill-Bv3uIdVD.js",
  "/assets/fgu-Ccd17K8q.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-D7hf5jQj.js",
  "/assets/folder-BXZjZgTT.js",
  "/assets/grinder-CAA-UxMn.js",
  "/assets/guides-CeHFWHcx.js",
  "/assets/hermle-Cx1v0LmH.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-BshCbmCy.js",
  "/assets/horiz-BrsHYI-y.js",
  "/assets/hov-BTcUf0Tc.js",
  "/assets/hu-C9bZcY5N.js",
  "/assets/index-Bv-9kwKF.css",
  "/assets/index-CLb0RTBK.js",
  "/assets/integrex-8QwRL9G7.js",
  "/assets/karusel-h28c4G6d.js",
  "/assets/lathe-CCsc72yl.js",
  "/assets/machineExport-DPqXkR6L.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-BIbxQVyW.js",
  "/assets/mill-BcIxXV1-.js",
  "/assets/modelKit-B8lkqb_D.js",
  "/assets/modernTasks-DpyPqOjB.js",
  "/assets/oscar-CPTrIC0o.js",
  "/assets/pasovka-CaLqj1iO.js",
  "/assets/plate-CMy_A3RK.js",
  "/assets/precisionDetail-vTzDVrsQ.js",
  "/assets/press-CDhxgHTF.js",
  "/assets/prismo-BuH-6WPj.js",
  "/assets/profiles-5khJX5NA.js",
  "/assets/radial-DYK2I04k.js",
  "/assets/roeders-4WnFQ8XP.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-gme1qTvz.js",
  "/assets/scaffold-XDqui_8l.js",
  "/assets/sceneOptimize-BHMmi7qf.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-00nez2zo.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-DEy4-alL.js",
  "/assets/sketch2-YKdRpUY9.js",
  "/assets/slotter-B-ptwS5F.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DaHRmtDP.js",
  "/assets/step-BSEIDHP-.js",
  "/assets/stockMesh-yAxCKHu7.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-ELshE41I.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-BNg91Bj6.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-nydEXlNz.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-DIM7JPDV.js",
  "/assets/workshop-BcD1Tu4y.js",
  "/assets/workshopPage-osv_XejY.js"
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
