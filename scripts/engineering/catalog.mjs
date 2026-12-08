import { readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git } from './git.mjs';
import { expectedScenarios } from '../../tests/acceptance.mjs';

const idPattern = /\b[A-Z][A-Z-]*-\d{3}(?:\.\d+)?\b/g;
const key = ({ layer, path, title }) => JSON.stringify([layer, path, title]);
const valid = new Set(['tested', 'homologated']);

function index(entries, duplicateKind, issues) {
  const indexed = Map.groupBy(entries, key);
  for (const [identity, rows] of indexed) {
    if (rows.length > 1) issues.push({ kind: duplicateKind, identity });
  }
  return indexed;
}

export function buildCatalog({
  criteria,
  discovered,
  results,
  expected,
  evidence = [],
  planned = [],
  runnerIssues = [],
}) {
  const issues = [...runnerIssues];
  const known = new Set(criteria.map(({ id }) => id));
  const required = index(expected ?? [], 'duplicate-expected', issues);
  const definitions = index(discovered, 'duplicate-discovery', issues);
  const executions = index(results, 'duplicate-result', issues);
  for (const [identity, entries] of executions) {
    if (!definitions.has(identity)) {
      issues.push({
        kind: 'result-without-discovery',
        identity,
        statuses: entries.map(({ status }) => status),
      });
    }
  }

  const tests = [];
  for (const [identity, [definition]] of new Map([...required, ...definitions])) {
    const ids = [...new Set(definition.title.match(idPattern) ?? [])];
    if (!ids.length && definition.acceptance !== false) {
      issues.push({ kind: 'acceptance-without-id', identity });
    }
    for (const id of ids) {
      if (!known.has(id)) issues.push({ kind: 'unknown-id', id, identity });
    }
    if (expected && !required.has(identity) && definition.acceptance !== false) {
      issues.push({ kind: 'unexpected-discovery', identity });
    }
    const leaves = executions.get(identity);
    const discovery = definitions.get(identity);
    let status = 'not-discovered';
    if (discovery) {
      status = leaves?.length === 1 && discovery.length === 1 ? leaves[0].status : 'not-run';
    }
    tests.push({ ...definition, ids, status });
  }

  const checks = criteria.map((criterion) => {
    const linked = tests.filter(({ ids }) => ids.includes(criterion.id));
    const observations = evidence.filter(({ id }) => id === criterion.id);
    const homologation = observations.find(({ status }) => status === 'homologated') ?? null;
    const states = [...linked, ...observations]
      .map(({ status }) => status)
      .filter((status) => status !== 'homologated');
    let automation = null;
    if (states.includes('failed')) automation = 'failed';
    else if (states.includes('skipped')) automation = 'skipped';
    else if (states.includes('not-discovered')) automation = 'missing';
    else if (states.includes('not-run')) automation = 'not-run';
    else if (states.includes('passed')) automation = 'tested';

    let status = automation ?? 'missing';
    if (!automation || automation === 'tested') {
      if (homologation && (criterion.manual || !automation)) status = 'homologated';
      else if (criterion.manual) status = 'pending-review';
    }
    return {
      ...criterion,
      status,
      automation,
      homologation,
      tests: linked,
      evidence: observations,
    };
  });

  const groups = Map.groupBy(checks, ({ id }) => id.split('.')[0]);
  const requirements = [...new Set([...groups.keys(), ...planned])].sort().map((id) => {
    const active = groups.get(id) ?? [];
    const validated = active.filter(({ status }) => valid.has(status)).length;
    const status =
      active.length === 0
        ? 'planned'
        : validated === active.length
          ? active.every((criterion) => criterion.status === 'homologated')
            ? 'homologated'
            : 'validated'
          : validated > 0
            ? 'partial'
            : 'pending';
    return { id, status, validated, active: active.length };
  });

  return { requirements, criteria: checks, issues };
}

function vitestStatus(status) {
  switch (status) {
    case 'passed':
      return 'passed';
    case 'failed':
      return 'failed';
    case 'pending':
    case 'skipped':
    case 'todo':
      return 'skipped';
    default:
      return 'not-run';
  }
}

export function readVitest(discovery, report, root) {
  const definitions = discovery.map((test) => ({
    layer: test.projectName,
    path: relative(root, test.file),
    title: test.name,
  }));
  const issues = [];
  const results = [];
  for (const file of report?.testResults ?? []) {
    const path = relative(root, file.name);
    const layer = file.projectName ?? definitions.find((entry) => entry.path === path)?.layer;
    if (
      file.status === 'failed' &&
      !file.assertionResults.some((test) => test.status === 'failed')
    ) {
      issues.push({ kind: 'runner-suite-failed', runner: 'vitest', path });
    }
    for (const assertion of file.assertionResults) {
      const title = Array.isArray(assertion.ancestorTitles)
        ? [...assertion.ancestorTitles, assertion.title].join(' > ')
        : assertion.fullName;
      results.push({ layer, path, title, status: vitestStatus(assertion.status) });
    }
  }
  return { definitions, results, issues };
}

function playwrightEntries(report, discovery) {
  const entries = [];
  function visit(suite, parents) {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests) {
        const path = relative(
          dirname(report.config.configFile),
          resolve(report.config.rootDir, spec.file),
        );
        const title = [...parents, spec.title].join(' › ');
        const layer = test.projectName ? `e2e/${test.projectName}` : 'e2e';
        if (discovery) {
          entries.push({ layer, path, title });
          continue;
        }
        const last = test.results.at(-1);
        const status =
          last?.status === 'passed' && test.status === 'expected'
            ? 'passed'
            : last?.status === 'skipped'
              ? 'skipped'
              : !last
                ? 'not-run'
                : 'failed';
        entries.push({ layer, path, title, status });
      }
    }
    for (const nested of suite.suites ?? []) visit(nested, [...parents, nested.title]);
  }
  for (const file of report?.suites ?? []) visit(file, []);
  return entries;
}

const sources = [
  {
    session: 'S01',
    file: 'S01-criteria.md',
    approved: '94b6f03',
    reference: 'docs/roadmap.md#estado-e-homologação',
  },
  {
    session: 'S01-CV',
    file: 'S01-CV-design-system.md',
    approved: '00daed1',
    reference: 'docs/sessions/S01-CV-design-system.md#homologação-humana',
  },
  { session: 'S02', file: 'S02-criteria.md' },
  { session: 'S03', file: 'S03-criteria.md' },
  { session: 'S04', file: 'S04-criteria.md' },
];

export async function criteriaFromContracts() {
  const criteria = [];
  const evidence = [];
  const directory = 'docs/sessions';
  for (const { session, file, approved, reference } of sources) {
    const contents = await readFile(join(directory, file), 'utf8');
    const rows = [...contents.matchAll(/^\|\s*([A-Z]+-\d{3}\.\d+)\s*\|([^|]+)\|/gm)];
    if (!rows.length) throw new Error(`Matriz de critérios vazia: ${file}`);
    for (const [, id, text] of rows) {
      criteria.push({
        id,
        session,
        description: text.trim(),
        manual: ['ENG-001.9', 'ENG-001.12', 'ENG-002.4', 'ID-001.7', 'ENG-001.18'].includes(id),
      });
      if (approved)
        evidence.push({
          id,
          status: 'homologated',
          commit: approved,
          reference,
          method: 'Aceite humano registrado no contrato e no roteiro',
        });
    }
  }
  if (new Set(criteria.map(({ id }) => id)).size !== criteria.length)
    throw new Error('ID de critério repetido no contrato.');
  const approvals = JSON.parse(await readFile('engineering/manual-evidence.json', 'utf8'));
  const manual = new Set(criteria.filter(({ manual }) => manual).map(({ id }) => id));
  if (new Set(approvals.map(({ id }) => id)).size !== approvals.length) {
    throw new Error('Há mais de um aceite para o mesmo critério.');
  }
  for (const { id, commit, reference, method } of approvals) {
    if (!manual.has(id) || !/^[0-9a-f]{40}$/.test(commit) || !reference || !method) {
      throw new Error(`Registro de evidência manual incompleto: ${id}`);
    }
    const root = process.cwd();
    git(root, 'merge-base', '--is-ancestor', commit, 'HEAD');
    if (!reference.startsWith('https://')) {
      const document = await realpath(resolve(root, reference.split('#')[0]));
      if (!document.startsWith(root + '/')) throw new Error(`Evidência fora do checkout: ${id}`);
    }
    evidence.push({ id, commit, reference, method, status: 'homologated' });
  }
  const files = (await readdir(directory)).filter((name) =>
    /^(?:S(?:0[3-9]|1\d)|R0\d)-/.test(name),
  );
  const planned = (
    await Promise.all(
      files.map(async (name) => {
        const contents = await readFile(join(directory, name), 'utf8');
        return /^IDs: ([^.]+)/m.exec(contents)?.[1]?.match(idPattern) ?? [];
      }),
    )
  ).flat();
  return { criteria, evidence, planned };
}

const engineeringProof = {
  install: ['ENG-001.1'],
  lint: ['ENG-001.1'],
  format: ['ENG-001.1'],
  typecheck: ['ENG-001.1'],
  build: ['ENG-001.1'],
  coverage: ['ENG-001.3'],
  'visual-approval': ['ENG-001.9'],
  load: ['ENG-001.11'],
  audit: ['ENG-002.1', 'ENG-002.3'],
};

async function readJson(path, required, issues) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (required || error.code !== 'ENOENT')
      issues.push({ kind: 'report-unavailable', file: relative(process.cwd(), path) });
    return null;
  }
}

export async function writeCatalog(directory, stages = {}) {
  const root = process.cwd();
  const issues = [];
  const read = (file, required = false) =>
    readJson(join(directory, file + '.json'), required, issues);
  const [vitestDiscovery, vitestRun, playwrightDiscovery, playwrightRun] = await Promise.all([
    read('vitest-discovery', true),
    read('vitest-run'),
    read('playwright-discovery', true),
    read('playwright-run'),
  ]);
  const { criteria, evidence, planned } = await criteriaFromContracts();
  const local = readVitest(vitestDiscovery ?? [], vitestRun, root);
  const runnerIssues = [...issues, ...local.issues];
  for (const [runner, report] of [
    ['playwright-discovery', playwrightDiscovery],
    ['playwright', playwrightRun],
  ]) {
    if (report?.errors?.length)
      runnerIssues.push({ kind: 'runner-errors', runner, count: report.errors.length });
  }
  const e2eDiscovery = playwrightEntries(playwrightDiscovery, true);
  const e2eRun = playwrightEntries(playwrightRun, false);
  const checks = Object.entries(engineeringProof).flatMap(([stage, ids]) =>
    ids.map((id) => ({
      id,
      status: stages[stage] ?? 'not-run',
      reference: stage,
      method: 'execução local ou CI',
    })),
  );
  const report = buildCatalog({
    criteria,
    evidence: [...evidence, ...checks],
    planned,
    discovered: [...local.definitions, ...e2eDiscovery],
    results: [...local.results, ...e2eRun],
    expected: expectedScenarios,
    runnerIssues,
  });
  await writeFile(join(directory, 'catalog.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}

export function catalogGate(report) {
  const invalid = report.criteria.filter(({ id, status }) =>
    id === 'ENG-001.9'
      ? status !== 'homologated'
      : !valid.has(status) && status !== 'pending-review',
  );
  return { invalid: invalid.map(({ id, status }) => ({ id, status })), issues: report.issues };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const directory = process.argv[2];
  if (!directory) {
    console.error('Informe o diretório de execução gerado por pnpm verify.');
    process.exitCode = 1;
  } else {
    const stages = JSON.parse(await readFile(join(directory, 'stages.json'), 'utf8'));
    const outcome = catalogGate(await writeCatalog(directory, stages));
    console.log(JSON.stringify(outcome, null, 2));
    if (outcome.invalid.length || outcome.issues.length) process.exitCode = 1;
  }
}
