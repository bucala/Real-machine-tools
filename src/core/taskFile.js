// Vlastné úlohy zadávateľa a výsledky používateľov ako súbory (JSON) – bez servera, funguje offline.
// Vlastná úloha vychádza zo vstavanej úlohy stroja (výkres, polotovar, merané znaky) a mení názov, zadanie,
// tolerancie, časový limit, skúškový režim, povinný postup, upnutie a skrytú poruchu.
// Testované v tests/workshop.test.js.
import { L } from './i18n';
import { parseAct, parseReq } from '../ui/protocol';

export const TASK_TYPE = 'rmt-task',
  RESULT_TYPE = 'rmt-result';

// ---------- kódovanie do odkazu (base64url z UTF-8) ----------
export function toB64Url(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function fromB64Url(str) {
  try {
    const b = atob(String(str).replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(b, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

// ---------- kontrolný súčet (FNV-1a) – odhalí náhodnú úpravu súboru, nie je to digitálny podpis ----------
export function checksum(obj) {
  const s = JSON.stringify(obj);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

// ---------- vlastná úloha ----------
const num = (v) => (Number.isFinite(+v) ? +v : null);
export function validateTask(t) {
  const errs = [];
  if (!t || t.type !== TASK_TYPE)
    errs.push(L('Súbor nie je úloha Real machine tools.', 'The file is not a Real machine tools task.'));
  else {
    if (!t.machine) errs.push(L('Chýba stroj.', 'The machine is missing.'));
    if (!t.base) errs.push(L('Chýba vzorová úloha.', 'The template task is missing.'));
    (t.reqs || []).forEach((r, k) => {
      if (r.lo != null && r.hi != null && !(num(r.lo) <= num(r.hi)))
        errs.push(
          L(
            `Požiadavka ${k + 1}: dolná medza je väčšia ako horná.`,
            `Requirement ${k + 1}: the lower limit exceeds the upper.`,
          ),
        );
    });
    if (t.timeLimit != null && !(num(t.timeLimit) > 0))
      errs.push(L('Časový limit musí byť kladný.', 'The time limit must be positive.'));
  }
  return errs;
}
export function newTask(machine, base) {
  return {
    type: TASK_TYPE,
    v: 1,
    machine,
    base,
    title: '',
    desc: '',
    reqs: [],
    timeLimit: null,
    exam: false,
    plan: false,
    clamp: false,
    fault: null,
    assigner: '',
    created: new Date().toISOString(),
  };
}
const fmtN = (v, d) => L(v.toFixed(d).replace('.', ','), v.toFixed(d));
const decs = (v) => {
  const s = String(+(+v).toFixed(6));
  return s.includes('.') ? Math.min(3, s.split('.')[1].length) : 0;
};
// text predpisu pre nové medze: súmerná tolerancia okolo menovitej hodnoty „nom ±t“, inak rozsah „(lo – hi)“
export function reqText(lo, hi, nom) {
  const d = Math.max(decs(lo), decs(hi), decs(nom ?? 0));
  const n = nom;
  if (n != null && Math.abs(n - lo - (hi - n)) < 1e-9)
    return `${fmtN(n, d)} ±${fmtN(hi - n, Math.max(d, decs(hi - n)))}`;
  return `(${fmtN(lo, d)} – ${fmtN(hi, d)})`;
}
// prepíše požiadavky vzorovej úlohy: reqs = [{ i, use, lo, hi, nom }]
export function customChecks(baseChecks, reqs = []) {
  return baseChecks
    .map((c, i) => {
      const r = reqs.find((x) => x.i === i);
      if (!r) return c;
      if (r.use === false) return null;
      if (r.lo == null || r.hi == null) return c;
      const pr = parseReq(c.label),
        a = parseAct(c.actual);
      const txt = reqText(+r.lo, +r.hi, r.nom != null ? +r.nom : null);
      const label = pr ? c.label.replace(pr.text, txt) : `${c.label} · ${txt}`;
      const ok = a ? a.v >= +r.lo - 1e-9 && a.v <= +r.hi + 1e-9 : c.ok;
      return { ...c, label, ok };
    })
    .filter(Boolean);
}
// úloha pre TaskSection z vlastného zadania a zoznamu vstavaných úloh
export function applyCustom(tasks, custom) {
  const base = tasks.find((t) => t.id === custom.base);
  if (!base) return null;
  return {
    ...base,
    id: `vlastna-${checksum(custom).slice(0, 6)}`,
    custom,
    title: () => custom.title || base.title(),
    desc: () => custom.desc || base.desc(),
    checks: (m) => customChecks(base.checks(m), custom.reqs),
  };
}

// ---------- výsledky ----------
export function buildResult(d) {
  const body = {
    type: RESULT_TYPE,
    v: 1,
    machine: d.machine,
    task: d.task,
    title: d.title,
    user: d.user || '',
    date: d.date || new Date().toISOString(),
    mode: d.mode || 'practice',
    secs: d.secs || 0,
    warns: d.warns || 0,
    pct: Math.round((d.pct || 0) * 10) / 10,
    grade: d.grade || 5,
    checks: (d.checks || []).map((c) => ({ label: c.label, actual: c.actual, ok: !!c.ok })),
    plan: d.plan ?? null,
    diag: d.diag ?? null,
    clamp: d.clamp ?? null,
    gauges: d.gauges ?? null,
  };
  return { ...body, sum: checksum(body) };
}
export function verifyResult(r) {
  if (!r || r.type !== RESULT_TYPE) return false;
  const { sum, ...body } = r;
  return checksum(body) === sum;
}
// prehľad výsledkov (zoradené podľa úlohy a mena) a export CSV
export function summarize(results) {
  return results
    .map((r) => ({ ...r, valid: verifyResult(r) }))
    .sort((a, b) => (a.task + a.user).localeCompare(b.task + b.user));
}
const csvCell = (v) => {
  const s = String(v == null ? '' : v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCSV(rows) {
  const head = [
    L('Používateľ', 'User'),
    L('Stroj', 'Machine'),
    L('Úloha', 'Task'),
    L('Režim', 'Mode'),
    L('Dátum', 'Date'),
    L('Čas (s)', 'Time (s)'),
    L('Varovania', 'Warnings'),
    L('Splnené', 'Met'),
    '%',
    L('Známka', 'Grade'),
    L('Kontrolný súčet', 'Checksum'),
  ];
  const lines = rows.map((r) =>
    [
      r.user,
      r.machine,
      r.title,
      r.mode,
      r.date,
      r.secs,
      r.warns,
      `${r.checks.filter((c) => c.ok).length}/${r.checks.length}`,
      r.pct,
      r.grade,
      r.valid ? 'OK' : L('NESEDÍ', 'MISMATCH'),
    ]
      .map(csvCell)
      .join(';'),
  );
  return `\ufeff${head.join(';')}\n${lines.join('\n')}\n`;
}
