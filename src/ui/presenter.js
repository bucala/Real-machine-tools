// Prezentačné okno pre projektor alebo druhý monitor: živý obraz 3D scény (canvas.captureStream) a veľké
// údaje – stroj, úloha, odčítanie DRO a posledné hlásenie. Funguje offline v tom istom prehliadači; okno sa
// po prepnutí stroja samo napojí na novú scénu. Laserové ukazovátko = kurzor myši v okne prezentácie.
import { L, PREFS } from '../core/i18n';

let win = null,
  timer = 0;
const stage = () => globalThis.__rmtStage || null;
const txt = (sel) => {
  const e = document.querySelector(sel);
  return e ? e.textContent.trim() : '';
};
let initFn = () => true;
function sync() {
  if (!win || win.closed) {
    clearInterval(timer);
    win = null;
    return;
  }
  if (!initFn()) return; // stránka sa ešte načítava
  const d = win.document,
    st = stage();
  const v = d.getElementById('v');
  if (st && v && v.dataset.src !== String(st.dom.dataset.rmtId || '')) {
    if (!st.dom.dataset.rmtId) st.dom.dataset.rmtId = String(Math.random()).slice(2);
    try {
      v.srcObject = st.dom.captureStream(30);
      v.dataset.src = st.dom.dataset.rmtId;
      v.play().catch(() => {});
    } catch {
      /* captureStream nie je k dispozícii */
    }
  }
  d.getElementById('t').textContent = txt('h1.app-title') || 'Real machine tools';
  const sel = document.querySelector('select[id^="task-"]');
  d.getElementById('task').textContent =
    sel && sel.value ? `${L('Úloha', 'Exercise')}: ${sel.options[sel.selectedIndex].text}` : '';
  const dro = Array.from(document.querySelectorAll('.dro-row'))
    .slice(0, 6)
    .map((r) => `<div><span>${esc(r.firstChild?.textContent)}</span><b>${esc(r.lastChild?.textContent)}</b></div>`)
    .join('');
  d.getElementById('dro').innerHTML = dro;
  const msg = document.querySelector('aside .msg');
  d.getElementById('msg').textContent = msg ? msg.textContent.trim() : '';
}
const esc = (s) =>
  String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
export function openPresenter() {
  if (win && !win.closed) {
    win.focus();
    return true;
  }
  win = window.open('/presenter.html', 'rmt-presenter', 'width=1280,height=760');
  if (!win) return false;
  // obsluha z hlavného okna (stránka prezentácie nemá vlastný skript – CSP script-src 'self' bez inline)
  const init = () => {
    if (!win || win.closed || !win.document.getElementById('dot')) return false;
    const d = win.document,
      dot = d.getElementById('dot');
    if (dot.dataset.ready) return true;
    dot.dataset.ready = '1';
    d.documentElement.lang = PREFS.lang;
    d.title = `${L('Prezentácia', 'Presentation')} · Real machine tools`;
    d.getElementById('hint').textContent = L(
      'Klik = celá obrazovka · myš = laserové ukazovátko · stroj sa ovláda v hlavnom okne',
      'Click = full screen · mouse = laser pointer · control the machine in the main window',
    );
    win.addEventListener('mousemove', (e) => {
      dot.classList.add('on');
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
    });
    d.addEventListener('mouseleave', () => dot.classList.remove('on'));
    win.addEventListener('click', () => {
      if (!d.fullscreenElement) d.documentElement.requestFullscreen().catch(() => {});
    });
    return true;
  };
  initFn = init;
  clearInterval(timer);
  timer = setInterval(sync, 400);
  setTimeout(sync, 50);
  return true;
}
