# S16 — Fundação operacional e preparação de release

Status inicial: planejada. Marco: 1.0.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [S15 — Experiência integrada e refinamento](S15-experience.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Compose de implantação, Caddy como servidor estático e proxy reverso HTTPS conforme [decisão de implantação](../decisions/0001-caddy.md), configuração de provedores aprovada, segredo e privilégios, backup criptografado e restauração de banco+objetos, logs/observabilidade, rate limits, runbook de incidentes e atualização/rollback; validar RPO/RTO, retenção e privacidade com humano. Executar perfis de referência e estresse seletivo com limites acordados, ambiente e métricas registrados; testar migração da versão anterior com dados e objetos preservados, rollback operacional/restore, observabilidade e falha de conexão. Preparar candidata à release sem deploy, conforme Definition of Done do roadmap.

Validar a [referência de hospedagem e plataformas](../decisions/0002-production-platform.md).
Construir e testar os artefatos de produção nativamente em Linux AMD64 e
ARM64, confirmar disponibilidade e condições da oferta e comprovar a
restauração a partir de backup externo criptografado em ambiente
autorizado. Medir o dimensionamento preferencial antes de atribuir
capacidade operacional.

Para a administração inicial, documentar a origem da conta global verificada
que será usada no bootstrap de uma instalação vazia. Antes da implantação,
avaliar a recuperação operacional extraordinária em caso de perda de todos os
fatores e códigos e preservar autorização e auditoria conforme as
[decisões da S04](S04-planning.md#bloco-2--bootstrap-mfa-e-recuperação).

## Fora do escopo
Deploy ou release automática, dados reais, mudanças de infraestrutura não autorizadas.

## Requisitos e referências
IDs: OPS-001, SEC-006, SEC-007. [architecture](../architecture.md) · [security](../security.md) · [development](../development.md) · [testing](../testing.md) · [product](../product.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Ambiente de staging isolado reproduzível; restauração demonstrada e reconciliada, nenhuma porta sensível pública, TLS, renovação de certificados, headers, roteamento SPA/API na mesma origem, confiança restrita nos cabeçalhos encaminhados pelo proxy, ausência de cache público de respostas privadas, health, rollback e segredos; critérios atômicos ativos com evidência e estados de maturidade; carga e atualização/rollback comprovados; validação com usuários autorizados antes de 1.0.

## Verificações e evidências
Smoke de implantação, backup/restore, migração com dados anteriores, rollback, carga de referência e estresse seletivo, segurança integrada, E2E, catálogo, cobertura, dependências e migração; não declarar produção pronta sem evidências. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: R05 obrigatório; revisão operacional independente.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **R05 — Auditoria final de release**; modelo **GPT-6.2 Astra Alto**; [contrato](R05-release-review.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
