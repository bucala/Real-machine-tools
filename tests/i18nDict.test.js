// Slovníky CS / HU / DE: načítanie, vyhľadanie podľa anglického textu, náhradný jazyk a aktuálnosť kľúčov.
import { afterEach, describe, expect, it } from 'vitest';
import { L, LOCALE, PREFS, loadLang, textKey } from '../src/core/i18n';
import { pairs, readDict } from '../scripts/i18n.mjs';

const ROOT = new URL('..', import.meta.url).pathname;

describe('slovníky jazykov', () => {
  afterEach(() => {
    PREFS.lang = 'sk';
  });
  it('preklad podľa anglického textu, náhrada CS → SK a HU / DE → EN', async () => {
    for (const [lang, exp] of [
      ['de', 'Schließen'],
      ['hu', 'Bezárás'],
      ['cs', 'Zavřít'],
    ]) {
      await loadLang(lang);
      PREFS.lang = lang;
      expect(L('Zavrieť', 'Close')).toBe(exp);
      expect(L('Text mimo slovníka', 'Text outside the dictionary')).toBe(
        lang === 'cs' ? 'Text mimo slovníka' : 'Text outside the dictionary',
      );
    }
    expect(LOCALE()).toBe('cs-CZ');
    PREFS.lang = 'de';
    expect(L('Ø 12,5 mm', 'Ø 12.5 mm')).toBe('Ø 12,5 mm'); // desatinná čiarka ako v SK
    PREFS.lang = 'en';
    expect(L('Zavrieť', 'Close')).toBe('Close');
  });
  it('kľúč je rovnaký v aplikácii aj v skripte a slovníky nemajú zastarané ani prázdne kľúče', () => {
    const keys = new Set(
      ['src/App.jsx', 'src/ui/common.jsx', 'src/ui/workshop.jsx'].flatMap((f) =>
        pairs(`${ROOT}${f}`).map((p) => p.key),
      ),
    );
    expect(textKey('Close')).toBe(pairs(`${ROOT}src/ui/common.jsx`).find((p) => p.en === 'Close').key);
    for (const lang of ['cs', 'hu', 'de']) {
      const d = readDict(lang);
      expect(d.size).toBeGreaterThan(800);
      for (const [k, v] of d) expect(v.trim(), `${lang} ${k}`).not.toBe('');
      // všetky texty menu a panelov dielne sú preložené
      for (const k of keys) expect(d.has(k), `${lang} chýba ${k}`).toBe(true);
    }
  });
});
