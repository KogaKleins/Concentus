import { randomUUID } from 'node:crypto';
import { sql } from 'kysely';
import type { IdentityDatabase } from '../identity/database.js';
import { forbidden, invalidAdministrator, lastAdministrator, unavailable } from './context.js';
import type {
  Administrator,
  InstitutionalRole,
  Membership,
  MembershipChange,
  Organization,
  OrganizationSettings,
  Paging,
  PlatformOrganization,
} from './contracts.js';

export const ok = { status: 'ok' } as const;

function fromPage<T>(rows: T[], { limit, offset }: Paging) {
  return { items: rows.slice(0, limit), nextOffset: rows.length > limit ? offset + limit : null };
}

export async function ownOrganizations(database: IdentityDatabase, page: Paging) {
  const result = await sql<Organization>`
    select id, name, monogram, preset from concentus.own_organizations(null, ${page.limit + 1}, ${page.offset})
  `.execute(database);
  return fromPage(result.rows, page);
}

export async function organization(database: IdentityDatabase, id: string) {
  const result = await sql<Organization>`
    select id, name, monogram, preset from concentus.organizations where id = ${id}
  `.execute(database);
  return result.rows[0] ?? unavailable();
}

export async function updateSettings(
  database: IdentityDatabase,
  id: string,
  settings: OrganizationSettings,
) {
  const result = await sql<Organization>`
    update concentus.organizations set
      name = coalesce(${settings.name ?? null}, name),
      monogram = case when ${settings.monogram !== undefined} then ${settings.monogram ?? null}::text else monogram end,
      preset = coalesce(${settings.preset ?? null}, preset)
    where id = ${id} returning id, name, monogram, preset
  `.execute(database);
  return result.rows[0] ?? unavailable();
}

export async function listMemberships(database: IdentityDatabase, id: string, page: Paging) {
  const result = await sql<Membership>`
    select m.id, m.account_id as "accountId", a.name, m.active,
      coalesce(array_agg(r.role order by r.role) filter (where r.role is not null), '{}') as roles
    from concentus.memberships m
    join concentus.accounts a on a.id = m.account_id
    left join concentus.membership_roles r on r.organization_id = m.organization_id and r.membership_id = m.id
    where m.organization_id = ${id}
    group by m.id, a.name
    order by a.name collate "C", m.id limit ${page.limit + 1} offset ${page.offset}
  `.execute(database);
  return fromPage(result.rows, page);
}

async function hasOtherAdministrator(
  database: IdentityDatabase,
  tenant: string,
  membership: string,
) {
  const result = await sql<{ present: boolean }>`
    select exists (
      select 1 from concentus.membership_roles r
      join concentus.memberships m on m.organization_id = r.organization_id and m.id = r.membership_id
      where r.organization_id = ${tenant} and m.id <> ${membership}
        and r.role = 'organization_admin' and m.active
    ) as present
  `.execute(database);
  return result.rows[0]?.present === true;
}

async function writeRoles(
  database: IdentityDatabase,
  tenant: string,
  id: string,
  roles: InstitutionalRole[],
) {
  await sql`
    delete from concentus.membership_roles where organization_id = ${tenant} and membership_id = ${id}
  `.execute(database);
  if (roles.length) {
    await sql`
      insert into concentus.membership_roles (organization_id, membership_id, role)
      select ${tenant}::uuid, ${id}::uuid, role from unnest(${roles}::text[]) as role
    `.execute(database);
  }
}

export async function changeMembership(
  database: IdentityDatabase,
  tenant: string,
  id: string,
  actor: string,
  change: MembershipChange,
) {
  const result = await sql<{ account_id: string; active: boolean; roles: InstitutionalRole[] }>`
    select m.account_id, m.active,
      coalesce(array_agg(r.role order by r.role) filter (where r.role is not null), '{}') as roles
    from concentus.memberships m left join concentus.membership_roles r
      on r.organization_id = m.organization_id and r.membership_id = m.id
    where m.organization_id = ${tenant} and m.id = ${id}
    group by m.id
  `.execute(database);
  const membership = result.rows[0];
  if (!membership) return unavailable();

  if ('active' in change) {
    if (membership.active === change.active) return ok;
    if (
      !change.active &&
      membership.roles.includes('organization_admin') &&
      !(await hasOtherAdministrator(database, tenant, id))
    )
      return lastAdministrator();
    await sql`
      update concentus.memberships set active = ${change.active}
      where organization_id = ${tenant} and id = ${id}
    `.execute(database);
    if (change.active) await writeRoles(database, tenant, id, ['member']);
    return ok;
  }

  const roles = [...new Set(change.roles)];
  if (
    !membership.active ||
    roles.includes('contextual_leader') ||
    (actor === membership.account_id && roles.some((role) => !membership.roles.includes(role)))
  )
    return forbidden();
  if (
    membership.roles.includes('organization_admin') &&
    !roles.includes('organization_admin') &&
    !(await hasOtherAdministrator(database, tenant, id))
  )
    return lastAdministrator();
  await writeRoles(database, tenant, id, roles);
  return ok;
}

export async function platformOrganizations(database: IdentityDatabase, page: Paging) {
  const result = await sql<PlatformOrganization>`
    select * from concentus.platform_organizations(${page.limit + 1}, ${page.offset})
  `.execute(database);
  return fromPage(result.rows, page);
}

export async function createOrganization(
  database: IdentityDatabase,
  input: { name: string; monogram?: string | null | undefined; administratorId: string },
) {
  const result = await sql<PlatformOrganization>`
    select * from concentus.platform_create_organization(
      ${randomUUID()}::uuid, ${input.name}, ${input.monogram ?? null}, ${randomUUID()}::uuid, ${input.administratorId}::uuid
    )
  `.execute(database);
  return result.rows[0] ?? invalidAdministrator();
}

export async function changeOrganizationStatus(
  database: IdentityDatabase,
  id: string,
  active: boolean,
) {
  const result = await sql<{ changed: boolean }>`
    select concentus.platform_organization_status(${id}::uuid, ${active}) as changed
  `.execute(database);
  return result.rows[0]?.changed ? ok : unavailable();
}

export async function administrators(database: IdentityDatabase, page: Paging) {
  const result = await sql<Administrator>`
    select p.account_id as "accountId", a.name, p.state
    from concentus.platform_administrators p join concentus.accounts a on a.id = p.account_id
    order by a.name collate "C", p.account_id limit ${page.limit + 1} offset ${page.offset}
  `.execute(database);
  return fromPage(result.rows, page);
}

export async function grantAdministrator(
  database: IdentityDatabase,
  target: string,
  actor: string,
) {
  if (actor === target) return forbidden();
  const result = await sql<{ present: boolean }>`
    select exists (select 1 from concentus.accounts where id = ${target} and email_verified_at is not null) as present
  `.execute(database);
  if (!result.rows[0]?.present) return invalidAdministrator();
  await sql`
    insert into concentus.platform_administrators (account_id, state) values (${target}, 'pending')
    on conflict (account_id) do update set state = 'pending', version = gen_random_uuid()
      where platform_administrators.state = 'revoked'
  `.execute(database);
  return ok;
}

export async function changeAdministrator(
  database: IdentityDatabase,
  account: string,
  actor: string,
  active: boolean,
) {
  if (active) return grantAdministrator(database, account, actor);
  const result = await sql<{ state: Administrator['state'] }>`
    select state from concentus.platform_administrators where account_id = ${account}
  `.execute(database);
  const state = result.rows[0]?.state;
  if (!state) return unavailable();
  if (state === 'active') {
    const remaining = await sql<{ present: boolean }>`
      select exists (
        select 1 from concentus.platform_administrators a
        join concentus.platform_factors f using (account_id)
        where a.account_id <> ${account} and a.state = 'active'
      ) as present
    `.execute(database);
    if (!remaining.rows[0]?.present) return lastAdministrator();
  }
  if (state !== 'revoked') {
    await sql`update concentus.platform_administrators set state = 'revoked', version = gen_random_uuid() where account_id = ${account}`.execute(
      database,
    );
  }
  return ok;
}
