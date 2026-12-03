# R04 — Auditoria funcional integrada

Status inicial: planejada. Marco: 0.7.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [S14 — Notificações e processamento assíncrono](S14-notifications.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Revisar S12–S14 e interação com acervo, membros e distribuição; buscar falhas de elegibilidade, vazamentos, duplicidade, concorrência e efeitos assíncronos; verificar enquetes, ciência, ativação de notificações, reaproveitamento de jobs/eventos, catálogo atômico, demo integrada e regressão visual; verificar limites de carga aplicáveis.

## Fora do escopo
Adicionar recursos de comunicação avançada; corrigir sem autorização.

## Requisitos e referências
IDs: AUD-INT-001. [domain](../domain.md) · [product](../product.md) · [security](../security.md) · [testing](../testing.md) · [design](../design.md).
Não editar produção; achados devem citar requisito, arquivo/linha, reprodução, severidade e correção proposta.

## Critérios de aceite
Relatório de achados, evidências e requisitos sem testes; nenhum bloqueante/alto aberto; regressão integrada executada; critérios ativos comprovados e nenhum aviso retrospectivo indevido.

## Verificações e evidências
E2E fluxo completo, testes de votação, autorização e notificações, mutação seletiva; coverage e catálogo. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Escalar Astra Médio se houver conflitos de concorrência entre domínios.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Humano decide correções e reauditoria; não avançar com achados bloqueantes/altos.
Próxima sessão (somente após homologação): **S15 — Experiência integrada e refinamento**; modelo **GPT-6.2 Sol Alto**; [contrato](S15-experience.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
