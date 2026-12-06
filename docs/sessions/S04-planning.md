# S04 — Planejamento de decisões estruturais

Marco 0.3.0. Baseline `64d275e` na `main`. Os quatro blocos de planejamento
foram aprovados pelo responsável. A implementação aguarda autorização explícita.
O [contrato da S04](S04-tenancy-authorization.md) define o escopo e a
[matriz de aceite](S04-criteria.md) detalha a evidência exigida. As decisões
seguem a [diretriz de proporcionalidade do projeto](../development.md#autonomia-delimitada).

## Bloco 1 — Autoridade e ciclo de vida

Decisões aprovadas pelo responsável em 04/12/2026. Aplicam-se a negação por
padrão, a proibição de autoelevação e o isolamento entre organizações.

| Operação                                                  | Autoridade e escopo                                                               |
| --------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Listar e selecionar organizações próprias                 | Conta autenticada com vínculo ativo em organização ativa.                         |
| Listar organizações na administração da plataforma        | Admin de plataforma com MFA. Metadados administrativos paginados.                 |
| Criar organização e atribuir seu primeiro admin           | Admin de plataforma com reautenticação por senha e MFA.                           |
| Suspender ou reativar uma organização                     | Admin de plataforma com reautenticação por senha e MFA, confirmação e auditoria.  |
| Editar nome, monograma e preset institucional             | Admin da própria organização, no contexto ativo.                                  |
| Listar vínculos iniciais e conceder ou retirar papéis     | Admin da própria organização. Listagem paginada com dados mínimos daquele tenant. |
| Desativar ou reativar vínculo institucional               | Admin da própria organização, com efeito limitado ao vínculo daquele tenant.      |
| Conceder, retirar ou reativar administração da plataforma | Admin de plataforma com reautenticação por senha e MFA.                           |
| Acessar conteúdo institucional                            | Conta com vínculo ativo e capacidade aplicável ao conteúdo no tenant.             |

- A criação da organização, do primeiro vínculo e do papel de admin
  institucional é atômica. A conta indicada por referência exata deve existir e
  estar verificada.
- A concessão de administração de plataforma se torna efetiva após comprovação
  de MFA pelo destinatário. Papéis administrativos por si só concedem zero
  acesso rotineiro a conteúdo institucional.
- Convites, pesquisa e gestão completa de ingresso institucional pertencem à
  [S05](S05-members.md).
- A desativação de um vínculo revoga o acesso à organização correspondente e
  preserva a conta global, o histórico e os acessos autorizados a outras
  organizações.
- A reativação individual restabelece o vínculo e as capacidades básicas de
  membro. Papéis privilegiados, incluindo administração, gestão e liderança
  contextual, exigem nova concessão explícita e validação de aplicabilidade.
- A suspensão da organização bloqueia o acesso institucional e preserva
  vínculos, concessões e histórico. A reativação restabelece apenas os acessos
  derivados de vínculos e concessões ainda válidos.
- Proteger o último administrador efetivo na plataforma e em cada organização
  com verificação transacional e serialização das operações concorrentes que
  possam retirar sua autoridade. Concessões de plataforma pendentes de MFA
  ficam fora da contagem.

## Bloco 2 — Bootstrap, MFA e recuperação

Decisões aprovadas pelo responsável em 04/12/2026.

- Músicos, gestores, líderes e administradores institucionais autenticam com
  e-mail verificado e senha. O TOTP é obrigatório exclusivamente para o
  exercício da administração da plataforma.
- A administração de plataforma usa a sessão comum da S03, com duas horas de
  inatividade e doze horas de duração absoluta. A opção Manter conectado
  autentica a conta para uso comum e não autoriza operações de plataforma.
  A prova de TOTP fica vinculada à sessão comum, sem cronômetro adicional.
- A reautenticação por senha e TOTP vale cinco minutos e pode autorizar
  múltiplas operações sensíveis nesse intervalo. Cada operação exige a
  autorização aplicável. Proteger o segredo TOTP, limitar tentativas, impedir
  a reutilização do mesmo código sob concorrência e invalidar as provas
  administrativas ao revogar o papel ou a sessão e ao substituir o autenticador.
- O operador inicia o bootstrap para uma conta existente e verificada, por
  referência exata. O código de autorização tem validade curta, uso único e é
  armazenado somente como resumo criptográfico. Confirmar o cadastramento do
  TOTP, efetivar o papel, consumir a autorização e encerrar o bootstrap de forma
  durável na mesma transação. Concessões posteriores só se tornam efetivas
  quando o destinatário cadastra e comprova o TOTP.
- A recuperação exige confirmação da senha e código de recuperação de uso
  único. A autorização permite somente substituir o autenticador. A troca
  planejada usa confirmação da senha e do TOTP vigente. Em ambas as trocas,
  comprovar o TOTP novo antes de concluir, invalidar a credencial e o conjunto
  de códigos anteriores e revogar as sessões da conta.
- Emitir códigos de recuperação aleatórios para guarda offline, exibi-los uma
  vez em canal autenticado e armazenar somente seus resumos criptográficos.
  A substituição do autenticador e a troca do conjunto de códigos são atômicas.
  Se a entrega dos novos códigos se interromper, permitir regeneração após
  nova confirmação autenticada de senha e TOTP, invalidando o conjunto
  anterior.
- Durante o desenvolvimento, a perda completa dos autenticadores e dos códigos
  pode tornar a administração da plataforma indisponível. Documentar e avaliar
  na [S16](S16-operations-release.md), antes de implantar, opções de recuperação
  operacional extraordinária que preservem autorização e auditoria.

WebAuthn, múltiplos autenticadores obrigatórios, dupla autorização humana e
autorizações individuais por operação ficam fora do escopo inicial.

## Bloco 3 — URLs, contexto organizacional, símbolos e temas

Decisões aprovadas pelo responsável em 04/12/2026.

- Usar o UUID imutável da organização no caminho. Reservar as rotas globais
  de plataforma a seu próprio escopo. Slugs ficam para revisão futura se
  houver necessidade.
- O contexto institucional é independente por aba, determinado pela rota e
  validado pelo servidor a cada operação. Ao entrar sem destino institucional,
  abrir a organização se houver um único vínculo elegível, apresentar o seletor
  se houver vários ou exibir estado vazio se não houver nenhum. Links diretos,
  recarga e histórico revalidam o acesso.
- A troca descarta dados, caches, formulários, seleções e outros estados do
  contexto anterior. Descartar também respostas atrasadas daquele contexto.
  Operações já enviadas continuam vinculadas à organização de origem e seguem
  as regras de autorização e concorrência. O endereço da aba representa a
  organização selecionada.
- Exibir o nome institucional e um monograma textual opcional de até três
  caracteres. Derivar as iniciais do nome como fallback. Logotipos próprios
  dependem de uma evolução com armazenamento e validação de arquivos.
- O admin institucional seleciona Concentus, Alto ou OSSA nas configurações
  da própria organização. Persistir somente o identificador do preset.
  Concentus é o padrão de criação e o fallback para preset ausente ou inválido.
  O modo claro, escuro ou sistema é individual e segue a resolução homologada.
  Reutilizar integralmente os presets e tokens do Design System.
- A entrega funcional comprova persistência, autorização, troca de contexto,
  isolamento e aplicação real das três paletas com PostgreSQL e interface
  conectados. Editor de paletas, upload de logotipos e persistência do último
  tenant ficam fora da S04.
- A OSSA será a primeira organização real e participará do beta inicial.
  A criação e a configuração serão feitas pelo responsável. Desenvolvimento
  e testes usam somente organizações e dados sintéticos.

## Bloco 4 — Fronteiras no banco, revogação, auditoria e carga

Decisões aprovadas pelo responsável em 04/12/2026.

- Reutilizar a conexão da API com privilégios mínimos, com papel de execução
  separado do papel de migrações. O runtime fica sem ownership das tabelas,
  superuser ou `BYPASSRLS`, inclusive por papéis que possa assumir ou dos quais
  herde privilégios.
- Descobrir os próprios vínculos e executar operações delimitadas de
  administração global por funções SQL restritas. Funções `SECURITY DEFINER`
  usam proprietário técnico sem login e com privilégios mínimos, execução
  restrita, `search_path` seguro e consultas estáticas. A administração global
  acessa apenas as operações e projeções definidas na matriz do Bloco 1.
- Derivar a identidade da sessão e validar o vínculo, a organização e a
  autoridade no servidor. O identificador recebido indica a organização
  solicitada. Configurar o tenant somente na transação para aplicar RLS à
  conexão real da API, com negação na ausência de contexto válido. Verificar
  ausência de resíduos depois de commit, rollback e reuso da conexão.
- Ordenar mutações e revogações com locks por organização ou pelo escopo
  global. Revalidar autoridade após obter os locks. Se a revogação confirmar
  primeiro, a operação concorrente é recusada. Se a operação concluir primeiro,
  seu efeito fica no tenant de origem e a revogação vale para operações
  subsequentes. As duas ordens devem ter evidência.
- Serializar e recontar administradores efetivos antes de retirar autoridade.
  Fixar ordem de locks compatível com a S03, incluindo conta e sessões,
  concessões globais e troca de autenticador. Manter transações curtas, com
  interação humana e chamadas externas fora da transação.
- Registrar ações administrativas críticas por inserção restrita e disponibilizar
  consulta operacional a papel próprio. Confirmar eventos de sucesso na mesma
  transação da mutação. Persistir negações relevantes separadamente quando a
  mutação é recusada ou revertida. O registro cobre ator, tenant quando
  aplicável, ação, alvo, data e resultado e exclui segredos e conteúdo privado.
- Usar páginas de 20 registros por padrão, máximo de 50 e ordem determinística.
  Medir separadamente as listagens autenticadas da plataforma, dos próprios
  vínculos e dos vínculos institucionais, além da alteração de configurações
  institucionais. Usar 20 organizações com 150 vínculos cada, quatro requisições
  concorrentes, cinco segundos de aquecimento e 30 segundos de medição por
  fluxo. Aceite de p95 até 250 ms para listagens e até 400 ms para alterações
  institucionais, com zero erros inesperados nas requisições válidas.

## Preparação para execução

Após autorização explícita, a sessão independente de testes valida os cenários
da matriz, prepara o RED e registra os resultados. A implementação parte desse
baseline e entrega migração SQL aditiva, autorização no backend, TOTP e auditoria,
rotas e configurações no Design System e demonstração sintética. Usar o stack e
o ambiente de engenharia homologados. Avaliar apenas dependências auxiliares
necessárias, com licença, manutenção, segurança, lockfile e compatibilidade
Linux AMD64 e ARM64 verificadas. A avaliação de recuperação extraordinária e
o provisionamento operacional de uma conta verificada para instalação vazia
precedem a implantação e estão ligados à preparação da [S16](S16-operations-release.md).
