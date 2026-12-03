# S06 — Estrutura musical

Status inicial: planejada. Marco: 0.4.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [R02 — Auditoria de identidade e isolamento](R02-identity-security-review.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

CRUD de naipes, instrumentos, vozes e cargos institucionais personalizáveis; associações coerentes, instrumentos opcionais, ordenação, validação, telas de gestão; definir nomes/normalização por contexto, relação instrumento/naipe/voz e política de desativação; pesquisa, filtros e ordenação conforme volume; ampliar dados de demonstração.

## Fora do escopo
Grupos e atribuições de músicos (S07), planos de obra, acervo.

## Requisitos e referências
IDs: MUS-001, MUS-002, AUT-001. [domain](../domain.md) · [product](../product.md) · [design](../design.md) · [testing](../testing.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Naipe sem instrumento funciona, voz pertence ao contexto correto, catálogo de instrumentos configurável, cargos não concedem autoridade, referências alheias são rejeitadas; desativação não corrompe vínculos; listagens e formulários com estados, confirmação e evidência visual.

## Verificações e evidências
CRUD, validação, duplicatas conforme regra, integridade referencial, permissões e cross-tenant; formulários e E2E de gestão. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Sol Médio para CRUD isolado; Sol Alto para revisão de relacionamentos.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S07 — Grupos, vínculos e atribuições padrão**; modelo **GPT-6.2 Sol Alto**; [contrato](S07-musical-memberships.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
