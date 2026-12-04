import { acceptance } from '../acceptance.mjs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { cleanGenerated } from '../../scripts/engineering/clean-generated.mjs';
import { git } from '../../scripts/engineering/git.mjs';

const cleanup = acceptance.cleanup.titles;

vi.mock('node:fs/promises', async (load) => {
  const actual = await load();
  return { ...actual, rename: vi.fn(actual.rename) };
});

test(cleanup.trocaConcorrente, async () => {
  const root = await mkdtemp(join(tmpdir(), 'concentus-clean-race-'));
  const target = 'test-results/repo-audit.json';
  const original = join(root, target);
  const saved = join(root, 'test-results/saved.json');
  try {
    git(root, 'init', '--quiet');
    await writeFile(join(root, '.gitignore'), 'test-results/\n');
    await mkdir(join(root, 'test-results'));
    await writeFile(original, '{"format":"concentus-repository-audit/v1","findings":[]}');
    const actual = await vi.importActual('node:fs/promises');
    vi.mocked(rename).mockImplementationOnce(async (source, destination) => {
      await actual.rename(original, saved);
      await writeFile(original, 'entrada de outro processo');
      return actual.rename(source, destination);
    });
    await expect(cleanGenerated(root, [target], true)).rejects.toThrow('Arquivo substituído');
    expect(await readFile(original, 'utf8')).toBe('entrada de outro processo');
    expect(await readFile(saved, 'utf8')).toContain('concentus-repository-audit/v1');
  } finally {
    await rm(root, { recursive: true });
  }
});
