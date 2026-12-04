import type { Generated, Kysely } from 'kysely';
import { makeDatabase } from '../migrations.js';
import type { Account } from './contracts.js';

type AccountRow = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  appearance: Account['appearance'];
  created_at: Date;
  email_verified_at: Date | null;
};

type EmailVerification = {
  token_hash: string;
  account_id: string;
  expires_at: Date;
  consumed_at: Date | null;
};

export type SessionRow = {
  id: string;
  token_hash: string;
  account_id: string;
  remember: boolean;
  created_at: Date;
  last_seen_at: Date;
  expires_at: Date;
  reauthenticated_at: Date | null;
  revoked_at: Date | null;
};

type Event = {
  actor_id: string | null;
  target_id: string | null;
  action:
    | 'provision'
    | 'verify'
    | 'login'
    | 'logout'
    | 'reauthenticate'
    | 'revoke_session'
    | 'update_profile'
    | 'update_appearance';
  outcome: 'success' | 'denied' | 'throttled';
  created_at: Date;
};

type Tables = {
  accounts: AccountRow;
  email_verifications: EmailVerification;
  identity_sessions: SessionRow;
  identity_events: Event & { id: Generated<string>; tenant_id: Generated<string | null> };
};

export type IdentityDatabase = Kysely<Tables>;

export function identityDatabase(connectionString: string) {
  return makeDatabase<Tables>(connectionString).withSchema('concentus');
}

export async function recordEvent(
  database: IdentityDatabase,
  action: Event['action'],
  outcome: Event['outcome'],
  now: Date,
  actor: string | null = null,
  target: string | null = null,
) {
  await database
    .insertInto('identity_events')
    .values({ action, outcome, created_at: now, actor_id: actor, target_id: target })
    .execute();
}
