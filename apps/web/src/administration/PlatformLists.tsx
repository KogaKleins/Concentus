import { useState, type FormEvent } from 'react';
import {
  Button,
  ConfirmAction,
  EmptyState,
  Field,
  Status,
  Table,
  TextInput,
} from '../design-system';
import { formValue } from '../identity/identity-client';
import type { Administrator, Page, PlatformOrganization } from './client';
import { LoadNotice, Pager } from './shared';
import { useChange, useResource } from './state';

const uuidPattern = '[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}';

export function PlatformOrganizations({
  recent,
  reloadAccess,
}: {
  recent: boolean;
  reloadAccess: () => void;
}) {
  const [offset, setOffset] = useState(0);
  const resource = useResource<Page<PlatformOrganization>>(
    `/platform/organizations?offset=${offset}`,
  );
  const mutation = useChange(reloadAccess);
  const [lastCreated, setLastCreated] = useState('');
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setLastCreated('');
    void mutation.submit<PlatformOrganization>(
      '/platform/organizations',
      'POST',
      {
        name: formValue(data, 'name'),
        monogram: formValue(data, 'monogram').trim() || null,
        administratorId: formValue(data, 'administrator').trim(),
      },
      (result) => {
        form.reset();
        setLastCreated(result.name);
        resource.reload();
      },
    );
  }
  function changeStatus(organization: PlatformOrganization) {
    void mutation.submit(
      `/platform/organizations/${organization.id}/status`,
      'PATCH',
      { active: !organization.active },
      resource.reload,
    );
  }

  return (
    <section className="identity-section" aria-labelledby="platform-organizations">
      <h2 id="platform-organizations">Organizações da plataforma</h2>
      {recent && (
        <form className="identity-form management-form" onSubmit={create}>
          <h3>Criar organização</h3>
          <Field label="Nome da organização">
            <TextInput name="name" required maxLength={100} />
          </Field>
          <Field label="Monograma">
            <TextInput name="monogram" maxLength={3} />
          </Field>
          <Field
            label="Identificador da conta do primeiro administrador"
            help="A conta deve estar verificada. Use a referência indicada em Minha conta."
          >
            <TextInput name="administrator" pattern={uuidPattern} required autoComplete="off" />
          </Field>
          <div className="ds-row">
            <Button type="submit" busy={mutation.busy}>
              Criar organização
            </Button>
          </div>
        </form>
      )}
      {lastCreated && <p role="status">{lastCreated} criada.</p>}
      <LoadNotice error={mutation.error} />
      <LoadNotice error={resource.error} retry={resource.reload} />
      {!resource.data && !resource.error && <p role="status">Carregando organizações…</p>}
      {resource.data && (
        <>
          {resource.data.items.length === 0 ? (
            <EmptyState>Nenhuma organização nesta página.</EmptyState>
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Status</th>
                  {recent && <th>Ações</th>}
                </tr>
              </thead>
              <tbody>
                {resource.data.items.map((organization) => (
                  <tr key={organization.id}>
                    <th scope="row">{organization.name}</th>
                    <td>
                      <Status tone={organization.active ? 'success' : 'warning'}>
                        {organization.active ? 'Ativa' : 'Suspensa'}
                      </Status>
                    </td>
                    {recent && (
                      <td>
                        <ConfirmAction
                          trigger={organization.active ? 'Suspender' : 'Reativar'}
                          title={
                            organization.active ? 'Suspender organização' : 'Reativar organização'
                          }
                          description={
                            organization.active
                              ? `Suspender o acesso institucional a ${organization.name}?`
                              : `Restabelecer os acessos válidos a ${organization.name}?`
                          }
                          onConfirm={() => changeStatus(organization)}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          <Pager offset={offset} next={resource.data.nextOffset} setOffset={setOffset} />
        </>
      )}
    </section>
  );
}

const administratorStatus = {
  active: 'Ativo',
  pending: 'TOTP pendente',
  revoked: 'Revogado',
} as const;

export function PlatformAdministrators({
  recent,
  reloadAccess,
}: {
  recent: boolean;
  reloadAccess: () => void;
}) {
  const [offset, setOffset] = useState(0);
  const resource = useResource<Page<Administrator>>(`/platform/administrators?offset=${offset}`);
  const mutation = useChange(reloadAccess);
  const [confirmed, setConfirmed] = useState(false);
  function grant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const accountId = formValue(new FormData(form), 'administrator').trim();
    setConfirmed(false);
    void mutation.submit('/platform/administrators', 'POST', { accountId }, () => {
      form.reset();
      setConfirmed(true);
      resource.reload();
    });
  }
  function setActive(administrator: Administrator) {
    void mutation.submit(
      `/platform/administrators/${administrator.accountId}`,
      'PATCH',
      { active: administrator.state === 'revoked' },
      resource.reload,
    );
  }

  return (
    <section className="identity-section" aria-labelledby="platform-admins">
      <h2 id="platform-admins">Administradores da plataforma</h2>
      {recent && (
        <form className="identity-form management-form" onSubmit={grant}>
          <Field
            label="Identificador da conta"
            help="A concessão só vale após a confirmação do TOTP da conta indicada."
          >
            <TextInput name="administrator" pattern={uuidPattern} required autoComplete="off" />
          </Field>
          <div className="ds-row">
            <Button type="submit" busy={mutation.busy}>
              Conceder administração
            </Button>
          </div>
        </form>
      )}
      {confirmed && <p role="status">Solicitação de concessão registrada.</p>}
      <LoadNotice error={mutation.error} />
      <LoadNotice error={resource.error} retry={resource.reload} />
      {!resource.data && !resource.error && <p role="status">Carregando administradores…</p>}
      {resource.data && (
        <>
          <Table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Status</th>
                {recent && <th>Ações</th>}
              </tr>
            </thead>
            <tbody>
              {resource.data.items.map((administrator) => (
                <tr key={administrator.accountId}>
                  <th scope="row">{administrator.name}</th>
                  <td>
                    <Status tone={administrator.state === 'active' ? 'success' : 'neutral'}>
                      {administratorStatus[administrator.state]}
                    </Status>
                  </td>
                  {recent && (
                    <td>
                      {administrator.state === 'revoked' ? (
                        <Button
                          variant="secondary"
                          busy={mutation.busy}
                          onClick={() => setActive(administrator)}
                        >
                          Reativar concessão
                        </Button>
                      ) : (
                        <ConfirmAction
                          trigger="Revogar"
                          title="Revogar administração"
                          description={`Retirar a autoridade de plataforma de ${administrator.name}?`}
                          onConfirm={() => setActive(administrator)}
                        />
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>
          <Pager offset={offset} next={resource.data.nextOffset} setOffset={setOffset} />
        </>
      )}
    </section>
  );
}
