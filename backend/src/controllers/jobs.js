import { findPublishedJob, listPublishedJobs } from '../services/jobs.js';

export function createJobControllers(service = { findPublishedJob, listPublishedJobs }) {
  return {
    async listJobs(_request, response) {
      response.json({ jobs: await service.listPublishedJobs() });
    },

    async getJob(request, response) {
      const { id } = request.params;
      if (!/^[1-9][0-9]*$/.test(id) || Number(id) > 2147483647) {
        return response.status(400).json({ error: 'Invalid job ID' });
      }
      const job = await service.findPublishedJob(Number(id));
      if (!job) return response.status(404).json({ error: 'Job not found' });
      return response.json({ job });
    },
  };
}
