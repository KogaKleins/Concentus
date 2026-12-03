# S10 — Distribuição e publicação musical

Status inicial: planejada. Marco: 0.6.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [S09 — Infraestrutura de arquivos privados](S09-private-files.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Reutilizar serviço de públicos de S08 e versões de arquivos de S09, sem duplicar mecanismo. Públicos combináveis e deduplicados por organização, grupo, naipe, voz e membro; plano opcional com partes, fotografia editável da formação e atribuições específicas; resolver precedência aprovada, publicação/retirada, repertório pessoal mobile e painel de partes. Definir semântica de mudanças futuras (mudança de voz/naipe/vínculo, precedência de públicos individuais e coletivos) e snapshots antes de implementar. Definir eventos de publicação/retirada, persistência durável quando necessária e contrato para S11/S12/S14; sem prometer notificação antes de S14. Repertório com busca, filtros, ordenação e paginação; demo ponta a ponta.

## Fora do escopo
ACL genérica, publicação agendada, upload em lote, comunicação completa.

## Requisitos e referências
IDs: DIS-001, DIS-002, DIS-003, MUS-004, AUT-004, ACE-003. [domain](../domain.md) · [product](../product.md) · [security](../security.md) · [testing](../testing.md) · [design](../design.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Limite da biblioteca nunca ampliado; atribuição específica preservada ao mudar padrão; público global sem sala; partes faltantes detectadas, plano opcional; publicação só com arquivo válido; acesso de administração separado do consumo; retirada bloqueia acesso direto; sem regressão do limite de biblioteca; eventos consistentes com transação; desempenho de resolução e listagem medido.

## Verificações e evidências
TDD independente: públicos sobrepostos, voz padrão vs específica, grupo/naipes, rascunho, retirada, vínculo inativo, cross-tenant, concorrência, snapshot, mudanças de voz/naipe, rollback de evento, busca/listagem e E2E maestro→músico; mutação seletiva. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Testes Sol Extra; revisão independente Astra Médio antes da integração.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S11 — Gestão avançada do acervo**; modelo **GPT-6.2 Sol Alto**; [contrato](S11-bulk-versioning.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
