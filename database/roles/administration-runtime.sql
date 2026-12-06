\set ON_ERROR_STOP on
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'concentus_administration_definer') THEN
    CREATE ROLE concentus_administration_definer NOLOGIN NOSUPERUSER NOBYPASSRLS;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'concentus_administration_definer'
      AND (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)
  ) OR EXISTS (
    SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid = m.member
    WHERE r.rolname = 'concentus_administration_definer'
  ) THEN
    RAISE EXCEPTION 'O proprietário técnico precisa ser um papel restrito.';
  END IF;
END
$$;

GRANT USAGE ON SCHEMA concentus TO concentus_administration_definer;
GRANT SELECT (id, email_verified_at) ON concentus.accounts TO concentus_administration_definer;
GRANT SELECT (id, account_id, remember, revoked_at, expires_at, last_seen_at)
  ON concentus.identity_sessions TO concentus_administration_definer;
GRANT SELECT (account_id, state) ON concentus.platform_administrators TO concentus_administration_definer;
GRANT SELECT (account_id, version) ON concentus.platform_factors TO concentus_administration_definer;
GRANT SELECT ON concentus.platform_proofs, concentus.platform_gate TO concentus_administration_definer;
GRANT UPDATE (bootstrap_completed, bootstrap_hash, bootstrap_account_id, bootstrap_expires_at)
  ON concentus.platform_gate TO concentus_administration_definer;
GRANT SELECT, INSERT (id, name, monogram), UPDATE (active)
  ON concentus.organizations TO concentus_administration_definer;
GRANT SELECT (organization_id, account_id, active), INSERT (id, organization_id, account_id)
  ON concentus.memberships TO concentus_administration_definer;
GRANT INSERT (organization_id, membership_id, role)
  ON concentus.membership_roles TO concentus_administration_definer;

DROP POLICY IF EXISTS directory_organizations ON concentus.organizations;
DROP POLICY IF EXISTS directory_memberships ON concentus.memberships;
DROP POLICY IF EXISTS platform_create ON concentus.organizations;
DROP POLICY IF EXISTS platform_status ON concentus.organizations;
DROP POLICY IF EXISTS platform_first_link ON concentus.memberships;
DROP POLICY IF EXISTS platform_first_role ON concentus.membership_roles;

CREATE POLICY directory_organizations ON concentus.organizations
  FOR SELECT TO concentus_administration_definer USING (true);
CREATE POLICY directory_memberships ON concentus.memberships
  FOR SELECT TO concentus_administration_definer
  USING (account_id = concentus.context_id('concentus.account_id'));
CREATE POLICY platform_create ON concentus.organizations
  FOR INSERT TO concentus_administration_definer WITH CHECK (concentus.platform_authorized(true));
CREATE POLICY platform_status ON concentus.organizations
  FOR UPDATE TO concentus_administration_definer
  USING (concentus.platform_authorized(true)) WITH CHECK (concentus.platform_authorized(true));
CREATE POLICY platform_first_link ON concentus.memberships
  FOR INSERT TO concentus_administration_definer WITH CHECK (concentus.platform_authorized(true));
CREATE POLICY platform_first_role ON concentus.membership_roles
  FOR INSERT TO concentus_administration_definer
  WITH CHECK (role = 'organization_admin' AND concentus.platform_authorized(true));

ALTER FUNCTION concentus.own_organizations(uuid, integer, integer) OWNER TO concentus_administration_definer;
ALTER FUNCTION concentus.platform_organizations(integer, integer) OWNER TO concentus_administration_definer;
ALTER FUNCTION concentus.platform_create_organization(uuid, text, text, uuid, uuid) OWNER TO concentus_administration_definer;
ALTER FUNCTION concentus.platform_lock_organization(uuid) OWNER TO concentus_administration_definer;
ALTER FUNCTION concentus.platform_organization_status(uuid, boolean) OWNER TO concentus_administration_definer;
ALTER FUNCTION concentus.bootstrap_matches(text) OWNER TO concentus_administration_definer;
ALTER FUNCTION concentus.bootstrap_finish(text) OWNER TO concentus_administration_definer;

GRANT EXECUTE ON FUNCTION
  concentus.own_organizations(uuid, integer, integer),
  concentus.platform_organizations(integer, integer),
  concentus.platform_create_organization(uuid, text, text, uuid, uuid),
  concentus.platform_lock_organization(uuid),
  concentus.platform_organization_status(uuid, boolean),
  concentus.bootstrap_matches(text), concentus.bootstrap_finish(text)
TO :"runtime_role";

GRANT SELECT, UPDATE (name, monogram, preset) ON concentus.organizations TO :"runtime_role";
GRANT SELECT, UPDATE (active) ON concentus.memberships TO :"runtime_role";
GRANT SELECT, INSERT, DELETE ON concentus.membership_roles TO :"runtime_role";
GRANT SELECT (singleton, bootstrap_completed, bootstrap_account_id, bootstrap_expires_at),
  UPDATE (singleton) ON concentus.platform_gate TO :"runtime_role";
GRANT SELECT, INSERT, UPDATE (state, version) ON concentus.platform_administrators TO :"runtime_role";
GRANT SELECT, INSERT, UPDATE ON concentus.platform_factors, concentus.platform_proofs TO :"runtime_role";
GRANT SELECT, INSERT, UPDATE, DELETE ON concentus.platform_enrollments TO :"runtime_role";
GRANT SELECT, INSERT, DELETE ON concentus.platform_recovery_codes TO :"runtime_role";
GRANT INSERT (actor_id, tenant_id, action, target_id, outcome, created_at)
  ON concentus.administration_events TO :"runtime_role";

\if :{?audit_role}
GRANT USAGE ON SCHEMA concentus TO :"audit_role";
GRANT SELECT ON concentus.administration_events TO :"audit_role";
\endif

\if :{?bootstrap_role}
GRANT USAGE ON SCHEMA concentus TO :"bootstrap_role";
GRANT SELECT (id, email_verified_at) ON concentus.accounts TO :"bootstrap_role";
GRANT SELECT (singleton, bootstrap_completed), UPDATE (bootstrap_account_id, bootstrap_hash, bootstrap_expires_at)
  ON concentus.platform_gate TO :"bootstrap_role";
GRANT INSERT (actor_id, tenant_id, action, target_id, outcome, created_at)
  ON concentus.administration_events TO :"bootstrap_role";
\endif

COMMIT;
