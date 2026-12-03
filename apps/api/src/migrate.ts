import { makeDatabase, migrate } from './migrations.js';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL ausente.');

  const database = makeDatabase(connectionString);
  try {
    const applied = await migrate(database);
    console.log(applied.length ? applied.join('\n') : 'Migrações já aplicadas.');
  } finally {
    await database.destroy();
  }
}

main().catch(() => {
  console.error('Migração falhou. Confira a configuração local e os logs do PostgreSQL.');
  process.exitCode = 1;
});
