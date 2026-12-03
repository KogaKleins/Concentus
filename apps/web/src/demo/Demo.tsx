import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronsUpDown,
  CircleCheck,
  Clock3,
  FileMusic,
  LibraryBig,
  LogIn,
  Music2,
  Search,
  SlidersHorizontal,
  UsersRound,
} from 'lucide-react';
import { useLayoutEffect, useState } from 'react';
import { AppearanceControl, type AppearanceSettings } from '../appearance/AppearanceControl';
import { resolvePalette } from '../appearance/theme';
import { Brand, RouteLink } from '../ui';
import { navigate } from '../routes';
import {
  organizationId,
  organizations,
  type DemoOrganization,
  type DemoWork,
} from './fixtures';
import { Score } from './Score';

const sections = [
  { label: 'Repertório', href: '/demo/repertorio', icon: Music2 },
  { label: 'Acervo', href: '/demo/acervo', icon: LibraryBig },
  { label: 'Comunicados', href: '/demo/comunicados', icon: Bell },
  { label: 'Acesso', href: '/demo/acesso', icon: LogIn },
];

function State({ state }: { state: DemoWork['state'] }) {
  const tone =
    state === 'Disponível' ? 'available' : state === 'Em preparação' ? 'pending' : 'draft';
  return <span className={`state ${tone}`}>{state}</span>;
}

function PageHeading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

function Repertoire({
  organization,
  suffix,
}: {
  organization: DemoOrganization;
  suffix: string;
}) {
  return (
    <>
      <PageHeading
        title="Meu repertório"
        subtitle="Partituras e partes para o próximo programa."
      />
      <section className="program" aria-labelledby="program-title">
        <div className="program-copy">
          <span className="program-label">
            <CalendarDays size={15} aria-hidden="true" /> Próximo programa
          </span>
          <h2 id="program-title">{organization.program}</h2>
          <p>{organization.rehearsal}</p>
        </div>
        <div className="program-motif" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </section>
      <section className="list-section" aria-labelledby="repertoire-list">
        <div className="section-heading">
          <h2 id="repertoire-list">Partituras do programa</h2>
          <span>
            {organization.works.filter((work) => work.state === 'Disponível').length} obras
          </span>
        </div>
        <ul className="work-list">
          {organization.works
            .filter((work) => work.state === 'Disponível')
            .map((work) => (
              <li key={work.code}>
                <RouteLink href={`/demo/obra/${work.code}${suffix}`}>
                  <span className="tile-icon">
                    <FileMusic size={21} aria-hidden="true" />
                  </span>
                  <span className="work-title">
                    <strong>{work.title}</strong>
                    <span>
                      {work.author} · {work.instrument}
                    </span>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" className="row-arrow" />
                </RouteLink>
              </li>
            ))}
        </ul>
      </section>
    </>
  );
}

function Catalog({
  organization,
  suffix,
}: {
  organization: DemoOrganization;
  suffix: string;
}) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('todos');
  const term = query.trim().toLocaleLowerCase('pt-BR');
  const works = organization.works.filter(
    (work) =>
      (status === 'todos' || work.state === status) &&
      `${work.code} ${work.title} ${work.author}`.toLocaleLowerCase('pt-BR').includes(term),
  );

  return (
    <>
      <PageHeading title="Acervo" subtitle="Obras, materiais e preparação musical." />
      <section className="catalog" aria-labelledby="catalog-title">
        <div className="section-heading catalog-heading">
          <h2 id="catalog-title">Obras</h2>
          <span role="status">
            {works.length} {works.length === 1 ? 'resultado' : 'resultados'}
          </span>
        </div>
        <div className="toolbar">
          <label className="field field-search">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Buscar por obra ou compositor</span>
            <input
              type="search"
              placeholder="Buscar por obra ou compositor"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="field field-filter">
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span className="sr-only">Status da obra</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="todos">Todos os status</option>
              <option>Disponível</option>
              <option>Em preparação</option>
              <option>Rascunho</option>
            </select>
          </label>
        </div>
        {works.length ? (
          <table>
            <thead>
              <tr>
                <th scope="col">Obra</th>
                <th scope="col">Materiais</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {works.map((work) => (
                <tr key={work.code}>
                  <th scope="row">
                    <RouteLink href={`/demo/obra/${work.code}${suffix}`}>
                      <span className="tile-icon">
                        <FileMusic size={19} aria-hidden="true" />
                      </span>
                      <span className="work-title">
                        <strong>{work.title}</strong>
                        <span>
                          {work.code} · {work.author}
                        </span>
                      </span>
                    </RouteLink>
                  </th>
                  <td>{work.materials}</td>
                  <td>
                    <State state={work.state} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty">Nenhuma obra corresponde à busca ou ao filtro.</p>
        )}
      </section>
    </>
  );
}

function Work({ work, suffix }: { work: DemoWork; suffix: string }) {
  const [zoom, setZoom] = useState('normal');
  return (
    <>
      <RouteLink href={`/demo/repertorio${suffix}`} className="back-link">
        <ArrowLeft size={16} aria-hidden="true" /> Repertório
      </RouteLink>
      <PageHeading title={work.title} subtitle={`${work.author} · ${work.instrument}`}>
        <State state={work.state} />
      </PageHeading>
      <section className="viewer" aria-label="Visualizador de partitura">
        <div className="viewer-toolbar">
          <span>
            <FileMusic size={17} aria-hidden="true" /> {work.instrument} · 1 página
          </span>
          <label className="field">
            <span className="sr-only">Zoom da partitura</span>
            <select value={zoom} onChange={(event) => setZoom(event.target.value)}>
              <option value="normal">Ajustar</option>
              <option value="wide">Ampliar</option>
            </select>
          </label>
        </div>
        <div
          className="viewer-scroll"
          data-zoom={zoom}
          tabIndex={zoom === 'wide' ? 0 : undefined}
          role="region"
          aria-label="Partitura"
        >
          <Score work={work} />
        </div>
      </section>
    </>
  );
}

function Communications({ organization }: { organization: DemoOrganization }) {
  return (
    <>
      <PageHeading title="Comunicados" subtitle={organization.name} />
      <div className="communications">
        <article>
          <span className="message-label">
            <Bell size={16} aria-hidden="true" /> Comunicado
          </span>
          <h2>Ensaio geral de {organization.program}</h2>
          <p>Traga a parte do programa e chegue com antecedência para a montagem do palco.</p>
          <p className="message-meta">
            <CalendarDays size={16} aria-hidden="true" /> {organization.rehearsal}
          </p>
          <span className="state available">
            <CircleCheck size={14} aria-hidden="true" /> Ciência registrada no exemplo
          </span>
        </article>
        <article>
          <span className="message-label">
            <UsersRound size={16} aria-hidden="true" /> Enquete ilustrativa
          </span>
          <h2>Horário do ensaio de naipe</h2>
          <p>Opções apresentadas no protótipo</p>
          <ul className="poll-options">
            <li>Quarta-feira · 19h</li>
            <li>Quinta-feira · 20h</li>
          </ul>
          <p className="message-meta">
            <Clock3 size={16} aria-hidden="true" /> Prazo de exemplo até 16 de julho
          </p>
        </article>
      </div>
    </>
  );
}

function Access({ organization }: { organization: DemoOrganization }) {
  return (
    <>
      <PageHeading title="Acesso" subtitle="Estudo visual do login institucional." />
      <div className="access-grid">
        <section className="login-specimen" aria-labelledby="access-title">
          <span className="tile-icon">
            <LogIn aria-hidden="true" size={24} />
          </span>
          <h2 id="access-title">Entrar no Concentus</h2>
          <p>Prévia dos campos de autenticação.</p>
          <fieldset disabled>
            <legend className="sr-only">Campos ilustrativos</legend>
            <label>
              E-mail <input type="email" placeholder="nome@example.com" />
            </label>
            <label>
              Senha <input type="password" />
            </label>
            <button className="button" type="button">
              Entrar
            </button>
          </fieldset>
        </section>
        <section className="profiles" aria-labelledby="demo-profiles">
          <h2 id="demo-profiles">Perfis de exemplo</h2>
          <ul>
            {organization.profiles.map((profile) => (
              <li key={profile.name}>
                <span className="tile-icon">
                  <UsersRound size={18} aria-hidden="true" />
                </span>
                <span className="work-title">
                  <strong>{profile.name}</strong>
                  <span>{profile.role}</span>
                </span>
                {!profile.active && <span className="state draft">Inativo</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

export function Demo({
  path,
  organizationKey,
  appearance,
}: {
  path: string;
  organizationKey: keyof typeof organizations;
  appearance: AppearanceSettings;
}) {
  const organization: DemoOrganization = organizations[organizationKey];
  const suffix = organizationKey === 'aurora' ? '' : '?orquestra=horizonte';
  const work = path.startsWith('/demo/obra/')
    ? organization.works.find((item) => path === `/demo/obra/${item.code}`)
    : undefined;
  const active = path === '/demo' || work ? '/demo/repertorio' : path;
  const [previewPalette, setPreviewPalette] = useState('');
  const preset = resolvePalette(previewPalette || organization.preset);

  useLayoutEffect(() => {
    document.documentElement.dataset.palette = preset;
    return () => {
      delete document.documentElement.dataset.palette;
    };
  }, [preset]);

  const switchOrganization = (value: string) => {
    const next = organizationId(value);
    const nextPath = work ? '/demo/repertorio' : path;
    const nextSuffix = next === 'aurora' ? '' : '?orquestra=horizonte';
    navigate(nextPath + nextSuffix);
  };

  return (
    <div className="demo-shell">
      <aside className="sidebar" aria-label="Menu do protótipo">
        <Brand />
        <label className="organization-control">
          <span className="organization-icon" aria-hidden="true">
            {organization.initials}
          </span>
          <span className="sr-only">Orquestra fictícia</span>
          <select
            value={organizationKey}
            onChange={(event) => switchOrganization(event.target.value)}
          >
            {Object.entries(organizations).map(([id, item]) => (
              <option key={id} value={id}>
                {item.name}
              </option>
            ))}
          </select>
          <ChevronsUpDown className="organization-chevron" size={14} aria-hidden="true" />
        </label>
        <nav className="side-nav" aria-label="Seções do protótipo">
          {sections.map(({ label, href, icon: Icon }) => (
            <RouteLink
              key={href}
              href={href + suffix}
              aria-current={active === href ? 'page' : undefined}
            >
              <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
              <span>{label}</span>
            </RouteLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <BookOpen size={16} aria-hidden="true" /> Galeria S01
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <p>
            <span className="demo-indicator" /> Protótipo · Dados fictícios
          </p>
          <div className="topbar-controls">
            <label className="palette-control field">
              <span className="sr-only">Paleta de demonstração</span>
              <select
                value={previewPalette}
                onChange={(event) => setPreviewPalette(event.target.value)}
              >
                <option value="">Paleta da orquestra</option>
                <option value="concentus">Concentus</option>
                <option value="alto">Alto</option>
              </select>
              <ChevronDown size={13} aria-hidden="true" />
            </label>
            <AppearanceControl {...appearance} />
          </div>
        </header>
        <main id="conteudo" tabIndex={-1} className="workspace-main" key={path}>
          {active === '/demo/repertorio' &&
            (work ? (
              <Work work={work} suffix={suffix} />
            ) : (
              <Repertoire organization={organization} suffix={suffix} />
            ))}
          {path === '/demo/acervo' && <Catalog organization={organization} suffix={suffix} />}
          {path === '/demo/comunicados' && <Communications organization={organization} />}
          {path === '/demo/acesso' && <Access organization={organization} />}
          {!work && !sections.some((section) => section.href === active) && (
            <>
              <PageHeading
                title="Prévia indisponível"
                subtitle="Escolha uma seção para continuar."
              />
              <RouteLink className="button" href={`/demo/repertorio${suffix}`}>
                Voltar ao repertório
              </RouteLink>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
