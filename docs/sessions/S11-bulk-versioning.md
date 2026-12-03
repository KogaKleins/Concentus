# S11 — Gestão avançada do acervo

Status inicial: planejada. Marco: 0.6.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [S10 — Distribuição e publicação musical](S10-distribution.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Upload múltiplo, resultados por item, associação manual e sugestão determinística por nome/aliases, revisão antes de publicação, publicação em lote, versões retidas/restauração auditada, histórico e progresso. Aprovar política de retenção antes de exclusão real.

## Fora do escopo
IA para classificação, upload retomável, autosave avançado, exclusão irreversível sem política.

## Requisitos e referências
IDs: ACE-004, ACE-005, ACE-003, DIS-003. [domain](../domain.md) · [security](../security.md) · [design](../design.md) · [testing](../testing.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Falha por item não cancela indevidamente todo lote; sugestões ambíguas pedem revisão; nenhum auto-publicar; retries idempotentes; versão vigente consistente e restauração autorizada; arquivo antigo não vaza ao músico.

## Verificações e evidências
Associação, aliases ambíguos, falhas parciais/retries, lote concorrente, versionamento, autorização e E2E upload/publicação. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Sol Extra para concorrência e armazenamento; R03 obrigatório.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Humano revisa diff, testes e autoriza integração; não faça merge.
Próxima sessão (somente após homologação): **R03 — Auditoria do núcleo musical**; modelo **GPT-6.2 Astra Médio**; [contrato](R03-musical-core-review.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
