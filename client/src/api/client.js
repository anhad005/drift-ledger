import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const actor = {
  get: () => localStorage.getItem('actorId') || '',
  set: (id) => localStorage.setItem('actorId', id),
};

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-User-Id': actor.get() },
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const { message, details = [] } = data?.error ?? {};
    const fields = details.map((d) => `${d.path}: ${d.message}`).join('; ');
    throw new Error([message || `Request failed (${res.status})`, fields].filter(Boolean).join('. '));
  }
  return data;
}

export const useApi = (path, options) =>
  useQuery({ queryKey: [path], queryFn: () => api(path), ...options });

/** Runs a write, then refreshes every query, since health is derived from shared data. */
export function useAction(onSuccess) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ path, ...options }) => api(path, options),
    onSuccess: (data) => {
      queryClient.invalidateQueries();
      onSuccess?.(data);
    },
  });
}
