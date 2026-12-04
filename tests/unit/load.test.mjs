import { acceptance } from '../acceptance.mjs';
import { expect, test } from 'vitest';
import { setTimeout as delay } from 'node:timers/promises';
import { measureSummary, runLoad } from '../../scripts/engineering/load.mjs';

const load = acceptance.load.titles;

test(load.quantis, async () => {
  expect(measureSummary([4, 1, 2, 3])).toEqual({ min: 1, p50: 2, p95: 4, p99: 4, max: 4 });
  expect(() => measureSummary([])).toThrow();
  const options = { durationMs: 20, concurrency: 2 };
  const valid = await runLoad(() => delay(5), options);
  expect(valid.requests).toBeGreaterThanOrEqual(2);
  expect(valid.errors).toBe(0);
  expect(valid.latencyMs.p95).toBeGreaterThan(0);
  const invalid = await runLoad(async () => {
    await delay(5);
    throw new Error('indisponível');
  }, options);
  expect(invalid.requests).toBe(invalid.errors);
  expect(invalid.errors).toBeGreaterThanOrEqual(2);
  expect(invalid.latencyMs).toBeNull();
});
