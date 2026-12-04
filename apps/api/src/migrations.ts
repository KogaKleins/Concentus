import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Migrator, type Migration, type MigrationProvider } from 'kysely/migration';
import { Pool } from 'pg';

export const migrationsDirectory = resolve(__dirname, '../../../database/migrations');

export function makeDatabase<Schema = Record<never, never>>(connectionString: string) {
  return new Kysely<Schema>({
    dialect: new PostgresDialect({ pool: new Pool({ connectionString }) }),
  });
}

function sqlMigrations(directory: string): MigrationProvider {
  return {
    async getMigrations() {
      const migrations: Record<string, Migration> = {};
      for (const file of await readdir(directory, { withFileTypes: true })) {
        if (!file.name.endsWith('.sql')) continue;
        if (!file.isFile() || !/^\d{3,}_[a-z0-9_]+\.sql$/.test(file.name)) {
          throw new Error(`Nome ou tipo inválido para migração: ${file.name}`);
        }
        const source = await readFile(join(directory, file.name), 'utf8');
        migrations[file.name.slice(0, -4)] = {
          async up(db) {
            await sql.raw(source).execute(db);
          },
        };
      }
      if (!Object.keys(migrations).length) throw new Error('Nenhuma migração SQL encontrada.');
      return migrations;
    },
  };
}

export async function migrate<Schema>(database: Kysely<Schema>, directory = migrationsDirectory) {
  const runner = new Migrator({ db: database, provider: sqlMigrations(directory) });
  const { error, results } = await runner.migrateToLatest();
  if (error) throw error;
  return (results ?? []).map(({ migrationName }) => migrationName);
}
