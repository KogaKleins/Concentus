import type { PaletteId } from '../appearance/theme';

export type Organization = { id: string; name: string; monogram: string | null; preset: PaletteId };
export type PlatformOrganization = Organization & { active: boolean };
export type Administrator = {
  accountId: string;
  name: string;
  state: 'pending' | 'active' | 'revoked';
};
type Role = keyof typeof roleLabels;
export type Membership = {
  id: string;
  accountId: string;
  name: string;
  active: boolean;
  roles: Role[];
};
export type OrganizationView = { organization: Organization; roles: Role[] };
export type Page<T> = { items: T[]; nextOffset: number | null };
export type MfaStatus = {
  state: 'unavailable' | 'bootstrap' | 'pending' | 'challenge' | 'verified' | 'persistent';
  recent: boolean;
};
export type Enrollment = { enrollmentId: string; secret: string };
export type Recovery = { recoveryCodes: string[] };

export const roleLabels = {
  organization_admin: 'Administrador',
  member_manager: 'Gestor de membros',
  library_manager: 'Gestor de acervo',
  communication_manager: 'Gestor de comunicação',
  contextual_leader: 'Líder contextual',
  member: 'Membro',
} as const;

export class RequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, { ...options, cache: 'no-store' });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: string;
      code?: string;
    } | null;
    throw new RequestError(
      response.status,
      body?.code ?? 'unknown',
      body?.message ?? 'Falha ao acessar a administração.',
    );
  }
  return (await response.json()) as T;
}

export async function change<T>(
  path: string,
  method: 'POST' | 'PATCH',
  body: object,
  signal: AbortSignal,
) {
  const { csrfToken } = await request<{ csrfToken: string }>('/identity/csrf', { signal });
  signal.throwIfAborted();
  return request<T>(path, {
    method,
    signal,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: JSON.stringify(body),
  });
}
