# CV02 — Matriz de critérios atômicos

Base de 83 critérios aprovada em 08/12/2026 (D42). Os detalhamentos operacionalizam a matriz aprovada; não autorizam mudanças de regra. A fonte de decisões é [CV02-decisions.md](CV02-decisions.md). Todos os critérios são obrigatórios na homologação, com evidência atual. Manual indica inspeção/aceite humano (inclusive quando combinado com automação); relatório exige medição real. O autor independente dos testes críticos registra cenários positivos/negativos e RED quando aplicável antes de implementar; evidência sanitizada, dados sintéticos, nenhuma dispensa silenciosa. Ativação do catálogo e promoção de snapshots conforme contrato; não marcar aceite por mera aprovação deste planejamento.

## VIS-008 — Identidade e fundamentos

Decisões: D01–D07, D37, D47–D49.

| ID | Comportamento observável | Cenário e resultado esperado | Evidência |
|---|---|---|---|
| VIS-008.1 | Marca e favicon correspondem à revisão 03 | Conferir os SVGs canônicos por hash e inspecionar assinaturas nos fundos apropriados e favicon; rejeitar reconstrução/rasterização não autorizada. | Manual + integridade |
| VIS-008.2 | Três presets completos nos dois modos | Resolver cada papel obrigatório em seis combinações; conferir tabela e falha se token ausente/inválido; testar fallback. | Tokens |
| VIS-008.3 | Componentes independentes de valores cromáticos de preset | Inspecionar imports/CSS; rejeitar cor chumbada em componente salvo exceção específica registrada. | Auditoria |
| VIS-008.4 | Troca de paleta preserva geometria e estrutura | Comparar retângulos, tipografia e navegação em cada preset, mesma viewport e conteúdo; sem mudança dimensional injustificada. | Playwright |
| VIS-008.5 | Hierarquia tipográfica homologada | Comparar fontes efetivamente carregadas, mesmos textos e condições, níveis e legibilidade; registrar escolha humana antes de mudança definitiva. | Manual + CSS computado |
| VIS-008.6 | Fontes carregadas localmente | Build e rede fria; conferir fonte computada e document.fonts, falhar requisição externa ou fallback inesperado. | Playwright |
| VIS-008.7 | Dimensões compartilhadas por tokens | Inspecionar escalas e usos; validar controles 36/44/52 quando pertinentes e exceções de layout justificadas. | Auditoria |
| VIS-008.8 | Modalidades proporcionais | Inspecionar entrada/início e gestão/segurança; documentar foco futuro sem implementar leitor; rejeitar decoração prejudicial. | Manual |
| VIS-008.9 | Ativos rastreáveis | Conferir manifesto, hash, tamanho, origem, direitos e finalidade de cada ativo incorporado; excluir ativo sem autorização de uso. | Auditoria |

## VIS-009 — Componentes e padrões

Decisões: D08–D16.

| ID | Comportamento observável | Cenário e resultado esperado | Evidência |
|---|---|---|---|
| VIS-009.1 | Variantes de ação mantêm hierarquia | Renderizar primary/secondary/quiet/danger e estados, em fundos/modos relevantes; revisar ênfase e uso adequado. | Componente + manual |
| VIS-009.2 | Carregamento mantém contexto | Ativar busy e verificar rótulo contextual, nome acessível, dimensão e feedback; não trocar indiscriminadamente por Aguarde. | Componente |
| VIS-009.3 | Submissão pendente impede duplicidade | Disparar clique/Enter repetidos durante promessa pendente; somente uma operação, recuperação após falha. | Componente + E2E |
| VIS-009.4 | Ações e links são semanticamente distintos | Verificar role, href, Enter/Space conforme elemento e histórico; não simular link com botão. | Componente |
| VIS-009.5 | Campos associam rótulo, ajuda e erro | Verificar label, id, aria-describedby e aria-invalid; inserir e limpar erro sem quebrar associações. | Componente |
| VIS-009.6 | Estados inválido, desabilitado e somente leitura distinguíveis | Interagir por teclado e mouse; desabilitado não executa, readonly não edita, inválido anuncia erro. | Componente |
| VIS-009.7 | Diálogo confirma uma vez e devolve foco | Confirmar; cancelar e Escape não mutam; foco retorna ao disparador ou destino válido. | Componente |
| VIS-009.8 | Abas operáveis por teclado | Setas, Home/End, foco e painel associados, Tab entra no painel correto. | Componente |
| VIS-009.9 | Superfícies e Glass proporcionais | Inspecionar superfícies, fallback opaco, mobile, contraste composto; não ornamentar segurança. | Manual |
| VIS-009.10 | 24 ícones musicais íntegros | Comparar catálogo, sprite e IDs existentes; verificar nome acessível/aria-hidden conforme uso. | Teste catálogo |
| VIS-009.11 | Estados refletem respostas reais | Exercitar carregamento, vazio, erro, sucesso e retry com API real; negar sucesso falso. | E2E |
| VIS-009.12 | Módulos consomem entrada pública do DS | Verificar imports, ausência de ciclos e duplicação indevida; composição de domínio não sobe ao DS. | Auditoria |

## VIS-010 — Experiência integrada

Decisões: D17–D27.

| ID | Comportamento observável | Cenário e resultado esperado | Evidência |
|---|---|---|---|
| VIS-010.1 | Início distingue autenticação | Abrir / anônimo e autenticado, inclusive falha e carregamento; não exibir dados privados antes de confirmação. | E2E |
| VIS-010.2 | Entrada padrão redireciona ao início | Autenticar conta sintética sem retorno e confirmar / autenticado. | E2E real |
| VIS-010.3 | Retorno válido tem precedência | Testar destino permitido, inválido, externo e sem autorização; revalidar acesso no servidor; impedir open redirect. | E2E real |
| VIS-010.4 | Entrada e verificação preservadas | Executar êxito, senha/código inválido, não verificado, código expirado/reutilizado, remember e teclado; preservar testes S03. | E2E real |
| VIS-010.5 | Perfil e preferências funcionam | Alterar nome e modo, recarregar em outra sessão; falha não confirma sucesso; titularidade intacta. | E2E real |
| VIS-010.6 | Sessões e revogação funcionam | Listar, identificar atual, cancelar, senha inválida/válida, revogar outra, logout; preservar reautenticação. | E2E real |
| VIS-010.7 | Avatar usa identidade real | Testar nome, Unicode, nomes longos, vazio/fallback e conta diferente; sem upload ou imagem fictícia na CV02. | Componente |
| VIS-010.8 | Espaços são distinguíveis | Inspecionar pessoal, organização e plataforma, nome e navegação contextual. | Manual |
| VIS-010.9 | Seleção preserva zero/um/múltiplos vínculos | Seeds elegíveis 0/1/2+, explícita com um, inativo/suspenso excluído; verificar regra SEC-003.12. | E2E real |
| VIS-010.10 | Organização ativa é inequívoca | Nome, monograma real/derivado, troca e nome longo; conferir URL e contexto. | E2E |
| VIS-010.11 | Troca não vaza dados privados | A→B, duas abas, histórico, atraso e mutação pendente; preservar SEC-003.6–11. | E2E real |
| VIS-010.12 | Prévia de paleta isolada | Selecionar/cancelar/falhar e confirmar; antes do sucesso nenhum PATCH ou mudança global indevida, depois persistir ID autorizado. | E2E real |
| VIS-010.13 | Configurações preservam permissões | Admin de A pode editar A; membro/admin B/global isolado não; vínculo revogado não mantém acesso. | E2E real |
| VIS-010.14 | Ações refletem capacidades | Comparar membro e admin, papéis cumulativos e contexto A/B; ocultar ações não aplicáveis, API continua negando acesso direto. | E2E real |
| VIS-010.15 | Navegação só oferece funções reais | Percorrer menus e links de cada contexto; sem chat/acervo futuros, contadores fictícios ou links de protótipo. | E2E + manual |
| VIS-010.16 | Plataforma não herda paleta institucional | Acesso OSSA→plataforma→pessoal, claro/escuro/system; preset global Concentus, abas isoladas. | E2E real |
| VIS-010.17 | Fluxos MFA autorizados acessíveis | Exercitar unavailable, persistent, bootstrap, pending, challenge, verified, recuperar/trocar/regenerar conforme S04; preservar concessões. | E2E real |
| VIS-010.18 | Segredos preservam proteções | Conferir emissão única, ausência em persistência local/logs/capturas versionadas, no-store, revogação e reautenticação; testes S04 intactos. | Segurança |

## VIS-011 — Design Lab

Decisões: D28–D32.

| ID | Comportamento observável | Cenário e resultado esperado | Evidência |
|---|---|---|---|
| VIS-011.1 | Capítulos previstos disponíveis | Navegar pelos 12 capítulos e verificar foco, conteúdo e nomes; sem capítulo vazio fictício. | Playwright |
| VIS-011.2 | Exemplos usam componentes reais | Conferir imports do DS e componentes renderizados; não duplicar HTML/CSS de controles. | Auditoria |
| VIS-011.3 | Inspetor alterna paleta e modo | Testar três presets, claro/escuro/system e mudanças do dispositivo; estado de Lab não persiste na conta. | E2E |
| VIS-011.4 | Inspetor avalia densidade e variantes | Alternar compacto/confortável e variantes aplicáveis; toque não degradado. | E2E |
| VIS-011.5 | Estados são reproduzíveis isoladamente | Exercitar busy, erro, vazio, sucesso, disabled, foco e replay de movimento sem operação institucional. | E2E |
| VIS-011.6 | Inspetor calcula contraste corretamente | Testar preto/branco 21:1, iguais 1:1, pares conhecidos, entrada inválida; não rotular contraste como certificação. | Unitário |
| VIS-011.7 | Documentação proporcional | Cada componente tem finalidade, variantes/estados, acessibilidade, restrições e exemplo real. | Manual |
| VIS-011.8 | Lab ausente do build de produção | Build/preview, acesso direto e imports/chunks; rota não utilizável nem módulo incluído. | Build + E2E |
| VIS-011.9 | Demo funcional usa API e seeds reais | Executar seed descartável determinístico, logins e fluxos distintos via PostgreSQL/API; sem mocks da operação testada. | E2E real |
| VIS-011.10 | Ateliê separado | Conferir referência histórica fora do bundle, sem copiar DOM/CSS/JS/base64 para produto. | Auditoria |

## VIS-012 — Acessibilidade e responsividade

Decisões: D33–D34.

| ID | Comportamento observável | Cenário e resultado esperado | Evidência |
|---|---|---|---|
| VIS-012.1 | Contraste de texto aplicável | Calcular pares reais em seis combinações: 4,5:1 comum, 3:1 grande; inspeção de composição/transparência. | Tokens + manual |
| VIS-012.2 | Contraste não textual aplicável | Conferir 3:1 para indicadores/bordas necessárias e foco sobre adjacências; não exigir separador meramente decorativo. | Tokens + manual |
| VIS-012.3 | Fluxos operáveis por teclado | Percorrer login, conta, seleção, gestão, MFA e diálogos sem mouse; sem armadilha. | E2E + manual |
| VIS-012.4 | Foco visível e não encoberto | Tab/Shift+Tab e rolagem em mobile/desktop, overlays e cabeçalhos; verificar foco não inteiramente oculto. | Playwright |
| VIS-012.5 | Nome, papel e estado acessíveis | Inspecionar árvore, rótulos, erros, live regions, selected/expanded/disabled e ícones decorativos. | Componente + manual |
| VIS-012.6 | Informação não depende só de cor | Erros, sucesso, seleção e estados possuem texto/semântica ou indicador adicional. | Manual |
| VIS-012.7 | Texto a 200% sem perda | Ampliar texto e operar controles, sem truncamento impeditivo; inspecionar espaçamento de texto aplicável. | Manual |
| VIS-012.8 | Reflow em 320 CSS px | Verificar ausência de overflow global e perda funcional; permitir rolagem localizada justificada em conteúdo bidimensional. | Playwright |
| VIS-012.9 | Matriz contextual passa | 320/390/768/1440, três presets e dois modos institucionais, Concentus global; system e 1920/breakpoints complementares. | Playwright + manual |
| VIS-012.10 | Conteúdo extremo preserva função | Nomes longos, textos de erro, listas vazias e paginadas, strings sem espaços; sem clipping impeditivo. | Playwright |
| VIS-012.11 | Alvos de interação adequados | Medir 24 CSS px ou exceções WCAG 2.5.8; preferir 44 px para toque frequente, 36 compacto desktop. | Playwright + manual |
| VIS-012.12 | Tecnologia assistiva em fluxos críticos | Inspeção real com leitor de tela disponível, registrar ambiente/roteiro/achados; ausência bloqueia evidência, não inventar. | Manual |

## VIS-013 — Movimento e desempenho

Decisões: D36–D38.

| ID | Comportamento observável | Cenário e resultado esperado | Evidência |
|---|---|---|---|
| VIS-013.1 | Tempos V16 | Testar graphemes até 80 ms, nominal 1,9 s, cursor três ciclos 700 ms, pentagrama 2,3 s/linha + 70 ms de stagger, total 2,58 s. | Playwright |
| VIS-013.2 | Saudação semanticamente completa desde início | Inspecionar árvore durante digitação; texto integral acessível, fragmentos visuais aria-hidden. | Playwright |
| VIS-013.3 | Movimento não desloca conteúdo | Medir retângulos durante animação, nomes longos e resize; espaço reservado sem salto. | Playwright |
| VIS-013.4 | Movimento reduzido elimina efeitos expressivos | Emular reduce antes e durante efeito; texto completo imediatamente, sem cursor decorativo. | Playwright |
| VIS-013.5 | Sem replay indevido | Primeira chegada por ciclo/aba, recarga, navegação, troca de tema/tenant não repetem; logout/login pode novo ciclo; fallback sem storage documentado. | E2E |
| VIS-013.6 | Cancelamento encerra efeitos pendentes | Sair/desmontar e mudar preferência durante animação; sem timers/updates órfãos ou replay indevido. | Componente + E2E |
| VIS-013.7 | Recursos respeitam orçamento | Medir pesos individuais e adequação por viewport; usar limites definitivos aceitos após baseline, não inventar resultados. | Build + manifesto |
| VIS-013.8 | Transferência inicial respeita orçamento | Medir cache frio em build servido com compressão, incluir HTML/JS/CSS/fontes/imagens e requests iniciais; registrar método e limites aprovados. | Relatório |
| VIS-013.9 | Métricas reproduzíveis | Registrar dispositivo emulado/CPU/rede/browser, repetições e baseline/candidata; LCP/CLS e latência de interações de laboratório, sem alegar INP de campo. | Relatório |
| VIS-013.10 | Sem recursos externos não autorizados | Interceptar rede em build real, verificar ausência de fontes/imagens/CDN externas não autorizadas. | E2E |

## VIS-014 — Governança, regressão e auditoria

Decisões: D35, D39–D46, D50.

| ID | Comportamento observável | Cenário e resultado esperado | Evidência |
|---|---|---|---|
| VIS-014.1 | Sucessão rastreável | Verificar tabela de sucessão, decisão, antigo ID/commit, requisito substituto e garantias retidas; rejeitar dispensa sem cobertura. | Manual + auditoria |
| VIS-014.2 | Catálogo reconhece CV02 | Testar parsing dos 83 IDs, classificação, descoberta e resultados; falhar ausentes/duplicados/desconhecidos. | Unitário |
| VIS-014.3 | Catálogo distingue sucedidos, ativos e pendentes | Fixtures de sucessão válida/inválida, falha, skip, ausência e evidência manual; histórico não substitui teste atual. | Unitário |
| VIS-014.4 | Candidatas não alteram snapshots | Gerar em caminho isolado sem overwrite; conferir git diff, bloquear update automático e candidatas em CI. | Playwright |
| VIS-014.5 | Diferenças justificadas | Produzir comparações antes/depois/diff em ambiente estável e identificar alterações intencionais e regressões. | Manual |
| VIS-014.6 | Promoção após aceite humano | Registrar hashes/commit/critério e aceite explícito antes de promover; gate final recusa falta de homologação. | Manual + gate |
| VIS-014.7 | Auditoria detecta violações determinísticas | Fixtures de token inexistente, import proibido, build com protótipo; heurísticas reportadas e exceções específicas. | audit:repo |
| VIS-014.8 | Protótipos ausentes do produto | Inspecionar bundle e preview de /demo e /design-lab; não servir demo estática como função real. | Build + E2E |
| VIS-014.9 | Garantias S03/S04 continuam válidas | Executar suítes obrigatórias, segurança/concorrência/carga aplicáveis, verify e CI; nenhuma assertion enfraquecida ou skip oculto. | Suítes existentes |
| VIS-014.10 | Auditoria visual independente realizada | Revisor independente recebe contrato, diff, capturas reais e evidências; registrar achados por interface e gravidade. | Manual |
| VIS-014.11 | Bloqueantes/altos resolvidos | Vincular correção, teste de regressão e revalidação focal; sem aceitar critério obrigatório não comprovado. | Manual |
| VIS-014.12 | Documentação e roadmap alinhados | Conferir referências, IDs, sessões futuras, manutenção Lab e estado real; não marcar homologada antes de aceite. | Manual + auditoria |
