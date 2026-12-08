import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { sql, type Transaction } from 'kysely';
import { expect } from 'vitest';
import { hashPassword } from '../src/identity/passwords.js';
import { makeDatabase, migrate } from '../src/migrations.js';
import { postgresFixture } from './postgres-fixture.js';

export const password = 'Frase sintética de ensaio com viola e partitura';
const runtimeRole = 's04_runtime';
const auditRole = 's04_audit';
const bootstrapRole = 's04_bootstrap';
const runtimeApplication = 'concentus-s04-runtime';
const clockStart = Math.floor(Date.now() / 30_000) * 30_000 + 10_000;
const clockPreload = `
const fs = require('node:fs');
const RealDate = Date;
const current = () => Number(fs.readFileSync(process.env.S04_TEST_CLOCK, 'utf8'));
globalThis.Date = new Proxy(RealDate, {
  construct(target, args, newTarget) {
    return Reflect.construct(target, args.length ? args : [current()], newTarget);
  },
  apply(target) { return new target(current()).toString(); },
  get(target, key, receiver) {
    return key === 'now' ? current : Reflect.get(target, key, receiver);
  },
});
`;

type Database = ReturnType<typeof makeDatabase>;
export type Account = { id: string; email: string };
type Role =
  | 'member'
  | 'organization_admin'
  | 'member_manager'
  | 'library_manager'
  | 'communication_manager'
  | 'contextual_leader';
type Enrollment = { enrollmentId: string; secret: string };
type DatabaseContext = Transaction<Record<never, never>>;

export class TestBrowser {
  csrf = '';
  readonly cookies = new Map<string, string>();

  constructor(readonly origin: string) {}

  copy() {
    const browser = new TestBrowser(this.origin);
    browser.csrf = this.csrf;
    for (const [name, value] of this.cookies) browser.cookies.set(name, value);
    return browser;
  }

  async request(
    path: string,
    method = 'GET',
    body?: object,
    overrides: Record<string, string> = {},
  ) {
    const headers = new Headers({ Origin: this.origin });
    if (this.csrf) headers.set('X-CSRF-Token', this.csrf);
    const cookies = [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    if (cookies) headers.set('Cookie', cookies);
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    for (const [name, value] of Object.entries(overrides)) headers.set(name, value);

    const response = await fetch(`${this.origin}/api${path}`, {
      method,
      headers,
      body: body === undefined ? null : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    for (const entry of response.headers.getSetCookie()) {
      const pair = entry.split(';', 1)[0] ?? '';
      const separator = pair.indexOf('=');
      if (separator < 1) continue;
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      if (value && !/;\s*Max-Age=0\b/i.test(entry)) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }
    return response;
  }

  async refreshCsrf() {
    const csrf = await this.request('/identity/csrf');
    expect(csrf.status).toBe(200);
    this.csrf = ((await csrf.json()) as { csrfToken: string }).csrfToken;
    return this.csrf;
  }

  async login(account: Account, remember = false, credential = password) {
    await this.refreshCsrf();
    const response = await this.request('/identity/login', 'POST', {
      email: account.email,
      password: credential,
      remember,
    });
    if (response.ok) {
      const result = (await response.clone().json()) as { csrfToken: string };
      this.csrf = result.csrfToken;
    }
    return response;
  }

  async verifiedLogin(account: Account, remember = false) {
    const response = await this.login(account, remember);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ account: { id: account.id } });
    return this;
  }
}

async function originOnLoopback() {
  const server = createServer();
  const ready = once(server, 'listening');
  server.listen(0, '127.0.0.1');
  await ready;
  const address = server.address();
  const closed = once(server, 'close');
  server.close();
  await closed;
  if (!address || typeof address === 'string') throw new Error('Porta local indisponível.');
  return `http://127.0.0.1:${address.port}`;
}

export async function startPostgres() {
  const postgres = await postgresFixture('identity').start();
  const cluster = makeDatabase(postgres.getConnectionUri());
  const runtimePassword = randomUUID();
  const auditPassword = randomUUID();
  const bootstrapPassword = randomUUID();
  try {
    for (const [role, credential] of [
      [runtimeRole, runtimePassword],
      [auditRole, auditPassword],
      [bootstrapRole, bootstrapPassword],
    ] as const) {
      await sql`create role ${sql.id(role)} login password ${sql.lit(credential)}`.execute(cluster);
    }
  } catch (error) {
    await cluster.destroy();
    await postgres.stop();
    throw error;
  }
  return { postgres, cluster, runtimePassword, auditPassword, bootstrapPassword };
}

export type TestPostgres = Awaited<ReturnType<typeof startPostgres>>;

async function grantRuntime(
  postgres: StartedPostgreSqlContainer,
  databaseName: string,
  file: string,
) {
  execFileSync(
    'docker',
    [
      'exec',
      '-i',
      postgres.getId(),
      'psql',
      '-v',
      'ON_ERROR_STOP=1',
      '-v',
      `runtime_role=${runtimeRole}`,
      '-v',
      `audit_role=${auditRole}`,
      '-v',
      `bootstrap_role=${bootstrapRole}`,
      '-U',
      postgres.getUsername(),
      '-d',
      databaseName,
    ],
    { input: await readFile(`database/roles/${file}`), stdio: 'pipe' },
  );
}

export class S04Fixture {
  readonly logs: string[] = [];
  readonly owner: Database;
  readonly runtime: Database;
  readonly auditReader: Database;
  readonly operatorEnv: NodeJS.ProcessEnv;
  readonly runtimeEnv: NodeJS.ProcessEnv;
  readonly clockPath: string;
  time = clockStart;
  private child?: ChildProcessWithoutNullStreams;
  private accountCount = 0;

  private constructor(
    readonly origin: string,
    private readonly directory: string,
    ownerUrl: URL,
    runtimeUrl: URL,
    auditUrl: URL,
    bootstrapUrl: URL,
  ) {
    this.owner = makeDatabase(ownerUrl.href);
    this.runtime = makeDatabase(runtimeUrl.href);
    this.auditReader = makeDatabase(auditUrl.href);
    this.clockPath = join(directory, 'clock');
    const environment = {
      PATH: process.env.PATH,
      CONCENTUS_LOCAL_IDENTITY: '1',
      CONCENTUS_ORIGIN: origin,
      CONCENTUS_IDENTITY_SECRET: 'ab'.repeat(32),
      CONCENTUS_TOTP_KEY: 'cd'.repeat(32),
      S04_TEST_CLOCK: this.clockPath,
      NODE_OPTIONS: `--require=${JSON.stringify(join(directory, 'clock.cjs'))}`,
    };
    this.operatorEnv = { ...environment, DATABASE_URL: bootstrapUrl.href };
    this.runtimeEnv = {
      ...environment,
      DATABASE_URL: runtimeUrl.href,
      PORT: new URL(origin).port,
    };
  }

  static async create({
    postgres,
    cluster,
    runtimePassword,
    auditPassword,
    bootstrapPassword,
  }: TestPostgres) {
    const origin = await originOnLoopback();
    const databaseName = `concentus_s04_${randomUUID().replaceAll('-', '')}`;
    await sql`create database ${sql.id(databaseName)}`.execute(cluster);
    const ownerUrl = new URL(postgres.getConnectionUri());
    ownerUrl.pathname = `/${databaseName}`;
    const runtimeUrl = new URL(ownerUrl);
    runtimeUrl.username = runtimeRole;
    runtimeUrl.password = runtimePassword;
    runtimeUrl.searchParams.set('application_name', runtimeApplication);
    const auditUrl = new URL(ownerUrl);
    auditUrl.username = auditRole;
    auditUrl.password = auditPassword;
    const bootstrapUrl = new URL(ownerUrl);
    bootstrapUrl.username = bootstrapRole;
    bootstrapUrl.password = bootstrapPassword;

    const directory = await mkdtemp(join(tmpdir(), 'concentus-s04-'));
    const fixture = new S04Fixture(origin, directory, ownerUrl, runtimeUrl, auditUrl, bootstrapUrl);
    try {
      await migrate(fixture.owner);
      await grantRuntime(postgres, databaseName, 'identity-runtime.sql');
      const tenancy = await sql<{ installed: boolean }>`
        select to_regclass('concentus.organizations') is not null as installed
      `.execute(fixture.owner);
      if (tenancy.rows[0]?.installed) {
        await grantRuntime(postgres, databaseName, 'administration-runtime.sql');
      }
      await writeFile(join(directory, 'clock.cjs'), clockPreload);
      await fixture.setTime(clockStart);
      await fixture.startApi();
      return fixture;
    } catch (error) {
      await fixture.close();
      throw error;
    }
  }

  async startApi(overrides: NodeJS.ProcessEnv = {}) {
    if (this.child?.exitCode === null && this.child.signalCode === null) {
      throw new Error('A API de teste já está em execução.');
    }
    this.child = spawn(process.execPath, ['apps/api/dist/main.js'], {
      env: { ...this.runtimeEnv, ...overrides },
    });
    this.child.stdout.setEncoding('utf8').on('data', (message: string) => this.logs.push(message));
    this.child.stderr.setEncoding('utf8').on('data', (message: string) => this.logs.push(message));
    for (let attempt = 0; attempt < 100 && this.child.exitCode === null; attempt++) {
      const response = await fetch(`${this.origin}/api/health`, {
        signal: AbortSignal.timeout(500),
      }).catch(() => null);
      if (response?.ok) return;
      await setTimeout(40);
    }
    await this.stopApi();
    throw new Error(`A API da S04 não iniciou na origem ${this.origin}.`);
  }

  async stopApi() {
    const child = this.child;
    if (child?.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  }

  async close() {
    await this.stopApi();
    await Promise.all([
      this.owner.destroy(),
      this.runtime.destroy(),
      this.auditReader.destroy(),
      rm(this.directory, { recursive: true }),
    ]);
  }

  async setTime(time: number) {
    this.time = time;
    await writeFile(this.clockPath, String(time));
  }

  browser() {
    return new TestBrowser(this.origin);
  }

  async account(verified = true): Promise<Account> {
    const index = ++this.accountCount;
    const id = randomUUID();
    const email = `pessoa-${index}@concentus.test`;
    const hash = await hashPassword(password);
    const now = new Date(this.time);
    await sql`
      insert into concentus.accounts (id, email, name, password_hash, email_verified_at, created_at)
      values (${id}, ${email}, ${`Pessoa sintética ${index}`}, ${hash}, ${verified ? now : null}, ${now})
    `.execute(this.owner);
    return { id, email };
  }

  async organization(name: string, active = true) {
    const id = randomUUID();
    await sql`
      insert into concentus.organizations (id, name, active) values (${id}, ${name}, ${active})
    `.execute(this.owner);
    return id;
  }

  async membership(organizationId: string, account: Account, roles: Role[], active = true) {
    const id = randomUUID();
    await sql`
      insert into concentus.memberships (id, organization_id, account_id, active)
      values (${id}, ${organizationId}, ${account.id}, ${active})
    `.execute(this.owner);
    for (const role of roles) {
      await sql`
        insert into concentus.membership_roles (membership_id, organization_id, role)
        values (${id}, ${organizationId}, ${role})
      `.execute(this.owner);
    }
    return id;
  }

  bootstrap(account: Account) {
    return JSON.parse(
      execFileSync(process.execPath, ['apps/api/dist/platform-bootstrap.js', account.id], {
        env: this.operatorEnv,
        encoding: 'utf8',
      }),
    ) as { code: string };
  }

  async enrollment(browser: TestBrowser, body: { password: string; bootstrapCode?: string }) {
    return enrollmentFrom(await browser.request('/platform/mfa/enroll', 'POST', body));
  }

  confirm(browser: TestBrowser, enrollment: Enrollment, totp?: string) {
    return browser.request('/platform/mfa/confirm', 'POST', {
      enrollmentId: enrollment.enrollmentId,
      totp: totp ?? authenticatorCode(enrollment.secret, this.time),
    });
  }

  async activatePlatform(account: Account, bootstrapCode?: string, session?: TestBrowser) {
    const browser = session ?? (await this.browser().verifiedLogin(account));
    const enrollment = await this.enrollment(browser, {
      password,
      ...(bootstrapCode ? { bootstrapCode } : {}),
    });
    const response = await this.confirm(browser, enrollment);
    expect(response.status).toBe(200);
    const recoveryCodes = await recoveryFrom(response);
    await browser.refreshCsrf();
    return { browser, enrollment, recoveryCodes };
  }

  async authenticatePlatform(browser: TestBrowser, secret: string, confirmedPassword?: string) {
    const response = await browser.request('/platform/mfa/verify', 'POST', {
      totp: authenticatorCode(secret, this.time),
      ...(confirmedPassword === undefined ? {} : { password: confirmedPassword }),
    });
    if (response.ok) await browser.refreshCsrf();
    return response;
  }

  async audit(actor: Account, target?: string) {
    const matchTarget = target ? sql`and target_id = ${target}` : sql``;
    return (
      await sql<{
        actor_id: string;
        tenant_id: string | null;
        action: string;
        target_id: string | null;
        created_at: Date;
        outcome: string;
      }>`
        select actor_id, tenant_id, action, target_id, created_at, outcome
        from concentus.administration_events where actor_id = ${actor.id} ${matchTarget}
      `.execute(this.owner)
    ).rows;
  }

  async rejectAudit(actor: Account) {
    await sql`
      create function public.reject_s04_audit() returns trigger language plpgsql as $$
      begin
        raise exception 'Falha de auditoria induzida pelo teste da S04';
      end;
      $$
    `.execute(this.owner);
    await sql`
      create trigger reject_s04_audit before insert on concentus.administration_events
      for each row when (new.actor_id = ${sql.lit(actor.id)} and new.outcome = 'success')
      execute function public.reject_s04_audit()
    `.execute(this.owner);
  }

  async orderedRace(
    gate: { auditActor: Account } | { revokedSessionAccount: Account },
    first: () => Promise<Response>,
    second: () => Promise<Response>,
    whileBlocked?: () => Promise<void>,
  ) {
    const lock = 4850404;
    await sql`
      create function public.hold_s04_transaction() returns trigger language plpgsql as $$
      begin
        perform pg_advisory_xact_lock(${sql.lit(lock)});
        return new;
      end;
      $$
    `.execute(this.owner);
    if ('auditActor' in gate) {
      await sql`
        create trigger hold_s04_transaction before insert on concentus.administration_events
        for each row when (new.actor_id = ${sql.lit(gate.auditActor.id)} and new.outcome = 'success')
        execute function public.hold_s04_transaction()
      `.execute(this.owner);
    } else {
      await sql`
        create trigger hold_s04_transaction before update on concentus.identity_sessions
        for each row when (new.account_id = ${sql.lit(gate.revokedSessionAccount.id)}
          and new.revoked_at is not null and old.revoked_at is null)
        execute function public.hold_s04_transaction()
      `.execute(this.owner);
    }

    const barrier = await this.owner.startTransaction().execute();
    const { rows: blocker } = await sql<{ pid: number }>`
      select pg_backend_pid() as pid, pg_advisory_xact_lock(${lock})
    `.execute(barrier);
    const blockerPid = blocker[0]?.pid;
    if (blockerPid === undefined) throw new Error('A barreira PostgreSQL não obteve PID.');

    const requests: Promise<Response>[] = [];
    try {
      requests.push(first());
      void requests[0]?.catch(() => undefined);
      const firstPid = await this.waitForRuntimeLock(blockerPid);
      requests.push(second());
      void requests[1]?.catch(() => undefined);
      const secondPid = await this.waitForRuntimeLock(firstPid);
      expect(secondPid).not.toBe(firstPid);
      await whileBlocked?.();
    } finally {
      await barrier.commit().execute();
      await Promise.allSettled(requests);
    }

    const [firstResponse, secondResponse] = await Promise.all(requests);
    if (!firstResponse || !secondResponse)
      throw new Error('A disputa não executou duas requisições.');
    return [firstResponse, secondResponse] as const;
  }

  private async waitForRuntimeLock(blockerPid: number) {
    for (let attempt = 0; attempt < 140; attempt++) {
      const { rows } = await sql<{ pid: number }>`
        select pid from pg_stat_activity where datname = current_database()
          and application_name = ${runtimeApplication} and ${blockerPid} = any(pg_blocking_pids(pid))
      `.execute(this.owner);
      const pid = rows[0]?.pid;
      if (pid !== undefined) return pid;
      await setTimeout(25);
    }
    throw new Error(`O PostgreSQL não confirmou a espera por lock na conexão ${blockerPid}.`);
  }
}

export async function enrollmentFrom(response: Response): Promise<Enrollment> {
  expect(response.status).toBe(200);
  const result = (await response.json()) as Enrollment;
  expect(result.enrollmentId).toMatch(/^[a-f0-9-]{36}$/i);
  expect(result.secret).toMatch(/^[A-Z2-7]+$/);
  return result;
}

export async function recoveryFrom(response: Response) {
  expect(response.status).toBe(200);
  const { recoveryCodes } = (await response.json()) as { recoveryCodes: string[] };
  expect(recoveryCodes.length).toBeGreaterThan(1);
  expect(new Set(recoveryCodes).size).toBe(recoveryCodes.length);
  expect(recoveryCodes.every((code) => /^[A-Za-z0-9_-]{43}$/.test(code))).toBe(true);
  return recoveryCodes;
}

export async function tenantContext(transaction: DatabaseContext, account: Account, id: string) {
  await sql`
    select set_config('concentus.account_id', ${account.id}, true),
           set_config('concentus.organization_id', ${id}, true)
  `.execute(transaction);
}

export function authenticatorCode(secret: string, time: number) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const symbols = secret.toUpperCase().replace(/=+$/, '');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of symbols) {
    const digit = alphabet.indexOf(character);
    if (digit === -1) throw new Error('A configuração TOTP retornou um segredo Base32 inválido.');
    buffer = (buffer << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  expect(bytes.length).toBeGreaterThanOrEqual(16);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 30_000)));
  const digest = createHmac('sha1', Buffer.from(bytes)).update(counter).digest();
  const offset = digest.readUInt8(digest.length - 1) & 0xf;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
