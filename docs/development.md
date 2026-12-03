# Desenvolvimento assistido por IA

## Fluxo
O roteiro (roadmap.md) é a ordem oficial. Um contrato por sessão; detalhamento incremental antes da execução da respectiva sessão. O agente pode propor critérios adicionais e esclarecer detalhes de baixo risco; não aprova sozinho decisões de produto/segurança. Tarefa crítica: humano valida critérios, sessão independente de testes especifica cenários de aceite e registra RED; implementação em branch a partir desse baseline de teste; revisor independente recebe especificação, diff e evidências, não apenas resumo do implementador. Para tarefas rotineiras, uma sessão pode reunir funções; sempre há revisão humana antes da integração. Revisões formais R01–R05 não substituem revisões críticas por PR.

## Controle
Git: branch por sessão/tarefa, commits pequenos, PR com requisitos, evidências e limitações; main protegida, verificações obrigatórias, sem force push ou merge por agente. Configuração técnica de proteção deve ser realizada/confirmada pelo humano em S02/R01 (conta solo: não exigir autoaprovação impossível). Não declarar proteção ativa até verificar. CI sem credenciais de produção, permissões mínimas; workflows, instruções, testes de aceite, políticas, dependências e migrações sensíveis requerem revisão explícita. O agente não altera suas barreiras para obter sucesso. Nenhum deploy automático inicial.

## Convenções
TypeScript strict, ESLint, Prettier, testes, lockfile; identificadores técnicos em inglês, documentação e interface inicial em português, sem impedir localização futura. Versionamento semântico, changelog para mudanças relevantes; marcos 0.1–0.7 e 1.0 indicativos, não releases já publicadas. Manter documentação pequena, sem duplicar fonte de verdade.

## Modelo e contexto
Sol Alto padrão; Sol Médio para tarefas rotineiras bem delimitadas; Sol Leve para edições mecânicas; Sol Extra para autenticação, RLS, concorrência e testes críticos; Ultra apenas bloqueio complexo justificado; Astra Médio para auditoria crítica independente, Astra Alto para auditoria final se necessário. Nomes conforme seletor disponível ao responsável; recomendações de esforço, não garantia de desempenho. Evitar usar Astra para todo CRUD. Se indisponível, Sol Extra em sessão independente. Não subir esforço como substituto de esclarecer requisitos.

Iniciar sessão nova a cada contrato; não depender da conversa anterior. Se houver três tentativas consecutivas sem progresso material, registrar diagnóstico e parar; subdividir apenas quando objetivos/coerência exigirem. Nunca passar automaticamente à próxima sessão. Ao encerrar, informar próximo ID, arquivo, modelo exato e esforço; se bloqueado, não avançar.
