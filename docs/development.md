# Desenvolvimento assistido por IA

## Fluxo
O roteiro (roadmap.md) é a ordem oficial. Um contrato por sessão; detalhamento incremental antes da execução da respectiva sessão. O agente pode propor critérios adicionais e esclarecer detalhes de baixo risco; não aprova sozinho decisões de produto/segurança. Tarefa crítica: humano valida critérios, sessão independente de testes especifica cenários de aceite e registra RED; implementação em branch a partir desse baseline de teste; revisor independente recebe especificação, diff e evidências, não apenas resumo do implementador. Para tarefas rotineiras, uma sessão pode reunir funções; a integração rotineira pode ser feita pelo agente, mantendo homologação humana da sessão e revisão independente para mudanças críticas. Revisões formais R01–R05 não substituem revisões críticas por alteração.

## Controle
Git: commits pequenos e verificáveis; main direta ou branch/PR a critério da tarefa. Agentes podem editar, commitar e integrar na main dentro do escopo autorizado após verificações aplicáveis e revisões críticas exigidas. PR e proteção da main são opcionais, não são pré-requisitos de nenhuma sessão. Não usar force push, apagar branches/histórico ou sobrescrever mudanças concorrentes. S02 configura CI em push e PR; checks são critérios de qualidade, não exigência de ruleset. Se proteção for adotada futuramente, registrar seu estado real e respeitá-la. Homologação humana de sessão, decisões estruturais, revisão de arquivos sensíveis e autorização de release/deploy permanecem obrigatórias. CI sem credenciais de produção, permissões mínimas; workflows, instruções, testes de aceite, políticas, dependências e migrações sensíveis requerem revisão explícita. O agente não altera seus mecanismos de verificação para obter sucesso. Nenhum deploy automático inicial.

## Autonomia delimitada

Dimensionar cada solução de forma proporcional à complexidade, ao risco, à
necessidade concreta e à capacidade de manutenção do projeto. Priorizar
mecanismos consolidados e reutilizar os existentes quando forem suficientes.
Justificar a adoção de novos controles pelo risco que mitigam ou pelo requisito
que atendem. Toda solução deve cumprir os requisitos homologados de isolamento,
autorização e segurança.

O agente pode decidir detalhes reversíveis de baixo risco: versões estáveis compatíveis, estrutura de arquivos, nomes internos, componentes, utilitários, pequenos ajustes de tooling, e dependências auxiliares estritamente necessárias (por exemplo, roteamento React e ícones), sem adicionar framework concorrente. Verificar licença compatível, manutenção, vulnerabilidades conhecidas, custo e necessidade; registrar justificativa e lockfile. Não instalar globalmente, elevar privilégios, conceder acesso externo, introduzir SaaS/custo, mudar arquitetura, dados/contratos públicos, política de negócio, segurança, retenção, gates ou escopo sem autorização. Se houver dúvida material, agrupar perguntas num checkpoint único antes da parte afetada, avançando o restante seguro. Decisão de baixo risco não exige rodada adicional; decisões estruturais são aprovadas pelo humano e registradas no documento vigente ou contrato correspondente.

## Demonstração e uso real
Cada sessão incrementa a mesma demonstração determinística (dois tenants, papéis distintos, membro inativo, cenários musicais e casos negativos conforme disponíveis). Seeds idempotentes, versão de fixtures e instruções de uso no README; dados exclusivamente sintéticos. Separar demo, teste e produção; reset somente com confirmação e guardas de ambiente/banco descartável. Padronizar pnpm dev, db:seed:demo e comandos de verificação conforme implementados; nunca scripts fictícios. S01 cria protótipos claramente identificados e separados de funcionalidades reais; remover/substituir mocks nas respectivas sessões. Inspecionar o aplicativo real no navegador em toda entrega de UI. A maturidade funcional deriva de critérios, resultados de testes e homologação; não manter scorecard manual duplicado.

## Convenções
TypeScript strict, ESLint, Prettier, testes, lockfile; identificadores técnicos em inglês, documentação e interface inicial em português, sem impedir localização futura. Versionamento semântico, changelog para mudanças relevantes; marcos 0.1–0.7 e 1.0 indicativos, não releases já publicadas. Manter documentação pequena, sem duplicar fonte de verdade.

## Modelo e contexto
Sol Alto padrão; Sol Médio para tarefas rotineiras bem delimitadas; Sol Leve para edições mecânicas; Sol Extra para autenticação, RLS, concorrência e testes críticos; Ultra apenas bloqueio complexo justificado; Astra Médio para auditoria crítica independente, Astra Alto para auditoria final se necessário. Nomes conforme seletor disponível ao responsável; recomendações de esforço, não garantia de desempenho. Evitar usar Astra para todo CRUD. Se indisponível, Sol Extra em sessão independente. Não subir esforço como substituto de esclarecer requisitos.

Iniciar sessão nova a cada contrato; não depender da conversa anterior. Se houver três tentativas consecutivas sem progresso material, registrar diagnóstico e parar; subdividir apenas quando objetivos/coerência exigirem. Nunca passar automaticamente à próxima sessão. Ao encerrar, informar próximo ID, arquivo, modelo exato e esforço; se bloqueado, não avançar.

## Higiene e ciclo de vida do repositório
A política vale para todas as entregas, inclusive documentação. O objetivo é manter uma árvore ativa pequena, coerente e recuperável, sem transformar limpeza em uma sessão de refatoração indiscriminada.

| Classe | Local e tratamento |
|---|---|
| Fonte permanente | Código, testes, scripts reutilizáveis, configurações reproduzíveis, contratos, referências aprovadas, fixtures e snapshots canônicos: Git, com finalidade e proprietário lógico claros. |
| Gerado | Builds, caches, cobertura, relatórios e catálogo de testes regeneráveis: caminhos documentados e ignorados; não versionar cópias. |
| Evidência | artifacts/<sessão>/ para capturas, traces, logs, diffs diagnósticos e relatórios de execução locais; CI como artefato, sem segredo. Referências homologadas e registro compacto de aceite permanecem versionados, vinculados a commit e critérios. |
| Temporário | .tmp/<sessão>/ ou diretório temporário isolado; não versionar. Scripts de diagnóstico que se tornem úteis continuamente migram para scripts/ com testes e documentação. |
| Obsoleto | Substituir na árvore ativa após confirmar usos, imports, referências, compatibilidade e testes; histórico versionado permanece no Git. Não manter sufixos Old/Backup/V2 sem motivo de coexistência documentado. |

Antes de finalizar cada sessão, conferir diff, status, novos arquivos, alterações de lockfile, referências quebradas e resíduos próprios. Remover somente descartáveis próprios conhecidos e duplicações substituídas comprovadamente; não excluir arquivos sem uso aparente por análise estática isolada (imports dinâmicos, entrypoints, migrations, scripts, assets, fixtures e convenções de frameworks podem ser relevantes). Não apagar arquivo alheio, dados de usuário, segredos/configurações locais, volume Docker, banco, migração aplicada, baseline visual, teste ou contrato ativo. Qualquer exclusão de função, mudança de comportamento, retenção protegida ou limpeza fora do escopo requer autorização. Não usar git clean -fdx, reset destrutivo, force-push ou limpeza ampla por glob.

Retenção inicial: referências aprovadas, regressões vigentes, critérios e registro de homologação permanentes enquanto aplicáveis; evidências intermediárias até encerramento e aceite; evidências completas de execução por 30 dias após homologação, com revisão antes de descarte; logs de diagnóstico até resolução; evidência necessária a investigação, auditoria, decisão ou release preservada até finalidade cumprida, com pacote/manifesto de release quando pertinente. O prazo é orientação para revisão de retenção, nunca autorização para exclusão automática. Artefatos locais críticos devem ser acessíveis ao responsável antes da limpeza; não usar links locais efêmeros como única prova permanente. Evidência manual aprovada conserva ID, commit, resultado, método e referência persistente quando necessária. Não guardar dados reais, segredos ou traces sensíveis. Preservar o que auditoria ainda precisa.

S02 implementa pnpm audit:repo (relatório não destrutivo) e pnpm clean:generated (simulação por padrão, aplicação explícita e limitada a caminhos regeneráveis permitidos). Limpeza deve verificar raiz do checkout, recusar caminhos externos/symlinks perigosos, não seguir links, não apagar rastreados ou desconhecidos, nem tocar artifacts/ por padrão. Testar em fixture temporária descartável; registrar o que seria removido e o que foi removido. Sem limpeza automática de evidências no CI ou no encerramento. O agente pode remover seus experimentos próprios comprovadamente descartáveis; outras ações de limpeza dependem do escopo/autorizações.

## Recursos Docker

Use identificadores próprios em minúsculas e hífens, com projeto, ambiente e
componente. Os ambientes são `dev`, `demo`, `test`, `staging` e `prod`.
O Compose gera os nomes de serviço, container, rede e volume. Por exemplo,
`concentus-dev-postgres-1` e `concentus-prod_postgres-data`. Preserve
`concentus-local`, o nome legado do Compose de desenvolvimento, para manter
seus vínculos com os dados existentes. Imagens oficiais conservam seu nome
original. Imagens futuras de release usam `concentus/<componente>:<tag>` com
tag explícita rastreável à versão e ao código fonte.

Use as labels `io.github.kogakleins.concentus.environment`, `component`,
`lifecycle` e, para recursos de execução, `run-id` com o mesmo namespace.
O ciclo de vida é `temporary`, `persistent` ou `reusable`. Cada Playwright
usa um UUID, containers `concentus-test-<id>-<componente>`, imagem
`concentus/playwright:test-<id>` e volume `concentus-test-<id>-pg-socket`.
O identificador é aplicado à imagem final, depois das etapas de build.
Fixtures de integração usam os labels e deixam o encerramento com
Testcontainers. Nomes sozinhos não autorizam remoção.

`pnpm docker:audit` inventaria recursos e espaço. Em Linux, os comandos de
auditoria, limpeza e o runner usam `flock` do util-linux. `pnpm docker:clean`
simula. `pnpm docker:clean --apply` limpa recursos do Playwright
identificados no daemon local e no checkout físico. O lock e o ID do daemon
ficam em `.tmp/docker-runs/<id>/`. Um lock ocupado protege a execução. A
aplicação toma o lock e revalida a identificação e os vínculos antes de
remover. Containers em uso, volumes montados e imagens referenciadas ficam
preservados. Recursos persistentes, sem identificação ou com propriedade
incerta aparecem no relatório. O runner limpa seus recursos ao encerrar
normalmente ou por sinal controlado e conserva o código de saída original.
Falhas de limpeza deixam o ID no log. Após interrupção abrupta, o
inventário indica os resíduos localmente identificáveis.

O Playwright mantém `linux/amd64` para regressão visual e usa
`test-results/playwright/<id>/` por execução. Preserve os relatórios,
capturas, volumes persistentes e camadas compartilhadas. Limpeza Docker e
`clean:generated` tratam escopos distintos.

## Delegação de subagentes e consumo
Uma conversa principal por contrato continua sendo o padrão. Subagentes podem ser usados dentro do contrato para investigações delimitadas, testes críticos independentes ou revisão de diff, quando houver capacidade real da ferramenta e benefício objetivo. Não é obrigatório delegar tarefas rotineiras, nem delegar só para produzir um segundo parecer. O agente principal mantém responsabilidade pelo resultado, limites e integração.
- Especificar objetivo, arquivos/commit/diff, critérios, papel (leitura/revisão ou implementação delimitada), modelo e esforço conforme roadmap. Preferir Sol Médio/Alto para tarefas rotineiras delimitadas e Sol Extra para revisão crítica quando indicado; Astra e Ultra somente quando já autorizados ou expressamente previstos no contrato. Nunca presumir que um modelo foi utilizado por causa do texto do relatório.
- Revisão independente: contexto novo sem histórico da implementação, com acesso às especificações, código, testes e evidências, não apenas conclusões do autor. Revisor não altera o código que avalia; encaminha achados. Se revisar diff antes do commit, confirmar que árvore/diff final corresponde ao conteúdo commitado. Se conteúdo mudar depois, revalidar o delta afetado. O mesmo agente que corrigiu não se declara revisor independente da própria correção.
- Por padrão, no máximo dois subagentes simultâneos, cada qual com tarefa distinta, sem delegação recursiva, sem edições concorrentes no mesmo arquivo. Não iniciar outro contrato, gastar créditos adicionais, escalar esforço acima do previsto, ou repetir delegações extensas sem autorização. Se ferramenta não oferece seleção/independência verificável, propor conversa nova manual. Não tentar contornar limite de uso; em interrupção, registrar estado, trabalhos pendentes e retomar com evidência.
- Registro curto no relatório: função/objetivo, identidade ou referência do subagente quando fornecida, modelo/esforço efetivamente confirmado ou desconhecido, versão revisada, resultado e limitações. Auditorias formais R01–R05 continuam sessões independentes, com modelo indicado no roteiro; subagente auxiliar não substitui parecer formal nem aprovação humana.

## Encerramento proporcional de revisões
Classificar achados por impacto e requisito: bloqueante/alto, médio, baixo; indicar reprodução, evidência, escopo e recomendação. Corrigir violações de critério obrigatório e achados bloqueantes/altos antes de seguir, inclusive segurança e integridade. Achados médios/baixos que não violam critério obrigatório podem ser aceitos pelo humano como dívida registrada, com risco, motivo e sessão/condição de retorno; não criar backlog duplicado ou gate informal.
Fluxo ordinário: implementação verificada -> revisão independente quando exigida -> uma rodada de correções autorizadas -> revalidação focal do diff e regressões afetadas -> decisão humana. Não repetir todos os testes caros nem auditoria completa se não houver motivo técnico; verificações obrigatórias do contrato continuam exigidas e devem corresponder à versão entregue. Se a rodada focal descobrir regressão real, tratar dentro do escopo e verificar o delta; se persistirem bloqueios ou houver mudança estrutural, interromper, resumir e pedir decisão antes de outra rodada ampla. Manter limite de três tentativas sem progresso material. Não reabrir requisito aceito por preferência estética ou sugestão opcional. Não maquiar falhas, nem reduzir controles para cumprir orçamento. Não homologar automaticamente. A próxima sessão só começa por comando explícito do responsável.

## CV02 — evolução do Design System

Seguir [contrato CV02](sessions/CV02-design-system.md) e [decisões](sessions/CV02-decisions.md), com checkpoints de fontes e orçamento antes de decisões definitivas. Evoluir o Lab e testes em toda sessão que introduza ou altere padrões compartilhados. Separar referência Ateliê, Lab DEV, demonstração funcional com API real e produto. Não distribuir protótipos estáticos como funcionalidades. Preservar histórico e aprovação de snapshots; não avançar à S05 antes da homologação CV02.
