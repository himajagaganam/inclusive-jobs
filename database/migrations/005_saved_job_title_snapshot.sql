ALTER TABLE inclusive_jobs.saved_jobs ADD COLUMN title_at_save text;

UPDATE inclusive_jobs.saved_jobs AS saved
SET title_at_save = job.title
FROM inclusive_jobs.jobs AS job
WHERE job.id = saved.job_id AND job.published_at IS NOT NULL
  AND job.publication_status IN ('published', 'paused', 'closed')
  AND job.moderation_status = 'visible';
