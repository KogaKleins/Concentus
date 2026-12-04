# Domínio e regras de negócio

Os IDs abaixo são requisitos estáveis de baseline, não IDs de tabelas. Cada sessão acrescenta critérios específicos numerados sem renumerar ou redefinir os existentes. A implementação e os testes referenciam esses IDs e seus critérios atômicos ativados na sessão conforme testing.md. Decisões de negócio pendentes estão agrupadas por sessão no roadmap; não inferir regras a partir de protótipos.

## Identidade e organização
- ID-001: conta global com e-mail normalizado único; vínculo independente por organização; conta autenticada não implica acesso institucional.
- Cadastro exclusivamente por convite. Na S03, o provisionamento autorizado é local, com verificação de e-mail por provedor de teste. A S05 integra o convite à organização.
- ID-002: convites de uso único vinculados a organização e destinatário, revogáveis; consumo atômico inclusive concorrente. Validade e política de expiração serão decididas em S05 (não herdar silenciosamente a regra de julho).
- ORG-001: todo recurso institucional pertence a exatamente uma organização; vínculos ativos e autorização são obrigatórios. Desativação revoga acesso sem apagar acervo; reativação controlada.
- ORG-002: múltiplos administradores da plataforma e organização; proteger último ativo contra desligamento/rebaixamento inclusive concorrente. Administração da plataforma não concede acesso rotineiro ao conteúdo privado.
- ORG-003: preservar autoria e registros relevantes após desligamento; reativar vínculo anterior sem restaurar privilégios indevidamente.

## Organização musical
- MUS-001: organização, naipe e grupo são entidades distintas; público global significa membros ativos, sem sala obrigatória. Grupo permanente ou temporário.
- MUS-002: instrumentos configuráveis por organização, distintos de naipe e voz; naipe pode não ter instrumento (coral); voz tem contexto musical explícito.
- MUS-003: membro pode não tocar instrumento, integrar vários naipes/grupos, tocar vários instrumentos e ter múltiplas vozes; liderança pertence ao contexto.
- MUS-004: atribuições padrão preparam novas obras; atribuição específica e fotografia editável da obra não mudam silenciosamente ao mudar o padrão. Detalhar semântica de substituição e inclusão explícita antes de S10.

## Autoridade
- AUT-001: RBAC cumulativo e contextual; separar cargos institucionais personalizáveis, papéis e capacidades. Papéis iniciais: admin plataforma, admin organização, gestor de membros, gestor de acervo, gestor de comunicação, líder contextual, membro. Não há pesos nem editor genérico de papéis. Negar por padrão.
- AUT-002: admin organização administra sua organização; gestores atuam em seus domínios; líder restrito ao próprio naipe/grupo e recursos explicitamente elegíveis; membro consome conteúdo destinado a ele. Toda ação deve ter autorização no servidor; UI não é barreira. Matriz por operação deve ser definida e testada na sessão correspondente; delegação de papéis administrativos é exclusiva do admin autorizado, sem autoelevação.
- AUT-003: conteúdo institucional pertence à organização; autoria preservada, sem hierarquia de criadores. Rascunho privado por padrão, acesso administrativo excepcional definido e auditado; detalhar recuperação/retenção antes de S08. Administrar não implica receber no repertório.
- AUT-004: biblioteca estabelece limite máximo de público; descendentes herdam ou restringem, nunca ampliam; sem ACL genérica nem fluxo de solicitações. Público não especificado em descendente herda; restrição explícita nunca amplia; serviço comum nasce na S08 e recebe regras de plano musical na S10. Líder não pode afetar recursos/públicos fora do escopo. Mudança de público não revoga cópia já baixada.

## Acervo e arquivos
- ACE-001: biblioteca contém pastas opcionais, obras e materiais independentes; obra representa peça, material representa partitura/áudio/documento e arquivo é objeto digital. Impedir ciclos, ancestrais de outro tenant e dupla localização ambígua.
- ACE-002: título obrigatório, ID interno; número de catálogo opcional e único na biblioteca quando informado; compositor/arranjador/categoria/notas como metadados simples; normalização e ordenação explícitas.
- ACE-003: estados técnicos (envio, validação, disponível, falha/bloqueio), publicação (rascunho, publicado, retirado) e preparação musical (faltante/preparada) independentes. Publicação exige arquivo validado e público válido; retirada revoga acesso de consumo.
- ACE-004: versões anteriores de arquivos substituídos retidas por política explícita, versão publicada vigente para músico; recuperação autorizada e auditada; sem versionamento universal.
- ACE-005: envio individual, múltiplo e associação manual; sugestões por aliases/nome determinísticas, revisadas antes de publicar. Falhas por item não duplicam arquivos/efeitos. PDF/imagem/áudio com visualização interna quando suportado, outros formatos permitidos conforme política de segurança; download explícito condicionado à política, sem promessa de DRM.

## Distribuição
- DIS-001: público segmentado por organização, grupo, naipe, voz e pessoa, combinações sem cópias físicas; destinatários únicos, vínculo ativo, mesmo tenant e limite de biblioteca obrigatórios.
- DIS-002: plano musical opcional independente do público, preparado de formação padrão, naipes, grupos ou manualmente; partes esperadas, faltantes/preparadas e ajustes explícitos por obra.
- DIS-003: acesso administrativo e musical separados; membro vê só conteúdo publicado pertinente; acesso direto, listagem, arquivo e download usam mesma regra de autorização.

## Comunicação
- COM-001: comunicado publicado para público segmentado, anexos privados, prioridade, fixação e notificação interna. Sem duplicação por públicos sobrepostos.
- COM-002: ciência é ato explícito, distinta de leitura e notificação; uma confirmação por membro elegível e comunicado.
- COM-003: enquete essencial, resposta única, voto alterável enquanto aberta, prazo opcional, resultados e encerramento; um voto ativo por membro elegível, inclusive concorrência.
- COM-004: notificações internas persistentes, deduplicadas, leitura distinta de ciência, somente destinatários autorizados; efeitos assíncronos idempotentes.
