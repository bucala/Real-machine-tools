// Náhľady strojov do menu: otvorí každý stroj zo zostaveného public/, schová rozhranie a uloží obraz 3D scény
// do src/assets/previews/<id>.webp. Základné stroje sú v zelenom prostredí, moderné v čiernom.
// Spustenie po zmene modelu:  npm run build && npm run previews [-- id …] && npm run build
// Snímky do dokumentácie (docs/img/machines, vrátane oboch menu):  npm run previews -- --docs [id …]
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const ROOT = new URL('../public/', import.meta.url).pathname;
const DOCS = process.argv.includes('--docs');
const OUT = new URL(DOCS ? '../docs/img/machines/' : '../src/assets/previews/', import.meta.url).pathname;
const [W, H, EXT, MIME, QUALITY] = DOCS
  ? [960, 675, 'jpg', 'image/jpeg', 0.86]
  : [640, 360, 'webp', 'image/webp', 0.82];
const PARALLEL = 3;
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};
// stroje, ktorých úvodný pohľad je detail pracoviska: číslo pohľadu z panela, ktorý ukáže celok
const VIEW = { zvaranie: 2, mag: 2 };
const ALL = [
  ...readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8').matchAll(
    /\{\s*id:\s*'([a-z]+)',\s*(hidden: true)?/g,
  ),
]
  .filter((m) => !m[2])
  .map((m) => m[1]);
const MENUS = { menu: '', 'menu-moderne': 'moderne' }; // len do dokumentácie
const args = process.argv.slice(2).filter((a) => a !== '--docs');
const ids = args.length ? args : DOCS ? [...Object.keys(MENUS), ...ALL] : ALL;

const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(ROOT, p));
  try {
    if (!file.startsWith(ROOT)) throw new Error('mimo koreňa');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/?hq&debug`;
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const queue = [...ids];
let failed = 0;
async function menuShot(id) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1080 },
    deviceScaleFactor: 2,
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  await page.goto(`${base}#${MENUS[id]}`);
  await page.waitForSelector('.menu-tools');
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: join(OUT, `${id}.jpg`), type: 'jpeg', quality: 82 });
  console.log(id);
  await ctx.close();
}
async function shot(id) {
  const ctx = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 2,
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  try {
    await page.goto(`${base}#${id}`);
    await page.addStyleTag({
      content: `.scene-wrap { position: fixed !important; inset: 0; height: auto !important; z-index: 99; }
        .scene-wrap > :not(:first-child) { display: none !important; }`,
    });
    await page.waitForSelector('.scene-wrap canvas', { timeout: 30000 });
    if (id in VIEW)
      await page.evaluate((i) => document.querySelectorAll('.machine-app [data-key="view"]')[i]?.click(), VIEW[id]);
    await page.waitForTimeout(4000);
    // kamera zachová smer úvodného pohľadu, ale odstúpi tak, aby sa celý stroj zmestil do obrazu
    const image = await page.evaluate(
      async ([w, h, mime, quality]) => {
        const { camera, scene, renderer, renderNow } = globalThis.__rmtStage,
          base = window.__stage.bounds;
        // celý stroj vrátane častí vysoko nad podlahou (base je len pôdorys pre kontaktný tieň)
        const all = base.clone(),
          lim = base.min.distanceTo(base.max) * 1.5;
        scene.traverseVisible((o) => {
          if (!o.isMesh || o.isInstancedMesh || !o.castShadow || o.userData.stageFloor || o.userData.mergedInto) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
          if (!b.isEmpty() && b.min.distanceTo(b.max) < lim) all.union(b);
        });
        const { min, max } = all;
        const mid = min.clone().add(max).multiplyScalar(0.5),
          dir = camera.getWorldDirection(mid.clone()).negate();
        const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
          min.clone().set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z),
        );
        const box = () => {
          camera.updateMatrixWorld();
          const p = corners.map((c) => c.clone().project(camera)),
            xs = p.map((c) => c.x),
            ys = p.map((c) => c.y);
          return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        };
        let dist = max.distanceTo(min) * 3;
        const at = mid.clone();
        for (let i = 0; i < 12; i++) {
          camera.position.copy(at).addScaledVector(dir, dist);
          camera.lookAt(at);
          const [x0, x1, y0, y1] = box(),
            half = Math.tan(((camera.fov / 2) * Math.PI) / 180) * dist;
          const e = camera.matrixWorld.elements;
          const sx = ((x0 + x1) / 2) * half * camera.aspect,
            sy = ((y0 + y1) / 2) * half;
          at.x += e[0] * sx + e[4] * sy;
          at.y += e[1] * sx + e[5] * sy;
          at.z += e[2] * sx + e[6] * sy;
          dist *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) / 0.9;
        }
        camera.position.copy(at).addScaledVector(dir, dist);
        camera.lookAt(at);
        scene.updateMatrixWorld();
        renderNow();
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(renderer.domElement, 0, 0, c.width, c.height);
        return c.toDataURL(mime, quality).split(',')[1];
      },
      [W, H, MIME, QUALITY],
    );
    const buf = Buffer.from(image, 'base64');
    await writeFile(join(OUT, `${id}.${EXT}`), buf);
    console.log(id, `${Math.round(buf.length / 1024)} kB`);
  } catch (err) {
    failed++;
    console.error(id, err.message);
  } finally {
    await ctx.close();
  }
}
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (queue.length) {
      const id = queue.shift();
      await (id in MENUS ? menuShot(id) : shot(id));
    }
  }),
);
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
