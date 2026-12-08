import { createHash } from 'node:crypto';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from 'vitest';
import {
  authenticatorCode,
  enrollmentFrom,
  password,
  recoveryFrom,
  S04Fixture,
  startPostgres,
  type Account,
  type TestPostgres,
} from './s04-fixture.js';

const platformDirectory = '/platform/organizations';
const wrongPassword = 'Frase de teste propositalmente incorreta';
let database: TestPostgres;
let fixture: S04Fixture;

beforeAll(async () => {
  database = await startPostgres();
});
beforeEach(async () => {
  fixture = await S04Fixture.create(database);
});
afterEach(async () => {
  await fixture?.close();
});
afterAll(async () => {
  try {
    await database?.cluster.destroy();
  } finally {
    await database?.postgres.stop();
  }
});

function plusStep() {
  return fixture.setTime(fixture.time + 30_000);
}

async function firstAdministrator() {
  const account = await fixture.account();
  const { code } = fixture.bootstrap(account);
  const administrator = await fixture.activatePlatform(account, code);
  await plusStep();
  expect(
    (
      await fixture.authenticatePlatform(
        administrator.browser,
        administrator.enrollment.secret,
        password,
      )
    ).status,
  ).toBe(200);
  return { account, ...administrator };
}

async function factorState(account: Account) {
  return (
    await sql<{ state: string; version: string; secret: string }>`
    select a.state, f.version, f.secret from concentus.platform_administrators as a
    join concentus.platform_factors as f using (account_id)
    where a.account_id = ${account.id}
  `.execute(fixture.owner)
  ).rows[0];
}

test('SEC-002.5 SEC-002.14 — bootstrap limita o destinatário, verifica validade e encerra atomicamente uma vez', async () => {
  const [designated, other, pending] = await Promise.all([
    fixture.account(),
    fixture.account(),
    fixture.account(false),
  ]);
  expect(() => fixture.bootstrap(pending)).toThrow();
  const { code: expired } = fixture.bootstrap(designated);
  await sql`
    update concentus.platform_gate set bootstrap_expires_at = clock_timestamp() - interval '1 minute'
  `.execute(fixture.owner);
  const designatedBrowser = await fixture.browser().verifiedLogin(designated);
  const otherBrowser = await fixture.browser().verifiedLogin(other);
  const enroll = '/platform/mfa/enroll';
  expect(
    (await designatedBrowser.request(enroll, 'POST', { password, bootstrapCode: expired })).status,
  ).toBe(403);
  const { code } = fixture.bootstrap(designated);
  expect(
    (await otherBrowser.request(enroll, 'POST', { password, bootstrapCode: code })).status,
  ).toBe(403);
  expect(
    (
      await designatedBrowser.request(enroll, 'POST', {
        password: wrongPassword,
        bootstrapCode: code,
      })
    ).status,
  ).toBe(403);
  const challenge = await fixture.enrollment(designatedBrowser, { password, bootstrapCode: code });
  const duplicate = designatedBrowser.copy();
  await fixture.rejectAudit(designated);
  expect((await fixture.confirm(designatedBrowser, challenge)).status).toBe(503);
  expect(await factorState(designated)).toBeUndefined();
  const gate = (
    await sql<{ bootstrap_completed: boolean; bootstrap_hash: string }>`
    select bootstrap_completed, bootstrap_hash from concentus.platform_gate
  `.execute(fixture.owner)
  ).rows[0];
  expect(gate?.bootstrap_completed).toBe(false);
  expect(gate?.bootstrap_hash).toBe(createHash('sha256').update(code).digest('hex'));
  await sql`drop trigger reject_s04_audit on concentus.administration_events`.execute(
    fixture.owner,
  );

  const attempts = await Promise.all([
    fixture.confirm(designatedBrowser, challenge),
    fixture.confirm(duplicate, challenge),
  ]);
  expect(attempts.filter(({ status }) => status === 200)).toHaveLength(1);
  expect(attempts.filter(({ status }) => [401, 403].includes(status))).toHaveLength(1);
  expect(await factorState(designated)).toMatchObject({ state: 'active' });
  expect(
    (
      await sql`select bootstrap_completed, bootstrap_hash from concentus.platform_gate`.execute(
        fixture.owner,
      )
    ).rows,
  ).toEqual([{ bootstrap_completed: true, bootstrap_hash: null }]);
  await fixture.stopApi();
  await fixture.startApi();
  expect(() => fixture.bootstrap(other)).toThrow();
  const subsequent = await fixture.browser().verifiedLogin(designated);
  expect((await subsequent.request(enroll, 'POST', { password, bootstrapCode: code })).status).toBe(
    403,
  );
});

test('SEC-002.3 SEC-002.4 SEC-002.7 SEC-002.9 SEC-002.13 — MFA gira a sessão, consome TOTP uma vez e delimita as provas', async () => {
  const actor = await fixture.account();
  const { code } = fixture.bootstrap(actor);
  const { enrollment } = await fixture.activatePlatform(actor, code);
  const [first, second, remembered] = await Promise.all([
    fixture.browser().verifiedLogin(actor),
    fixture.browser().verifiedLogin(actor),
    fixture.browser().verifiedLogin(actor, true),
  ]);
  expect((await first.request(platformDirectory)).status).toBe(403);
  expect((await remembered.request('/identity/account')).status).toBe(200);
  expect((await remembered.request(platformDirectory)).status).toBe(403);
  const oldFirst = first.copy();
  const oldSecond = second.copy();
  const oldCode = authenticatorCode(enrollment.secret, fixture.time);
  await fixture.setTime(fixture.time + 90_000);
  expect((await first.request('/platform/mfa/verify', 'POST', { totp: oldCode })).status).toBe(403);
  expect((await first.request('/platform/mfa/verify', 'POST', { password })).status).toBe(400);
  const attempts = await Promise.all([
    fixture.authenticatePlatform(first, enrollment.secret),
    fixture.authenticatePlatform(second, enrollment.secret),
  ]);
  expect(attempts.map(({ status }) => status).sort()).toEqual([200, 403]);
  const [valid, original, other] = attempts[0]?.ok
    ? [first, oldFirst, second]
    : [second, oldSecond, first];
  expect((await valid.request(platformDirectory)).status).toBe(200);
  expect((await other.request(platformDirectory)).status).toBe(403);
  expect((await original.request(platformDirectory)).status).toBe(401);
  expect(valid.csrf === original.csrf).toBe(false);

  const payload = { name: 'Diretório sintético', administratorId: actor.id };
  expect((await valid.request(platformDirectory, 'POST', payload)).status).toBe(403);
  await plusStep();
  expect((await fixture.authenticatePlatform(valid, enrollment.secret, password)).status).toBe(200);
  const confirmedAt = fixture.time;
  expect((await other.request(platformDirectory, 'POST', payload)).status).toBe(403);
  expect(
    (await valid.request(platformDirectory, 'POST', payload, { 'X-CSRF-Token': original.csrf }))
      .status,
  ).toBe(403);
  expect((await valid.request(platformDirectory, 'POST', payload)).status).toBe(200);
  await fixture.setTime(confirmedAt + 300_000 - 1);
  expect(
    (
      await valid.request(platformDirectory, 'POST', {
        ...payload,
        name: 'Segunda organização sintética',
      })
    ).status,
  ).toBe(200);
  await fixture.setTime(confirmedAt + 300_000);
  expect(
    (await valid.request(platformDirectory, 'POST', { ...payload, name: 'Prazo encerrado' }))
      .status,
  ).toBe(403);
  expect((await valid.request(platformDirectory)).status).toBe(200);

  await fixture.setTime(fixture.time + 2 * 3_600_000);
  expect((await valid.request(platformDirectory)).status).toBe(401);
  const absolute = await fixture.browser().verifiedLogin(actor);
  await plusStep();
  expect((await fixture.authenticatePlatform(absolute, enrollment.secret)).status).toBe(200);
  const start = fixture.time - 30_000;
  await fixture.setTime(start + 12 * 3_600_000 - 1);
  await sql`
    update concentus.identity_sessions set last_seen_at = ${new Date(fixture.time - 60_000)}
    where account_id = ${actor.id} and revoked_at is null
  `.execute(fixture.owner);
  expect((await absolute.request(platformDirectory)).status).toBe(200);
  await fixture.setTime(start + 12 * 3_600_000);
  expect((await absolute.request(platformDirectory)).status).toBe(401);
});

test('ORG-001.1 ORG-001.5 ORG-001.10 ORG-001.13 AUT-002.3 SEC-003.15 — administração global cria vínculos atomicamente, preserva histórico e não concede acesso institucional', async () => {
  const platform = await firstAdministrator();
  const [institution, pending, other] = await Promise.all([
    fixture.account(),
    fixture.account(false),
    fixture.account(),
  ]);
  const member = await fixture.browser().verifiedLogin(institution);
  expect(
    (
      await platform.browser.request(platformDirectory, 'POST', {
        name: 'Sem conta verificada',
        administratorId: pending.id,
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await member.request(platformDirectory, 'POST', {
        name: 'Sem autoridade',
        administratorId: institution.id,
      })
    ).status,
  ).toBe(403);
  const created = await platform.browser.request(platformDirectory, 'POST', {
    name: 'Aurora sintética',
    administratorId: institution.id,
  });
  expect(created.status).toBe(200);
  const { id: a } = (await created.json()) as { id: string };
  const b = await fixture.organization('Horizonte sintético');
  await fixture.membership(b, institution, ['organization_admin']);
  const inactive = await fixture.membership(a, other, ['member'], false);
  const ownPath = `/organizations/${a}`;
  const globalStatus = `${platformDirectory}/${a}/status`;
  expect(
    (
      await sql`
    select o.name, o.preset, m.account_id, m.active, r.role from concentus.organizations o
    join concentus.memberships m on m.organization_id = o.id
    join concentus.membership_roles r on (r.organization_id, r.membership_id) = (m.organization_id, m.id)
    where o.id = ${a} and m.account_id = ${institution.id}
  `.execute(fixture.owner)
    ).rows,
  ).toEqual([
    {
      name: 'Aurora sintética',
      preset: 'concentus',
      account_id: institution.id,
      active: true,
      role: 'organization_admin',
    },
  ]);
  const listing = await platform.browser.request(platformDirectory);
  expect(listing.status).toBe(200);
  expect(await listing.json()).toMatchObject({
    items: expect.arrayContaining([
      { id: a, name: 'Aurora sintética', monogram: null, preset: 'concentus', active: true },
    ]),
  });
  expect(await (await platform.browser.request('/organizations')).json()).toEqual({
    items: [],
    nextOffset: null,
  });
  expect((await platform.browser.request(ownPath)).status).toBe(404);
  expect((await platform.browser.request(`${ownPath}/memberships`)).status).toBe(404);
  expect((await platform.browser.request(ownPath, 'PATCH', { name: 'Indevida' })).status).toBe(404);

  expect((await member.request(globalStatus, 'PATCH', { active: false })).status).toBe(403);
  expect((await platform.browser.request(globalStatus, 'PATCH', { active: false })).status).toBe(
    200,
  );
  expect((await member.request(ownPath)).status).toBe(404);
  expect((await member.request(`/organizations/${b}`)).status).toBe(200);
  expect((await member.request(globalStatus, 'PATCH', { active: true })).status).toBe(403);
  expect((await platform.browser.request(globalStatus, 'PATCH', { active: true })).status).toBe(
    200,
  );
  expect((await member.request(`${ownPath}/memberships`)).status).toBe(200);
  const disabled = await fixture.browser().verifiedLogin(other);
  expect((await disabled.request(ownPath)).status).toBe(404);
  expect(
    (
      await sql`select id, active from concentus.memberships where id = ${inactive}`.execute(
        fixture.owner,
      )
    ).rows,
  ).toEqual([{ id: inactive, active: false }]);

  await fixture.rejectAudit(platform.account);
  expect(
    (
      await platform.browser.request(platformDirectory, 'POST', {
        name: 'Rolback sintético',
        administratorId: institution.id,
      })
    ).status,
  ).toBe(503);
  expect(
    (await sql`select name from concentus.organizations order by name`.execute(fixture.owner)).rows,
  ).toEqual([{ name: 'Aurora sintética' }, { name: 'Horizonte sintético' }]);
});

test('SEC-002.15 SEC-002.16 SEC-002.18 — troca planejada comprova fatores, reverte falha e regenera códigos após confirmação recente', async () => {
  const platform = await firstAdministrator();
  const challenger = await fixture.browser().verifiedLogin(platform.account);
  const replace = '/platform/mfa/replace';
  const codesEndpoint = '/platform/mfa/recovery-codes';
  await plusStep();
  const current = authenticatorCode(platform.enrollment.secret, fixture.time);
  const incorrect = String((Number(current) + 1) % 1_000_000).padStart(6, '0');
  for (const invalid of [
    { password: wrongPassword, totp: current },
    { password, totp: incorrect },
  ]) {
    expect((await challenger.request(replace, 'POST', invalid)).status).toBe(403);
  }
  await fixture.setTime(fixture.time + 20 * 60_000);
  const enrollment = await enrollmentFrom(
    await challenger.request(replace, 'POST', {
      password,
      totp: authenticatorCode(platform.enrollment.secret, fixture.time),
    }),
  );
  const newCode = authenticatorCode(enrollment.secret, fixture.time);
  const wrongNew = String((Number(newCode) + 1) % 1_000_000).padStart(6, '0');
  expect((await fixture.confirm(challenger, enrollment, wrongNew)).status).toBe(403);
  const original = await factorState(platform.account);
  await plusStep();
  expect(
    (await fixture.authenticatePlatform(platform.browser, platform.enrollment.secret)).status,
  ).toBe(200);

  await fixture.rejectAudit(platform.account);
  expect((await fixture.confirm(challenger, enrollment)).status).toBe(503);
  expect((await factorState(platform.account))?.version === original?.version).toBe(true);
  const preserved = (
    await sql<{ count: number }>`
    select count(*)::int as count from concentus.platform_recovery_codes where account_id = ${platform.account.id}
  `.execute(fixture.owner)
  ).rows;
  expect(preserved).toEqual([{ count: platform.recoveryCodes.length }]);
  expect((await challenger.request('/identity/account')).status).toBe(200);
  expect((await platform.browser.request(platformDirectory)).status).toBe(200);
  await sql`drop trigger reject_s04_audit on concentus.administration_events`.execute(
    fixture.owner,
  );

  const interrupted = await fixture.confirm(challenger, enrollment);
  expect(interrupted.status).toBe(200);
  await interrupted.body?.cancel();
  expect((await platform.browser.request(platformDirectory)).status).toBe(401);
  const subsequent = await fixture.browser().verifiedLogin(platform.account);
  await fixture.setTime(fixture.time + 20 * 60_000);
  expect((await fixture.authenticatePlatform(subsequent, enrollment.secret)).status).toBe(200);
  expect((await subsequent.request(codesEndpoint, 'POST', {})).status).toBe(403);
  const beforeRegeneration = (
    await sql<{ code_hash: string }>`
    select code_hash from concentus.platform_recovery_codes where account_id = ${platform.account.id}
  `.execute(fixture.owner)
  ).rows;
  await plusStep();
  expect((await fixture.authenticatePlatform(subsequent, enrollment.secret, password)).status).toBe(
    200,
  );
  const freshCodes = await recoveryFrom(await subsequent.request(codesEndpoint, 'POST', {}));
  const freshHashes = freshCodes.map((code) => createHash('sha256').update(code).digest('hex'));
  expect(beforeRegeneration.some(({ code_hash }) => freshHashes.includes(code_hash))).toBe(false);
  expect(platform.recoveryCodes.some((code) => freshCodes.includes(code))).toBe(false);
  const status = await subsequent.request('/platform/mfa/status');
  expect(await status.json()).toEqual({ state: 'verified', recent: true });
});

test('SEC-002.12 — rajadas concorrentes de bootstrap, MFA e recuperação não ultrapassam o limite por conta', async () => {
  const platform = await firstAdministrator();
  const mfaRequests = [
    ['/platform/mfa/enroll', { password, bootstrapCode: 'A'.repeat(43) }],
    ['/platform/mfa/verify', { totp: '000000', password: wrongPassword }],
    ['/platform/mfa/recover', { password, recoveryCode: 'A'.repeat(43) }],
  ] as const;
  await fixture.setTime(fixture.time + 20 * 60_000);
  const requests = [...mfaRequests, ...mfaRequests, ...mfaRequests, ...mfaRequests];
  const attempts = await Promise.all(
    requests.map(([path, input]) => platform.browser.copy().request(path, 'POST', input)),
  );
  expect(attempts.filter(({ status }) => status === 403)).toHaveLength(8);
  const throttled = attempts.filter(({ status }) => status === 429);
  expect(throttled).toHaveLength(4);
  for (const response of throttled)
    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0);
  expect(
    (await fixture.audit(platform.account)).filter(({ outcome }) => outcome === 'throttled'),
  ).toHaveLength(4);
  await fixture.setTime(fixture.time + 20 * 60_000);
  expect(
    (await fixture.authenticatePlatform(platform.browser, platform.enrollment.secret)).status,
  ).toBe(200);
});

test('ORG-002.2 SEC-002.10 SEC-003.19 SEC-003.22 — concessões pendentes não contam e retiradas concorrentes preservam um admin efetivo', async () => {
  const platform = await firstAdministrator();
  const other = await fixture.account();
  const outsider = await fixture.browser().verifiedLogin(other);
  const pending = await fixture.account();
  const path = '/platform/administrators';
  expect((await outsider.request(path, 'POST', { accountId: pending.id })).status).toBe(403);
  expect((await platform.browser.request(path, 'POST', { accountId: pending.id })).status).toBe(
    200,
  );
  expect(
    (await platform.browser.request(`${path}/${platform.account.id}`, 'PATCH', { active: false }))
      .status,
  ).toBe(409);
  expect((await outsider.request('/platform/mfa/enroll', 'POST', { password })).status).toBe(403);
  const grantee = await fixture.browser().verifiedLogin(pending);
  expect((await grantee.request(platformDirectory)).status).toBe(403);
  const active = await fixture.activatePlatform(pending, undefined, grantee);
  await plusStep();
  expect(
    (await fixture.authenticatePlatform(grantee, active.enrollment.secret, password)).status,
  ).toBe(200);
  const attempts = await fixture.orderedRace(
    { auditActor: platform.account },
    () => platform.browser.request(`${path}/${pending.id}`, 'PATCH', { active: false }),
    () => grantee.request(`${path}/${platform.account.id}`, 'PATCH', { active: false }),
  );
  expect(attempts.map(({ status }) => status)).toEqual([200, 403]);
  expect((await grantee.request(platformDirectory)).status).toBe(403);
  expect((await platform.browser.request(platformDirectory)).status).toBe(200);
  expect(
    (
      await sql`select account_id from concentus.platform_administrators where state = 'active'`.execute(
        fixture.owner,
      )
    ).rows,
  ).toEqual([{ account_id: platform.account.id }]);
});

test.each([true, false])(
  'SEC-003.17 SEC-003.22 — suspensão e alteração aguardam o mesmo tenant (suspensão primeiro: %s)',
  async (revocationFirst) => {
    const platform = await firstAdministrator();
    const actor = await fixture.account();
    const a = await fixture.organization('A inicial');
    const b = await fixture.organization('B inicial');
    await fixture.membership(a, actor, ['organization_admin']);
    await fixture.membership(b, actor, ['organization_admin']);
    const institution = await fixture.browser().verifiedLogin(actor);
    const suspend = () =>
      platform.browser.request(`${platformDirectory}/${a}/status`, 'PATCH', { active: false });
    const edit = () =>
      institution.request(`/organizations/${a}`, 'PATCH', { name: 'A atualizada' });
    const responses = await fixture.orderedRace(
      { auditActor: revocationFirst ? platform.account : actor },
      revocationFirst ? suspend : edit,
      revocationFirst ? edit : suspend,
    );
    expect(responses.map(({ status }) => status)).toEqual([200, revocationFirst ? 404 : 200]);
    expect((await edit()).status).toBe(404);
    expect((await institution.request(`/organizations/${b}`)).status).toBe(200);
    expect(
      (
        await sql`select name, active from concentus.organizations order by name`.execute(
          fixture.owner,
        )
      ).rows,
    ).toEqual([
      { name: revocationFirst ? 'A inicial' : 'A atualizada', active: false },
      { name: 'B inicial', active: true },
    ]);
  },
);

test('SEC-002.4 SEC-003.17 — suspensão revalida a confirmação após o lock do tenant', async () => {
  const platform = await firstAdministrator();
  const actor = await fixture.account();
  const tenant = await fixture.organization('Organização ativa');
  await fixture.membership(tenant, actor, ['organization_admin']);
  const institution = await fixture.browser().verifiedLogin(actor);
  const [edit, suspend] = await fixture.orderedRace(
    { auditActor: actor },
    () => institution.request(`/organizations/${tenant}`, 'PATCH', { name: 'Nome confirmado' }),
    () =>
      platform.browser.request(`${platformDirectory}/${tenant}/status`, 'PATCH', { active: false }),
    () => fixture.setTime(fixture.time + 5 * 60_000),
  );
  expect(edit.status).toBe(200);
  expect(suspend.status).toBe(403);
  expect(await suspend.json()).toMatchObject({ code: 'reauthentication_required' });
  expect(
    (
      await sql`select name, active from concentus.organizations where id = ${tenant}`.execute(
        fixture.owner,
      )
    ).rows,
  ).toEqual([{ name: 'Nome confirmado', active: true }]);
});

test.each([true, false])(
  'SEC-003.19 SEC-003.20 SEC-003.22 — troca de TOTP e operação sensível respeitam a ordem (troca primeiro: %s)',
  async (replacementFirst) => {
    const platform = await firstAdministrator();
    const challenger = await fixture.browser().verifiedLogin(platform.account);
    await plusStep();
    const enrollment = await enrollmentFrom(
      await challenger.request('/platform/mfa/replace', 'POST', {
        password,
        totp: authenticatorCode(platform.enrollment.secret, fixture.time),
      }),
    );
    const replace = () => fixture.confirm(challenger, enrollment);
    const operation = () =>
      platform.browser.request(platformDirectory, 'POST', {
        name: 'A alteração efetivada',
        administratorId: platform.account.id,
      });
    const responses = await fixture.orderedRace(
      { auditActor: platform.account },
      replacementFirst ? replace : operation,
      replacementFirst ? operation : replace,
    );
    expect(responses.map(({ status }) => status)).toEqual([200, replacementFirst ? 401 : 200]);
    expect((await operation()).status).toBe(401);
    expect(
      (await sql`select name from concentus.organizations`.execute(fixture.owner)).rows,
    ).toEqual(replacementFirst ? [] : [{ name: 'A alteração efetivada' }]);
  },
);

test.each([true, false])(
  'SEC-003.19 SEC-003.22 — concessão global é revalidada após lock (revogação primeiro: %s)',
  async (revocationFirst) => {
    const keeper = await firstAdministrator();
    const affected = await fixture.account();
    expect(
      (await keeper.browser.request('/platform/administrators', 'POST', { accountId: affected.id }))
        .status,
    ).toBe(200);
    const second = await fixture.activatePlatform(affected);
    await plusStep();
    expect(
      (await fixture.authenticatePlatform(second.browser, second.enrollment.secret, password))
        .status,
    ).toBe(200);
    const revoke = () =>
      keeper.browser.request(`/platform/administrators/${affected.id}`, 'PATCH', { active: false });
    const operation = () =>
      second.browser.request(platformDirectory, 'POST', {
        name: 'A alteração efetivada',
        administratorId: affected.id,
      });
    const responses = await fixture.orderedRace(
      { auditActor: revocationFirst ? keeper.account : affected },
      revocationFirst ? revoke : operation,
      revocationFirst ? operation : revoke,
    );
    expect(responses.map(({ status }) => status)).toEqual([200, revocationFirst ? 403 : 200]);
    expect((await operation()).status).toBe(403);
    expect(
      (await sql`select name from concentus.organizations`.execute(fixture.owner)).rows,
    ).toEqual(revocationFirst ? [] : [{ name: 'A alteração efetivada' }]);
  },
);

test('SEC-002.6 SEC-002.11 SEC-002.17 SEC-002.18 — recuperar por código não dá autoridade e somente uma prova concorrente pode substituir o fator', async () => {
  const platform = await firstAdministrator();
  const other = await fixture.account();
  const recoveryCode = platform.recoveryCodes[0];
  if (!recoveryCode) throw new Error('Nenhum código de recuperação emitido.');
  const before = await factorState(platform.account);
  expect(before?.state).toBe('active');
  expect(before?.secret.includes(platform.enrollment.secret)).toBe(false);
  const [first, second, outsider] = await Promise.all([
    fixture.browser().verifiedLogin(platform.account),
    fixture.browser().verifiedLogin(platform.account),
    fixture.browser().verifiedLogin(other),
  ]);
  const path = '/platform/mfa/recover';
  expect(
    (await first.request(path, 'POST', { password: wrongPassword, recoveryCode })).status,
  ).toBe(403);
  expect((await outsider.request(path, 'POST', { password, recoveryCode })).status).toBe(403);
  const challenge = await enrollmentFrom(
    await first.request(path, 'POST', { password, recoveryCode }),
  );
  const concurrent = await enrollmentFrom(
    await second.request(path, 'POST', { password, recoveryCode }),
  );
  expect((await first.request(platformDirectory)).status).toBe(403);
  expect(
    (
      await second.request(platformDirectory, 'POST', {
        name: 'Indevida',
        administratorId: other.id,
      })
    ).status,
  ).toBe(403);
  const attempts = await Promise.all([
    fixture.confirm(first, challenge),
    fixture.confirm(second, concurrent),
  ]);
  expect(attempts.filter(({ status }) => status === 200)).toHaveLength(1);
  expect(attempts.filter(({ status }) => [401, 403].includes(status))).toHaveLength(1);
  const winning = attempts[0]?.ok ? challenge : concurrent;
  const success = attempts.find(({ ok }) => ok);
  if (!success) throw new Error('A prova vencedora não está disponível.');
  const codes = await recoveryFrom(success);
  expect(codes.some((code) => platform.recoveryCodes.includes(code))).toBe(false);
  expect((await platform.browser.request(platformDirectory)).status).toBe(401);
  expect((await first.request('/identity/account')).status).toBe(401);
  expect((await second.request('/identity/account')).status).toBe(401);
  const after = await factorState(platform.account);
  expect(after?.state).toBe('active');
  expect(after?.version === before?.version).toBe(false);
  expect(after?.secret.includes(winning.secret)).toBe(false);

  const restored = await fixture.browser().verifiedLogin(platform.account);
  await fixture.setTime(fixture.time + 20 * 60_000);
  expect((await restored.request(path, 'POST', { password, recoveryCode })).status).toBe(403);
  const previousCode = authenticatorCode(platform.enrollment.secret, fixture.time);
  if (previousCode !== authenticatorCode(winning.secret, fixture.time)) {
    expect(
      (await restored.request('/platform/mfa/verify', 'POST', { totp: previousCode })).status,
    ).toBe(403);
  }
  expect((await fixture.authenticatePlatform(restored, winning.secret)).status).toBe(200);
  expect((await restored.request(platformDirectory)).status).toBe(200);
  const { rows: persisted } = await sql<{ code_hash: string }>`
    select code_hash from concentus.platform_recovery_codes where account_id = ${platform.account.id}
  `.execute(fixture.owner);
  expect(persisted.map(({ code_hash }) => code_hash).sort()).toEqual(
    codes.map((code) => createHash('sha256').update(code).digest('hex')).sort(),
  );
  const privateEvidence =
    JSON.stringify(await fixture.audit(platform.account)) + fixture.logs.join('');
  expect(
    [password, recoveryCode, platform.enrollment.secret, winning.secret, ...codes].some((secret) =>
      privateEvidence.includes(secret),
    ),
  ).toBe(false);
});

test('AUT-002.5 — três listagens mantêm página padrão, máximo de 50 e desempate estável', async () => {
  const platform = await firstAdministrator();
  const actor = await fixture.account();
  const institution = await fixture.organization('Organização com vínculos');
  await fixture.membership(institution, actor, ['organization_admin']);
  await sql`update concentus.accounts set name = 'Pessoa repetida' where id = ${actor.id}`.execute(
    fixture.owner,
  );
  await sql`
    with new_organizations as (
      insert into concentus.organizations (id, name)
      select gen_random_uuid(), 'Nome repetido' from generate_series(1, 53)
      returning id
    )
    insert into concentus.memberships (id, organization_id, account_id)
    select gen_random_uuid(), id, ${actor.id} from new_organizations
  `.execute(fixture.owner);
  await fixture.organization('Organização reservada para outro contexto');
  await sql`
    with new_accounts as (
      insert into concentus.accounts (id, email, name, password_hash, email_verified_at, created_at)
      select gen_random_uuid(), 'pessoa-paginada-' || sample || '@concentus.test', 'Pessoa repetida',
        password_hash, email_verified_at, created_at
      from concentus.accounts cross join generate_series(1, 53) as sample where id = ${actor.id}
      returning id
    )
    insert into concentus.memberships (id, organization_id, account_id)
    select gen_random_uuid(), ${institution}, id from new_accounts
  `.execute(fixture.owner);
  const institutional = await fixture.browser().verifiedLogin(actor);
  const expectedDirectories = (
    await sql<{ id: string }>`
    select id from concentus.organizations order by name collate "C", id
  `.execute(fixture.owner)
  ).rows.map(({ id }) => id);
  const expectedOwn = (
    await sql<{ id: string }>`
    select o.id from concentus.organizations o join concentus.memberships m on o.id = m.organization_id
    where m.account_id = ${actor.id} order by o.name collate "C", o.id
  `.execute(fixture.owner)
  ).rows.map(({ id }) => id);
  const expectedMemberships = (
    await sql<{ id: string }>`
    select id from concentus.memberships where organization_id = ${institution} order by id
  `.execute(fixture.owner)
  ).rows.map(({ id }) => id);
  const listings = [
    [platform.browser, platformDirectory, expectedDirectories],
    [institutional, '/organizations', expectedOwn],
    [institutional, `/organizations/${institution}/memberships`, expectedMemberships],
  ] as const;
  for (const [browser, path, expected] of listings) {
    const queries = [
      ['', expected.slice(0, 20), 20],
      ['?offset=20', expected.slice(20, 40), 40],
      ['?limit=50', expected.slice(0, 50), 50],
      ['?limit=50&offset=50', expected.slice(50), null],
    ] as const;
    for (const [query, ids, nextOffset] of queries) {
      const response = await browser.request(path + query);
      expect(response.status).toBe(200);
      const content = (await response.json()) as {
        items: { id: string }[];
        nextOffset: number | null;
      };
      expect(content.items.map(({ id }) => id)).toEqual(ids);
      expect(content.nextOffset).toBe(nextOffset);
    }
    expect((await browser.request(`${path}?limit=51`)).status).toBe(400);
  }
});
