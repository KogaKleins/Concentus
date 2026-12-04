import { expect, test } from 'vitest';
import { acceptance } from '../../../tests/acceptance.mjs';
import { identityPaths, name } from '../src/identity/contracts.js';
import { checkPassword, hashPassword, validNewPassword } from '../src/identity/passwords.js';

const titles = acceptance.identityPolicy.titles;

test(titles.password, async () => {
  const email = 'teste@concentus.test';
  const passphrase = '  Pauta de café 🎻  ';
  expect(validNewPassword(passphrase, email)).toBe(true);
  expect(validNewPassword('qwertyuiopasdfghjkl', email)).toBe(false);
  expect(validNewPassword(email, email)).toBe(false);
  expect(validNewPassword('🎻'.repeat(14), email)).toBe(false);
  expect(validNewPassword('🎻'.repeat(128), email)).toBe(true);
  expect(validNewPassword('🎻'.repeat(129), email)).toBe(false);
  expect(validNewPassword(passphrase + '\ud800', email)).toBe(false);

  const stored = await hashPassword(passphrase);
  expect(await checkPassword(passphrase.normalize('NFD'), stored)).toBe(true);
  expect(await checkPassword(passphrase.trim(), stored)).toBe(false);
  expect(await checkPassword(passphrase, undefined)).toBe(false);
});

test(titles.contract, () => {
  expect(identityPaths['/api/identity/login']).toMatchObject({
    post: {
      requestBody: {
        content: {
          'application/json': {
            schema: { properties: { email: { type: 'string', format: 'email', maxLength: 254 } } },
          },
        },
      },
    },
  });
  const pattern = String.raw`^[^\p{Cc}\p{Cs}]+$`;
  expect(identityPaths['/api/identity/profile']).toMatchObject({
    patch: {
      requestBody: {
        content: {
          'application/json': {
            schema: {
              properties: { name: { type: 'string', minLength: 1, maxLength: 100, pattern } },
            },
          },
        },
      },
    },
  });
  const documentedName = new RegExp(pattern, 'u');
  for (const value of ['Pessoa com nome 🎼', 'Nome\u0000inválido', '\ud800']) {
    expect(name.safeParse(value).success).toBe(documentedName.test(value));
  }
});
