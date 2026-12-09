ALTER TABLE inclusive_jobs.users ADD COLUMN full_name text;
ALTER TABLE inclusive_jobs.users ADD CONSTRAINT users_full_name_check
  CHECK (full_name IS NULL OR char_length(btrim(full_name)) BETWEEN 1 AND 120);
