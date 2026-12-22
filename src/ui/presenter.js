// Prezentačné okno pre projektor alebo druhý monitor: živý obraz 3D scény (canvas.captureStream) a veľké
// údaje – stroj, úloha, odčítanie DRO a posledné hlásenie. Funguje offline v tom istom prehliadači; okno sa
// po prepnutí stroja samo napojí na novú scénu. Laserové ukazovátko = kurzor myši v okne prezentácie.
import { L, PREFS } from '../core/i18n';
import { escHtml as esc } from '../core/format';

let win = null,
  timer = 0;
const stage = () => globalThis.__rmtStage || null;
const txt = (sel) => {
  const e = document.querySelector(sel);
  return e ? e.textContent.trim() : '';
};
// údaje z panela stroja pre prezentáciu (okno aj režim v aplikácii)
export function readPanel() {
  const sel = document.querySelector('select[id^="task-"]');
  return {
    title: txt('h1.app-title') || 'Real machine tools',
    task: sel && sel.value ? `${L('Úloha', 'Exercise')}: ${sel.options[sel.selectedIndex].text}` : '',
    dro: Array.from(document.querySelectorAll('.dro-row'))
      .slice(0, 6)
      .map((r) => [r.firstChild?.textContent || '', r.lastChild?.textContent || '']),
    msg: txt('aside .msg'),
  };
}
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
  // bez obrazu (hlavné okno je zakryté alebo uspané) povie, čo treba urobiť
  d.getElementById('wait').hidden = !!v && v.readyState >= 2 && v.videoWidth > 0;
  const p = readPanel();
  d.getElementById('t').textContent = p.title;
  d.getElementById('task').textContent = p.task;
  d.getElementById('dro').innerHTML = p.dro
    .map(([k, x]) => `<div><span>${esc(k)}</span><b>${esc(x)}</b></div>`)
    .join('');
  d.getElementById('msg').textContent = p.msg;
}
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
    d.getElementById('wait').textContent = L(
      'Čakám na obraz stroja. Hlavné okno s aplikáciou nechaj otvorené a viditeľné – neminimalizuj ho ani neprekry iným oknom.',
      'Waiting for the machine picture. Keep the main application window open and visible – do not minimise or cover it.',
    );
    const hint = d.getElementById('hint');
    hint.textContent = L(
      'Presuň toto okno na projektor a klikni – zobrazí sa na celú obrazovku. Pohybom myši ukazuješ červeným bodom. Stroj ovládaj v hlavnom okne.',
      'Move this window to the projector and click for full screen. Move the mouse to point with the red dot. Control the machine in the main window.',
    );
    win.setTimeout(() => hint.classList.add('off'), 12000);
    win.addEventListener('pointermove', (e) => {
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
