async function request(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`/api/auth/${path}`, {
    method,
    signal,
    credentials: 'same-origin',
    ...(body && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (response.status === 204) return undefined;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error || 'Unable to complete the request.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export const authApi = {
  me: signal => request('me', { signal }),
  login: fields => request('login', { method: 'POST', body: fields }),
  register: fields => request('register', { method: 'POST', body: fields }),
  logout: () => request('logout', { method: 'POST', body: {} }),
};
