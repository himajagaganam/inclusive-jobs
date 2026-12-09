export async function dashboardRequest(path, { method = 'GET', data, signal } = {}) {
  const request = { method, signal, credentials: 'same-origin', cache: 'no-store' };
  if (method !== 'GET') {
    request.headers = { 'Content-Type': 'application/json' };
    request.body = JSON.stringify(data ?? {});
  }
  const response = await fetch(`/api${path}`, request);
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || 'Unable to complete the request.');
  return result;
}
