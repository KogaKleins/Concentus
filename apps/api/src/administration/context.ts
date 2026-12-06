import { sql } from 'kysely';
import type { IdentityDatabase } from '../identity/database.js';
import type { Authorized, IdentityService } from '../identity/identity-service.js';
import { capabilities, type Capability } from './capabilities.js';
import type { InstitutionalRole } from './contracts.js';

type Action =
  | 'bootstrap_issue'
  | 'organization_create'
  | 'organization_status'
  | 'organization_settings'
  | 'membership_roles'
  | 'membership_status'
  | 'platform_grant'
  | 'platform_status'
  | 'mfa_enroll'
  | 'mfa_confirm'
  | 'mfa_verify'
  | 'mfa_recover'
  | 'mfa_replace'
  | 'recovery_codes';

type Scope = {
  organization?: string;
  capability?: Capability;
  platform?: 'mfa' | 'verified' | 'sensitive';
  exclusive?: boolean;
  action?: Action;
  target?: string;
  tenant?: string;
  rateAddress?: string;
};

export class AdministrationFailure extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}

export function unauthorized(): never {
  throw new AdministrationFailure(401, 'unauthorized', 'Entre para continuar.');
}

export function forbidden(): never {
  throw new AdministrationFailure(
    403,
    'forbidden',
    'Esta ação não está disponível para sua conta.',
  );
}

export function unavailable(): never {
  throw new AdministrationFailure(
    404,
    'organization_unavailable',
    'Organização ou registro indisponível.',
  );
}

export function lastAdministrator(): never {
  throw new AdministrationFailure(
    409,
    'last_administrator',
    'Mantenha pelo menos um administrador ativo.',
  );
}

export function invalidAdministrator(): never {
  throw new AdministrationFailure(
    400,
    'invalid_administrator',
    'Indique a referência de uma conta verificada.',
  );
}

const reauthenticationRequired = () => {
  throw new AdministrationFailure(
    403,
    'reauthentication_required',
    'Confirme sua senha e o código do autenticador.',
  );
};

export async function recordAdministration(
  database: IdentityDatabase,
  action: Action,
  outcome: 'success' | 'denied' | 'throttled',
  actor: string | null,
  tenant: string | null,
  target: string | null,
) {
  await sql`
    insert into concentus.administration_events (actor_id, tenant_id, action, target_id, outcome, created_at)
    values (${actor}, ${tenant}, ${action}, ${target}, ${outcome}, clock_timestamp())
  `.execute(database);
}

export async function platformAuthorized(database: IdentityDatabase, sensitive: boolean) {
  const result = await sql<{ allowed: boolean }>`
    select concentus.platform_authorized(${sensitive}) as allowed
  `.execute(database);
  return result.rows[0]?.allowed === true;
}

async function authorizationTime(database: IdentityDatabase) {
  const now = new Date();
  await sql`select set_config('concentus.authorization_time', ${now.toISOString()}, true)`.execute(
    database,
  );
  return now;
}

export type AdministrativeSession = Authorized & {
  roles: InstitutionalRole[];
  recordTarget: (target: string, tenant?: string) => void;
};

export class AdministrationContext {
  private readonly encryptionKey: Buffer | null;
  private enabled = false;

  constructor(readonly identity: IdentityService) {
    const key = process.env.CONCENTUS_TOTP_KEY;
    this.encryptionKey = key && /^[a-f0-9]{64}$/i.test(key) ? Buffer.from(key, 'hex') : null;
  }

  get key() {
    if (!this.encryptionKey) {
      throw new AdministrationFailure(503, 'mfa_unavailable', 'O autenticador está indisponível.');
    }
    return this.encryptionKey;
  }

  async onModuleInit() {
    const { rows } = await sql<{ enabled: boolean; privileged: boolean }>`
      select coalesce(has_table_privilege(to_regclass('concentus.organizations'), 'SELECT'), false) as enabled,
        coalesce((
          select r.rolsuper or r.rolbypassrls or r.rolcreaterole or exists (
            select 1 from pg_roles as elevated
            where (elevated.rolsuper or elevated.rolbypassrls
              or elevated.rolname = 'concentus_administration_definer')
              and pg_has_role(elevated.oid, 'MEMBER')
        ) or coalesce(has_any_column_privilege(
          to_regclass('concentus.administration_events'), 'SELECT, UPDATE'), false)
          or coalesce(has_table_privilege(
            to_regclass('concentus.administration_events'), 'DELETE, TRUNCATE'), false)
          or coalesce(has_column_privilege(
            to_regclass('concentus.platform_gate'), 'bootstrap_hash', 'UPDATE'), false)
          or exists (
            select 1 from pg_class as c join pg_namespace as n on n.oid = c.relnamespace
            where n.nspname = 'concentus' and c.relkind = 'r' and pg_has_role(c.relowner, 'MEMBER')
          ) from pg_roles as r where r.rolname = current_user
        ), true) as privileged
    `.execute(this.identity.database);
    const state = rows[0];
    if (!state?.enabled) return;
    if (
      state.privileged ||
      !this.encryptionKey ||
      this.encryptionKey.equals(this.identity.config.secret)
    ) {
      await this.identity.database.destroy();
      throw new Error('A administração exige papel restrito e chave TOTP própria.');
    }
    this.enabled = true;
  }

  private async throttle(token: string, address: string, action: Action) {
    const limit = await this.identity.withSession(token, async ({ database, account, now }) => {
      const result =
        (await this.identity.limit(database, 'platform-mfa-address', address, 40, now)) ??
        (await this.identity.limit(database, 'platform-mfa-account', account.id, 8, now));
      if (result) {
        await recordAdministration(database, action, 'throttled', account.id, null, account.id);
      }
      return { result };
    });
    if (!limit) return unauthorized();
    if (limit.result) {
      throw new AdministrationFailure(
        429,
        'rate_limited',
        'Muitas tentativas. Tente mais tarde.',
        limit.result.retryAfter,
      );
    }
  }

  async run<T>(
    token: string | undefined,
    scope: Scope,
    operation: (session: AdministrativeSession) => Promise<T>,
  ): Promise<T> {
    if (!token) return unauthorized();
    if (!this.enabled) {
      throw new AdministrationFailure(
        503,
        'administration_unavailable',
        'A administração está indisponível.',
      );
    }
    if (scope.rateAddress !== undefined && scope.action) {
      await this.throttle(token, scope.rateAddress, scope.action);
    }

    let actor: string | null = null;
    // A negação registra a referência solicitada, mesmo quando o vínculo é recusado.
    let tenant = scope.organization ?? scope.tenant ?? null;
    let target = scope.target ?? null;
    try {
      const result = await this.identity.withSession(token, async (session) => {
        const { database, account } = session;
        actor = account.id;
        await sql`
          select set_config('concentus.account_id', ${account.id}, true),
                 set_config('concentus.session_id', ${session.session.id}, true)
        `.execute(database);
        if (scope.platform) {
          if (session.session.remember) return forbidden();
          if (scope.exclusive) {
            await sql`select singleton from concentus.platform_gate for update`.execute(database);
          } else {
            await sql`select singleton from concentus.platform_gate for share`.execute(database);
          }
        }
        let now = await authorizationTime(database);
        if (
          (scope.platform === 'verified' || scope.platform === 'sensitive') &&
          !(await platformAuthorized(database, false))
        )
          return forbidden();
        if (scope.platform === 'sensitive' && !(await platformAuthorized(database, true))) {
          return reauthenticationRequired();
        }
        if (scope.platform === 'sensitive' && scope.tenant) {
          const locked = await sql<{ found: boolean }>`
            select concentus.platform_lock_organization(${scope.tenant}::uuid) as found
          `.execute(database);
          if (!locked.rows[0]?.found) return unavailable();
          now = await authorizationTime(database);
          if (session.session.expires_at <= now) return unauthorized();
          if (!(await platformAuthorized(database, true))) return reauthenticationRequired();
        }
        const roles = scope.organization
          ? await this.institutionalContext(database, scope.organization, scope.exclusive ?? false)
          : [];
        if (scope.capability && !capabilities(roles).has(scope.capability)) return forbidden();

        if (session.session.expires_at.getTime() <= Date.now()) return unauthorized();
        const value = await operation({
          ...session,
          now,
          roles,
          recordTarget(id, organization) {
            target = id;
            if (organization) tenant = organization;
          },
        });
        if (scope.action) {
          await recordAdministration(
            database,
            scope.action,
            'success',
            actor,
            tenant,
            target ?? actor,
          );
        }
        return { value };
      });
      if (!result) return unauthorized();
      return result.value;
    } catch (error) {
      if (error instanceof AdministrationFailure && scope.action && actor) {
        await recordAdministration(
          this.identity.database,
          scope.action,
          'denied',
          actor,
          tenant,
          target ?? actor,
        );
      }
      throw error;
    }
  }

  private async institutionalContext(
    database: IdentityDatabase,
    organization: string,
    exclusive: boolean,
  ) {
    const eligible =
      await sql`select id from concentus.own_organizations(${organization}::uuid, 1, 0)`.execute(
        database,
      );
    if (!eligible.rows.length) return unavailable();
    await sql`select set_config('concentus.organization_id', ${organization}, true)`.execute(
      database,
    );
    if (exclusive) {
      await sql`select id from concentus.organizations where id = ${organization} for update`.execute(
        database,
      );
    } else {
      await sql`select id from concentus.organizations where id = ${organization} for share`.execute(
        database,
      );
    }
    const current = await sql<{ roles: InstitutionalRole[] }>`
      select coalesce(array_agg(r.role order by r.role) filter (where r.role is not null), '{}') as roles
      from concentus.memberships m
      join concentus.organizations o on o.id = m.organization_id
      left join concentus.membership_roles r on r.organization_id = m.organization_id and r.membership_id = m.id
      where m.organization_id = ${organization} and m.active and o.active
        and m.account_id = concentus.context_id('concentus.account_id')
      group by m.id
    `.execute(database);
    const membership = current.rows[0];
    return membership ? membership.roles : unavailable();
  }
}
