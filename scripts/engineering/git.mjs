import { execFileSync } from 'node:child_process';
import { realpath } from 'node:fs/promises';

export function git(root, ...args) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

export async function checkRoot(root) {
  if (
    (await realpath(root)) !== root ||
    git(root, 'rev-parse', '--show-toplevel').trimEnd() !== root
  ) {
    throw new Error('Execute na raiz física do checkout.');
  }
}

export function files(root, ...options) {
  return git(root, 'ls-files', '-z', ...options)
    .split('\0')
    .filter(Boolean);
}
