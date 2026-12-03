# S04 — Multi-tenancy, RBAC e administração

Status inicial: planejada. Marco: 0.3.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [S03 — Identidade e autenticação](S03-identity.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Organizações, vínculos iniciais, contexto ativo, papéis predefinidos acumuláveis, RBAC e capacidades, admin plataforma com MFA obrigatório, bootstrap seguro, admin organização, desativação/reativação, proteção do último admin, auditoria crítica; RLS com papel não privilegiado e contexto transacional, integração da UI administrativa. Definir matriz de operações implementadas, bootstrap do primeiro admin, recuperação MFA, identificação de tenant nas URLs e troca de contexto com humano antes da implementação. Configurações da organização (nome/símbolo, status e gestão autorizada), seletor de organização que limpa contexto e caches anteriores; seeds reais de dois tenants sintéticos e papéis distintos.

## Fora do escopo
Editor de papéis, pesos, impersonação, convites e gestão musical.

## Requisitos e referências
IDs: ORG-001, ORG-002, AUT-001, AUT-002, SEC-002, SEC-003, SEC-005. [domain](../domain.md) · [security](../security.md) · [architecture](../architecture.md) · [testing](../testing.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Admin não-MFA não executa ação de plataforma; papéis não atravessam tenant; último admin não pode ser removido nem sob concorrência; admin de plataforma não ganha acesso rotineiro ao conteúdo; RLS bloqueia tenant incorreto e contexto ausente; desativação revoga acesso; troca de organização limpa estado/cache e tema institucional; configuração autorizada e listagens paginadas.

## Verificações e evidências
TDD e integração real: duas organizações, leitura/escrita por ID alheio, pool/contexto residual, papel de banco real, autoelevação, admin concorrente, MFA e revogação, E2E troca de organização, inclusive cache anterior, acesso direto e configurações. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Testes independentes Sol Extra; revisão Astra Médio antes da integração.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S05 — Membros, convites e recuperação**; modelo **GPT-6.2 Sol Alto**; [contrato](S05-members.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
