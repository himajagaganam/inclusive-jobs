CREATE TABLE inclusive_jobs.resume_drafts (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  seeker_id integer NOT NULL REFERENCES inclusive_jobs.seeker_profiles(user_id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 100),
  template text NOT NULL CHECK (template IN ('classic', 'modern', 'skills')),
  language text NOT NULL CHECK (language IN ('en-IN', 'te-IN', 'hi-IN')),
  content jsonb NOT NULL CHECK (jsonb_typeof(content) = 'object' AND octet_length(content::text) <= 32768),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX resume_drafts_owner_recent_idx ON inclusive_jobs.resume_drafts(seeker_id, updated_at DESC, id DESC);
