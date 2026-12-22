import { useEffect, useState } from 'react';
import { L } from '../../core/i18n';
import { PRISMO } from '../../machines/precision/cmmProcess';
import { ProtocolView } from './protocolView';
import { STYLUS_KEYS } from '../../machines/precision/cmmStyli';
import { PART_IDS, PLAN_IDS, makeProtocol, partName, planName, stylusName } from './protocols';

// Zjednodušený merací program na počítači pri stroji: stav a ovládanie stroja, merací plán, výsledky a protokol.
const NUMBER = { teleso: 'VK-200-140-60', koleso: 'OK-25-24', skrina: 'LS-180-130-90' };

export function InspectApp({ apiRef, ui, tele, set, canvasRef, touch, onSave, openFolder }) {
  const [tab, setTab] = useState('machine'),
    [saved, setSaved] = useState(''),
    [form, setForm] = useState({ order: '', by: '', note: '' });
  const act = (k, v) => apiRef.current.act?.[k]?.(v),
    busy = tele.phase === 'run' || tele.phase === 'home',
    airOk = tele.air >= PRISMO.airMin;
  // obraz merania z riadenia (rovnaké plátno ako monitor v scéne)
  useEffect(() => {
    if (tab !== 'plan') return undefined;
    let raf,
      last = -1;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 65) return;
      last = now;
      const src = apiRef.current.getHmiCanvas?.(),
        cv = canvasRef.current;
      if (src && cv) cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [tab]);
  const state = (ok, name, value, action, label) => (
    <li className={ok ? 'ok' : ''}>
      <i aria-hidden="true">{ok ? '✓' : '!'}</i>
      <span>
        {name}
        <small>{value}</small>
      </span>
      {action && (
        <button type="button" className="pc-btn" disabled={busy} onClick={action}>
          {label}
        </button>
      )}
    </li>
  );
  const report = tele.report,
    kind = PART_IDS.includes(report?.plan) ? report.plan : ui.part || 'teleso',
    full = { part: form.part ?? partName(kind), number: form.number ?? NUMBER[kind], ...form };
  const draft =
    report && report.results.length ? makeProtocol(report, { ...full, part: full.part, number: full.number }) : null;
  const field = (k, label, props = {}) => (
    <label>
      {label}
      <input
        value={full[k] ?? ''}
        maxLength={60}
        autoComplete="off"
        onChange={(e) => {
          setSaved('');
          setForm((f) => ({ ...f, [k]: e.target.value }));
        }}
        {...props}
      />
    </label>
  );
  const tabs = [
    ['machine', L('Stroj', 'Machine')],
    ['plan', L('Meranie', 'Measurement')],
    ['protocol', L('Protokol', 'Report')],
  ];
  return (
    <div className="pc-inspect">
      <nav role="tablist" aria-label="ZEISS INSPECT">
        {tabs.map(([id, name]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {name}
          </button>
        ))}
        <output className={tele.alarm || ui.estop ? 'no' : ''}>
          {!ui.power
            ? L('Riadenie vypnuté', 'Control off')
            : tele.alarm || ui.estop
              ? 'ALARM'
              : busy
                ? `${Math.round(tele.progress * 100)} %`
                : L('Pripravené', 'Ready')}
        </output>
      </nav>
      {tab === 'machine' && (
        <div className="pc-pad" role="tabpanel">
          <ul className="pc-state">
            {state(
              ui.power,
              L('Riadenie C99m', 'C99m controller'),
              ui.power ? L('zapnuté', 'on') : L('vypnuté', 'off'),
              () => act('power'),
              ui.power ? L('Vypnúť', 'Switch off') : L('Zapnúť', 'Switch on'),
            )}
            {state(
              airOk,
              L('Vzduchové ložiská', 'Air bearings'),
              `${tele.air.toFixed(1)} bar`,
              () => act('air'),
              ui.air ? L('Zavrieť vzduch', 'Close air') : L('Otvoriť vzduch', 'Open air'),
            )}
            {state(
              tele.homed,
              L('Osi X, Y, Z', 'Axes X, Y, Z'),
              tele.homed ? L('referencované', 'referenced') : L('bez referencie', 'not referenced'),
              () => act('home'),
              L('Referencovať', 'Reference'),
            )}
            {state(
              !!tele.cal,
              L('Snímač VAST XT gold', 'VAST XT gold probe'),
              `${stylusName(tele.tool)} · ${tele.cal ? L('kalibrovaný', 'qualified') : L('nekalibrovaný', 'not qualified')}`,
            )}
            {state(
              ui.temp >= PRISMO.temp[0] && ui.temp <= PRISMO.temp[1],
              L('Teplota v miestnosti', 'Room temperature'),
              `${ui.temp.toFixed(1)} °C`,
            )}
          </ul>
          <label className="pc-stylus">
            {L('Snímač zo zásobníka', 'Stylus from the rack')}
            <select value={tele.tool || ''} disabled={busy} onChange={(e) => act('change', e.target.value || null)}>
              <option value="">{stylusName(null)}</option>
              {STYLUS_KEYS.map((k, i) => (
                <option key={k} value={k}>
                  {`${i + 1} · ${stylusName(k)}${tele.cals.includes(k) ? ' ✓' : ''}`}
                </option>
              ))}
            </select>
          </label>
          <p className="pc-dro">
            X {tele.tip[0].toFixed(3)} · Y {tele.tip[1].toFixed(3)} · Z {tele.tip[2].toFixed(3)} mm
          </p>
          <div className="pc-row">
            <button type="button" className="pc-btn" onClick={() => act('hold')}>
              {L('Zastaviť', 'Stop')}
            </button>
            <button type="button" className="pc-btn" onClick={() => act('reset')}>
              Reset
            </button>
            <button type="button" className="pc-btn main" onClick={() => setTab('plan')}>
              {L('Prejsť na meranie', 'Go to measurement')}
            </button>
          </div>
        </div>
      )}
      {tab === 'plan' && (
        <div className="pc-plan" role="tabpanel">
          <div className="pc-row">
            <label>
              {L('Súčiastka', 'Workpiece')}
              <select value={ui.part} disabled={busy} onChange={(e) => act('load', e.target.value)}>
                <option value="">{L('žiadna', 'none')}</option>
                {PART_IDS.map((k) => (
                  <option key={k} value={k}>
                    {partName(k)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {L('Merací plán', 'Inspection plan')}
              <select value={ui.plan} disabled={busy} onChange={(e) => set('plan', e.target.value)}>
                {PLAN_IDS.map((k) => (
                  <option key={k} value={k}>
                    {planName(k)}
                  </option>
                ))}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={ui.comp} onChange={() => set('comp', !ui.comp)} />
              {L('Teplotná kompenzácia', 'Temperature compensation')}
            </label>
            <button type="button" className="pc-btn main" disabled={busy} onClick={() => act('start')}>
              {L('▶ Merať', '▶ Measure')}
            </button>
            {report && !busy && (
              <button type="button" className="pc-btn" onClick={() => setTab('protocol')}>
                {L('Vytvoriť protokol', 'Create report')}
              </button>
            )}
          </div>
          <div className="pc-view">
            <canvas
              ref={canvasRef}
              width="960"
              height="570"
              {...touch}
              aria-label={L('Dotyková obrazovka merania', 'Measurement touch screen')}
            />
          </div>
        </div>
      )}
      {tab === 'protocol' && (
        <div className="pc-pad" role="tabpanel">
          {draft ? (
            <>
              <form
                className="pc-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  onSave(draft);
                  setSaved(draft.file);
                }}
              >
                {field('part', L('Diel', 'Part'))}
                {field('number', L('Číslo výkresu', 'Drawing number'))}
                {field('order', L('Zákazka', 'Order'), { placeholder: '2026/0160' })}
                {field('by', L('Meral/a', 'Measured by'))}
                {field('note', L('Poznámka', 'Note'), { maxLength: 200 })}
                <button type="submit" className="pc-btn main" disabled={!!saved}>
                  {L('Uložiť do zložky Protokoly', 'Save to the Reports folder')}
                </button>
              </form>
              {saved && (
                <p className="pc-saved" role="status">
                  {L('Uložené:', 'Saved:')} {saved}{' '}
                  <button type="button" className="pc-btn" onClick={openFolder}>
                    {L('Otvoriť zložku', 'Open folder')}
                  </button>
                </p>
              )}
              <ProtocolView p={draft} />
            </>
          ) : (
            <p>
              {L(
                'Zatiaľ nie je čo zapísať. Upni súčiastku, zmeraj ju a potom sa sem vráť.',
                'There is nothing to record yet. Clamp a workpiece, measure it and then come back here.',
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
