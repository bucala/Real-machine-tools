// Spoločné formátovanie textu: desatinné čísla podľa jazyka, čas mm:ss a bezpečný text do HTML protokolov.
import { L } from './i18n';

// číslo s d desatinnými miestami – SK/CS/HU/DE s desatinnou čiarkou, EN s bodkou
export const dec = (v, d = 1) => {
  const s = Number(v).toFixed(d);
  return L(s.replace('.', ','), s);
};
// sekundy → m:ss
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// text vložený do HTML (protokoly, osvedčenia, okno prezentácie)
export const escHtml = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
