# CV02 — Identidade visual Concentus 2.0

**Estado: revisão 02, direção artística e símbolo de referência aprovados. Ativos vetoriais em revisão; não integrar durante a S04.**

Fonte artística: prancha fornecida pelo responsável na conversa, intitulada “Painel de Identidade Visual Concentus 2.0”. O vetor anterior foi rejeitado por perda de delicadeza e fidelidade. A reconstrução utiliza coordenadas medidas visualmente no recorte de 790 × 660, curvas Bézier e cores sólidas; sem imagens incorporadas. Não é uma nova direção artística.

## Ativos

- [Símbolo para fundo escuro](simbolo-escuro.svg), [fundo claro](simbolo-claro.svg) e [monocromático](simbolo-monocromatico.svg).
- [Assinatura horizontal escura](concentus-horizontal-escuro.svg) e [clara](concentus-horizontal-claro.svg).
- [Assinatura vertical escura](concentus-vertical-escuro.svg) e [clara](concentus-vertical-claro.svg).
- [Favicon](favicon.svg): redução óptica que omite as válvulas.
- [Paleta candidata](paleta-concentus-candidata.css) e [triagem de contraste](contraste.md).

O lettering em estudo utiliza contornos de EB Garamond 12 Bold, Copyright 2010–2012 Georg A. Duffner, SIL Open Font License 1.1. Não incorpora arquivos de fonte nem requer dependência em produção. Não altera Instrument Serif e Instrument Sans na interface. As assinaturas ainda precisam de aceite; a versão com o lema permanece pendente. Ícones PNG de 192/512 px foram exportados localmente, mas a integração da PWA permanece posterior.

## Verificação e integração

Os oito SVGs foram analisados como XML e renderizados fora da aplicação com CairoSVG. O favicon foi inspecionado a 128, 64, 32, 24 e 16 px; detalhes não são garantidos na menor dimensão. Os 34 pares de contraste calculados atingiram seus limites isolados; isso não comprova acessibilidade integral.

Antes de promover os ativos, homologar a fidelidade vetorial, lettering e paleta, reconciliar com a S04 e preservar Alto/OSSA, identificadores de presets e preferências individuais. Integrar no Design System sem modificar regras de negócio. Validar aplicação real em três resoluções, duas aparências e três paletas; aprovar diferenças visuais intencionais antes de substituir snapshots. Executar pnpm verify e CI. Preservar a referência artística e eliminar candidatos redundantes após promoção.

Sem alterações em código de produção, snapshots, contratos da S04, dependências ou migrações. Não foram executados testes da aplicação nem revisão independente nesta etapa.
