# R01 — Auditoria da fundação

Status inicial: planejada. Marco: 0.1.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [S02 — Engenharia, testes e qualidade](S02-engineering.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Revisar S01–S02 com diff e execução independente; procurar scripts que passam sem testar, cobertura enganosa, catálogo incompleto, CI com privilégios excessivos, lockfile, migração, design não aprovado, instruções inconsistentes. Verificar CI real, evidências de verificações e política de integração simplificada, revisão de arquivos sensíveis, catálogo por critérios atômicos, snapshots aprovados, demonstração isolada, harness de carga e qualidade do handoff.

Validar ENG-002: executar audit:repo, inspecionar relatórios, testar gate negativo, conferir exceções e classificação heurística; provar segurança de clean:generated somente em fixture descartável, sem remover evidências reais. Conferir retenção e registros de delegação, versão revisada e independência. S01-CV homologado não é reaberto por refinamentos opcionais; revisar integração, regressões e controles de qualidade. Seguir encerramento proporcional de development.md.

## Fora do escopo
Implementar identidade; corrigir código silenciosamente; alterar gates para aprovação.

## Requisitos e referências
IDs: AUD-FND-001. [development](../development.md) · [testing](../testing.md) · [architecture](../architecture.md) · [design](../design.md) · [security](../security.md).
Não editar produção; achados devem citar requisito, arquivo/linha, reprodução, severidade e correção proposta.

## Critérios de aceite
Achados classificados bloqueante/alto/médio/baixo com caminho, evidência, impacto e recomendação; comandos reproduzíveis; nenhum bloqueante/alto aberto para seguir, verificações aplicáveis comprovadas; proteção da main opcional, sem bloqueio por sua ausência. Correções em tarefa autorizada e reauditoria dos achados.

## Verificações e evidências
Reexecutar verify, catálogo e amostra negativa; conferir workflow, permissões e artefatos; conferir aprovação visual. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Astra Médio opcional apenas se conflito arquitetural relevante.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Humano decide correções e reauditoria; não avançar com achados bloqueantes/altos.
Próxima sessão (somente após homologação): **S03 — Identidade e autenticação**; modelo **GPT-6.2 Sol Extra**; [contrato](S03-identity.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
