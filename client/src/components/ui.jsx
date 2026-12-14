export const Badge = ({ status }) => <span className={`badge ${status}`}>{status}</span>;

export const ErrorText = ({ error }) =>
  error ? <p className="error" role="alert">{error.message}</p> : null;

/** Shared loading, error and empty states. */
export function Loader({ query, empty, children }) {
  if (query.isPending) return <p>Loading…</p>;
  if (query.isError) return <ErrorText error={query.error} />;
  if (empty && query.data.length === 0) return <p>{empty}</p>;
  return children(query.data);
}
