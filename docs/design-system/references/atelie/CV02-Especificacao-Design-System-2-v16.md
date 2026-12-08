# Concentus — CV02 / Design System 2.0

**Estado:** proposta de especificação para homologação humana. A direção visual foi aprovada na v15; as ressalvas de movimento foram tratadas na v16 e aguardam inspeção humana final. Os parâmetros técnicos abaixo são candidatos, não uma autorização de implementação.

**Base verificada:** laboratório Ateliê v16 (HTML e capturas renderizadas); documentos e CSS da `main` em `da39a50b8b54ca23c979619d8b92f6932fd0d31e`, consultados no GitHub. Este documento não substitui os contratos vigentes até a aprovação e integração. Não houve modificação no repositório.

## 1. Identidade e limites

- Direção: Ateliê, elegância musical contemporânea; musicalidade, humanidade, serenidade, precisão, autenticidade e proporcionalidade.
- Marca: símbolo aprovado com C, trompete, J e movimento, assinaturas adequadas ao fundo, sem redesenho improvisado. Conferir a versão canônica aprovada antes de integrar; a documentação vigente ainda descreve a identidade anterior de clave e livro. Não usar a imagem do painel como logotipo nem recriar o SVG a partir da captura.
- Paleta padrão: Grafite & Azul Céu, candidata a substituir os valores do preset `concentus`, sem mudar identificadores, persistência ou precedência. Preservar OSSA e Alto; reaplicar a mesma linguagem estrutural às três paletas. Preferência claro/escuro/sistema pertence à conta. Respeitar troca de organização, fallback e isolamento homologados.
- A interface é musical e comunitária; não se reduz a um leitor de partituras, nem se transforma em dashboard corporativo ou rede social genérica.
- Três modalidades do mesmo sistema: expressiva (início, entrada, conteúdo), produtiva (gestão, segurança, formulários), concentração (leitura musical quando implementada). Compartilham tokens e componentes, sem bibliotecas paralelas.
- O Ateliê é referência de intenção e acabamento, não fonte de regras de negócio, componentes ou rotas. Não converter seu DOM, CSS acumulado, JS de simulação ou base64 em arquitetura de produção.

## 2. Fundamentos cromáticos

Fonte de verdade futura: `appearance/palettes/*.css`, consumidos pelos tokens semânticos de `appearance/tokens.css`. Não fixar cores em componentes. Valores extraídos da direção `sky` no HTML v16:

| Papel | Claro | Escuro |
|---|---|---|
| Fundo | #FAFAFA | #181819 |
| Sidebar | #F5F5F5 | #1D1D1E |
| Superfície | #FFFFFF | #232324 |
| Superfície elevada | #F0F0F1 | #2B2B2D |
| Texto | #252629 | #F1F1F2 |
| Texto secundário | #62656B | #B7B7BC |
| Link / destaque | #28678D | #91C7EC |
| Fundo de ação | #C9E5F7 | #A7D4F2 |
| Texto de ação | #17374D | #142735 |
| Separador decorativo | #E2E2E5 | #39393C |
| Borda identificadora de campo | #8A8A90 | #74747A |
| Superfície ativa | #EBEFF2 | #303236 |
| Sucesso | #32664C | #A5D9BD |
| Perigo | #A3392B | #F2A99D |
| Dourado de marca (referência) | #D5B57C | #D5B57C |

Mapear funções aos tokens vigentes (`background`, `surface`, `subtle`, `foreground`, `muted-foreground`, `primary`, `primary-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`, `sidebar` etc.). A tabela não é um CSS completo: foco, aviso, estados, overlay, papel/ink e outras funções exigem resolução explícita antes da homologação. Preservar semântica dos componentes. Azul claro é fundo de ação, não cor universal de texto. Dourado não sinaliza por si só status ou ação.

Triagem matemática de contraste (sRGB, cores sólidas): texto/fundo 15,72:1 escuro e 14,50:1 claro; texto secundário/superfície 7,86:1 e 5,84:1; link/fundo 9,79:1 e 5,89:1; texto/ação 9,73:1 e 9,49:1; borda de campo/superfície 3,38:1 e 3,43:1. Dourado #D5B57C sobre #FAFAFA: 1,88:1; apenas ornamento/marca nessa combinação, não texto informativo. Não é auditoria de contraste integral: validar foco, ícones, estados, todos os presets, imagens e composições translúcidas renderizadas. Separador decorativo não substitui borda necessária de identificação de controle.

## 3. Tipografia, geometria e composição

Manter Instrument Sans Variable e Instrument Serif como primeira hipótese, já presentes em `tokens.css`. O HTML usa Newsreader/Inter e fallbacks; não é evidência de que outra fonte foi homologada. Comparar capturas com as fontes reais carregadas localmente; decidir mudança apenas com evidência e licença. Nunca importar fontes remotamente por conveniência.

Escala candidata (rem equivalentes a px quando raiz=16): auxiliar 12–13; UI 14–16; título de subseção 18–24; título produtivo 26–30; título expressivo 36–44, reduzido em mobile por composição. Entrelinha 1,45–1,6 no texto; 1,1–1,25 em títulos; pesos normal/médio/semibold segundo disponibilidade da fonte. Não usar títulos gigantes nas telas administrativas nem serifar indiscriminadamente controles. Não bloquear zoom.

Reutilizar base de 4 px e tokens 8/12/16/20/24/32/48; acrescentar 64 apenas se recorrente. Controles comuns 44 px de altura preferencial, variante compacta desktop 36 px; áreas de toque frequentes preferencialmente 44 px ou maiores. Raios candidatos 6–8 em controles, 10–14 em superfícies. Separar com espaço antes de introduzir bordas; sombras discretas. Foco visível independente de hover. Usar escala existente, alterar por justificativa, não duplicar tokens.

Shell desktop: sidebar aproximadamente 224–240 px, barra superior 64–68 px, conteúdo com margem interna 24–32 px e largura máxima coerente com o trabalho. Colunas expressivas aproximadamente 60/40 quando o conteúdo justificar, não em todas as páginas. Gestão: largura e densidade por tarefa; tabelas podem ter rolagem própria justificada. Mobile: menu adaptado, coluna única, hierarquia própria, acesso direto às tarefas; não ocultar capacidades existentes. Não copiar os nomes ou breakpoints do protótipo automaticamente. Confirmar 320, 390, 768 e 1440 CSS px e zoom/reflow. Nomes extensos e tradução futura não podem romper o layout.

## 4. Componentes e padrões de experiência

Evoluir `design-system/foundations.css`, componentes existentes e API pública `design-system/index.ts`. Usar MusicalIcon para domínio e Lucide para operações genéricas, preservar catálogo, geometria e sprite homologados. Não criar ícones para preencher espaços. Definir estados normal, hover, foco, pressionado, desabilitado, carregamento e erro quando pertinentes; sem simular resultado de backend.

| Padrão | Diretriz |
|---|---|
| Botões | Uma ação primária por grupo de decisão; secundária discreta; destrutiva semântica, confirmação proporcional; loading impede duplicação sem perder contexto |
| Campos | Rótulo, ajuda e erro associados; altura consistente, erro próximo; preservar valores em falhas, salvo segredos quando aplicável |
| Listas/tabelas | Hierarquia clara, densidade conforme tarefa, alinhamento e ordenação; paginação real; estados vazios e erro acionáveis |
| Diálogos | Foco inicial e retorno, fechamento e teclado previsíveis; ações explícitas; não substituir toda navegação por modal |
| Avisos | Mensagem precisa, próximo passo, sem depender apenas de cor; não divulgar informação sensível |
| Navegação | Separar escopo global/institucional; evidenciar organização e rota; preservar autorização e troca de contexto; não oferecer módulos não implementados |
| Repertório futuro | Um item de navegação, obras e minhas partituras como visualizações internas se homologadas nos contratos respectivos; não alterar modelo de acervo nem antecipar S09/S11 |
| Leitura futura | Documento como protagonista; shell adaptável, partitura original não invertida |
| Login | Fotografia editorial e marca sem competir com formulário; no mobile, faixa de imagem controlada; campo e ação acessíveis sem rolagem desnecessária; manter fluxo S03 |
| Segurança | Orientação por etapas e estados reais, sem ornamento fotográfico; QR apenas se implementado e autorizado, nunca ilustrativo na aplicação |

## 5. Direção artística e ativos

Fotografia editorial de música clássica, iluminação natural ou de concerto equilibrada, enquadramento documental, profundidade e texturas reais. Evitar pessoas com aparência publicitária genérica, ambientes melancólicos e filtros alaranjados excessivos. Pessoas são permitidas quando a cena tem função e naturalidade. Imagens geradas são ilustrativas, nunca registros da OSSA ou retratos de seus membros. Não utilizar notação gerada como partitura funcional. Fotografias próprias/licenciadas podem substituir ilustrações quando houver consentimento e infraestrutura apropriada. Sem upload institucional novo nesta CV02.

| Ativo candidato | Uso |
|---|---|
| concert | Login, identidade editorial e contexto de concerto |
| score | Destaque de ensaio quando houver ensaio real |
| brass | Cabeçalho expressivo; três pistos e tubulação visíveis; nunca prejudicar leitura |
| community | Área comunitária quando disponível |
| stand | Apoio editorial a conteúdo relacionado a ensaios ou acervo |

Manifesto anexo contém hashes, dimensões e bytes dos cinco WebP extraídos do HTML. Total 227.648 bytes. Não carregar todos por padrão. Selecionar imagens de acordo com a função existente; não fabricar comunicados para justificar uma foto. Administração/segurança sem imagens decorativas. Imagens decorativas têm alt vazio; informativas, alternativa apropriada. Reservar proporção, controlar object-position e recorte por viewport; conteúdo textual sobre imagem exige contraste independente do recorte (camada protetora e fallback). Usar arquivos separados, variantes responsivas quando necessário, lazy loading abaixo da dobra; destaque LCP não deve ser lazy. Sem base64 de todo acervo no bundle real.

## 6. Glass e assinatura musical

Glass seletivo: barra superior quando sobreposta a conteúdo, seletor institucional, destaque fotográfico e poucos painéis expressivos. Formulários, tabelas, sidebar principal e conversas permanecem predominantemente sólidos. Candidatos: blur 8–16 px desktop localizado, opacidade elevada (76–90% conforme fundo), borda fina, iluminação interna discreta. Fallback opaco/gradiente com contraste equivalente para mobile e navegadores sem suporte. Evitar blur de tela inteira, animação de filtro e excesso de camadas. Testar rolagem em aparelho real antes de validar custo.

Pentagrama: cinco linhas finas fluidas, derivadas do movimento da marca, SVG decorativo e estático fora da entrada. Não codificar informação por essa ornamentação; ocultar quando faltar espaço. Forma de onda é exploração alternativa, não obrigação de manter seletor no produto. Aprovação da geometria final por inspeção.

## 7. Movimento — referência candidata v16

A saudação na primeira entrada da página inicial deve ser digitada caractere a caractere, não revelada por máscara em largura fixa. Cursor acompanha o texto, pisca poucas vezes no final e desaparece. Candidatos: 60–85 ms por grafema, duração total limitada a 2 s (nomes longos aceleram ou mostram restante de uma vez); cursor 2–3 ciclos de 600–800 ms. Reservar espaço do texto completo para evitar deslocamento; nome completo acessível desde o início, fragmentos decorativos aria-hidden, sem anúncios repetidos. Tratar Unicode, quebra de linha, desmontagem e cancelamento. Pentagrama: traçado fluido 2–2,5 s com atraso de 60–100 ms entre linhas, termina estático. Não bloquear tarefas nem esperar animação terminar. Preferência reduzida tem prioridade, conteúdo imediatamente visível, sem cursor piscante. Sem biblioteca adicional.

Gatilho candidato demonstrado na v16: uma vez na primeira chegada ao Início por ciclo de login/aba, sem repetir em navegação interna, re-render, mudança de tema ou organização. A v16 tenta preservar a indicação de entrada já vista no sessionStorage da aba; se indisponível, mantém o estado em memória da página. A política de recarga é candidata e sua persistência real precisa de teste no navegador alvo. Não alterar a sessão de segurança para implementar animação. Demais páginas sem entradas animadas; feedback cromático de controles em 140 ms, sem deslocamento ornamental, diálogos e avisos utilizáveis imediatamente. Sem loops ou animações de fundo contínuas. O botão “Rever entrada” é exclusivamente do laboratório.

Na v16, a saudação usa grafemas individuais, intervalo máximo de 80 ms (teto nominal de 1,9 s para digitação), cursor que acompanha o texto e pisca por três ciclos de 700 ms. Pentagrama: 2,3 s por linha, escalonamento de 70 ms, total de 2,58 s. O texto completo fica disponível semanticamente durante a animação. As animações param ao trocar de tela, desativar o movimento ou ativar a preferência de redução. Chromium: 160 combinações estáticas (10 interfaces, 2 paletas, 2 modos, 4 viewports), sem overflow global ou erro JS detectado; testes específicos de digitação, finalização, replay, cancelamento, retorno ao Início e login sintético aprovados. A execução foi feita por injeção do HTML porque a navegação direta foi bloqueada pelo navegador do ambiente; persistência em recarga, leitores de tela e fluidez em celular físico não foram verificados.

## 8. Fronteiras da aplicação e dos laboratórios

- Produto: apenas capacidades reais implementadas/integradas, dados provenientes de fontes autorizadas, estados autênticos. Sem dados hardcoded para fingir operação, botões fictícios, QR falso, contadores inventados, respostas artificiais ou navegação para módulos não entregues. Não basta desabilitar um mock com uma etiqueta. Estados vazios reais e feedback legítimo não são mocks.
- Demo funcional: dados sintéticos via seed persistidos no PostgreSQL, API real, mesmas regras de autorização, sem atalhos simulados. Testes podem isolar fronteiras com doubles quando adequado, nunca mascarar lacuna de integração.
- Design Lab oficial: somente dev, componentes reais e exemplos claramente identificados; sem entrada no build de produção. Reutilizar o existente, não criar uma segunda galeria técnica.
- Ateliê: HTML exploratório isolado, candidato a referência em `docs/design-system/referencias/` ou armazenamento de evidência fora da aplicação, caminho final por decisão humana. Preservar uma versão representativa e o registro de decisões, não quinze HTMLs acumulados. Não usar esse HTML como evidência funcional.
- Interfaces a aplicar na CV02: as efetivamente existentes até a S04 (entrada, verificação, conta, seleção de organizações, configurações institucionais, administração de plataforma, TOTP e recuperação, demais rotas reais identificadas no inventário). Home de músico, chat, ensaios, presença, tarefas, repertório e partituras apenas conforme contratos funcionais futuros; nenhuma antecipação. Se não existir início institucional com conteúdo real, usar estado inicial real e útil; não inventar compromissos. Verificar as regras de S04 e S03 antes/depois.

## 9. Engenharia e evidências de qualidade

| Critério candidato | Evidência |
|---|---|
| CV02-V01 Tokens | Auditar novos estilos; cores semânticas e API pública; exceções documentadas; três presets, dois modos e sistema |
| CV02-V02 Contraste | Pares texto comum 4,5:1, texto grande 3:1 e controles necessários 3:1 conforme WCAG 2.2 AA e exceções; verificar estados/overlays |
| CV02-V03 Responsividade | 320/390/768/1440 CSS px, zoom/reflow, nomes extensos, foco, teclado; sem overflow global não intencional |
| CV02-V04 Experiência | Tarefas reais de entrada, seleção, configuração, segurança; estados vazio/carregando/erro/sucesso; nenhum mock funcional no app distribuído |
| CV02-V05 Movimento | Uma entrada, grafemas corretos, sem reexecução indevida, reduced-motion e cancelamento; demais páginas sem animação de entrada |
| CV02-V06 Ativos | Manifesto, finalidade, fallback, recortes, arquivos otimizados; sem dependência de recursos externos para interface essencial |
| CV02-V07 Desempenho | Meta candidata de transferência inicial mobile comprimida ≤500 kB (HTML/CSS/JS/fontes/imagens críticas, cache frio, escopo da rota explicitado); foto destaque desktop ≤150 kB e mobile ≤80 kB, miniaturas ≤30 kB, SVG decorativo ≤10 kB; medir build real, não tamanho do lab |
| CV02-V08 Regressão | Verificar comportamento real e segurança; capturas antes/depois, diff e aceite humano antes de atualizar baseline; nenhum gate desativado |
| CV02-V09 Acabamento | Revisão visual independente por interface: hierarquia, ritmo, alinhamento, tipografia, iconografia, fotografia, consistência, clareza e legibilidade; achados com captura, severidade e reprodução |

IDs acima são rótulos candidatos; reconciliar com catálogo e contratos existentes antes de ativar. Não declarar certificação WCAG nem fluidez mobile com base em screenshot. Medir dispositivo real representativo quando disponível; se indisponível, registrar limitação e reservar validação antes da produção. Para web vitals e latência visual, coletar baseline de aplicação funcional e definir orçamento proporcional antes de gate obrigatório. Não criar índice de beleza ou ferramenta pesada sem necessidade. Achados bloqueantes/altos e critérios obrigatórios devem ser resolvidos; demais dívida só com aceite humano.

## 10. Plano de transição (sem autorização de implementação)

1. Inspecionar a referência v16 e homologar a especificação e as decisões pendentes.
2. Codex em contexto novo: ler AGENTS.md, contratos S03/S04/CV02, inventariar branch e mudanças concorrentes; conferir estado de homologação e versão da marca. Propor matriz de arquivos/rotas/componentes, critérios e evidências; nenhuma edição funcional nessa etapa.
3. Após autorização: evoluir paletas/tokens/fundamentos, componentes, ativos e galeria oficial; testar contraste, acessibilidade e isolamento. Não substituir arquitetura nem adicionar dependências sem justificativa.
4. Aplicar às interfaces reais existentes por fluxo, preservar contratos/autorizações; demonstrar com seeds reais de desenvolvimento; inspeção visual em cada fluxo.
5. Revisão crítica independente proporcional, execução dos gates existentes, medidas de peso e desempenho, diffs visuais, inspeção de ausência de mocks. Registrar divergências com a referência e motivos. Somente após homologação atualizar snapshots, documentação vigente e integrar conforme autorização. Não iniciar S05 automaticamente.

## 11. Decisões ainda abertas

- Substituição de valores do preset `concentus` (sem novo ID), manutenção de Alto e OSSA; confirmar os valores funcionais finais, em particular foco, estados e overlays.
- Manter famílias reais Instrument Sans/Serif ou alterar após comparação renderizada; medidas exatas de escala, geometria e breakpoints.
- Homologação humana da animação v16, geometria do pentagrama e política de recarga; não manter efeito de digitação nas demais telas.
- Local de preservação da referência Ateliê; não versionar todos os experimentos.
- Ativos candidatos e usos reais por etapa; orçamento mobile e critério visual final; nenhuma fotografia fictícia atribuída à OSSA.

## Referências internas

- `docs/design.md`, `docs/development.md`, `docs/testing.md`, `docs/domain.md` (main consultada); `apps/web/src/appearance/tokens.css`, `appearance/palettes/`, `design-system/foundations.css`, `design-system/index.ts` sob o mesmo commit.
- Ateliê v16, capturas `home-dark.png`, `entrada-digitacao.png`, `cursor-final.png` e `testes.json`, `manifesto-imagens.json` desta consolidação; caderno de pesquisa CV02 anterior como material de estudo, não regra normativa.
- WCAG 2.2: https://www.w3.org/TR/WCAG22/ (referência normativa a aplicar nas condições de cada critério).

**Esta proposta não modifica código, documentação vigente, critérios de aceite ou snapshots.**
