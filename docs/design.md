# Design do Concentus — direção B aprovada como base

Direção **Instrumental e contemporânea**, escolhida pelo responsável em 02/12/2026: acervo profissional, precisão, discrição e legibilidade, sem estética genérica de IA. O refinamento visual da S01 foi aprovado em 03/12/2026, conforme o [registro de aceite](sessions/S01-design-proposal.md).

## Experiência
Mobile-first para músicos, desktop para gestão. Identidade e componentes comuns a todas as organizações, contexto por nome/símbolo e imagens em espaços controlados. Partitura protagonista; hierarquia tipográfica, espaçamento com respiros, alinhamento, densidade adequada, estados claros. Evitar gradientes gratuitos, excesso de cards, sombras, ícones decorativos, arredondamentos exagerados, métricas sem finalidade e aparência padrão do framework. Interface inicial em português; WCAG 2.2 AA como meta.

## Temas desde S01
- **Claro, escuro e sistema** desde o início, com seletor de aparência acessível, mudança imediata sem recarregar e acompanhamento de mudança do sistema quando selecionado. A partir da S03, a preferência é local em uso anônimo e sincronizada pela conta quando autenticado. O modo Sistema segue o dispositivo.
- Separar modo de aparência (light/dark/system) da escolha de paleta. Uma paleta possui variantes claras e escuras; não escurecer automaticamente por inversão. Usar identificador de paleta e resolver modo independentemente.
- Fonte única de tokens: CSS custom properties, integradas ao Tailwind e shadcn/ui. Separar valores de paleta dos tokens semânticos (background, surface, foreground, muted, primary, primary-foreground, accent, border, focus, success, warning, danger e equivalentes). Componentes consomem tokens semânticos; não usar hex/RGB/classes de cor fixa nos componentes de UI, salvo exceções documentadas (ex.: conteúdo do PDF, imagem externa). Tipografia, espaços, raios e elevação também centralizados.
- Definir contrato tipado e pequeno de paleta, com fallback para padrão Concentus; permitir troca simples em um único ponto de configuração, sem editar componentes. Demonstrar com uma paleta alternativa de teste nos dois modos. Não introduzir gerador de temas, biblioteca adicional ou banco de temas sem necessidade.
- Na S04, o admin da organização seleciona um dos presets homologados, Concentus, Alto ou OSSA, nas configurações institucionais. O banco guarda apenas o identificador do preset. Usar Concentus na criação da organização e como fallback para identificador ausente ou inválido. Reutilizar a resolução homologada com o modo de aparência da conta e limpar a aparência anterior ao trocar de organização. Verificar contraste e isolamento com os tokens existentes. Editor de paletas, valores de cor arbitrários e upload de temas ficam fora da V1 inicial.
- Na S04, identificar a organização pelo nome e por monograma textual opcional de até três caracteres, com iniciais do nome como fallback. Logotipos institucionais próprios dependem da infraestrutura de armazenamento e validação de arquivos. Os critérios de persistência, autorização e aplicação real constam da [matriz da S04](sessions/S04-criteria.md).
- Visualizador de partituras mantém legibilidade do documento original; modo escuro altera o shell, não inverte automaticamente a partitura.

## Entrega S01 — GPT-6.2 Sol Alto
Apresentar uma proposta refinada da direção B, com variantes claras/escuras e, se útil, duas variações de paleta dentro da mesma direção. Paleta exploratória de referência: #F6F7F9, #DFE4E8, #263B52, #507D83, #18212B (não homologada como valores finais). Definir pares semânticos com contraste verificado, tipografia/licenças, marca tipográfica provisória, espaçamento, raios, bordas, estados e iconografia. Prototipar login, repertório mobile, obra/visualizador, gestão desktop do acervo e comunicado/enquete com dados sintéticos; demonstrar claro/escuro/system e troca de paleta sem alterar componentes. Mostrar capturas mobile/tablet/desktop, verificar teclado, foco, contraste, persistência e isolamento de tema. Humano aprova valores e composição antes da UI definitiva.

Toda alteração visual exige execução real, interação, inspeção de capturas e acessibilidade nos tamanhos de referência e ambos os modos (docs/testing.md). S01 mantém protótipos explicitamente separados do produto real; sem botões fictícios apresentados como funcionais. S02 estabelece regressão visual com baseline aprovado; atualizar apenas com diff e aceite humano. Revisar respiros, alinhamento, overflow, densidade, tipografia, foco, estados e legibilidade da partitura.

As referências aprovadas estão nos [tokens semânticos](../apps/web/src/appearance/tokens.css), nos [componentes da galeria](../apps/web/src/demo/Demo.tsx) e no [seletor de aparência](../apps/web/src/appearance/AppearanceControl.tsx). Cada sessão implementa e testa ambos os modos desde sua primeira tela. S15 revisa consistência e acessibilidade, não introduz dark pela primeira vez.

## Transição CV02 — Design System 2.0
A [especificação consolidada CV02](sessions/CV02-design-system-2.md) registra a direção artística e as 39 decisões humanas aprovadas em 10/12/2026. A [referência Ateliê v16](design-system/referencias/cv02-atelie/README.md) é visual e não funcional. A implementação ainda não foi autorizada; o Design System 1.0 descrito abaixo continua sendo a baseline técnica vigente até integração e homologação da CV02. Para o retorno do agente, seguir [CV02-retorno-agente](sessions/CV02-retorno-agente.md). Conflitos entre baseline e direção futura devem ser explicitados no plano; não alterar regras funcionais ou de segurança.

## Complemento visual — Design System 1.0

A referência v02 de marca e iconografia e a paleta OSSA (preto/dourado) foram aprovadas pelo responsável. A direção B, fontes Instrument Sans/Instrument Serif e paletas Concentus/Alto permanecem vigentes. OSSA é um terceiro preset, claro/escuro/system, sem editor institucional antecipado. A marca é própria, com versões vetoriais em [brand](../apps/web/src/design-system/brand); seu dourado é parte da identidade, não autorização para colorir a interface inteira. Use versão adequada à superfície; não usar AudioLines ou outro ícone stock como marca. Favicon próprio; ícones PWA completos serão integrados em S15.

- Fonte canônica: [24 SVGs](../apps/web/src/design-system/icons), [catálogo](../apps/web/src/design-system/icons.json) e sprite derivado. O redesenho manual segue a prancha v02 com as diferenças ópticas aceitas na S01-CV. Malha 48, traço 2,6, cantos arredondados, currentColor, tamanhos 16/20/24/32/48. Use MusicalIcon para domínio e Lucide para operações genéricas; sem novos símbolos improvisados. Regenerar sprite e atualizar catálogo/teste juntos.
- Entrada pública em [design-system/index.ts](../apps/web/src/design-system/index.ts). Componentes: Button, Field, TextInput, Select, TextArea, Checkbox, Status, Notice, Progress, PageHeading, Table, EmptyState, ConfirmAction e Tabs. Reutilizar antes de criar novo componente; evoluir conforme demanda, não duplicar estilos. Primitivas iniciais nativas React sem novas dependências, compatíveis com tokens existentes; não declarar biblioteca shadcn completa. Adoção de primitivas adicionais conforme necessidade e arquitetura.
- Design Lab em /design-lab somente no servidor dev; usa componentes reais, dez capítulos (visão geral, identidade, cores, tipografia, dimensões, iconografia, componentes, padrões/layouts, responsividade e acessibilidade), permite paletas/modos, densidade, tamanho e pesquisa de ícones. Área de largura simulada não substitui teste de viewport real. Não deve entrar no build de produção. Não confundir com aplicação real; dados fictícios.
- Verificar 3 paletas × 2 modos, teclado/foco, contraste, overflow 390/768/1440, acessibilidade, capturas e regressão visual. Referências só mudam após aceite humano. Antes de S02, comprovar build, testes, sprite, interação e fidelidade visual no checkout real conforme [S01-CV](sessions/S01-CV-design-system.md). R01 verifica complemento. Não reabrir S01 ou alterar regras de negócio.

### Fundamentos e evolução
Na S03 os valores de cor ficam em `appearance/palettes/concentus.css`, `alto.css` e `ossa.css`, com o fallback e a precedência homologados. Os tokens semânticos, espaçamentos e famílias tipográficas continuam em `appearance/tokens.css`. [foundations.css](../apps/web/src/design-system/foundations.css) concentra escalas de texto, pesos, dimensões de controles, foco, densidade, raios adicionais e movimento. Componentes consomem esses valores; não duplicar tokens. Dimensões específicas de uma composição podem ser locais com justificativa, não copiar estilos de controle. A espessura dos SVGs musicais é parte da geometria homologada, não uma preferência de usuário. A densidade compacta é demonstração local; controles de toque mantêm tamanho confortável. Novos componentes entram pela API pública, com exemplo no Lab, critérios de interação e testes. Field associa o rótulo, a ajuda e o erro ao controle. O filho direto deve encaminhar os atributos ao controle rotulável. A função de renderização também pode encaminhar esses atributos. Não declarar cobertura de acessibilidade por inspeção de código ou contraste isolado.

O [registro de paletas](../apps/web/src/appearance/theme.ts) é a fonte dos
identificadores e rótulos dos dois seletores e da validação de presets. As
variantes cromáticas continuam em CSS. As áreas de rolagem intencional
preservam o acesso por teclado e a ação focada visível.

### Cotejo com as pranchas v02

As pranchas originais aprovadas ficam na documentação, fora da aplicação.
Consulte a [identidade e OSSA](design-system/referencias/concentus-identidade-v02.png)
e a [iconografia musical](design-system/referencias/iconografia_musical_concentus_v02.png).

- Marca. As duas assinaturas horizontais e os símbolos isolados conservam
  a clave, os arcos, os pontos e o livro aberto. Os SVGs têm diferenças
  ópticas de contorno, abertura dos arcos e espaçamento do lettering em
  relação à prancha raster. O acervo atual tem assinaturas horizontais e
  símbolos isolados. As assinaturas verticais da prancha ainda carecem de
  arquivos canônicos exportados. Para o símbolo isolado, a prancha mostra
  versões bicolores sobre as duas superfícies. Os ativos atuais incluem
  a versão escura bicolor e uma versão monocromática adaptável. A versão
  clara bicolor do símbolo aparece na assinatura horizontal.
- Ícone compacto. O favicon usa a clave e o livro em dourado sobre fundo
  escuro, como as versões reduzidas da prancha. A versão grande com o
  símbolo completo corresponde à referência para a futura PWA em S15.
- Iconografia. O catálogo contém as mesmas 24 categorias e rótulos, na
  mesma ordem. O vetor normaliza o traço e simplifica detalhes internos.
  A Flauta tem chaves alinhadas, Metais simplifica as voltas internas e
  Trombone tem diagonal e vara com proporções distintas da prancha.
  Madeiras e Clarinete continuam próximos a 16 px. Usos informativos
  devem levar rótulo ou nome acessível.
- Paleta. Os 12 valores de OSSA explicitados na prancha coincidem com os
  tokens, seis por modo. As cores de Concentus e Alto seguem os valores
  da S01.

O responsável homologou a assinatura horizontal, as simplificações dos
ícones e as diferenças ópticas restantes em 03/12/2026. Os SVGs das duas
assinaturas verticais e do símbolo isolado claro bicolor ficam como
pendência leve de completude, sem bloquear o aceite. Os ativos existentes
e o favicon compõem a referência visual aprovada. Veja o
[registro da homologação](sessions/S01-CV-design-system.md#homologação-humana).
