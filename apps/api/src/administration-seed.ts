import { sql } from 'kysely';
import { localDatabaseUrl } from './identity/config.js';
import { identityDatabase } from './identity/database.js';
import { hashPassword } from './identity/passwords.js';

const organizations = [
  {
    id: 'e0abbc2b-c851-413c-9ba9-845b02600bac',
    name: 'Orquestra Aurora',
    monogram: 'OA',
    preset: 'concentus',
  },
  {
    id: '0a6bea39-3358-4ccc-b27b-aa94482c7408',
    name: 'Orquestra Horizonte',
    monogram: 'OH',
    preset: 'alto',
  },
] as const;
const accounts = [
  {
    id: '2d600358-6b3f-421b-9c94-a25b8b76ad97',
    email: 'pauta@concentus.test',
    name: 'Pauta de demonstração',
  },
  {
    id: '1ee2a570-f774-4c2d-a1c9-92d79390400f',
    email: 'gestao@concentus.test',
    name: 'Gestão de demonstração',
  },
  {
    id: '3d5acb71-c8b5-48ba-bd2b-474d342e280f',
    email: 'plataforma@concentus.test',
    name: 'Plataforma de demonstração',
  },
] as const;
const links = [
  {
    id: 'a771145a-a1c0-4df2-a435-f8578e4bbc66',
    organization: organizations[0].id,
    email: 'pauta@concentus.test',
    role: 'member',
    active: true,
  },
  {
    id: 'c97710ae-6aa3-408e-aa3d-79fa980c53bf',
    organization: organizations[0].id,
    email: 'gestao@concentus.test',
    role: 'member',
    active: true,
  },
  {
    id: '9c0b35f3-d60a-4b00-81b3-c6c415bd286d',
    organization: organizations[0].id,
    email: 'musica@concentus.test',
    role: 'organization_admin',
    active: true,
  },
  {
    id: '2556f6ec-49ba-4587-87a1-3f0205a70b88',
    organization: organizations[1].id,
    email: 'musica@concentus.test',
    role: 'member',
    active: true,
  },
  {
    id: '63eeef08-56c8-48b1-9d6d-da12b688fde1',
    organization: organizations[1].id,
    email: 'gestao@concentus.test',
    role: 'organization_admin',
    active: true,
  },
  {
    id: 'f6862cca-c3e2-4f9f-96ad-91cf57933d52',
    organization: organizations[0].id,
    email: 'ensaio@concentus.test',
    role: 'member',
    active: false,
  },
] as const;

async function main() {
  const url = localDatabaseUrl();
  if (!['/concentus_demo', '/concentus_browser'].includes(url.pathname)) {
    throw new Error('O seed requer um banco descartável de demonstração.');
  }
  const connection = identityDatabase(url.toString());
  try {
    const password = await hashPassword('Demonstração local de pauta e estante');
    await connection.transaction().execute(async (database) => {
      for (const account of accounts) {
        await sql`
          insert into concentus.accounts (id, email, name, password_hash, email_verified_at, created_at)
          values (${account.id}, ${account.email}, ${account.name}, ${password}, now(), now())
          on conflict (email) do nothing
        `.execute(database);
      }
      for (const { id, name, monogram, preset } of organizations) {
        await sql`
          insert into concentus.organizations (id, name, monogram, preset)
          values (${id}, ${name}, ${monogram}, ${preset}) on conflict (id) do nothing
        `.execute(database);
      }
      for (const link of links) {
        const result = await sql`
          insert into concentus.memberships (id, organization_id, account_id, active)
          select ${link.id}::uuid, ${link.organization}::uuid, id, ${link.active}
          from concentus.accounts where email = ${link.email} on conflict do nothing
          returning id
        `.execute(database);
        if (result.rows.length) {
          await sql`
            insert into concentus.membership_roles (organization_id, membership_id, role)
            values (${link.organization}, ${link.id}, ${link.role})
          `.execute(database);
        }
      }
    });
    console.log('Demonstração institucional preparada.');
  } finally {
    await connection.destroy();
  }
}

main().catch(() => {
  console.error('Seed institucional recusado. Confira o banco descartável de demonstração.');
  process.exitCode = 1;
});
