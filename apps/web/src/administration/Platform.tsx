import { useState, type FormEvent } from 'react';
import { Button, EmptyState, Field, Notice, PageHeading, Tabs, TextInput } from '../design-system';
import { formValue, updateIdentity } from '../identity/identity-client';
import { navigate } from '../routes';
import { RouteLink } from '../ui';
import type { Enrollment, MfaStatus, Recovery } from './client';
import { LoadNotice } from './shared';
import { useChange, useResource } from './state';
import { PlatformAdministrators, PlatformOrganizations } from './PlatformLists';

type Flow = 'enroll' | 'recover' | 'replace';

function CodeField() {
  return (
    <Field label="Código do autenticador">
      <TextInput
        name="totp"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        required
      />
    </Field>
  );
}

function PasswordField() {
  return (
    <Field label="Senha">
      <TextInput name="password" type="password" autoComplete="current-password" required />
    </Field>
  );
}

function VerifyForm({ refresh }: { refresh: () => void }) {
  const mutation = useChange(refresh);
  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void mutation.submit(
      '/platform/mfa/verify',
      'POST',
      {
        password: formValue(data, 'password'),
        totp: formValue(data, 'totp'),
      },
      () => {
        form.reset();
        refresh();
      },
    );
  }
  return (
    <form className="identity-form management-form" onSubmit={verify}>
      <PasswordField />
      <CodeField />
      <LoadNotice error={mutation.error} />
      <div className="ds-row">
        <Button type="submit" busy={mutation.busy}>
          Confirmar acesso
        </Button>
      </div>
    </form>
  );
}

function EnrollmentForm({
  flow,
  bootstrap,
  cancel,
  onCodes,
}: {
  flow: Flow;
  bootstrap: boolean;
  cancel?: () => void;
  onCodes: (codes: string[], revoked: boolean) => void;
}) {
  const [enrollment, setEnrollment] = useState<Enrollment>();
  const mutation = useChange();
  const title =
    flow === 'enroll'
      ? 'Configurar autenticador'
      : flow === 'recover'
        ? 'Recuperar autenticador'
        : 'Trocar autenticador';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (enrollment) {
      void mutation.submit<Recovery>(
        '/platform/mfa/confirm',
        'POST',
        {
          enrollmentId: enrollment.enrollmentId,
          totp: formValue(data, 'totp'),
        },
        ({ recoveryCodes }) => onCodes(recoveryCodes, flow !== 'enroll'),
      );
      return;
    }

    const password = formValue(data, 'password');
    const body =
      flow === 'recover'
        ? { password, recoveryCode: formValue(data, 'recoveryCode').trim() }
        : flow === 'replace'
          ? { password, totp: formValue(data, 'totp') }
          : bootstrap
            ? { password, bootstrapCode: formValue(data, 'bootstrapCode').trim() }
            : { password };
    void mutation.submit<Enrollment>(`/platform/mfa/${flow}`, 'POST', body, setEnrollment);
  }

  return (
    <section className="identity-section" aria-labelledby="enrollment-title">
      <h2 id="enrollment-title">{title}</h2>
      <form
        key={enrollment?.enrollmentId ?? 'authorize'}
        className="identity-form management-form"
        onSubmit={submit}
      >
        {enrollment ? (
          <>
            <Notice title="Adicione a chave ao aplicativo autenticador">
              <p>
                Selecione a opção de código baseado em tempo. Use um intervalo de 30 segundos e um
                código de seis dígitos.
              </p>
            </Notice>
            <Field label="Chave de configuração">
              <TextInput readOnly value={enrollment.secret} />
            </Field>
            <CodeField />
          </>
        ) : (
          <>
            <PasswordField />
            {bootstrap && flow === 'enroll' && (
              <Field label="Código de inicialização">
                <TextInput name="bootstrapCode" autoComplete="off" required />
              </Field>
            )}
            {flow === 'recover' && (
              <Field label="Código de recuperação">
                <TextInput name="recoveryCode" autoComplete="off" required />
              </Field>
            )}
            {flow === 'replace' && <CodeField />}
          </>
        )}
        <LoadNotice error={mutation.error} />
        <div className="ds-row">
          <Button type="submit" busy={mutation.busy}>
            {enrollment ? 'Confirmar novo autenticador' : 'Continuar'}
          </Button>
          {cancel && (
            <Button variant="secondary" onClick={cancel}>
              Cancelar
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}

function RecoveryCodes({ codes, done }: { codes: string[]; done: () => void }) {
  return (
    <section className="identity-section">
      <h2>Códigos de recuperação</h2>
      <p>Guarde estes códigos em local seguro. Cada código só pode ser usado uma vez.</p>
      <ul className="management-codes">
        {codes.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      <Button onClick={done}>Concluir</Button>
    </section>
  );
}

export function Platform({ onSignOut }: { onSignOut: () => void }) {
  const resource = useResource<MfaStatus>('/platform/mfa/status');
  const [flow, setFlow] = useState<Flow>();
  const [codes, setCodes] = useState<{ values: string[]; revoked: boolean }>();
  const [logoutError, setLogoutError] = useState<unknown>();
  const mutation = useChange(resource.reload);
  const status = resource.data;
  const heading = (
    <PageHeading
      title="Administração da plataforma"
      subtitle="Organizações e acessos administrativos"
    />
  );

  function signInAgain() {
    onSignOut();
    navigate('/entrar?retorno=%2Fplataforma', true);
  }

  if (codes)
    return (
      <>
        {heading}
        <RecoveryCodes
          codes={codes.values}
          done={() => {
            setCodes(undefined);
            if (codes.revoked) signInAgain();
            else resource.reload();
          }}
        />
      </>
    );

  if (!status)
    return (
      <>
        {heading}
        <LoadNotice error={resource.error} retry={resource.reload} />
        {!resource.error && <p role="status">Carregando administração…</p>}
      </>
    );

  if (status.state === 'unavailable')
    return (
      <>
        {heading}
        <EmptyState>Sua conta não tem uma concessão de administração da plataforma.</EmptyState>
        <RouteLink href="/organizacoes">Ir para organizações</RouteLink>
      </>
    );

  if (status.state === 'persistent')
    return (
      <>
        {heading}
        <Notice title="Entre com uma sessão comum">
          Desmarque Manter conectado ao entrar para administrar a plataforma.
        </Notice>
        <LoadNotice error={logoutError} />
        <Button
          onClick={() => {
            void updateIdentity({ path: '/logout', body: {} }).then(signInAgain, setLogoutError);
          }}
        >
          Sair e entrar novamente
        </Button>
      </>
    );

  if (flow || status.state === 'bootstrap' || status.state === 'pending')
    return (
      <>
        {heading}
        <EnrollmentForm
          flow={flow ?? 'enroll'}
          bootstrap={status.state === 'bootstrap'}
          {...(flow ? { cancel: () => setFlow(undefined) } : {})}
          onCodes={(values, revoked) => {
            setFlow(undefined);
            setCodes({ values, revoked });
          }}
        />
      </>
    );

  if (status.state === 'challenge')
    return (
      <>
        {heading}
        <VerifyForm refresh={resource.reload} />
        <Button variant="quiet" onClick={() => setFlow('recover')}>
          Recuperar autenticador
        </Button>
      </>
    );

  return (
    <>
      {heading}
      <Tabs
        label="Administração da plataforma"
        items={[
          {
            label: 'Organizações',
            content: (
              <PlatformOrganizations recent={status.recent} reloadAccess={resource.reload} />
            ),
          },
          {
            label: 'Administradores',
            content: (
              <PlatformAdministrators recent={status.recent} reloadAccess={resource.reload} />
            ),
          },
          {
            label: 'Segurança',
            content: (
              <section className="identity-section">
                <h2>Autenticador</h2>
                <div className="ds-row">
                  <Button variant="secondary" onClick={() => setFlow('replace')}>
                    Trocar autenticador
                  </Button>
                  <Button variant="secondary" onClick={() => setFlow('recover')}>
                    Recuperar autenticador
                  </Button>
                  {status.recent && (
                    <Button
                      variant="secondary"
                      busy={mutation.busy}
                      onClick={() => {
                        void mutation.submit<Recovery>(
                          '/platform/mfa/recovery-codes',
                          'POST',
                          {},
                          ({ recoveryCodes }) =>
                            setCodes({ values: recoveryCodes, revoked: false }),
                        );
                      }}
                    >
                      Regenerar códigos
                    </Button>
                  )}
                </div>
                <LoadNotice error={mutation.error} />
              </section>
            ),
          },
        ]}
      />
      {!status.recent && (
        <section className="identity-section">
          <h2>Confirmação para alterações</h2>
          <VerifyForm refresh={resource.reload} />
        </section>
      )}
    </>
  );
}
