# CV02 — Manual de identidade visual

**Revisão 03 · proposta visual aprovada em 04/12/2026; homologação na aplicação pendente.**

## Identidade

Louvor, ágape e conjunto. O C envolvente, o trompete de três válvulas, as ondas e o J integrado preservam a geometria vetorial da revisão 02. A referência artística é a prancha aprovada pelo responsável, preservada no pacote local; não é o arquivo de produção.

## Assinaturas

| Uso | Ativo |
| --- | --- |
| Cabeçalho e navegação | `concentus-horizontal-{claro,escuro}.svg` |
| Apresentação e comunicação | `concentus-horizontal-{claro,escuro}-lema.svg` |
| Composição central | `concentus-vertical-{claro,escuro}.svg` |
| Capa e cartaz | `concentus-vertical-{claro,escuro}-lema.svg` |
| Símbolo | `simbolo-{claro,escuro}.svg` |
| Uma cor | `simbolo-monocromatico.svg` |
| Favicon | `favicon.svg` |

Selecionar a variante pela superfície, não exclusivamente pelo modo da conta. Não inverter automaticamente, recolorir por tenant ou aplicar brilho e sombra. O SVG monocromático usa currentColor em contexto inline. Para exportação estática, definir explicitamente a cor.

## Proporções e redução

- Símbolo: viewBox 790 × 660; favicon: 100 × 100. Preservar proporções.
- Horizontal: 1190 × 300. Vertical sem lema: 820 × 710; com lema: 820 × 750.
- Área de proteção proposta: X = 10% da largura visível do símbolo, além dos limites visíveis da assinatura em todos os lados.
- Larguras mínimas candidatas: horizontal e vertical sem lema 160 px; horizontal com lema 640 px; vertical com lema 420 px; símbolo 48 px; compacto 16–47 px. Confirmar na aplicação; usar versão sem lema ou símbolo quando faltar espaço.
- Não deformar, contornar, sobrepor a fundos de baixo contraste ou alterar as ondas.

## Tipografia

Lettering em contornos de EB Garamond 12 Regular (SIL Open Font License 1.1; Georg A. Duffner, 2010–2012). Lema em traços geométricos SVG. Sem incorporação de arquivos de fonte ou dependências novas. Instrument Sans e Instrument Serif continuam na interface.

## Paleta

Azul profundo #08151D; azul petróleo #12303F; dourado #CDA454; marfim #F4EBDD; verde profundo #152321 como referência de apoio; dourado escurecido #91631F para marca e lema sobre claro. O CSS candidato define os valores semânticos, e a triagem documenta 34 pares. Preservar Alto, OSSA e os identificadores de presets.

## Integração após S04

Promover somente ativos homologados para apps/web/src/design-system/brand e apps/web/public/favicon.svg. Substituir os valores de concentus.css conforme a paleta aprovada, sujeito à validação visual e de acessibilidade na aplicação. Preservar componentes, contratos, preferências, regras e segurança. PWA continua na S15. Verificar Design Lab, login e fluxos S04; três paletas, dois modos, três viewports de referência, teclado, foco, contraste e overflow. Gerar candidatas e comparar as 36 referências canônicas e as capturas funcionais aplicáveis. Atualizar snapshots apenas após aceite humano. Executar pnpm verify e CI; não declarar sucesso de verificações não executadas. Eliminar candidatos redundantes após promoção preservando o histórico.

## Evidências e limites

12 SVGs analisados como XML e renderizados localmente; oito assinaturas com contornos do símbolo conferidos contra a revisão 02. Sem elementos image ou text nas assinaturas. Os PNGs 192/512 e a prancha estão no pacote local, não foram integrados. A aprovação artística não equivale ao aceite da aplicação. Lettering, lema e proposta cromática aprovados na revisão 03; área de proteção e limites de redução devem ser confirmados no contexto real. A aprovação dos materiais não encerra a homologação da CV02. Não houve testes da aplicação ou revisão independente nesta rodada. PR em rascunho, sem merge durante S04.
