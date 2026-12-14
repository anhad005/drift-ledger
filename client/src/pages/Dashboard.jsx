import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../api/client';
import { Badge, Loader } from '../components/ui';

const STATUSES = ['orphaned', 'drifting', 'claimed', 'healthy']; // most urgent first
const RANK = { high: 3, medium: 2, low: 1 };
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const unique = (values) => [...new Set(values.filter(Boolean))].sort();

export default function Dashboard() {
  const assets = useApi('/assets');
  const people = useApi('/people');
  const [filter, setFilter] = useState({ name: '', status: '', type: '', team: '' });
  const set = (key, value) => setFilter((current) => ({ ...current, [key]: value }));

  const personById = Object.fromEntries((people.data ?? []).map((p) => [p._id, p]));
  const teams = unique((people.data ?? []).map((p) => p.team));

  const ownerLabel = ({ ownerId }) => {
    if (!ownerId) return 'No owner';
    const owner = personById[ownerId];
    if (!owner) return 'Owner: …';
    return owner.active ? `Owner: ${owner.name}` : `${owner.name} (left)`;
  };

  const matches = (a) =>
    a.name.toLowerCase().includes(filter.name.trim().toLowerCase())
    && (!filter.status || a.status === filter.status)
    && (!filter.type || a.type === filter.type)
    && (!filter.team || personById[a.ownerId]?.team === filter.team);

  const byUrgency = (a, b) =>
    STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status)
    || RANK[b.criticality] - RANK[a.criticality]
    || b.score - a.score;

  return (
    <>
      <h1>Ownership overview</h1>
      <p className="lead">Which critical assets need someone to take responsibility?</p>

      <Loader query={assets} empty={<>No assets yet. <Link to="/assets/new">Add the first one</Link>.</>}>
        {(list) => {
          const rows = list.filter(matches).sort(byUrgency);

          return (
            <>
              <div className="counts">
                {STATUSES.map((s) => (
                  <button key={s} className={`count ${s}`} aria-pressed={filter.status === s}
                    onClick={() => set('status', filter.status === s ? '' : s)}>
                    <b>{list.filter((a) => a.status === s).length}</b> {s}
                  </button>
                ))}
              </div>

              <div className="bar">
                <input type="search" aria-label="Search by name" placeholder="Search by name"
                  value={filter.name} onChange={(e) => set('name', e.target.value)} />
                {[['type', unique(list.map((a) => a.type))], ['team', teams]].map(([key, options]) => (
                  <select key={key} aria-label={key} value={filter[key]} onChange={(e) => set(key, e.target.value)}>
                    <option value="">Any {key}</option>
                    {options.map((o) => <option key={o} value={o}>{capitalize(o)}</option>)}
                  </select>
                ))}
                <Link className="button" to="/assets/new">Add asset</Link>
              </div>

              {rows.length === 0 && <p>No assets match these filters.</p>}
              <ul className="ledger">
                {rows.map((a) => (
                  <li key={a._id} className={a.status}>
                    <span>
                      <Link to={`/assets/${a._id}`}>{a.name}</Link>
                      <small>{capitalize(a.type)} · {capitalize(a.criticality)}</small>
                    </span>
                    <span>
                      {ownerLabel(a)}
                      {a.reasons.length > 0 && <small>{a.reasons.join(' · ')}</small>}
                    </span>
                    <span>Risk {a.score}</span>
                    <Badge status={a.status} />
                  </li>
                ))}
              </ul>
            </>
          );
        }}
      </Loader>
    </>
  );
}