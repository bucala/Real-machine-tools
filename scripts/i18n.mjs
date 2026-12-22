// Správa slovníkov CS / HU / DE (src/core/lang/*.js).
//   node scripts/i18n.mjs                 prehľad: koľko textov rozhrania je preložených, zastarané kľúče
//   node scripts/i18n.mjs todo de         chýbajúce preklady v rozsahu SCOPE („kľúč<TAB>EN<TAB>SK“)
//   node scripts/i18n.mjs merge de x.tsv  doplní / prepíše preklady zo súboru „kľúč<TAB>preklad“
//   node scripts/i18n.mjs prune de        odstráni kľúče, ktorých anglický text už v kóde nie je
// Kľúč = FNV-1a anglického textu (rovnaký výpočet ako textKey v src/core/i18n.js).
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import * as espree from 'espree';
import { KEYS } from 'eslint-visitor-keys';

const ROOT = new URL('..', import.meta.url).pathname;
const LANGS = { cs: 'Čeština', hu: 'Magyar', de: 'Deutsch' };
// rozhranie aplikácie a spoločné funkcie (menu, panely, dielňa, CAM, linka, prezentácia); texty jednotlivých
// strojov mimo tohto zoznamu sa zobrazia v náhradnom jazyku (CS → SK, HU / DE → EN)
const SCOPE = [
  'src/App.jsx',
  'src/core/i18n.js',
  'src/core/process.js',
  'src/core/faults.js',
  'src/core/techPlan.js',
  'src/core/gauges.js',
  'src/core/maintenance.js',
  'src/core/taskFile.js',
  'src/core/cam.js',
  'src/core/menuFilter.js',
  'src/ui/common.jsx',
  'src/ui/runPanel.jsx',
  'src/ui/sceneShare.jsx',
  'src/ui/xrOverlay.js',
  'src/ui/tools.jsx',
  'src/ui/workshop.jsx',
  'src/ui/workshopPage.jsx',
  'src/ui/camPanel.jsx',
  'src/ui/perfOverlay.jsx',
  'src/ui/presenter.js',
  'src/ui/guide.jsx',
  'src/ui/sectionInfo.jsx',
  'src/ui/machineDownload.jsx',
  'src/ui/menuGrid.jsx',
  'src/ui/workResume.jsx',
  'src/ui/crashDemo.jsx',
  'src/ui/pc/caught.jsx',
  'src/ui/pc/gameWindow.jsx',
  'src/ui/pc/inspectApp.jsx',
  'src/ui/pc/prismoPc.jsx',
  'src/ui/pc/protocols.js',
  'src/ui/pc/protocolView.jsx',
];

export function textKey(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
const lit = (x) =>
  x && x.type === 'Literal' && typeof x.value === 'string'
    ? x.value
    : x && x.type === 'TemplateLiteral' && x.expressions.length === 0
      ? x.quasis[0].value.cooked
      : null;
// dvojice L / LL (sk, en) s pevným textom v súbore
export function pairs(file) {
  const src = readFileSync(file, 'utf8');
  const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } });
  const out = [];
  const visit = (n) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && ['L', 'LL'].includes(n.callee.name) && n.arguments.length >= 2) {
      const sk = lit(n.arguments[0]),
        en = lit(n.arguments[1]);
      if (sk != null && en != null && sk !== en) out.push({ sk, en, key: textKey(en) });
    }
    for (const k of KEYS[n.type] || []) {
      const v = n[k];
      if (Array.isArray(v)) v.forEach(visit);
      else if (v) visit(v);
    }
  };
  visit(ast);
  return out;
}
const allSources = () => {
  const files = [];
  (function walk(d) {
    for (const f of readdirSync(d)) {
      const p = `${d}/${f}`;
      if (statSync(p).isDirectory()) {
        if (f !== 'lang' && f !== 'assets') walk(p);
      } else if (/\.(jsx?|mjs)$/.test(f)) files.push(p);
    }
  })(`${ROOT}src`);
  return files;
};
const dictPath = (lang) => `${ROOT}src/core/lang/${lang}.js`;
export function readDict(lang) {
  let src = '';
  try {
    src = readFileSync(dictPath(lang), 'utf8');
  } catch {
    return new Map();
  }
  const m = src.match(/export default `([\s\S]*)`;/);
  const body = m
    ? m[1]
        .replace(/\\`/g, '`')
        .replace(/\\\$\{/g, '${')
        .replace(/\\t/g, '\t')
    : '';
  const d = new Map();
  body.split('\n').forEach((ln) => {
    const t = ln.indexOf('\t');
    if (t > 0) d.set(ln.slice(0, t), ln.slice(t + 1).replace(/\\\\/g, '\\'));
  });
  return d;
}
function writeDict(lang, d) {
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\n/g, '\\\\n');
  const lines = [...d.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}\\t${esc(v)}`);
  writeFileSync(
    dictPath(lang),
    `// ${LANGS[lang]} – preklad textov rozhrania. Riadok = kľúč (odtlačok anglického textu) TAB preklad.\n` +
      `// Generuje a dopĺňa scripts/i18n.mjs (todo / merge / prune) – ručne upravuj len preklady.\n` +
      `export default \`\n${lines.join('\n')}\n\`;\n`,
  );
}

const [cmd, lang, file] = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  const scope = new Map();
  SCOPE.forEach((f) => pairs(`${ROOT}${f}`).forEach((p) => scope.set(p.key, p)));
  if (cmd === 'todo') {
    const d = readDict(lang);
    for (const [k, p] of scope)
      if (!d.has(k)) process.stdout.write(`${k}\t${p.en.replace(/\n/g, '\\n')}\t${p.sk.replace(/\n/g, '\\n')}\n`);
  } else if (cmd === 'merge') {
    const d = readDict(lang);
    let n = 0;
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((ln) => {
        const t = ln.indexOf('\t');
        if (t > 0) {
          d.set(
            ln.slice(0, t).trim(),
            ln
              .slice(t + 1)
              .replace(/\\n/g, '\n')
              .trimEnd(),
          );
          n++;
        }
      });
    writeDict(lang, d);
    console.log(`${lang}: ${n} prekladov doplnených, spolu ${d.size}`);
  } else if (cmd === 'prune') {
    const all = new Set(allSources().flatMap((f) => pairs(f).map((p) => p.key)));
    const d = readDict(lang);
    for (const k of [...d.keys()]) if (!all.has(k)) d.delete(k);
    writeDict(lang, d);
    console.log(`${lang}: ${d.size} kľúčov`);
  } else {
    const all = new Set(allSources().flatMap((f) => pairs(f).map((p) => p.key)));
    for (const l of Object.keys(LANGS)) {
      const d = readDict(l);
      const done = [...scope.keys()].filter((k) => d.has(k)).length;
      const stale = [...d.keys()].filter((k) => !all.has(k)).length;
      console.log(
        `${l}: rozhranie ${done} / ${scope.size} (${Math.round((done / scope.size) * 100)} %), spolu ${d.size} prekladov, celá aplikácia ${all.size} textov, zastarané ${stale}`,
      );
    }
  }
}
