# S12 — Comunicados e ciência

Status inicial: planejada. Marco: 0.7.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [R03 — Auditoria do núcleo musical](R03-musical-core-review.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Comunicados, rascunho/publicação, público segmentado reutilizando serviço comum de S08/S10 (sem limite de biblioteca, com escopo institucional/contextual), anexos seguros, prioridades, fixação, confirmação explícita de ciência; painel de pendências autorizado, UI mobile e desktop, busca/filtros/ordenação/paginação, estados e retry seguro; demo com comunicados de dois tenants. Reutilizar contratos de eventos iniciados em S10 para S14 sem simular entrega de notificações.

## Fora do escopo
Enquetes (S13), entrega de notificações (S14), comentários/reação/anonimato, agendamento e expiração automática.

## Requisitos e referências
IDs: COM-001, COM-002, DIS-001. [product](../product.md) · [domain](../domain.md) · [security](../security.md) · [design](../design.md) · [testing](../testing.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Gestor publica no escopo, públicos deduplicados, anexo herda segurança e público, abrir comunicado não confirma ciência; uma confirmação válida por membro, não destinatário bloqueado; consultas autorizadas e evento consistente com transação; desempenho de listagem medido conforme perfil aplicável.

## Verificações e evidências
TDD: público sobreposto, vínculo inativo, acesso direto, anexo privado, confirmação idempotente/concorrente; E2E publicação e ciência. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Sol Extra para testes de autorização/concorrência.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S13 — Enquetes essenciais**; modelo **GPT-6.2 Sol Alto**; [contrato](S13-polls.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
