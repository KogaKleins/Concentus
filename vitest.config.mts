import { defineConfig, defineProject } from 'vitest/config';

const include = {
  unit: ['apps/web/src/**/*.test.mjs', 'apps/api/test/**/*.test.ts', 'tests/unit/**/*.test.mjs'],
  component: ['apps/web/src/**/*.component.tsx'],
  integration: ['apps/api/test/**/*.integration.ts'],
  smoke: ['scripts/smoke.mjs'],
};

export default defineConfig({
  test: {
    maxWorkers: 2,
    allowOnly: false,
    coverage: {
      provider: 'v8',
      include: ['apps/{api,web}/src/**/*.{ts,tsx}', 'scripts/engineering/*.mjs'],
      reporter: ['text-summary', 'html', 'json', 'json-summary'],
    },
    projects: [
      defineProject({ test: { name: 'unit', include: include.unit } }),
      defineProject({
        oxc: { jsx: { runtime: 'automatic' } },
        test: { name: 'component', environment: 'jsdom', include: include.component },
      }),
      defineProject({
        test: {
          name: 'integration',
          include: include.integration,
          hookTimeout: 120_000,
          testTimeout: 60_000,
        },
      }),
      defineProject({ test: { name: 'smoke', include: include.smoke, hookTimeout: 20_000 } }),
    ],
  },
});
