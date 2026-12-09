import { useEffect, useState } from 'react';
import { jobsApi } from '../services/jobs.js';

export function useJobs(id, enabled = true) {
  const [result, setResult] = useState(null);
  const [request, setRequest] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    const fetchJobs = id === undefined ? jobsApi.list(controller.signal) : jobsApi.detail(id, controller.signal);
    fetchJobs.then(data => {
      if (!controller.signal.aborted) setResult({ id, request, data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ id, request, error });
    });
    return () => controller.abort();
  }, [id, request, enabled]);

  const current = result?.id === id && result?.request === request ? result : null;
  return { data: current?.data, error: current?.error, loading: enabled && !current, retry: () => setRequest(count => count + 1) };
}
