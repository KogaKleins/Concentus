import { sql } from 'kysely';
import { recordAdministration } from './administration/context.js';
import { id } from './identity/contracts.js';
import { identityDatabase } from './identity/database.js';
import { freshToken } from './identity/identity-service.js';
import { digest } from './identity/passwords.js';

async function main() {
  const accountId = id.parse(process.argv[2]);
  const url = process.env.DATABASE_URL;
  if (process.argv.length !== 3 || !url) throw new Error('Configuração inválida.');
  const connection = identityDatabase(url);

  try {
    const code = await connection.transaction().execute(async (database) => {
      const account = await sql`
        select id from concentus.accounts where id = ${accountId} and email_verified_at is not null
      `.execute(database);
      if (!account.rows.length) throw new Error('Conta indisponível.');
      const token = freshToken();
      const result = await sql`
        update concentus.platform_gate
        set bootstrap_account_id = ${accountId}, bootstrap_hash = ${digest(token)},
          bootstrap_expires_at = clock_timestamp() + interval '30 minutes'
        where singleton and not bootstrap_completed returning singleton
      `.execute(database);
      if (!result.rows.length) throw new Error('Bootstrap encerrado.');
      await recordAdministration(database, 'bootstrap_issue', 'success', null, null, accountId);
      return token;
    });
    console.log(JSON.stringify({ code }));
  } finally {
    await connection.destroy();
  }
}

main().catch(() => {
  console.error(
    'Bootstrap recusado. Confira a conta indicada, o papel do operador e o estado inicial.',
  );
  process.exitCode = 1;
});
