// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-7d1bf4220027';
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
  "/assets/index-Dbr3Zask.js",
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
  "/assets/CncCore-CPeuFIDJ.js",
  "/assets/agie-BmC8SLOS.js",
  "/assets/amada-CJW-0LJa.js",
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
  "/assets/bbj-CuwYpgq9.js",
  "/assets/bbt-MbAtJCze.js",
  "/assets/bender-BO07dWl8.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-C83uYrRW.js",
  "/assets/buchar-CKzlh1xK.js",
  "/assets/bystronic-CmaDoI1a.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/core3d-psFkBlhJ.js",
  "/assets/cylgrind-DPaVkH8Z.js",
  "/assets/detail-fdeB65BG.js",
  "/assets/drill-Dx5eMgML.js",
  "/assets/fgu-D54AOyJh.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-Dt4xJ9jc.js",
  "/assets/folder-BSehhSSK.js",
  "/assets/grinder-DzzMmixZ.js",
  "/assets/guides-GpO-2qyG.js",
  "/assets/hermle-V-4uxq7q.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-BKb668o5.js",
  "/assets/horiz-DNGOv9Ld.js",
  "/assets/hov-CD7HVpUB.js",
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-Dbr3Zask.js",
  "/assets/integrex-B7IHFaD-.js",
  "/assets/karusel-CC1VVCG1.js",
  "/assets/lathe-T6V3jSZE.js",
  "/assets/machineExport-C1-j0QHO.js",
  "/assets/machineExport.worker-Csk2pWCh.js",
  "/assets/machineWorkInspect-3DIaZwXX.js",
  "/assets/mill-Civ9lxKI.js",
  "/assets/modelKit-0PzPGDrC.js",
  "/assets/modernTasks-DR9JFlRL.js",
  "/assets/oscar-BU9iG1oi.js",
  "/assets/pasovka-CpwDqZCC.js",
  "/assets/plate-BBh3UXvJ.js",
  "/assets/precisionDetail-BvMu3ne4.js",
  "/assets/press-DFZwTPJo.js",
  "/assets/prismo-Dfdr6z8R.js",
  "/assets/profiles-DFx496Hr.js",
  "/assets/radial-exsBl1ux.js",
  "/assets/roeders-CGamejkn.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-B82nJl-j.js",
  "/assets/scaffold-B-ojiZuY.js",
  "/assets/sceneOptimize-CwH5F_5z.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-C5mGNYM2.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-4mB-DbgK.js",
  "/assets/sketch2-C10HXAjf.js",
  "/assets/slotter-CZ-fNb0c.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DoEKfNeV.js",
  "/assets/step-BjCyDv2o.js",
  "/assets/stockMesh-CdCKKKV0.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-CgtuInCx.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-C6u2ucvB.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-DeZ_Hcj8.js",
  "/assets/workAreaFeed-BFrQHoDT.js",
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
