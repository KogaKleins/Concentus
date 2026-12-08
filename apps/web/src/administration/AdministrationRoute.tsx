import { useEffect } from 'react';
import type { AppearanceSettings } from '../appearance/AppearanceControl';
import { PageHeading } from '../design-system';
import type { useIdentity } from '../identity/IdentityRoute';
import { navigate } from '../routes';
import { RouteLink } from '../ui';
import { OrganizationPage, Organizations } from './Organizations';
import { Platform } from './Platform';
import { linkClass, LoadNotice, ManagementShell } from './shared';
import './administration.css';

export function AdministrationRoute({
  path,
  query,
  identity,
  appearance,
}: {
  path: string;
  query: URLSearchParams;
  identity: ReturnType<typeof useIdentity>;
  appearance: AppearanceSettings;
}) {
  const destination = `/entrar?retorno=${encodeURIComponent(path)}`;
  const { account } = identity;
  useEffect(() => {
    if (account === null) navigate(destination, true);
  }, [account, destination]);

  return (
    <ManagementShell appearance={appearance} url={path}>
      {!account ? (
        identity.loadError ? (
          <LoadNotice error={new Error('identity')} retry={identity.retry} />
        ) : account === null ? (
          <RouteLink href={destination} className={linkClass}>
            Entrar
          </RouteLink>
        ) : (
          <p role="status">Carregando sua conta…</p>
        )
      ) : path === '/plataforma' ? (
        <Platform key={account.id} onSignOut={() => identity.setAccount(null)} />
      ) : path === '/organizacoes' ? (
        <Organizations
          key={`${account.id}:${query.has('escolher')}`}
          explicitChoice={query.has('escolher')}
        />
      ) : /^\/organizacoes\/[0-9a-f-]{36}$/iu.test(path) ? (
        <OrganizationPage
          key={`${account.id}:${path}`}
          actor={account.id}
          id={path.slice('/organizacoes/'.length)}
        />
      ) : (
        <>
          <PageHeading
            title="Organização indisponível"
            subtitle="Escolha uma organização para continuar."
          />
          <RouteLink href="/organizacoes?escolher=1" className={linkClass}>
            Escolher organização
          </RouteLink>
        </>
      )}
    </ManagementShell>
  );
}
