import { useEffect, useState } from 'react';
import { dashboardRequest } from '../services/dashboard.js';

export function useDashboardData(path) {
  const [result, setResult] = useState(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    dashboardRequest(path, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setResult({ path, version, data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ path, version, error: error.message });
    });
    return () => controller.abort();
  }, [path, version]);
  const current = result?.path === path && result?.version === version ? result : null;
  return { data: current?.data, error: current?.error, loading: !!path && !current, reload: () => setVersion(value => value + 1) };
}

export function useDashboardAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function run(work, success = 'Changes saved.') {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
      setNotice(success);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, notice, run };
}
