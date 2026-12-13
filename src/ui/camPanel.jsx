// Jednoduchý CAM pre 3-osé CNC frézky: kontúra z DXF alebo zo zoznamu bodov → dráha nástroja s korekciou
// polomeru → ISO program, ktorý sa načíta do riadiaceho systému simulátora. Všetko beží v prehliadači.
import { useMemo, useState } from 'react';
import { L } from '../core/i18n';
import { area, chain, gcode, parseDXF, parsePoints, pathLength, toolpath } from '../core/cam';

const SAMPLE = `0 0
60 0
60 20
40 40
0 40`;

const bbox = (cs) => {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  cs.forEach((c) =>
    c.pts.forEach(([x, y]) => {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }),
  );
  return { x0, y0, x1, y1 };
};
const num = (v, d) => {
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : d;
};

export function CamPanel({ tools = [], blank, onLoad, disabled }) {
  const mills = tools.filter((t) => t.d > 0);
  const def = mills.find((t) => !t.cr && t.d >= 6 && t.d <= 16) || mills[0];
  const [src, setSrc] = useState({ kind: 'pts', text: SAMPLE, name: '' });
  const [op, setOp] = useState({
    side: 'out',
    tool: def ? def.t : 1,
    depth: 5,
    step: 2,
    vc: 250,
    fz: 0.05,
    center: true,
  });
  const [note, setNote] = useState('');
  const set = (k, v) => setOp((o) => ({ ...o, [k]: v }));
  const tool = mills.find((t) => t.t === Number(op.tool)) || def;
  const d = tool ? tool.d : 10;
  const rpm = Math.min(24000, Math.round((op.vc * 1000) / (Math.PI * d)));
  const z = d <= 3 ? 2 : d <= 12 ? 3 : 4;
  const feed = Math.max(20, Math.round(rpm * z * op.fz));

  const res = useMemo(() => {
    try {
      let cs =
        src.kind === 'dxf'
          ? chain(parseDXF(src.text))
          : (() => {
              const p = parsePoints(src.text);
              return p.length > 2 ? [{ pts: p, closed: true }] : [];
            })();
      cs = cs.filter((c) => c.pts.length > 1);
      if (!cs.length) return { err: L('Nenašla sa žiadna kontúra.', 'No contour found.') };
      if (op.center) {
        const b = bbox(cs),
          cx = (b.x0 + b.x1) / 2,
          cy = (b.y0 + b.y1) / 2;
        cs = cs.map((c) => ({ ...c, pts: c.pts.map(([x, y]) => [x - cx, y - cy]) }));
      }
      // pri viacerých uzavretých kontúrach: najväčšia = vonkajšia, ostatné = otvory (vnútorné)
      const big = cs.reduce((m, c, i) => (c.closed && Math.abs(area(c.pts)) > Math.abs(area(cs[m].pts)) ? i : m), 0);
      const o = {
        side: op.side,
        toolD: d,
        depth: num(op.depth, 5),
        step: num(op.step, 2),
        feed,
        plunge: Math.round(feed / 3),
        rpm,
        safe: 50,
        tool: tool ? tool.t : 1,
        prog: 2000,
      };
      // automaticky: otvory (vnútorné) najprv, obrys (vonkajší) nakoniec – diel sa uvoľní až na konci
      const list =
        op.side === 'auto'
          ? [
              ...cs.filter((_, i) => i !== big).map((c) => ({ ...c, side: c.closed ? 'in' : 'on' })),
              { ...cs[big], side: cs[big].closed ? 'out' : 'on' },
            ]
          : cs;
      const parts = list.map((c) => ({ c, tp: toolpath(c, { ...o, side: c.side || op.side }) }));
      const g = gcode(list, o);
      const layers = Math.ceil(o.depth / Math.max(0.1, o.step));
      const len = parts.reduce((s, p) => s + pathLength(p.tp.pts, p.tp.closed), 0) * layers;
      const b = bbox(cs);
      const warn = [...g.warn];
      if (blank && (b.x1 - b.x0 > blank.x || b.y1 - b.y0 > blank.y))
        warn.push(
          L(
            `Kontúra (${(b.x1 - b.x0).toFixed(0)} × ${(b.y1 - b.y0).toFixed(0)} mm) je väčšia ako polotovar ${blank.x} × ${blank.y} mm.`,
            `The contour (${(b.x1 - b.x0).toFixed(0)} × ${(b.y1 - b.y0).toFixed(0)} mm) is larger than the ${blank.x} × ${blank.y} mm blank.`,
          ),
        );
      if (blank && o.depth > blank.z)
        warn.push(L('Hĺbka je väčšia ako výška polotovaru.', 'The depth exceeds the blank height.'));
      if (o.step > d)
        warn.push(L('Hĺbka vrstvy je väčšia ako priemer frézy.', 'The layer depth exceeds the cutter diameter.'));
      return { cs, parts, g, len, min: len / feed, warn, n: g.text.split('\n').length };
    } catch (e) {
      return { err: `${L('Chyba', 'Error')}: ${e.message}` };
    }
  }, [src, op, d, feed, rpm, tool, blank]);

  const readFile = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const t = String(r.result);
      setSrc({ kind: /\bENTITIES\b|^\s*0\s*\r?\n\s*SECTION/m.test(t) ? 'dxf' : 'pts', text: t, name: f.name });
      setNote('');
    };
    r.readAsText(f);
  };

  // náhľad: kontúra (sivá), dráha stredu nástroja (zelená), šírka frézy (priesvitná)
  let view = null;
  if (res.cs) {
    const all = [...res.cs, ...res.parts.map((p) => p.tp)];
    const b = bbox(all),
      pad = d,
      w = b.x1 - b.x0 + 2 * pad,
      h = b.y1 - b.y0 + 2 * pad;
    const pts = (ps) => ps.map(([x, y]) => `${(x - b.x0 + pad).toFixed(2)},${(b.y1 + pad - y).toFixed(2)}`).join(' ');
    view = (
      <svg
        viewBox={`0 0 ${w.toFixed(2)} ${h.toFixed(2)}`}
        className="ws-cam-view"
        role="img"
        aria-label={L('Náhľad kontúry a dráhy nástroja', 'Contour and tool path preview')}
      >
        {res.parts.map((p, i) => (
          <polyline
            key={`w${i}`}
            points={pts(p.tp.closed ? [...p.tp.pts, p.tp.pts[0]] : p.tp.pts)}
            fill="none"
            stroke="#7ab86b"
            strokeOpacity="0.25"
            strokeWidth={d}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {res.cs.map((c, i) => (
          <polyline
            key={`c${i}`}
            points={pts(c.closed ? [...c.pts, c.pts[0]] : c.pts)}
            fill="none"
            stroke="currentColor"
            strokeWidth={Math.max(w, h) / 250}
          />
        ))}
        {res.parts.map((p, i) => (
          <polyline
            key={`t${i}`}
            points={pts(p.tp.closed ? [...p.tp.pts, p.tp.pts[0]] : p.tp.pts)}
            fill="none"
            stroke="#3f8f31"
            strokeWidth={Math.max(w, h) / 300}
            strokeDasharray={`${Math.max(w, h) / 60} ${Math.max(w, h) / 120}`}
          />
        ))}
        {op.center && (
          <g stroke="#d35400" strokeWidth={Math.max(w, h) / 300}>
            <line x1={-b.x0 + pad - d / 2} y1={b.y1 + pad} x2={-b.x0 + pad + d / 2} y2={b.y1 + pad} />
            <line x1={-b.x0 + pad} y1={b.y1 + pad - d / 2} x2={-b.x0 + pad} y2={b.y1 + pad + d / 2} />
          </g>
        )}
      </svg>
    );
  }

  const field = (k, label, attrs = {}) => (
    <label className="ws-cam-f">
      <span>{label}</span>
      <input type="number" value={op[k]} onChange={(e) => set(k, e.target.value)} {...attrs} />
    </label>
  );

  return (
    <div className="ws-cam">
      <p className="muted text-xs">
        {L(
          'Nakresli diel v CAD a ulož ho ako DXF (čiary, oblúky, kružnice, lomené čiary), alebo zadaj body kontúry po riadkoch „x y“. Program sa vypočíta s korekciou polomeru (dráha stredu nástroja) a načíta do riadiaceho systému.',
          'Draw the part in CAD and save it as DXF (lines, arcs, circles, polylines), or enter the contour points one per line as “x y”. The program is computed with radius compensation (tool centre path) and loaded into the control.',
        )}
      </p>
      <div className="flex flex-wrap gap-2 items-center mt-1">
        <label className="btn ws-file">
          {L('Načítať DXF / body…', 'Load DXF / points…')}
          <input type="file" accept=".dxf,.txt,.csv" onChange={readFile} disabled={disabled} />
        </label>
        {src.name && <span className="muted text-xs">{src.name}</span>}
        <button
          type="button"
          className="btn"
          onClick={() => setSrc({ kind: 'pts', text: SAMPLE, name: '' })}
          disabled={disabled}
        >
          {L('Príklad', 'Example')}
        </button>
      </div>
      {src.kind === 'pts' && (
        <textarea
          className="ws-cam-pts mt-1"
          rows={5}
          value={src.text}
          spellCheck={false}
          aria-label={L('Body kontúry (x y po riadkoch)', 'Contour points (x y per line)')}
          onChange={(e) => setSrc({ kind: 'pts', text: e.target.value, name: '' })}
        />
      )}
      <div className="ws-cam-grid mt-1">
        <label className="ws-cam-f">
          <span>{L('Obrábanie', 'Machining')}</span>
          <select value={op.side} onChange={(e) => set('side', e.target.value)}>
            <option value="out">{L('vonkajšia kontúra', 'outside contour')}</option>
            <option value="in">{L('vnútorná kontúra (otvor)', 'inside contour (pocket wall)')}</option>
            <option value="on">{L('po čiare (gravírovanie)', 'on the line (engraving)')}</option>
            <option value="auto">{L('automaticky: obrys + otvory', 'automatic: outline + holes')}</option>
          </select>
        </label>
        <label className="ws-cam-f">
          <span>{L('Nástroj', 'Tool')}</span>
          <select value={op.tool} onChange={(e) => set('tool', Number(e.target.value))}>
            {mills.map((t) => (
              <option key={t.t} value={t.t}>
                T{t.t} · {t.name || `Ø${t.d}${t.cr ? ` R${t.cr}` : ''}`}
              </option>
            ))}
          </select>
        </label>
        {field('depth', L('Hĺbka (mm)', 'Depth (mm)'), { min: 0.1, step: 0.5 })}
        {field('step', L('Vrstva ap (mm)', 'Layer ap (mm)'), { min: 0.1, step: 0.5 })}
        {field('vc', L('vc (m/min)', 'vc (m/min)'), { min: 10, step: 10 })}
        {field('fz', L('fz (mm/zub)', 'fz (mm/tooth)'), { min: 0.005, step: 0.005 })}
      </div>
      <label className="flex items-center gap-2 mt-1 text-xs">
        <input type="checkbox" checked={op.center} onChange={(e) => set('center', e.target.checked)} />
        {L(
          'Posunúť stred kontúry do nulového bodu (stred hornej plochy polotovaru)',
          'Move the contour centre to the datum (centre of the blank top face)',
        )}
      </label>
      {res.err ? (
        <p className="bad-text mt-1">{res.err}</p>
      ) : (
        <>
          {view}
          <p className="tnum text-xs mt-1">
            S{rpm} · F{feed} mm/min · {res.cs.length} {L('kontúr', 'contours')} · {L('dráha', 'path')}{' '}
            {(res.len / 1000).toFixed(2)} m · ≈ {res.min.toFixed(1)} min · {res.n} {L('riadkov', 'lines')}
          </p>
          {res.warn.map((w) => (
            <p key={w} className="warn-text text-xs">
              {w}
            </p>
          ))}
          <div className="flex flex-wrap gap-2 mt-1">
            <button
              type="button"
              className="btn"
              disabled={disabled}
              onClick={() => {
                const ok = onLoad(res.g.text);
                setNote(
                  ok === false
                    ? L('Najprv zastav program.', 'Stop the program first.')
                    : L('Program O2000 je v riadiacom systéme.', 'Program O2000 is in the control.'),
                );
              }}
            >
              {L('Načítať do riadiaceho systému', 'Load into the control')}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob([res.g.text], { type: 'text/plain' }));
                a.download = 'O2000.nc';
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              {L('Uložiť .nc', 'Save .nc')}
            </button>
          </div>
          {note && <p className="ok-text text-xs mt-1">{note}</p>}
        </>
      )}
    </div>
  );
}
