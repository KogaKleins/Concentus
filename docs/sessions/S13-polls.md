# S13 — Enquetes essenciais

Status inicial: planejada. Marco: 0.7.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [S12 — Comunicados e ciência](S12-announcements.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Enquete associada a comunicado, opções, voto único alterável enquanto aberta, prazo opcional, resultados e encerramento manual/por prazo; política de visibilidade/privacidade aprovada antes de implementação; UI clara para votação e resultados, estados, erro e retry seguro sem voto duplicado; demo com enquete aberta, encerrada e não elegível.

## Fora do escopo
Voto múltiplo, anonimato avançado, pesquisas independentes complexas.

## Requisitos e referências
IDs: COM-003, COM-001. [domain](../domain.md) · [product](../product.md) · [security](../security.md) · [testing](../testing.md) · [design](../design.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Somente membro elegível vota; um voto ativo, alteração substitui e não duplica, prazo/encerramento bloqueia alteração, resultados consistentes e respeitam privacidade aprovada; critérios atômicos de elegibilidade/concorrência e evidência visual nos dois temas.

## Verificações e evidências
TDD independente Sol Extra: voto concorrente, alteração, encerramento simultâneo, prazo/fuso, não elegível, isolamento, resultado agregado; E2E voto e encerramento; mutação seletiva. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Revisão independente Sol Extra.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S14 — Notificações e processamento assíncrono**; modelo **GPT-6.2 Sol Alto**; [contrato](S14-notifications.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
