# R01 — Auditoria da fundação

Status: homologada em 03/12/2026. Marco: 0.1.0.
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

## Homologação humana

Em 03/12/2026, o responsável homologou integralmente a R01, aceitou as duas
correções e a revalidação focal e autorizou a integração do
[PR #5](https://github.com/KogaKleins/Concentus/pull/5). A entrega entrou na
`main` por [merge commit `2d77d14`](https://github.com/KogaKleins/Concentus/commit/2d77d14880c7a61ba8d9cdd63bc72173eff24d7d),
com o commit `2ff471f` do PR preservado no histórico.

- **ENG-001.10.** O catálogo separa a homologação histórica da automação
  atual. As contraprovas confirmaram a aprovação do caso íntegro e a reprovação
  de skip, ausência de execução, omissão completa e matriz parcial.
- **ENG-001.11 e ENG-002.4.** Duas medições sucessivas gravaram arquivos
  independentes e preservaram os hashes da primeira medição e do histórico da
  S02. O comando também recusou sobrescrita de um destino ocupado.
- **AUD-FND-001.** O `pnpm verify` local passou com 34 testes Vitest e 20
  Playwright, sem skips. A revalidação focal em contexto novo e somente
  leitura, solicitada com GPT-6.2 Sol Extra, concluiu sem achados no delta.
  Os 36 snapshots homologados foram conferidos por hash.

O [CI do PR](https://github.com/KogaKleins/Concentus/actions/runs/47235899644)
passou e publicou o
[artefato da entrega](https://github.com/KogaKleins/Concentus/actions/runs/47235899644/artifacts/15789087780).
O [CI de integração na main](https://github.com/KogaKleins/Concentus/actions/runs/47236767800)
está vinculado ao commit de merge.
Os resultados RED/GREEN, o registro da revalidação e os relatórios locais
foram preservados em `artifacts/r01/`, conforme a
[política de retenção](../development.md#higiene-e-ciclo-de-vida-do-repositório).
A S03 aguarda início explícito pelo responsável.
