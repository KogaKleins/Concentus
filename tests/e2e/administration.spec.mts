import { createHmac } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { expect, test, type Page, type Route, type TestInfo } from '@playwright/test';

const password = 'Demonstração local de pauta e estante';
const aurora = '/organizacoes/e0abbc2b-c851-413c-9ba9-845b02600bac';
const horizonte = '/organizacoes/0a6bea39-3358-4ccc-b27b-aa94482c7408';

test.use({ trace: 'off' });

async function signIn(page: Page, email: string) {
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

async function capture(page: Page, testInfo: TestInfo, screen: string) {
  for (const mode of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: mode });
    await expect(page.locator('html')).toHaveAttribute('data-mode', mode);
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const name = `${screen}-${viewport.width}-${mode}`;
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name,
      ).toBeLessThanOrEqual(viewport.width);
      await page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
      await writeFile(
        testInfo.outputPath(`${name}.aria.yml`),
        await page.locator('main').ariaSnapshot(),
      );
    }
  }
  await page.emulateMedia({ colorScheme: 'light' });
}

test('SEC-003.6 SEC-003.7 SEC-003.8 SEC-003.9 SEC-003.10 SEC-003.11 ORG-001.7 ORG-001.8 ORG-001.9 ENG-001.18 — seleção, isolamento, persistência e aparência reais', async ({
  page,
  context,
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  await page.goto(horizonte);
  await expect(page).toHaveURL(/retorno=/);
  await signIn(page, 'gestao@concentus.test');
  await expect(page.getByRole('heading', { name: 'Orquestra Horizonte' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'alto');

  const other = await context.newPage();
  await other.goto(aurora);
  await expect(other.getByRole('heading', { name: 'Orquestra Aurora' })).toBeVisible();
  await expect(other.getByRole('heading', { name: 'Configurações institucionais' })).toHaveCount(0);
  await expect(other.locator('html')).toHaveAttribute('data-palette', 'concentus');

  const palette = page.getByLabel('Paleta institucional');
  for (const preset of ['concentus', 'ossa', 'alto'] as const) {
    await palette.selectOption(preset);
    await page.getByLabel('Monograma').fill('HZ');
    await page.getByRole('button', { name: 'Salvar configurações' }).click();
    await expect(page.getByText('Configurações salvas.')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-palette', preset);
    await page.reload();
    await expect(palette).toHaveValue(preset);
    await expect(page.getByLabel('Monograma')).toHaveValue('HZ');
    await expect(other.locator('html')).toHaveAttribute('data-palette', 'concentus');
  }

  const nameField = page.getByLabel('Nome da organização');
  await nameField.fill('Orquestra Horizonte Revista');
  await page.getByLabel('Monograma').clear();
  await page.getByRole('button', { name: 'Salvar configurações' }).click();
  await expect(page.getByText('Configurações salvas.')).toBeVisible();
  const fresh = await browser.newPage();
  try {
    await fresh.setViewportSize({ width: 390, height: 844 });
    await fresh.goto(horizonte);
    await expect(fresh).toHaveURL(/retorno=/);
    await signIn(fresh, 'gestao@concentus.test');
    await expect(fresh.getByRole('heading', { name: 'Orquestra Horizonte Revista' })).toBeVisible();
    await expect(fresh).toHaveURL(horizonte);
    await expect(fresh.getByLabel('Paleta institucional')).toHaveValue('alto');
    await expect(fresh.getByLabel('Monograma')).toHaveValue('');
    await expect(fresh.locator('main .organization-icon')).toBeVisible();
    await expect(fresh.locator('main .organization-icon')).toHaveText('OHR');
  } finally {
    await fresh.close();
  }
  await nameField.fill('Orquestra Horizonte');
  await page.getByRole('button', { name: 'Salvar configurações' }).click();
  await expect(
    page.getByRole('heading', { name: 'Orquestra Horizonte', exact: true }),
  ).toBeVisible();

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await page.getByRole('link', { name: 'Trocar organização' }).click();
  await page.getByRole('link', { name: 'Orquestra Aurora', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'concentus');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await page.getByRole('link', { name: 'Trocar organização' }).click();
  await page.getByRole('link', { name: 'Orquestra Horizonte', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'alto');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');

  await capture(page, testInfo, 'configuracoes');
  await page.getByLabel('Nome da organização').fill('Rascunho local');
  const switcher = page.getByRole('link', { name: 'Trocar organização' });
  await switcher.focus();
  await switcher.press('Enter');
  await expect(page.locator('html')).not.toHaveAttribute('data-palette', 'alto');
  await expect(page.getByRole('heading', { name: 'Organizações', exact: true })).toBeVisible();
  await expect(page.locator('main')).toBeFocused();
  await capture(page, testInfo, 'seletor');
  await page.getByRole('link', { name: 'Orquestra Aurora', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Orquestra Aurora' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'concentus');
  await page.goBack();
  await page.goBack();
  await expect(page.getByLabel('Nome da organização')).toHaveValue('Orquestra Horizonte');

  let release!: () => void;
  const paused = new Promise<void>((resolve) => {
    release = resolve;
  });
  let ready!: () => void;
  const reached = new Promise<void>((resolve) => {
    ready = resolve;
  });
  await page.route('**/api/organizations/0a6bea39-3358-4ccc-b27b-aa94482c7408', async (route) => {
    if (route.request().method() !== 'PATCH') return route.continue();
    const response = await route.fetch();
    ready();
    await paused;
    await route.fulfill({ response }).catch(() => undefined);
  });
  await page.getByLabel('Paleta institucional').selectOption('ossa');
  await page.getByRole('button', { name: 'Salvar configurações' }).click();
  await reached;
  await page.getByRole('link', { name: 'Trocar organização' }).click();
  await page.getByRole('link', { name: 'Orquestra Aurora', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'concentus');
  release();
  await expect(page.getByRole('heading', { name: 'Orquestra Aurora' })).toBeVisible();
  await expect(page.getByText('Configurações salvas.')).toHaveCount(0);
  await page.getByRole('link', { name: 'Trocar organização' }).click();
  await page.getByRole('link', { name: 'Orquestra Horizonte', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'ossa');
  await expect(other.locator('html')).toHaveAttribute('data-palette', 'concentus');

  await page.getByRole('link', { name: 'Trocar organização' }).click();
  await page.getByRole('link', { name: 'Orquestra Aurora', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'concentus');
  let unblock!: () => void;
  let fetched!: () => void;
  let delivered!: () => void;
  const suspendedRead = new Promise<void>((resolve) => {
    unblock = resolve;
  });
  const readStarted = new Promise<void>((resolve) => {
    fetched = resolve;
  });
  const readFinished = new Promise<void>((resolve) => {
    delivered = resolve;
  });
  const organizationApi = horizonte.replace('/organizacoes/', '/api/organizations/');
  const organizationPattern = `**${organizationApi}`;
  await page.unroute(organizationPattern);
  async function lateRead(route: Route) {
    const response = await route.fetch().catch(() => null);
    if (!response) return;
    fetched();
    await suspendedRead;
    await route.fulfill({ response }).catch(() => undefined);
    delivered();
  }
  await page.route(organizationPattern, lateRead);
  await page.getByRole('link', { name: 'Trocar organização' }).click();
  await page.getByRole('link', { name: 'Orquestra Horizonte', exact: true }).click();
  await readStarted;
  try {
    const csrf = await context.request.get('/api/identity/csrf');
    expect(csrf.status()).toBe(200);
    const { csrfToken } = (await csrf.json()) as { csrfToken: string };
    const updated = await context.request.patch(organizationApi, {
      data: { preset: 'alto' },
      headers: { Origin: new URL(page.url()).origin, 'X-CSRF-Token': csrfToken },
    });
    expect(updated.status()).toBe(200);
    await page
      .getByRole('navigation', { name: 'Navegação administrativa' })
      .getByRole('link', { name: 'Organizações', exact: true })
      .click();
    await page.getByRole('link', { name: 'Orquestra Aurora', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'concentus');
    await page.unroute(organizationPattern, lateRead);
    await page.getByRole('link', { name: 'Trocar organização' }).click();
    await page.getByRole('link', { name: 'Orquestra Horizonte', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'alto');
  } finally {
    unblock();
  }
  await readFinished;
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'alto');
  await other.close();
});

function otp(secret: string, step = Math.floor(Date.now() / 30_000)) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret]
    .map((letter) => alphabet.indexOf(letter).toString(2).padStart(5, '0'))
    .join('');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = createHmac('sha1', key).update(counter).digest();
  const offset = (hash[hash.length - 1] ?? 0) & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

async function submitEnrollment(page: Page) {
  const secret = await page.getByLabel('Chave de configuração').inputValue();
  const step = Math.floor(Date.now() / 30_000);
  await page.getByLabel('Código do autenticador').fill(otp(secret, step));
  await page.getByRole('button', { name: 'Confirmar novo autenticador' }).click();
  return { secret, step };
}

async function completeEnrollment(page: Page) {
  const enrolled = await submitEnrollment(page);
  await expect(page.getByRole('heading', { name: 'Códigos de recuperação' })).toBeVisible();
  return enrolled;
}

async function confirmPlatformAccess(page: Page, secret: string, step: number) {
  await expect(page.getByRole('heading', { name: 'Administração da plataforma' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar acesso' })).toBeVisible();
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page
    .getByLabel('Código do autenticador')
    .fill(otp(secret, Math.max(step + 1, Math.floor(Date.now() / 30_000))));
  await page.getByRole('button', { name: 'Confirmar acesso' }).click();
  await expect(page.getByRole('heading', { name: 'Organizações da plataforma' })).toBeVisible();
}

test('SEC-002.3 SEC-002.5 SEC-002.6 SEC-002.16 ORG-001.10 ENG-001.18 — plataforma, bootstrap e recuperação pelo navegador', async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  const mailbox = process.env.CONCENTUS_E2E_BOOTSTRAP;
  if (!mailbox) throw new Error('Caixa de bootstrap sintética indisponível.');
  const { code } = JSON.parse(await readFile(mailbox, 'utf8')) as {
    code: string;
  };
  await page.goto('/plataforma');
  await expect(page).toHaveURL(/retorno=/);
  await signIn(page, 'plataforma@concentus.test');
  await expect(page.getByRole('heading', { name: 'Configurar autenticador' })).toBeVisible();
  await capture(page, testInfo, 'ativar-plataforma');
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Código de inicialização').fill(code);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await completeEnrollment(page);
  const recoveryCode = await page.locator('.management-codes code').first().textContent();
  if (!recoveryCode) throw new Error('A emissão sintética do código não aconteceu.');
  await page.getByRole('button', { name: 'Concluir' }).click();
  await expect(page.getByRole('tab', { name: 'Segurança' })).toBeVisible();
  await page.getByRole('tab', { name: 'Segurança' }).click();
  await page.getByRole('button', { name: 'Recuperar autenticador' }).click();
  await expect(page.getByRole('heading', { name: 'Recuperar autenticador' })).toBeVisible();
  await capture(page, testInfo, 'recuperar-autenticador');
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Código de recuperação', { exact: true }).fill(recoveryCode);
  await page.getByRole('button', { name: 'Continuar' }).click();
  const { secret, step } = await completeEnrollment(page);
  const newRecoveryCode = await page.locator('.management-codes code').first().textContent();
  if (!newRecoveryCode) throw new Error('A troca não emitiu a nova lista de códigos.');
  await page.getByRole('button', { name: 'Concluir' }).click();
  await signIn(page, 'plataforma@concentus.test');
  await confirmPlatformAccess(page, secret, step);
  await expect(page.getByRole('button', { name: 'Criar organização' })).toBeVisible();
  await capture(page, testInfo, 'plataforma');

  await page.getByLabel('Nome da organização').fill('Ensaios de Câmara');
  await page
    .getByLabel('Identificador da conta do primeiro administrador')
    .fill('1ee2a570-f774-4c2d-a1c9-92d79390400f');
  const created = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/platform/organizations') &&
      response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Criar organização' }).click();
  const creation = await created;
  expect(creation.status()).toBe(200);
  const { id, preset } = (await creation.json()) as { id: string; preset: string };
  expect(preset).toBe('concentus');
  const institution = await browser.newPage();
  try {
    await institution.goto(`/organizacoes/${id}`);
    await expect(institution).toHaveURL(/retorno=/);
    await signIn(institution, 'gestao@concentus.test');
    await expect(institution.getByLabel('Paleta institucional')).toHaveValue('concentus');
    await expect(institution.locator('html')).toHaveAttribute('data-palette', 'concentus');
  } finally {
    await institution.close();
  }

  await page.getByRole('tab', { name: 'Segurança' }).click();
  await page.getByRole('button', { name: 'Recuperar autenticador' }).click();
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByLabel('Código de recuperação', { exact: true }).fill(newRecoveryCode);
  await page.getByRole('button', { name: 'Continuar' }).click();
  const delivery = new Promise<number>((resolve) => {
    void page.route(
      '**/api/platform/mfa/confirm',
      async (route) => {
        const response = await route.fetch();
        resolve(response.status());
        await route.abort();
      },
      { times: 1 },
    );
  });
  const replacement = await submitEnrollment(page);
  expect(await delivery).toBe(200);
  await expect(page.getByRole('alert')).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/retorno=/);
  await signIn(page, 'plataforma@concentus.test');
  await confirmPlatformAccess(page, replacement.secret, replacement.step);
  await page.getByRole('tab', { name: 'Segurança' }).click();
  await page.getByRole('button', { name: 'Regenerar códigos' }).click();
  await expect(page.getByRole('heading', { name: 'Códigos de recuperação' })).toBeVisible();
  await expect(page.locator('.management-codes code')).toHaveCount(8);
});

test('SEC-003.12 — seletor abre um vínculo elegível, oferece vários e mostra estado vazio', async ({
  browser,
}) => {
  for (const email of [
    'pauta@concentus.test',
    'gestao@concentus.test',
    'plataforma@concentus.test',
  ]) {
    const page = await browser.newPage();
    try {
      await page.goto('/organizacoes');
      await expect(page).toHaveURL(/retorno=/);
      await signIn(page, email);
      if (email === 'pauta@concentus.test') {
        await expect(page).toHaveURL(aurora);
        await expect(page.getByRole('heading', { name: 'Orquestra Aurora' })).toBeVisible();
      } else if (email === 'gestao@concentus.test') {
        await expect(
          page.getByRole('link', { name: 'Orquestra Aurora', exact: true }),
        ).toBeVisible();
        await expect(
          page.getByRole('link', { name: 'Orquestra Horizonte', exact: true }),
        ).toBeVisible();
      } else {
        await expect(
          page.getByText('Não há organizações disponíveis para sua conta.'),
        ).toBeVisible();
      }
    } finally {
      await page.close();
    }
  }
});
