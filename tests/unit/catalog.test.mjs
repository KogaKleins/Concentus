import { acceptance } from '../acceptance.mjs';
import { expect, test } from 'vitest';
import {
  buildCatalog,
  catalogGate,
  criteriaFromContracts,
  readVitest,
} from '../../scripts/engineering/catalog.mjs';

const catalog = acceptance.catalog.titles;

const criteria = ['ENG-001.1', 'ENG-001.2', 'ENG-001.3', 'ENG-002.1', 'ENG-002.2', 'ENG-002.3'].map(
  (id) => ({ id, session: 'S02' }),
);
const cases = [
  'ENG-001.1 sucesso',
  'ENG-001.2 falha',
  'ENG-001.3 skip',
  'ENG-002.1 descoberto mas ausente',
  'ENG-002.2 duplicado',
  'SEC-999.1 desconhecido',
  'sem ID',
].map((title) => ({ layer: 'unit', path: 'tests/cases.mjs', title }));
const results = cases
  .slice(0, 3)
  .map((item, index) => ({ ...item, status: ['passed', 'failed', 'skipped'][index] }));

test(catalog.estados, () => {
  const report = buildCatalog({
    criteria,
    discovered: [...cases, cases[4]],
    results: [...results, { ...cases[4], status: 'passed' }, { ...cases[4], status: 'passed' }],
    evidence: [{ id: 'ENG-002.3', status: 'homologated', reference: 'docs/roadmap.md' }],
    planned: ['SEC-001'],
  });
  expect(Object.fromEntries(report.criteria.map(({ id, status }) => [id, status]))).toEqual({
    'ENG-001.1': 'tested',
    'ENG-001.2': 'failed',
    'ENG-001.3': 'skipped',
    'ENG-002.1': 'not-run',
    'ENG-002.2': 'not-run',
    'ENG-002.3': 'homologated',
  });
  expect(report.requirements).toEqual([
    { id: 'ENG-001', status: 'partial', validated: 1, active: 3 },
    { id: 'ENG-002', status: 'partial', validated: 1, active: 3 },
    { id: 'SEC-001', status: 'planned', validated: 0, active: 0 },
  ]);
  expect(report.issues.map(({ kind }) => kind)).toEqual(
    expect.arrayContaining([
      'duplicate-discovery',
      'duplicate-result',
      'unknown-id',
      'acceptance-without-id',
    ]),
  );
  expect(catalogGate(report).invalid).toContainEqual({ id: 'ENG-001.2', status: 'failed' });
  const passing = buildCatalog({
    criteria: [{ id: 'ENG-001.1', session: 'S02' }],
    discovered: [cases[0]],
    results: [results[0]],
  });
  expect(catalogGate(passing)).toEqual({ invalid: [], issues: [] });
});

test(catalog.criterios, async () => {
  const { criteria, planned } = await criteriaFromContracts();
  const ids = criteria.map(({ id }) => id);
  expect(ids).toEqual(
    expect.arrayContaining(['FND-001.1', 'VIS-007.2', 'ENG-001.13', 'ENG-002.4']),
  );
  expect(planned).toContain('ID-001');
});

test(catalog.aceite, () => {
  const criterion = { id: 'ENG-001.12', session: 'S02', manual: true };
  const item = { path: 'tests/evidence.mjs', title: 'ENG-001.12 execução local', layer: 'unit' };
  const report = buildCatalog({
    criteria: [criterion],
    discovered: [item],
    results: [{ ...item, status: 'passed' }],
  });
  expect(report.criteria[0].status).toBe('pending-review');
});

test(catalog.titulo, () => {
  const root = '/fixture';
  const file = root + '/layer.test.ts';
  const name = 'suíte > ENG-001.10 caso';
  const discovery = [{ file, name, projectName: 'integration' }];
  const report = {
    testResults: [
      {
        name: file,
        status: 'passed',
        assertionResults: [
          {
            fullName: 'suíte ENG-001.10 caso',
            title: 'ENG-001.10 caso',
            ancestorTitles: ['suíte'],
            status: 'pending',
          },
        ],
      },
    ],
  };
  const normalized = readVitest(discovery, report, root);
  expect(normalized.results).toEqual([{ ...normalized.definitions[0], status: 'skipped' }]);
});

test(catalog.ausencia, () => {
  const report = buildCatalog({
    criteria,
    discovered: [],
    results: [{ ...cases[0], status: 'passed' }],
  });
  expect(report.criteria.every(({ status }) => status === 'missing')).toBe(true);
  expect(report.issues.map(({ kind }) => kind)).toEqual(['result-without-discovery']);
});

test(catalog.historico, () => {
  const historical = { id: 'FND-001.8', status: 'homologated', commit: '94b6f03' };
  const scenario = { path: 'theme.test.mjs', title: 'FND-001.8 fallback', layer: 'unit' };
  const verify = (discovered, results) => {
    const report = buildCatalog({
      criteria: [{ id: historical.id }],
      evidence: [historical],
      expected: [scenario],
      discovered,
      results,
    });
    return { criterion: report.criteria[0], gate: catalogGate(report) };
  };
  const passing = verify([scenario], [{ ...scenario, status: 'passed' }]);
  expect(passing.criterion).toMatchObject({ status: 'tested', homologation: historical });
  expect(passing.gate).toEqual({ invalid: [], issues: [] });
  expect(verify([scenario], [{ ...scenario, status: 'skipped' }]).gate.invalid).toEqual([
    { id: historical.id, status: 'skipped' },
  ]);
  expect(verify([scenario], []).gate.invalid).toEqual([{ id: historical.id, status: 'not-run' }]);
  const absent = verify([], []);
  expect(absent.criterion.homologation).toEqual(historical);
  expect(absent.gate.invalid).toEqual([{ id: historical.id, status: 'missing' }]);
});

test(catalog.matrizParcial, () => {
  const expected = ['light', 'dark'].map((mode) => ({
    path: 'visual.spec.mts',
    title: `ENG-001.8 viewport em ${mode}`,
    layer: 'e2e',
  }));
  const report = buildCatalog({
    criteria: [{ id: 'ENG-001.8' }],
    expected,
    discovered: expected.slice(0, 1),
    results: [{ ...expected[0], status: 'passed' }],
  });
  expect(catalogGate(report).invalid).toEqual([{ id: 'ENG-001.8', status: 'missing' }]);
  expect(report.criteria[0].tests).toEqual([
    expect.objectContaining({ ...expected[0], status: 'passed' }),
    expect.objectContaining({ ...expected[1], status: 'not-discovered' }),
  ]);
});
