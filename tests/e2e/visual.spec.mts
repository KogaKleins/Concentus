import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';

const candidates = process.env.CONCENTUS_VISUAL_CANDIDATES;
if (candidates && process.env.CI)
  throw new Error('Captura de candidatas é exclusiva da revisão local.');
const candidateDirectory = candidates ? resolve(candidates) : null;
if (candidateDirectory && dirname(candidateDirectory) !== resolve('artifacts/s02')) {
  throw new Error('Use um diretório novo dentro de artifacts/s02 para as candidatas.');
}

test.beforeAll(async () => {
  if (candidateDirectory) {
    await mkdir(candidateDirectory, { recursive: true });
    if ((await realpath(candidateDirectory)) !== candidateDirectory) {
      throw new Error('O diretório de candidatas precisa ser físico.');
    }
  }
});

test.beforeEach(() => {
  if (test.info().config.updateSnapshots !== 'none') {
    throw new Error('Atualização automática de snapshots bloqueada. Gere candidatas para revisão.');
  }
});

const viewports = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

for (const viewport of viewports) {
  for (const mode of ['light', 'dark'] as const) {
    for (const palette of ['concentus', 'alto', 'ossa']) {
      test(`ENG-001.8 — Lab e acervo: ${viewport.width}, ${mode}, ${palette}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.emulateMedia({ colorScheme: mode });
        await page.clock.setFixedTime(new Date('2026-01-01T12:00:00Z'));
        for (const view of [
          { path: '/design-lab', name: 'lab', paletteLabel: 'Paleta' },
          { path: '/demo/acervo', name: 'acervo', paletteLabel: 'Paleta de demonstração' },
        ]) {
          await page.goto(view.path);
          const preset = page.getByRole('combobox', { name: view.paletteLabel, exact: true });
          await preset.selectOption(palette);
          await expect(preset).toHaveValue(palette);
          await expect(page.locator('html')).toHaveAttribute('data-mode', mode);
          await expect(page.locator(`[data-palette="${palette}"]`).first()).toBeVisible();
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toEqual(
            viewport.width,
          );

          const file = `${view.name}-${viewport.width}-${mode}-${palette}.png`;
          if (candidateDirectory) {
            const capture = await page.screenshot({ animations: 'disabled', caret: 'hide' });
            await writeFile(join(candidateDirectory, file), capture, { flag: 'wx' });
          } else {
            await expect.soft(page).toHaveScreenshot(file, {
              animations: 'disabled',
              caret: 'hide',
              maxDiffPixels: 0,
            });
          }
        }
      });
    }
  }
}
