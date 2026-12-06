# S04 — Multi-tenancy, RBAC e administração

Status inicial: planejada. Marco: 0.3.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [S03 — Identidade e autenticação](S03-identity.md) homologada.
Planejamento aprovado pelo responsável em 04/12/2026. A execução foi autorizada e a homologação humana permanece pendente.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Organizações, vínculos iniciais, papéis predefinidos cumulativos e autorização no servidor. Administração de plataforma com TOTP, bootstrap de uso único, reautenticação e recuperação por códigos. Administração institucional com desativação, reativação e proteção concorrente do último admin em cada escopo. RLS com papel de execução não privilegiado, funções SQL restritas, contexto transacional e auditoria crítica de consulta operacional. A UI administrativa usa o Design System, com rotas institucionais por UUID, contexto independente por aba e descarte de dados e cache na troca. Configurações institucionais incluem nome, monograma, preset e status sob a matriz aprovada. A demonstração usa dois tenants sintéticos reais no banco e papéis distintos. Detalhes e parâmetros constam dos [quatro blocos aprovados](S04-planning.md).

## Fora do escopo
Editor de papéis, pesos, impersonação, convites, recuperação de senha, gestão musical, editor de paletas, upload de logotipos, persistência de último tenant, interface dedicada de auditoria e recuperação operacional extraordinária de MFA.

## Requisitos e referências
IDs de domínio e segurança: ORG-001, ORG-002, AUT-001, AUT-002, SEC-002, SEC-003, SEC-005. As verificações de engenharia aplicam ENG-001 à entrega. [Domínio](../domain.md) · [Segurança](../security.md) · [Arquitetura](../architecture.md) · [Design](../design.md) · [Desenvolvimento](../development.md) · [Testes](../testing.md).

## Critérios de aceite
Admin não-MFA não executa ação de plataforma; papéis não atravessam tenant; último admin não pode ser removido nem sob concorrência; admin de plataforma não ganha acesso rotineiro ao conteúdo; RLS bloqueia tenant incorreto e contexto ausente; desativação revoga acesso; troca de organização limpa estado/cache e tema institucional; configuração autorizada e listagens paginadas.

O admin institucional pode persistir o identificador de Concentus, Alto ou OSSA na própria organização. Concentus é padrão e fallback. O fluxo real comprova autorização, persistência e isolamento da paleta, com modo individual da conta e tokens homologados. A [matriz de aceite](S04-criteria.md) especifica os critérios atômicos, as negações, as corridas, a auditoria e os limites de carga aprovados.

## Verificações e evidências
Executar TDD para controles críticos, com PostgreSQL real e conexões independentes nos cenários concorrentes. Registrar RED antes da implementação, GREEN e resultados de refatoração quando aplicáveis. Exercitar migração desde a `002`, integração HTTP, Playwright, acessibilidade, regressão visual e carga autenticada. Alimentar o catálogo com critérios e resultados reais. Executar `pnpm verify` e listar expressamente verificações inexistentes, falhas ou não executadas.

Testes de aceite críticos em sessão independente com **GPT-6.2 Sol Extra**. Revisão independente com **GPT-6.2 Astra Médio** antes da integração.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S05 — Membros, convites e recuperação**; modelo **GPT-6.2 Sol Alto**; [contrato](S05-members.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
