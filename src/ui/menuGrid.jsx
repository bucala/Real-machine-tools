// Zoznam strojov v menu: hľadanie, filter podľa technológie a karty s 3D náhľadom.
import { useState } from 'react';
import { L } from '../core/i18n';
import { filterMachines, techOptions } from '../core/menuFilter';

// náhľady vyrába scripts/previews.mjs; stroj bez náhľadu (alebo offline) ukáže čiarovú kresbu
const PREVIEWS = import.meta.glob('../assets/previews/*.webp', { eager: true, query: '?url', import: 'default' });
const previewOf = (id) => PREVIEWS[`../assets/previews/${id}.webp`];

function Preview({ m, first }) {
  const src = previewOf(m.id);
  const [bad, setBad] = useState(false);
  return (
    <div className={`card-art ${src && !bad ? 'has-photo' : ''}`}>
      {src && !bad ? (
        <img
          src={src}
          alt=""
          width="640"
          height="360"
          loading={first ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setBad(true)}
        />
      ) : (
        <m.Art />
      )}
    </div>
  );
}

function Card({ m, onOpen, className, first }) {
  const tx = m.t();
  return (
    <button type="button" className={`card ${className}`} onClick={() => onOpen(m.id)}>
      <Preview m={m} first={first} />
      <div className="card-body">
        <span className="card-meta">{tx.meta}</span>
        <span className="card-name">{tx.name}</span>
        <span className="text-sm muted" style={{ lineHeight: 1.45 }}>
          {tx.desc}
        </span>
        {tx.model && tx.model !== tx.name && (
          <span className="text-sm">
            <span className="muted">{L('Predloha', 'Modelled after')}:</span> <b>{tx.model}</b>
          </span>
        )}
        <span className="spec">
          {tx.specs.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </span>
        {tx.note && (
          <span className="text-xs" style={{ color: 'var(--warn)' }}>
            ⚠ {tx.note}
          </span>
        )}
        <span className="card-cta">{L('Spustiť simulátor →', 'Open simulator →')}</span>
      </div>
    </button>
  );
}

// machines = stroje tejto stránky, other = stroje druhej kategórie (pri hľadaní sa ponúknu ako odkazy)
export function MachineGrid({ machines, other = [], otherLabel, onOpen, gridClass, cardClass = '' }) {
  const [q, setQ] = useState('');
  const [tech, setTech] = useState('');
  const shown = filterMachines(machines, { q, tech }),
    also = q.trim() ? filterMachines(other, { q }) : [],
    options = techOptions(machines),
    active = !!(q.trim() || tech);
  const clear = () => {
    setQ('');
    setTech('');
  };
  return (
    <>
      <div className="menu-tools" role="search">
        <label className="menu-search">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setQ('');
              if (e.key === 'Enter' && shown.length === 1) onOpen(shown[0].id);
            }}
            placeholder={L('Hľadať stroj alebo model…', 'Search machine or model…')}
            aria-label={L('Hľadať stroj', 'Search machines')}
            autoComplete="off"
          />
        </label>
        {options.length > 1 && (
          <div className="menu-tech" role="group" aria-label={L('Technológia', 'Technology')}>
            <button type="button" className={tech ? '' : 'on'} aria-pressed={!tech} onClick={() => setTech('')}>
              {L('Všetky', 'All')} <span>{machines.length}</span>
            </button>
            {options.map(([k, name, n]) => (
              <button
                key={k}
                type="button"
                className={tech === k ? 'on' : ''}
                aria-pressed={tech === k}
                onClick={() => setTech(tech === k ? '' : k)}
              >
                {name} <span>{n}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="sr-only" role="status">
        {active ? `${L('Nájdené stroje', 'Machines found')}: ${shown.length + also.length}` : ''}
      </p>
      {also.length > 0 && (
        <p className="menu-also">
          <span className="muted">{otherLabel}:</span>
          {also.map((m) => (
            <button key={m.id} type="button" className="btn" onClick={() => onOpen(m.id)}>
              {m.t().name}
            </button>
          ))}
        </p>
      )}
      {shown.length > 0 ? (
        <div className={gridClass}>
          {shown.map((m, i) => (
            <Card key={m.id} m={m} onOpen={onOpen} className={cardClass} first={i < 3} />
          ))}
        </div>
      ) : (
        also.length === 0 && (
          <div className="menu-empty">
            <p>{L('Takýto stroj tu nie je.', 'No such machine here.')}</p>
            <button type="button" className="btn" onClick={clear}>
              {L('Zobraziť všetky stroje', 'Show all machines')}
            </button>
          </div>
        )
      )}
    </>
  );
}
