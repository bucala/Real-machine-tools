import { L } from '../core/i18n';

// Ukážka kolízie: tlačidlo pripraví stroj a spustí chybný program; vysvetlenie povie, čo sa stalo a ako tomu predísť.
export function CrashDemo({ onRun, disabled, hit, happens, cause, prevent }) {
  return (
    <div className="sec">
      <h2 className="sec-title mb-2">{L('Ukážka kolízie', 'Collision example')}</h2>
      <p className="text-sm mb-2">{happens}</p>
      <button type="button" className="btn w-full" disabled={disabled} onClick={onRun}>
        {L('Spustiť ukážku kolízie', 'Run the collision example')}
      </button>
      {hit && (
        <div className="msg msg-danger mt-2" role="status">
          <span>
            <strong>{L('Príčina:', 'Cause:')}</strong> {cause}
            <br />
            <strong>{L('Ako tomu predísť:', 'How to prevent it:')}</strong> {prevent}
          </span>
        </div>
      )}
    </div>
  );
}
