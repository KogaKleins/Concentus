\set ON_ERROR_STOP on

BEGIN;
GRANT USAGE ON SCHEMA concentus TO :"runtime_role";
GRANT SELECT, UPDATE (name, appearance, email_verified_at) ON concentus.accounts TO :"runtime_role";
GRANT SELECT, UPDATE (consumed_at) ON concentus.email_verifications TO :"runtime_role";
GRANT SELECT, INSERT, UPDATE (token_hash, last_seen_at, reauthenticated_at, revoked_at)
  ON concentus.identity_sessions TO :"runtime_role";
GRANT SELECT, INSERT, UPDATE ON concentus.identity_rate_limits TO :"runtime_role";
GRANT INSERT (actor_id, target_id, action, outcome, created_at)
  ON concentus.identity_events TO :"runtime_role";
COMMIT;
