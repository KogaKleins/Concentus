# R05 — Auditoria final de release

Status inicial: planejada. Marco: 1.0.0.
Modelo recomendado: **GPT-6.2 Astra Alto**.
Pré-requisito: [S16 — Fundação operacional e preparação de release](S16-operations-release.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Revisão independente de release candidata completa, requisitos, código, migrações, testes, segurança, dependências, operação, restore, UX e documentação; examinar evidências e reproduzir verificações em staging autorizado. Aplicar integralmente a Definition of Done de roadmap.md; verificar evidências de critérios atômicos, regressão visual, desempenho, atualização e corpus/dados sintéticos.

## Fora do escopo
Merge, tag, publicação, deploy, acesso a dados reais sem autorização.

## Requisitos e referências
IDs: AUD-REL-001. [security](../security.md) · [architecture](../architecture.md) · [product](../product.md) · [development](../development.md) · [testing](../testing.md) · [design](../design.md).
Não editar produção; achados devem citar requisito, arquivo/linha, reprodução, severidade e correção proposta.

## Critérios de aceite
Relatório de prontidão com achados e riscos residuais; nenhum bloqueante/alto em aberto; todos critérios atômicos ativos verificados, nenhum bloqueante/alto funcional ou de segurança conhecido em aberto, limites de desempenho e regressão visual demonstrados, evidência de restauração e aceite humano; conclusão recomendada aprovar ou bloquear; decisão de lançamento exclusivamente humana.

## Verificações e evidências
Verify completo, suites segurança/integração/E2E, catálogo, cobertura, mutação seletiva, backup/restore, migração de versão anterior, carga e smoke staging; declarar qualquer teste não executado. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Fallback Sol Extra; Ultra apenas diagnóstico específico. Não lançar automaticamente.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Humano decide correções e reauditoria; não avançar com achados bloqueantes/altos.
Fim do roteiro: não há próxima sessão automática. Aguardar autorização humana para lançamento.
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
