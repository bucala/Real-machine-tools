// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-9a43829617d4';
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
  "/assets/core3d-CaHKhsRD.js",
  "/assets/index-BFS6cNyn.js",
  "/assets/index-CuJr08dP.css",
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
  "/assets/CncCore-CCJYMP0I.js",
  "/assets/agie-Bfs0m48-.js",
  "/assets/amada-ClIiZpe1.js",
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
  "/assets/bbj-C7HYO7-e.js",
  "/assets/bbt-Cpbr1wNv.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-SnBpd3zR.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-COxR_1yw.js",
  "/assets/buchar-CXf9kqCP.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/bystronic-ouByVB6i.js",
  "/assets/canvasTex-BAEaisHs.js",
  "/assets/cladding-Cd0CeljE.js",
  "/assets/core3d-CaHKhsRD.js",
  "/assets/cs-Bp16EN7a.js",
  "/assets/cylgrind-C5x3wjc7.js",
  "/assets/de-BDwBwhk9.js",
  "/assets/detail-DVxbMMqZ.js",
  "/assets/drill-CTGxh9PR.js",
  "/assets/drilledPlate-R7VXXYgH.js",
  "/assets/fgu-BYCJrt6B.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-DYTZYcul.js",
  "/assets/folder-CwDkSZ4S.js",
  "/assets/grinder-DzvxspHA.js",
  "/assets/guides-B39V-0iC.js",
  "/assets/hermle-Dwz7r90I.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-DZ84bkxK.js",
  "/assets/horiz-DmsuaMjH.js",
  "/assets/hov-Dc84TOCb.js",
  "/assets/hu-BuTytbJJ.js",
  "/assets/index-BFS6cNyn.js",
  "/assets/index-CuJr08dP.css",
  "/assets/integrex-DlEvpDEA.js",
  "/assets/karusel-B0JUjInf.js",
  "/assets/lathe-B92JnsuX.js",
  "/assets/machineExport-r9hUeMRz.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-Hi5CiL2I.js",
  "/assets/mill-CBemK8lE.js",
  "/assets/modelKit-DqBITQS0.js",
  "/assets/modernTasks-D557udav.js",
  "/assets/oscar-CgNDZ48L.js",
  "/assets/pasovka-Dyr8kMOj.js",
  "/assets/plate-DzKtyIQL.js",
  "/assets/press-DebwAwML.js",
  "/assets/prismo-Cx7UPgIr.js",
  "/assets/prismo-lWymkI9P.css",
  "/assets/profiles-wqq97B5c.js",
  "/assets/radial-BWlk3BSL.js",
  "/assets/roeders-1GULWPtm.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/runPanel-Dp6sKubH.js",
  "/assets/saw-DjgEsdmb.js",
  "/assets/scaffold-CWTPNweG.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-k0xVPSb5.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-C_ky17DB.js",
  "/assets/sketch2-N33GXpli.js",
  "/assets/slotter-DgJnFSbA.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DfDCd9U_.js",
  "/assets/step-33FrVNxm.js",
  "/assets/stockMesh-DIy2jEUM.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-CJlIc11O.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-CJV1PjPv.js",
  "/assets/turned-fmOJ5zjo.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-D3z6R_hp.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-CXdfn6Lw.js",
  "/assets/workshop-uTrCwwjS.js",
  "/assets/workshopPage-BxOIFiJB.js",
  "/assets/xr-Cb9bJx1S.js"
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
