import { acceptance } from '../../../../tests/acceptance.mjs';
import { expect, test } from 'vitest';
import { organizationId, organizations } from './fixtures.ts';

const fixtures = acceptance.fixtures.titles;

test(fixtures.orquestras, () => {
  expect(Object.keys(organizations)).toEqual(['aurora', 'horizonte']);
  expect(organizationId('inexistente')).toBe('aurora');
  const ids = new Set();
  for (const [id, organization] of Object.entries(organizations)) {
    expect(organization.profiles.map(({ active }) => active)).toEqual([true, true, false]);
    expect(organization.works).toHaveLength(4);
    for (const { code } of organization.works) {
      expect(code).toMatch(new RegExp(`^${id.slice(0, 2).toUpperCase()}-\\d{3}$`));
      expect(ids.has(code)).toBe(false);
      ids.add(code);
    }
  }
});
