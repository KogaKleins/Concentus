# R03 — Auditoria do núcleo musical

Status inicial: planejada. Marco: 0.6.0.
Modelo recomendado: **GPT-6.2 Astra Médio**.
Pré-requisito: [S11 — Gestão avançada do acervo](S11-bulk-versioning.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Auditar S06–S11, especialmente acesso direto a arquivos, RLS, públicos, snapshots, árvore de acervo, upload hostil, versões, falhas parciais e UX do músico. Exercitar fluxo completo com duas organizações e perfis diferentes, corpus licenciado/sintético, regressão visual, pesquisa/paginação e perfil de carga de referência; verificar reutilização do serviço de públicos, versões e contratos de eventos.

## Fora do escopo
Comunicação nova; alterações sem autorização; produção.

## Requisitos e referências
IDs: AUD-MUS-001. [domain](../domain.md) · [security](../security.md) · [product](../product.md) · [testing](../testing.md) · [design](../design.md).
Não editar produção; achados devem citar requisito, arquivo/linha, reprodução, severidade e correção proposta.

## Critérios de aceite
Relatório por requisito, evidência real e riscos; nenhum bloqueante/alto aberto; aceite de fluxo maestro→músico; testes de acesso direto e negativo efetivos; critérios atômicos e limites de desempenho comprovados.

## Verificações e evidências
Integração, E2E mobile/desktop, testes de scanner/storage e mutação seletiva de distribuição e autorização. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Fallback Sol Extra; Astra Alto apenas para achados difíceis.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Humano decide correções e reauditoria; não avançar com achados bloqueantes/altos.
Próxima sessão (somente após homologação): **S12 — Comunicados e ciência**; modelo **GPT-6.2 Sol Alto**; [contrato](S12-announcements.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
