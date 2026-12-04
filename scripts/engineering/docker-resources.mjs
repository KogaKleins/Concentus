import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

const namespace = 'io.github.kogakleins.concentus';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const root = realpathSync(process.cwd());
const kindOrder = ['container', 'volume', 'image', 'network'];

function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).trim();
}

function lines(output) {
  return output ? [...new Set(output.split('\n'))] : [];
}

function localDaemon() {
  const endpoint =
    process.env.DOCKER_HOST ||
    docker('context', 'inspect', '--format', '{{.Endpoints.docker.Host}}');
  if (!endpoint.startsWith('unix://'))
    throw new Error('A limpeza usa somente um daemon Docker local.');
  process.env.DOCKER_HOST = endpoint;
  delete process.env.DOCKER_CONTEXT;
  return docker('info', '--format', '{{.ID}}');
}

function identifiers(kind) {
  if (kind === 'volume') return lines(docker(kind, 'ls', '-q'));
  if (kind === 'network') return lines(docker(kind, 'ls', '-q', '--no-trunc'));
  return lines(docker(kind, 'ls', '-aq', '--no-trunc'));
}

function inspect(kind, reference) {
  const result = spawnSync('docker', [kind, 'inspect', reference], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.status !== 0) {
    if (/no such (container|image|volume|network|object)/i.test(result.stderr ?? '')) return null;
    throw new Error(`Falha ao inspecionar ${kind} ${reference}.`);
  }
  const [data] = JSON.parse(result.stdout);
  return {
    kind,
    id: data.Id ?? data.Name,
    name: data.Name?.replace(/^\//, ''),
    tags: data.RepoTags ?? [],
    labels: data.Config?.Labels ?? data.Labels ?? {},
    state: data.State?.Status,
    driver: data.Driver,
    customVolume: Object.keys(data.Options ?? {}).length > 0,
  };
}

function inventory() {
  return kindOrder.flatMap((kind) =>
    identifiers(kind)
      .map((reference) => inspect(kind, reference))
      .filter(Boolean),
  );
}

function owner(resource) {
  const label = (key) => resource.labels[`${namespace}.${key}`];
  const run = label('run-id');
  const component = label('component');
  if (
    label('environment') !== 'test' ||
    label('lifecycle') !== 'temporary' ||
    !uuid.test(run ?? '')
  )
    return null;
  if (
    resource.kind === 'container' &&
    ['postgres', 'seed', 'browser'].includes(component) &&
    resource.name === `concentus-test-${run}-${component}`
  )
    return run;
  if (
    resource.kind === 'volume' &&
    component === 'pg-socket' &&
    resource.name === `concentus-test-${run}-pg-socket` &&
    resource.driver === 'local' &&
    !resource.customVolume
  )
    return run;
  if (
    resource.kind === 'image' &&
    component === 'playwright' &&
    resource.tags.length === 1 &&
    resource.tags[0] === `concentus/playwright:test-${run}`
  )
    return run;
  return null;
}

function lease(run, daemon) {
  const directory = join(root, '.tmp/docker-runs', run);
  const lock = join(directory, 'lease');
  const marker = join(directory, 'daemon');
  try {
    if (
      realpathSync(directory) !== directory ||
      !lstatSync(lock).isFile() ||
      !lstatSync(marker).isFile() ||
      readFileSync(marker, 'utf8').trim() !== daemon
    )
      return null;
    return lock;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function lockState(file) {
  const result = spawnSync('flock', ['-n', '-E', '75', file, 'true']);
  if (result.status === 0) return 'inactive';
  if (result.status === 75) return 'active';
  throw new Error('Não foi possível verificar o lock da execução.');
}

function eligible(resource) {
  if (resource.kind === 'container') return ['created', 'exited', 'dead'].includes(resource.state);
  const filter = resource.kind === 'volume' ? `volume=${resource.name}` : `ancestor=${resource.id}`;
  return !docker('container', 'ls', '-aq', '--filter', filter);
}

function examine(daemon) {
  return inventory().map((resource) => {
    const run = owner(resource);
    const lock = run && lease(run, daemon);
    let status = Object.keys(resource.labels).some((key) => key.startsWith(namespace))
      ? 'protected'
      : 'unknown';
    if (run) {
      status = 'owner-unconfirmed';
      if (lock) {
        const state = lockState(lock);
        status = state === 'active' ? 'owner-active' : eligible(resource) ? 'abandoned' : 'in-use';
      }
    }
    return {
      kind: resource.kind,
      id: resource.id,
      name: resource.name,
      tags: resource.tags,
      labels: Object.fromEntries(
        Object.entries(resource.labels).filter(([key]) => key.startsWith(namespace)),
      ),
      run,
      status,
    };
  });
}

function removeRun(run, daemon, guard) {
  if (!uuid.test(run) || !lease(run, daemon)) throw new Error('Execução sem identificação local.');
  const removed = [];
  const blocked = [];
  for (const resource of inventory().filter((entry) => owner(entry) === run)) {
    if (!guard.kill(0) || !lease(run, daemon)) throw new Error('Lock da execução indisponível.');
    const current = inspect(
      resource.kind,
      resource.kind === 'volume' ? resource.name : resource.id,
    );
    if (!current || current.id !== resource.id || owner(current) !== run || !eligible(current)) {
      blocked.push(resource.id);
      continue;
    }
    const args =
      current.kind === 'image'
        ? ['image', 'rm', '--no-prune', current.id]
        : [current.kind, 'rm', current.id];
    try {
      docker(...args);
      removed.push(current.id);
    } catch {
      blocked.push(current.id);
    }
  }
  console.log(JSON.stringify({ run, removed, blocked }));
  if (blocked.length) process.exitCode = 1;
}

async function cleanRun(run, lock, daemon) {
  const guard = spawn(
    'flock',
    ['-n', '-E', '75', lock, 'sh', '-c', 'printf "locked\n"; cat >/dev/null'],
    {
      stdio: ['pipe', 'pipe', 'inherit'],
    },
  );
  const finished = once(guard, 'close');
  const ready = once(guard.stdout, 'data').then(([chunk]) => chunk.toString() === 'locked\n');
  if (!(await Promise.race([ready, finished.then(() => false)]))) {
    const [code] = await finished;
    if (code === 75) console.log(JSON.stringify({ run, status: 'owner-active' }));
    else throw new Error('Não foi possível obter o lock da execução.');
    return;
  }
  try {
    removeRun(run, daemon, guard);
  } finally {
    guard.stdin.end();
    await finished;
  }
}

async function main() {
  const [mode, option, ...extra] = process.argv.slice(2);
  if (
    extra.length ||
    !((mode === 'audit' && !option) || (mode === 'clean' && (!option || option === '--apply')))
  )
    throw new Error('Use docker:audit ou docker:clean [--apply].');
  const daemon = localDaemon();
  const resources = examine(daemon);
  console.log(
    JSON.stringify(
      {
        mode: mode === 'clean' && !option ? 'simulation' : mode,
        usage: lines(docker('system', 'df', '--format', '{{json .}}')).map((line) =>
          JSON.parse(line),
        ),
        resources,
      },
      null,
      2,
    ),
  );
  if (mode !== 'clean' || option !== '--apply') return;
  const runs = [
    ...new Set(resources.filter(({ status }) => status === 'abandoned').map(({ run }) => run)),
  ];
  for (const run of runs) {
    const lock = lease(run, daemon);
    if (!lock) continue;
    await cleanRun(run, lock, daemon);
  }
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
