# S15 — Experiência integrada e refinamento

Status inicial: planejada. Marco: 1.0.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [R04 — Auditoria funcional integrada](R04-integrated-review.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Refinar design homologado, responsividade, navegação, componentes, estados, visualizador de partituras, acessibilidade WCAG 2.2 AA como objetivo, revisão de claro/escuro/system já disponíveis desde S01 e da consistência de tokens/paletas, PWA instalável com cache somente estático; revisar uso real mobile/tablet/desktop e feedback autorizado. Percorrer demonstração integrada com maestro e músico, revisar pesquisa/filtros/paginação, estados, mensagens, progresso, prevenção de duplicidade e retry; verificar que não existem controles essenciais sem implementação.

Validar fotografia de perfil implementada na S09 (CV02-D27/D44): inclusão, apresentação/fallback, alteração e remoção conforme contrato S09, privacidade, uso em diferentes dimensões e temas. Não criar novo recurso nesta sessão.

## Fora do escopo
Redesenhar identidade sem aprovação, offline privado, app nativo, funcionalidades novas.

## Requisitos e referências
IDs: UX-001. [design](../design.md) · [product](../product.md) · [testing](../testing.md) · [development](../development.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Fluxos completos coerentes com design; teclado, foco, contraste, leitores de tela em cenários críticos, mobile sem overflow; ambos os modos e paleta alternativa funcionam sem cores chumbadas ou vazamento de tema entre organizações; cache não retém conteúdo privado; capturas e validação humana de UX; regressão visual com referências aprovadas, ambos os temas e viewports de referência, revisão de árvore de acessibilidade, critérios atômicos e maturidade funcional comprovados.

## Verificações e evidências
Playwright em viewport mobile/desktop, testes de componentes e acessibilidade automatizada + manual, PWA/cache e regressão funcional/visual; medir tempos de UI e navegação conforme limites acordados. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Sol Médio para ajustes mecânicos; Sol Alto para revisão UX.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S16 — Fundação operacional e preparação de release**; modelo **GPT-6.2 Sol Extra**; [contrato](S16-operations-release.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
