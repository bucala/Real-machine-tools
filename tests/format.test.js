import { afterEach, describe, expect, it } from 'vitest';
import { PREFS, loadLang } from '../src/core/i18n';
import { dec, escHtml, mmss } from '../src/core/format';

describe('spoločné formátovanie', () => {
  afterEach(() => {
    PREFS.lang = 'sk';
  });
  it('desatinná čiarka podľa jazyka', async () => {
    PREFS.lang = 'sk';
    expect(dec(1.25, 2)).toBe('1,25');
    expect(dec(3)).toBe('3,0');
    expect(dec('2.5', 1)).toBe('2,5');
    PREFS.lang = 'en';
    expect(dec(1.25, 2)).toBe('1.25');
    for (const lang of ['cs', 'hu', 'de']) {
      await loadLang(lang);
      PREFS.lang = lang;
      expect(dec(0.5, 3)).toBe('0,500');
    }
  });
  it('čas m:ss', () => {
    expect(mmss(0)).toBe('0:00');
    expect(mmss(65)).toBe('1:05');
    expect(mmss(125.7)).toBe('2:05');
  });
  it('text do HTML', () => {
    expect(escHtml('<b class="x">A & B</b>')).toBe('&lt;b class=&quot;x&quot;&gt;A &amp; B&lt;/b&gt;');
    expect(escHtml(null)).toBe('');
    expect(escHtml(0)).toBe('0');
  });
});
