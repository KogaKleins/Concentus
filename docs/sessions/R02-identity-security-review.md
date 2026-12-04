# R02 — Auditoria de identidade e isolamento

Status inicial: planejada. Marco: 0.3.0.
Modelo recomendado: **GPT-6.2 Astra Médio**.
Pré-requisito: [S05 — Membros, convites e recuperação](S05-members.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Auditar S03–S05, incluindo política de entrada aprovada, critérios atômicos, duas organizações sintéticas, configuração de conta, limpeza de cache/tema ao trocar tenant e evidências de UI: autenticação, recuperação, MFA, sessão, CSRF, rate limit, autorização, isolamento, RLS, transações, convites, proteção do último admin, logs. Ler regras, código e testes; executar com papéis reais. Usar Stryker seletivo em regras críticas quando compatível; documentar sobreviventes.

## Fora do escopo
Implementar funcionalidades posteriores; acesso a produção; corrigir sem autorização.

## Requisitos e referências
IDs: AUD-ID-001. [security](../security.md) · [domain](../domain.md) · [testing](../testing.md) · [architecture](../architecture.md).
Não editar produção; achados devem citar requisito, arquivo/linha, reprodução, severidade e correção proposta.

## Critérios de aceite
Relatório por requisito e evidência reproduzível; nenhum bloqueante/alto aberto; risco residual explicitado para humano; casos negativos e concorrência executados, não apenas análise estática.

## Verificações e evidências
Testes de segurança, integração, E2E e mutação seletiva; tentar cross-tenant, ausência de contexto, sessão revogada, autoelevação e corrida de convites. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Fallback Sol Extra; Astra Alto apenas se investigação justificar.

Na auditoria, avaliar se a ampliação da lista local de senhas bloqueadas
justifica o custo de manutenção e como instrumentar a cobertura dos
subprocessos HTTP, do CLI e do navegador. Registrar o ganho de evidência, o impacto de
privacidade e o custo para o CI antes de propor mudanças.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Humano decide correções e reauditoria; não avançar com achados bloqueantes/altos.
Próxima sessão (somente após homologação): **S06 — Estrutura musical**; modelo **GPT-6.2 Sol Alto**; [contrato](S06-musical-structure.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
