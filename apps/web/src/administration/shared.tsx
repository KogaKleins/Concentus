import type { ReactNode } from 'react';
import { AppearanceControl, type AppearanceSettings } from '../appearance/AppearanceControl';
import { Button, Notice } from '../design-system';
import { Brand, RouteLink } from '../ui';
import { RequestError, type Organization } from './client';

export const linkClass = 'ds-button ds-button--secondary';

export function ManagementShell({
  appearance,
  url,
  children,
}: {
  appearance: AppearanceSettings;
  url: string;
  children: ReactNode;
}) {
  return (
    <div className="foundation">
      <header className="foundation-header">
        <Brand />
        <nav aria-label="Navegação administrativa" className="ds-row">
          <RouteLink
            href="/organizacoes"
            aria-current={url.startsWith('/organizacoes') ? 'page' : undefined}
          >
            Organizações
          </RouteLink>
          <RouteLink href="/plataforma" aria-current={url === '/plataforma' ? 'page' : undefined}>
            Plataforma
          </RouteLink>
          <RouteLink href="/conta">Minha conta</RouteLink>
          <AppearanceControl {...appearance} />
        </nav>
      </header>
      <main id="conteudo" tabIndex={-1} className="identity-main management-main">
        {children}
      </main>
    </div>
  );
}

export function LoadNotice({
  error,
  retry,
  children,
}: {
  error: unknown;
  retry?: () => void;
  children?: ReactNode;
}) {
  if (!error) return null;
  return (
    <div role="alert">
      <Notice tone="danger" title="Não foi possível concluir">
        <p>{error instanceof RequestError ? error.message : 'Ocorreu uma falha na conexão.'}</p>
        {retry && (
          <Button variant="quiet" onClick={retry}>
            Tentar novamente
          </Button>
        )}
        {children}
      </Notice>
    </div>
  );
}

export function Pager({
  offset,
  next,
  setOffset,
}: {
  offset: number;
  next: number | null;
  setOffset: (value: number) => void;
}) {
  if (!offset && !next) return null;
  return (
    <nav aria-label="Paginação" className="ds-row management-pager">
      <Button
        variant="secondary"
        disabled={offset === 0}
        onClick={() => setOffset(Math.max(0, offset - 20))}
      >
        Anterior
      </Button>
      <Button
        variant="secondary"
        disabled={next === null}
        onClick={() => next !== null && setOffset(next)}
      >
        Próxima
      </Button>
    </nav>
  );
}

export function monogram({ monogram, name }: Organization) {
  return (
    monogram ||
    name
      .trim()
      .split(/\s+/u)
      .slice(0, 3)
      .map((part) => [...part][0] ?? '')
      .join('')
      .toLocaleUpperCase('pt-BR')
  );
}

export function managementDestination(search: string) {
  const candidate = new URLSearchParams(search).get('retorno');
  return candidate && /^\/(?:organizacoes(?:\/[0-9a-f-]{36})?|plataforma)$/iu.test(candidate)
    ? candidate.toLowerCase()
    : null;
}
