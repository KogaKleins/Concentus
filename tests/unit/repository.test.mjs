import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { inspectTree, classifyAudit } from '../../scripts/engineering/audit-repo.mjs';
import { cleanGenerated } from '../../scripts/engineering/clean-generated.mjs';

let root;
let external;
const output = 'test-results/repo-audit.json';
const generated = JSON.stringify({ format: 'concentus-repository-audit/v1', findings: [] });
const git = (...args) => execFileSync('git', args, { cwd: root });
const path = (file) => join(root, file);

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'concentus-repository-'));
  external = await mkdtemp(join(tmpdir(), 'concentus-retained-'));
  git('init', '--quiet');
  await writeFile(path('.gitignore'), 'test-results/\ncoverage/\nartifacts/\n.tmp/\n');
  await mkdir(path('test-results'));
  await mkdir(path('artifacts'));
});

afterEach(async () => {
  await Promise.all([root, external].map((folder) => rm(folder, { recursive: true, force: true })));
});

test('ENG-002.1 ENG-002.3 — análise não destrutiva separa falha, candidatos e exceções exatas', async () => {
  await writeFile(
    path('README.md'),
    '# Hello\n[valid](#hello)\n[query](./README.md?plain=1#hello)\n[invalid](./inexistente.md)\n',
  );
  await mkdir(path('apps/web'), { recursive: true });
  await mkdir(path('apps/api'), { recursive: true });
  await writeFile(path('apps/web/a.ts'), "import '../../apps/api/b.js';\n// TODO tratar depois\n");
  await writeFile(path('apps/api/b.ts'), "import '../web/a.js';\n");
  await writeFile(path(output), generated);
  git('add', '.');
  git('add', '-f', output);
  const bad = await inspectTree(root);
  expect(bad.filter(({ kind }) => kind === 'broken-link')).toHaveLength(1);
  expect(bad).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ kind: 'tracked-generated', level: 'violation', file: output }),
      expect.objectContaining({ kind: 'broken-link', level: 'violation', file: 'README.md' }),
      expect.objectContaining({ kind: 'app-boundary', level: 'violation', file: 'apps/web/a.ts' }),
      expect.objectContaining({ kind: 'cycle', level: 'candidate' }),
      expect.objectContaining({ kind: 'debt-marker', level: 'candidate', file: 'apps/web/a.ts' }),
    ]),
  );
  expect(classifyAudit(bad, [], []).status).toBe('violation');
  expect(classifyAudit([], ['knip'], []).status).toBe('tool-error');
  const candidate = bad.find(({ kind }) => kind === 'debt-marker');
  const exception = { ...candidate, reason: 'dívida de fixture', review: 'na revisão' };
  expect(classifyAudit([candidate], [], [exception]).findings[0]).toMatchObject({
    level: 'exception',
  });
  expect(classifyAudit([candidate], [], []).status).toBe('ok');
  expect(await readFile(path(output), 'utf8')).toBe(generated);
});

test('ENG-002.2 — simula e remove apenas arquivo regenerável conhecido', async () => {
  await writeFile(path(output), generated);
  await writeFile(path('test-results/desconhecido.json'), 'preservar');
  await writeFile(path('artifacts/trace.zip'), 'preservar evidência');
  expect(await cleanGenerated(root, [output])).toEqual([{ path: output, action: 'would-remove' }]);
  expect(await readFile(path(output), 'utf8')).toBe(generated);
  expect(await cleanGenerated(root, [output], true)).toEqual([{ path: output, action: 'removed' }]);
  await expect(readFile(path(output))).rejects.toMatchObject({ code: 'ENOENT' });
  expect(await readFile(path('test-results/desconhecido.json'), 'utf8')).toBe('preservar');
  expect(await readFile(path('artifacts/trace.zip'), 'utf8')).toBe('preservar evidência');
});

test('ENG-002.2 — recusa fora da raiz, rastreados, evidências, identidade desconhecida e symlinks', async () => {
  await writeFile(path(output), generated);
  await writeFile(join(external, 'coverage-summary.json'), '{}');
  await symlink(external, path('coverage'));
  for (const target of [
    join(external, 'coverage-summary.json'),
    '../out',
    'artifacts/s01-cv/a.png',
    'test-results/desconhecido.json',
    'coverage/coverage-summary.json',
  ]) {
    await expect(cleanGenerated(root, [output, target], true)).rejects.toThrow();
    expect(await readFile(path(output), 'utf8')).toBe(generated);
  }
  await writeFile(path('test-results/repo-audit.json'), '{}');
  await expect(cleanGenerated(root, [output], true)).rejects.toThrow('assinatura');
  await writeFile(path(output), generated);
  git('add', '-f', output);
  await expect(cleanGenerated(root, [output], true)).rejects.toThrow('rastreado');
  expect(await readFile(join(external, 'coverage-summary.json'), 'utf8')).toBe('{}');
});
