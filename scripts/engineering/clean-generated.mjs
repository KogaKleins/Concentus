import { constants } from 'node:fs';
import { lstat, open, unlink } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkRoot, files, git } from './git.mjs';

const checks = new Map([
  [
    'test-results/repo-audit.json',
    (report) =>
      report?.format === 'concentus-repository-audit/v1' && Array.isArray(report.findings),
  ],
  [
    'coverage/coverage-summary.json',
    (report) =>
      ['lines', 'branches', 'functions', 'statements'].every(
        (metric) =>
          Number.isFinite(report?.total?.[metric]?.total) &&
          Number.isFinite(report.total[metric].covered),
      ),
  ],
]);

async function checkedFile(root, target, known) {
  const targetPath = join(root, target);
  try {
    const parent = await lstat(dirname(targetPath));
    if (!parent.isDirectory() || parent.isSymbolicLink())
      throw new Error(`Diretório inseguro: ${target}`);
    const state = await lstat(targetPath);
    if (!state.isFile() || state.nlink !== 1) throw new Error(`Arquivo inseguro: ${target}`);
    const handle = await open(targetPath, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const opened = await handle.stat();
      if (state.dev !== opened.dev || state.ino !== opened.ino || opened.nlink !== 1) {
        throw new Error(`Arquivo alterado durante a conferência: ${target}`);
      }
      let valid = false;
      try {
        valid = known(JSON.parse(await handle.readFile('utf8')));
      } catch {
        // O conteúdo local não é exibido.
      }
      if (!valid) throw new Error(`Arquivo com assinatura desconhecida: ${target}`);
      return {
        targetPath,
        identity: `${opened.dev}:${opened.ino}:${opened.size}:${opened.mtimeMs}`,
      };
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export async function cleanGenerated(root, targets, apply = false) {
  await checkRoot(root);
  if (!targets.length)
    throw new Error(`Informe caminhos explícitos: ${[...checks.keys()].join(', ')}.`);
  const plan = [];
  for (const target of new Set(targets)) {
    const known = checks.get(target);
    if (!known) throw new Error('Caminho fora da lista de saídas regeneráveis.');
    if (files(root, '--cached', '--', target).length)
      throw new Error(`Arquivo rastreado: ${target}`);
    git(root, 'check-ignore', '--quiet', '--', target);
    const checked = await checkedFile(root, target, known);
    plan.push({ target, known, checked });
  }

  const results = [];
  for (const { target, known, checked } of plan) {
    let action = checked ? 'would-remove' : 'absent';
    if (checked && apply) {
      const latest = await checkedFile(root, target, known);
      if (latest?.identity !== checked.identity || files(root, '--cached', '--', target).length) {
        throw new Error(`O checkout mudou durante a conferência: ${target}`);
      }
      await unlink(latest.targetPath);
      action = 'removed';
    }
    results.push({ path: target, action });
  }
  return results;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , ...args] = process.argv;
  try {
    const apply = args[0] === '--apply';
    const result = await cleanGenerated(process.cwd(), apply ? args.slice(1) : args, apply);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
