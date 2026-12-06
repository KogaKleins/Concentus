# Arquitetura vigente

React + TypeScript + Vite (SPA responsiva) no frontend; NestJS + TypeScript no backend, monólito modular. PostgreSQL relacional, Kysely + driver pg, SQL-first. pnpm workspace simples; Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod. Roteamento SPA a definir em S01 (biblioteca adicional somente com aprovação). Contratos compartilhados para transporte, não exportar entidades de persistência como DTO. API HTTP, OpenAPI progressivo. Sem Next.js, ORM tradicional, microserviços, Nx/Turborepo ou Redis obrigatório.

## Temas e apresentação
CSS custom properties como fonte de tokens semânticos, integradas ao Tailwind e shadcn/ui. Componentes consomem os tokens semânticos. Na S04, as configurações autorizadas da organização persistem somente o identificador de um preset homologado como dado de aparência. A interface resolve esse identificador com os tokens e a preferência individual de modo já existentes, com fallback Concentus e isolamento na troca de contexto. Contrato e critérios em [design.md](design.md).

## Limites
Módulos surgem conforme necessidade: identidade, organização, acervo, distribuição, comunicação, administração e serviços transversais. Cada tabela tem proprietário; escrita por API/serviço do módulo proprietário; consultas cruzadas somente leitura e autorizadas. Evitar ciclos e abstrações genéricas prematuras. Regra de negócio no backend, integridade no banco, interface nunca decide segurança.

Migrações SQL explícitas, sequenciais, imutáveis após integração; sem sincronização automática. Kysely tipado, constraints, FKs compostas quando necessário para integridade entre tenants, índices justificados, transações explícitas. RLS reforça isolamento institucional, não substitui autorização. Modelar apenas a entrega atual, não reproduzir as 54 tabelas antigas. Seeds sintéticos e separados de produção.

Na S04, a API reutiliza sua conexão com privilégios mínimos. A descoberta
dos próprios vínculos e as operações globais usam funções SQL restritas. As
operações institucionais recebem contexto de tenant somente na transação e
revalidam autorização após os locks aplicáveis. As fronteiras e garantias
estão no [planejamento da S04](sessions/S04-planning.md#bloco-4--fronteiras-no-banco-revogação-auditoria-e-carga).

## Contratos entre entregas
- S08 cria modelo e serviço único de públicos segmentados (organização/grupo/naipe/voz/membro), valida mesmo tenant, deduplicação e limite de biblioteca; público ausente em descendente herda, restrição explícita não amplia. Sem publicar/servir consumo musical até S10. S10 reutiliza e especializa esse serviço com atribuições por obra, fotografia, acesso efetivo; S12 reutiliza para comunicados (sem limite de biblioteca, mas com escopo institucional/contextual).
- S09 representa material separado de versão de arquivo, relação imutável com blob e ponteiro vigente; inicial apenas uma versão, sem UI de histórico. Acesso técnico inicialmente só para gestor autorizado no escopo, sem consumo musical, sempre bloqueado durante quarentena. S10 habilita publicação e consumo autorizado; S11 acrescenta substituição, retenção e restauração sem remodelar o núcleo.
- Processamento assíncrono confiável entra quando necessário (inclusive S09), usando pg-boss/worker ou outbox transacional aprovado; não aguardar S14 nem duplicar infraestrutura. S10 define eventos de publicação/retirada e S11/S12 reusam contratos; antes de S14, registrar evento durável quando necessário e não prometer notificação. S14 define marco de ativação: sem disparar retrospectivamente avisos antigos por padrão; replay explícito autorizado, deduplicado e testado. Não perder eventos após ativação. Registrar decisões de contrato e compatibilidade no código/testes.
- A S03 sincroniza a preferência explícita de aparência pela conta. O modo Sistema é resolvido em cada dispositivo e a paleta institucional é independente da preferência.
- API com paginação limitada, ordenação determinística e filtros autorizados, erros consistentes e operações repetíveis seguras. Verificar custos das consultas e volume sintético conforme testing.md.

## Estrutura prevista
- apps/web, apps/api; packages/contracts; database/migrations e database/seeds; infra; docs; .github; compose.yaml; .env.example; pnpm-workspace.yaml; package.json. Criar diretórios quando úteis.
- Caddy serve a SPA compilada e encaminha /api na mesma origem, com HTTPS e gerenciamento automático de certificados em produção; PostgreSQL, API e object storage internos; Docker Compose local e implantação compatível com servidor Linux único. A configuração e a validação operacionais entram na S16, conforme [decisão de implantação](decisions/0001-caddy.md).
- A hospedagem preferencial inicial é Oracle Cloud Always Free. A produção deve ser portátil e nativa em `linux/amd64` e `linux/arm64`, conforme a [decisão de plataforma](decisions/0002-production-platform.md). O Playwright visual permanece em `linux/amd64`.
- Binários em armazenamento privado compatível S3, metadados e chaves opacas no PostgreSQL; provedor de armazenamento escolhido antes de upload real (S09). E-mail escolhido antes de enviar e-mails reais; hospedagem até S16.
- Quando necessário, pg-boss sobre PostgreSQL e worker separado; jobs críticos registrados atomicamente com a ação (ou outbox transacional equivalente aprovado), retry idempotente, tratamento de falha. SSE e Storybook adiados. PWA instalável, cache apenas assets estáticos, sem cache offline de dados privados.
- Dependências e versões suportadas verificadas no início da sessão; lockfile versionado. Decisões de arquitetura não previstas exigem aceite humano. Registrar só decisões com impacto real em docs/decisions/ quando necessárias.
