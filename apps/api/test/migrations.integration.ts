import { execFileSync } from 'node:child_process';
import { copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { sql } from 'kysely';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { makeDatabase, migrate, migrationsDirectory } from '../src/migrations.js';

let postgres: StartedPostgreSqlContainer;
let database: ReturnType<typeof makeDatabase>;
const output = (command: string) =>
  execFileSync('docker', ['exec', postgres.getId(), 'sh', '-ec', command], { encoding: 'utf8' });

beforeAll(async () => {
  postgres = await new PostgreSqlContainer('postgres:17.12-bookworm').start();
  database = makeDatabase(postgres.getConnectionUri());
});

afterAll(async () => {
  try {
    await database?.destroy();
  } finally {
    await postgres?.stop();
  }
});

test('ENG-001.4 — migração inicial concorre com reaplicação e registra uma versão', async () => {
  const attempts = await Promise.all([migrate(database), migrate(database)]);
  expect(attempts.flat()).toEqual(['001_foundation']);
  expect(await migrate(database)).toEqual([]);
  expect((await sql`select name from kysely_migration`.execute(database)).rows).toEqual([
    { name: '001_foundation' },
  ]);
});

test('ENG-001.4 — erro de SQL reverte DDL e histórico da transação', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'concentus-migrations-'));
  try {
    await copyFile(
      join(migrationsDirectory, '001_foundation.sql'),
      join(folder, '001_foundation.sql'),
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

test('ENG-001.5 — restauração da baseline em banco isolado preserva dado e aceita atualização', async () => {
  output('createdb -U "$POSTGRES_USER" baseline; createdb -U "$POSTGRES_USER" restored');
  output(
    `psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d baseline -c "create table synthetic_probe (id integer primary key); insert into synthetic_probe values (42)"`,
  );
  output('pg_dump -Fc -U "$POSTGRES_USER" -d baseline -f /tmp/concentus-baseline.dump');
  const baselineUrl = new URL(postgres.getConnectionUri());
  baselineUrl.pathname = '/baseline';
  const upgraded = makeDatabase(baselineUrl.toString());
  try {
    expect(await migrate(upgraded)).toEqual(['001_foundation']);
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
    expect(await migrate(restored)).toEqual(['001_foundation']);
    expect((await sql`select id from synthetic_probe`.execute(restored)).rows).toEqual([
      { id: 42 },
    ]);
  } finally {
    await restored.destroy();
  }
});
