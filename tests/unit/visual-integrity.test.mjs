import { expect, test } from 'vitest';
import { verifyVisualApproval } from '../../scripts/engineering/verify-visual-approval.mjs';

test('ENG-001.9 — verify aceita os bytes das 36 referências homologadas', async () => {
  await expect(verifyVisualApproval(process.cwd())).resolves.toBe(36);
});

test('ENG-001.9 — catálogo bloqueia falta de aceite visual', async () => {
  const { catalogGate } = await import('../../scripts/engineering/catalog.mjs');
  const report = { criteria: [{ id: 'ENG-001.9', status: 'pending-review' }], issues: [] };
  expect(catalogGate(report).invalid).toEqual(report.criteria);
});

test('ENG-001.9 — recusa trocar uma imagem e seu hash sem novo aceite', async () => {
  const { createHash } = await import('node:crypto');
  const { mkdir, mkdtemp, rm, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { git } = await import('../../scripts/engineering/git.mjs');
  const root = await mkdtemp(join(tmpdir(), 'concentus-visual-integrity-'));
  try {
    const directory = 'tests/e2e/__snapshots__/visual.spec.mts';
    const image = directory + '/fixture.png';
    const manifest = 'engineering/visual-snapshots.sha256';
    const fingerprint = (bytes) =>
      createHash('sha256').update(bytes).digest('hex') + '  ' + image + '\n';
    await mkdir(join(root, directory), { recursive: true });
    await mkdir(join(root, 'engineering'));
    await writeFile(join(root, image), 'imagem aprovada');
    await writeFile(join(root, manifest), fingerprint('imagem aprovada'));
    git(root, 'init', '--quiet');
    git(root, 'add', '.');
    git(
      root,
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      'commit',
      '--quiet',
      '-m',
      'Baseline descartável',
    );
    const commit = git(root, 'rev-parse', 'HEAD').trim();
    await writeFile(
      join(root, 'engineering/manual-evidence.json'),
      JSON.stringify([{ id: 'ENG-001.9', commit }]),
    );
    await expect(verifyVisualApproval(root)).resolves.toBe(1);
    await writeFile(join(root, image), 'imagem alterada');
    await expect(verifyVisualApproval(root)).rejects.toThrow('hash aprovado');
    await writeFile(join(root, manifest), fingerprint('imagem alterada'));
    await expect(verifyVisualApproval(root)).rejects.toThrow('manifesto visual diverge');
  } finally {
    await rm(root, { recursive: true });
  }
});
