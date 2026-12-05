# CV02 — Identidade visual Concentus 2.0

**Estado: candidata, revisão 01. Não homologada. Não integrar enquanto a S04 estiver em execução.**

A direção artística foi escolhida pelo responsável em conversa: trompete, movimento ascendente, louvor, ágape e conjunto, com C envolvente e J integrado. A geometria e a paleta abaixo são propostas, não substituem os ativos vigentes.

## Candidatos

- [Símbolo vetorial](simbolo-candidato.svg): curvas preenchidas, monocromático adaptável por currentColor quando incorporado ao SVG.
- [Ícone compacto](icone-compacto-candidato.svg): versão óptica, sem os detalhes das válvulas.
- [Paleta candidata](paleta-concentus-candidata.css): valores dos mesmos tokens de paleta existentes, com variantes claro e escuro.

A escolha preliminar é manter Instrument Serif e Instrument Sans na interface. Lettering definitivo, assinaturas horizontal e vertical, versões de exportação e PWA ainda não foram homologados. Não adotar fontes sugeridas por pranchas exploratórias sem decisão humana.

## Verificação preliminar

Os SVGs foram renderizados fora da aplicação com CairoSVG. O ícone compacto foi inspecionado em 128, 64, 32, 24 e 16 px. A legibilidade do J na redução não é garantida.

Foram calculados 17 pares de contraste por modo, 34 no total, com luminância relativa sRGB. Todos atingiram os limites de triagem (4,5:1 para texto e 3:1 para foco/contorno de controle). Exemplos claro/escuro:

| Par | Claro | Escuro |
| --- | ---: | ---: |
| Texto / fundo | 15,66 | 15,66 |
| Texto secundário / fundo | 5,70 | 10,11 |
| Texto do botão / primária | 11,69 | 7,96 |
| Acento / superfície de acento | 5,38 | 7,49 |
| Foco / fundo | 5,15 | 10,79 |
| Contorno do controle / superfície | 4,47 | 5,04 |

Triagem de pares isolados não comprova conformidade WCAG da interface.

## Critérios antes da integração

1. Aprovação humana da geometria e da paleta; refinamento e exportação das assinaturas definitivas.
2. Reconciliar com a S04 homologada, preservando presets Alto e OSSA, identificadores de paleta e preferências da conta.
3. Integrar os ativos no Design System e substituir somente valores do preset Concentus; preservar tokens e componentes, salvo ajustes ópticos justificados.
4. Executar a aplicação e verificar as três paletas, os dois modos e os três viewports de referência; revisar contraste, foco, legibilidade e overflow. Capturas candidatas com diff e aprovação humana antes de atualizar referências canônicas.
5. Executar pnpm verify e CI aplicáveis. Remover os candidatos redundantes ao promover os ativos, conforme a política de higiene, e atualizar documentação de design.

Nesta revisão não foram alterados código de produção, snapshots, contratos da S04, dependências, migrações ou dados. Não foram executados testes da aplicação, CI local ou revisão independente. Sem delegação.
