import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { sql } from 'kysely';
import type { IdentityConfig } from './config.js';
import type { Account } from './contracts.js';
import {
  identityDatabase,
  recordEvent,
  type IdentityDatabase,
  type SessionRow,
} from './database.js';
import { checkPassword, digest } from './passwords.js';

const hour = 3_600_000;
const day = 24 * hour;
const rateWindow = 15 * 60_000;
const reauthenticationWindow = 5 * 60_000;

export function freshToken() {
  return randomBytes(32).toString('base64url');
}

function activeAt(now: Date) {
  return sql<boolean>`revoked_at is null and expires_at > ${now}
    and last_seen_at > ${now}::timestamptz -
      case when remember then interval '168 hours' else interval '2 hours' end`;
}

function accountView({ id, email, name, appearance }: Account): Account {
  return { id, email, name, appearance };
}

type Authorized = {
  database: IdentityDatabase;
  account: Account & { password_hash: string };
  session: SessionRow;
  now: Date;
};

type Throttled = { retryAfter: number };

export class IdentityService {
  private readonly database: IdentityDatabase;

  constructor(readonly config: IdentityConfig) {
    this.database = identityDatabase(config.connectionString);
  }

  async onModuleInit() {
    const { rows } = await sql<{ can_manage_audit: boolean }>`
      select has_any_column_privilege('concentus.identity_events', 'select, update')
        or has_table_privilege('concentus.identity_events', 'delete, truncate')
        or pg_has_role(relowner, 'member') as can_manage_audit
      from pg_class where oid = 'concentus.identity_events'::regclass
    `.execute(this.database);
    if (rows[0]?.can_manage_audit !== false) {
      await this.database.destroy();
      throw new Error('A API exige um papel de banco separado da auditoria.');
    }
  }

  onApplicationShutdown() {
    return this.database.destroy();
  }

  csrfToken(purpose: 'session' | 'visitor', token: string) {
    return createHmac('sha256', this.config.secret)
      .update(`csrf:${purpose}:${token}`)
      .digest('base64url');
  }

  private async limit(
    database: IdentityDatabase,
    scope: string,
    identifier: string,
    max: number,
    now: Date,
  ) {
    const key = createHmac('sha256', this.config.secret)
      .update(`rate:${scope}:${identifier}`)
      .digest('hex');
    const cutoff = new Date(now.getTime() - rateWindow);
    const result = await sql`
      insert into concentus.identity_rate_limits as current_bucket
        (scope, key, window_started_at, attempts)
      values (${scope}, ${key}, ${now}, 1)
      on conflict (scope, key) do update set
        window_started_at = case when current_bucket.window_started_at <= ${cutoff}
          then excluded.window_started_at else current_bucket.window_started_at end,
        attempts = case when current_bucket.window_started_at <= ${cutoff}
          then 1 else current_bucket.attempts + 1 end
      where current_bucket.window_started_at <= ${cutoff} or current_bucket.attempts < ${max}
      returning attempts
    `.execute(database);
    if (result.rows.length) return null;
    const bucket = await sql<{ window_started_at: Date }>`
      select window_started_at from concentus.identity_rate_limits where scope = ${scope} and key = ${key}
    `.execute(database);
    const started = bucket.rows[0]?.window_started_at.getTime() ?? now.getTime();
    return {
      retryAfter: Math.max(
        1,
        Math.min(rateWindow / 1000, Math.ceil((started + rateWindow - now.getTime()) / 1000)),
      ),
    };
  }

  async verify(code: string, address: string): Promise<boolean | Throttled> {
    const now = new Date();
    const tokenHash = digest(code);
    let limited = await this.limit(this.database, 'verify-address', address, 40, now);
    if (!limited) {
      const known = await this.database
        .selectFrom('email_verifications')
        .select('account_id')
        .where('token_hash', '=', tokenHash)
        .executeTakeFirst();
      if (known)
        limited = await this.limit(this.database, 'verify-account', known.account_id, 8, now);
    }
    if (limited) {
      await recordEvent(this.database, 'verify', 'throttled', now);
      return limited;
    }
    return this.database.transaction().execute(async (database) => {
      const verification = await database
        .updateTable('email_verifications')
        .set({ consumed_at: now })
        .where('token_hash', '=', tokenHash)
        .where('consumed_at', 'is', null)
        .where('expires_at', '>', sql<Date>`clock_timestamp()`)
        .returning('account_id')
        .executeTakeFirst();
      if (!verification) {
        await recordEvent(database, 'verify', 'denied', now);
        return false;
      }
      await database
        .updateTable('accounts')
        .set({ email_verified_at: now })
        .where('id', '=', verification.account_id)
        .where('email_verified_at', 'is', null)
        .execute();
      await recordEvent(
        database,
        'verify',
        'success',
        now,
        verification.account_id,
        verification.account_id,
      );
      return true;
    });
  }

  async login(
    { email, password, remember }: { email: string; password: string; remember: boolean },
    address: string,
    priorToken: string | undefined,
  ) {
    const now = new Date();
    const limited =
      (await this.limit(this.database, 'login-address', address, 40, now)) ??
      (await this.limit(this.database, 'login-account', email, 8, now));
    if (limited) {
      await recordEvent(this.database, 'login', 'throttled', now);
      return limited;
    }
    const account = await this.database
      .selectFrom('accounts')
      .selectAll()
      .where('email', '=', email)
      .executeTakeFirst();
    if (!(await checkPassword(password, account?.password_hash)) || !account?.email_verified_at) {
      await recordEvent(this.database, 'login', 'denied', now, null, account?.id);
      return null;
    }
    return this.database.transaction().execute(async (database) => {
      const created = new Date();
      const token = freshToken();
      const session: SessionRow = {
        id: randomUUID(),
        account_id: account.id,
        token_hash: digest(token),
        remember,
        created_at: created,
        last_seen_at: created,
        expires_at: new Date(created.getTime() + (remember ? 30 * day : 12 * hour)),
        reauthenticated_at: null,
        revoked_at: null,
      };
      if (priorToken) {
        await database
          .updateTable('identity_sessions')
          .set({ revoked_at: created })
          .where('token_hash', '=', digest(priorToken))
          .where('revoked_at', 'is', null)
          .execute();
      }
      await database.insertInto('identity_sessions').values(session).execute();
      await recordEvent(database, 'login', 'success', created, account.id, session.id);
      return { account: accountView(account), token, seconds: remember ? 2_592_000 : undefined };
    });
  }

  private async withSession<T>(
    token: string | undefined,
    operation: (authorized: Authorized) => Promise<T>,
  ) {
    if (!token) return null;
    const tokenHash = digest(token);
    return this.database.transaction().execute(async (database) => {
      const existing = await database
        .selectFrom('identity_sessions')
        .select('account_id')
        .where('token_hash', '=', tokenHash)
        .executeTakeFirst();
      if (!existing) return null;
      // Account mutations use this lock before touching any session for the same owner.
      const account = await database
        .selectFrom('accounts')
        .selectAll()
        .where('id', '=', existing.account_id)
        .where('email_verified_at', 'is not', null)
        .forNoKeyUpdate()
        .executeTakeFirst();
      if (!account) return null;
      const now = new Date();
      const session = await database
        .updateTable('identity_sessions')
        .set({ last_seen_at: sql<Date>`greatest(last_seen_at, ${now})` })
        .where('token_hash', '=', tokenHash)
        .where(activeAt(now))
        .returningAll()
        .executeTakeFirst();
      if (!session) return null;
      return operation({ database, account, session, now });
    });
  }

  async sessionActive(token: string) {
    const session = await this.database
      .selectFrom('identity_sessions')
      .select('id')
      .where('token_hash', '=', digest(token))
      .where(activeAt(new Date()))
      .executeTakeFirst();
    return Boolean(session);
  }

  account(token: string | undefined) {
    return this.withSession(token, async ({ account }) => accountView(account));
  }

  updateAccount(
    token: string | undefined,
    change: Pick<Account, 'name'> | Pick<Account, 'appearance'>,
  ) {
    return this.withSession(token, async ({ account, database, now }) => {
      const updated = await database
        .updateTable('accounts')
        .set(change)
        .where('id', '=', account.id)
        .returning(['id', 'email', 'name', 'appearance'])
        .executeTakeFirstOrThrow();
      const action = 'name' in change ? 'update_profile' : 'update_appearance';
      await recordEvent(database, action, 'success', now, account.id, account.id);
      return accountView(updated);
    });
  }

  logout(token: string | undefined) {
    return this.withSession(token, async ({ account, database, now, session }) => {
      await database
        .updateTable('identity_sessions')
        .set({ revoked_at: now })
        .where('id', '=', session.id)
        .execute();
      await recordEvent(database, 'logout', 'success', now, account.id, session.id);
      return true;
    });
  }

  reauthenticate(token: string | undefined, password: string, address: string) {
    return this.withSession(token, async ({ account, database, now, session }) => {
      const limited =
        (await this.limit(database, 'reauth-address', address, 40, now)) ??
        (await this.limit(database, 'reauth-account', account.id, 8, now));
      if (limited) {
        await recordEvent(database, 'reauthenticate', 'throttled', now, account.id, session.id);
        return limited;
      }
      if (!(await checkPassword(password, account.password_hash))) {
        await recordEvent(database, 'reauthenticate', 'denied', now, account.id, session.id);
        return null;
      }
      const next = freshToken();
      await database
        .updateTable('identity_sessions')
        .set({ token_hash: digest(next), reauthenticated_at: now })
        .where('id', '=', session.id)
        .execute();
      await recordEvent(database, 'reauthenticate', 'success', now, account.id, session.id);
      return {
        token: next,
        seconds: session.remember
          ? Math.max(0, Math.ceil((session.expires_at.getTime() - Date.now()) / 1000))
          : undefined,
      };
    });
  }

  sessions(token: string | undefined) {
    return this.withSession(token, async ({ account, database, now, session }) => {
      const rows = await database
        .selectFrom('identity_sessions')
        .select(['id', 'created_at', 'last_seen_at', 'expires_at', 'remember'])
        .where('account_id', '=', account.id)
        .where(activeAt(now))
        .orderBy('created_at', 'desc')
        .orderBy('id')
        .execute();
      return rows.map(({ id, remember, created_at, last_seen_at, expires_at }) => ({
        id,
        current: id === session.id,
        createdAt: created_at.toISOString(),
        lastSeenAt: last_seen_at.toISOString(),
        expiresAt: expires_at.toISOString(),
        remember,
      }));
    });
  }

  revoke(token: string | undefined, targetId: string) {
    return this.withSession(token, async ({ account, database, now, session }) => {
      const recent =
        session.reauthenticated_at &&
        now.getTime() - session.reauthenticated_at.getTime() < reauthenticationWindow;
      if (!recent) {
        await recordEvent(database, 'revoke_session', 'denied', now, account.id, targetId);
        return 'reauthenticate';
      }
      const revoked = await database
        .updateTable('identity_sessions')
        .set({ revoked_at: now })
        .where('account_id', '=', account.id)
        .where('id', '=', targetId)
        .where('id', '!=', session.id)
        .where(activeAt(now))
        .returning('id')
        .executeTakeFirst();
      await recordEvent(
        database,
        'revoke_session',
        revoked ? 'success' : 'denied',
        now,
        account.id,
        targetId,
      );
      return revoked ? 'revoked' : 'missing';
    });
  }
}
