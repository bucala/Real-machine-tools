import { L } from '../../core/i18n';
import { cells, charName, dateText, verdictOk } from './protocols';

// pás tolerancie: kde v tolerančnom poli leží skutočná hodnota
export function TolBar({ r }) {
  const form = r.kind === 'form',
    lo = form ? 0 : r.lo,
    v = form ? r.act : r.dev,
    k = Math.min(1.12, Math.max(-0.12, (v - lo) / (r.hi - lo || 1)));
  return (
    <svg className="pc-tol" viewBox="-14 0 128 12" role="img" aria-label={r.ok ? 'OK' : L('MIMO', 'OUT')}>
      <rect x="0" y="4" width="100" height="4" fill="#cfe6d5" />
      <rect x="0" y="2" width="1.4" height="8" fill="#5b6b78" />
      <rect x="98.6" y="2" width="1.4" height="8" fill="#5b6b78" />
      <rect x={k * 100 - 2} y="0.5" width="4" height="11" rx="1" fill={r.ok ? '#1f8a3d' : '#c9252b'} />
    </svg>
  );
}

export function ProtocolView({ p }) {
  const ok = verdictOk(p);
  return (
    <article className="pc-sheet">
      <header>
        <b className="pc-mark">ZEISS</b>
        <h3>{L('Protokol merania', 'Measurement report')}</h3>
        <span className={ok ? 'ok' : 'no'}>
          {ok ? L('Diel vyhovuje', 'Part OK') : L('Diel nevyhovuje', 'Part not OK')}
        </span>
      </header>
      <dl>
        <dt>{L('Diel', 'Part')}</dt>
        <dd>{p.part || '–'}</dd>
        <dt>{L('Číslo výkresu', 'Drawing number')}</dt>
        <dd>{p.number || '–'}</dd>
        <dt>{L('Zákazka', 'Order')}</dt>
        <dd>{p.order || '–'}</dd>
        <dt>{L('Meral/a', 'Measured by')}</dt>
        <dd>{p.by || '–'}</dd>
        <dt>{L('Dátum', 'Date')}</dt>
        <dd>{dateText(p.date)}</dd>
        <dt>{L('Teplota', 'Temperature')}</dt>
        <dd>
          {p.temp.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °C ·{' '}
          {p.comp ? L('s kompenzáciou', 'compensated') : L('bez kompenzácie', 'no compensation')}
        </dd>
      </dl>
      <div className="pc-tablewrap">
        <table>
          <thead>
            <tr>
              <th>{L('Znak', 'Characteristic')}</th>
              <th>{L('Menovitá', 'Nominal')}</th>
              <th>{L('Tolerancia', 'Tolerance')}</th>
              <th>{L('Skutočná', 'Actual')}</th>
              <th>{L('Odchýlka', 'Deviation')}</th>
              <th>{L('V tolerancii', 'In tolerance')}</th>
            </tr>
          </thead>
          <tbody>
            {p.results.map((r) => {
              const c = cells(r);
              return (
                <tr key={r.id} className={r.ok ? '' : 'no'}>
                  <td>{charName(r)}</td>
                  <td>{c.nom}</td>
                  <td>{c.tol}</td>
                  <td>{c.act}</td>
                  <td>{c.dev}</td>
                  <td>
                    <TolBar r={r} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {p.note && (
        <p>
          <b>{L('Poznámka', 'Note')}:</b> {p.note}
        </p>
      )}
      <small>
        {L('Výučbová simulácia – nie je to skutočný protokol.', 'Training simulation – not a real report.')}
      </small>
    </article>
  );
}
