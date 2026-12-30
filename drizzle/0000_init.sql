CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text,
  locale text NOT NULL DEFAULT 'en',
  timezone text NOT NULL DEFAULT 'America/Bahia',
  kindle_email text,
  kindle_store text NOT NULL DEFAULT 'com.br',
  onboarding_step text NOT NULL DEFAULT 'interests',
  onboarded_at timestamptz,
  delivery_hour integer NOT NULL DEFAULT 6,
  delivery_minute integer NOT NULL DEFAULT 0,
  cadence text NOT NULL DEFAULT 'daily',
  weekly_day integer NOT NULL DEFAULT 1,
  reading_minutes integer NOT NULL DEFAULT 30,
  language text NOT NULL DEFAULT 'both',
  plan text NOT NULL DEFAULT 'free',
  topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  free_text text NOT NULL DEFAULT '',
  topic_weights jsonb NOT NULL DEFAULT '{}'::jsonb,
  source_weights jsonb NOT NULL DEFAULT '{}'::jsonb,
  last_sent_on text,
  edition_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS magic_links (
  id text PRIMARY KEY,
  email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sources (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  title text NOT NULL,
  url text NOT NULL,
  feed_url text,
  kind text NOT NULL DEFAULT 'rss',
  enabled boolean NOT NULL DEFAULT true,
  blocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS saved_items (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  url text NOT NULL,
  title text,
  note text,
  consumed_edition_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS articles (
  id text PRIMARY KEY,
  url text NOT NULL,
  title text NOT NULL,
  source text NOT NULL,
  author text,
  published_at timestamptz,
  html text,
  text text NOT NULL DEFAULT '',
  summary text,
  takeaways jsonb NOT NULL DEFAULT '[]'::jsonb,
  why text,
  image_url text,
  word_count integer NOT NULL DEFAULT 0,
  language text,
  embedding vector(128),
  fetched_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS articles_url_idx ON articles (url);

CREATE TABLE IF NOT EXISTS editions (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  edition_number integer NOT NULL,
  date_key text NOT NULL,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'ready',
  epub_key text,
  reading_minutes integer NOT NULL DEFAULT 0,
  preview_html text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  send_status text NOT NULL DEFAULT 'pending',
  send_error text
);

CREATE TABLE IF NOT EXISTS edition_articles (
  id text PRIMARY KEY,
  edition_id text NOT NULL,
  user_id text NOT NULL,
  article_id text NOT NULL,
  position integer NOT NULL,
  section text NOT NULL,
  why text NOT NULL,
  full_text boolean NOT NULL DEFAULT false,
  feedback text
);

CREATE TABLE IF NOT EXISTS deliveries (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  edition_id text NOT NULL,
  to_address text NOT NULL,
  from_address text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  provider_id text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback_events (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  edition_id text,
  article_id text,
  url text,
  vote text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS email_events (
  id text PRIMARY KEY,
  user_id text,
  kind text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS jobs (
  id text PRIMARY KEY,
  type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  run_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'queued',
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sent_urls (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  url text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS sent_urls_user_url ON sent_urls (user_id, url);

CREATE TABLE IF NOT EXISTS app_secrets (
  name text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS epub_files (
  key text PRIMARY KEY,
  bytes text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS weather_cache (
  id text PRIMARY KEY,
  timezone text NOT NULL,
  summary text NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
