import { constants } from 'node:fs';
import { link, lstat, mkdtemp, open, realpath, rename, rmdir, unlink } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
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

const identity = (state) => `${state.dev}:${state.ino}:${state.size}:${state.mtimeMs}`;

async function inspectFile(file, target, known) {
  const state = await lstat(file);
  if (!state.isFile() || state.nlink !== 1) throw new Error(`Arquivo inseguro: ${target}`);
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const opened = await handle.stat();
    if (!opened.isFile() || opened.nlink !== 1 || identity(state) !== identity(opened)) {
      throw new Error(`Arquivo alterado durante a conferência: ${target}`);
    }
    let valid = false;
    try {
      valid = known(JSON.parse(await handle.readFile('utf8')));
    } catch {
      // O conteúdo local não é exibido.
    }
    if (!valid) throw new Error(`Arquivo com assinatura desconhecida: ${target}`);
    return identity(opened);
  } finally {
    await handle.close();
  }
}

async function inGeneratedDirectory(root, target, callback) {
  const parent = dirname(join(root, target));
  const handle = await open(
    parent,
    constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW,
  );
  try {
    const anchor = `/proc/self/fd/${handle.fd}`;
    const assertParent = async () => {
      if ((await realpath(anchor)) !== parent) throw new Error(`Diretório movido: ${target}`);
    };
    await assertParent();
    return await callback(anchor, assertParent);
  } finally {
    await handle.close();
  }
}

async function checkedFile(root, target, known) {
  try {
    return await inGeneratedDirectory(root, target, (anchor) =>
      inspectFile(join(anchor, basename(target)), target, known),
    );
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function removeCheckedFile(root, target, known, expected) {
  await inGeneratedDirectory(root, target, async (anchor, assertParent) => {
    const file = join(anchor, basename(target));
    if (
      (await inspectFile(file, target, known)) !== expected ||
      files(root, '--cached', '--', target).length
    ) {
      throw new Error(`O checkout mudou durante a conferência: ${target}`);
    }
    const temporary = await mkdtemp(join(anchor, '.clean-generated-'));
    const retained = join(temporary, 'output');
    let moved = false;
    try {
      await rename(file, retained);
      moved = true;
      await assertParent();
      const staged = await lstat(retained);
      if (
        !staged.isFile() ||
        staged.nlink !== 1 ||
        identity(staged) !== expected ||
        files(root, '--cached', '--', target).length
      ) {
        throw new Error(`Arquivo substituído durante a limpeza: ${target}`);
      }
      await unlink(retained);
      moved = false;
    } catch (error) {
      if (moved) {
        try {
          // Restaurar sem sobrescrever uma entrada criada simultaneamente.
          await link(retained, file);
          await unlink(retained);
          moved = false;
        } catch {
          throw new Error(
            `Arquivo preservado em ${await realpath(temporary)}/output após mudança concorrente.`,
          );
        }
      }
      throw error;
    } finally {
      if (!moved) await rmdir(temporary);
    }
  });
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
      await removeCheckedFile(root, target, known, checked);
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
