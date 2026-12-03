# Arquitetura vigente

React + TypeScript + Vite (SPA responsiva) no frontend; NestJS + TypeScript no backend, monólito modular. PostgreSQL relacional, Kysely + driver pg, SQL-first. pnpm workspace simples; Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod. Roteamento SPA a definir em S01 (biblioteca adicional somente com aprovação). Contratos compartilhados para transporte, não exportar entidades de persistência como DTO. API HTTP, OpenAPI progressivo. Sem Next.js, ORM tradicional, microserviços, Nx/Turborepo ou Redis obrigatório.

## Temas e apresentação
CSS custom properties como fonte de tokens semânticos, integradas ao Tailwind e shadcn/ui; separar paleta de modo claro/escuro/system desde S01. Componentes não chumbam cores. Resolução de tema preparada para paletas institucionais futuras, sem banco/API/editor antecipados; validar dados e evitar vazamento de tema entre tenants. Contrato e critérios em [design.md](design.md).

## Limites
Módulos surgem conforme necessidade: identidade, organização, acervo, distribuição, comunicação, administração e serviços transversais. Cada tabela tem proprietário; escrita por API/serviço do módulo proprietário; consultas cruzadas somente leitura e autorizadas. Evitar ciclos e abstrações genéricas prematuras. Regra de negócio no backend, integridade no banco, interface nunca decide segurança.

Migrações SQL explícitas, sequenciais, imutáveis após integração; sem sincronização automática. Kysely tipado, constraints, FKs compostas quando necessário para integridade entre tenants, índices justificados, transações explícitas. RLS reforça isolamento institucional, não substitui autorização. Modelar apenas a entrega atual, não reproduzir as 54 tabelas antigas. Seeds sintéticos e separados de produção.

## Estrutura prevista
- apps/web, apps/api; packages/contracts; database/migrations e database/seeds; infra; docs; .github; compose.yaml; .env.example; pnpm-workspace.yaml; package.json. Criar diretórios quando úteis.
- Nginx serve SPA e proxy /api na mesma origem; HTTPS em produção; PostgreSQL e object storage internos; Docker Compose local e implantação compatível com servidor Linux único.
- Binários em armazenamento privado compatível S3, metadados e chaves opacas no PostgreSQL; provedor de armazenamento escolhido antes de upload real (S09). E-mail escolhido antes de enviar e-mails reais; hospedagem até S16.
- Quando necessário, pg-boss sobre PostgreSQL e worker separado; jobs críticos registrados atomicamente com a ação (ou outbox transacional equivalente aprovado), retry idempotente, tratamento de falha. SSE e Storybook adiados. PWA instalável, cache apenas assets estáticos, sem cache offline de dados privados.
- Dependências e versões suportadas verificadas no início da sessão; lockfile versionado. Decisões de arquitetura não previstas exigem aceite humano. Registrar só decisões com impacto real em docs/decisions/ quando necessárias.
