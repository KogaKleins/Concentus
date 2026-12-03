# S02 — Engenharia, testes e qualidade

Status inicial: planejada. Marco: 0.1.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [S01 — Fundação técnica e direção visual](S01-foundation.md) homologada e [S01-CV — Consolidação do Design System](S01-CV-design-system.md) homologado e integrado.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

ESLint/Prettier, strict, Vitest, Testing Library, Testcontainers PostgreSQL, Playwright; migrações SQL e Kysely, contratos Zod/OpenAPI iniciais; CI mínimo e relatórios, catálogo automático a partir de descoberta e resultados reais, scripts verify; preparar modelo de relatório de entrega, opcionalmente PR template. Configurar CI para push na main e PR, sem exigir ruleset. Configurar critérios atômicos com evidências manuais/automatizadas e agregação de IDs pais, regressão visual Playwright com referências aprovadas, harness de carga conforme testing.md, seeds/fixtures determinísticos iniciais e comandos documentados.

## Fora do escopo
Tabelas de todos os domínios; autenticação; mutation testing completo; checks fictícios ou stubs.

## Requisitos e referências
IDs: ENG-001. [development](../development.md) · [testing](../testing.md) · [architecture](../architecture.md) · [security](../security.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Scripts ativos executam ferramentas reais; CI demonstra falha e sucesso controlados; catálogo identifica critério ativo sem evidência, skip, falha e pai parcialmente validado; snapshots estáveis e alterações exigem revisão; harness registra ambiente e medidas reproduzíveis; migração inicial e rollback operacional testável em banco descartável; relatório coverage e Playwright trace; CI real validado em push e PR quando aplicável; artefatos não contêm segredo.

## Verificações e evidências
Fixtures do catálogo (pass/fail/skip/ausência/duplicados/pai parcial/evidência manual); teste controlado de regressão visual e carga inicial; integração real com PostgreSQL; teste de migração de banco limpo; E2E smoke; validação de CI e instalação congelada. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: R01 independente obrigatório; Sol Extra.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **R01 — Auditoria da fundação**; modelo **GPT-6.2 Sol Extra**; [contrato](R01-foundation-review.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.

## Baseline visual
S01-CV deve estar homologado antes desta sessão. Usar seus critérios atômicos, evidências e capturas aprovadas como entrada para configurar CI, catálogo e regressão visual Playwright. Preservar marca, iconografia, tokens e componentes; não recriar a identidade. Incluir as três paletas e os dois modos, foco/teclado, dispositivos de referência, ausência do Lab na produção e testes negativos de atualização indevida de snapshots. R01 audita o conjunto.
