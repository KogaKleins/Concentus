import { useLayoutEffect, useState } from 'react';
import { AppearanceControl, type AppearanceSettings } from '../appearance/AppearanceControl';
import { palettes, resolvePalette, type PaletteId } from '../appearance/theme';
import { Brand, RouteLink } from '../ui';
import { MusicalIcon, musicalIcons, type MusicalIconName } from './index';
import lightLogo from './brand/concentus-claro.svg?url';
import darkLogo from './brand/concentus-escuro.svg?url';
import symbol from './brand/simbolo-escuro.svg?url';
import {
  Button,
  Field,
  TextInput,
  Select,
  TextArea,
  Checkbox,
  Status,
  Notice,
  PageHeading,
  Table,
  EmptyState,
  Progress,
  ConfirmAction,
  Tabs,
} from './index';
import './lab.css';

const chapters = [
  ['overview', 'Visão geral'],
  ['identity', 'Identidade'],
  ['colors', 'Cores'],
  ['type', 'Tipografia'],
  ['dimensions', 'Dimensões'],
  ['icons', 'Iconografia'],
  ['components', 'Componentes'],
  ['patterns', 'Padrões e layouts'],
  ['responsive', 'Responsividade'],
  ['accessibility', 'Acessibilidade'],
] as const;
type Chapter = (typeof chapters)[number][0];
const groups = [
  ['domain', 'Domínio musical'],
  ['family', 'Famílias instrumentais'],
  ['instrument', 'Instrumentos'],
] as const;
const colors = [
  ['background', 'Fundo'],
  ['surface', 'Superfície'],
  ['foreground', 'Texto'],
  ['muted-foreground', 'Texto secundário'],
  ['primary', 'Ação'],
  ['primary-foreground', 'Texto da ação'],
  ['accent', 'Fundo de destaque'],
  ['accent-foreground', 'Destaque'],
  ['border', 'Borda'],
  ['input', 'Contorno de controle'],
  ['ring', 'Foco'],
  ['success', 'Sucesso'],
  ['warning', 'Atenção'],
  ['destructive', 'Perigo'],
  ['sidebar', 'Navegação'],
  ['sidebar-foreground', 'Texto de navegação'],
  ['paper', 'Papel da partitura'],
  ['ink', 'Tinta da partitura'],
] as const;
const scale = ['xs', 'sm', 'base', 'lg', 'xl', 'title', 'page'] as const;
const spacing = [
  'space',
  'space-2',
  'space-3',
  'space-4',
  'space-5',
  'space-6',
  'space-8',
  'space-12',
] as const;
const sizes = ['sm', 'md', 'lg'] as const;
function normalized(s: string) {
  return s
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

export default function DesignLab({
  appearance,
  contentRef,
}: {
  appearance: AppearanceSettings;
  contentRef: (element: HTMLElement | null) => void;
}) {
  const [palette, setPalette] = useState<PaletteId>('ossa');
  const [density, setDensity] = useState('comfortable');
  const [chapter, setChapter] = useState<Chapter>('overview');
  const [size, setSize] = useState(32);
  const [iconQuery, setIconQuery] = useState('');
  const [workQuery, setWorkQuery] = useState('');
  const [feedback, setFeedback] = useState('Escolha uma ação ilustrativa.');
  const [progress, setProgress] = useState(45);
  const [width, setWidth] = useState(390);
  useLayoutEffect(() => {
    document.documentElement.dataset.palette = palette;
    return () => {
      delete document.documentElement.dataset.palette;
    };
  }, [palette]);
  const matching = (Object.keys(musicalIcons) as MusicalIconName[]).filter((name) =>
    normalized(`${name} ${musicalIcons[name].label}`).includes(normalized(iconQuery)),
  );

  const works = [
    { code: '055', title: 'Adeste Fideles', state: 'Publicado', tone: 'success' },
    { code: '056', title: 'Gloria', state: 'Em preparação', tone: 'warning' },
  ] as const;
  const matchingWorks = works.filter((row) =>
    normalized(`${row.code} ${row.title}`).includes(normalized(workQuery)),
  );

  function sampleTable(rows: readonly (typeof works)[number][] = works) {
    if (!rows.length) return <EmptyState>Nenhuma obra encontrada.</EmptyState>;
    return (
      <Table>
        <caption className="sr-only">Obras de exemplo</caption>
        <thead>
          <tr>
            <th scope="col">Catálogo</th>
            <th scope="col">Obra</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.code}>
              <td>{row.code}</td>
              <td>{row.title}</td>
              <td>
                <Status tone={row.tone}>{row.state}</Status>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    );
  }

  function sampleForm() {
    return (
      <form
        className="ds-lab-form"
        onSubmit={(event) => {
          event.preventDefault();
          setFeedback('Formulário validado. Nenhum dado salvo.');
        }}
      >
        <Field label="Título da obra" help="Use o nome pelo qual a obra será encontrada.">
          <TextInput required placeholder="Ex.: Adeste Fideles" />
        </Field>
        <Field label="Naipe">
          <Select>
            <option>Trompetes</option>
            <option>Violinos</option>
          </Select>
        </Field>
        <Field label="Observações">
          <TextArea placeholder="Informações para preparação musical" />
        </Field>
        <Field label="Número de catálogo" error="Exemplo de erro: número já utilizado.">
          <TextInput defaultValue="055" />
        </Field>
        <Checkbox defaultChecked>Exibir na lista de preparação (exemplo)</Checkbox>
        <div className="ds-row">
          <Button type="submit">Salvar exemplo</Button>
          <Button variant="secondary" type="reset">
            Limpar
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="ds-lab" data-density={density}>
      <header className="ds-lab-header">
        <Brand darkSurface />
        <span>Design Lab · 1.0</span>
        <div className="ds-row">
          <Field label="Paleta">
            <Select value={palette} onChange={(e) => setPalette(resolvePalette(e.target.value))}>
              {Object.entries(palettes).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Densidade">
            <Select value={density} onChange={(e) => setDensity(e.target.value)}>
              <option value="comfortable">Confortável</option>
              <option value="compact">Compacta</option>
            </Select>
          </Field>
          <AppearanceControl {...appearance} />
        </div>
      </header>
      <div className="ds-lab-shell">
        <nav className="ds-lab-nav" aria-label="Capítulos do Design System">
          <RouteLink href="/">Voltar ao início</RouteLink>
          {chapters.map(([id, label]) => (
            <button
              type="button"
              key={id}
              aria-current={chapter === id ? 'page' : undefined}
              onClick={() => {
                setChapter(id);
              }}
            >
              {label}
            </button>
          ))}
          <RouteLink href="/demo">Protótipos S01</RouteLink>
        </nav>
        <main className="ds-lab-main" id="conteudo" tabIndex={-1} ref={contentRef}>
          <PageHeading
            title={chapters.find(([id]) => id === chapter)?.[1] ?? 'Design Lab'}
            subtitle="Catálogo de desenvolvimento — componentes reais, operações ilustrativas."
          />
          {chapter === 'overview' && (
            <>
              <section className="ds-lab-panel">
                <h2>Identidade em harmonia</h2>
                <p>
                  Fundamentos, marca, 24 ícones musicais, componentes e padrões compartilhados. Três
                  paletas, cada uma com variantes clara e escura; densidade de demonstração
                  independente.
                </p>
                <p>
                  Escolha um capítulo e experimente a mesma interface em outras paletas. O catálogo
                  não é uma aplicação institucional.
                </p>
                <Notice tone="warning" title="Uso interno">
                  Não publicar o Design Lab em produção. Os exemplos não persistem dados de
                  orquestras.
                </Notice>
              </section>
              <section className="ds-lab-panel">
                <h2>Primeiro, reutilizar</h2>
                <p>
                  Utilize os tokens semânticos e os componentes exportados pelo Design System;
                  ícones de domínio pelo MusicalIcon. Novos padrões são acrescentados à galeria
                  apenas quando necessários.
                </p>
              </section>
            </>
          )}
          {chapter === 'identity' && (
            <section className="ds-lab-panel">
              <h2>Marca e símbolo</h2>
              <div className="ds-brand-grid">
                <div className="ds-brand-light">
                  <img src={lightLogo} alt="Marca para superfície clara" />
                </div>
                <div className="ds-brand-dark">
                  <img src={darkLogo} alt="Marca para superfície escura" />
                </div>
                <div className="ds-brand-dark">
                  <img className="ds-brand-symbol" src={symbol} alt="Símbolo do Concentus" />
                </div>
              </div>
              <p>
                Não deformar, recortar, aplicar efeitos ou substituir por ícone de biblioteca. As
                variantes seguem a superfície, não uma escolha aleatória de cor.
              </p>
            </section>
          )}
          {chapter === 'colors' && (
            <section className="ds-lab-panel">
              <h2>Tokens semânticos</h2>
              <div className="ds-swatches">
                {colors.map(([key, label]) => (
                  <div key={key}>
                    <div className="ds-swatch" style={{ background: `var(--${key})` }} />
                    <strong>{label}</strong>
                    <code>--{key}</code>
                  </div>
                ))}
              </div>
              <p>
                As paletas fornecem valores; os componentes utilizam o significado de cada cor.
                Estados também precisam de texto ou símbolo, não somente cor.
              </p>
            </section>
          )}
          {chapter === 'type' && (
            <section className="ds-lab-panel">
              <h2>Escala tipográfica</h2>
              <p>Instrument Sans para operação; Instrument Serif para títulos editoriais.</p>
              <div className="ds-type-list">
                {scale.map((key) => (
                  <div key={key}>
                    <code>--text-{key}</code>
                    <span
                      style={{
                        fontSize: `var(--text-${key})`,
                        fontFamily:
                          key === 'title' || key === 'page'
                            ? 'var(--font-editorial)'
                            : 'var(--font-ui)',
                      }}
                    >
                      Música em harmonia
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
          {chapter === 'dimensions' && (
            <section className="ds-lab-panel">
              <h2>Ritmo espacial</h2>
              <div className="ds-space-list">
                {spacing.map((key) => (
                  <div key={key}>
                    <code>--{key}</code>
                    <span style={{ inlineSize: `var(--${key})` }} />
                  </div>
                ))}
              </div>
              <h2>Alturas de controle</h2>
              <div className="ds-row">
                {sizes.map((value) => (
                  <Button
                    key={value}
                    size={value}
                    variant="secondary"
                    onClick={() => setFeedback(`Tamanho ${value} selecionado.`)}
                  >
                    {value.toUpperCase()}
                  </Button>
                ))}
              </div>
              <p>
                Experimente a densidade no cabeçalho; controles de toque preservam altura
                confortável. Ajustes de movimento respeitam a preferência por movimento reduzido.
              </p>
            </section>
          )}
          {chapter === 'icons' && (
            <>
              <div className="ds-row ds-lab-controls">
                <Field label="Pesquisar ícone">
                  <TextInput
                    value={iconQuery}
                    onChange={(e) => setIconQuery(e.target.value)}
                    placeholder="Ex.: trompete"
                    type="search"
                  />
                </Field>
                <Field label="Tamanho">
                  <Select value={size} onChange={(e) => setSize(Number(e.target.value))}>
                    {[16, 20, 24, 32, 48].map((n) => (
                      <option key={n} value={n}>
                        {n} px
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <p className="sr-only" role="status">
                {matching.length === 1
                  ? '1 ícone encontrado.'
                  : `${matching.length} ícones encontrados.`}
              </p>
              {groups.map(([group, title]) => {
                const names = matching.filter((n) => musicalIcons[n].group === group);
                return names.length ? (
                  <section className="ds-lab-panel" key={group}>
                    <h2>{title}</h2>
                    <div className="ds-icon-grid">
                      {names.map((n) => (
                        <div className="ds-icon-cell" key={n}>
                          <MusicalIcon name={n} size={size} />
                          <strong>{musicalIcons[n].label}</strong>
                          <code>{n}</code>
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null;
              })}
              {!matching.length && <EmptyState>Nenhum ícone corresponde à busca.</EmptyState>}
            </>
          )}
          {chapter === 'components' && (
            <section className="ds-lab-panel">
              <h2>Controles e estados</h2>
              <div className="ds-lab-examples">
                <div>
                  <h3>Botões</h3>
                  <div className="ds-row">
                    <Button onClick={() => setFeedback('Nova obra — exemplo.')}>Nova obra</Button>
                    <Button variant="secondary" onClick={() => setFeedback('Editar — exemplo.')}>
                      Editar
                    </Button>
                    <Button variant="quiet" onClick={() => setFeedback('Ação discreta — exemplo.')}>
                      Detalhes
                    </Button>
                    <ConfirmAction
                      title="Excluir exemplo?"
                      description="Nenhum dado real será alterado."
                      onConfirm={() => setFeedback('Exclusão simulada.')}
                    />
                    <Button disabled>Indisponível</Button>
                    <Button busy>Aguarde</Button>
                  </div>
                  <h3>Estado e feedback</h3>
                  <div className="ds-row">
                    <Status tone="success">Publicado</Status>
                    <Status tone="warning">Em preparação</Status>
                    <Status>Rascunho</Status>
                    <Status tone="danger">Falha</Status>
                  </div>
                  <Notice tone="success" title="Material validado">
                    Exemplo de confirmação.
                  </Notice>
                  <Notice tone="danger" title="Falha no envio">
                    Revise o arquivo e tente novamente.
                  </Notice>
                  <Progress label="Envio simulado" value={progress} />
                  <Button
                    variant="secondary"
                    onClick={() => setProgress((p) => (p >= 100 ? 0 : Math.min(100, p + 15)))}
                  >
                    Avançar progresso
                  </Button>
                </div>
                <div>
                  <h3>Campos e validação</h3>
                  {sampleForm()}
                </div>
                <div>
                  <h3>Tabela</h3>
                  {sampleTable()}
                </div>
                <div>
                  <h3>Abas e estado vazio</h3>
                  <Tabs
                    items={[
                      {
                        label: 'Conteúdo',
                        content: <EmptyState>2 materiais disponíveis.</EmptyState>,
                      },
                      {
                        label: 'Vazio',
                        content: <EmptyState>Nenhum material encontrado.</EmptyState>,
                      },
                    ]}
                  />
                </div>
              </div>
            </section>
          )}
          {chapter === 'patterns' && (
            <>
              <section className="ds-lab-panel">
                <h2>Listagem administrativa</h2>
                <div className="ds-lab-toolbar">
                  <Field label="Pesquisa">
                    <TextInput
                      placeholder="Buscar obra..."
                      type="search"
                      value={workQuery}
                      onChange={(e) => setWorkQuery(e.target.value)}
                    />
                  </Field>
                  <Button onClick={() => setFeedback('Nova obra — exemplo.')}>Nova obra</Button>
                </div>
                <p className="sr-only" role="status">
                  {matchingWorks.length === 1
                    ? '1 obra encontrada.'
                    : `${matchingWorks.length} obras encontradas.`}
                </p>
                {sampleTable(matchingWorks)}
                <p>
                  Exemplo de composição. Paginação e consultas reais são implementadas nos
                  respectivos domínios.
                </p>
              </section>
              <section className="ds-lab-panel">
                <h2>Formulário e navegação</h2>
                {sampleForm()}
                <div className="ds-row">
                  <RouteLink href="/demo/acervo">Acervo desktop</RouteLink>
                  <RouteLink href="/demo/repertorio">Repertório mobile</RouteLink>
                  <RouteLink href="/demo/acesso">Acesso</RouteLink>
                  <RouteLink href="/demo/comunicados">Comunicados</RouteLink>
                </div>
              </section>
            </>
          )}
          {chapter === 'responsive' && (
            <section className="ds-lab-panel">
              <h2>Composição sob largura limitada</h2>
              <Field label="Largura da área de exemplo">
                <Select value={width} onChange={(e) => setWidth(Number(e.target.value))}>
                  <option value={390}>390 px</option>
                  <option value={768}>768 px</option>
                  <option value={1440}>1440 px</option>
                </Select>
              </Field>
              <div
                className="ds-preview-scroll"
                role="region"
                aria-label="Prévia com rolagem horizontal"
                tabIndex={0}
              >
                <div className="ds-preview-frame" style={{ width }}>
                  <h3>Meu repertório</h3>
                  <Notice title="Próximo ensaio">Concerto de Inverno · Dados fictícios</Notice>
                  {sampleTable()}
                  <Button onClick={() => setFeedback('Partitura — exemplo.')}>
                    Abrir partitura
                  </Button>
                </div>
              </div>
              <p>
                Esta área simula restrição de largura, não a viewport real do navegador. Valide
                390×844, 768×1024 e 1440×900 no navegador com a galeria e os protótipos.
              </p>
              <RouteLink href="/demo/repertorio">Abrir protótipo real</RouteLink>
            </section>
          )}
          {chapter === 'accessibility' && (
            <section className="ds-lab-panel">
              <h2>Verificações de interação</h2>
              <p>
                Use Tab e Shift+Tab, setas nas abas, Escape no diálogo e o seletor de aparência. O
                foco deve permanecer visível e retornar ao acionador do diálogo.
              </p>
              <Tabs
                label="Verificação de teclado"
                items={[
                  { label: 'Primeira', content: <EmptyState>Primeiro painel</EmptyState> },
                  {
                    label: 'Segunda',
                    content: (
                      <ConfirmAction
                        title="Confirmação de teste"
                        description="Experimente Escape e o retorno do foco."
                        onConfirm={() => setFeedback('Confirmação de exemplo.')}
                      />
                    ),
                  },
                ]}
              />
              <Field
                label="E-mail"
                help="Campo com erro vinculado pelo aria-describedby."
                error="Formato inválido."
              >
                <TextInput type="email" defaultValue="exemplo" />
              </Field>
              <p>
                Contraste, árvore de acessibilidade, zoom, toque e movimento reduzido exigem
                verificação real; este catálogo não é certificação.
              </p>
            </section>
          )}
          <p role="status" className="ds-lab-note">
            {feedback}
          </p>
          <p className="ds-lab-note">
            Catálogo exclusivamente de desenvolvimento · Nenhuma operação institucional real.
          </p>
        </main>
      </div>
    </div>
  );
}
