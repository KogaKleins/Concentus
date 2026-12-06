import { RouteLink } from '../ui';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { AppearanceSettings } from '../appearance/AppearanceControl';
import {
  Button,
  EmptyState,
  Field,
  Notice,
  PageHeading,
  Select,
  Status,
  TextInput,
} from '../design-system';
import {
  formValue,
  identityError,
  listSessions,
  updateIdentity,
  type Account,
  type AccountSession,
} from './identity-client';

const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function AccountPage({
  account,
  onAccount,
  onSignOut,
  appearance,
}: {
  account: Account;
  onAccount: (account: Account) => void;
  onSignOut: () => void;
  appearance: AppearanceSettings;
}) {
  const [sessions, setSessions] = useState<AccountSession[]>();
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [target, setTarget] = useState<string>();
  const [pending, setPending] = useState('');
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  const saving = useRef(false);
  const sessionHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    listSessions(controller.signal).then(setSessions, () => {
      if (!controller.signal.aborted) setLoadError(true);
    });
    return () => controller.abort();
  }, [account.id, reload]);

  async function perform(action: string, operation: () => Promise<void>, rejected: string) {
    if (saving.current) return;
    saving.current = true;
    setPending(action);
    setMessage(undefined);
    try {
      await operation();
    } catch (failure) {
      setMessage({ error: true, text: identityError(failure, rejected) });
    } finally {
      saving.current = false;
      setPending('');
    }
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = formValue(new FormData(event.currentTarget), 'name');
    void perform(
      'profile',
      async () => {
        const result = await updateIdentity<{ account: Account }>({
          path: '/profile',
          method: 'PATCH',
          body: { name },
        });
        onAccount(result.account);
        setMessage({ error: false, text: 'Nome atualizado.' });
      },
      'Confira o nome informado e tente novamente.',
    );
  }

  function revoke(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target) return;
    const form = event.currentTarget;
    const password = formValue(new FormData(form), 'password');
    form.reset();
    void perform(
      'revoke',
      async () => {
        await updateIdentity({ path: '/reauthenticate', body: { password } });
        await updateIdentity({ path: `/sessions/${target}`, method: 'DELETE', body: {} });
        setSessions((current) => current?.filter((session) => session.id !== target));
        setTarget(undefined);
        setMessage({ error: false, text: 'Sessão encerrada.' });
        sessionHeading.current?.focus({ preventScroll: true });
      },
      'Confira a senha para encerrar esta sessão.',
    );
  }

  return (
    <>
      <PageHeading title="Minha conta" subtitle={account.email}>
        <Button
          variant="secondary"
          busy={pending === 'logout'}
          onClick={() =>
            void perform(
              'logout',
              async () => {
                await updateIdentity({ path: '/logout', body: {} });
                onSignOut();
              },
              'Recarregue a página para confirmar sua sessão.',
            )
          }
        >
          Sair
        </Button>
      </PageHeading>
      <nav aria-label="Espaços da conta" className="ds-row">
        <RouteLink href="/organizacoes">Minhas organizações</RouteLink>
        <RouteLink href="/plataforma">Plataforma</RouteLink>
      </nav>
      {message && (
        <div role={message.error ? 'alert' : 'status'}>
          <Notice tone={message.error ? 'danger' : 'success'} title="Minha conta">
            {message.text}
          </Notice>
        </div>
      )}
      <div className="account-sections">
        <section className="account-section" aria-labelledby="profile-heading">
          <h2 id="profile-heading">Perfil</h2>
          <form className="identity-form" onSubmit={saveProfile}>
            <Field label="Nome">
              <TextInput
                name="name"
                autoComplete="name"
                defaultValue={account.name}
                maxLength={100}
                required
              />
            </Field>
            <Button type="submit" busy={pending === 'profile'}>
              Salvar perfil
            </Button>
          </form>
          <details>
            <summary>Referência da conta para administração</summary>
            <Field label="Identificador da conta">
              <TextInput value={account.id} readOnly />
            </Field>
          </details>
        </section>
        <section className="account-section" aria-labelledby="appearance-heading">
          <h2 id="appearance-heading">Aparência</h2>
          <Field label="Tema da conta" help="Sistema segue a configuração de cada dispositivo.">
            <Select
              value={appearance.preference}
              onChange={(event) => appearance.selectAppearance(event.target.value)}
            >
              <option value="light">Claro</option>
              <option value="dark">Escuro</option>
              <option value="system">Sistema</option>
            </Select>
          </Field>
        </section>
        <section className="account-section account-sessions" aria-labelledby="sessions-heading">
          <h2 id="sessions-heading" tabIndex={-1} ref={sessionHeading}>
            Sessões ativas
          </h2>
          {loadError ? (
            <div role="alert">
              <Notice title="Falha ao carregar sessões" tone="danger">
                <Button
                  variant="quiet"
                  onClick={() => {
                    setLoadError(false);
                    setReload((version) => version + 1);
                  }}
                >
                  Tentar de novo
                </Button>
              </Notice>
            </div>
          ) : sessions === undefined ? (
            <p role="status">Carregando sessões…</p>
          ) : sessions.length === 0 ? (
            <EmptyState>Nenhuma sessão ativa.</EmptyState>
          ) : (
            <ul className="account-session-list">
              {sessions.map((session) => (
                <li key={session.id}>
                  <div>
                    <Status tone={session.current ? 'success' : 'neutral'}>
                      {session.current ? 'Esta sessão' : 'Outra sessão'}
                    </Status>
                    <p>Iniciada em {date.format(new Date(session.createdAt))}</p>
                    <p>Última atividade em {date.format(new Date(session.lastSeenAt))}</p>
                  </div>
                  {!session.current && (
                    <Button
                      variant="secondary"
                      disabled={Boolean(pending)}
                      aria-expanded={target === session.id}
                      onClick={() => setTarget(session.id)}
                    >
                      Encerrar sessão
                    </Button>
                  )}
                  {target === session.id && (
                    <form className="identity-form account-revoke" onSubmit={revoke}>
                      <Field label="Confirme sua senha">
                        <TextInput
                          name="password"
                          type="password"
                          autoComplete="current-password"
                          required
                          autoFocus
                        />
                      </Field>
                      <div className="identity-actions">
                        <Button
                          variant="quiet"
                          disabled={Boolean(pending)}
                          onClick={() => setTarget(undefined)}
                        >
                          Cancelar
                        </Button>
                        <Button variant="danger" type="submit" busy={pending === 'revoke'}>
                          Confirmar encerramento
                        </Button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
