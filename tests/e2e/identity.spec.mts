import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { acceptance } from '../acceptance.mjs';

const titles = acceptance.identityBrowser.titles;
const password = 'Demonstração local de pauta e estante';
const email = 'musica@concentus.test';

test.use({ trace: 'off' });

async function signIn(page: Page, address = email) {
  await page.goto('/entrar');
  await page.getByRole('textbox', { name: 'E-mail' }).fill(address);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
}

test(titles.flow, async ({ page, browser }) => {
  await page.goto('/conta');
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  const address = page.getByRole('textbox', { name: 'E-mail' });
  await expect(address).toHaveAttribute('autocomplete', 'username');
  await address.fill(email);
  await page.keyboard.press('Tab');
  const credential = page.getByLabel('Senha', { exact: true });
  await expect(credential).toBeFocused();
  await expect(credential).toHaveAttribute('autocomplete', 'current-password');
  await credential.fill('Credencial sintética incorreta');
  await credential.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Confira suas credenciais');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate((text) => navigator.clipboard.writeText(text), password);
  await credential.fill('');
  await credential.press('Control+V');
  await expect(credential).toHaveValue(password);
  await page.getByRole('checkbox', { name: 'Manter conectado' }).check();
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
  await expect(page.locator('main')).toBeFocused();
  await page.getByRole('textbox', { name: 'Nome' }).fill('Música em ensaio');
  await page.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Nome atualizado' })).toBeVisible();

  await page.getByLabel('Tema da conta').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  const second = await browser.newPage({ colorScheme: 'light' });
  try {
    await signIn(second);
    await expect(second.getByRole('textbox', { name: 'Nome' })).toHaveValue('Música em ensaio');
    await expect(second.locator('html')).toHaveAttribute('data-mode', 'dark');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.getByLabel('Tema da conta').selectOption('system');
    await expect(page.getByLabel('Tema da conta')).toHaveValue('system');
    await second.reload();
    await expect(second.getByLabel('Tema da conta')).toHaveValue('system');
    await expect(second.locator('html')).toHaveAttribute('data-mode', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
    await expect(second.locator('html')).not.toHaveAttribute('data-palette', /.+/);

    await page.reload();
    const endSession = page.getByRole('button', { name: 'Encerrar sessão', exact: true });
    await expect(endSession).toHaveCount(1);
    await endSession.focus();
    await page.keyboard.press('Enter');
    const confirmation = page.getByLabel('Confirme sua senha');
    await expect(confirmation).toBeFocused();
    await confirmation.fill(password);
    await confirmation.press('Enter');
    await expect(page.getByRole('status').filter({ hasText: 'Sessão encerrada' })).toBeVisible();
    await second.reload();
    await expect(second.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  } finally {
    await second.close();
  }
  await page.getByRole('textbox', { name: 'Nome' }).fill('Música de demonstração');
  await page.getByRole('button', { name: 'Salvar perfil' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Nome atualizado' })).toBeVisible();
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  await page.goto('/conta');
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
});

test(titles.verify, async ({ page }) => {
  const outbox = process.env.CONCENTUS_E2E_OUTBOX;
  if (!outbox) throw new Error('A caixa de verificação do ambiente descartável está indisponível.');
  const files = await readdir(outbox);
  expect(files).toHaveLength(1);
  const file = files[0];
  if (!file) throw new Error('E-mail local de verificação ausente.');
  const { code, to } = JSON.parse(await readFile(join(outbox, file), 'utf8')) as {
    code: string;
    to: string;
  };
  expect(to).toBe('ensaio@concentus.test');
  await page.goto('/entrar');
  await page.getByRole('link', { name: 'Verificar e-mail' }).click();
  const input = page.getByRole('textbox', { name: 'Código de confirmação' });
  await input.fill('x'.repeat(43));
  await input.press('Enter');
  await expect(page.getByRole('alert')).toContainText('código de confirmação é inválido');
  await input.fill(code);
  await input.press('Enter');
  await expect(page.getByRole('status')).toContainText('E-mail confirmado');
  await signIn(page, to);
});

test(titles.sessionsRetry, async ({ page }) => {
  const sessionsPath = '**/api/identity/sessions';
  await page.route(sessionsPath, (route) => route.abort('internetdisconnected'));
  await signIn(page);
  const sessions = page.getByRole('region', { name: 'Sessões ativas' });
  await expect(sessions.getByRole('alert')).toContainText('Falha ao carregar sessões');
  await page.unroute(sessionsPath);
  const recovered = page.waitForResponse((response) =>
    response.url().endsWith('/api/identity/sessions'),
  );
  await sessions.getByRole('button', { name: 'Tentar de novo' }).click();
  expect((await recovered).status()).toBe(200);
  await expect(sessions.getByText('Esta sessão')).toBeVisible();
  await expect(sessions.getByRole('alert')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
});

test(titles.reloadFocus, async ({ page }) => {
  await signIn(page);
  await page.reload();
  const main = page.locator('main');
  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible();
  await expect(main).toHaveCSS('outline-style', 'none');
  await expect(main).not.toBeFocused();

  await page.keyboard.press('Tab');
  const skipLink = page.getByRole('link', { name: 'Ir ao conteúdo' });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();
  await page.keyboard.press('Tab');
  const signOut = page.getByRole('button', { name: 'Sair', exact: true });
  await expect(signOut).toBeFocused();
  await expect(signOut).toHaveCSS('outline-style', 'solid');

  for (const [path, title] of [
    ['/entrar', 'Sessão ativa'],
    ['/verificar-email', 'Verificar e-mail'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(main).toHaveCSS('outline-style', 'none');
    await expect(main).not.toBeFocused();
  }
  await page.goto('/conta');
  const name = page.getByRole('textbox', { name: 'Nome' });
  await name.focus();
  const csrf = await page.request.get('/api/identity/csrf');
  expect(csrf.status()).toBe(200);
  const { csrfToken } = (await csrf.json()) as { csrfToken: string };
  const logout = await page.request.post('/api/identity/logout', {
    headers: { Origin: new URL(page.url()).origin, 'X-CSRF-Token': csrfToken },
    data: {},
  });
  expect(logout.status()).toBe(200);
  await expect(name).toBeFocused();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  await expect(main).toBeFocused();
});

test(titles.visual, async ({ page }, testInfo) => {
  const viewports = [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ];
  const capture = async (screen: string) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveAttribute('data-mode', colorScheme);
      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        const name = `${screen}-${viewport.width}-${colorScheme}`;
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        );
        expect(overflow, name).toBe(false);
        await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
        await writeFile(
          testInfo.outputPath(`${name}.aria.yml`),
          await page.locator('main').ariaSnapshot(),
        );
      }
    }
  };
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Concentus', exact: true })).toBeVisible();
  await capture('início');
  await page.getByRole('link', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  await capture('entrar');
  await page.goto('/verificar-email');
  await expect(page.getByRole('heading', { name: 'Verificar e-mail' })).toBeVisible();
  await capture('verificar');
  await signIn(page);
  await expect(page.getByRole('heading', { name: 'Sessões ativas' })).toBeVisible();
  await expect(page.getByText('Esta sessão')).toBeVisible();
  await capture('conta');
});
