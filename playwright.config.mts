import { defineConfig } from '@playwright/test';

const browserDatabase = process.env.CONCENTUS_E2E_DATABASE_URL;
const identityEnvironment = browserDatabase
  ? {
      DATABASE_URL: browserDatabase,
      CONCENTUS_LOCAL_IDENTITY: '1',
      CONCENTUS_ORIGIN: 'http://127.0.0.1:5173',
      CONCENTUS_IDENTITY_SECRET: '2'.repeat(64),
      CONCENTUS_TOTP_KEY: '3'.repeat(64),
    }
  : {};

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: 'test-results/playwright',
  snapshotPathTemplate: '{testDir}/__snapshots__/{testFilePath}/{arg}{ext}',
  updateSnapshots: 'none',
  forbidOnly: true,
  workers: 2,
  use: {
    browserName: 'chromium',
    baseURL: 'http://127.0.0.1:5173',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'pnpm --filter @concentus/web dev',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
    },
    {
      command: 'pnpm --filter @concentus/web preview',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
    },
    {
      command: 'pnpm --filter @concentus/api start',
      url: 'http://127.0.0.1:3000/api/health',
      reuseExistingServer: false,
      env: identityEnvironment,
    },
  ],
});
