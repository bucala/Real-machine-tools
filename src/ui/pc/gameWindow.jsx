import { useEffect, useRef, useState } from 'react';
import { L } from '../../core/i18n';
import { GH, GW, createGame, drawHud } from './game';
import { gameLocked, playerMoved } from './gameLock';

const KEYS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'sl',
  KeyD: 'sr',
  Space: 'fire',
  ControlLeft: 'fire',
};

function Play({ onCrash }) {
  const cvRef = useRef(null),
    game = useRef(null);
  const [dead, setDead] = useState(false);
  const down = (k, on) => game.current?.press(k, on);
  useEffect(() => {
    const G = (game.current = createGame()),
      cv = cvRef.current,
      g = cv.getContext('2d'),
      img = g.createImageData(GW, GH);
    let raf,
      alive = true,
      crashed = false,
      last = performance.now();
    cv.focus({ preventScroll: true });
    const key = (on) => (e) => {
      const k = KEYS[e.code];
      if (!k || !alive || crashed) return;
      e.preventDefault();
      if (!e.repeat) G.press(k, on);
    };
    const kd = key(true),
      ku = key(false);
    window.addEventListener('keydown', kd, true);
    window.addEventListener('keyup', ku, true);
    const labels = { ammo: L('NÁBOJE', 'AMMO'), health: L('ZDRAVIE', 'HEALTH'), left: L('PRÍŠERY', 'MONSTERS') };
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (crashed) return;
      if (G.step(dt))
        playerMoved(() => {
          // obraz zamrzne a rozpadne sa; okno zavrie rodič
          crashed = true;
          if (!alive) return;
          for (let i = 0; i < 26; i++) {
            const y = Math.floor(Math.random() * GH),
              h = 2 + Math.floor(Math.random() * 10);
            g.drawImage(cv, 0, y, GW, h, Math.floor((Math.random() - 0.5) * 90), y, GW, h);
          }
          setDead(true);
          onCrash();
        });
      G.render(img.data);
      g.putImageData(img, 0, 0);
      drawHud(g, G.S, labels);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', kd, true);
      window.removeEventListener('keyup', ku, true);
    };
  }, []);
  const pad = (k, label, name) => (
    <button
      type="button"
      aria-label={name}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        down(k, true);
      }}
      onPointerUp={() => down(k, false)}
      onPointerCancel={() => down(k, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
  return (
    <div className={`pc-game-play ${dead ? 'dead' : ''}`}>
      <canvas ref={cvRef} width={GW} height={GH} tabIndex={0} aria-label={L('Obraz hry', 'Game view')} />
      <div className="pc-game-pad">
        <span>
          {pad('left', '⟲', L('Otočiť doľava', 'Turn left'))}
          {pad('up', '▲', L('Dopredu', 'Forward'))}
          {pad('right', '⟳', L('Otočiť doprava', 'Turn right'))}
          {pad('down', '▼', L('Dozadu', 'Back'))}
        </span>
        <span>{pad('fire', '✦', L('Strieľať', 'Fire'))}</span>
      </div>
    </div>
  );
}

// okno hry: úvodné menu → hra → pád
export function GameWindow({ onClose, onCrash }) {
  const [mode, setMode] = useState('menu');
  const first = useRef(null);
  useEffect(() => {
    if (mode === 'menu') first.current?.focus({ preventScroll: true });
  }, [mode]);
  const move = (e) => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const b = [...e.currentTarget.querySelectorAll('button')],
      i = b.indexOf(document.activeElement);
    b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length]?.focus();
  };
  if (mode === 'play' && !gameLocked()) return <Play onCrash={onCrash} />;
  if (mode === 'play') return <div className="pc-game-play dead" />;
  return (
    <div className="pc-game-menu">
      <b className="pc-game-logo" aria-label="DOOM">
        DOOM
      </b>
      {mode === 'menu' ? (
        <div className="pc-game-items" role="menu" tabIndex={-1} onKeyDown={move}>
          <button ref={first} type="button" role="menuitem" onClick={() => setMode('play')}>
            {L('Nová hra', 'New game')}
          </button>
          <button type="button" role="menuitem" onClick={() => setMode('help')}>
            {L('Ovládanie', 'Controls')}
          </button>
          <button type="button" role="menuitem" onClick={onClose}>
            {L('Koniec', 'Quit')}
          </button>
        </div>
      ) : (
        <div className="pc-game-items">
          <p>{L('Šípky alebo W A S D – pohyb, medzerník – streľba', 'Arrow keys or W A S D – move, space – fire')}</p>
          <button type="button" onClick={() => setMode('menu')}>
            {L('Späť', 'Back')}
          </button>
        </div>
      )}
    </div>
  );
}
