# S01-CV — Consolidação do Design System

Complemento da S01 já homologada. **Homologado pelo responsável em 03/12/2026.** Referência da S01: commit `94b6f03`. Implementação revalidada até `00daed1`, na branch `feat/design-system-v1` ([PR #3](https://github.com/KogaKleins/Concentus/pull/3)). O escopo da S02 segue definido em seu próprio contrato.

Modelo para implementação/validação: **GPT-6.2 Sol Alto**. Revisão independente: **GPT-6.2 Sol Extra**. Não iniciar S02 antes da homologação deste complemento. Não reabrir S01. Não criar backend, persistência institucional de temas, autenticação, feature de negócio, Storybook ou infraestrutura de CI nesta etapa.

## Contrato
- Identidade: marca própria em superfícies claras/escuras, símbolo, favicon e versões canônicas; PWA completa permanece S15. Não usar ícone de biblioteca como marca.
- Fundamentos: preservar as paletas Concentus e Alto; adicionar OSSA nos dois modos, sem alterar preferência system. Tokens cromáticos, tipografia, espaçamento, dimensões de controles, foco, bordas, elevação e movimento centralizados; densidade de laboratório sem persistência institucional. Conservar proporções e legibilidade da iconografia; geometria não deve ser modificada arbitrariamente.
- Componentes: entrada pública em apps/web/src/design-system/index.ts; variantes e estados dos botões, campos com rótulos e erros associados, seleção, checkbox, área de texto, estado, aviso, progresso, tabela, vazio, cabeçalho, confirmação e abas. Usar elementos nativos quando adequados. Não criar componentes hipotéticos em massa.
- Galeria: dez capítulos navegáveis em /design-lab somente DEV; exemplos utilizam os mesmos componentes da aplicação, controle de paleta, modo, densidade, tamanho e pesquisa dos ícones. Padrões de composição e largura simulada, com links para protótipos reais. Nenhum dado institucional real.
- Preservar funções e comportamento dos protótipos S01. Não ampliar escopo; refatorar estilos comuns de forma incremental. Não criar dependências sem necessidade.

## Critérios atômicos e evidências
| ID | Critério obrigatório | Evidência exigida |
|---|---|---|
| VIS-001.1 | 24 SVGs canônicos, únicos, editáveis, correspondentes ao sprite | Teste Node de integridade e inspeção dos 24 símbolos |
| VIS-001.2 | Catálogo e IDs React consistentes | Teste automatizado; render real do sprite em 16/20/24/32/48 px |
| VIS-001.3 | Marca, favicon e desenho dos símbolos fiéis à referência homologada | Capturas das variantes em claro/escuro; aceite humano |
| VIS-002.1 | Três presets × dois modos completos; Concentus e Alto preservados | Comparação de valores; testes de contraste semântico |
| VIS-002.2 | Troca de tema/paleta, fallback, system e preferência persistida sem vazamento de contexto | Testes existentes e execução no navegador; trocar organização e retornar da galeria |
| VIS-003.1 | Dimensões, foco, densidade, tipografia e movimento compartilhados | Teste de presença e inspeção do uso real dos tokens |
| VIS-003.2 | Densidade afeta controles; toque e movimento reduzido respeitados | Teste real em viewport e emulação de preferências |
| VIS-004.1 | Variantes e estados dos componentes, campo inválido com associação de mensagens, submit/reset, progresso, filtro e vazio funcionam | Exercitar cada exemplo; verificar acessibilidade e validação |
| VIS-004.2 | Diálogo confirma uma vez, cancelar/Escape não executam e foco retorna; abas operáveis por setas/Home/End | Testes de interação reais e verificação negativa |
| VIS-004.3 | Protótipos usam componentes compartilhados e preservam busca, navegação, zoom e temas | Testes funcionais dos protótipos e comparação visual |
| VIS-005.1 | Dez capítulos do Lab utilizam componentes reais, sem simular operações institucionais | Inspeção do código e navegação |
| VIS-005.2 | Galeria exclusivamente DEV, sem rota utilizável nem módulo do Lab no build de produção | Build real e inspeção de artefatos + navegação via preview |
| VIS-006.1 | 390×844, 768×1024, 1440×900, três presets e claro/escuro, sem overflow horizontal de página ou clipping relevante | Capturas e inspeção real; rolagem intencional de tabelas/partitura/área de preview permitida |
| VIS-006.2 | Teclado, foco, contraste e nomes acessíveis; estados não dependem exclusivamente da cor | Inspeção real da árvore de acessibilidade e interação |
| VIS-007.1 | Instalação congelada, typecheck, build e testes aprovados no monorepo | Saídas de pnpm e commit verificado |
| VIS-007.2 | Documentação, fonte única e governança alinhadas; revisão independente e aprovação final | Diff, relatório, evidências e aceite humano |

Critérios ativos não se tornam aprovados somente pela presença do código. S02 implementará CI, Playwright, catálogo de testes e snapshots permanentes. Nesta etapa, capturas e testes no ambiente real são obrigatórios, sem exigir ferramentas de S02 antecipadamente. Usar navegador disponível ou inspeção humana documentada; não fabricar resultados. As capturas homologadas servem de entrada para S02. Não atualizar referências visuais sem autorização.

## Registro da correção após revisão independente

Em 03/12/2026, o responsável autorizou as correções da revisão de
`f5e4e00`, o fortalecimento dos testes, o versionamento das duas pranchas
v02 e as alterações documentais sensíveis necessárias para registrar essas
decisões. A autorização preserva os critérios e a homologação da S01.
Ela mantém a geometria da identidade sujeita a decisão humana e encaminha
a correção para uma nova revisão independente em GPT-6.2 Sol Extra.

Os commits de implementação e os primeiros testes antecedem o registro
dos critérios atômicos em `293abc0`. A revisão independente local analisou
esse histórico e o ajuste `f5e4e00`. Os testes acrescentados na correção
reproduzem as contraprovas daquela revisão e registram RED/GREEN para elas.
Esse registro é posterior à implementação inicial. No RED, cada
contraprova foi aplicada separadamente a uma cópia descartável. A troca de
rótulos falhou em VIS-001.2, o traço divergente falhou em VIS-001.1 e o
foco da cor da superfície falhou em VIS-002.1 nas seis variantes. No GREEN,
a árvore íntegra passou nos 11 testes web e nos dois smokes locais.
O aceite visual inclui o
[cotejo com as pranchas aprovadas](../design.md#cotejo-com-as-pranchas-v02).

## Homologação humana

O responsável aceitou a assinatura horizontal atual, as simplificações
vetoriais dos ícones, incluindo Flauta, Metais e Trombone, e as demais
diferenças ópticas do cotejo com as pranchas v02. A ausência de SVGs
canônicos para as duas assinaturas verticais e para o símbolo isolado
claro bicolor fica como pendência leve de completude dos ativos, sem
bloquear o aceite de VIS-001.3 ou VIS-007.2.

A revalidação independente em **GPT-6.2 Sol Extra** cobriu `6ac8f9a` e o
diff do ajuste final registrado em `00daed1`. A validação local passou
na instalação congelada, no typecheck, no build, nos 11 testes web e nos
dois smokes HTTP, com zero skips. A matriz em Chrome registrou 270
medições, 144 verificações de contraste e 69 capturas, sem ocorrências
do axe no escopo exercitado. Os logs e as capturas foram gerados localmente
em `artifacts/s01-cv/correcoes-revisao/`.

## Transição para S02

O commit `00daed1`, as pranchas v02 versionadas e os critérios VIS acima
formam a referência para a regressão visual. As capturas locais orientam
a seleção de cenários e a comparação inicial. A criação dos snapshots e
da infraestrutura de testes pertence à S02. A pendência dos três SVGs
fica registrada sem ampliar o escopo dessa sessão.

## Roteiro de encerramento
No checkout da branch, preservar trabalho local; executar instalação congelada e pnpm typecheck, pnpm build, pnpm test. Encerrar dev antes do smoke conforme README. Iniciar pnpm dev e inspecionar /design-lab e /demo, todos os critérios acima. Testar produção com preview do build. Registrar resultados, capturas, limitações e alterações. Resolver bloqueios de implementação, solicitar revisão Sol Extra e aprovação humana; integrar sem force-push. A homologação deste complemento é distinta da S01, que permanece homologada.

Próxima sessão após homologação: **S02 — Engenharia, testes e qualidade**, **GPT-6.2 Sol Alto** ([contrato](S02-engineering.md)). S02 usa a identidade homologada como baseline e R01 audita também o complemento.
