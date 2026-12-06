import type { InstitutionalRole } from './contracts.js';

const institutionalCapabilities = {
  organization_admin: ['settings:edit', 'memberships:list', 'memberships:edit'],
  member_manager: ['members:manage'],
  library_manager: ['library:manage'],
  communication_manager: ['communication:manage'],
  contextual_leader: [],
  member: ['member:participate'],
} as const satisfies Record<InstitutionalRole, readonly string[]>;

export type Capability = (typeof institutionalCapabilities)[InstitutionalRole][number];

export function capabilities(roles: readonly string[]) {
  const allowed = new Set<Capability>();
  for (const role of roles) {
    if (!Object.hasOwn(institutionalCapabilities, role)) continue;
    for (const capability of institutionalCapabilities[role as InstitutionalRole]) {
      allowed.add(capability);
    }
  }
  return allowed;
}
