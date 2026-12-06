import { expect, test } from 'vitest';
import { capabilities } from '../src/administration/capabilities.js';

test('AUT-001.1 AUT-001.2 — capacidades acumulam apenas papéis aplicáveis e conhecidos', () => {
  const rolesInA = ['member', 'library_manager', 'communication_manager', 'contextual_leader'];
  const rolesInB = ['organization_admin', 'member_manager', 'unknown', '__proto__'];
  expect(capabilities(rolesInA)).toEqual(
    new Set(['member:participate', 'library:manage', 'communication:manage']),
  );
  expect(capabilities(rolesInA).has('memberships:edit')).toBe(false);
  expect(capabilities(rolesInB)).toEqual(
    new Set(['settings:edit', 'memberships:list', 'memberships:edit', 'members:manage']),
  );
  expect(capabilities(['contextual_leader', 'unknown'])).toEqual(new Set());
});
