# S03 — Identidade e autenticação

Status inicial: planejada. Marco: 0.2.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [R01 — Auditoria da fundação](R01-foundation-review.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Antes do código, aprovar cadastro público ou por convite (se convite for escolhido, S03 cria identidade por fluxo local autorizado e S05 liga convite real, sem rota pública temporária), política de senha, duração de sessão e sincronização de preferências. Contas globais, cadastro, e-mail validado, credenciais Argon2id, login/logout, sessões server-side, expiração/rotação/revogação, CSRF, rate limit e UI de autenticação conforme design. Definir abstração de e-mail e provedor local de teste; e-mail real somente com provedor autorizado. Configurações da conta (perfil, segurança e preferência visual explícita; system por dispositivo), seeds sintéticos de contas. Sem autoelevação; sem administração antes de MFA em S04.

## Fora do escopo
Organizações e RBAC, recuperação de senha (S05), convite, MFA administrativo (S04).

## Requisitos e referências
IDs: ID-001, SEC-001, SEC-002, SEC-005. [domain](../domain.md) · [security](../security.md) · [architecture](../architecture.md) · [testing](../testing.md) · [design](../design.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Conta única por e-mail normalizado, conta não verificada não obtém sessão plena, sessão revogável, cookie seguro em produção, erros sem enumeração, CSRF bloqueia mutações, nenhum segredo logado; contratos/erros e UI validados; preferências e política de cadastro respeitadas, demo executável e screenshots nos temas.

## Verificações e evidências
TDD independente: cadastro duplicado concorrente, credenciais inválidas, token expirado/reutilizado, login sem verificação, CSRF, revogação, fixação de sessão, rate limit; integração PostgreSQL e E2E login/logout. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Agente de testes Sol Extra e revisão independente Sol Extra antes da integração.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S04 — Multi-tenancy, RBAC e administração**; modelo **GPT-6.2 Sol Extra**; [contrato](S04-tenancy-authorization.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
