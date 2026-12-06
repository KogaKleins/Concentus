import { randomUUID } from 'node:crypto';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import {
  password,
  S04Fixture,
  startPostgres,
  tenantContext,
  type TestPostgres,
} from './s04-fixture.js';

const organization = randomUUID();
const membership = randomUUID();
const account = randomUUID();
const enrollment = randomUUID();

const operations = [
  ['GET', '/organizations', undefined],
  ['GET', `/organizations/${organization}`, undefined],
  ['PATCH', `/organizations/${organization}`, { name: 'Orquestra sintética' }],
  ['GET', `/organizations/${organization}/memberships`, undefined],
  ['PATCH', `/organizations/${organization}/memberships/${membership}`, { active: false }],
  ['GET', '/platform/organizations', undefined],
  ['POST', '/platform/organizations', { name: 'Orquestra sintética', administratorId: account }],
  ['PATCH', `/platform/organizations/${organization}/status`, { active: false }],
  ['GET', '/platform/administrators', undefined],
  ['POST', '/platform/administrators', { accountId: account }],
  ['PATCH', `/platform/administrators/${account}`, { active: false }],
  ['GET', '/platform/mfa/status', undefined],
  ['POST', '/platform/mfa/enroll', { password: 'Credencial sintética para testar ausência' }],
  ['POST', '/platform/mfa/confirm', { enrollmentId: enrollment, totp: '000000' }],
  ['POST', '/platform/mfa/verify', { totp: '000000' }],
  [
    'POST',
    '/platform/mfa/recover',
    { password: 'Credencial sintética para testar ausência', recoveryCode: 'A'.repeat(43) },
  ],
  [
    'POST',
    '/platform/mfa/replace',
    { password: 'Credencial sintética para testar ausência', totp: '000000' },
  ],
  ['POST', '/platform/mfa/recovery-codes', {}],
] as const;

let database: TestPostgres;
let fixture: S04Fixture;

beforeAll(async () => {
  database = await startPostgres();
});
beforeEach(async () => {
  fixture = await S04Fixture.create(database);
});
afterEach(async () => {
  await fixture?.close();
});
afterAll(async () => {
  try {
    await database?.cluster.destroy();
  } finally {
    await database?.postgres.stop();
  }
});

test('ORG-001.2 AUT-001.1 AUT-001.2 AUT-002.2 SEC-003.1 — papéis acumulam dentro do vínculo e a elevação no próprio vínculo é recusada', async () => {
  const [admin, member] = await Promise.all([fixture.account(), fixture.account()]);
  const a = await fixture.organization('Aurora fictícia');
  const b = await fixture.organization('Horizonte fictício');
  await fixture.membership(a, admin, ['organization_admin']);
  const memberA = await fixture.membership(a, member, ['member']);
  const memberB = await fixture.membership(b, member, ['organization_admin']);
  const [administrator, participant] = await Promise.all([
    fixture.browser().verifiedLogin(admin),
    fixture.browser().verifiedLogin(member),
  ]);

  expect(
    (
      await administrator.request(`/organizations/${a}/memberships/${memberA}`, 'PATCH', {
        roles: ['member', 'member_manager', 'library_manager'],
      })
    ).status,
  ).toBe(200);
  const ownA = await participant.request(`/organizations/${a}`);
  expect(ownA.status).toBe(200);
  expect(await ownA.json()).toMatchObject({
    organization: { id: a },
    roles: expect.arrayContaining(['member', 'member_manager', 'library_manager']),
  });
  const ownB = await participant.request(`/organizations/${b}`);
  expect(ownB.status).toBe(200);
  expect(await ownB.json()).toMatchObject({
    organization: { id: b },
    roles: ['organization_admin'],
  });
  expect(
    (
      await participant.request(
        `/organizations/${a}/memberships/${memberA}`,
        'PATCH',
        {
          roles: ['organization_admin'],
        },
        { 'X-Organization-Id': b, 'X-Account-Id': admin.id },
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await administrator.request(`/organizations/${a}/memberships/${memberB}`, 'PATCH', {
        roles: ['member'],
      })
    ).status,
  ).toBe(404);
  expect(
    (
      await administrator.request(`/organizations/${a}/memberships/${memberA}`, 'PATCH', {
        roles: ['role_invalido'],
      })
    ).status,
  ).toBe(400);
  expect([400, 403, 409]).toContain(
    (
      await administrator.request(`/organizations/${a}/memberships/${memberA}`, 'PATCH', {
        roles: ['contextual_leader'],
      })
    ).status,
  );

  const roles = (
    await sql<{ role: string }>`
    select role from concentus.membership_roles where membership_id = ${memberA} order by role
  `.execute(fixture.owner)
  ).rows;
  expect(roles.map(({ role }) => role)).toEqual(['library_manager', 'member', 'member_manager']);
  await expect(
    sql`
    insert into concentus.memberships (id, organization_id, account_id) values (${randomUUID()}, ${a}, ${member.id})
  `.execute(fixture.owner),
  ).rejects.toMatchObject({ code: '23505' });
  await expect(
    sql`
    insert into concentus.membership_roles (organization_id, membership_id, role) values (${a}, ${memberB}, 'member')
  `.execute(fixture.owner),
  ).rejects.toMatchObject({ code: '23503' });
});

test('ORG-001.3 ORG-001.4 SEC-002.8 SEC-003.11 SEC-003.13 — desativação de vínculo afeta A, preserva B e reativação restaura apenas membro', async () => {
  const admin = await fixture.account();
  const member = await fixture.account();
  const unverified = await fixture.account(false);
  const a = await fixture.organization('Aurora fictícia');
  const b = await fixture.organization('Horizonte fictício');
  const suspended = await fixture.organization('Suspensa fictícia', false);
  await fixture.membership(a, admin, ['organization_admin']);
  const memberA = await fixture.membership(a, member, ['organization_admin', 'member_manager']);
  await fixture.membership(b, member, ['member']);
  await fixture.membership(suspended, member, ['member']);
  await fixture.membership(a, unverified, ['organization_admin']);
  const administrator = await fixture.browser().verifiedLogin(admin);
  const participant = await fixture.browser().verifiedLogin(member);
  expect((await fixture.browser().login(unverified)).status).toBe(401);
  expect(
    (await fixture.browser().login(member, false, 'Incorreta frase de teste sintético')).status,
  ).toBe(401);

  const own = await participant.request('/organizations');
  expect(own.status).toBe(200);
  expect(await own.json()).toEqual({
    items: [
      { id: a, name: 'Aurora fictícia', monogram: null, preset: 'concentus' },
      { id: b, name: 'Horizonte fictício', monogram: null, preset: 'concentus' },
    ],
    nextOffset: null,
  });
  expect((await participant.request(`/organizations/${suspended}`)).status).toBe(404);
  expect((await participant.request(`/organizations/${a}`)).status).toBe(200);
  const link = `/organizations/${a}/memberships/${memberA}`;
  expect((await fixture.browser().request(link, 'PATCH', { active: false })).status).toBe(401);
  expect((await administrator.request(link, 'PATCH', { active: false })).status).toBe(200);
  expect((await participant.request(`/organizations/${a}`)).status).toBe(404);
  expect((await participant.request(`/organizations/${b}`)).status).toBe(200);
  expect((await participant.request('/identity/account')).status).toBe(200);
  expect((await administrator.request(link, 'PATCH', { active: true })).status).toBe(200);
  const restored = await participant.request(`/organizations/${a}`);
  expect(restored.status).toBe(200);
  expect(await restored.json()).toMatchObject({ roles: ['member'] });
  expect((await participant.request(`/organizations/${a}/memberships`)).status).toBe(403);
  expect(
    (await participant.request(`/organizations/${a}`, 'PATCH', { name: 'Não autorizado' })).status,
  ).toBe(403);
  expect(
    (
      await sql`select id, active from concentus.memberships where id = ${memberA}`.execute(
        fixture.owner,
      )
    ).rows,
  ).toEqual([{ id: memberA, active: true }]);
});

test('ORG-001.7 ORG-001.8 ORG-001.11 AUT-002.4 SEC-002.7 SEC-002.19 — configurações rejeitam dados e atores inválidos e preservam identificador', async () => {
  const [adminA, adminB, member, inactive] = await Promise.all([
    fixture.account(),
    fixture.account(),
    fixture.account(),
    fixture.account(),
  ]);
  const a = await fixture.organization('Aurora original');
  const b = await fixture.organization('Horizonte original');
  await fixture.membership(a, adminA, ['organization_admin']);
  await fixture.membership(b, adminB, ['organization_admin']);
  await fixture.membership(a, member, ['member']);
  await fixture.membership(a, inactive, ['organization_admin'], false);
  const [admin, other, participant, disabled] = await Promise.all([
    fixture.browser().verifiedLogin(adminA),
    fixture.browser().verifiedLogin(adminB),
    fixture.browser().verifiedLogin(member),
    fixture.browser().verifiedLogin(inactive),
  ]);
  const path = `/organizations/${a}`;
  const changes = { name: 'Aurora atualizada', monogram: 'AÚ3', preset: 'alto' };

  expect((await admin.request(path)).status).toBe(200);
  expect((await admin.request('/organizations/slug-sintetico')).status).toBe(400);
  expect(
    (await admin.request(path, 'PATCH', changes, { Origin: 'https://externa.example.test' }))
      .status,
  ).toBe(403);
  expect((await admin.request(path, 'PATCH', changes, { 'X-CSRF-Token': '' })).status).toBe(403);
  expect((await admin.request(path, 'PATCH', changes, { 'X-CSRF-Token': other.csrf })).status).toBe(
    403,
  );
  expect((await participant.request(path, 'PATCH', changes)).status).toBe(403);
  expect((await other.request(path, 'PATCH', changes)).status).toBe(404);
  expect((await disabled.request(path, 'PATCH', changes)).status).toBe(404);
  expect((await admin.request(path, 'PATCH', changes)).status).toBe(200);

  for (const invalid of [
    { monogram: 'QUAT' },
    { preset: 'inventado' },
    { colors: ['#000'] },
    { css: 'body {}' },
  ]) {
    expect((await admin.request(path, 'PATCH', invalid)).status).toBe(400);
  }
  const updated = await admin.request(path, 'GET', undefined, {
    Origin: 'https://externa.example.test',
  });
  expect(updated.headers.get('access-control-allow-origin')).toBeNull();
  const sameUrl = await admin.request(path);
  expect(await sameUrl.json()).toMatchObject({ organization: { id: a, ...changes } });
  for (const preset of ['ossa', 'concentus', 'alto']) {
    expect((await admin.request(path, 'PATCH', { preset })).status).toBe(200);
    expect(
      (await sql`select preset from concentus.organizations where id = ${a}`.execute(fixture.owner))
        .rows,
    ).toEqual([{ preset }]);
  }
  expect((await admin.request(path, 'PATCH', { monogram: null })).status).toBe(200);
  expect(
    (
      await sql`select name, monogram, preset from concentus.organizations where id = ${a}`.execute(
        fixture.owner,
      )
    ).rows,
  ).toEqual([{ name: changes.name, monogram: null, preset: changes.preset }]);
  expect(
    (
      await sql`select name, preset from concentus.organizations where id = ${b}`.execute(
        fixture.owner,
      )
    ).rows,
  ).toEqual([{ name: 'Horizonte original', preset: 'concentus' }]);
});

test('SEC-003.2 SEC-003.3 SEC-003.4 SEC-003.5 — runtime não privilegiado, escrita limitada e mesma conexão limpa após commit e rollback', async () => {
  const actor = await fixture.account();
  const a = await fixture.organization('A');
  const b = await fixture.organization('B');
  const memberA = await fixture.membership(a, actor, ['organization_admin']);
  const memberB = await fixture.membership(b, actor, ['member']);
  const { rows: runtimeRoles } = await sql`
    select r.rolname, r.rolsuper, r.rolbypassrls,
      exists(select 1 from pg_catalog.pg_roles as privileged where
        (privileged.rolsuper or privileged.rolbypassrls) and pg_has_role(r.oid, privileged.oid, 'MEMBER')) as privileged_membership,
      exists(select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace where
        n.nspname = 'concentus' and pg_has_role(r.oid, c.relowner, 'MEMBER')) as owner_membership
    from pg_catalog.pg_roles as r where r.rolname = current_user
  `.execute(fixture.runtime);
  expect(runtimeRoles).toEqual([
    {
      rolname: 's04_runtime',
      rolsuper: false,
      rolbypassrls: false,
      privileged_membership: false,
      owner_membership: false,
    },
  ]);
  const query = sql<{ id: string }>`select id from concentus.organizations order by id`;
  const pid = sql<{ pid: number }>`select pg_backend_pid() as pid`;
  await fixture.runtime.connection().execute(async (connection) => {
    const connectionId = (await pid.execute(connection)).rows;
    expect((await query.execute(connection)).rows).toEqual([]);
    for (const invalid of ['', 'tenant-inválido']) {
      await connection.transaction().execute(async (transaction) => {
        await tenantContext(transaction, actor, invalid);
        expect((await query.execute(transaction)).rows).toEqual([]);
      });
    }
    await connection.transaction().execute(async (transaction) => {
      await tenantContext(transaction, actor, a);
      expect((await query.execute(transaction)).rows).toEqual([{ id: a }]);
      expect((await pid.execute(transaction)).rows).toEqual(connectionId);
      expect(
        (
          await sql`update concentus.organizations set name = 'A editada' where id = ${a}`.execute(
            transaction,
          )
        ).numAffectedRows,
      ).toBe(1n);
      expect(
        (
          await sql`update concentus.organizations set name = 'B indevida' where id = ${b}`.execute(
            transaction,
          )
        ).numAffectedRows,
      ).toBe(0n);
      await sql`
        insert into concentus.membership_roles (organization_id, membership_id, role)
        values (${a}, ${memberA}, 'library_manager')
      `.execute(transaction);
    });
    expect((await query.execute(connection)).rows).toEqual([]);
    await expect(
      connection.transaction().execute(async (transaction) => {
        await tenantContext(transaction, actor, a);
        expect((await pid.execute(transaction)).rows).toEqual(connectionId);
        await sql`
        insert into concentus.membership_roles (organization_id, membership_id, role)
        values (${b}, ${memberB}, 'organization_admin')
      `.execute(transaction);
      }),
    ).rejects.toMatchObject({ code: '42501' });
    expect((await query.execute(connection)).rows).toEqual([]);
    await expect(
      sql`
      insert into concentus.membership_roles (organization_id, membership_id, role)
      values (${a}, ${memberA}, 'member_manager')
    `.execute(connection),
    ).rejects.toMatchObject({ code: '42501' });
    await connection.transaction().execute(async (transaction) => {
      await tenantContext(transaction, actor, b);
      expect((await pid.execute(transaction)).rows).toEqual(connectionId);
      expect((await query.execute(transaction)).rows).toEqual([{ id: b }]);
      expect(
        (
          await sql`update concentus.organizations set name = 'A indevida' where id = ${a}`.execute(
            transaction,
          )
        ).numAffectedRows,
      ).toBe(0n);
    });
  });
  expect(
    (await sql`select name from concentus.organizations order by name`.execute(fixture.owner)).rows,
  ).toEqual([{ name: 'A editada' }, { name: 'B' }]);
  expect(
    (
      await sql`select role from concentus.membership_roles where organization_id = ${b}`.execute(
        fixture.owner,
      )
    ).rows,
  ).toEqual([{ role: 'member' }]);
});

test('SEC-005.3 SEC-005.5 SEC-005.6 — auditoria persiste sucesso e negação e erro de gravação reverte configuração', async () => {
  const [admin, member] = await Promise.all([fixture.account(), fixture.account()]);
  const a = await fixture.organization('A original');
  await fixture.membership(a, admin, ['organization_admin']);
  const memberA = await fixture.membership(a, member, ['member']);
  const administrator = await fixture.browser().verifiedLogin(admin);
  const participant = await fixture.browser().verifiedLogin(member);
  const path = `/organizations/${a}`;
  const beganAt = Date.now();
  expect((await administrator.request(path, 'PATCH', { name: 'A confirmada' })).status).toBe(200);
  expect(await fixture.audit(admin, a)).toContainEqual({
    actor_id: admin.id,
    tenant_id: a,
    target_id: a,
    action: 'organization_settings',
    created_at: expect.any(Date),
    outcome: 'success',
  });
  expect(
    (
      await participant.request(`${path}/memberships/${memberA}`, 'PATCH', {
        roles: ['organization_admin'],
      })
    ).status,
  ).toBe(403);
  expect(await fixture.audit(member, memberA)).toContainEqual({
    actor_id: member.id,
    tenant_id: a,
    target_id: memberA,
    action: 'membership_roles',
    created_at: expect.any(Date),
    outcome: 'denied',
  });
  const inaccessible = await fixture.organization('Organização inacessível');
  const inaccessibleLink = await fixture.membership(inaccessible, admin, ['organization_admin']);
  const denied = await participant.request(
    `/organizations/${inaccessible}/memberships/${inaccessibleLink}`,
    'PATCH',
    { active: false },
  );
  expect(denied.status).toBe(404);
  expect(await fixture.audit(member, inaccessibleLink)).toContainEqual({
    actor_id: member.id,
    tenant_id: inaccessible,
    target_id: inaccessibleLink,
    action: 'membership_status',
    created_at: expect.any(Date),
    outcome: 'denied',
  });
  await fixture.rejectAudit(admin);
  expect((await administrator.request(path, 'PATCH', { name: 'A revertida' })).status).toBe(503);
  expect(
    (await sql`select name from concentus.organizations where id = ${a}`.execute(fixture.owner))
      .rows,
  ).toEqual([{ name: 'A confirmada' }]);
  const events = [...(await fixture.audit(admin)), ...(await fixture.audit(member))];
  expect(
    events.every(
      ({ created_at }) => created_at.getTime() >= beganAt && created_at.getTime() <= Date.now(),
    ),
  ).toBe(true);
  const audit = JSON.stringify(events);
  const session = administrator.cookies.get('concentus_session');
  expect(typeof session === 'string' && !audit.includes(session) && !audit.includes(password)).toBe(
    true,
  );
  expect(
    (await fixture.audit(admin, a)).filter(({ outcome }) => outcome === 'success'),
  ).toHaveLength(1);
});

test.each([
  { revocation: 'vínculo', criterion: 'SEC-003.16', expectedDenial: 404 },
  { revocation: 'papel', criterion: 'SEC-003.21', expectedDenial: 403 },
  { revocation: 'sessão', criterion: 'SEC-003.18', expectedDenial: 401 },
] as const)(
  '$criterion SEC-003.22 — revogação de $revocation conclui primeiro ou aguarda a operação em A',
  async ({ revocation, expectedDenial }) => {
    for (const revocationFirst of [true, false]) {
      const [admin, affected] = await Promise.all([fixture.account(), fixture.account()]);
      const a = await fixture.organization(`Original A (${String(revocationFirst)})`);
      const b = await fixture.organization(`Original B (${String(revocationFirst)})`);
      await fixture.membership(a, admin, ['organization_admin']);
      const affectedA = await fixture.membership(a, affected, ['organization_admin', 'member']);
      await fixture.membership(b, affected, ['organization_admin']);
      const [administrator, participant] = await Promise.all([
        fixture.browser().verifiedLogin(admin),
        fixture.browser().verifiedLogin(affected),
      ]);
      const path = `/organizations/${a}`;
      const change = () =>
        participant.copy().request(path, 'PATCH', { name: 'Somente A atualizada' });
      const revoke = () => {
        if (revocation === 'sessão')
          return participant.copy().request('/identity/logout', 'POST', {});
        const removal = revocation === 'vínculo' ? { active: false } : { roles: ['member'] };
        return administrator.request(`${path}/memberships/${affectedA}`, 'PATCH', removal);
      };
      const gate = revocationFirst
        ? revocation === 'sessão'
          ? { revokedSessionAccount: affected }
          : { auditActor: admin }
        : { auditActor: affected };
      const result = await fixture.orderedRace(
        gate,
        revocationFirst ? revoke : change,
        revocationFirst ? change : revoke,
      );
      expect(result.map(({ status }) => status)).toEqual([
        200,
        revocationFirst ? expectedDenial : 200,
      ]);
      expect((await change()).status).toBe(expectedDenial);
      expect(
        (
          await sql<{ id: string; name: string }>`
      select id, name from concentus.organizations where id in (${a}, ${b})
    `.execute(fixture.owner)
        ).rows,
      ).toEqual(
        expect.arrayContaining([
          { id: a, name: revocationFirst ? 'Original A (true)' : 'Somente A atualizada' },
          { id: b, name: `Original B (${String(revocationFirst)})` },
        ]),
      );
      await sql`drop trigger if exists hold_s04_transaction on concentus.administration_events`.execute(
        fixture.owner,
      );
      await sql`drop trigger if exists hold_s04_transaction on concentus.identity_sessions`.execute(
        fixture.owner,
      );
      await sql`drop function public.hold_s04_transaction()`.execute(fixture.owner);
    }
  },
);

test('ORG-002.1 SEC-005.6 — remoção concorrente de papel e vínculo preserva último administrador institucional', async () => {
  const [adminA, adminB] = await Promise.all([fixture.account(), fixture.account()]);
  const a = await fixture.organization('Aurora fictícia');
  const linkA = await fixture.membership(a, adminA, ['organization_admin']);
  const linkB = await fixture.membership(a, adminB, ['organization_admin']);
  const [first, second] = await Promise.all([
    fixture.browser().verifiedLogin(adminA),
    fixture.browser().verifiedLogin(adminB),
  ]);
  const path = `/organizations/${a}/memberships`;
  const results = await fixture.orderedRace(
    { auditActor: adminA },
    () => first.request(`${path}/${linkB}`, 'PATCH', { roles: ['member'] }),
    () => second.request(`${path}/${linkA}`, 'PATCH', { active: false }),
  );
  expect(results.map(({ status }) => status)).toEqual([200, 403]);
  for (const change of [{ active: false }, { roles: [] }]) {
    expect((await first.request(`${path}/${linkA}`, 'PATCH', change)).status).toBe(409);
  }
  expect(
    (
      await sql`
    select m.account_id from concentus.memberships as m join concentus.membership_roles as r
      on (m.organization_id, m.id) = (r.organization_id, r.membership_id)
    where m.organization_id = ${a} and m.active and r.role = 'organization_admin'
  `.execute(fixture.owner)
    ).rows,
  ).toEqual([{ account_id: adminA.id }]);
  expect(
    (await fixture.audit(adminA, linkA)).filter(({ outcome }) => outcome === 'denied'),
  ).toHaveLength(2);
});

test('SEC-003.14 SEC-005.4 — execução de projeções e acesso a auditoria exigem grants específicos', async () => {
  const functions = (
    await sql<{
      name: string;
      owner_login: boolean;
      owner_superuser: boolean;
      owner_bypass: boolean;
      config: string[];
      executable_by_public: boolean;
    }>`
    select p.proname as name, r.rolcanlogin as owner_login, r.rolsuper as owner_superuser,
      r.rolbypassrls as owner_bypass, p.proconfig as config,
      exists(select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) as a
        where a.grantee = 0 and a.privilege_type = 'EXECUTE') as executable_by_public
    from pg_proc as p join pg_namespace as n on n.oid = p.pronamespace
    join pg_roles as r on r.oid = p.proowner
    where n.nspname = 'concentus' and p.prosecdef
  `.execute(fixture.owner)
  ).rows;
  expect(functions.map(({ name }) => name)).toEqual(
    expect.arrayContaining([
      'own_organizations',
      'platform_organizations',
      'platform_create_organization',
      'platform_lock_organization',
      'platform_organization_status',
    ]),
  );
  for (const method of functions) {
    expect(method).toMatchObject({
      owner_login: false,
      owner_superuser: false,
      owner_bypass: false,
      executable_by_public: false,
    });
    expect(method.config).toContain('search_path=pg_catalog, pg_temp');
  }

  await expect(
    fixture.owner.transaction().execute(async (transaction) => {
      await sql`create role s04_without_grant`.execute(transaction);
      await sql`grant usage on schema concentus to s04_without_grant`.execute(transaction);
      await sql`set local role s04_without_grant`.execute(transaction);
      await sql`select * from concentus.own_organizations(null, 20, 0)`.execute(transaction);
    }),
  ).rejects.toMatchObject({ code: '42501' });

  const actor = await fixture.account();
  const a = await fixture.organization('Auditada');
  await sql`
    insert into concentus.administration_events (actor_id, tenant_id, action, target_id, outcome, created_at)
    values (${actor.id}, ${a}, 'organization_settings', ${a}, 'success', ${new Date(fixture.time)})
  `.execute(fixture.runtime);
  for (const statement of [
    sql`select * from concentus.administration_events`,
    sql`update concentus.administration_events set outcome = 'denied'`,
    sql`delete from concentus.administration_events`,
  ]) {
    await expect(statement.execute(fixture.runtime)).rejects.toMatchObject({ code: '42501' });
  }
  expect(
    (
      await sql`select tenant_id, target_id, outcome from concentus.administration_events`.execute(
        fixture.auditReader,
      )
    ).rows,
  ).toEqual([{ tenant_id: a, target_id: a, outcome: 'success' }]);
  await expect(
    sql`select * from concentus.platform_factors`.execute(fixture.auditReader),
  ).rejects.toMatchObject({ code: '42501' });
});
test('SEC-003.13 — a projeção de seletor SQL depende da conta e recusa referência a vínculo alheio', async () => {
  const [own, other] = await Promise.all([fixture.account(), fixture.account()]);
  const a = await fixture.organization('Aurora sintética');
  const b = await fixture.organization('Horizonte sintético');
  const suspended = await fixture.organization('Suspensa sintética', false);
  await fixture.membership(a, own, ['member']);
  await fixture.membership(b, other, ['member']);
  await fixture.membership(suspended, own, ['member']);
  const available = sql`select * from concentus.own_organizations(null, 20, 0)`;
  expect((await available.execute(fixture.runtime)).rows).toEqual([]);
  await fixture.runtime.transaction().execute(async (transaction) => {
    await tenantContext(transaction, own, b);
    expect((await available.execute(transaction)).rows).toEqual([
      { id: a, name: 'Aurora sintética', monogram: null, preset: 'concentus' },
    ]);
    expect(
      (await sql`select * from concentus.own_organizations(${b}::uuid, 20, 0)`.execute(transaction))
        .rows,
    ).toEqual([]);
  });
});

test('SEC-003.2 SEC-002.11 — inicialização recusa runtime capaz de assumir proprietário técnico e chave TOTP igual à de identidade', async () => {
  await fixture.stopApi();
  await sql`grant concentus_administration_definer to s04_runtime`.execute(fixture.owner);
  try {
    await expect(fixture.startApi()).rejects.toThrow('A API da S04 não iniciou');
  } finally {
    await sql`revoke concentus_administration_definer from s04_runtime`.execute(fixture.owner);
  }
  await expect(fixture.startApi({ CONCENTUS_TOTP_KEY: 'ab'.repeat(32) })).rejects.toThrow(
    'A API da S04 não iniciou',
  );
  await fixture.startApi();
  expect((await fixture.browser().request('/health')).status).toBe(200);
});

test('AUT-002.1 SEC-002.19 — cada operação privada rejeita ausência de sessão com contrato da S03', async () => {
  const browser = fixture.browser();
  const csrf = await browser.request('/identity/csrf');
  expect(csrf.status).toBe(200);
  browser.csrf = ((await csrf.json()) as { csrfToken: string }).csrfToken;
  const responses = await Promise.all(
    operations.map(async ([method, path, body]) => {
      const response = await browser.copy().request(path, method, body);
      return {
        method,
        path,
        status: response.status,
        cache: response.headers.get('cache-control'),
        framing: response.headers.get('x-frame-options'),
        mimeSniffing: response.headers.get('x-content-type-options'),
        referrer: response.headers.get('referrer-policy'),
        error: (await response.json()) as unknown,
      };
    }),
  );
  expect(responses).toEqual(
    operations.map(([method, path]) => ({
      method,
      path,
      status: 401,
      cache: 'no-store',
      framing: 'DENY',
      mimeSniffing: 'nosniff',
      referrer: 'no-referrer',
      error: { code: expect.stringMatching(/\S/), message: expect.stringMatching(/\S/) },
    })),
  );
});
