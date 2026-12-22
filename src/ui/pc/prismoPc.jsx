import { useEffect, useRef, useState } from 'react';
import { downloadText } from '../../core/download';
import { L, LOCALE } from '../../core/i18n';
import { useTouchScreen } from '../touchScreen';
import { gameLocked } from './gameLock';
import { GameWindow } from './gameWindow';
import { InspectApp } from './inspectApp';
import { ProtocolView } from './protocolView';
import { protocolHtml, samples } from './protocols';
import './pc.css';

export const BOOT_MS = 5000;

// ---------- ikony (vlastné kresby) ----------
const ICON = {
  pc: (
    <>
      <rect x="4" y="7" width="40" height="27" rx="2.5" fill="#33465c" />
      <rect x="7" y="10" width="34" height="21" fill="#6cc3f5" />
      <path d="M7 31 41 10v21Z" fill="#3d9ade" />
      <path d="M19 34h10l2 6H17Z" fill="#8b99a8" />
      <rect x="13" y="40" width="22" height="3" rx="1.5" fill="#c4ced8" />
    </>
  ),
  bin: (
    <>
      <path d="M11 14h26l-3 29H14Z" fill="#dfeaf2" opacity=".92" />
      <path d="M11 14h26l-.6 5H11.6Z" fill="#a9bccb" />
      <path d="M17 21l1.4 18M24 21v18M31 21l-1.4 18" stroke="#8ba2b3" strokeWidth="2" fill="none" />
      <path d="M19 14l2-6 8 2-2 6Z" fill="#fff" />
    </>
  ),
  inspect: (
    <>
      <rect x="4" y="4" width="40" height="40" rx="7" fill="#12309a" />
      <path d="M8 33h32v5H8Z" fill="#6f86d8" />
      <path d="M21 9h6v11l-1.5 3h-3L21 20Z" fill="#fff" />
      <path d="M24 23v6" stroke="#fff" strokeWidth="1.6" />
      <circle cx="24" cy="30.5" r="2.5" fill="#ff4a4a" />
      <path d="M11 13h6M11 18h4M31 13h6M33 18h4" stroke="#8fa6f0" strokeWidth="2" />
    </>
  ),
  folder: (
    <>
      <path d="M4 12q0-3 3-3h11l4 5h19q3 0 3 3v20q0 3-3 3H7q-3 0-3-3Z" fill="#e0a52c" />
      <path d="M4 19h40v18q0 3-3 3H7q-3 0-3-3Z" fill="#ffd05c" />
    </>
  ),
  lock: (
    <>
      <path d="M4 12q0-3 3-3h11l4 5h19q3 0 3 3v20q0 3-3 3H7q-3 0-3-3Z" fill="#e0a52c" />
      <path d="M4 19h40v18q0 3-3 3H7q-3 0-3-3Z" fill="#ffd05c" />
      <path d="M31 28v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#3a4450" strokeWidth="2.4" />
      <rect x="28" y="28" width="14" height="12" rx="2" fill="#4c5a69" />
      <circle cx="35" cy="33.5" r="1.8" fill="#ffd05c" />
    </>
  ),
  game: (
    <>
      <rect x="4" y="4" width="40" height="40" rx="6" fill="#2a0b08" />
      <path d="M8 34 14 14l6 9 4-13 4 13 6-9 6 20Z" fill="#c8351b" />
      <path d="M13 36l4-11 5 6 2-8 2 8 5-6 4 11Z" fill="#ffb02e" />
      <circle cx="19" cy="33" r="2" fill="#2a0b08" />
      <circle cx="29" cy="33" r="2" fill="#2a0b08" />
    </>
  ),
  file: (
    <>
      <path d="M10 4h20l9 9v31H10Z" fill="#fff" stroke="#9aa7b4" />
      <path d="M30 4v9h9Z" fill="#cfd8e0" />
      <rect x="10" y="26" width="29" height="10" fill="#c5302c" />
      <path d="M15 17h14M15 21h18" stroke="#9aa7b4" strokeWidth="1.6" />
    </>
  ),
  disk: (
    <>
      <rect x="5" y="16" width="38" height="17" rx="3" fill="#aeb9c4" />
      <rect x="5" y="24" width="38" height="9" rx="3" fill="#6d7a88" />
      <circle cx="37" cy="28.5" r="1.8" fill="#6df08c" />
    </>
  ),
};
export const PcIcon = ({ name }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    {ICON[name]}
  </svg>
);

function BootLogo() {
  return (
    <svg className="pc-boot-logo" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 14 56 8v48L8 50Z" fill="#3aa0f0" />
      <path d="M31 9.5v45M8 32h48" stroke="#05080c" strokeWidth="3.4" />
    </svg>
  );
}

const Clock = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="pc-clock">
      {now.toLocaleTimeString(LOCALE(), { hour: '2-digit', minute: '2-digit' })}
      <br />
      {now.toLocaleDateString(LOCALE())}
    </span>
  );
};

function ThisPc({ tele, ui, open }) {
  return (
    <div className="pc-pad">
      <div className="pc-drives">
        <div>
          <PcIcon name="disk" />
          <span>
            {L('Systém (C:)', 'System (C:)')}
            <meter min="0" max="100" value="38" />
            {L('voľných 296 GB z 476 GB', '296 GB free of 476 GB')}
          </span>
        </div>
        <button type="button" onClick={() => open('protocols')}>
          <PcIcon name="disk" />
          <span>
            {L('Merania (D:)', 'Measurements (D:)')}
            <meter min="0" max="100" value="61" />
            {L('voľných 726 GB z 1,8 TB', '726 GB free of 1.8 TB')}
          </span>
        </button>
      </div>
      <dl className="pc-props">
        <dt>{L('Názov počítača', 'Computer name')}</dt>
        <dd>PRISMO-PC01</dd>
        <dt>{L('Používateľ', 'User')}</dt>
        <dd>metrolog</dd>
        <dt>{L('Merací stroj', 'Measuring machine')}</dt>
        <dd>ZEISS PRISMO 7/9/5</dd>
        <dt>{L('Riadenie C99m', 'C99m controller')}</dt>
        <dd>
          {!ui.power
            ? L('odpojené – hlavný vypínač je vypnutý', 'disconnected – the main switch is off')
            : tele.homed
              ? L('pripojené, osi referencované', 'connected, axes referenced')
              : L('pripojené, osi bez referencie', 'connected, axes not referenced')}
        </dd>
      </dl>
    </div>
  );
}

function Bin() {
  const [files, setFiles] = useState(() => [
    L('plan_bez_bezpecnej_vysky.prg', 'plan_without_safe_height.prg'),
    L('protokol_final_final_2.pdf', 'report_final_final_2.pdf'),
    L('vyhovorky_preco_som_prisiel_neskoro.docx', 'excuses_for_being_late.docx'),
  ]);
  return (
    <div className="pc-pad">
      <button type="button" className="pc-btn" disabled={!files.length} onClick={() => setFiles([])}>
        {L('Vysypať kôš', 'Empty the recycle bin')}
      </button>
      {files.length ? (
        <ul className="pc-list">
          {files.map((f) => (
            <li key={f}>
              <PcIcon name="file" />
              {f}
            </li>
          ))}
        </ul>
      ) : (
        <p>{L('Kôš je prázdny.', 'The recycle bin is empty.')}</p>
      )}
    </div>
  );
}

// osobná zložka je zamknutá: žiadne heslo ju neotvorí a nič sa neukladá
function Locked() {
  const [bad, setBad] = useState(0);
  const input = useRef(null);
  return (
    <form
      className="pc-pad pc-locked"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        if (input.current) input.current.value = '';
        setBad((n) => n + 1);
      }}
    >
      <PcIcon name="lock" />
      <p>
        {L(
          'Osobná zložka účtu metrolog je zašifrovaná. Zadaj heslo:',
          'The personal folder of account metrolog is encrypted. Enter the password:',
        )}
      </p>
      <input
        ref={input}
        type="text"
        className="pc-secret"
        autoComplete="off"
        spellCheck="false"
        aria-label={L('Heslo', 'Password')}
      />
      <button type="submit" className="pc-btn main">
        {L('Odomknúť', 'Unlock')}
      </button>
      {bad > 0 && (
        <p key={bad} className="pc-bad" role="alert">
          {bad < 3
            ? L('Nesprávne heslo.', 'Wrong password.')
            : L(
                'Prístup zamietnutý. Súkromné veci iných ľudí nechaj tak.',
                'Access denied. Leave other people’s private things alone.',
              )}
        </p>
      )}
    </form>
  );
}

function Protocols({ list, onRemove }) {
  const all = [...samples(), ...list],
    [sel, setSel] = useState(null),
    p = all.find((q) => q.id === sel);
  if (p)
    return (
      <div className="pc-doc">
        <div className="pc-bar">
          <button type="button" className="pc-btn" onClick={() => setSel(null)}>
            {L('← Späť do zložky', '← Back to the folder')}
          </button>
          <button
            type="button"
            className="pc-btn"
            onClick={() => downloadText(protocolHtml(p), p.file.replace(/\.pdf$/, '.html'), 'text/html')}
          >
            {L('Stiahnuť (HTML)', 'Download (HTML)')}
          </button>
          {list.includes(p) && (
            <button
              type="button"
              className="pc-btn"
              onClick={() => {
                setSel(null);
                onRemove(p.id);
              }}
            >
              {L('Vymazať', 'Delete')}
            </button>
          )}
        </div>
        <ProtocolView p={p} />
      </div>
    );
  return (
    <div className="pc-pad">
      <p className="pc-path">D:\{L('Protokoly', 'Reports')}</p>
      <ul className="pc-list">
        {all.map((q) => (
          <li key={q.id}>
            <button type="button" onClick={() => setSel(q.id)}>
              <PcIcon name="file" />
              <span>
                {q.file}
                <small>{q.part}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const GameError = ({ onClose }) => (
  <div className="pc-pad pc-error" role="alert">
    <b aria-hidden="true">✕</b>
    <div>
      <p>
        {L(
          'DOOM.exe sa nepodarilo spustiť. Aplikácia prestala pracovať a správca systému ju na tomto počítači zablokoval.',
          'DOOM.exe could not be started. The application stopped working and the system administrator has blocked it on this computer.',
        )}
      </p>
      <p>
        <code>0xC0DE0B0B – {L('CHYBA_PRACOVNA_DOBA', 'ERROR_WORKING_HOURS')}</code>
      </p>
      <button type="button" className="pc-btn main" onClick={onClose}>
        OK
      </button>
    </div>
  </div>
);

// ---------- obrazovka počítača ----------
export function PcScreen({ apiRef, ui, tele, set, wins, setWins, protocols, setProtocols }) {
  const [sel, setSel] = useState(''),
    [start, setStart] = useState(false);
  const canvasRef = useRef(null);
  const paint = () => {
    apiRef.current.paintHmi?.();
    const src = apiRef.current.getHmiCanvas?.(),
      cv = canvasRef.current;
    if (src && cv) cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  };
  const touch = useTouchScreen(apiRef, paint);
  if (ui.pc === 'off')
    return (
      <div className="pc pc-off">
        <button type="button" className="pc-power" onClick={() => set('pc', 'boot')}>
          <span aria-hidden="true">⏻</span>
          {L('Zapnúť počítač', 'Switch on the computer')}
        </button>
      </div>
    );
  if (ui.pc === 'boot')
    return (
      <div className="pc pc-boot" role="status">
        <BootLogo />
        <b>Windows</b>
        <i aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <s key={i} style={{ '--i': i }} />
          ))}
        </i>
        <span>{L('Spúšťa sa systém…', 'Starting the system…')}</span>
      </div>
    );
  const APPS = {
    pc: { name: L('Tento počítač', 'This PC'), icon: 'pc' },
    bin: { name: L('Kôš', 'Recycle Bin'), icon: 'bin' },
    inspect: { name: 'ZEISS INSPECT', icon: 'inspect', big: true },
    personal: { name: L('Osobná zložka – metrolog', 'Personal folder – metrolog'), icon: 'lock' },
    protocols: { name: L('Protokoly', 'Reports'), icon: 'folder', big: true },
    game: { name: 'DOOM', icon: 'game', big: true },
    gameError: { name: 'DOOM.exe', icon: 'game', hidden: true },
  };
  const open = (id) => {
    const k = id === 'game' && gameLocked() ? 'gameError' : id;
    setStart(false);
    setWins((w) => [...w.filter((q) => q !== k), k]);
  };
  const close = (id) => setWins((w) => w.filter((q) => q !== id));
  const body = {
    pc: () => <ThisPc tele={tele} ui={ui} open={open} />,
    bin: () => <Bin />,
    inspect: () => (
      <InspectApp
        apiRef={apiRef}
        ui={ui}
        tele={tele}
        set={set}
        canvasRef={canvasRef}
        touch={touch}
        onSave={(p) => setProtocols((l) => [p, ...l])}
        openFolder={() => open('protocols')}
      />
    ),
    personal: () => <Locked />,
    protocols: () => (
      <Protocols list={protocols} onRemove={(id) => setProtocols((l) => l.filter((p) => p.id !== id))} />
    ),
    game: () => (
      <GameWindow
        onClose={() => close('game')}
        onCrash={() => setTimeout(() => setWins((w) => [...w.filter((q) => q !== 'game'), 'gameError']), 900)}
      />
    ),
    gameError: () => <GameError onClose={() => close('gameError')} />,
  };
  const icons = ['pc', 'bin', 'inspect', 'personal', 'protocols', 'game'];
  return (
    <div className="pc pc-desk">
      <div className="pc-icons">
        {icons.map((id) => (
          <button
            key={id}
            type="button"
            className={sel === id ? 'on' : ''}
            onClick={(e) => {
              // klávesnica a dotyk otvárajú hneď, myš dvojklikom ako na skutočnej ploche
              if (e.detail === 0 || e.nativeEvent.pointerType === 'touch') open(id);
              else setSel(id);
            }}
            onDoubleClick={() => open(id)}
          >
            <PcIcon name={APPS[id].icon} />
            <span>{APPS[id].name}</span>
          </button>
        ))}
      </div>
      {[...wins]
        .sort()
        .map((id) => [id, wins.indexOf(id)])
        .map(([id, i]) => (
          <section
            key={id}
            className={`pc-win ${APPS[id].big ? 'big' : ''} ${i === wins.length - 1 ? 'top' : ''}`}
            style={{ zIndex: 2 + i, '--n': i }}
            aria-label={APPS[id].name}
            onPointerDownCapture={() => i < wins.length - 1 && open(id)}
          >
            <header>
              <PcIcon name={APPS[id].icon} />
              <strong>{APPS[id].name}</strong>
              <button type="button" aria-label={L('Zavrieť okno', 'Close window')} onClick={() => close(id)}>
                ✕
              </button>
            </header>
            <div className="pc-body">{body[id]()}</div>
          </section>
        ))}
      {start && (
        <div className="pc-start">
          {icons.map((id) => (
            <button key={id} type="button" onClick={() => open(id)}>
              <PcIcon name={APPS[id].icon} />
              {APPS[id].name}
            </button>
          ))}
          <button
            type="button"
            className="off"
            onClick={() => {
              setStart(false);
              setWins([]);
              set('pc', 'off');
            }}
          >
            <span aria-hidden="true">⏻</span>
            {L('Vypnúť počítač', 'Shut down')}
          </button>
        </div>
      )}
      <footer className="pc-task">
        <button
          type="button"
          className={`pc-startbtn ${start ? 'on' : ''}`}
          aria-expanded={start}
          onClick={() => setStart((v) => !v)}
        >
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <path d="M8 14 56 8v48L8 50Z" fill="#6cc3f5" />
            <path d="M31 9.5v45M8 32h48" stroke="#17202b" strokeWidth="4" />
          </svg>
          {L('Štart', 'Start')}
        </button>
        {[...wins].sort().map((id) => (
          <button
            key={id}
            type="button"
            className={`pc-tab ${wins.at(-1) === id ? 'on' : ''}`}
            aria-label={APPS[id].name}
            title={APPS[id].name}
            onClick={() => open(id)}
          >
            <PcIcon name={APPS[id].icon} />
          </button>
        ))}
        <Clock />
      </footer>
    </div>
  );
}

// zjednodušený obraz počítača na monitore v 3D scéne
export function drawPc(g, W, H, mode, t) {
  if (mode === 'off') {
    g.fillStyle = '#05080b';
    g.fillRect(0, 0, W, H);
    return;
  }
  const pane = (x, y, s, color, gap) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y + s * 0.08);
    g.lineTo(x + s, y);
    g.lineTo(x + s, y + s);
    g.lineTo(x, y + s * 0.92);
    g.fill();
    g.fillStyle = gap;
    g.fillRect(x + s * 0.47, y, s * 0.06, s);
    g.fillRect(x, y + s * 0.47, s, s * 0.06);
  };
  if (mode === 'boot') {
    g.fillStyle = '#05080b';
    g.fillRect(0, 0, W, H);
    pane(W / 2 - 60, 150, 120, '#3aa0f0', '#05080b');
    g.fillStyle = '#fff';
    g.font = '34px Arial';
    g.textAlign = 'center';
    g.fillText('Windows', W / 2, 330);
    for (let i = 0; i < 5; i++) {
      const a = t * 4 - i * 0.45;
      g.beginPath();
      g.arc(W / 2 + 26 * Math.cos(a), 410 + 26 * Math.sin(a), 4, 0, 7);
      g.fill();
    }
    g.textAlign = 'left';
    return;
  }
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0b2a5c');
  bg.addColorStop(0.55, '#1c6fc4');
  bg.addColorStop(1, '#69c3ee');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.font = '15px Arial';
  g.textAlign = 'center';
  [
    ['#6cc3f5', L('Tento počítač', 'This PC')],
    ['#dfeaf2', L('Kôš', 'Recycle Bin')],
    ['#12309a', 'ZEISS INSPECT'],
    ['#ffd05c', L('Osobná zložka', 'Personal folder')],
    ['#ffd05c', L('Protokoly', 'Reports')],
    ['#c8351b', 'DOOM'],
  ].forEach(([color, name], i) => {
    const x = 80 + Math.floor(i / 4) * 150,
      y = 30 + (i % 4) * 118;
    g.fillStyle = color;
    g.fillRect(x - 26, y, 52, 44);
    g.fillStyle = '#fff';
    g.fillText(name, x, y + 66);
  });
  g.fillStyle = '#17202b';
  g.fillRect(0, H - 44, W, 44);
  pane(14, H - 36, 28, '#6cc3f5', '#17202b');
  g.fillStyle = '#fff';
  g.fillText(new Date().toLocaleTimeString(LOCALE(), { hour: '2-digit', minute: '2-digit' }), W - 50, H - 17);
  g.textAlign = 'left';
}
