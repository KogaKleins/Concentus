# S14 — Notificações e processamento assíncrono

Status inicial: planejada. Marco: 0.7.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [S13 — Enquetes essenciais](S13-polls.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Reutilizar contratos de eventos de S10–S12 e infraestrutura assíncrona já existente (se houver). Caixa interna com filtros, paginação e estados, destinatários/eventos, leitura, deduplicação, notificações de publicação e mudanças pertinentes; pg-boss/worker se necessário e aprovado no escopo, job/outbox atômico, retries, idempotência, tratamento de falha; autorização ao abrir recurso. Definir e testar marco de ativação: não notificar retrospectivamente eventos anteriores por padrão; replay somente explícito, autorizado e deduplicado. Após ativação, eventos críticos duráveis. Não introduzir SSE sem decisão. Ampliar demo com notificações lidas/não lidas.

## Fora do escopo
Push externo, e-mail de marketing, SSE, templates avançados.

## Requisitos e referências
IDs: COM-004, COM-001, ACE-003, SEC-003. [domain](../domain.md) · [architecture](../architecture.md) · [security](../security.md) · [testing](../testing.md) · [design](../design.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Eventos críticos não se perdem após commit; repetição não duplica; rollback não gera notificação; worker usa contexto correto; leitura não equivale a ciência; recurso revogado continua inacessível; nenhum aviso antigo indevido após ativação; listagens autorizadas e metas de desempenho medidas.

## Verificações e evidências
Integração com PostgreSQL/worker real, falha e retry, marco de ativação e replay autorizado, concorrência, dedup, rollback, isolamento, leitura e E2E. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Sol Extra para testes transacionais; R04 obrigatório.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **R04 — Auditoria funcional integrada**; modelo **GPT-6.2 Sol Extra**; [contrato](R04-integrated-review.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
