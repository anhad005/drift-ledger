import { useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { actor, useApi } from './api/client';
import Dashboard from './pages/Dashboard.jsx';
import AssetDetail from './pages/AssetDetail';
import AssetForm from './pages/AssetForm';
import Departure from './pages/Departure';
import Lookup from './pages/Lookup';
import ImportAssets from './pages/ImportAssets';

export default function App() {
  const [actorId, setActorId] = useState(actor.get);
  const people = useApi('/people');
  const queryClient = useQueryClient();

  const switchActor = (id) => {
    actor.set(id);
    setActorId(id);
    queryClient.invalidateQueries();
  };

  return (
    <>
      <header>
        <strong>Drift Ledger</strong>
        <nav>
          <NavLink to="/" end>Assets</NavLink>
          <NavLink to="/departure">Departure</NavLink>
          <NavLink to="/lookup">Who to contact</NavLink>
          <NavLink to="/assets/import">Import CSV</NavLink>
        </nav>
        <label>
          Acting as
          <select value={actorId} onChange={(e) => switchActor(e.target.value)}>
            <option value="">Choose a person</option>
            {people.data?.filter((p) => p.active).map((p) => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
        </label>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/assets/new" element={<AssetForm />} />
          <Route path="/assets/:id" element={<AssetDetail />} />
          <Route path="/assets/:id/edit" element={<AssetForm />} />
          <Route path="/departure" element={<Departure />} />
          <Route path="/lookup" element={<Lookup />} />
          <Route path="*" element={<p>Page not found.</p>} />
          <Route path="/assets/import" element={<ImportAssets />} />
        </Routes>
      </main>
    </>
  );
}
