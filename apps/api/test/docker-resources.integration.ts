import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';
import { acceptance } from '../../../tests/acceptance.mjs';

const namespace = 'io.github.kogakleins.concentus';
const cli = resolve('scripts/engineering/docker-resources.mjs');
const docker = (...args: string[]) =>
  execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

test(acceptance.dockerResources.titles.lifecycle, async () => {
  const root = await mkdtemp(join(tmpdir(), 'concentus-docker-audit-'));
  const daemon = docker('info', '--format', '{{.ID}}');
  const fixtureVolumes: string[] = [];
  const occupied = `concentus-test-${randomUUID()}-fixture-consumer`;
  const runCli = (...args: string[]) =>
    execFileSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
  function createVolume(run: string, lifecycle?: string) {
    const name = `concentus-test-${run}-pg-socket`;
    const labels = lifecycle
      ? Object.entries({
          environment: 'test',
          component: 'pg-socket',
          lifecycle,
          'run-id': run,
        }).flatMap(([key, value]) => ['--label', `${namespace}.${key}=${value}`])
      : [];
    docker('volume', 'create', ...labels, name);
    fixtureVolumes.push(name);
    return name;
  }
  async function prepareRun() {
    const run = randomUUID();
    const directory = join(root, '.tmp/docker-runs', run);
    await mkdir(directory, { recursive: true });
    const lease = join(directory, 'lease');
    await writeFile(lease, '');
    await writeFile(join(directory, 'daemon'), daemon + '\n');
    return { run, lease };
  }
  function snapshot() {
    return docker('volume', 'ls', '--format', '{{.Name}}')
      .split('\n')
      .filter((name) => fixtureVolumes.includes(name))
      .sort();
  }

  const live = await prepareRun();
  const holder = spawn('flock', ['--exclusive', live.lease, 'sh', '-c', 'echo ready; cat'], {
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  const holderClosed = once(holder, 'close');
  let occupiedId: string | undefined;
  let imageTag: string | undefined;
  try {
    const notice = await Promise.race([once(holder.stdout, 'data'), holderClosed]);
    expect(String(notice[0]).trim()).toBe('ready');
    const liveVolume = createVolume(live.run, 'temporary');
    const abandonedRun = await prepareRun();
    const abandoned = createVolume(abandonedRun.run, 'temporary');
    imageTag = `concentus/playwright:test-${abandonedRun.run}`;
    await writeFile(
      join(root, 'Dockerfile'),
      `FROM scratch\nLABEL ${namespace}.environment=test ${namespace}.component=playwright ${namespace}.lifecycle=temporary ${namespace}.run-id=${abandonedRun.run}\n`,
    );
    docker('build', '--tag', imageTag, root);
    const imageId = docker('image', 'inspect', '--format', '{{.Id}}', imageTag);
    const persistent = createVolume((await prepareRun()).run, 'persistent');
    const external = createVolume((await prepareRun()).run);
    const unknownOwner = createVolume(randomUUID(), 'temporary');
    const bound = createVolume((await prepareRun()).run, 'temporary');
    occupiedId = docker(
      'container',
      'create',
      '--name',
      occupied,
      '--network',
      'none',
      '--mount',
      `type=volume,source=${bound},target=/fixture`,
      '--tmpfs',
      '/var/lib/postgresql/data',
      'postgres:17.12-bookworm',
      'true',
    );

    const before = snapshot();
    const audit = JSON.parse(runCli('audit')) as { resources: { name: string; status: string }[] };
    const status = Object.fromEntries(audit.resources.map((entry) => [entry.name, entry.status]));
    expect(status).toMatchObject({
      [liveVolume]: 'owner-active',
      [abandoned]: 'abandoned',
      [persistent]: 'protected',
      [external]: 'unknown',
      [unknownOwner]: 'owner-unconfirmed',
      [bound]: 'in-use',
    });
    expect(runCli('clean')).toContain('"mode": "simulation"');
    expect(snapshot()).toEqual(before);
    expect(docker('image', 'ls', '-q', imageTag)).not.toBe('');
    expect(runCli('clean', '--apply')).toContain(`"removed":["${abandoned}","${imageId}"]`);
    expect(docker('image', 'ls', '-q', imageTag)).toBe('');
    expect(snapshot()).toEqual(before.filter((name) => name !== abandoned));
    docker('container', 'inspect', occupiedId);
  } finally {
    holder.stdin.end();
    await holderClosed;
    if (occupiedId) docker('container', 'rm', occupiedId);
    if (imageTag && docker('image', 'ls', '-q', imageTag))
      docker('image', 'rm', '--no-prune', imageTag);
    const remaining = snapshot();
    for (const name of remaining) docker('volume', 'rm', name);
    await rm(root, { recursive: true });
  }
});
