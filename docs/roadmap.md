# Roteiro oficial de execução — Concentus

16 sessões de implementação (S01–S16), cinco auditorias formais (R01–R05), total de 21 marcos planejados. Cada sessão é um pacote de trabalho, não um único commit nem garantia de caber em um contexto. Auditorias e revisões independentes adicionais de mudanças críticas são proporcionais à criticidade. A sequência abaixo é a ordem efetiva, incluindo auditorias intercaladas.

## Como começar no VS Code
1. Atualizar checkout local da main. Ler AGENTS.md e este roteiro. Proteção da main e PR são opcionais; S02 configura CI para push e PR e R01 verifica as evidências.
2. Abrir sessão nova com o modelo indicado, main ou branch própria e contrato específico em docs/sessions. Usar o prompt padrão abaixo. S01 inclui refinamento da direção B aprovada, claro/escuro/system e troca de paleta por tokens desde o início; aprovação humana dos valores finais e layouts antes de homologar.
3. Agente lê contexto, planeja, prepara critérios/testes, implementa, verifica e entrega relatório. Para regras críticas, autor dos testes de aceite e revisor são sessões independentes; humano aprova critérios. Não autorizar produção.
4. Revisar diff, resultados CI e evidências; corrigir achados na mesma sessão se localizado, em sessão diagnóstica se bloqueado. Agente pode integrar na main após verificações e revisões aplicáveis; humano registra aceite da sessão. Não iniciar próximo contrato com bloqueante, verificação obrigatória ausente ou requisito pendente.
5. Abrir nova conversa seguindo o próximo ID e modelo indicados no relatório. Não reutilizar conversas de outras sessões como fonte de verdade.

## Checkpoint visual anterior à S02
A S01 permanece homologada. O [complemento S01-CV](sessions/S01-CV-design-system.md) consolida a identidade, os tokens, os componentes e o Design Lab e serviu de referência para a S02.

## Checkpoint visual posterior à S04 — CV02
A S04 permanece homologada. Antes da S05, executar a [CV02 — Design System 2.0](sessions/CV02-design-system-2.md). As 39 deliberações foram aprovadas pelo responsável em 10/12/2026 (38 integrais, D05.2 com ressalva). O primeiro retorno está autorizado **somente para auditoria e planejamento** conforme o [contrato de retorno](sessions/CV02-retorno-agente.md). Não iniciar implementação ou S05 sem autorização humana posterior. A CV02 é complemento visual, não uma nova sessão S numerada nem auditoria formal R; preserva os 21 marcos originais.

## Ordem e modelo exatos

| ID | Marco | Objetivo | Modelo recomendado | Estado |
|---|---|---|---|---|
| [S01](sessions/S01-foundation.md) | 0.1.0 | Fundação técnica e direção visual | GPT-6.2 Sol Alto | Homologada |
| [S02](sessions/S02-engineering.md) | 0.1.0 | Engenharia, testes e qualidade | GPT-6.2 Sol Alto | Homologada |
| [R01](sessions/R01-foundation-review.md) | 0.1.0 | Auditoria da fundação | GPT-6.2 Sol Extra | Homologada |
| [S03](sessions/S03-identity.md) | 0.2.0 | Identidade e autenticação | GPT-6.2 Sol Extra | Homologada |
| [S04](sessions/S04-tenancy-authorization.md) | 0.3.0 | Multi-tenancy, RBAC e administração | GPT-6.2 Sol Extra | Homologada |
| [CV02](sessions/CV02-design-system-2.md) | Complemento visual pós-S04 | Design System 2.0; primeiro retorno diagnóstico | GPT-6.2 Sol Extra | Deliberações aprovadas; auditoria/planejamento autorizados; implementação não autorizada |
| [S05](sessions/S05-members.md) | 0.3.0 | Membros, convites e recuperação | GPT-6.2 Sol Alto | Planejada |
| [R02](sessions/R02-identity-security-review.md) | 0.3.0 | Auditoria de identidade e isolamento | GPT-6.2 Astra Médio | Planejada |
| [S06](sessions/S06-musical-structure.md) | 0.4.0 | Estrutura musical | GPT-6.2 Sol Alto | Planejada |
| [S07](sessions/S07-musical-memberships.md) | 0.4.0 | Grupos, vínculos e atribuições padrão | GPT-6.2 Sol Alto | Planejada |
| [S08](sessions/S08-catalog.md) | 0.5.0 | Estrutura do acervo | GPT-6.2 Sol Alto | Planejada |
| [S09](sessions/S09-private-files.md) | 0.5.0 | Infraestrutura de arquivos privados | GPT-6.2 Sol Extra | Planejada |
| [S10](sessions/S10-distribution.md) | 0.6.0 | Distribuição e publicação musical | GPT-6.2 Sol Extra | Planejada |
| [S11](sessions/S11-bulk-versioning.md) | 0.6.0 | Gestão avançada do acervo | GPT-6.2 Sol Alto | Planejada |
| [R03](sessions/R03-musical-core-review.md) | 0.6.0 | Auditoria do núcleo musical | GPT-6.2 Astra Médio | Planejada |
| [S12](sessions/S12-announcements.md) | 0.7.0 | Comunicados e ciência | GPT-6.2 Sol Alto | Planejada |
| [S13](sessions/S13-polls.md) | 0.7.0 | Enquetes essenciais | GPT-6.2 Sol Alto | Planejada |
| [S14](sessions/S14-notifications.md) | 0.7.0 | Notificações e processamento assíncrono | GPT-6.2 Sol Alto | Planejada |
| [R04](sessions/R04-integrated-review.md) | 0.7.0 | Auditoria funcional integrada | GPT-6.2 Sol Extra | Planejada |
| [S15](sessions/S15-experience.md) | 1.0.0 | Experiência integrada e refinamento | GPT-6.2 Sol Alto | Planejada |
| [S16](sessions/S16-operations-release.md) | 1.0.0 | Fundação operacional e preparação de release | GPT-6.2 Sol Extra | Planejada |
| [R05](sessions/R05-release-review.md) | 1.0.0 | Auditoria final de release | GPT-6.2 Astra Alto | Planejada |

## Política de seleção
Sol Alto padrão para módulos completos. Sol Médio para CRUD/formulários/testes simples dentro de uma tarefa delimitada; Sol Leve para ajustes mecânicos. Sol Extra para implementação e testes críticos, RLS, sessão e concorrência. Astra Médio para R02/R03 (auditorias de segurança e núcleo musical), Astra Alto para R05 (auditoria final); não usar Astra em todos os PRs. R01 e R04 usam Sol Extra, escalando Astra Médio quando necessário. Ultra somente para diagnóstico excepcional com hipótese e escopo. Se Astra indisponível, Sol Extra independente; registrar substituição. Nomes/níveis seguem o seletor do usuário; não pressupõem paridade de custos, disponibilidade ou benchmark. A recomendação é ajustável pelo humano, não pelo agente silenciosamente.

## Checkpoints de decisões (sem novas sessões)
Agrupar dúvidas estruturais no início da sessão afetada; humano decide, agente registra no contrato, testes e documento vigente. S01: paleta final, tipografia e composição; decisões técnicas rotineiras seguem autonomia delimitada. S03: cadastro público ou por convite, política de senha, sessões e preferências de conta. S04: bootstrap/admin inicial, recuperação MFA, identificação por URL e troca de contexto. S05: expiração de convite e reset. S06–S07: consistência entre instrumentos, naipes, vozes e vínculos. S08: movimentação/exclusão/recuperação, visibilidade de rascunhos e limite de biblioteca. S09: formatos/tamanhos, acesso/download e provedor. S10: fotografia, precedência, mudanças posteriores de vínculo/voz e eventos. S11: retenção de versões. S13: privacidade e visibilidade de resultados. S14: ativação de notificações. S16: provedores de produção, retenção, RPO/RTO, privacidade e validação com usuários. Não antecipar decisões desnecessárias; não inventar as que afetam negócio/segurança.

## Quando parar ou dividir
Três tentativas consecutivas sem progresso material na mesma falha: parar, evidenciar hipóteses e propor diagnóstico. Nova decisão estrutural, ampliação relevante de domínio, contradição ou contexto insuficiente: bloquear parte afetada, solicitar decisão e criar novo pacote somente com aprovação. Não dividir CRUDs relacionados sem motivo, nem fundir etapas de segurança distintas. Uma sessão pode gerar vários commits/PRs; aceite é por critérios, não por volume. Não avançar automaticamente.

## Sustentabilidade e limites de revisão
A higiene é parte do encerramento de toda sessão, conforme development.md e testing.md; S02 implementa ENG-002, os comandos audit:repo e clean:generated e a integração de análise ao verify/CI. As auditorias existentes incluem foco estrutural proporcional: R01 valida ferramentas, retenção e gates; R02 revisa duplicação de serviços e dependências; R03 analisa acoplamento e código morto no núcleo; R04 revisa consistência entre módulos e dívida acumulada; R05 confirma limpeza de release e evidências protegidas. Não adicionar auditorias principais.
Uma conversa principal por contrato, subagentes opcionais delimitados conforme development.md; R01–R05 independentes. Correções e revalidação focal não avançam automaticamente para outro contrato. Um ciclo ordinário de correção/revalidação; se permanecer bloqueio real, obter decisão humana para ampliação. Achados opcionais aceitos explicitamente não impedem avanço; critérios obrigatórios e riscos bloqueantes/altos permanecem vinculantes. Relatório inclui higiene e delegações; a aprovação humana permanece obrigatória.

## Prompt padrão (copiar no VS Code)
> Execute a sessão [ID] do Concentus conforme docs/roadmap.md. Leia AGENTS.md, o contrato da sessão e referências. Verifique pré-requisitos, branch e estado do código. Defina critérios e testes antes de implementar; siga a separação de funções para tarefas críticas. Execute somente o escopo autorizado. Não altere requisitos, testes de aceite ou gates para ocultar falhas. Integre conforme development.md, sem force-push nem deploy. Encerre com relatório verificável ou bloqueio. Informe expressamente o próximo ID, caminho e modelo recomendado; aguarde aprovação humana.

## Estado e homologação
Estados: planejada, em execução, bloqueada, pronta para revisão, homologada. O humano aprova transições de homologação; registrar no roteiro o commit/PR e evidências, sem duplicar relatório integral. O contrato indica critérios mínimos; detalhar progressivamente, sem modificar baseline por conta própria. Marcos semver são indicativos; 1.0 somente após R05 e aprovação humana. Revisões não substituem testes da própria sessão.

**S01 homologada pelo responsável em 03/12/2026.** A entrega foi integrada no
commit [`ef14fac`](https://github.com/KogaKleins/Concentus/commit/ef14facb37638f15471009662859c0cc9ab3b0fe).
A verificação local confirmou instalação congelada, typecheck, build, quatro
testes aprovados e PostgreSQL saudável no Compose, com `SELECT 1` via TCP.
O aceite da direção B consta do [registro visual](sessions/S01-design-proposal.md).
Os critérios da entrega estão na [matriz FND-001](sessions/S01-criteria.md).

**S01-CV homologada pelo responsável em 03/12/2026.** A referência técnica é
o commit `00daed1`, com revalidação independente em GPT-6.2 Sol Extra.
A entrega é rastreada no [PR #3](https://github.com/KogaKleins/Concentus/pull/3).
O [registro de aceite e transição](sessions/S01-CV-design-system.md#homologação-humana)
reúne as evidências e a pendência leve de completude dos ativos.

### Homologação da S02

**S02 homologada integralmente pelo responsável em 03/12/2026.** A entrega
foi integrada à `main` no commit
[`76bf3f9`](https://github.com/KogaKleins/Concentus/commit/76bf3f9ea9be1ee19911d19c91794d22f5fe1913),
com revisão crítica independente registrada. `pnpm verify` passou localmente e
no [CI do PR #4](https://github.com/KogaKleins/Concentus/actions/runs/47230544062)
e do [push na main](https://github.com/KogaKleins/Concentus/actions/runs/47231009901),
com 32 testes Vitest e 20 Playwright, sem skips.

O responsável aceitou as [36 referências do ambiente Docker](sessions/S02-visual-approval.md)
e a [triagem dos avisos moderados transitivos de desenvolvimento](sessions/S02-dependency-review.md).
O relatório, os ZIPs de CI, as capturas e os traces ficam em `artifacts/s02/`,
preservados para R01 conforme a [política de retenção](development.md#higiene-e-ciclo-de-vida-do-repositório).

### Homologação da R01

**R01 homologada integralmente pelo responsável em 03/12/2026.** O responsável
aceitou as correções do catálogo de testes e da retenção de evidências, bem como
a revalidação focal independente. O [PR #5](https://github.com/KogaKleins/Concentus/pull/5)
foi integrado na `main` pelo
[commit de merge `2d77d14`](https://github.com/KogaKleins/Concentus/commit/2d77d14880c7a61ba8d9cdd63bc72173eff24d7d).
O [registro da R01](sessions/R01-foundation-review.md#homologação-humana) reúne
os critérios aceitos, a verificação e as referências das evidências.

### Homologação da S03

**S03 homologada integralmente pelo responsável em 04/12/2026.** O aceite
abrange o commit `c27f368` e os quatro blocos de encerramento. O
[PR #6](https://github.com/KogaKleins/Concentus/pull/6) foi integrado à
`main` pelo [merge `cbb1118`](https://github.com/KogaKleins/Concentus/commit/cbb11186a73f29573bc8da62c7b9013d068b8f1a).
O [registro da S03](sessions/S03-identity.md#homologação-humana) reúne os
critérios, as evidências de CI e a referência histórica à decisão sobre Caddy.

### Homologação da S04

**S04 homologada pelo responsável em 05/12/2026** no commit `71cb413` do
[PR #9](https://github.com/KogaKleins/Concentus/pull/9). O
[registro da S04](sessions/S04-tenancy-authorization.md#homologação-humana)
documenta o aceite das interfaces como baseline funcional, os limites da
verificação manual de TOTP e recuperação e as evidências automatizadas.
A próxima atividade definida pelo responsável é a CV02. O escopo visual foi aprovado em 10/12/2026; consulte o checkpoint acima. A homologação da implementação e a autorização da S05 permanecem pendentes.

## Definition of Done — versão 1.0
R05 só recomenda lançamento quando:
- Todos os fluxos essenciais operam de ponta a ponta (identidade, organização musical, acervo, publicação/distribuição, comunicação, ciência, enquetes e notificações); sem botões essenciais fictícios, critérios atômicos ativos rastreáveis e homologados.
- Build, lint, formatação, tipos, CI, catálogo e testes obrigatórios aprovados; testes negativos e concorrência com banco real, regressão de bugs, mutação seletiva com achados tratados, migração desde versão anterior com preservação de dados. Sem falhas/skips obrigatórios ocultos.
- Design B aprovado, claro/escuro/system, tokens e troca de paleta, capturas e regressão visual revisadas, mobile/tablet/desktop, acessibilidade e validação humana com músicos/gestores em staging autorizado.
- Isolamento e autorização comprovados, MFA de plataforma, uploads privados/quarentena e dependências auditadas; nenhum defeito ou vulnerabilidade bloqueante/alta conhecida em aberto; demais riscos documentados e aceitos pelo humano, sem dispensar controles críticos.
- Perfis de carga e limites acordados atendidos com medições reproduzíveis; implantação e atualização/rollback reproduzíveis, backup e restauração de banco+objetos demonstrados, HTTPS, logs, observabilidade e runbook. Sem produção ou release automática.
- Higiene estrutural comprovada: auditoria de repositório executada, achados triados, sem resíduos indevidamente rastreados ou substituições obsoletas comprovadas; retenção de evidências e exceções justificadas conforme políticas.
Não prometer ausência absoluta de bugs. Se algum item obrigatório não estiver comprovado, declarar bloqueio. O humano autoriza lançamento separadamente após R05.

## Referências
[Instruções de agentes](../AGENTS.md) · [Desenvolvimento](development.md) · [Testes](testing.md) · [Design](design.md) · [Contratos](sessions/README.md).
