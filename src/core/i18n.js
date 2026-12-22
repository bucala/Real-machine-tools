// Jazyk (SK / EN / CS / HU / DE), vzhľad a systémové predvoľby.
// Texty sú v kóde ako dvojica L(sk, en). Čeština, maďarčina a nemčina sa dopĺňajú zo slovníkov v ./lang
// (kľúč = odtlačok anglického textu, pozri scripts/i18n.mjs); chýbajúci preklad sa zobrazí po slovensky (CS)
// alebo po anglicky (HU, DE). Slovník sa načíta až pri výbere jazyka.
import React from 'react';

// ---------- jazyk a vzhľad (skin) ----------
const LANGS = ['sk', 'en', 'cs', 'hu', 'de'];
const PREFS = { lang: 'sk', skin: 'green', sound: false, hall: false };
try {
  const s = JSON.parse(localStorage.getItem('rmt-prefs') || '{}');
  if (LANGS.includes(s.lang)) PREFS.lang = s.lang;
  if (['green', 'dark', 'light'].includes(s.skin)) PREFS.skin = s.skin;
  PREFS.hall = s.hall === true; // okolie stroja: hala namiesto jednofarebného pozadia
  // Every new application session starts muted, including previously saved sound=true.
} catch (err) {
  /* bez uložených nastavení */
}
try {
  document.documentElement.dataset.skin = PREFS.skin;
  if (PREFS.hall) document.documentElement.dataset.hall = '1';
  document.documentElement.lang = PREFS.lang;
} catch (err) {
  /* ignorované */
}
// FNV-1a (32 b) anglického textu → kľúč slovníka (rovnaký výpočet je v scripts/i18n.mjs)
function textKey(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
let DICT = null,
  dictLang = '';
const cache = new Map();
// slovník je text „kľúč<TAB>preklad“ po riadkoch (\n v preklade = nový riadok)
const parseDict = (txt) => {
  const d = Object.create(null);
  String(txt)
    .split('\n')
    .forEach((ln) => {
      const t = ln.indexOf('\t');
      if (t > 0) d[ln.slice(0, t)] = ln.slice(t + 1).replace(/\\n/g, '\n');
    });
  return d;
};
const LOADERS = {
  cs: () => import('./lang/cs.js'),
  hu: () => import('./lang/hu.js'),
  de: () => import('./lang/de.js'),
};
async function loadLang(lang) {
  if (!LOADERS[lang]) return;
  if (dictLang === lang) return;
  try {
    const m = await LOADERS[lang]();
    DICT = parseDict(m.default);
    dictLang = lang;
    cache.clear();
  } catch (err) {
    /* bez slovníka – zobrazí sa náhradný jazyk */
  }
}
const L = (sk, en) => {
  const l = PREFS.lang;
  if (l === 'sk') return sk;
  if (l === 'en') return en;
  if (DICT && dictLang === l && typeof en === 'string') {
    let t = cache.get(en);
    if (t === undefined) {
      t = DICT[textKey(en)] ?? null;
      if (cache.size > 4000) cache.clear(); // texty s meniacimi sa číslami – pamäť nerastie donekonečna
      cache.set(en, t);
    }
    if (t !== null) return t;
  }
  // dvojica sa líši len desatinnou čiarkou (čísla, jednotky) → CS / HU / DE píšu čiarku ako SK
  if (typeof sk === 'string' && sk !== en && sk.replace(/(\d),(\d)/g, '$1.$2') === en) return sk;
  return l === 'cs' ? sk : en;
};
const LOCALES = { sk: 'sk-SK', en: 'en-GB', cs: 'cs-CZ', hu: 'hu-HU', de: 'de-DE' };
const LOCALE = () => LOCALES[PREFS.lang] || 'sk-SK';
// text vyhodnotený až pri zobrazení – pre popisy ovládacích prvkov vytvorené raz pri stavbe scény
const LL = (sk, en) => ({ toString: () => L(sk, en) });
const RPM = () => L('ot/min', 'rpm');
// používateľ si v systéme vyžiadal obmedzenie pohybu – bez blikania a zábleskov
const REDUCED_MOTION = (() => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (err) {
    return false;
  }
})();
const PrefsCtx = React.createContext({ prefs: PREFS, setPref: () => {} });

export { L, LL, LOCALE, PREFS, PrefsCtx, REDUCED_MOTION, RPM, loadLang, textKey };
