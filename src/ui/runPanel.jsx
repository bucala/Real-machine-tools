// Ovládanie chodu v paneli, rovnaké pre všetky stroje. Poradie zhora nadol je poradie pri práci:
//   1. zapnutie stroja krok za krokom (StartSteps) a núdzový STOP,
//   2. lišta chodu Štart / Stop / Reset (RunDock, stále viditeľná), 3. ostatné úkony stroja (.op-grid).
import { L } from '../core/i18n';
import { Dock, RunDock } from './common';

// krok zapnutia: { off: čo treba urobiť, done: hotový stav, on, onClick, disabled?, busy?: text počas nábehu,
// param?: názov do protokolu a sprievodcu, icon?: značka jediného kroku }
export const powerStep = (on, onClick) => ({
  icon: '⏻',
  param: L('Hlavný vypínač', 'Main switch'),
  off: L('Zapnúť hlavný vypínač', 'Turn on the main switch'),
  done: L('Hlavný vypínač zapnutý', 'Main switch on'),
  on,
  onClick,
});
export const machineStep = (on, onClick) => ({
  off: L('Zapnúť stroj', 'Switch on the machine'),
  done: L('Stroj zapnutý', 'Machine on'),
  on,
  onClick,
});
export const doorStep = (closed, onClick, extra) => ({
  off: L('Zatvoriť dvere', 'Close doors'),
  done: L('Dvere zatvorené', 'Doors closed'),
  on: closed,
  onClick,
  ...extra,
});

export function StartSteps({ steps, estop, onEstop }) {
  const ready = steps.filter((s) => s.on).length,
    next = steps.findIndex((s) => !s.on),
    many = steps.length > 1;
  return (
    <Dock name="start">
      {many && (
        <h2 className="sec-title start-title">
          {L('Zapnutie stroja', 'Machine start-up')}
          <span className={ready === steps.length ? 'ok' : ''}>
            {ready} / {steps.length}
          </span>
        </h2>
      )}
      <div className="start-grid" role="group" aria-label={L('Zapnutie stroja', 'Machine start-up')}>
        {steps.map((s, i) => (
          <button
            key={s.off}
            type="button"
            className={`btn start-step ${s.on ? 'done' : i === next ? 'next' : ''}`}
            aria-pressed={!!s.on}
            aria-current={i === next ? 'step' : undefined}
            aria-busy={!!s.busy || undefined}
            disabled={s.disabled}
            onClick={s.onClick}
            data-param={s.param}
            data-val={s.param && (s.on ? L('áno', 'yes') : L('nie', 'no'))}
          >
            <i aria-hidden="true">{s.on ? '✓' : many ? i + 1 : s.icon || '!'}</i>
            <span>{s.busy || (s.on ? s.done : s.off)}</span>
          </button>
        ))}
        {onEstop && (
          <button
            type="button"
            className={`btn estop-btn ${estop ? 'on' : ''}`}
            aria-pressed={!!estop}
            onClick={onEstop}
          >
            <i aria-hidden="true" />
            <span>{estop ? L('Uvoľniť STOP', 'Release STOP') : L('Núdzový STOP', 'Emergency STOP')}</span>
          </button>
        )}
      </div>
    </Dock>
  );
}

// cyklus: štart, pozastavenie a reset s rovnakými značkami; popisy podľa panela skutočného stroja
export function CycleRun({ running, start, hold, reset, onStart, onHold, onReset, noStart, noReset, kind = 'start' }) {
  return (
    <RunDock>
      <div
        className={`cnc-run ${onReset ? '' : 'two'}`}
        data-running={running === undefined ? undefined : String(!!running)}
      >
        <button type="button" className={`btn-run ${kind}`} disabled={noStart} onClick={onStart}>
          <i aria-hidden="true">▶</i> {start || L('Štart cyklu', 'Cycle start')}
        </button>
        <button type="button" className="btn" onClick={onHold}>
          <i aria-hidden="true">❚❚</i> {hold || L('Stop posuvu', 'Feed hold')}
        </button>
        {onReset && (
          <button type="button" className="btn" disabled={noReset} onClick={onReset}>
            <i aria-hidden="true">↺</i> {reset || 'Reset'}
          </button>
        )}
      </div>
    </RunDock>
  );
}
