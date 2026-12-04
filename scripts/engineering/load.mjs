import { createServer } from 'node:net';
import { cpus, arch, platform, release } from 'node:os';
import { mkdir, mkdtemp, realpath, writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { once } from 'node:events';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProfiles } from '../../engineering/load-profiles.mjs';

export function measureSummary(samples) {
  if (!samples.length) throw new Error('Nenhuma amostra foi registrada.');
  const sorted = [...samples].sort((first, second) => first - second);
  const percentile = (fraction) => sorted[Math.ceil(sorted.length * fraction) - 1];
  return {
    min: sorted[0],
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
    max: sorted.at(-1),
  };
}

export async function runLoad(request, { concurrency, durationMs }) {
  const samples = [];
  let errors = 0;
  const start = performance.now();
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (performance.now() - start < durationMs) {
        const requestStart = performance.now();
        try {
          await request();
          samples.push(performance.now() - requestStart);
        } catch {
          errors++;
        }
      }
    }),
  );
  const elapsedMs = performance.now() - start;
  return {
    requests: samples.length + errors,
    errors,
    elapsedMs,
    throughputPerSec: (samples.length / elapsedMs) * 1000,
    latencyMs: samples.length ? measureSummary(samples) : null,
  };
}

async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
  const body = await response.text();
  if (!response.ok || body !== '{"status":"ok"}') throw new Error('Health inválido.');
}

async function requireFreePort() {
  const server = createServer();
  server.listen(3000, '127.0.0.1');
  await once(server, 'listening');
  await new Promise((finish) => server.close(finish));
}

async function loadDirectory(directory) {
  if (!directory) {
    await mkdir('test-results', { recursive: true });
    directory = await mkdtemp('test-results/engineering-');
  }
  if (!/^test-results\/engineering-[A-Za-z0-9]{6}$/.test(directory)) {
    throw new Error('Diretório de execução de carga inválido.');
  }
  if ((await realpath(directory)) !== resolve(directory)) {
    throw new Error('O diretório de execução de carga precisa ser físico.');
  }
  return directory;
}

async function main(directory) {
  const output = join(await loadDirectory(directory), 'load.json');
  const options = { concurrency: 4, durationMs: 2500 };
  const warmupMs = 500;
  const url = 'http://127.0.0.1:3000/api/health';
  await requireFreePort();
  const api = spawn(process.execPath, ['apps/api/dist/main.js'], { stdio: 'ignore' });
  try {
    let serving = false;
    for (let attempt = 0; attempt < 40 && api.exitCode === null; attempt++) {
      try {
        await get(url);
        serving = true;
        break;
      } catch {
        await sleep(125);
      }
    }
    if (!serving) throw new Error('API do build indisponível.');
    const warmup = await runLoad(() => get(url), { ...options, durationMs: warmupMs });
    const measured = await runLoad(() => get(url), options);
    const report = {
      target: 'GET /api/health',
      dataset: 'resposta sintética fixa, sem persistência',
      profilesForDomainSessions: loadProfiles,
      environment: {
        node: process.version,
        platform: platform(),
        release: release(),
        arch: arch(),
        cpus: cpus().length,
      },
      configuration: { ...options, warmupMs },
      warmup,
      measured,
    };
    await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    console.log(`Relatório de carga: ${output}`);
    console.log(JSON.stringify(measured));
    if (warmup.errors || measured.errors || !measured.requests) process.exitCode = 1;
  } finally {
    if (api.exitCode === null && api.signalCode === null) {
      const exited = once(api, 'exit');
      api.kill('SIGTERM');
      await exited;
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv[2]).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
