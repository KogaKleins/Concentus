import { useEffect, useLayoutEffect, useState, type FormEvent } from 'react';
import { palettes, resolvePalette } from '../appearance/theme';
import {
  Button,
  Checkbox,
  ConfirmAction,
  EmptyState,
  Field,
  MusicalIcon,
  PageHeading,
  Select,
  Status,
  Table,
  TextInput,
} from '../design-system';
import { formValue } from '../identity/identity-client';
import { navigate } from '../routes';
import { RouteLink } from '../ui';
import {
  roleLabels,
  type Membership,
  type Organization,
  type OrganizationView,
  type Page,
} from './client';
import { linkClass, LoadNotice, monogram, Pager } from './shared';
import { useChange, useResource } from './state';

export function Organizations({ explicitChoice }: { explicitChoice: boolean }) {
  const [offset, setOffset] = useState(0);
  const list = useResource<Page<Organization>>(`/organizations?offset=${offset}`);
  const items = list.data?.items;
  const only =
    !explicitChoice && offset === 0 && items?.length === 1 && list.data?.nextOffset === null
      ? items[0]
      : undefined;
  useEffect(() => {
    if (only) navigate(`/organizacoes/${only.id}`, true);
  }, [only]);

  return (
    <>
      <PageHeading title="Organizações" subtitle="Escolha a organização que deseja acessar." />
      <LoadNotice error={list.error} retry={list.reload} />
      {!items && !list.error && <p role="status">Carregando organizações…</p>}
      {items && !items.length && (
        <EmptyState>Não há organizações disponíveis para sua conta.</EmptyState>
      )}
      {items && items.length > 0 && (
        <ul className="management-organizations">
          {items.map((item) => (
            <li key={item.id}>
              <RouteLink href={`/organizacoes/${item.id}`} className="management-organization">
                <span className="organization-icon" aria-hidden="true">
                  {monogram(item)}
                </span>
                <span>{item.name}</span>
              </RouteLink>
            </li>
          ))}
        </ul>
      )}
      {list.data && <Pager offset={offset} next={list.data.nextOffset} setOffset={setOffset} />}
    </>
  );
}

function Settings({
  current,
  save,
  reload,
}: {
  current: Organization;
  save: (organization: Organization) => void;
  reload: () => void;
}) {
  const mutation = useChange(reload);
  const [saved, setSaved] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaved(false);
    void mutation.submit<Organization>(
      `/organizations/${current.id}`,
      'PATCH',
      {
        name: formValue(data, 'name'),
        monogram: formValue(data, 'monogram').trim() || null,
        preset: formValue(data, 'preset'),
      },
      (organization) => {
        save(organization);
        setSaved(true);
      },
    );
  }
  return (
    <section className="identity-section" aria-labelledby="organization-settings">
      <h2 id="organization-settings">Configurações institucionais</h2>
      <form
        className="identity-form management-form"
        onSubmit={submit}
        onChange={() => setSaved(false)}
      >
        <Field label="Nome da organização">
          <TextInput name="name" required maxLength={100} defaultValue={current.name} />
        </Field>
        <Field label="Monograma" help="Opcional, com até três letras ou números.">
          <TextInput name="monogram" maxLength={3} defaultValue={current.monogram ?? ''} />
        </Field>
        <Field label="Paleta institucional">
          <Select name="preset" defaultValue={resolvePalette(current.preset)}>
            {Object.entries(palettes).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <LoadNotice error={mutation.error} />
        {saved && <p role="status">Configurações salvas.</p>}
        <div className="ds-row">
          <Button type="submit" busy={mutation.busy}>
            Salvar configurações
          </Button>
        </div>
      </form>
    </section>
  );
}

function MembershipRow({
  item,
  tenant,
  reload,
  actor,
}: {
  item: Membership;
  tenant: Organization;
  reload: () => void;
  actor: string;
}) {
  const mutation = useChange(reload);
  const endpoint = `/organizations/${tenant.id}/memberships/${item.id}`;
  function update(active: boolean) {
    void mutation.submit(endpoint, 'PATCH', { active }, reload);
  }
  function saveRoles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const roles = new FormData(event.currentTarget).getAll('role');
    void mutation.submit(endpoint, 'PATCH', { roles }, reload);
  }
  return (
    <tr>
      <th scope="row">{item.name}</th>
      <td>
        <Status tone={item.active ? 'success' : 'neutral'}>
          {item.active ? 'Ativo' : 'Desativado'}
        </Status>
      </td>
      <td>{item.roles.map((role) => roleLabels[role]).join(', ') || '—'}</td>
      <td>
        {item.active && (
          <details>
            <summary>Editar papéis de {item.name}</summary>
            <form className="identity-form" onSubmit={saveRoles}>
              {Object.entries(roleLabels)
                .filter(([role]) => role !== 'contextual_leader')
                .map(([role, label]) => {
                  const granted = item.roles.some((value) => value === role);
                  return (
                    <Checkbox
                      key={role}
                      name="role"
                      value={role}
                      disabled={actor === item.accountId && !granted}
                      defaultChecked={granted}
                    >
                      {label}
                    </Checkbox>
                  );
                })}
              <Button type="submit" variant="secondary" busy={mutation.busy}>
                Salvar papéis
              </Button>
            </form>
          </details>
        )}
        {item.active ? (
          <ConfirmAction
            trigger="Desativar vínculo"
            title="Desativar vínculo"
            description={`O vínculo de ${item.name} com ${tenant.name} perderá acesso.`}
            onConfirm={() => update(false)}
          />
        ) : (
          <Button variant="secondary" busy={mutation.busy} onClick={() => update(true)}>
            Reativar vínculo
          </Button>
        )}
        <LoadNotice error={mutation.error} />
      </td>
    </tr>
  );
}

function Memberships({
  organization,
  actor,
  onAccessLost,
}: {
  organization: Organization;
  actor: string;
  onAccessLost: () => void;
}) {
  const [offset, setOffset] = useState(0);
  const resource = useResource<Page<Membership>>(
    `/organizations/${organization.id}/memberships?offset=${offset}`,
  );
  return (
    <section className="identity-section" aria-labelledby="organization-memberships">
      <h2 id="organization-memberships">Vínculos institucionais</h2>
      <LoadNotice error={resource.error} retry={onAccessLost} />
      {!resource.data && !resource.error && <p role="status">Carregando vínculos…</p>}
      {resource.data && (
        <>
          <Table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Status</th>
                <th>Papéis</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {resource.data.items.map((item) => (
                <MembershipRow
                  key={`${item.id}:${item.active}:${item.roles.join(',')}`}
                  item={item}
                  tenant={organization}
                  reload={() => {
                    resource.reload();
                    onAccessLost();
                  }}
                  actor={actor}
                />
              ))}
            </tbody>
          </Table>
          <Pager offset={offset} next={resource.data.nextOffset} setOffset={setOffset} />
        </>
      )}
    </section>
  );
}

export function OrganizationPage({ id, actor }: { id: string; actor: string }) {
  const resource = useResource<OrganizationView>(`/organizations/${id}`);
  const data = resource.data;
  useLayoutEffect(() => {
    document.documentElement.dataset.palette = resolvePalette(data?.organization.preset);
    if (data) document.title = `${data.organization.name} · Concentus`;
    return () => {
      delete document.documentElement.dataset.palette;
      document.title = 'Concentus';
    };
  }, [data]);

  if (!data) {
    return (
      <>
        <PageHeading title="Organização" subtitle="Contexto institucional" />
        <LoadNotice error={resource.error} retry={resource.reload} />
        {!resource.error && <p role="status">Carregando organização…</p>}
        <RouteLink href="/organizacoes?escolher=1" className={linkClass}>
          Escolher organização
        </RouteLink>
      </>
    );
  }
  const { organization } = data;
  return (
    <>
      <PageHeading title={organization.name} subtitle="Organização">
        <div className="ds-row">
          <span className="organization-icon" aria-hidden="true">
            {monogram(organization)}
          </span>
          <RouteLink href="/organizacoes?escolher=1" className={linkClass}>
            Trocar organização
          </RouteLink>
        </div>
      </PageHeading>
      {data.roles.includes('organization_admin') ? (
        <>
          <Settings
            current={organization}
            save={(value) => resource.update({ ...data, organization: value })}
            reload={resource.reload}
          />
          <Memberships organization={organization} actor={actor} onAccessLost={resource.reload} />
        </>
      ) : (
        <p className="ds-row">
          <MusicalIcon name="ensemble" />
          {data.roles.map((role) => roleLabels[role]).join(', ') || 'Vínculo ativo'}
        </p>
      )}
    </>
  );
}
