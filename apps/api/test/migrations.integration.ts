import { acceptance } from '../../../tests/acceptance.mjs';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { sql } from 'kysely';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { makeDatabase, migrate, migrationsDirectory } from '../src/migrations.js';
import { postgresFixture } from './postgres-fixture.js';

const migrations = acceptance.migrations.titles;
const baselineVersions = ['001_foundation', '002_identity'];
const versions = [...baselineVersions, '003_tenancy'];

let postgres: StartedPostgreSqlContainer;
let database: ReturnType<typeof makeDatabase>;
const output = (command: string) =>
  execFileSync('docker', ['exec', postgres.getId(), 'sh', '-ec', command], { encoding: 'utf8' });

beforeAll(async () => {
  postgres = await postgresFixture('migrations').start();
  database = makeDatabase(postgres.getConnectionUri());
});

afterAll(async () => {
  try {
    await database?.destroy();
  } finally {
    await postgres?.stop();
  }
});

test(migrations.concorrencia, async () => {
  const attempts = await Promise.all([migrate(database), migrate(database)]);
  expect(attempts.flat()).toEqual(versions);
  expect(await migrate(database)).toEqual([]);
  expect(
    (await sql`select name from kysely_migration order by name`.execute(database)).rows,
  ).toEqual(versions.map((name) => ({ name })));
});

test(migrations.rollback, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'concentus-migrations-'));
  try {
    await Promise.all(
      versions.map((name) =>
        copyFile(join(migrationsDirectory, `${name}.sql`), join(folder, `${name}.sql`)),
      ),
    );
    await writeFile(join(folder, '900_probe.sql'), 'create table transient_probe (id integer);');
    await writeFile(join(folder, '901_fail.sql'), 'select nonexistent_function();');
    await expect(migrate(database, folder)).rejects.toThrow('nonexistent_function');
    expect(
      (await sql`select to_regclass('transient_probe') as name`.execute(database)).rows,
    ).toEqual([{ name: null }]);
    expect(
      (
        await sql`select name from kysely_migration where name in ('900_probe', '901_fail')`.execute(
          database,
        )
      ).rows,
    ).toEqual([]);
  } finally {
    await rm(folder, { recursive: true });
  }
});

test(migrations.restauracao, async () => {
  output('createdb -U "$POSTGRES_USER" baseline; createdb -U "$POSTGRES_USER" restored');
  output(
    `psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d baseline -c "create table synthetic_probe (id integer primary key); insert into synthetic_probe values (42)"`,
  );
  output('pg_dump -Fc -U "$POSTGRES_USER" -d baseline -f /tmp/concentus-baseline.dump');
  const baselineUrl = new URL(postgres.getConnectionUri());
  baselineUrl.pathname = '/baseline';
  const upgraded = makeDatabase(baselineUrl.toString());
  try {
    expect(await migrate(upgraded)).toEqual(versions);
    expect(
      (await sql`select to_regnamespace('concentus')::text as name`.execute(upgraded)).rows,
    ).toEqual([{ name: 'concentus' }]);
  } finally {
    await upgraded.destroy();
  }
  const restoredUrl = new URL(postgres.getConnectionUri());
  restoredUrl.pathname = '/restored';
  output('pg_restore --exit-on-error -U "$POSTGRES_USER" -d restored /tmp/concentus-baseline.dump');
  const restored = makeDatabase(restoredUrl.toString());
  try {
    expect((await sql`select to_regnamespace('concentus') as name`.execute(restored)).rows).toEqual(
      [{ name: null }],
    );
    expect((await sql`select id from synthetic_probe`.execute(restored)).rows).toEqual([
      { id: 42 },
    ]);
    const initialVersion = await mkdtemp(join(tmpdir(), 'concentus-s03-upgrade-'));
    try {
      await copyFile(
        join(migrationsDirectory, '001_foundation.sql'),
        join(initialVersion, '001_foundation.sql'),
      );
      expect(await migrate(restored, initialVersion)).toEqual(['001_foundation']);
      await sql`create table concentus.upgrade_probe (id integer primary key);
        insert into concentus.upgrade_probe values (43)`.execute(restored);
      expect(await migrate(restored)).toEqual(['002_identity', '003_tenancy']);
      expect((await sql`select id from concentus.upgrade_probe`.execute(restored)).rows).toEqual([
        { id: 43 },
      ]);
      expect(
        (await sql`select count(*)::int as count from concentus.accounts`.execute(restored)).rows,
      ).toEqual([{ count: 0 }]);
    } finally {
      await rm(initialVersion, { recursive: true });
    }
    expect((await sql`select id from synthetic_probe`.execute(restored)).rows).toEqual([
      { id: 42 },
    ]);
  } finally {
    await restored.destroy();
  }
});

test('ENG-001.14 — atualizar da 002 preserva conta, preferência e sessão', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'concentus-s04-upgrade-'));
  output('createdb -U "$POSTGRES_USER" identity_before_tenancy');
  const url = new URL(postgres.getConnectionUri());
  url.pathname = '/identity_before_tenancy';
  const upgrade = makeDatabase(url.toString());
  try {
    await Promise.all(
      baselineVersions.map((name) =>
        copyFile(join(migrationsDirectory, `${name}.sql`), join(folder, `${name}.sql`)),
      ),
    );
    expect(await migrate(upgrade, folder)).toEqual(baselineVersions);
    await sql`
      insert into concentus.accounts (id, email, name, password_hash, email_verified_at, appearance, created_at)
      values ('b829af75-78fe-4621-b1a6-8e84ed386dde', 'upgrade@concentus.test', 'Perfil sintético',
        '$argon2id$upgrade-probe', now(), 'dark', now());
      insert into concentus.identity_sessions (id, account_id, token_hash, remember, created_at, last_seen_at, expires_at)
      values ('eed2eca5-01a6-45e9-9a42-9fd167107f38', 'b829af75-78fe-4621-b1a6-8e84ed386dde',
        repeat('a', 64), false, now(), now(), now() + interval '1 hour');
    `.execute(upgrade);
    const identity = () =>
      sql`
      select a.email, a.appearance, a.email_verified_at, s.id, s.token_hash, s.expired
      from concentus.accounts a
      join (select id, account_id, token_hash, expires_at < now() as expired
        from concentus.identity_sessions) s on s.account_id = a.id
    `
        .execute(upgrade)
        .then(({ rows }) => rows);
    const baseline = await identity();
    expect(baseline).toHaveLength(1);
    expect(await migrate(upgrade)).toEqual(['003_tenancy']);
    expect(await identity()).toEqual(baseline);
    expect(
      (await sql`select count(*)::int as total from concentus.organizations`.execute(upgrade)).rows,
    ).toEqual([{ total: 0 }]);
  } finally {
    await upgrade.destroy();
    await rm(folder, { recursive: true });
  }
});
