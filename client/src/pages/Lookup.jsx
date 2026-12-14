import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../api/client';
import { Loader } from '../components/ui';

export default function Lookup() {
  const [term, setTerm] = useState('');
  const query = term.trim();
  const results = useApi(`/lookup?q=${encodeURIComponent(query)}`, { enabled: query.length >= 2 });

  return (
    <>
      <h1>Who to contact</h1>
      <input type="search" aria-label="Asset name" placeholder="Type an asset name"
        value={term} onChange={(e) => setTerm(e.target.value)} />
      {query.length >= 2 && (
        <Loader query={results} empty="No asset has that name.">
          {(rows) => (
            <ul>
              {rows.map(({ asset, contact, reason }) => (
                <li key={asset._id}>
                  <Link to={`/assets/${asset._id}`}>{asset.name}</Link>:{' '}
                  {contact ? <a href={`mailto:${contact.email}`}>{contact.name}</a> : 'No one available'}. {reason}
                </li>
              ))}
            </ul>
          )}
        </Loader>
      )}
    </>
  );
}
