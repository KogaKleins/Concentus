import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { arch, cpus, platform, release } from 'node:os';
import { join } from 'node:path';
import { sql } from 'kysely';
import { expect, test } from 'vitest';
import { loadProfiles } from '../../../engineering/load-profiles.mjs';
import { runLoad } from '../../../scripts/engineering/load.mjs';
import { authenticatorCode, password, S04Fixture, startPostgres } from './s04-fixture.js';

const configuration = { concurrency: 4, warmupMs: 5000, durationMs: 30_000 };
const profile = loadProfiles.reference;

test('ENG-001.15 ENG-001.16 ENG-001.17 — carga autenticada de listagens e configurações', async () => {
  const resources = await startPostgres();
  let fixture: S04Fixture | undefined;
  try {
    fixture = await S04Fixture.create(resources);
    await fixture.stopApi();
    await fixture.startApi({ NODE_OPTIONS: '' });
    const actor = await fixture.account();
    const tenant = await fixture.organization('Organização de carga 01');
    await fixture.membership(tenant, actor, ['organization_admin']);

    await sql`
      insert into concentus.organizations (id, name)
      select gen_random_uuid(), 'Organização de carga ' || lpad(i::text, 2, '0')
      from generate_series(2, ${profile.organizations}) i
    `.execute(fixture.owner);
    await sql`
      insert into concentus.accounts (id, email, name, password_hash, email_verified_at, created_at)
      select gen_random_uuid(), 'carga-' || i || '@concentus.test', 'Pessoa sintética ' || i,
        a.password_hash, now(), now()
      from concentus.accounts a cross join generate_series(1, ${profile.members - 1}) i
      where a.id = ${actor.id}
    `.execute(fixture.owner);
    await sql`
      insert into concentus.memberships (id, organization_id, account_id)
      select gen_random_uuid(), o.id, a.id from concentus.organizations o
      cross join concentus.accounts a
      where o.id <> ${tenant} or a.id <> ${actor.id};
    `.execute(fixture.owner);
    const dataset = await sql<{ organizations: number; minimum: number; maximum: number }>`
      select count(*)::int as organizations, min(members)::int as minimum, max(members)::int as maximum
      from (select organization_id, count(*) as members from concentus.memberships group by organization_id) sizes
    `.execute(fixture.owner);
    expect(dataset.rows).toEqual([
      { organizations: profile.organizations, minimum: profile.members, maximum: profile.members },
    ]);

    const browser = await fixture.browser().verifiedLogin(actor);
    const { code } = fixture.bootstrap(actor);
    const enrollment = await fixture.enrollment(browser, { password, bootstrapCode: code });
    expect(
      (await fixture.confirm(browser, enrollment, authenticatorCode(enrollment.secret, Date.now())))
        .status,
    ).toBe(200);
    await browser.refreshCsrf();

    const flows = [
      { path: '/platform/organizations', method: 'GET', limitMs: 250 },
      { path: '/organizations', method: 'GET', limitMs: 250 },
      { path: `/organizations/${tenant}/memberships`, method: 'GET', limitMs: 250 },
      { path: `/organizations/${tenant}`, method: 'PATCH', limitMs: 400 },
    ];
    const results = [];
    for (const { path, method, limitMs } of flows) {
      const operation = async () => {
        const response = await browser.request(
          path,
          method,
          method === 'PATCH'
            ? { name: 'Organização de carga 01', monogram: 'OC', preset: 'alto' }
            : undefined,
        );
        if (!response.ok) throw new Error(`Resposta inesperada: ${response.status}`);
        await response.arrayBuffer();
      };
      const warmup = await runLoad(operation, {
        concurrency: configuration.concurrency,
        durationMs: configuration.warmupMs,
      });
      const measured = await runLoad(operation, configuration);
      results.push({ path, method, limitMs, warmup, measured });
    }

    await mkdir('test-results', { recursive: true });
    const directory = await mkdtemp('test-results/engineering-');
    const report = {
      session: 'S04',
      environment: {
        node: process.version,
        platform: platform(),
        release: release(),
        architecture: arch(),
        cpus: cpus().length,
      },
      profile: { organizations: profile.organizations, members: profile.members },
      configuration,
      results,
    };
    await writeFile(join(directory, 'load.json'), JSON.stringify(report, null, 2) + '\n', {
      flag: 'wx',
    });
    console.log(`Relatório de carga S04: ${directory}/load.json`);

    for (const result of results) {
      const target = `${result.method} ${result.path}`;
      expect(result.warmup.errors, target).toBe(0);
      expect(result.measured.errors, target).toBe(0);
      expect(result.measured.requests, target).toBeGreaterThan(0);
      expect(result.measured.latencyMs?.p95, target).toBeLessThanOrEqual(result.limitMs);
    }
  } finally {
    try {
      await fixture?.close();
      await resources.cluster.destroy();
    } finally {
      await resources.postgres.stop();
    }
  }
}, 210_000);
