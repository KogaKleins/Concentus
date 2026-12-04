# S03 — Identidade e autenticação

Status inicial: planejada. Marco: 0.2.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [R01 — Auditoria da fundação](R01-foundation-review.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Contas globais, cadastro, e-mail validado, credenciais Argon2id, login/logout, sessões server-side, expiração/rotação/revogação, CSRF, rate limit e UI de autenticação conforme design. Definir abstração de e-mail e provedor local de teste; e-mail real somente com provedor autorizado. Configurações da conta (perfil, segurança e preferência visual explícita; system por dispositivo), seeds sintéticos de contas. Sem autoelevação; sem administração antes de MFA em S04.

## Decisões aprovadas em 04/12/2026

1. Cadastro por convite, com identidade global independente dos vínculos institucionais. A S03 usa provisionamento local autorizado; a S05 liga o convite real. Nenhuma rota de cadastro público temporária.
2. Senhas de 15 a 128 caracteres, com espaços e gerenciadores de senhas, sem composição obrigatória ou expiração periódica. A detecção de senhas comuns ou comprometidas é proporcional e preserva a privacidade. Credenciais usam Argon2id.
3. Sessão comum com até 2 horas de inatividade e 12 horas de duração absoluta. A opção Manter conectado permite até 7 dias de inatividade e 30 dias de duração absoluta. A conta permite consultar e revogar sessões ativas. Operações sensíveis aplicáveis exigem reautenticação.
4. A conta sincroniza a preferência de aparência. Cada dispositivo resolve o modo Sistema localmente. A paleta institucional tem resolução independente.
5. Os presets ficam em `appearance/palettes/concentus.css`, `alto.css` e `ossa.css`, com tokens semânticos compartilhados em `tokens.css`. Preservar valores, fallback, precedência CSS e referências visuais homologadas.

## Fora do escopo
Organizações e RBAC, recuperação de senha (S05), convite, MFA administrativo (S04).

## Requisitos e referências
IDs: ID-001, SEC-001, SEC-002, SEC-005. [domain](../domain.md) · [security](../security.md) · [architecture](../architecture.md) · [testing](../testing.md) · [design](../design.md).
Consultar a [matriz de critérios atômicos da S03](S03-criteria.md).

## Critérios de aceite
Conta única por e-mail normalizado, conta não verificada não obtém sessão plena, sessão revogável, cookie seguro em produção, erros sem enumeração, CSRF bloqueia mutações, nenhum segredo logado; contratos/erros e UI validados; preferências e política de cadastro respeitadas, demo executável e screenshots nos temas.

## Verificações e evidências
TDD independente: cadastro duplicado concorrente, credenciais inválidas, token expirado/reutilizado, login sem verificação, CSRF, revogação, fixação de sessão, rate limit; integração PostgreSQL e E2E login/logout. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Agente de testes Sol Extra e revisão independente Sol Extra antes da integração.

Em 04/12/2026 o responsável aprovou estender o ambiente descartável do Playwright com PostgreSQL real para integrar o fluxo de autenticação ao gate da S02. A regressão visual e o processo de aprovação de snapshots continuam vigentes.

## Encerramento e transição

### Aceite visual

Em 04/12/2026, o responsável aprovou as 24 capturas do commit
`85994bd0e699dc60e5f8e62d0f90a26266047222`, sem ajustes estéticos. A evidência
cobre o início, a entrada, a verificação de e-mail e a conta, em 390×844,
768×1024 e 1440×900, nos modos claro e escuro. O arquivo
`artifacts/s03/fechamento/s03-24-capturas.zip` tem SHA-256
`42f2b0892f956bd0fa5ae35aa9a3a8f38dabe92532b9fe16d97a72571b53d26d`.

O responsável aceitou os parâmetros atuais do Argon2id e a lista local com
as limitações documentadas. Autorizou uma rodada focal de testes para
falha da caixa local, limite HTTP 413, recuperação da listagem de sessões
e falhas de credenciais.

No uso real, o responsável confirmou o funcionamento do modo Sistema em
dispositivo móvel. A preferência do navegador explicava a divergência
observada. No desktop, a resolução assíncrona da conta após recarregar
aplicava o foco ao conteúdo principal e disparava a indicação de foco.
O foco desse elemento passa a seguir a navegação e as ações explícitas
da pessoa, incluindo o link de salto. O aceite das capturas permanece
com a ressalva dessa correção pontual.

Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S04 — Multi-tenancy, RBAC e administração**; modelo **GPT-6.2 Sol Extra**; [contrato](S04-tenancy-authorization.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.

## Homologação humana

Em 04/12/2026, o responsável homologou integralmente a S03 no commit
[`c27f368`](https://github.com/KogaKleins/Concentus/commit/c27f3688c521c40381bf29c3250407ef6b6476dc)
e autorizou a integração do [PR #6](https://github.com/KogaKleins/Concentus/pull/6).
O [merge `cbb1118`](https://github.com/KogaKleins/Concentus/commit/cbb11186a73f29573bc8da62c7b9013d068b8f1a)
preserva o commit homologado e seu histórico na `main`.

O aceite inclui a [matriz de critérios](S03-criteria.md) e os quatro blocos
de encerramento aprovados pelo responsável.

- **Interface e acessibilidade.** Aceite das 24 capturas e da correção pontual
  de foco, com regressões de navegação e preservação dos 36 snapshots.
- **Testes de identidade.** Caixa local e integridade do provisionamento,
  resposta HTTP 413, recuperação da listagem de sessões e falhas de Argon2id
  e de hash malformado. A ampliação da lista local de senhas e a instrumentação
  dos subprocessos permanecem registradas para avaliação na [R02](R02-identity-security-review.md).
- **Recursos Docker.** Identificação por execução, isolamento, limpeza
  seletiva e evidências de sucesso, falha, interrupção e concorrência.
- **Decisões arquiteturais.** O [PR #7](https://github.com/KogaKleins/Concentus/pull/7)
  foi encerrado após a inclusão da decisão sobre Caddy no PR #6. O commit
  original `ac86c30` foi incorporado como `72c71d4`, com registro na
  [ADR 0001](../decisions/0001-caddy.md) e no
  [comentário de encerramento](https://github.com/KogaKleins/Concentus/pull/7#issuecomment-7422205654).
  A preferência de hospedagem e a
  compatibilidade Linux amd64 e arm64 constam da [ADR 0002](../decisions/0002-production-platform.md).
  A implantação permanece reservada à S16.

O `pnpm verify` local do commit homologado aprovou as 14 etapas, com 58 testes
Vitest e 25 Playwright, sem skips. A revalidação focal independente em
GPT-6.2 Sol Extra aprovou o delta consolidado. O
[CI do PR](https://github.com/KogaKleins/Concentus/actions/runs/47392830851)
e o [CI de integração na main](https://github.com/KogaKleins/Concentus/actions/runs/47410555113)
registram as verificações no GitHub.

Os relatórios, as capturas e os manifestos permanecem em `artifacts/s03/`,
conforme a [política de retenção](../development.md#higiene-e-ciclo-de-vida-do-repositório).
A S04 aguarda nova autorização do responsável.
