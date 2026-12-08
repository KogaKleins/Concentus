import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { sql } from 'kysely';
import { expect, test } from 'vitest';
import { makeDatabase, migrate } from '../src/migrations.js';
import { postgresFixture } from './postgres-fixture.js';

test('ORG-001.6 — seed público cria os dois tenants, é idempotente e exige banco descartável', async () => {
  const postgres = await postgresFixture('identity').withDatabase('concentus_demo').start();
  const owner = makeDatabase(postgres.getConnectionUri());
  const outside = new URL(postgres.getConnectionUri());
  outside.pathname = '/postgres';
  const outsideOwner = makeDatabase(outside.href);
  const outbox = await mkdtemp(`${tmpdir()}/concentus-s04-demo-`);
  const config = {
    PATH: process.env.PATH,
    CONCENTUS_LOCAL_IDENTITY: '1',
    CONCENTUS_MAIL_OUTBOX: outbox,
    CONCENTUS_IDENTITY_SECRET: 'ab'.repeat(32),
    DATABASE_URL: postgres.getConnectionUri(),
  };
  const seed = (overrides: NodeJS.ProcessEnv = {}) =>
    execFileSync('pnpm', ['--offline', 'run', 'db:seed:demo'], {
      env: { ...config, ...overrides },
      stdio: 'pipe',
    });

  try {
    await migrate(owner);
    await migrate(outsideOwner);
    seed();
    const readMemberships = () =>
      sql<{
        organization: string;
        email: string;
        active: boolean;
        role: string;
        preset: string;
      }>`
      select o.name as organization, a.email, m.active, r.role, o.preset
      from concentus.organizations o join concentus.memberships m on o.id = m.organization_id
      join concentus.accounts a on a.id = m.account_id
      join concentus.membership_roles r on (r.organization_id, r.membership_id) = (m.organization_id, m.id)
      order by o.name, a.email
    `.execute(owner);
    const memberships = (await readMemberships()).rows;
    expect(memberships).toEqual([
      {
        organization: 'Orquestra Aurora',
        email: 'ensaio@concentus.test',
        active: false,
        role: 'member',
        preset: 'concentus',
      },
      {
        organization: 'Orquestra Aurora',
        email: 'gestao@concentus.test',
        active: true,
        role: 'member',
        preset: 'concentus',
      },
      {
        organization: 'Orquestra Aurora',
        email: 'musica@concentus.test',
        active: true,
        role: 'organization_admin',
        preset: 'concentus',
      },
      {
        organization: 'Orquestra Aurora',
        email: 'pauta@concentus.test',
        active: true,
        role: 'member',
        preset: 'concentus',
      },
      {
        organization: 'Orquestra Horizonte',
        email: 'gestao@concentus.test',
        active: true,
        role: 'organization_admin',
        preset: 'alto',
      },
      {
        organization: 'Orquestra Horizonte',
        email: 'musica@concentus.test',
        active: true,
        role: 'member',
        preset: 'alto',
      },
    ]);
    const accounts = (
      await sql<{ email: string }>`select email from concentus.accounts order by email`.execute(
        owner,
      )
    ).rows;
    expect(accounts.map(({ email }) => email)).toEqual([
      'ensaio@concentus.test',
      'gestao@concentus.test',
      'musica@concentus.test',
      'pauta@concentus.test',
      'plataforma@concentus.test',
    ]);
    expect(
      (await sql`select account_id from concentus.platform_administrators`.execute(owner)).rows,
    ).toEqual([]);
    expect(
      (await sql`select name from concentus.organizations order by name`.execute(owner)).rows,
    ).toEqual([{ name: 'Orquestra Aurora' }, { name: 'Orquestra Horizonte' }]);
    seed();
    expect((await readMemberships()).rows).toEqual(memberships);
    expect(await readdir(outbox)).toHaveLength(1);

    expect(() => seed({ DATABASE_URL: outside.href })).toThrow();
    expect(() => seed({ NODE_ENV: 'production' })).toThrow();
    expect((await sql`select email from concentus.accounts`.execute(outsideOwner)).rows).toEqual(
      [],
    );
    expect((await readMemberships()).rows).toEqual(memberships);
    expect(
      (await sql`select email from concentus.accounts order by email`.execute(owner)).rows,
    ).toEqual(accounts);
  } finally {
    try {
      await Promise.all([owner.destroy(), outsideOwner.destroy()]);
    } finally {
      await Promise.all([postgres.stop(), rm(outbox, { recursive: true })]);
    }
  }
});
