import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { actor, useAction, useApi } from '../api/client';
import { Badge, ErrorText, Loader } from '../components/ui';

export default function AssetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const asset = useApi(`/assets/${id}`);
  const people = useApi('/people');
  const action = useAction();
  const remove = useAction(() => navigate('/'));

  const nameOf = (pid) => people.data?.find((p) => p._id === pid)?.name ?? 'Nobody';
  const post = (step, body) => action.mutate({ path: `/assets/${id}/${step}`, method: 'POST', body });

  return (
    <Loader query={asset}>
      {(a) => (
        <>
          <h1>{a.name} <Badge status={a.status} /></h1>
          <p>{a.description}</p>
          <p>Owner: {nameOf(a.ownerId)}. Backup: {nameOf(a.backupId)}.</p>
          {/^https?:\/\//i.test(a.runbookUrl) && <a href={a.runbookUrl} target="_blank" rel="noreferrer">Open runbook</a>}

          <h2>Risk score {a.score}</h2>
          <ul>{a.reasons.length ? a.reasons.map((r) => <li key={r}>{r}</li>) : <li>No risk signals.</li>}</ul>

          <h2>Ownership</h2>
          <Workflow asset={a} people={people.data ?? []} nameOf={nameOf} post={post} busy={action.isPending} />
          <ErrorText error={action.error || remove.error} />

          <h2>History</h2>
          <ul>
            {[...a.history].reverse().map((h, i) => (
              <li key={i}>{new Date(h.at).toLocaleString()}: {nameOf(h.actorId)}, {h.type}. {h.detail}</li>
            ))}
          </ul>
          <div className="bar">
            <Link className="button" to="edit">Edit asset</Link>
            <button disabled={remove.isPending} onClick={() => remove.mutate({ path: `/assets/${id}`, method: 'DELETE' })}>
              Delete asset
            </button>
          </div>
        </>
      )}
    </Loader>
  );
}

/** Shows only the next step that is allowed. The server still enforces every rule. */
function Workflow({ asset, people, nameOf, post, busy }) {
  const [form, setForm] = useState({ accessConfirmed: false, docsReviewed: false, backupId: '' });
  const { claim, status } = asset;
  const me = actor.get();

  if (!me) return <p>Choose who you are in “Acting as” to take action.</p>;
  if (status === 'healthy') return <p>Nothing to do.</p>;
  if (status !== 'claimed') return <button disabled={busy} onClick={() => post('claim')}>Claim asset</button>;

  const mine = claim.by === me;
  const isLead = people.find((p) => p._id === me)?.role === 'lead';
  const check = (key, label) => (
    <label><input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} /> {label}</label>
  );

  return (
    <div className="panel">
      <p>Claimed by {nameOf(claim.by)} until {new Date(claim.expiresAt).toLocaleString()}.</p>
      {mine && !claim.handover && (
        <>
          {check('accessConfirmed', 'I have the access I need')}
          {check('docsReviewed', 'I have reviewed the docs')}
          <select aria-label="Backup" value={form.backupId} onChange={(e) => setForm({ ...form, backupId: e.target.value })}>
            <option value="">Choose a backup</option>
            {people.filter((p) => p.active && p._id !== me).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <button disabled={busy || !form.accessConfirmed || !form.docsReviewed || !form.backupId}
            onClick={() => post('handover', form)}>Submit handover</button>
        </>
      )}
      {claim.handover && <p>Handover submitted. Backup: {nameOf(claim.handover.backupId)}.</p>}
      {claim.handover && !mine && <button disabled={busy} onClick={() => post('approve')}>Approve handover</button>}
      {(mine || isLead) && <button disabled={busy} onClick={() => post('release')}>Release claim</button>}
    </div>
  );
}
