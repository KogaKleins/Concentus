# S01 — Identidade visual aprovada

O responsável aprovou a proposta visual da direção B em 03/12/2026, conforme
apresentada no commit `f53ecb4`. O aceite abrange a paleta Concentus, a tipografia,
o símbolo provisório e a composição das cinco prévias. Alto permanece como
preset de demonstração.

## Paletas

| Uso | Concentus claro | Concentus escuro | Alto claro | Alto escuro |
| --- | --- | --- | --- | --- |
| Fundo | Cinza névoa | Grafite azulado | Areia clara | Grafite ameixa |
| Ação principal | Azul ardósia | Azul pálido | Ameixa | Lilás pálido |
| Destaque | Verde mineral | Verde água | Malva | Rosa malva |
| Navegação | Azul profundo | Azul profundo escuro | Ameixa profunda | Ameixa profunda escura |

Os valores completos ficam em
[`tokens.css`](../../apps/web/src/appearance/tokens.css). Os dois presets
incluem pares de ação, texto, estados, foco e visualização de partitura.
O papel marfim e a tinta grafite têm os mesmos valores em todas as variantes.
Alto demonstra a troca de preset e a separação do modo de aparência.

## Tipografia, marca e composição

- Instrument Serif para títulos editoriais e Instrument Sans Variable para
  navegação, leitura e dados. Ambas são distribuídas localmente através do
  Fontsource e licenciadas sob SIL OFL 1.1. O ícone provisório usa traços
  verticais de áudio do Lucide (ISC).
- Uma malha de 4 px sustenta o espaçamento. Bordas finas e raios de 6/10 px
  delimitam controles e superfícies. O destaque de foco tem contorno de 2 px.
  Os estados combinam texto e cor.
- No mobile, a navegação compacta leva às mesmas quatro seções que a lateral
  desktop. O repertório prioriza o próximo programa e o acesso às partes.
  No acervo, a tabela mantém título, materiais e estado visíveis.
- O visualizador dá área à notação em papel claro e oferece ajuste e ampliação.
  A galeria também apresenta login ilustrativo, comunicado e opções de
  enquete de exemplo.
- A preferência da pessoa resolve o modo após selecionar o preset.
  O resolvedor aceita identificadores dos presets locais, com fallback
  Concentus. Valores externos, CSS ou objetos de cor ficam fora do contrato atual.

A referência de implementação fica em [design.md](../design.md).
