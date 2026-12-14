import { useState } from 'react';
import { useAction, useApi } from '../api/client';
import { Badge, ErrorText, Loader } from '../components/ui';

export default function Departure() {
  const [personId, setPersonId] = useState('');
  const people = useApi('/people');
  const impact = useApi(`/people/${personId}/impact`, { enabled: !!personId });
  const depart = useAction(() => setPersonId(''));

  return (
    <>
      <h1>What breaks if someone leaves?</h1>
      <select aria-label="Person" value={personId} onChange={(e) => setPersonId(e.target.value)}>
        <option value="">Choose a person</option>
        {people.data?.filter((p) => p.active).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
      </select>
      <ErrorText error={people.error || depart.error} />
      {personId && (
        <Loader query={impact} empty="No assets would change status.">
          {(rows) => (
            <ul className="ledger">
              {rows.map((r) => (
                <li key={r.assetId} className={r.after}>
                  <span>{r.name}</span>
                  <span><Badge status={r.before} /> becomes <Badge status={r.after} /></span>
                  <span>Suggested successor: {r.successor?.name ?? 'none'}</span>
                </li>
              ))}
            </ul>
          )}
        </Loader>
      )}
      {personId && (
        <button disabled={depart.isPending || !impact.isSuccess}
          onClick={() => depart.mutate({ path: `/people/${personId}/depart`, method: 'POST' })}>
          Mark as departed
        </button>
      )}
    </>
  );
}
