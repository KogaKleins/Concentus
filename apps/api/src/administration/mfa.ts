import { randomUUID } from 'node:crypto';
import { sql } from 'kysely';
import type { IdentityDatabase } from '../identity/database.js';
import { freshToken } from '../identity/identity-service.js';
import { checkPassword, digest } from '../identity/passwords.js';
import {
  type AdministrativeSession,
  AdministrationFailure,
  forbidden,
  platformAuthorized,
} from './context.js';
import { newSecret, openSecret, sealSecret, totpStep } from './totp.js';

type EnrollmentKind = 'bootstrap' | 'grant' | 'recover' | 'replace';
type Enrollment = {
  kind: EnrollmentKind;
  secret: string;
  authorization_hash: string | null;
  factor_id: string | null;
  grant_id: string | null;
};
type Factor = { version: string; secret: string };
type Admin = { state: 'active' | 'pending' | 'revoked'; version: string };

function denied(): never {
  throw new AdministrationFailure(
    403,
    'mfa_denied',
    'Não foi possível confirmar os dados do autenticador.',
  );
}

async function currentAdministrator(database: IdentityDatabase, accountId: string) {
  const result = await sql<Admin>`
    select state, version from concentus.platform_administrators where account_id = ${accountId}
  `.execute(database);
  return result.rows[0];
}

async function activeFactor({ database, account }: AdministrativeSession) {
  const result = await sql<Factor>`
    select f.version, f.secret from concentus.platform_factors f
    join concentus.platform_administrators p using (account_id)
    where f.account_id = ${account.id} and p.state = 'active'
  `.execute(database);
  return result.rows[0] ?? denied();
}

async function requirePassword({ account }: AdministrativeSession, password: string) {
  if (!(await checkPassword(password, account.password_hash))) denied();
}

async function consumeTotp(
  { database, account }: AdministrativeSession,
  key: Buffer,
  factor: Factor,
  code: string,
) {
  const step = totpStep(openSecret(key, account.id, factor.secret), code, Date.now());
  if (step === null) return denied();
  const result = await sql`
    update concentus.platform_factors set last_step = ${step}
    where account_id = ${account.id} and version = ${factor.version} and last_step < ${step}
    returning version
  `.execute(database);
  if (!result.rows.length) return denied();
}

async function matchBootstrap(database: IdentityDatabase, hash: string) {
  const result = await sql<{ valid: boolean }>`
    select concentus.bootstrap_matches(${hash}) as valid
  `.execute(database);
  return result.rows[0]?.valid === true;
}

async function hasRecoveryCode(database: IdentityDatabase, accountId: string, hash: string) {
  const result = await sql`
    select 1 from concentus.platform_recovery_codes where account_id = ${accountId} and code_hash = ${hash}
  `.execute(database);
  return result.rows.length > 0;
}

async function start(
  { database, account, session }: AdministrativeSession,
  key: Buffer,
  kind: EnrollmentKind,
  options: { authorizationHash?: string; factorId?: string; grantId?: string } = {},
) {
  const enrollmentId = randomUUID();
  const secret = newSecret();
  await sql`
    delete from concentus.platform_enrollments where account_id = ${account.id} and expires_at <= clock_timestamp()
  `.execute(database);
  await sql`
    insert into concentus.platform_enrollments
      (id, session_id, account_id, kind, secret, authorization_hash, factor_id, grant_id, expires_at)
    values (
      ${enrollmentId}, ${session.id}, ${account.id}, ${kind}, ${sealSecret(key, account.id, secret)},
      ${options.authorizationHash ?? null}, ${options.factorId ?? null}, ${options.grantId ?? null},
      clock_timestamp() + interval '10 minutes'
    )
    on conflict (session_id) do update set
      id = excluded.id, kind = excluded.kind, secret = excluded.secret,
      authorization_hash = excluded.authorization_hash, factor_id = excluded.factor_id,
      grant_id = excluded.grant_id, expires_at = excluded.expires_at
  `.execute(database);
  return { enrollmentId, secret };
}

export async function enrollmentStatus({ database, account, session }: AdministrativeSession) {
  if (session.remember) return { state: 'persistent', recent: false } as const;
  const admin = await currentAdministrator(database, account.id);
  if (admin?.state === 'active') {
    const verified = await platformAuthorized(database, false);
    return {
      state: verified ? 'verified' : 'challenge',
      recent: verified && (await platformAuthorized(database, true)),
    } as const;
  }
  if (admin?.state === 'pending') return { state: 'pending', recent: false } as const;
  const gate = await sql<{ bootstrap: boolean }>`
    select not bootstrap_completed and bootstrap_account_id = ${account.id}
      and bootstrap_expires_at > clock_timestamp() as bootstrap
    from concentus.platform_gate
  `.execute(database);
  return { state: gate.rows[0]?.bootstrap ? 'bootstrap' : 'unavailable', recent: false } as const;
}

export async function enroll(
  session: AdministrativeSession,
  key: Buffer,
  { password, bootstrapCode }: { password: string; bootstrapCode?: string | undefined },
) {
  await requirePassword(session, password);
  if (bootstrapCode) {
    const authorizationHash = digest(bootstrapCode);
    if (!(await matchBootstrap(session.database, authorizationHash))) return denied();
    return start(session, key, 'bootstrap', { authorizationHash });
  }

  const admin = await currentAdministrator(session.database, session.account.id);
  if (admin?.state !== 'pending') return denied();
  return start(session, key, 'grant', { grantId: admin.version });
}

export async function recover(
  session: AdministrativeSession,
  key: Buffer,
  { password, recoveryCode }: { password: string; recoveryCode: string },
) {
  await requirePassword(session, password);
  const factor = await activeFactor(session);
  const authorizationHash = digest(recoveryCode);
  if (!(await hasRecoveryCode(session.database, session.account.id, authorizationHash)))
    return denied();
  return start(session, key, 'recover', { authorizationHash, factorId: factor.version });
}

export async function replace(
  session: AdministrativeSession,
  key: Buffer,
  { password, totp }: { password: string; totp: string },
) {
  await requirePassword(session, password);
  const factor = await activeFactor(session);
  await consumeTotp(session, key, factor, totp);
  return start(session, key, 'replace', { factorId: factor.version });
}

async function issueCodes(database: IdentityDatabase, accountId: string) {
  const recoveryCodes = Array.from({ length: 8 }, () => freshToken());
  await sql`delete from concentus.platform_recovery_codes where account_id = ${accountId}`.execute(
    database,
  );
  await sql`
    insert into concentus.platform_recovery_codes (account_id, code_hash)
    select ${accountId}::uuid, hash from unnest(${recoveryCodes.map(digest)}::text[]) as hash
  `.execute(database);
  return { recoveryCodes };
}

async function establishProof(
  { database, account, session }: AdministrativeSession,
  version: string,
  sensitive: boolean,
) {
  const nextToken = freshToken();
  await database
    .updateTable('identity_sessions')
    .set({ token_hash: digest(nextToken) })
    .where('id', '=', session.id)
    .execute();
  await sql`
    insert into concentus.platform_proofs (session_id, account_id, factor_id, sensitive_at)
    values (${session.id}, ${account.id}, ${version}, ${sensitive ? new Date() : null})
    on conflict (session_id) do update set
      factor_id = excluded.factor_id,
      sensitive_at = case when platform_proofs.factor_id = excluded.factor_id
        then coalesce(excluded.sensitive_at, platform_proofs.sensitive_at) else excluded.sensitive_at end
  `.execute(database);
  return nextToken;
}

async function authorizeEnrollment(session: AdministrativeSession, enrollment: Enrollment) {
  const { database, account } = session;
  if (enrollment.kind === 'bootstrap') {
    const completed = await sql<{ valid: boolean }>`
      select concentus.bootstrap_finish(${enrollment.authorization_hash}) as valid
    `.execute(database);
    if (!completed.rows[0]?.valid) return denied();
    await sql`
      insert into concentus.platform_administrators (account_id, state) values (${account.id}, 'active')
    `.execute(database);
    return;
  }

  if (enrollment.kind === 'grant') {
    const activated = await sql`
      update concentus.platform_administrators set state = 'active' where account_id = ${account.id}
        and state = 'pending' and version = ${enrollment.grant_id} returning account_id
    `.execute(database);
    if (!activated.rows.length) return denied();
    return;
  }

  const factor = await activeFactor(session);
  if (factor.version !== enrollment.factor_id) return denied();
  if (
    enrollment.kind === 'recover' &&
    (!enrollment.authorization_hash ||
      !(await hasRecoveryCode(database, account.id, enrollment.authorization_hash)))
  )
    return denied();
}

export async function confirm(
  session: AdministrativeSession,
  key: Buffer,
  { enrollmentId, totp }: { enrollmentId: string; totp: string },
) {
  const { database, account } = session;
  const result = await sql<Enrollment>`
    select kind, secret, authorization_hash, factor_id, grant_id from concentus.platform_enrollments
    where id = ${enrollmentId} and session_id = ${session.session.id}
      and account_id = ${account.id} and expires_at > clock_timestamp()
  `.execute(database);
  const enrollment = result.rows[0];
  if (!enrollment) return denied();
  const step = totpStep(openSecret(key, account.id, enrollment.secret), totp, Date.now());
  if (step === null) return denied();

  await authorizeEnrollment(session, enrollment);
  const version = randomUUID();
  await sql`
    insert into concentus.platform_factors (account_id, version, secret, last_step)
      values (${account.id}, ${version}, ${enrollment.secret}, ${step})
    on conflict (account_id) do update set
      version = excluded.version, secret = excluded.secret, last_step = excluded.last_step
  `.execute(database);
  await sql`delete from concentus.platform_enrollments where account_id = ${account.id}`.execute(
    database,
  );
  const response = await issueCodes(database, account.id);
  if (enrollment.kind === 'recover' || enrollment.kind === 'replace') {
    await database
      .updateTable('identity_sessions')
      .set({ revoked_at: new Date() })
      .where('account_id', '=', account.id)
      .where('revoked_at', 'is', null)
      .execute();
    return { response, token: null };
  }
  return { response, token: await establishProof(session, version, false) };
}

export async function verify(
  session: AdministrativeSession,
  key: Buffer,
  { totp, password }: { totp: string; password?: string | undefined },
) {
  if (password !== undefined) await requirePassword(session, password);
  const factor = await activeFactor(session);
  await consumeTotp(session, key, factor, totp);
  return establishProof(session, factor.version, password !== undefined);
}

export async function regenerate({ database, account }: AdministrativeSession) {
  if (!(await platformAuthorized(database, true))) return forbidden();
  return issueCodes(database, account.id);
}
