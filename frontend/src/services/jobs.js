async function getJobs(path, signal) {
  const response = await fetch(path, { signal });
  if (!response.ok) {
    const error = new Error('The job service is temporarily unavailable.');
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export const jobsApi = {
  async list(signal) {
    return (await getJobs('/api/jobs', signal)).jobs;
  },
  async detail(id, signal) {
    return (await getJobs(`/api/jobs/${encodeURIComponent(id)}`, signal)).job;
  },
};
