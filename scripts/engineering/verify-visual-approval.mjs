import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { git } from './git.mjs';

const manifestPath = 'engineering/visual-snapshots.sha256';
const snapshotDirectory = 'tests/e2e/__snapshots__/visual.spec.mts';

export async function verifyVisualApproval(root) {
  const records = JSON.parse(
    await readFile(join(root, 'engineering/manual-evidence.json'), 'utf8'),
  );
  const approvals = records.filter(({ id }) => id === 'ENG-001.9');
  if (approvals.length !== 1 || !/^[a-f0-9]{40}$/.test(approvals[0].commit)) {
    throw new Error('O aceite visual deve apontar para um único commit aprovado.');
  }
  const { commit } = approvals[0];
  git(root, 'merge-base', '--is-ancestor', commit, 'HEAD');
  const approved = git(root, 'show', `${commit}:${manifestPath}`);
  if ((await readFile(join(root, manifestPath), 'utf8')) !== approved) {
    throw new Error('O manifesto visual diverge do commit aprovado.');
  }
  const hashes = new Map();
  for (const entry of approved.trimEnd().split('\n')) {
    const match =
      /^([a-f0-9]{64}) {2}tests\/e2e\/__snapshots__\/visual\.spec\.mts\/([a-z0-9-]+\.png)$/.exec(
        entry,
      );
    if (!match || hashes.has(match[2])) throw new Error('Entrada visual inválida ou duplicada.');
    hashes.set(match[2], match[1]);
  }
  const snapshots = await readdir(join(root, snapshotDirectory), { withFileTypes: true });
  if (hashes.size !== snapshots.length || !snapshots.length) {
    throw new Error('A lista de snapshots diverge do manifesto aprovado.');
  }
  for (const snapshot of snapshots) {
    if (!snapshot.isFile() || !hashes.has(snapshot.name)) {
      throw new Error(`Snapshot fora do manifesto: ${snapshot.name}`);
    }
    const bytes = await readFile(join(root, snapshotDirectory, snapshot.name));
    if (createHash('sha256').update(bytes).digest('hex') !== hashes.get(snapshot.name)) {
      throw new Error(`Snapshot diverge do hash aprovado: ${snapshot.name}`);
    }
  }
  return hashes.size;
}
