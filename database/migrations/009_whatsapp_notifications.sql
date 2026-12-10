CREATE TABLE inclusive_jobs.whatsapp_preferences (
  seeker_id integer PRIMARY KEY REFERENCES inclusive_jobs.seeker_profiles(user_id) ON DELETE CASCADE,
  phone_ciphertext text NOT NULL,
  phone_hash text NOT NULL,
  last_four text NOT NULL CHECK (last_four ~ '^[0-9]{4}$'),
  challenge_hash text UNIQUE,
  challenge_expires_at timestamptz,
  verified_at timestamptz,
  enabled_at timestamptz,
  consent_id uuid,
  language text NOT NULL DEFAULT 'en-IN' CHECK (language IN ('en-IN','te-IN','hi-IN')),
  categories text[] NOT NULL DEFAULT ARRAY['applications','interviews','offers','accommodations'],
  CHECK ((challenge_hash IS NULL) = (challenge_expires_at IS NULL)),
  CHECK ((enabled_at IS NULL) = (consent_id IS NULL)),
  CHECK (enabled_at IS NULL OR verified_at IS NOT NULL)
);
CREATE UNIQUE INDEX whatsapp_verified_phone_idx
  ON inclusive_jobs.whatsapp_preferences(phone_hash) WHERE verified_at IS NOT NULL;

CREATE TABLE inclusive_jobs.whatsapp_outbox (
  notification_id integer PRIMARY KEY REFERENCES inclusive_jobs.notifications(id) ON DELETE CASCADE,
  seeker_id integer NOT NULL REFERENCES inclusive_jobs.seeker_profiles(user_id) ON DELETE CASCADE,
  application_id integer NOT NULL REFERENCES inclusive_jobs.applications(id) ON DELETE CASCADE,
  consent_id uuid NOT NULL,
  category text NOT NULL,
  event_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','sending','sent','delivered','failed','cancelled')),
  attempts smallint NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 3),
  available_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  attempt_token uuid UNIQUE,
  provider_message_id text UNIQUE
);
CREATE INDEX whatsapp_outbox_pending_idx ON inclusive_jobs.whatsapp_outbox(available_at,notification_id) WHERE status='pending';
CREATE INDEX whatsapp_outbox_owner_idx ON inclusive_jobs.whatsapp_outbox(seeker_id,notification_id DESC);
