import { useNavigate, useParams } from 'react-router-dom';
import { useAction, useApi } from '../api/client';
import { ErrorText, Loader } from '../components/ui';

const TYPES = ['service', 'job', 'domain', 'certificate', 'secret', 'document', 'other'];
const NUMBERS = ['ownerActivityShare', 'reviewEveryDays'];

export default function AssetForm() {
  const { id } = useParams();
  const people = useApi('/people');
  const existing = useApi(`/assets/${id}`, { enabled: !!id });
  const navigate = useNavigate();
  const save = useAction((saved) => navigate(`/assets/${saved._id}`));

  const submit = (event) => {
    event.preventDefault();
    const body = Object.fromEntries(
      [...new FormData(event.target)].map(([k, v]) => [k, v === '' ? null : NUMBERS.includes(k) ? Number(v) : v])
    );
    save.mutate({ path: id ? `/assets/${id}` : '/assets', method: id ? 'PATCH' : 'POST', body });
  };

  if (id && existing.isPending) return <p>Loading…</p>;

  return (
    <Loader query={people}>
      {(list) => {
        const a = existing.data ?? { type: 'service', criticality: 'medium', reviewEveryDays: 90 };
        const input = (name, label, props) => (
          <label>{label}<input name={name} defaultValue={a[name]?.toString().slice(0, props?.type === 'date' ? 10 : undefined) ?? ''} {...props} /></label>
        );
        const select = (name, label, options) => (
          <label>{label}
            <select name={name} defaultValue={a[name] ?? ''}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
          </label>
        );
        const owners = [['', 'Nobody'], ...list.filter((p) => p.active).map((p) => [p._id, p.name])];

        return (
          <form className="panel" onSubmit={submit}>
            <h1>{id ? 'Edit asset' : 'Add asset'}</h1>
            {input('name', 'Name', { required: true, maxLength: 80 })}
            {input('description', 'Description', { maxLength: 500 })}
            {select('type', 'Type', TYPES.map((t) => [t, t]))}
            {select('criticality', 'Criticality', ['low', 'medium', 'high'].map((t) => [t, t]))}
            {select('ownerId', 'Owner', owners)}
            {select('backupId', 'Backup', owners)}
            {input('ownerActivityShare', 'Owner’s share of recent work (%)', { type: 'number', min: 0, max: 100 })}
            {input('reviewEveryDays', 'Review every (days)', { type: 'number', min: 1, required: true })}
            {input('lastReviewedAt', 'Last reviewed', { type: 'date' })}
            {input('expiresAt', 'Expires', { type: 'date' })}
            {input('runbookUrl', 'Runbook link', { type: 'url' })}
            <ErrorText error={save.error || existing.error} />
            <button disabled={save.isPending}>Save asset</button>
          </form>
        );
      }}
    </Loader>
  );
}
