// Prezentácia a AR / VR: tlačidlá v lište scény, okná s vysvetlením a prezentácia priamo v aplikácii.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { L } from '../core/i18n';
import { dec } from '../core/format';
import { openPresenter, readPanel } from './presenter';
import { createXrOverlay, scaleName } from './xrOverlay';
import { useModalFocus } from './useModalFocus';

const SMALL = { padding: '3px 8px', minHeight: 26 };
// druhé okno má zmysel len na počítači: telefón hlavnú kartu uspí a obraz by zostal čierny
const canSecondWindow = () => {
  try {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  } catch {
    return true;
  }
};

function InfoDialog({ title, onClose, children, actions }) {
  const root = useRef(null),
    close = useRef(null);
  useModalFocus(root, close, onClose);
  return createPortal(
    <div className="info-dlg" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={root} className="info-dlg-box" role="dialog" aria-modal="true" aria-labelledby="info-dlg-t">
        <header>
          <h2 id="info-dlg-t">{title}</h2>
          <button ref={close} type="button" className="btn" onClick={onClose} aria-label={L('Zavrieť', 'Close')}>
            ×
          </button>
        </header>
        <div className="info-dlg-body">{children}</div>
        <footer>{actions}</footer>
      </div>
    </div>,
    document.body,
  );
}

function PresentDialog({ onClose, onHere, onWindow, note }) {
  const second = canSecondWindow();
  return (
    <InfoDialog
      title={L('Prezentácia', 'Presentation')}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn active" onClick={onHere}>
            {L('Spustiť na tejto obrazovke', 'Start on this screen')}
          </button>
          {second && (
            <button type="button" className="btn" onClick={onWindow}>
              {L('Otvoriť okno pre projektor', 'Open a window for the projector')}
            </button>
          )}
        </>
      }
    >
      <p>
        {L(
          'Slúži na vysvetľovanie stroja iným: na obrazovke zostane len stroj, veľké údaje o polohe osí a červený bod, ktorým ukazuješ ako laserovým ukazovátkom.',
          'For explaining the machine to others: only the machine, large axis readouts and a red dot stay on the screen. Use the dot like a laser pointer.',
        )}
      </p>
      <ol>
        <li>{L('Ak má stroj počas výkladu bežať, najprv ho spusti.', 'If the machine should run, start it first.')}</li>
        <li>
          {second
            ? L(
                'Na jednej obrazovke zvoľ „Spustiť na tejto obrazovke“. S projektorom otvor druhé okno, presuň ho na projektor a stroj ovládaj v tomto okne.',
                'With one screen choose “Start on this screen”. With a projector open the second window, move it to the projector and control the machine in this window.',
              )
            : L(
                'Na televízor alebo projektor pošli obraz telefónu (v Androide „Prenášať“ alebo „Smart View“).',
                'To show it on a TV or projector, cast the phone screen (“Cast” or “Smart View” on Android).',
              )}
        </li>
        <li>
          {L(
            'Tlačidlom „Ukazovať“ zapneš laser, tlačidlom „Otáčať“ otáčaš a približuješ stroj.',
            '“Point” turns the laser on, “Rotate” lets you turn and zoom the machine.',
          )}
        </li>
      </ol>
      {note && <p className="info-dlg-note">{note}</p>}
    </InfoDialog>
  );
}

// prezentácia cez celú obrazovku priamo v okne aplikácie
export function PresentView({ onClose }) {
  const [laser, setLaser] = useState(true);
  const [info, setInfo] = useState(true);
  const [help, setHelp] = useState(true);
  const [data, setData] = useState(readPanel);
  const [dot, setDot] = useState(null); // { x, y, on }
  const exit = useRef(null);
  useEffect(() => {
    const t = setInterval(() => {
      const d = readPanel();
      setData((o) => (JSON.stringify(o) === JSON.stringify(d) ? o : d));
    }, 300);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const doc = document.documentElement;
    let full = false;
    doc
      .requestFullscreen?.()
      .then(() => {
        full = true;
      })
      .catch(() => {});
    const change = () => full && !document.fullscreenElement && onClose();
    const key = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onClose();
    };
    document.addEventListener('fullscreenchange', change);
    document.addEventListener('keydown', key, true);
    exit.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('fullscreenchange', change);
      document.removeEventListener('keydown', key, true);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);
  const point = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setDot({ x: e.clientX - r.left, y: e.clientY - r.top, on: true });
  };
  const off = () => setDot((d) => d && { ...d, on: false });
  return (
    <div className="present">
      {laser && (
        <div
          className="present-laser"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            point(e);
          }}
          onPointerMove={point}
          onPointerUp={(e) => e.pointerType !== 'mouse' && off()}
          onPointerCancel={off}
          onPointerLeave={off}
        >
          {dot && <i className={dot.on ? 'on' : ''} style={{ left: dot.x, top: dot.y }} />}
        </div>
      )}
      <header className="present-head">
        <div>
          <b>{data.title}</b>
          {data.task && <span>{data.task}</span>}
        </div>
        <button
          ref={exit}
          type="button"
          className="scene-btn"
          onClick={onClose}
          aria-label={L('Ukončiť prezentáciu', 'End presentation')}
        >
          × {L('Koniec', 'End')}
        </button>
      </header>
      <div className="present-foot">
        {help && (
          <div className="present-help" role="note">
            <p>
              <b>{L('Ukazovať', 'Point')}</b>{' '}
              {L(
                '– ťahaj prstom alebo myšou po obraze, červený bod ukazuje miesto ako laser.',
                '– drag a finger or move the mouse over the picture, the red dot shows the place like a laser.',
              )}
            </p>
            <p>
              <b>{L('Otáčať', 'Rotate')}</b>{' '}
              {L(
                '– ťahaním otáčaš stroj, dvoma prstami alebo kolieskom ho približuješ.',
                '– drag to turn the machine, use two fingers or the wheel to zoom.',
              )}
            </p>
            <button type="button" className="scene-btn on" onClick={() => setHelp(false)}>
              {L('Rozumiem', 'Got it')}
            </button>
          </div>
        )}
        {info && !help && (data.msg || data.dro.length > 0) && (
          <div className="present-data">
            {data.msg && <p>{data.msg}</p>}
            {data.dro.length > 0 && (
              <dl>
                {data.dro.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
        <div className="present-bar">
          <button
            type="button"
            className={`scene-btn ${laser ? 'on' : ''}`}
            aria-pressed={laser}
            onClick={() => setLaser(true)}
          >
            <i className="present-ico" aria-hidden="true" />
            {L('Ukazovať', 'Point')}
          </button>
          <button
            type="button"
            className={`scene-btn ${laser ? '' : 'on'}`}
            aria-pressed={!laser}
            onClick={() => setLaser(false)}
          >
            ⟳ {L('Otáčať', 'Rotate')}
          </button>
          <button
            type="button"
            className={`scene-btn ${info ? 'on' : ''}`}
            aria-pressed={info}
            onClick={() => setInfo((v) => !v)}
          >
            {L('Údaje', 'Data')}
          </button>
          <button
            type="button"
            className={`scene-btn ${help ? 'on' : ''}`}
            aria-pressed={help}
            aria-label={L('Nápoveda', 'Help')}
            title={L('Nápoveda', 'Help')}
            onClick={() => setHelp((v) => !v)}
          >
            ?
          </button>
        </div>
      </div>
    </div>
  );
}

function XrDialog({ mode, onClose, apiRef }) {
  const [mod, setMod] = useState(null); // core/xr.js s three.js sa načíta až tu
  const [scale, setScale] = useState(1);
  const [note, setNote] = useState('');
  useEffect(() => {
    let alive = true;
    import('../core/xr')
      .then((m) => alive && setMod(m))
      .catch(() => alive && setNote(L('Relácia AR/VR sa nedala spustiť.', 'Could not start the AR/VR session.')));
    return () => {
      alive = false;
    };
  }, []);
  const ar = mode === 'ar',
    size = mod?.machineSize();
  const go = async () => {
    const ui = ar ? createXrOverlay(mod.XR_SCALES, () => apiRef?.current?.ar) : null;
    try {
      const ctl = await mod.startXR(mode, {
        root: ui?.root,
        scale,
        onState: ui?.show,
        onEnd: () => ui?.remove(),
      });
      if (ctl) {
        ui?.bind(ctl);
        onClose();
        return;
      }
      setNote(L('Scéna ešte nie je pripravená.', 'The scene is not ready yet.'));
    } catch {
      setNote(L('Relácia AR/VR sa nedala spustiť.', 'Could not start the AR/VR session.'));
    }
    ui?.remove();
  };
  const m = (v) => dec(v * scale, scale < 1 ? 2 : 1);
  return (
    <InfoDialog
      title={ar ? L('Stroj v rozšírenej realite', 'Machine in augmented reality') : L('Stroj vo VR', 'Machine in VR')}
      onClose={onClose}
      actions={
        <button type="button" className="btn active" disabled={!mod} onClick={go}>
          {ar ? L('Spustiť AR', 'Start AR') : L('Spustiť VR', 'Start VR')}
        </button>
      }
    >
      {ar ? (
        <ol>
          <li>
            {L(
              'Postav sa a namier telefón na podlahu. Pomaly ním pohybuj do strán, kým sa neobjaví zelený kruh s obrysom stroja.',
              'Stand up and point the phone at the floor. Move it slowly from side to side until a green circle with the machine outline appears.',
            )}
          </li>
          <li>
            {L(
              'Namier kruh na miesto, kde má byť predná hrana stroja, a ťukni. Stroj sa postaví čelom k tebe.',
              'Aim the circle where the front edge of the machine should be and tap. The machine is placed facing you.',
            )}
          </li>
          <li>
            {L(
              'Zeleným tlačidlom stroj spustíš, červeným zastavíš. Mierku zmeníš vľavo hore, polohu a otočenie tlačidlami dole.',
              'The green button starts the machine, the red one stops it. Change the scale at the top left, the position and rotation with the buttons below.',
            )}
          </li>
        </ol>
      ) : (
        <p>
          {L(
            'Stroj sa postaví na podlahu asi 1,2 m pred teba, čelom k tebe.',
            'The machine is placed on the floor about 1.2 m in front of you, facing you.',
          )}
        </p>
      )}
      {mod && (
        <div className="info-dlg-scale">
          <span>{L('Mierka', 'Scale')}</span>
          <div className="seg" role="group" aria-label={L('Mierka', 'Scale')}>
            {mod.XR_SCALES.map((k) => (
              <button
                key={k}
                type="button"
                className={k === scale ? 'on' : ''}
                aria-pressed={k === scale}
                onClick={() => setScale(k)}
              >
                {scaleName(k)}
              </button>
            ))}
          </div>
          {size && (
            <p>
              {L('Zaberie', 'It takes')}{' '}
              <b>
                {m(size.w)} × {m(size.d)} m
              </b>
              , {L('výška', 'height')} <b>{m(size.h)} m</b>.{' '}
              {scale === 1 &&
                Math.max(size.w, size.d) > 2 &&
                L(
                  'Do bežnej izby je vhodnejšia mierka 1 : 2 alebo 1 : 5.',
                  'For a normal room, 1 : 2 or 1 : 5 fits better.',
                )}
            </p>
          )}
        </div>
      )}
      {note && <p className="info-dlg-note">{note}</p>}
    </InfoDialog>
  );
}

export function SceneShare({ onPresent, apiRef }) {
  const [xr, setXr] = useState({ ar: false, vr: false });
  const [dlg, setDlg] = useState(null); // 'present' | 'ar' | 'vr'
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!navigator.xr?.isSessionSupported) return undefined;
    let alive = true;
    const q = (m) => navigator.xr.isSessionSupported(m).catch(() => false);
    Promise.all([q('immersive-ar'), q('immersive-vr')]).then(([ar, vr]) => alive && setXr({ ar, vr }));
    return () => {
      alive = false;
    };
  }, []);
  const close = () => {
    setDlg(null);
    setNote('');
  };
  return (
    <>
      <button
        type="button"
        className="scene-btn"
        style={SMALL}
        title={L('Prezentácia s laserovým ukazovátkom', 'Presentation with a laser pointer')}
        aria-label={L('Prezentácia s laserovým ukazovátkom', 'Presentation with a laser pointer')}
        onClick={() => setDlg('present')}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{ display: 'block' }}
        >
          <path d="M3 4h18v12H3zM12 16v4M8 20h8" />
        </svg>
      </button>
      {xr.ar && (
        <button
          type="button"
          className="scene-btn"
          onClick={() => setDlg('ar')}
          title={L('Stroj v rozšírenej realite (AR)', 'Machine in augmented reality (AR)')}
        >
          AR
        </button>
      )}
      {xr.vr && (
        <button
          type="button"
          className="scene-btn"
          onClick={() => setDlg('vr')}
          title={L('Stroj vo virtuálnej realite (VR)', 'Machine in virtual reality (VR)')}
        >
          VR
        </button>
      )}
      {dlg === 'present' && (
        <PresentDialog
          note={note}
          onClose={close}
          onHere={() => {
            close();
            onPresent();
          }}
          onWindow={() => {
            if (openPresenter()) close();
            else
              setNote(
                L(
                  'Prehliadač zablokoval nové okno – povoľ vyskakovacie okná.',
                  'The browser blocked the new window – allow pop-ups.',
                ),
              );
          }}
        />
      )}
      {(dlg === 'ar' || dlg === 'vr') && <XrDialog mode={dlg} onClose={close} apiRef={apiRef} />}
    </>
  );
}
