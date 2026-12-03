import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { afterAll, beforeAll, test } from 'vitest';
import { fileURLToPath } from 'node:url';

const api = new URL('http://127.0.0.1:3000');
const web = new URL('http://127.0.0.1:4173');
const processes = [];
const get = (url) => fetch(url, { signal: AbortSignal.timeout(2000) });

async function start(url, cwd, args) {
  let occupied = false;
  try {
    await get(url);
    occupied = true;
  } catch {
    /* A connection refusal is expected on a free port. */
  }
  assert.equal(
    occupied,
    false,
    `Encerre o processo de desenvolvimento em ${url.host} antes do smoke.`,
  );

  const child = spawn(process.execPath, args, { cwd: fileURLToPath(cwd), stdio: 'inherit' });
  processes.push(child);
  const deadline = Date.now() + 10_000;
  do {
    if (child.exitCode !== null)
      throw new Error(`Processo em ${url.host} encerrou com código ${child.exitCode}.`);
    try {
      const response = await get(url);
      await response.body?.cancel();
      return;
    } catch {
      await delay(150);
    }
  } while (Date.now() < deadline);
  throw new Error(`Tempo de inicialização excedido em ${url.host}.`);
}

beforeAll(async () => {
  await start(new URL('/api/health', api), new URL('../apps/api/', import.meta.url), [
    'dist/main.js',
  ]);
  await start(web, new URL('../apps/web/', import.meta.url), [
    'node_modules/vite/bin/vite.js',
    'preview',
  ]);
});

afterAll(() => {
  for (const child of processes) child.kill('SIGTERM');
});

test('FND-001.4 — health da API e da mesma origem, rota desconhecida retorna 404', async () => {
  for (const origin of [api, web]) {
    const response = await get(new URL('/api/health', origin));
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
    assert.deepEqual(await response.json(), { status: 'ok' });
  }
  const missing = await get(new URL('/api/indisponivel', api));
  assert.equal(missing.status, 404);
});

test('FND-001.5 — preview serve o documento SPA nas rotas diretas', async () => {
  for (const path of ['/', '/demo', '/demo/acervo', '/demo/obra/AU-001', '/indisponivel']) {
    const response = await get(new URL(path, web));
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);
    assert.match(await response.text(), /id="root"/);
  }
});
