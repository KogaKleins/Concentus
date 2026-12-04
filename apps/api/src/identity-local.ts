import { randomUUID } from 'node:crypto';
import { lstat, mkdir, open, realpath, unlink } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import { z } from 'zod';
import { localDatabaseUrl } from './identity/config.js';
import { email, name } from './identity/contracts.js';
import { identityDatabase, recordEvent, type IdentityDatabase } from './identity/database.js';
import { freshToken } from './identity/identity-service.js';
import { digest, hashPassword, validNewPassword } from './identity/passwords.js';

type VerificationMail = { to: string; code: string };
interface VerificationMailer {
  deliver(message: VerificationMail): Promise<() => Promise<void>>;
}

class LocalOutbox implements VerificationMailer {
  constructor(private readonly directory: string) {}

  async deliver(message: VerificationMail) {
    const file = join(this.directory, randomUUID() + '.json');
    const handle = await open(file, 'wx', 0o600);
    try {
      try {
        await handle.writeFile(JSON.stringify(message) + '\n');
      } finally {
        await handle.close();
      }
    } catch (error) {
      await unlink(file);
      throw error;
    }
    return () => unlink(file);
  }
}

async function localOutbox() {
  const location = process.env.CONCENTUS_MAIL_OUTBOX;
  if (!location || !isAbsolute(location))
    throw new Error('Informe o caminho absoluto da caixa local.');
  const directory = resolve(location);
  await mkdir(directory, { mode: 0o700, recursive: true });
  const status = await lstat(directory);
  if (
    !status.isDirectory() ||
    (status.mode & 0o077) !== 0 ||
    (await realpath(directory)) !== directory
  ) {
    throw new Error('A caixa local precisa ser um diretório privado e físico.');
  }
  return new LocalOutbox(directory);
}

const provisionInput = z.strictObject({ email, name, password: z.string().min(1).max(512) });
type ProvisionInput = z.output<typeof provisionInput>;

async function readProvisionInput() {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > 4096) throw new Error('Entrada acima do limite.');
    chunks.push(chunk);
  }
  const value: unknown = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)),
  );
  return provisionInput.parse(value);
}

async function provision(
  db: IdentityDatabase,
  mailer: VerificationMailer,
  input: ProvisionInput,
  options: { id?: string; verified?: boolean } = {},
) {
  if (!validNewPassword(input.password, input.email)) throw new Error('Senha recusada.');
  const passwordHash = await hashPassword(input.password);
  const now = new Date();
  let undoDelivery: (() => Promise<void>) | undefined;
  try {
    return await db.transaction().execute(async (database) => {
      const account = await database
        .insertInto('accounts')
        .values({
          id: options.id ?? randomUUID(),
          email: input.email,
          name: input.name,
          password_hash: passwordHash,
          email_verified_at: options.verified ? now : null,
          appearance: 'system',
          created_at: now,
        })
        .onConflict((conflict) => conflict.column('email').doNothing())
        .returning('id')
        .executeTakeFirst();
      if (!account) return false;
      if (!options.verified) {
        const code = freshToken();
        await database
          .insertInto('email_verifications')
          .values({
            account_id: account.id,
            token_hash: digest(code),
            expires_at: new Date(now.getTime() + 24 * 3_600_000),
            consumed_at: null,
          })
          .execute();
        undoDelivery = await mailer.deliver({ to: input.email, code });
      }
      await recordEvent(database, 'provision', 'success', now, null, account.id);
      return true;
    });
  } catch (error) {
    await undoDelivery?.();
    throw error;
  }
}

async function seedDemo(db: IdentityDatabase, mailer: VerificationMailer) {
  const password = 'Demonstração local de pauta e estante';
  await provision(
    db,
    mailer,
    { email: 'musica@concentus.test', name: 'Música de demonstração', password },
    { id: '5761cf0f-a368-482d-b862-220947842fd5', verified: true },
  );
  await provision(
    db,
    mailer,
    { email: 'ensaio@concentus.test', name: 'Ensaio de demonstração', password },
    { id: '39743170-014a-42f6-9f29-ffbf2db1c902' },
  );
}

async function main() {
  const url = localDatabaseUrl();
  const command = process.argv[2];
  if (process.argv.length !== 3 || (command !== 'seed-demo' && command !== 'provision')) {
    throw new Error('Comando de identidade local inválido.');
  }
  if (
    command === 'seed-demo' &&
    !['/concentus_demo', '/concentus_browser'].includes(url.pathname)
  ) {
    throw new Error('O seed requer um banco descartável de demonstração.');
  }
  const outbox = await localOutbox();
  const db = identityDatabase(url.toString());
  try {
    if (command === 'seed-demo') {
      await seedDemo(db, outbox);
    } else if (!(await provision(db, outbox, await readProvisionInput()))) {
      throw new Error('Não foi possível provisionar a conta.');
    }
    console.log('Operação local concluída.');
  } finally {
    await db.destroy();
  }
}

main().catch(() => {
  console.error('Operação local recusada. Confira o ambiente, a entrada e a política de senhas.');
  process.exitCode = 1;
});
