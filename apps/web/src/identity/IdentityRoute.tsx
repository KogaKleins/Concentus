import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppearanceControl, type AppearanceSettings } from '../appearance/AppearanceControl';
import { parseAppearance } from '../appearance/theme';
import { Button, Notice, PageHeading } from '../design-system';
import { navigate } from '../routes';
import { Brand, RouteLink } from '../ui';
import { AccountPage } from './AccountPage';
import { SignIn, VerifyEmail } from './Credentials';
import { identityError, readAccount, updateIdentity, type Account } from './identity-client';
import './identity.css';

export function useIdentity(enabled: boolean) {
  const [account, setAccount] = useState<Account | null>();
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const revision = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    let controller: AbortController | undefined;
    function refresh() {
      if (document.visibilityState === 'hidden') return;
      controller?.abort();
      const current = new AbortController();
      controller = current;
      const started = revision.current;
      readAccount(current.signal).then(
        (value) => {
          if (!current.signal.aborted && started === revision.current) {
            setAccount(value);
            setLoadError(false);
          }
        },
        () => {
          if (!current.signal.aborted && started === revision.current) setLoadError(true);
        },
      );
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller?.abort();
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled, reload]);

  return {
    account,
    loadError,
    retry() {
      setLoadError(false);
      setReload((value) => value + 1);
    },
    setAccount(value: Account | null) {
      revision.current += 1;
      setAccount(value);
    },
  };
}

export function IdentityRoute({
  path,
  appearance,
  identity,
  destination,
}: {
  path: '/entrar' | '/verificar-email' | '/conta';
  appearance: AppearanceSettings;
  identity: ReturnType<typeof useIdentity>;
  destination?: string | null;
}) {
  const [verified, setVerified] = useState(false);
  const { account } = identity;
  const main = useRef<HTMLElement>(null);
  const view = account ? 'active' : account === null ? 'anonymous' : 'loading';
  const previousView = useRef(view);
  const focusAfterAction = useRef(false);
  useLayoutEffect(() => {
    const sessionEnded = previousView.current === 'active' && view === 'anonymous';
    previousView.current = view;
    if (path === '/conta' && view === 'loading') return;
    const focusAccount = path === '/conta' && (focusAfterAction.current || sessionEnded);
    focusAfterAction.current = false;
    if (focusAccount && document.activeElement === document.body) {
      main.current?.focus({ preventScroll: true });
    }
  }, [path, view]);

  return (
    <div className="foundation">
      <header className="foundation-header">
        <Brand />
        <AppearanceControl {...appearance} />
      </header>
      <main
        className={
          account && path !== '/verificar-email'
            ? 'identity-main'
            : 'identity-main identity-main--credentials'
        }
        id="conteudo"
        tabIndex={-1}
        ref={main}
      >
        {path === '/verificar-email' ? (
          <VerifyEmail
            onVerified={() => {
              setVerified(true);
              navigate('/entrar');
            }}
          />
        ) : account && path === '/conta' ? (
          <AccountPage
            key={account.id}
            account={account}
            appearance={appearance}
            onAccount={identity.setAccount}
            onSignOut={() => {
              identity.setAccount(null);
              setVerified(false);
              navigate('/entrar');
            }}
          />
        ) : account ? (
          <>
            <PageHeading title="Sessão ativa" subtitle={account.email} />
            <RouteLink href="/conta" className="ds-button ds-button--primary">
              Minha conta
            </RouteLink>
          </>
        ) : path === '/conta' && identity.loadError ? (
          <div role="alert">
            <Notice title="Falha ao acessar sua conta" tone="danger">
              <Button
                variant="quiet"
                onClick={() => {
                  focusAfterAction.current = true;
                  identity.retry();
                }}
              >
                Tentar de novo
              </Button>
            </Notice>
          </div>
        ) : path === '/conta' && account === undefined ? (
          <p role="status">Carregando sua conta…</p>
        ) : (
          <SignIn
            verified={verified}
            onSignIn={(value) => {
              focusAfterAction.current = path === '/conta';
              identity.setAccount(value);
              setVerified(false);
              navigate(destination ?? '/conta');
            }}
          />
        )}
      </main>
    </div>
  );
}

export function useAccountAppearance(
  identity: ReturnType<typeof useIdentity>,
  appearance: AppearanceSettings,
  enabled: boolean,
) {
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const latestAccount = useRef(identity.account);
  latestAccount.current = identity.account;
  return {
    error: enabled ? error : '',
    appearance: {
      preference: appearance.preference,
      selectAppearance(value: string) {
        const account = identity.account;
        if (!enabled || !account) {
          appearance.selectAppearance(value);
          return;
        }
        const preference = parseAppearance(value);
        if (inFlight.current || preference === account.appearance) return;
        inFlight.current = true;
        setError('');
        void updateIdentity<{ account: Account }>({
          path: '/appearance',
          method: 'PATCH',
          body: { appearance: preference },
        })
          .then(
            (result) => {
              if (latestAccount.current?.id === account.id) identity.setAccount(result.account);
            },
            (failure) => {
              setError(identityError(failure, 'Entre novamente para atualizar a aparência.'));
            },
          )
          .finally(() => {
            inFlight.current = false;
          });
      },
    },
  };
}
