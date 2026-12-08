# Produto e escopo

## Finalidade
Centralizar organização de músicos, acervo, distribuição musical e comunicação. Um músico encontra sua partitura vigente sem procurar em conversas; um gestor prepara partes e acompanha faltantes. Mobile-first no consumo e desktop para operações complexas. Identidade estrutural única, contexto por nome e monograma, direção instrumental e contemporânea (B). Claro, escuro e sistema são preferências individuais. Na S04, o administrador da organização escolhe um dos três presets homologados, Concentus, Alto ou OSSA, e a organização guarda o identificador selecionado. Concentus é o padrão. Editor de paletas, logotipos institucionais próprios e white-label completo ficam fora da V1 inicial.

A [CV02](sessions/CV02-design-system.md) define a evolução para Ateliê/DS 2.0, com experiência adaptativa por capacidades contextuais (consumo e gestão), não por tipos rígidos de usuário. A baseline anterior permanece vigente até homologação da implementação.

## Escopo aprovado
- Identidade: conta global, autenticação, recuperação, convites, vínculos independentes e fotografia de perfil pessoal antes da V1 (S09; validação S15).
- Organização: organizações isoladas, membros, naipes, instrumentos, vozes, grupos permanentes/temporários, cargos e lideranças.
- Acervo: bibliotecas, pastas opcionais, obras, materiais (inclusive independentes) e arquivos privados; versões retidas.
- Distribuição: públicos segmentados, planos musicais opcionais, atribuições padrão e por obra, publicação e upload em lote com sugestões determinísticas revisáveis.
- Comunicação: comunicados segmentados, anexos, prioridades, fixação, ciência explícita, **enquetes essenciais** e notificações internas.
- Capacidades transversais: administração, autorização, auditoria, armazenamento, segurança, qualidade e operação.

Enquetes iniciais: resposta única, prazo opcional, possibilidade de mudar voto enquanto aberta, resultados e encerramento; regras de elegibilidade conforme público e vínculo ativo. Detalhes de visibilidade e privacidade dos votos devem ser aprovados antes de S13.

Fora da primeira implementação: comercialização/assinaturas, ACL genérica, pesos administrativos, fluxo formal de pedidos de alteração, impersonação, editor de papéis, chat/blog, comentários/reação/anonimato, agendamento de comunicados, expiração automática de comunicados, templates, offline com dados privados, apps nativos, SSE e Storybook. Autosave avançado, retomada de uploads e formação reutilizável sofisticada são evoluções. Nenhuma exclusão de escopo essencial por decisão do agente.

## Experiência operacional transversal
Cada domínio entrega busca, filtros relevantes, ordenação estável e paginação server-side em listagens que podem crescer (membros, obras, materiais, comunicados e notificações), conforme aplicável; consultas respeitam tenant e permissões. Estados de carregamento/vazio/erro/sucesso, recuperação de conexão com mensagens e retry seguro, prevenção de submissões duplicadas, confirmação de ações destrutivas, formulários acessíveis, progresso de uploads. Configurações de conta (perfil, segurança e preferências) e de organização (nome, monograma, preset, contexto, status e gestão autorizada) integram S03–S05; troca de organização na S04. Não inventar telas sem backend; funcionalidades futuras podem aparecer apenas como protótipo explícito fora do produto real.

## Aceite de produto
Usuário encontra apenas materiais destinados a ele; gestores administram conforme papéis sem depender da autoria anterior; obra permite preparar partes e identificar faltantes; comunicação permite confirmar ciência e votar; nenhuma organização vê dados de outra. Validar com usuários reais antes de 1.0.0, em ambiente autorizado.
