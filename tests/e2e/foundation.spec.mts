import { readdir, readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('ENG-001.7 — navegação, histórico e health pelo proxy do preview', async ({
  page,
  request,
}) => {
  const preview = 'http://127.0.0.1:4173';
  const health = await request.get(`${preview}/api/health`);
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });

  await page.goto(preview);
  await page.getByRole('link', { name: 'Explorar protótipos' }).click();
  await page.getByRole('link', { name: 'Acervo' }).click();
  await expect(page.getByRole('heading', { name: 'Acervo' })).toBeVisible();
  await expect(page.locator('main')).toBeFocused();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Meu repertório' })).toBeVisible();
});

test('ENG-001.7 VIS-005.2 — Lab funciona em desenvolvimento e fica fora do build', async ({
  page,
}) => {
  await page.goto('/design-lab');
  const chapters = page.getByRole('navigation', { name: 'Capítulos do Design System' });
  await expect(chapters.getByRole('button')).toHaveCount(10);
  const accessibility = chapters.getByRole('button', { name: 'Acessibilidade' });
  await accessibility.focus();
  await page.keyboard.press('Enter');
  const first = page.getByRole('tab', { name: 'Primeira' });
  const second = page.getByRole('tab', { name: 'Segunda' });
  await first.focus();
  await expect(first).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute('aria-selected', 'true');
  expect(await second.evaluate((tab) => tab.matches(':focus-visible'))).toBe(true);
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();

  await page.goto('http://127.0.0.1:4173/design-lab');
  await expect(page.getByRole('heading', { name: 'Página indisponível' })).toBeVisible();
  await expect(chapters).toHaveCount(0);
  const assets = new URL('../../apps/web/dist/assets/', import.meta.url);
  const emittedJavaScript = (await readdir(assets)).filter((name) => name.endsWith('.js'));
  expect(emittedJavaScript.length).toBeGreaterThan(0);
  for (const name of emittedJavaScript) {
    const source = await readFile(new URL(name, assets), 'utf8');
    expect(source).not.toContain('Capítulos do Design System');
    expect(source).not.toContain('Identidade em harmonia');
  }
});
