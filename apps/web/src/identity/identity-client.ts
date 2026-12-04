import type { Appearance } from '../appearance/theme';

export type Account = {
  id: string;
  email: string;
  name: string;
  appearance: Appearance;
};

export type AccountSession = {
  id: string;
  current: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  remember: boolean;
};

class IdentityError extends Error {
  constructor(readonly status: number) {
    super('Falha na operação da conta.');
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/identity${path}`, options);
  if (!response.ok) throw new IdentityError(response.status);
  return (await response.json()) as T;
}

type Mutation = {
  path: string;
  method?: 'POST' | 'PATCH' | 'DELETE';
  body: object;
};

export async function updateIdentity<T>({ path, method = 'POST', body }: Mutation) {
  const { csrfToken } = await request<{ csrfToken: string }>('/csrf');
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: JSON.stringify(body),
  });
}

export async function readAccount(signal: AbortSignal) {
  try {
    const { account } = await request<{ account: Account }>('/account', { signal });
    return account;
  } catch (error) {
    if (error instanceof IdentityError && error.status === 401) return null;
    throw error;
  }
}

export async function listSessions(signal: AbortSignal) {
  const { sessions } = await request<{ sessions: AccountSession[] }>('/sessions', { signal });
  return sessions;
}

export function formValue(data: FormData, field: string) {
  const value = data.get(field);
  return typeof value === 'string' ? value : '';
}

export function identityError(error: unknown, rejected: string) {
  if (error instanceof IdentityError) {
    if (error.status === 400 || error.status === 401 || error.status === 403) return rejected;
    if (error.status === 429) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  }
  return 'A operação falhou. Tente de novo em instantes.';
}
