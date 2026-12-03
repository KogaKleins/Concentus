# S02 — Engenharia, testes e qualidade

Status: homologada integralmente em 03/12/2026. Marco: 0.1.0.
[Registro de homologação e evidências](../roadmap.md#homologação-da-s02).
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [S01 — Fundação técnica e direção visual](S01-foundation.md) homologada e [S01-CV — Consolidação do Design System](S01-CV-design-system.md) homologado e integrado.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

ESLint/Prettier, strict, Vitest, Testing Library, Testcontainers PostgreSQL, Playwright; migrações SQL e Kysely, contratos Zod/OpenAPI iniciais; CI mínimo e relatórios, catálogo automático a partir de descoberta e resultados reais, scripts verify; preparar modelo de relatório de entrega, opcionalmente PR template. Configurar CI para push na main e PR, sem exigir ruleset. Configurar critérios atômicos com evidências manuais/automatizadas e agregação de IDs pais, regressão visual Playwright com referências aprovadas, harness de carga conforme testing.md, seeds/fixtures determinísticos iniciais e comandos documentados.

## Engenharia sustentável e ordem de execução
Manter S02 como um único contrato, sem novas sessões principais. Trabalhar por blocos verificáveis: (1) lint/formatação, tipos, comandos e testes unitários/componentes; (2) banco descartável, Kysely/migrações e contratos; (3) Playwright, regressão visual, catálogo e carga inicial; (4) higiene, auditoria estrutural, limpeza segura e CI/verify, integrando verificações assim que disponíveis; (5) relatório e handoff. Ordem interna ajustável por dependência técnica, sem expandir escopo. Modelo principal Sol Alto; subagentes opcionais segundo development.md; revisão formal R01 Sol Extra, em nova sessão.

Implementar a política de higiene de development.md e testing.md: pnpm audit:repo, pnpm clean:generated, caminhos descartáveis, retenção e exceções justificadas. Avaliar ferramentas candidatas (Knip, jscpd, dependency-cruiser ou equivalentes) e escolher o conjunto mínimo necessário; versões compatíveis fixadas no lockfile, sem novas dependências redundantes. Não iniciar refatoração ampla, nem excluir código com base em alerta isolado. Implementar gates determinísticos e triagem dos heurísticos. Manter as referências visuais canônicas e as evidências de S01-CV até R01/aceite e prazo de retenção aplicável.

## Fora do escopo
Tabelas de todos os domínios; autenticação; mutation testing completo; checks fictícios ou stubs.

## Requisitos e referências
IDs: ENG-001, ENG-002 (higiene e sustentabilidade estrutural). [development](../development.md) · [testing](../testing.md) · [architecture](../architecture.md) · [security](../security.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

A [matriz de execução da S02](S02-criteria.md) relaciona cenários e evidências a cada critério.

## Critérios de aceite
Scripts ativos executam ferramentas reais; CI demonstra falha e sucesso controlados; catálogo identifica critério ativo sem evidência, skip, falha e pai parcialmente validado; snapshots estáveis e alterações exigem revisão; harness registra ambiente e medidas reproduzíveis; migração inicial e rollback operacional testável em banco descartável; relatório coverage e Playwright trace; CI real validado em push e PR quando aplicável; artefatos não contêm segredo.

### Critérios mínimos ENG-002
- ENG-002.1: audit:repo executa análise real, cobre as classes descritas em testing.md, distingue falha de ferramenta, violação determinística, candidato heurístico e exceção; relatório reproduzível e não destrutivo. Provar casos positivos e negativos e triagem da baseline.
- ENG-002.2: clean:generated simula por padrão, aplica somente lista explícita de caminhos regeneráveis seguros, recusa caminhos externos/symlinks, rastreados, arquivos desconhecidos e evidências protegidas; fixture descartável comprova preservação e remoção seletiva. Não integrar limpeza a verify/CI.
- ENG-002.3: verify/CI executam auditoria estrutural conforme política, falha controlada demonstra gate real, relatórios gerados são ignorados e não contêm segredos. Exceções específicas, com motivo e condição de revisão; sem limiar arbitrário de duplicação.
- ENG-002.4: relatório de encerramento inclui higiene, retenção, delegações reais e pendências; README documenta comandos, localização e finalidade, sem duplicar políticas. Não declarar ferramenta implementada antes da execução comprovada.

## Verificações e evidências
Fixtures do catálogo (pass/fail/skip/ausência/duplicados/pai parcial/evidência manual); teste controlado de regressão visual e carga inicial; integração real com PostgreSQL; teste de migração de banco limpo; E2E smoke; validação de CI e instalação congelada. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: R01 independente obrigatório; Sol Extra.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **R01 — Auditoria da fundação**; modelo **GPT-6.2 Sol Extra**; [contrato](R01-foundation-review.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.

## Baseline visual
Usar a [referência homologada da S01-CV](S01-CV-design-system.md#transição-para-s02), seus critérios VIS e suas evidências para configurar CI, catálogo e regressão visual Playwright. Preservar marca, iconografia, tokens e componentes; não recriar a identidade. Incluir as três paletas e os dois modos, foco/teclado, dispositivos de referência, ausência do Lab na produção e testes negativos de atualização indevida de snapshots. R01 audita o conjunto.
