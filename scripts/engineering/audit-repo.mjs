import { spawnSync } from 'node:child_process';
import { lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { checkRoot, files } from './git.mjs';

const sourcePattern = /\.[cm]?[jt]sx?$/;
const forbidden =
  /(?:^|\/)(?:node_modules|dist|build|coverage|artifacts|test-results|playwright-report|\.tmp|\.codex|logs)(?:\/|$)|(?:\.log|\.bak|~)$|(?:^|\/)\.env(?:\.|$)/;
const environmentExample = /(?:^|\/)\.env(?:\.[a-z]+)*\.example$/;
const app = (path) => /^apps\/(api|web)\//.exec(path)?.[1];
const finding = (level, kind, file, detail) => ({ level, kind, file, detail });

function findDebt(file, contents) {
  const marker = /(?:\/\/|\/\*|<!--|^\s*\*)\s*(TODO|FIXME|HACK)\b/m;
  const found = [];
  if (file.endsWith('.md')) {
    for (const [index, line] of stripCode(contents).split('\n').entries()) {
      const match = marker.exec(line);
      if (match)
        found.push(finding('candidate', 'debt-marker', file, `${match[1]} na linha ${index + 1}`));
    }
    return found;
  }
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.JSX, contents);
  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    if (
      token !== ts.SyntaxKind.SingleLineCommentTrivia &&
      token !== ts.SyntaxKind.MultiLineCommentTrivia
    )
      continue;
    const match = marker.exec(scanner.getTokenText());
    if (!match) continue;
    const line = contents.slice(0, scanner.getTokenStart() + match.index).split('\n').length;
    found.push(finding('candidate', 'debt-marker', file, `${match[1]} na linha ${line}`));
  }
  return found;
}

function headings(markdown) {
  const used = new Map();
  for (const [, title] of markdown.matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
    const base = title
      .toLowerCase()
      .replace(/[^\p{L}\p{N} _-]/gu, '')
      .replaceAll(' ', '-');
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
  }
  return used;
}

function hasAnchor(markdown, anchor) {
  const slugs = headings(markdown);
  if (slugs.has(anchor)) return true;
  const duplicate = /^(.*)-(\d+)$/.exec(anchor);
  return Boolean(duplicate && Number(duplicate[2]) < (slugs.get(duplicate[1]) ?? 0));
}

function stripCode(markdown) {
  return markdown.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[^\S\n]*$/gm, '');
}

async function inspectLinks(root, file, source) {
  const contents = stripCode(source);
  const inline = [...contents.matchAll(/\]\(<?([^\s)>]+)>?(?:\s+["'][^\n]*?["'])?\)/g)];
  const definitions = [...contents.matchAll(/^ {0,3}\[[^\]\n]+\]:\s*<?([^\s>]+)>?/gm)];
  const found = [];
  for (const [, raw] of [...inline, ...definitions]) {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(raw)) continue;
    const [pathAndQuery, encodedAnchor] = raw.split('#', 2);
    const location = pathAndQuery.split('?', 1)[0];
    try {
      const target = location
        ? resolve(root, dirname(file), decodeURIComponent(location))
        : join(root, file);
      const resolved = await realpath(target);
      if (resolved !== root && !resolved.startsWith(root + '/')) {
        throw new Error('Referência fora da árvore.');
      }
      const badAnchor =
        encodedAnchor &&
        resolved.endsWith('.md') &&
        !hasAnchor(stripCode(await readFile(resolved, 'utf8')), decodeURIComponent(encodedAnchor));
      if (badAnchor) throw new Error('Âncora inválida.');
    } catch {
      found.push(finding('violation', 'broken-link', file, raw.split('?')[0]));
    }
  }
  return found;
}

function describeCycles(graph) {
  const active = new Set();
  const complete = new Set();
  const path = [];
  const found = [];
  function visit(file) {
    if (complete.has(file)) return;
    if (active.has(file)) {
      found.push(
        finding('candidate', 'cycle', file, [...path.slice(path.indexOf(file)), file].join(' → ')),
      );
      return;
    }
    path.push(file);
    active.add(file);
    for (const dependency of graph.get(file) ?? []) visit(dependency);
    active.delete(file);
    path.pop();
    complete.add(file);
  }
  for (const file of graph.keys()) visit(file);
  return found;
}

export async function inspectTree(root) {
  const tracked = files(root, '--cached');
  const entries = [
    ...new Set([...tracked, ...files(root, '--others', '--exclude-standard')]),
  ].sort();
  const findings = tracked
    .filter((file) => forbidden.test(file) && !environmentExample.test(file))
    .map((file) =>
      finding(
        'violation',
        'tracked-generated',
        file,
        'Saída gerada ou caminho protegido no índice.',
      ),
    );
  const graph = new Map();
  const workspace = new Set(
    entries.filter((file) => !forbidden.test(file) && sourcePattern.test(file)),
  );
  const options = { moduleResolution: ts.ModuleResolutionKind.Bundler, allowJs: true };
  for (const file of entries) {
    if (forbidden.test(file) || !(file.endsWith('.md') || sourcePattern.test(file))) continue;
    const absolute = join(root, file);
    const state = await lstat(absolute).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (!state?.isFile() || !(await realpath(absolute)).startsWith(root + '/')) continue;
    const contents = await readFile(absolute, 'utf8');
    if (file.endsWith('.md')) findings.push(...(await inspectLinks(root, file, contents)));
    findings.push(...findDebt(file, contents));
    if (!workspace.has(file)) continue;
    const dependencies = [];
    for (const imported of ts.preProcessFile(contents, true, true).importedFiles) {
      const packageApp = /^@concentus\/(api|web)(?:\/|$)/.exec(imported.fileName)?.[1];
      const { resolvedModule } = ts.resolveModuleName(
        imported.fileName.split('?')[0],
        absolute,
        options,
        ts.sys,
      );
      const target = resolvedModule
        ? relative(root, resolvedModule.resolvedFileName)
        : relative(root, resolve(dirname(absolute), imported.fileName.split('?')[0]));
      const targetApp = app(target) ?? packageApp;
      if (app(file) && targetApp && app(file) !== targetApp) {
        findings.push(
          finding('violation', 'app-boundary', file, packageApp ? imported.fileName : target),
        );
      }
      if (workspace.has(target)) dependencies.push(target);
    }
    graph.set(file, [...new Set(dependencies)].sort());
  }
  return [...findings, ...describeCycles(graph)];
}

export function classifyAudit(findings, toolErrors, exceptions) {
  for (const entry of exceptions) {
    if (
      entry.level !== 'candidate' ||
      !entry.kind ||
      !entry.file ||
      !entry.detail ||
      !entry.reason ||
      !entry.review
    ) {
      throw new Error(
        'Cada exceção precisa identificar um candidato exato, motivo e condição de revisão.',
      );
    }
  }
  const items = findings.map((item) => {
    const exception =
      item.level === 'candidate' &&
      exceptions.find(
        (entry) =>
          entry.kind === item.kind && entry.file === item.file && entry.detail === item.detail,
      );
    return exception
      ? { ...item, level: 'exception', reason: exception.reason, review: exception.review }
      : item;
  });
  const rank = (entry) => [entry.level, entry.kind, entry.file, entry.detail].join('\0');
  items.sort((first, second) => rank(first).localeCompare(rank(second), 'en'));
  return {
    format: 'concentus-repository-audit/v1',
    status: toolErrors.length
      ? 'tool-error'
      : items.some(({ level }) => level === 'violation')
        ? 'violation'
        : 'ok',
    toolErrors,
    findings: items,
  };
}

async function audit(root, output) {
  const findings = [];
  const errors = [];
  const scratch = await mkdtemp(join(tmpdir(), 'concentus-audit-'));
  try {
    try {
      await checkRoot(root);
      findings.push(...(await inspectTree(root)));
    } catch {
      errors.push('git-typescript-markdown');
    }
    try {
      const knip = spawnSync(
        join(root, 'node_modules/.bin/knip'),
        ['--config', 'engineering/knip.json', '--reporter', 'json', '--no-exit-code'],
        { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
      );
      if (knip.status !== 0) throw new Error();
      const report = JSON.parse(knip.stdout);
      if (!Array.isArray(report.issues)) throw new Error();
      for (const entry of report.issues) {
        for (const [kind, occurrences] of Object.entries(entry)) {
          if (!Array.isArray(occurrences)) continue;
          for (const item of occurrences) {
            const symbol = typeof item === 'string' ? item : item.name;
            if (symbol) findings.push(finding('candidate', `knip-${kind}`, entry.file, symbol));
          }
        }
      }
      for (const file of report.files ?? [])
        findings.push(
          finding('candidate', 'knip-files', file, 'Arquivo possivelmente sem entrada.'),
        );
    } catch {
      errors.push('knip');
    }
    try {
      const duplicates = spawnSync(
        join(root, 'node_modules/.bin/jscpd'),
        [
          'apps',
          'scripts',
          'engineering',
          'tests',
          '--reporters',
          'json',
          '--output',
          scratch,
          '--silent',
          '--absolute',
          '--ignore',
          '**/node_modules/**,**/dist/**,**/__snapshots__/**',
          '--pattern',
          '**/*.{ts,tsx,mts,mjs}',
          '--min-lines',
          '8',
          '--min-tokens',
          '70',
        ],
        { cwd: root, encoding: 'utf8' },
      );
      if (duplicates.status !== 0) throw new Error();
      const report = JSON.parse(await readFile(join(scratch, 'jscpd-report.json'), 'utf8'));
      if (!Array.isArray(report.duplicates)) throw new Error();
      for (const { firstFile, secondFile } of report.duplicates) {
        findings.push(
          finding(
            'candidate',
            'duplicate',
            relative(root, firstFile.name),
            `${firstFile.startLoc.line} → ${relative(root, secondFile.name)}:${secondFile.startLoc.line}`,
          ),
        );
      }
    } catch {
      errors.push('jscpd');
    }
    const exceptions = JSON.parse(
      await readFile(join(root, 'engineering/audit-exceptions.json'), 'utf8'),
    );
    const report = classifyAudit(findings, errors, exceptions);
    const destination = resolve(output);
    if (files(root, '--cached', '--', relative(root, destination)).length) {
      throw new Error('O relatório não pode sobrescrever arquivo rastreado.');
    }
    await mkdir(dirname(destination), { recursive: true });
    if ((await realpath(dirname(destination))) !== dirname(destination)) {
      throw new Error('Diretório do relatório deve ser físico.');
    }
    const existing = await lstat(destination).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (existing) {
      if (!existing.isFile() || existing.nlink !== 1)
        throw new Error('Destino de relatório inseguro.');
      const previous = JSON.parse(await readFile(destination, 'utf8'));
      if (previous.format !== report.format)
        throw new Error('Destino contém arquivo desconhecido.');
    }
    const staging = await mkdtemp(join(dirname(destination), '.audit-'));
    try {
      const staged = join(staging, 'report.json');
      await writeFile(staged, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
      await rename(staged, destination);
    } finally {
      await rm(staging, { recursive: true });
    }
    return report;
  } finally {
    await rm(scratch, { recursive: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const safeOutput = /^test-results\/engineering-[A-Za-z0-9]{6}\/repo-audit\.json$/;
    if (args.length && (args.length !== 1 || !safeOutput.test(args[0]))) {
      throw new Error('Destino de auditoria inválido.');
    }
    const output = args[0] ?? 'test-results/repo-audit.json';
    const report = await audit(process.cwd(), output);
    console.log(
      `Auditoria estrutural: ${report.status}; ${report.findings.length} registros em ${output}.`,
    );
    process.exitCode = { ok: 0, violation: 1, 'tool-error': 2 }[report.status];
  } catch {
    console.error('Falha ao executar a auditoria estrutural.');
    process.exitCode = 2;
  }
}
