CREATE TABLE inclusive_jobs.whatsapp_sessions (
  sender_hash text PRIMARY KEY CHECK (sender_hash ~ '^[0-9a-f]{64}$'),
  state jsonb CHECK (state IS NULL OR jsonb_typeof(state) = 'object'),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 minutes')
);

CREATE INDEX whatsapp_sessions_expiry_idx ON inclusive_jobs.whatsapp_sessions (expires_at);

CREATE TABLE inclusive_jobs.whatsapp_deliveries (
  delivery_hash text PRIMARY KEY CHECK (delivery_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '2 days')
);

CREATE INDEX whatsapp_deliveries_expiry_idx ON inclusive_jobs.whatsapp_deliveries (expires_at);
