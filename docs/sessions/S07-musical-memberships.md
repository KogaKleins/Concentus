# S07 — Grupos, vínculos e atribuições padrão

Status inicial: planejada. Marco: 0.4.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [S06 — Estrutura musical](S06-musical-structure.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Grupos permanentes/temporários, associações de membros a naipes/grupos, instrumentos e múltiplas vozes, liderança contextual e atribuições padrão. UI administrativa e visualização do próprio vínculo. Definir consistência entre naipe, instrumento e voz e tratamento de desligamento; definir compatibilidade instrumento/naipe/voz antes do código. Busca, filtros e paginação dos membros/atribuições; demo com vários vínculos, líder contextual e membro sem instrumento.

## Fora do escopo
Plano específico por obra, comunicação, distribuição de arquivos.

## Requisitos e referências
IDs: MUS-001, MUS-003, MUS-004, AUT-002. [domain](../domain.md) · [product](../product.md) · [testing](../testing.md) · [design](../design.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Membro pode integrar vários contextos ou nenhum; liderança não extravasa escopo; atribuições incompatíveis e entre tenants rejeitadas; alterações padrão não introduzem efeitos retroativos; busca e seleção eficientes sem extrapolar escopo, com medições no perfil de referência aplicável.

## Verificações e evidências
Combinações válidas/inválidas, múltiplas vozes, membro sem instrumento, liderança cruzada, desligamento e reativação, autorização negativa e E2E. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Sol Alto; Sol Extra se houver concorrência/decisão de autorização.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S08 — Estrutura do acervo**; modelo **GPT-6.2 Sol Alto**; [contrato](S08-catalog.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
