import { openSync, closeSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { catalogGate, writeCatalog } from './catalog.mjs';
import { verifyVisualApproval } from './verify-visual-approval.mjs';

if (process.env.CONCENTUS_VISUAL_CANDIDATES) {
  console.error('pnpm verify exige comparação com snapshots aprovados.');
  process.exit(1);
}

await mkdir('test-results', { recursive: true });
const directory = await mkdtemp('test-results/engineering-');
const stages = {};

function run(stage, args, { output, requires = [] } = {}) {
  if (requires.some((required) => stages[required] !== 'passed')) {
    stages[stage] = 'not-run';
    console.log(`[verify] ${stage}: não executado, requisito de execução ausente.`);
    return;
  }
  console.log(`[verify] ${stage}`);
  const descriptor = output ? openSync(output, 'wx') : null;
  try {
    const result = spawnSync('pnpm', args, {
      stdio: descriptor === null ? 'inherit' : ['ignore', descriptor, 'inherit'],
      env: { ...process.env, NO_COLOR: '1' },
      timeout: 300_000,
    });
    stages[stage] = result.status === 0 ? 'passed' : 'failed';
    if (result.error) console.error(`[verify] ${stage}: ${result.error.code}`);
  } finally {
    if (descriptor !== null) closeSync(descriptor);
  }
}

run('install', ['install', '--frozen-lockfile']);
const installed = { requires: ['install'] };
run('lint', ['lint'], installed);
run('format', ['format:check'], installed);
run('typecheck', ['typecheck'], installed);
run('build', ['build'], installed);
run('audit', ['audit:repo', join(directory, 'repo-audit.json')], installed);
run('dependencies', ['audit', '--audit-level', 'high'], installed);
try {
  const count = await verifyVisualApproval(process.cwd());
  console.log(`[verify] visual-approval: ${count} referências conferidas`);
  stages['visual-approval'] = 'passed';
} catch (error) {
  console.error(`[verify] visual-approval: ${error.message}`);
  stages['visual-approval'] = 'failed';
}

const vitestDiscovery = join(directory, 'vitest-discovery.json');
run(
  'vitest-discovery',
  ['exec', 'vitest', 'list', '--no-static-parse', `--json=${vitestDiscovery}`],
  installed,
);
const vitestRun = join(directory, 'vitest-run.json');
run(
  'vitest',
  [
    'exec',
    'vitest',
    'run',
    '--coverage',
    '--reporter=default',
    '--reporter=json',
    `--outputFile=${vitestRun}`,
  ],
  { requires: ['build'] },
);
if (stages.vitest === 'passed') {
  try {
    const report = JSON.parse(await readFile('coverage/coverage-summary.json', 'utf8'));
    const metrics = ['lines', 'branches', 'functions', 'statements'];
    const complete = metrics.every(
      (metric) =>
        Number.isInteger(report.total[metric].total) &&
        report.total[metric].total > 0 &&
        Number.isInteger(report.total[metric].covered),
    );
    await readFile('coverage/index.html');
    await readFile('coverage/coverage-final.json');
    stages.coverage = complete ? 'passed' : 'failed';
  } catch {
    stages.coverage = 'failed';
  }
} else {
  stages.coverage = stages.vitest;
}

const playwrightDiscovery = join(directory, 'playwright-discovery.json');
const playwrightRun = join(directory, 'playwright-run.json');
run('playwright-discovery', ['exec', 'playwright', 'test', '--list', '--reporter=json'], {
  ...installed,
  output: playwrightDiscovery,
});
run('playwright', ['exec', 'playwright', 'test', '--reporter=json'], {
  requires: ['build'],
  output: playwrightRun,
});
run('load', ['test:load'], { requires: ['build'] });
if (stages.load === 'passed')
  await copyFile('artifacts/s02/load.json', join(directory, 'load.json'));
await writeFile(join(directory, 'stages.json'), JSON.stringify(stages, null, 2) + '\n');
const outcome = catalogGate(await writeCatalog(directory, stages));
console.log(JSON.stringify({ directory: resolve(directory), stages, catalog: outcome }, null, 2));
if (
  Object.values(stages).some((status) => status !== 'passed') ||
  outcome.invalid.length ||
  outcome.issues.length
) {
  process.exitCode = 1;
}
