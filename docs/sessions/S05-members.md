# S05 — Membros, convites e recuperação

Status inicial: planejada. Marco: 0.3.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [S04 — Multi-tenancy, RBAC e administração](S04-tenancy-authorization.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Convites vinculados a e-mail e tenant, consumo único/revogação, recuperação de senha, perfis por organização, desligamento e reativação; gestão de membros e convites na UI, pesquisa por nome/e-mail autorizado, filtros por status/papel, ordenação estável e paginação; confirmação de desligamento/revogação, reset seguro, estados e retry. Ampliar demo com membro inativo e convite sintético. Aprovar expiração e provedor real de e-mail se necessário; preservar autoria e impedir reativação de privilégios indevidos.

## Fora do escopo
Naipes, instrumentos, grupos, acervo, importação de perfis entre organizações.

## Requisitos e referências
IDs: ID-002, ORG-003, SEC-001, SEC-005. [domain](../domain.md) · [security](../security.md) · [product](../product.md) · [testing](../testing.md) · [design](../design.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Convite não transfere tenant, e-mail ou papel indevido; consumo atômico; reset revoga sessões conforme política; membro inativo perde acesso; perfis independentes e histórico de vínculo preservados; consultas autorizadas e paginadas, sem vazamento; verificar perfil de carga aplicável.

## Verificações e evidências
Concorrência de consumo, convites revogados/expirados/email errado, recuperação sem enumeração, token repetido, último admin protegido, reativação e isolamento; E2E convite e reset com serviço de teste, busca/filtros/paginação e inspeção visual. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Testes críticos Sol Extra; revisão independente Sol Extra; R02 obrigatório.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **R02 — Auditoria de identidade e isolamento**; modelo **GPT-6.2 Astra Médio**; [contrato](R02-identity-security-review.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
