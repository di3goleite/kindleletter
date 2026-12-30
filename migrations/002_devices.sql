ALTER TABLE users ADD COLUMN IF NOT EXISTS device_type text NOT NULL DEFAULT 'kindle';
ALTER TABLE users ADD COLUMN IF NOT EXISTS layout_preset text NOT NULL DEFAULT 'standard';
ALTER TABLE users ADD COLUMN IF NOT EXISTS kobo_email text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS kobo_channel text NOT NULL DEFAULT 'email';
ALTER TABLE users ADD COLUMN IF NOT EXISTS opds_token text;

ALTER TABLE editions ADD COLUMN IF NOT EXISTS layout_preset text NOT NULL DEFAULT 'standard';

ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'kindle_email';
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS format text NOT NULL DEFAULT 'epub';

CREATE TABLE IF NOT EXISTS device_targets (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  device_type text NOT NULL,
  label text,
  email text,
  channel text NOT NULL DEFAULT 'email',
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS device_targets_user_idx ON device_targets (user_id);

CREATE TABLE IF NOT EXISTS cloud_accounts (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  provider text NOT NULL,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  folder_path text,
  mock boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS cloud_accounts_user_provider ON cloud_accounts (user_id, provider);

CREATE UNIQUE INDEX IF NOT EXISTS users_opds_token_idx ON users (opds_token);
