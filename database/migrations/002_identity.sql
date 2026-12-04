CREATE TABLE concentus.accounts (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND length(email) <= 254),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  password_hash text NOT NULL CHECK (password_hash LIKE '$argon2id$%'),
  email_verified_at timestamptz,
  appearance text NOT NULL DEFAULT 'system' CHECK (appearance IN ('light', 'dark', 'system')),
  created_at timestamptz NOT NULL
);

CREATE TABLE concentus.email_verifications (
  token_hash text PRIMARY KEY CHECK (length(token_hash) = 64),
  account_id uuid NOT NULL UNIQUE REFERENCES concentus.accounts(id),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz
);

CREATE TABLE concentus.identity_sessions (
  id uuid PRIMARY KEY,
  token_hash text NOT NULL UNIQUE CHECK (length(token_hash) = 64),
  account_id uuid NOT NULL REFERENCES concentus.accounts(id),
  remember boolean NOT NULL,
  created_at timestamptz NOT NULL,
  last_seen_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  reauthenticated_at timestamptz,
  revoked_at timestamptz
);

CREATE INDEX identity_sessions_account_active
  ON concentus.identity_sessions(account_id, created_at DESC, id)
  WHERE revoked_at IS NULL;

CREATE TABLE concentus.identity_rate_limits (
  scope text NOT NULL,
  key text NOT NULL CHECK (length(key) = 64),
  window_started_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts > 0),
  PRIMARY KEY (scope, key)
);

CREATE TABLE concentus.identity_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid,
  target_id uuid,
  tenant_id uuid CHECK (tenant_id IS NULL),
  action text NOT NULL CHECK (action IN (
    'provision', 'verify', 'login', 'logout', 'reauthenticate', 'revoke_session',
    'update_profile', 'update_appearance'
  )),
  outcome text NOT NULL CHECK (outcome IN ('success', 'denied', 'throttled')),
  created_at timestamptz NOT NULL
);
