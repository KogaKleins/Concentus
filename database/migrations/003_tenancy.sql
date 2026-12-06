CREATE TABLE concentus.organizations (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  monogram text CHECK (length(monogram) BETWEEN 1 AND 3),
  preset text NOT NULL DEFAULT 'concentus' CHECK (preset IN ('concentus', 'alto', 'ossa')),
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE concentus.memberships (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES concentus.organizations(id),
  account_id uuid NOT NULL REFERENCES concentus.accounts(id),
  active boolean NOT NULL DEFAULT true,
  UNIQUE (organization_id, account_id),
  UNIQUE (organization_id, id)
);

CREATE TABLE concentus.membership_roles (
  organization_id uuid NOT NULL,
  membership_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN (
    'organization_admin', 'member_manager', 'library_manager',
    'communication_manager', 'contextual_leader', 'member'
  )),
  PRIMARY KEY (organization_id, membership_id, role),
  FOREIGN KEY (organization_id, membership_id)
    REFERENCES concentus.memberships(organization_id, id)
);

CREATE INDEX organization_name_order ON concentus.organizations (name COLLATE "C", id);
CREATE INDEX membership_active_account ON concentus.memberships (account_id, organization_id) WHERE active;
CREATE INDEX membership_admin
  ON concentus.membership_roles (organization_id, membership_id) WHERE role = 'organization_admin';

CREATE TABLE concentus.platform_gate (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  bootstrap_completed boolean NOT NULL DEFAULT false,
  bootstrap_account_id uuid REFERENCES concentus.accounts(id),
  bootstrap_hash text CHECK (length(bootstrap_hash) = 64),
  bootstrap_expires_at timestamptz,
  CHECK ((bootstrap_account_id IS NULL) = (bootstrap_hash IS NULL)),
  CHECK ((bootstrap_hash IS NULL) = (bootstrap_expires_at IS NULL)),
  CHECK (NOT bootstrap_completed OR bootstrap_hash IS NULL)
);
INSERT INTO concentus.platform_gate DEFAULT VALUES;

CREATE TABLE concentus.platform_administrators (
  account_id uuid PRIMARY KEY REFERENCES concentus.accounts(id),
  state text NOT NULL CHECK (state IN ('pending', 'active', 'revoked')),
  version uuid NOT NULL DEFAULT gen_random_uuid()
);

CREATE TABLE concentus.platform_factors (
  account_id uuid PRIMARY KEY REFERENCES concentus.platform_administrators(account_id),
  version uuid NOT NULL UNIQUE,
  secret text NOT NULL,
  last_step bigint NOT NULL CHECK (last_step >= 0)
);

CREATE TABLE concentus.platform_proofs (
  session_id uuid PRIMARY KEY REFERENCES concentus.identity_sessions(id),
  account_id uuid NOT NULL REFERENCES concentus.accounts(id),
  factor_id uuid NOT NULL,
  sensitive_at timestamptz
);

CREATE TABLE concentus.platform_enrollments (
  id uuid PRIMARY KEY,
  session_id uuid UNIQUE NOT NULL REFERENCES concentus.identity_sessions(id),
  account_id uuid NOT NULL REFERENCES concentus.accounts(id),
  kind text NOT NULL CHECK (kind IN ('bootstrap', 'grant', 'recover', 'replace')),
  secret text NOT NULL,
  authorization_hash text,
  factor_id uuid,
  grant_id uuid,
  expires_at timestamptz NOT NULL
);

CREATE TABLE concentus.platform_recovery_codes (
  account_id uuid NOT NULL REFERENCES concentus.platform_administrators(account_id),
  code_hash text NOT NULL CHECK (length(code_hash) = 64),
  PRIMARY KEY (account_id, code_hash)
);

CREATE TABLE concentus.administration_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid,
  tenant_id uuid,
  action text NOT NULL CHECK (action IN (
    'bootstrap_issue', 'organization_create', 'organization_status', 'organization_settings',
    'membership_roles', 'membership_status', 'platform_grant', 'platform_status',
    'mfa_enroll', 'mfa_confirm', 'mfa_verify', 'mfa_recover', 'mfa_replace', 'recovery_codes'
  )),
  target_id uuid,
  outcome text NOT NULL CHECK (outcome IN ('success', 'denied', 'throttled')),
  created_at timestamptz NOT NULL
);

CREATE FUNCTION concentus.context_id(setting text) RETURNS uuid
LANGUAGE sql STABLE SET search_path = pg_catalog, pg_temp
AS $$
  SELECT CASE WHEN value ~ '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$'
    THEN value::uuid END
  FROM pg_catalog.current_setting(setting, true) AS value;
$$;

ALTER TABLE concentus.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE concentus.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE concentus.membership_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY organization_context ON concentus.organizations
  USING (id = concentus.context_id('concentus.organization_id'))
  WITH CHECK (id = concentus.context_id('concentus.organization_id'));

CREATE POLICY membership_context ON concentus.memberships
  USING (organization_id = concentus.context_id('concentus.organization_id'))
  WITH CHECK (organization_id = concentus.context_id('concentus.organization_id'));

CREATE POLICY membership_role_context ON concentus.membership_roles
  USING (organization_id = concentus.context_id('concentus.organization_id'))
  WITH CHECK (organization_id = concentus.context_id('concentus.organization_id'));

CREATE FUNCTION concentus.platform_authorized(sensitive boolean) RETURNS boolean
LANGUAGE sql STABLE SET search_path = pg_catalog, pg_temp
AS $$
  WITH request_time AS (
    SELECT coalesce(nullif(current_setting('concentus.authorization_time', true), '')::timestamptz,
      statement_timestamp()) AS at
  )
  SELECT EXISTS (
    SELECT 1
    FROM concentus.identity_sessions AS s
    JOIN concentus.platform_administrators AS a USING (account_id)
    JOIN concentus.platform_factors AS f USING (account_id)
    JOIN concentus.platform_proofs AS p
      ON p.session_id = s.id AND p.account_id = s.account_id AND p.factor_id = f.version
    CROSS JOIN request_time t
    WHERE s.id = concentus.context_id('concentus.session_id')
      AND s.account_id = concentus.context_id('concentus.account_id')
      AND NOT s.remember AND s.revoked_at IS NULL
      AND s.expires_at > t.at
      AND s.last_seen_at > t.at - interval '2 hours'
      AND a.state = 'active'
      AND (NOT sensitive OR p.sensitive_at > t.at - interval '5 minutes')
  );
$$;

CREATE FUNCTION concentus.own_organizations(candidate uuid, page_size integer, page_offset integer)
RETURNS TABLE(id uuid, name text, monogram text, preset text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  SELECT o.id, o.name, o.monogram, o.preset
  FROM concentus.memberships AS m
  JOIN concentus.organizations AS o ON o.id = m.organization_id
  WHERE m.account_id = concentus.context_id('concentus.account_id')
    AND m.active AND o.active AND (candidate IS NULL OR o.id = candidate)
  ORDER BY o.name COLLATE "C", o.id
  LIMIT least(greatest(page_size, 1), 51) OFFSET greatest(page_offset, 0);
$$;

CREATE FUNCTION concentus.platform_organizations(page_size integer, page_offset integer)
RETURNS TABLE(id uuid, name text, monogram text, preset text, active boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  SELECT o.id, o.name, o.monogram, o.preset, o.active
  FROM concentus.organizations AS o
  WHERE concentus.platform_authorized(false)
  ORDER BY o.name COLLATE "C", o.id
  LIMIT least(greatest(page_size, 1), 51) OFFSET greatest(page_offset, 0);
$$;

CREATE FUNCTION concentus.platform_create_organization(
  org_id uuid, org_name text, org_monogram text, first_link uuid, administrator uuid
) RETURNS TABLE(id uuid, name text, monogram text, preset text, active boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
  IF NOT concentus.platform_authorized(true) OR NOT EXISTS (
    SELECT 1 FROM concentus.accounts AS a WHERE a.id = administrator AND a.email_verified_at IS NOT NULL
  ) THEN
    RETURN;
  END IF;
  INSERT INTO concentus.organizations (id, name, monogram) VALUES (org_id, org_name, org_monogram);
  INSERT INTO concentus.memberships (id, organization_id, account_id)
    VALUES (first_link, org_id, administrator);
  INSERT INTO concentus.membership_roles (organization_id, membership_id, role)
    VALUES (org_id, first_link, 'organization_admin');
  RETURN QUERY
    SELECT o.id, o.name, o.monogram, o.preset, o.active
    FROM concentus.organizations AS o WHERE o.id = org_id;
END;
$$;

CREATE FUNCTION concentus.platform_lock_organization(org_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM concentus.organizations AS o
    WHERE o.id = org_id AND concentus.platform_authorized(true)
    FOR UPDATE OF o
  );
$$;

CREATE FUNCTION concentus.platform_organization_status(org_id uuid, new_status boolean)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  WITH changed AS (
    UPDATE concentus.organizations AS o SET active = new_status
    WHERE o.id = org_id AND concentus.platform_authorized(true)
    RETURNING o.id
  )
  SELECT EXISTS (SELECT 1 FROM changed);
$$;

CREATE FUNCTION concentus.bootstrap_matches(candidate_hash text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM concentus.platform_gate AS g
    WHERE NOT g.bootstrap_completed
      AND g.bootstrap_account_id = concentus.context_id('concentus.account_id')
      AND g.bootstrap_hash = candidate_hash AND g.bootstrap_expires_at > statement_timestamp()
  );
$$;

CREATE FUNCTION concentus.bootstrap_finish(candidate_hash text)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  WITH completed AS (
    UPDATE concentus.platform_gate SET bootstrap_completed = true,
      bootstrap_hash = NULL, bootstrap_account_id = NULL, bootstrap_expires_at = NULL
    WHERE singleton AND concentus.bootstrap_matches(candidate_hash)
    RETURNING singleton
  )
  SELECT EXISTS (SELECT 1 FROM completed);
$$;

REVOKE EXECUTE ON FUNCTION
  concentus.own_organizations(uuid, integer, integer),
  concentus.platform_organizations(integer, integer),
  concentus.platform_create_organization(uuid, text, text, uuid, uuid),
  concentus.platform_lock_organization(uuid),
  concentus.platform_organization_status(uuid, boolean),
  concentus.bootstrap_matches(text), concentus.bootstrap_finish(text)
FROM PUBLIC;
