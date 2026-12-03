# Design do Concentus — decisão visual pendente

Não existe paleta, tipografia, logo ou layout homologado. Não inventar identidade definitiva nem usar visual genérico de dashboard gerado por IA. A direção de design será resolvida dentro de S01, antes de construir interfaces funcionais; não adicionar uma fase infinita de design. A fundação técnica pode avançar em paralelo, mas S03 e UI definitiva dependem da aprovação humana do design.

## Briefing aprovado
Produto musical, profissional, sóbrio, expressivo e funcional. Uma identidade Concentus, não white-label; nome/símbolo e imagens de organizações em espaços controlados. Mobile-first para músico, desktop para gestão; tema claro/escuro e preferência system, WCAG 2.2 AA como meta. Hierarquia tipográfica, espaçamento com respiros, alinhamento, densidade apropriada e consistência. Interface em português inicialmente. Partitura é protagonista: leitura ampla, navegação clara, sem decoração que prejudique leitura. Evitar gradientes gratuitos, excesso de cards, ícones decorativos, sombras exageradas, paleta padrão do framework, painéis de métricas sem propósito e layouts clonados.

## Entrega de design em S01 (GPT-6.2 Sol Alto; revisão opcional Astra Médio)
Agente propõe duas direções visuais distintas, com justificativa musical, paleta semântica (hex claro/escuro), tipografia/licenças, escala de espaçamento, raios, bordas, estados, iconografia, marca tipográfica provisória e composição. Produzir protótipos navegáveis ou estáticos reais em ambiente local, com dados fictícios: login, repertório mobile, obra/visualizador de partitura, gestão desktop do acervo e comunicado/enquete. Testar tamanhos mobile/tablet/desktop e teclado/contraste. Mostrar capturas ao humano; não escolher automaticamente a direção. Usar shadcn/ui como primitives adaptadas, não como identidade.

Após aprovação, registrar tokens e componentes no código e neste documento (referências aos arquivos, não duplicar valores), navegação e regras de composição, estados loading/vazio/erro/sucesso/foco/disabled, tema e regras de marca. Evolução por sessão usa esta linguagem. S15 verifica consistência e acessibilidade, não cria identidade pela primeira vez.
