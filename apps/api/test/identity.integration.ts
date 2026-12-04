import { acceptance } from '../../../tests/acceptance.mjs';
import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import { makeDatabase, migrate } from '../src/migrations.js';
import { postgresFixture } from './postgres-fixture.js';

const titles = acceptance.identity.titles;
const password = 'Uma frase longa para a orquestra fictícia 🎻';
const wrongPassword = 'Outra frase da orquestra de demonstração';
const runtimeRole = 'identity_runtime';
const runtimePassword = 's03-runtime-role-synthetic';
const identityPath = '/api/identity';
const httpsOrigin = 'https://concentus.example.test';
const localConfig = {
  PATH: process.env.PATH,
  CONCENTUS_LOCAL_IDENTITY: '1',
  CONCENTUS_IDENTITY_SECRET: 'c'.repeat(64),
};

type Database = ReturnType<typeof makeDatabase>;
type Api = { origin: string; child: ChildProcessWithoutNullStreams; logs: string[] };
type Account = {
  id: string;
  name: string;
  email: string;
  appearance: 'light' | 'dark' | 'system';
};
type IdentitySession = {
  id: string;
  current: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  remember: boolean;
};
type Mail = { to: string; code: string };

let postgres: StartedPostgreSqlContainer;
let admin: Database;
let database: Database;
let runtime: Database;
let api: Api;
let operatorConfig: NodeJS.ProcessEnv;
let runtimeUrl: string;
let operatorOutput: string[];
let outbox: string;
let databaseCount = 0;
const cleanups: (() => Promise<unknown>)[] = [];

async function freePort() {
  const server = createServer();
  const ready = once(server, 'listening');
  server.listen(0, '127.0.0.1');
  await ready;
  const address = server.address();
  const closed = once(server, 'close');
  server.close();
  await closed;
  if (typeof address !== 'object' || address === null) {
    throw new Error('O teste não reservou uma porta TCP no loopback.');
  }
  return address.port;
}

async function stopApi(child: ChildProcessWithoutNullStreams) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  child.kill();
  await exited;
}

async function startApi(
  port: number,
  config: NodeJS.ProcessEnv,
  nodeOptions: string[] = [],
): Promise<Api> {
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [...nodeOptions, 'apps/api/dist/main.js'], {
    env: {
      ...localConfig,
      PORT: String(port),
      CONCENTUS_ORIGIN: origin,
      ...config,
    },
  });
  const logs: string[] = [];
  child.stdout.setEncoding('utf8').on('data', (message: string) => logs.push(message));
  child.stderr.setEncoding('utf8').on('data', (message: string) => logs.push(message));
  try {
    for (let attempt = 0; attempt < 100 && child.exitCode === null; attempt++) {
      const response = await fetch(`${origin}/api/health`, {
        signal: AbortSignal.timeout(500),
      }).catch(() => null);
      if (response?.ok && child.exitCode === null) return { origin, child, logs };
      await setTimeout(40);
    }
    throw new Error(`A API de teste não iniciou na porta ${port}.`);
  } catch (error) {
    await stopApi(child);
    throw error;
  }
}

beforeAll(async () => {
  postgres = await postgresFixture('identity').start();
  admin = makeDatabase(postgres.getConnectionUri());
  await sql`create role ${sql.id(runtimeRole)} login password ${sql.lit(runtimePassword)}`.execute(
    admin,
  );
});

beforeEach(async () => {
  const databaseName = `identity_probe_${++databaseCount}`;
  await sql`create database ${sql.id(databaseName)}`.execute(admin);
  const connection = new URL(postgres.getConnectionUri());
  connection.pathname = `/${databaseName}`;
  database = makeDatabase(connection.toString());
  cleanups.push(() => database.destroy());
  await migrate(database);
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
      '-U',
      postgres.getUsername(),
      '-d',
      databaseName,
    ],
    { input: await readFile('database/roles/identity-runtime.sql') },
  );
  outbox = await mkdtemp(join(tmpdir(), 'concentus-identity-'));
  cleanups.push(() => rm(outbox, { recursive: true }));
  operatorOutput = [];
  operatorConfig = {
    ...localConfig,
    DATABASE_URL: connection.toString(),
    CONCENTUS_MAIL_OUTBOX: outbox,
  };
  connection.username = runtimeRole;
  connection.password = runtimePassword;
  runtimeUrl = connection.toString();
  runtime = makeDatabase(runtimeUrl);
  cleanups.push(() => runtime.destroy());
  api = await startApi(await freePort(), { DATABASE_URL: runtimeUrl });
  cleanups.push(() => stopApi(api.child));
});

afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()));
});

afterAll(async () => {
  try {
    await admin?.destroy();
  } finally {
    await postgres?.stop();
  }
});

type RequestOptions = {
  origin?: string | null;
  csrf?: string | null;
  rawBody?: string | ReadableStream;
  contentType?: string;
};

class Browser {
  readonly cookies = new Map<string, string>();
  csrf: string | undefined;

  constructor(
    private readonly address = api.origin,
    private readonly origin = address,
  ) {}

  async request(path: string, method = 'GET', body?: object, options: RequestOptions = {}) {
    const headers = new Headers();
    const origin = options.origin === undefined ? this.origin : options.origin;
    const csrf = options.csrf === undefined ? this.csrf : options.csrf;
    const cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    if (origin) headers.set('Origin', origin);
    if (csrf) headers.set('X-CSRF-Token', csrf);
    if (cookie) headers.set('Cookie', cookie);
    if (body !== undefined || options.rawBody !== undefined) {
      headers.set('Content-Type', options.contentType ?? 'application/json');
    }
    const response = await fetch(`${this.address}${identityPath}${path}`, {
      method,
      headers,
      body: options.rawBody ?? (body === undefined ? null : JSON.stringify(body)),
      ...(options.rawBody instanceof ReadableStream ? { duplex: 'half' as const } : {}),
      signal: AbortSignal.timeout(30_000),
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

  async bootstrap() {
    const response = await this.request('/csrf');
    expect(response.status).toBe(200);
    const { csrfToken } = (await response.json()) as { csrfToken: string };
    expect(csrfToken).toEqual(expect.any(String));
    expect(csrfToken.length).toBeGreaterThan(0);
    this.csrf = csrfToken;
    return response;
  }

  async login(email: string, remember = false, credential = password) {
    if (!this.csrf) await this.bootstrap();
    const response = await this.request('/login', 'POST', {
      email,
      password: credential,
      remember,
    });
    expect(response.status).toBe(200);
    const document = (await response.json()) as { account: Account; csrfToken: string };
    expect(document.csrfToken).toEqual(expect.any(String));
    this.csrf = document.csrfToken;
    return { account: document.account, response };
  }

  async sessions() {
    const response = await this.request('/sessions');
    expect(response.status).toBe(200);
    return ((await response.json()) as { sessions: IdentitySession[] }).sessions;
  }
}

async function operator(
  input: { email: string; name: string; password: string } | null,
  overrides: NodeJS.ProcessEnv = {},
  command: 'provision' | 'seed-demo' = 'provision',
  zeroFileLimit = false,
) {
  const args = ['apps/api/dist/identity-local.js', command];
  const executable = zeroFileLimit ? 'bash' : process.execPath;
  const executionArgs = zeroFileLimit
    ? ['-c', 'ulimit -f 0 && exec "$@"', 'bash', process.execPath, ...args]
    : args;
  const cli = spawn(executable, executionArgs, {
    env: { ...operatorConfig, ...overrides },
    timeout: 10_000,
  });
  const exited = once(cli, 'close');
  const messages: string[] = [];
  cli.stdout.setEncoding('utf8').on('data', (message: string) => messages.push(message));
  cli.stderr.setEncoding('utf8').on('data', (message: string) => messages.push(message));
  cli.stdin.end(input === null ? undefined : JSON.stringify(input));
  const [code, signal] = (await exited) as [number | null, NodeJS.Signals | null];
  expect(messages.join('')).not.toMatch(/MODULE_NOT_FOUND|ERR_MODULE_NOT_FOUND/);
  expect(signal).toBeNull();
  operatorOutput.push(...messages);
  return code;
}

async function messages() {
  const files = (await readdir(outbox)).filter((file) => file.endsWith('.json'));
  return Promise.all(
    files.map(async (file) => JSON.parse(await readFile(join(outbox, file), 'utf8')) as Mail),
  );
}

async function provision(email: string, credential = password) {
  expect(await operator({ email, password: credential, name: 'Pessoa sintética' })).toBe(0);
  const mail = (await messages()).find((item) => item.to === email);
  expect(mail?.code).toEqual(expect.any(String));
  if (!mail) throw new Error('A mensagem local de verificação não foi entregue.');
  return mail.code;
}

async function verify(email: string) {
  const code = await provision(email);
  const browser = new Browser();
  await browser.bootstrap();
  expect((await browser.request('/verify', 'POST', { code })).status).toBe(200);
  return code;
}

async function currentSession(browser: Browser) {
  const sessions = await browser.sessions();
  const current = sessions.find((session) => session.current);
  if (!current) throw new Error('A listagem omitiu a sessão autenticada atual.');
  return current;
}

function sessionCookie(browser: Browser) {
  const token = browser.cookies.get('concentus_session');
  if (!token) throw new Error('A API local não emitiu o cookie da sessão.');
  return token;
}

test(titles.provision, async () => {
  const input = { email: 'concorrente@example.test', password, name: 'Pessoa sintética' };
  const attempts = await Promise.all([
    operator({ ...input, email: '  Concorrente@Example.Test  ' }),
    operator(input),
  ]);
  expect(attempts.filter((code) => code === 0)).toHaveLength(1);
  expect(attempts.every((code) => code !== null)).toBe(true);
  const { rows } = await sql`select email, email_verified_at from concentus.accounts`.execute(
    database,
  );
  expect(rows).toEqual([{ email: input.email, email_verified_at: null }]);
  expect(await messages()).toEqual([{ to: input.email, code: expect.any(String) }]);

  const browser = new Browser();
  await browser.bootstrap();
  for (const route of ['/register', '/signup', '/provision']) {
    expect((await browser.request(route, 'POST', input)).status).toBe(404);
  }
});

test(titles.provisionGuards, async () => {
  const input = { email: 'guarda@example.test', password, name: 'Pessoa sintética' };
  expect(await operator(input, { NODE_ENV: 'production' })).not.toBe(0);
  const nonLocal = new URL(operatorConfig.DATABASE_URL ?? '');
  // O endereço curinga evita usar DNS ou outro serviço para testar a recusa.
  nonLocal.hostname = '0.0.0.0';
  expect(await operator(input, { DATABASE_URL: nonLocal.toString() })).not.toBe(0);
  expect((await sql`select email from concentus.accounts`.execute(database)).rows).toEqual([]);
  expect(await messages()).toEqual([]);
});

test(titles.provisionDelivery, async () => {
  const input = { email: 'caixa-indisponivel@example.test', name: 'Caixa sintética', password };
  const fault = join(outbox, 'file-size-limit.cjs');
  // O limite do sistema provoca EFBIG após abrir o arquivo, com o PostgreSQL real.
  await writeFile(fault, "process.on('SIGXFSZ', () => {});\n");
  expect(
    await operator(
      input,
      { NODE_OPTIONS: `--require=${JSON.stringify(fault)}` },
      'provision',
      true,
    ),
  ).toBe(1);
  expect(operatorOutput.join('')).toContain('Operação local recusada.');
  for (const table of ['accounts', 'email_verifications', 'identity_events']) {
    const { rows } =
      await sql`select count(*)::int as total from concentus.${sql.id(table)}`.execute(database);
    expect(rows).toEqual([{ total: 0 }]);
  }
  expect((await readdir(outbox)).filter((file) => file.endsWith('.json'))).toEqual([]);
  await provision(input.email);
  const { rows } = await sql`
    select account.email, count(verification.token_hash)::int as codes
    from concentus.accounts account
    join concentus.email_verifications verification on verification.account_id = account.id
    group by account.email
  `.execute(database);
  expect(rows).toEqual([{ email: input.email, codes: 1 }]);
  expect(await messages()).toEqual([{ to: input.email, code: expect.any(String) }]);
});

test(titles.profile, async () => {
  await verify('titular@example.test');
  await verify('alheia@example.test');
  const browser = new Browser();
  const other = new Browser();
  const { account } = await browser.login('titular@example.test');
  const { account: otherAccount } = await other.login('alheia@example.test');
  const anonymous = new Browser();
  await anonymous.bootstrap();

  expect((await anonymous.request('/account')).status).toBe(401);
  expect((await anonymous.request('/profile', 'PATCH', { name: 'Mudança anônima' })).status).toBe(
    401,
  );
  expect(await (await browser.request('/account')).json()).toEqual({ account });
  const response = await browser.request('/profile', 'PATCH', { name: 'Novo nome' });
  expect(response.status).toBe(200);
  const updated = { ...account, name: 'Novo nome' };
  expect(await response.json()).toEqual({ account: updated });
  for (const extra of [{ id: otherAccount.id }, { role: 'admin' }, { tenantId: 'outro' }]) {
    expect(
      (await browser.request('/profile', 'PATCH', { name: 'Indevido', ...extra })).status,
    ).toBe(400);
  }
  for (const name of ['Nome\u0000sintético', 'Nome \ud800']) {
    expect((await browser.request('/profile', 'PATCH', { name })).status).toBe(400);
  }
  expect(await (await browser.request('/account')).json()).toEqual({ account: updated });
  expect(await (await other.request('/account')).json()).toEqual({ account: otherAccount });
});

test(titles.appearance, async () => {
  const email = 'aparencia@example.test';
  await verify(email);
  const first = new Browser();
  const second = new Browser();
  const { account } = await first.login(email);
  await second.login(email);
  expect(account.appearance).toBe('system');
  for (const appearance of ['dark', 'light', 'system']) {
    const update = await first.request('/appearance', 'PATCH', { appearance });
    expect(update.status).toBe(200);
    expect(await update.json()).toEqual({ account: { ...account, appearance } });
    expect(await (await second.request('/account')).json()).toEqual({
      account: { ...account, appearance },
    });
  }
  for (const input of [{ appearance: 'sepia' }, { appearance: 'dark', palette: 'alto' }]) {
    expect((await first.request('/appearance', 'PATCH', input)).status).toBe(400);
  }
  expect(await (await second.request('/account')).json()).toEqual({ account });
});

test(titles.seed, async () => {
  expect(await operator(null, {}, 'seed-demo')).not.toBe(0);
  expect((await sql`select email from concentus.accounts`.execute(database)).rows).toEqual([]);
  expect(await messages()).toEqual([]);

  await sql`create database concentus_demo`.execute(admin);
  const demoUrl = new URL(operatorConfig.DATABASE_URL ?? '');
  demoUrl.pathname = '/concentus_demo';
  const demo = makeDatabase(demoUrl.toString());
  try {
    await migrate(demo);
    const config = { DATABASE_URL: demoUrl.toString() };
    expect(
      await operator(null, { ...config, CONCENTUS_LOCAL_IDENTITY: '0' }, 'seed-demo'),
    ).not.toBe(0);
    expect(await operator(null, { ...config, NODE_ENV: 'production' }, 'seed-demo')).not.toBe(0);
    expect((await sql`select email from concentus.accounts`.execute(demo)).rows).toEqual([]);
    expect(await messages()).toEqual([]);

    const readAccounts = () =>
      sql`select id, email, email_verified_at, password_hash from concentus.accounts order by email`
        .execute(demo)
        .then(({ rows }) => rows);
    expect(await operator(null, config, 'seed-demo')).toBe(0);
    const first = await readAccounts();
    expect(first).toEqual([
      {
        id: expect.any(String),
        email: 'ensaio@concentus.test',
        email_verified_at: null,
        password_hash: expect.stringMatching(/^\$argon2id\$/),
      },
      {
        id: expect.any(String),
        email: 'musica@concentus.test',
        email_verified_at: expect.any(Date),
        password_hash: expect.stringMatching(/^\$argon2id\$/),
      },
    ]);
    const firstMessages = await messages();
    expect(firstMessages).toEqual([{ to: 'ensaio@concentus.test', code: expect.any(String) }]);
    expect(await operator(null, config, 'seed-demo')).toBe(0);
    expect(await readAccounts()).toEqual(first);
    expect(await messages()).toEqual(firstMessages);
  } finally {
    await demo.destroy();
  }
});

test(titles.passwordPolicy, async () => {
  const sizedPassword = (length: number) =>
    Array.from('ôrquestra 🎻 sintética de ensaio '.repeat(length)).slice(0, length).join('');
  await provision('com-15@example.test', sizedPassword(15));
  await provision('com-128@example.test', sizedPassword(128));
  await provision('mesmo-15@example.test', sizedPassword(15));
  for (const credential of [
    sizedPassword(14),
    sizedPassword(129),
    'passwordpassword',
    'qwertyuiopasdfghjkl',
  ]) {
    const input = { email: 'fora-da-politica@example.test', name: 'Teste', password: credential };
    expect(await operator(input)).not.toBe(0);
  }
  const { rows } = await sql<{ email: string; password_hash: string }>`
    select email, password_hash from concentus.accounts order by email
  `.execute(database);
  expect(rows.map((row) => row.email)).toEqual([
    'com-128@example.test',
    'com-15@example.test',
    'mesmo-15@example.test',
  ]);
  const hashes = rows.map((row) => row.password_hash);
  expect(hashes).toEqual(hashes.map(() => expect.stringMatching(/^\$argon2id\$/)));
  expect(new Set(hashes)).toHaveProperty('size', 3);
  const salts = hashes.map((hash) => hash.split('$')[4]);
  expect(salts).toEqual(salts.map(() => expect.stringMatching(/^[a-z\d+/]+$/i)));
  expect(new Set(salts)).toHaveProperty('size', 3);
});

test(titles.login, async () => {
  await verify('verificada@example.test');
  await provision('pendente@example.test');
  const failures: unknown[] = [];
  for (const [email, credential] of [
    ['pendente@example.test', password],
    ['verificada@example.test', wrongPassword],
    ['desconhecida@example.test', password],
  ] as const) {
    const visitor = new Browser();
    await visitor.bootstrap();
    const response = await visitor.request('/login', 'POST', {
      email,
      password: credential,
      remember: false,
    });
    expect(response.status).toBe(401);
    failures.push(await response.json());
    expect(visitor.cookies.has('concentus_session')).toBe(false);
    expect((await visitor.request('/account')).status).toBe(401);
  }
  expect(failures[0]).toEqual(failures[1]);
  expect(failures[1]).toEqual(failures[2]);
  const browser = new Browser();
  const { account } = await browser.login('  VERIFICADA@EXAMPLE.TEST  ');
  expect(account.email).toBe('verificada@example.test');
  expect((await browser.request('/account')).status).toBe(200);
});

test(titles.verification, async () => {
  const email = 'consumo@example.test';
  const expiredEmail = 'expirada@example.test';
  const code = await provision(email);
  const expired = await provision(expiredEmail);
  const browser = new Browser();
  await browser.bootstrap();
  await sql`
    update concentus.email_verifications
    set expires_at = clock_timestamp() - interval '1 second'
    where account_id = (select id from concentus.accounts where email = ${expiredEmail})
  `.execute(database);

  const unknownCode = `${code.startsWith('a') ? 'b' : 'a'}${code.slice(1)}`;
  for (const invalid of [unknownCode, expired]) {
    expect((await browser.request('/verify', 'POST', { code: invalid })).status).toBe(400);
  }
  const attempts = await Promise.all([
    browser.request('/verify', 'POST', { code }),
    browser.request('/verify', 'POST', { code }),
  ]);
  expect(attempts.map((result) => result.status).sort()).toEqual([200, 400]);
  expect((await browser.request('/verify', 'POST', { code })).status).toBe(400);

  const { rows } = await sql<{ email: string; email_verified_at: Date | null; token_hash: string }>`
    select a.email, a.email_verified_at, v.token_hash::text
    from concentus.accounts a join concentus.email_verifications v on a.id = v.account_id
    order by a.email
  `.execute(database);
  expect(rows).toEqual([
    { email, email_verified_at: expect.any(Date), token_hash: expect.any(String) },
    { email: expiredEmail, email_verified_at: null, token_hash: expect.any(String) },
  ]);
  expect(JSON.stringify(rows).includes(code)).toBe(false);
  expect(JSON.stringify(rows).includes(expired)).toBe(false);
});

test(titles.rotation, async () => {
  const email = 'rotacao@example.test';
  await verify(email);
  const browser = new Browser();
  await browser.bootstrap();
  const anonymousCookies = [...browser.cookies];
  const originalCsrf = browser.csrf;
  const { account } = await browser.login(email);
  const signedInCookie = sessionCookie(browser);
  expect(signedInCookie).toMatch(/^[\w-]{32,}$/);
  expect(anonymousCookies.some(([, value]) => value === signedInCookie)).toBe(false);
  expect(browser.csrf).not.toBe(originalCsrf);

  const anonymousReplay = new Browser();
  for (const [name, value] of anonymousCookies) anonymousReplay.cookies.set(name, value);
  expect((await anonymousReplay.request('/account')).status).toBe(401);
  expect((await browser.request('/account')).status).toBe(200);

  const reauth = await browser.request('/reauthenticate', 'POST', { password });
  expect(reauth.status).toBe(200);
  const { csrfToken } = (await reauth.json()) as { csrfToken: string };
  expect(csrfToken).toEqual(expect.any(String));
  expect(csrfToken).not.toBe(browser.csrf);
  const rotatedCookie = sessionCookie(browser);
  expect(rotatedCookie).not.toBe(signedInCookie);

  const signedInReplay = new Browser();
  signedInReplay.cookies.set('concentus_session', signedInCookie);
  expect((await signedInReplay.request('/account')).status).toBe(401);
  expect((await browser.request('/account')).status).toBe(200);

  browser.csrf = csrfToken;
  expect((await browser.login(email)).account).toEqual(account);
  const reentryCookie = sessionCookie(browser);
  expect(reentryCookie).not.toBe(rotatedCookie);
  expect(browser.csrf).not.toBe(csrfToken);
  const reauthenticatedReplay = new Browser();
  reauthenticatedReplay.cookies.set('concentus_session', rotatedCookie);
  expect((await reauthenticatedReplay.request('/account')).status).toBe(401);
  expect((await browser.request('/account')).status).toBe(200);

  const { rows } = await sql<{ token_hash: string }>`
    select token_hash::text from concentus.identity_sessions where account_id = ${account.id}
  `.execute(database);
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.every((row) => row.token_hash.length > 0)).toBe(true);
  const records = JSON.stringify(rows);
  for (const raw of [signedInCookie, rotatedCookie, reentryCookie]) {
    expect(records.includes(raw)).toBe(false);
  }
});

async function assertExpiry(remember: boolean, idleHours: number, absoluteHours: number) {
  const email = 'expiracao@example.test';
  await verify(email);
  const idleBrowser = new Browser();
  const absoluteBrowser = new Browser();
  const { response } = await idleBrowser.login(email, remember);
  await absoluteBrowser.login(email, remember);
  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith('concentus_session='));
  expect(cookie).toEqual(expect.any(String));
  if (remember) expect(cookie).toMatch(/;\s*Max-Age=2592000\b/i);
  else expect(cookie).not.toMatch(/;\s*(?:Expires|Max-Age)=/i);

  const idle = await currentSession(idleBrowser);
  const absolute = await currentSession(absoluteBrowser);
  expect(idle.remember).toBe(remember);
  expect(idle.id).not.toBe(absolute.id);
  expect(Date.parse(idle.expiresAt) - Date.parse(idle.createdAt)).toBe(absoluteHours * 3_600_000);

  await sql`
    update concentus.identity_sessions
    set created_at = clock_timestamp() - (${idleHours} * interval '1 hour'),
        last_seen_at = clock_timestamp() - (${idleHours} * interval '1 hour') + interval '1 minute'
    where id = ${idle.id}
  `.execute(database);
  expect((await idleBrowser.request('/account')).status).toBe(200);
  expect(Date.parse((await currentSession(idleBrowser)).lastSeenAt)).toBeGreaterThan(
    Date.now() - 60_000,
  );
  await sql`
    update concentus.identity_sessions
    set last_seen_at = clock_timestamp() - (${idleHours} * interval '1 hour') - interval '1 second'
    where id = ${idle.id}
  `.execute(database);
  expect((await idleBrowser.request('/account')).status).toBe(401);
  expect((await absoluteBrowser.sessions()).map((session) => session.id)).toEqual([absolute.id]);

  await sql`
    update concentus.identity_sessions
    set created_at = clock_timestamp() - (${absoluteHours} * interval '1 hour') + interval '1 minute',
        expires_at = clock_timestamp() + interval '1 minute'
    where id = ${absolute.id}
  `.execute(database);
  expect((await absoluteBrowser.request('/account')).status).toBe(200);
  await sql`
    update concentus.identity_sessions
    set created_at = clock_timestamp() - (${absoluteHours} * interval '1 hour') - interval '1 second',
        expires_at = clock_timestamp() - interval '1 second'
    where id = ${absolute.id}
  `.execute(database);
  expect((await absoluteBrowser.request('/account')).status).toBe(401);

  const instant = new Date();
  const idleBoundary = new Date(instant.getTime() - idleHours * 3_600_000);
  await sql`
    update concentus.identity_sessions set last_seen_at = ${idleBoundary}
    where id = ${idle.id}
  `.execute(database);
  await sql`
    update concentus.identity_sessions set expires_at = ${instant}, last_seen_at = ${instant}
    where id = ${absolute.id}
  `.execute(database);
  const clockModule = join(outbox, 'fixed-clock.cjs');
  await writeFile(
    clockModule,
    `
const NativeDate = Date;
const instant = ${instant.getTime()};
global.Date = class FixedDate extends NativeDate {
  constructor(...argumentsForDate) {
    super(...(argumentsForDate.length ? argumentsForDate : [instant]));
  }
  static now() { return instant; }
};`,
    { mode: 0o600 },
  );
  const fixedClock = await startApi(await freePort(), { DATABASE_URL: runtimeUrl }, [
    '--require',
    clockModule,
  ]);
  try {
    const boundary = new Browser(fixedClock.origin);
    for (const browser of [idleBrowser, absoluteBrowser]) {
      boundary.cookies.set('concentus_session', sessionCookie(browser));
      expect((await boundary.request('/account')).status).toBe(401);
    }
  } finally {
    await stopApi(fixedClock.child);
  }
}

test(titles.commonExpiry, async () => {
  await assertExpiry(false, 2, 12);
});

test(titles.persistentExpiry, async () => {
  await assertExpiry(true, 7 * 24, 30 * 24);
});

test(titles.sessions, async () => {
  const email = 'titular@example.test';
  const foreignEmail = 'outra@example.test';
  await verify(email);
  await verify(foreignEmail);
  expect((await new Browser().request('/sessions')).status).toBe(401);
  const first = new Browser();
  const second = new Browser();
  const foreign = new Browser();
  await first.login(email);
  await second.login(email, true);
  await foreign.login(foreignEmail);
  const firstSession = await currentSession(first);
  const victim = await currentSession(second);
  const other = await currentSession(foreign);
  expect(await first.sessions()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: firstSession.id, current: true }),
      expect.objectContaining({ id: victim.id, current: false, remember: true }),
    ]),
  );
  expect(await first.sessions()).toHaveLength(2);

  const path = `/sessions/${victim.id}`;
  expect((await first.request(path, 'DELETE')).status).toBe(403);
  expect((await first.request('/reauthenticate', 'POST', { password: wrongPassword })).status).toBe(
    401,
  );
  expect((await first.request(path, 'DELETE')).status).toBe(403);
  expect((await second.request('/account')).status).toBe(200);
  const reauth = await first.request('/reauthenticate', 'POST', { password });
  expect(reauth.status).toBe(200);
  first.csrf = ((await reauth.json()) as { csrfToken: string }).csrfToken;
  expect((await first.request(`/sessions/${other.id}`, 'DELETE')).status).toBe(404);
  expect((await foreign.request('/account')).status).toBe(200);
  const { id: reauthenticatedId } = await currentSession(first);
  await sql`
    update concentus.identity_sessions
    set reauthenticated_at = clock_timestamp() - interval '5 minutes 1 second'
    where id = ${reauthenticatedId}
  `.execute(database);
  expect((await first.request(path, 'DELETE')).status).toBe(403);
  expect((await second.request('/account')).status).toBe(200);
  const fresh = await first.request('/reauthenticate', 'POST', { password });
  expect(fresh.status).toBe(200);
  first.csrf = ((await fresh.json()) as { csrfToken: string }).csrfToken;
  expect((await first.request(path, 'DELETE')).status).toBe(200);
  expect((await second.request('/account')).status).toBe(401);
  expect(await first.sessions()).toHaveLength(1);

  const loggedOut = sessionCookie(first);
  expect((await first.request('/logout', 'POST', {})).status).toBe(200);
  expect((await first.request('/account')).status).toBe(401);
  first.cookies.set('concentus_session', loggedOut);
  expect((await first.request('/account')).status).toBe(401);
});

async function startupStatus(config: NodeJS.ProcessEnv) {
  const port = await freePort();
  const child = spawn(process.execPath, ['apps/api/dist/main.js'], {
    env: {
      ...localConfig,
      PORT: String(port),
      CONCENTUS_ORIGIN: `http://127.0.0.1:${port}`,
      ...config,
    },
    timeout: 5_000,
  });
  child.stdout.resume();
  child.stderr.resume();
  child.stdin.end();
  const [code, signal] = (await once(child, 'exit')) as [number | null, NodeJS.Signals | null];
  expect(signal).toBeNull();
  return code;
}

function expectCookieAttributes(cookie: string | undefined, secure: boolean) {
  expect(cookie).toMatch(/;\s*HttpOnly\b/i);
  expect(cookie).toMatch(/;\s*SameSite=(?:Lax|Strict)\b/i);
  expect(cookie).toMatch(/;\s*Path=\/(?:;|$)/i);
  expect(cookie).not.toMatch(/;\s*Domain=/i);
  if (secure) expect(cookie).toMatch(/;\s*Secure\b/i);
  else expect(cookie).not.toMatch(/;\s*Secure\b/i);
}

test(titles.cookies, async () => {
  const email = 'cookies@example.test';
  await verify(email);
  const local = new Browser();
  const localBootstrap = await local.bootstrap();
  expectCookieAttributes(localBootstrap.headers.getSetCookie()[0], false);
  const { response } = await local.login(email);
  const localCookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith('concentus_session='));
  expectCookieAttributes(localCookie, false);

  const databaseUrl = new URL(operatorConfig.DATABASE_URL ?? '');
  databaseUrl.username = runtimeRole;
  databaseUrl.password = runtimePassword;
  const secureConfig = {
    CONCENTUS_ORIGIN: httpsOrigin,
    CONCENTUS_LOCAL_IDENTITY: '0',
    DATABASE_URL: databaseUrl.toString(),
    NODE_ENV: 'production',
  };
  expect(await startupStatus({ ...secureConfig, CONCENTUS_ORIGIN: api.origin })).not.toBe(0);
  expect(await startupStatus({ ...secureConfig, CONCENTUS_LOCAL_IDENTITY: '1' })).not.toBe(0);
  const secure = await startApi(await freePort(), secureConfig);
  try {
    const https = new Browser(secure.origin, httpsOrigin);
    const secureBootstrap = await https.bootstrap();
    expectCookieAttributes(secureBootstrap.headers.getSetCookie()[0], true);
    const { response: login } = await https.login(email);
    const cookie = login.headers
      .getSetCookie()
      .find((value) => value.startsWith('__Host-concentus_session='));
    expectCookieAttributes(cookie, true);
  } finally {
    await stopApi(secure.child);
  }
});

test(titles.csrf, async () => {
  const browser = new Browser();
  const email = 'csrf@example.test';
  const code = await provision(email);
  await browser.bootstrap();
  const priorCsrf = browser.csrf ?? '';
  const concurrent = new Browser();
  await concurrent.bootstrap();
  const credentials = { email, password, remember: false };
  const invalidOptions = [
    { origin: null },
    { origin: 'https://estrangeira.example.test' },
    { origin: api.origin.replace('127.0.0.1', 'localhost') },
    { csrf: null },
    { csrf: `x${priorCsrf}` },
    { csrf: concurrent.csrf ?? '' },
  ];
  for (const options of invalidOptions) {
    expect((await browser.request('/verify', 'POST', { code }, options)).status).toBe(403);
    expect((await browser.request('/login', 'POST', credentials, options)).status).toBe(403);
  }
  expect((await browser.request('/verify', 'POST', { code })).status).toBe(200);
  const { account } = await browser.login(email);
  await concurrent.login(email);
  const other = await currentSession(concurrent);
  const targets = [
    ['/profile', 'PATCH', { name: 'Mudança indevida' }],
    ['/appearance', 'PATCH', { appearance: 'dark' }],
    ['/reauthenticate', 'POST', { password }],
    [`/sessions/${other.id}`, 'DELETE', undefined],
    ['/logout', 'POST', {}],
  ] as const;
  for (const [path, method, body] of targets) {
    for (const options of [
      ...invalidOptions,
      { csrf: priorCsrf },
      { csrf: concurrent.csrf ?? '' },
    ]) {
      expect((await browser.request(path, method, body, options)).status).toBe(403);
    }
  }
  expect(await (await browser.request('/account')).json()).toEqual({ account });
  expect((await concurrent.request('/account')).status).toBe(200);
  const pendingCode = await provision('csrf-pendente@example.test');
  const beforeReauth = browser.csrf ?? '';
  const beforeReauthCookie = sessionCookie(browser);
  const result = await browser.request('/reauthenticate', 'POST', { password });
  expect(result.status).toBe(200);
  browser.csrf = ((await result.json()) as { csrfToken: string }).csrfToken;
  expect((await browser.request('/logout', 'POST', {}, { csrf: beforeReauth })).status).toBe(403);

  const stale = new Browser();
  stale.csrf = beforeReauth;
  stale.cookies.set('concentus_session', beforeReauthCookie);
  const replayVerification = await stale.request('/verify', 'POST', { code: pendingCode });
  stale.cookies.set('concentus_session', beforeReauthCookie);
  const replayLogin = await stale.request('/login', 'POST', credentials);
  expect({ verify: replayVerification.status, login: replayLogin.status }).toEqual({
    verify: 403,
    login: 403,
  });
  expect((await stale.request('/account')).status).toBe(401);
  expect(await browser.sessions()).toHaveLength(2);

  stale.cookies.set('concentus_session', beforeReauthCookie);
  await stale.bootstrap();
  expect(stale.csrf).not.toBe(beforeReauth);
  expect((await stale.request('/verify', 'POST', { code: pendingCode })).status).toBe(200);
  expect((await stale.request('/account')).status).toBe(401);
  expect((await browser.request('/logout', 'POST', {})).status).toBe(200);
});

test(titles.httpContract, async () => {
  const browser = new Browser();
  const csrf = await browser.bootstrap();
  expect(csrf.headers.get('cache-control')).toMatch(/\bno-store\b/);
  const account = await browser.request('/account');
  expect(account.status).toBe(401);
  expect(await account.json()).toEqual({
    code: 'unauthorized',
    message: expect.stringMatching(/\S/),
  });
  expect(account.headers.get('cache-control')).toMatch(/\bno-store\b/);
  expect(account.headers.get('x-content-type-options')).toBe('nosniff');
  const response = await fetch(`${api.origin}${identityPath}/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://estrangeira.example.test',
      'Access-Control-Request-Method': 'POST',
    },
  });
  expect(response.headers.get('access-control-allow-origin')).toBeNull();
  const valid = { email: 'valida@example.test', password, remember: false };
  for (const invalid of [
    { ...valid, role: 'admin' },
    { ...valid, email: 'nao-e-email' },
    { ...valid, remember: 'yes' },
  ]) {
    expect((await browser.request('/login', 'POST', invalid)).status).toBe(400);
  }
  const malformed = await browser.request('/login', 'POST', undefined, { rawBody: '{"email":' });
  expect(malformed.status).toBe(400);
  expect(await malformed.json()).toEqual({
    code: 'invalid_input',
    message: expect.stringMatching(/\S/),
  });
  const wrongType = await browser.request('/login', 'POST', valid, { contentType: 'text/plain' });
  expect([400, 415]).toContain(wrongType.status);
  const { paths } = JSON.parse(
    execFileSync(process.execPath, ['apps/api/dist/print-openapi.js'], { encoding: 'utf8' }),
  ) as { paths: Record<string, unknown> };
  const documentedError = {
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: expect.arrayContaining(['code', 'message']),
          additionalProperties: false,
          properties: { code: { type: 'string' }, message: { type: 'string' } },
        },
      },
    },
  };
  expect(paths).toMatchObject({
    [`${identityPath}/csrf`]: { get: { responses: { 200: expect.any(Object) } } },
    [`${identityPath}/login`]: {
      post: {
        responses: { 200: expect.any(Object), 400: documentedError, 401: documentedError },
      },
    },
    [`${identityPath}/account`]: {
      get: { responses: { 200: expect.any(Object), 401: documentedError } },
    },
  });
});

test(titles.payloadLimit, async () => {
  const email = 'payload@example.test';
  await verify(email);
  const browser = new Browser();
  await browser.bootstrap();
  const credentials = JSON.stringify({ email, password, remember: false });
  const atLimit = credentials + ' '.repeat(8192 - Buffer.byteLength(credentials));
  const aboveLimit = atLimit + ' ';
  const streamed = new ReadableStream({
    start(controller) {
      controller.enqueue(Buffer.from(atLimit));
      controller.enqueue(Buffer.from(' '));
      controller.close();
    },
  });
  for (const rawBody of [aboveLimit, streamed]) {
    const response = await browser.request('/login', 'POST', undefined, { rawBody });
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({
      code: 'payload_too_large',
      message: expect.stringMatching(/\S/),
    });
  }
  expect((await sql`select id from concentus.identity_sessions`.execute(database)).rows).toEqual(
    [],
  );
  const accepted = await browser.request('/login', 'POST', undefined, { rawBody: atLimit });
  expect(accepted.status).toBe(200);
  expect(await accepted.json()).toMatchObject({ account: { email } });
});

async function ageRateWindows(minutes: number) {
  await sql`
    update concentus.identity_rate_limits
    set window_started_at = clock_timestamp() - (${minutes} * interval '1 minute')
  `.execute(database);
}

function expectRateLimit(attempts: Response[], allowed: number, deniedStatus: number) {
  expect(attempts.filter((response) => response.status === deniedStatus)).toHaveLength(allowed);
  const throttled = attempts.filter((response) => response.status === 429);
  expect(throttled).toHaveLength(attempts.length - allowed);
  for (const response of throttled) {
    const retry = Number(response.headers.get('retry-after'));
    expect(Number.isInteger(retry)).toBe(true);
    expect(retry).toBeGreaterThan(0);
    expect(retry).toBeLessThanOrEqual(900);
  }
}

test(titles.rateLimit, async () => {
  const email = 'tentativas@example.test';
  const code = await verify(email);
  const browser = new Browser();
  await browser.bootstrap();
  const attempt = (identifier: string) =>
    browser.request('/login', 'POST', {
      email: identifier,
      password: wrongPassword,
      remember: false,
    });
  expectRateLimit(
    await Promise.all(
      Array.from({ length: 9 }, (_, index) =>
        attempt(index % 2 ? `  ${email.toUpperCase()}  ` : email),
      ),
    ),
    8,
    401,
  );
  await ageRateWindows(16);
  await browser.login(email);
  await ageRateWindows(16);
  const visitor = new Browser();
  await visitor.bootstrap();
  const distinct = Array.from({ length: 41 }, (_, number) =>
    visitor.request('/login', 'POST', {
      email: `origem-${number}@example.test`,
      password: wrongPassword,
      remember: false,
    }),
  );
  expectRateLimit(await Promise.all(distinct), 40, 401);

  await ageRateWindows(16);
  const verification = (identifier: string) =>
    visitor.request('/verify', 'POST', { code: identifier });
  expectRateLimit(await Promise.all(Array.from({ length: 9 }, () => verification(code))), 8, 400);
  await ageRateWindows(14);
  expect((await verification(code)).status).toBe(429);
  await ageRateWindows(16);
  expect((await verification(code)).status).toBe(400);

  await ageRateWindows(16);
  const distinctCodes = Array.from({ length: 41 }, (_, index) =>
    Buffer.alloc(32, index).toString('base64url'),
  );
  expectRateLimit(await Promise.all(distinctCodes.map(verification)), 40, 400);
  const unusedCode = Buffer.alloc(32, 255).toString('base64url');
  await ageRateWindows(14);
  expect((await verification(unusedCode)).status).toBe(429);
  await ageRateWindows(16);
  expect((await verification(unusedCode)).status).toBe(400);
});

test(titles.audit, async () => {
  expect(await startupStatus({ DATABASE_URL: operatorConfig.DATABASE_URL })).not.toBe(0);
  const email = 'auditoria@example.test';
  const code = await verify(email);
  const browser = new Browser();
  const { account } = await browser.login(email);
  const rawSession = sessionCookie(browser);
  const rawCsrf = browser.csrf ?? '';
  expect(
    (await browser.request('/reauthenticate', 'POST', { password: wrongPassword })).status,
  ).toBe(401);
  expect((await browser.request('/logout', 'POST', {})).status).toBe(200);
  const { rows } = await sql`select * from concentus.identity_events`.execute(database);
  expect(rows).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ action: 'provision', outcome: 'success', target_id: account.id }),
      expect.objectContaining({ action: 'verify', outcome: 'success', target_id: account.id }),
      expect.objectContaining({ action: 'login', outcome: 'success', actor_id: account.id }),
      expect.objectContaining({
        action: 'reauthenticate',
        outcome: 'denied',
        actor_id: account.id,
      }),
      expect.objectContaining({ action: 'logout', outcome: 'success', actor_id: account.id }),
    ]),
  );
  for (const event of rows) {
    expect(event).toMatchObject({ tenant_id: null, created_at: expect.any(Date) });
  }
  const captured = JSON.stringify(rows) + api.logs.join('') + operatorOutput.join('');
  for (const secret of [password, wrongPassword, code, rawSession, rawCsrf]) {
    expect(secret.length).toBeGreaterThan(0);
    expect(captured.includes(secret)).toBe(false);
  }
  for (const statement of [
    sql`select action from concentus.identity_events`,
    sql`update concentus.identity_events set outcome = 'success'`,
    sql`delete from concentus.identity_events`,
  ]) {
    await expect(statement.execute(runtime)).rejects.toMatchObject({ code: '42501' });
  }
});
