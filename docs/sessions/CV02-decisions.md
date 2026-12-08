# CV02 — Registro de decisões humanas

Aprovadas pelo responsável em 08/12/2026, em checkpoints sucessivos D01–D07, D08–D16, D17–D25 com ressalvas consolidadas em D26–D27, D26–D32, D33–D40, D41–D46 e D47–D50. V16 aprovada visualmente; não confundir aceite do planejamento com homologação da implementação. Este registro sintetiza as decisões, não é transcrição literal. Parâmetros provisórios permanecem explicitamente condicionados no contrato.

| ID | Decisão aprovada |
|---|---|
| CV02-D01 | Arquitetura conceitual em camadas — fundamentos, primitivas, compostos, padrões e interfaces; React/TS/CSS existentes, sem framework paralelo. |
| CV02-D02 | Paletas independentes da estrutura — Concentus passa a Grafite & Azul Céu; preservar Alto, OSSA, IDs, precedência, fallback e persistência. |
| CV02-D03 | Fonte única de tokens semânticos — CSS custom properties; sem duplicação injustificada, inclusive semântica da sidebar. |
| CV02-D04 | Consolidação cromática — V16 como referência; correções funcionais por contraste sem redesenho, incluindo bordas #85858B e #7C7C82. |
| CV02-D05 | Hierarquia tipográfica semântica — expressão editorial e produção legível; comparação renderizada antes de eventual troca de famílias. |
| CV02-D06 | Geometria compartilhada — unidade 4 px, densidade contextual, controles adequados ao dispositivo, sem redução global indiscriminada. |
| CV02-D07 | Três modalidades de experiência — expressiva, produtiva e concentração; esta última documentada para módulos futuros. |
| CV02-D08 | Arquitetura modular — entrada pública index.ts, modularização progressiva sem diretórios vazios ou fragmentação artificial. |
| CV02-D09 | Hierarquia de ações — primário, secundário, discreto, destrutivo; loading contextual, sem duplicidade; links para navegar. |
| CV02-D10 | Formulários — controles nativos quando suficientes, mensagens associadas e submissão consistente; preservar segurança e dados conforme contexto. |
| CV02-D11 | Superfícies — planas, delimitadas e Glass seletivo com fallback opaco; evitar cards e decoração indiscriminados. |
| CV02-D12 | Layouts — acesso, workspace, gestão e foco; implementar somente os necessários às capacidades atuais. |
| CV02-D13 | Iconografia — preservar 24 ícones musicais, sprite e catálogo; Lucide operacional, tamanho, alinhamento e acessibilidade. |
| CV02-D14 | Estados — carregamento, vazio, falha, sucesso e acesso indisponível refletem respostas reais; apresentação compartilhada, domínio separado. |
| CV02-D15 | Movimento — V16; expressivo apenas na chegada inicial, feedback funcional discreto, movimento reduzido prioritário. |
| CV02-D16 | Abstração proporcional — DS não contém autorização nem regras de negócio; composições de domínio nos módulos. |
| CV02-D17 | Espaços — distinguir pessoal, institucional e administração global sem alterar autoridade. |
| CV02-D18 | Início — / adaptado à autenticação, destino padrão pós-login; retorno válido tem precedência; somente conteúdo real. |
| CV02-D19 | Identidade — integrar V16 ao login e verificação; preservar contratos S03, não antecipar cadastro ou recuperação S05. |
| CV02-D20 | Minha conta — perfil, aparência, sessões, referência administrativa e saída; reorganizar sem retirar capacidades. |
| CV02-D21 | Seleção institucional — zero/um/múltiplos vínculos; escolha explícita mesmo com um; UUID por URL, isolamento entre abas. |
| CV02-D22 | Navegação — somente funções implementadas e autorizadas; extensível sem arquitetura especulativa nem itens em breve. |
| CV02-D23 | Prévia de preset — isolada, sem alteração global ou gravação até confirmação autorizada; persistir apenas ID. |
| CV02-D24 | Plataforma — espaço global com preset Concentus e modo da conta; preservar descoberta de bootstrap/concessão e MFA. |
| CV02-D25 | Segurança — orientação de etapas reais, sem QR ilustrativo, persistência de segredos ou alteração das garantias S03/S04. |
| CV02-D26 | Consumo e gestão — experiência adaptativa por capacidades cumulativas contextuais; gerir não implica receber conteúdo; sem tipos rígidos ou autorização pela UI. |
| CV02-D27 | Fotografia pessoal antes da V1 — avatar com iniciais na CV02, upload futuro seguro; identidade global, privacidade a definir; chat fora da V1. |
| CV02-D28 | Design Lab — evoluir existente, 12 capítulos: visão geral, identidade, cores, tipografia, dimensões, ícones, componentes, padrões, layouts, movimento, responsividade, acessibilidade. |
| CV02-D29 | Inspeção interativa — componentes React reais, paleta, modo, densidade, variantes e estados aplicáveis. |
| CV02-D30 | Documentação proporcional — finalidade, variantes, estados, acessibilidade, restrições e exemplos reais, sem duplicação. |
| CV02-D31 | Separação de ambientes — Ateliê referência, Lab DEV, demo funcional com API/seed, produto autorizado; retirar demo estática do build sem apagar evidências. |
| CV02-D32 | Manutenção contínua — atualizar Lab e testes quando padrões compartilhados evoluírem. |
| CV02-D33 | Acessibilidade — WCAG 2.2 AA aplicável; testes automatizados, inspeção manual e aceite humano; não alegar certificação integral. |
| CV02-D34 | Matriz — 320, 390, 768, 1440 CSS px; 1920 complementar; três presets e dois modos onde aplicáveis, system e limites; zoom e conteúdo longo. |
| CV02-D35 | Regressão — preservar referências e sucessão rastreável; gerar candidatas/diffs, revisar e aprovar antes de promover, sem enfraquecer gates. |
| CV02-D36 | Desempenho — medir baseline e candidata; orçamento provisório 500 kB transferência mobile, 150/80 kB imagem desktop/mobile, 30 kB miniatura, 10 kB SVG; aprovar limites após medição. |
| CV02-D37 | Ativos — locais, manifesto de origem/licença/hash/finalidade, formatos modernos, carregamento proporcional e sem duplicação. |
| CV02-D38 | Movimento verificável — testar normal/reduzido, duração, cancelamento, layout e repetição; recarga/navegação/tema não reiniciam; ciclo novo após nova autenticação na aba. |
| CV02-D39 | Auditoria estrutural — aproveitar audit:repo; separar violações determinísticas de heurísticas; exceções específicas e justificadas. |
| CV02-D40 | Auditoria visual independente — interface real, evidência localizada, gravidade e correção; tratar bloqueantes/altos antes de homologar. |
| CV02-D41 | Rastreabilidade — decisões CV02-Dxx distintas de IDs VIS; integrar catálogo, sucessão e evidências. |
| CV02-D42 | Matriz vinculante — VIS-008 a VIS-014, 83 critérios-base; detalhar cenários e evidências sem enfraquecer. |
| CV02-D43 | Sucessão formal — substituir apenas obrigações incompatíveis, preservar história e garantias remanescentes. |
| CV02-D44 | Foto na S09 — implementar após infraestrutura segura de arquivos; conta global, não tenant artificial; S15 valida, R05 verifica antes da V1. |
| CV02-D45 | Documentação — contrato, registro de decisões, matriz e referências versionadas; atualizar fontes canônicas sem duplicação. |
| CV02-D46 | Execução por fases — inventário, testes críticos independentes, DS, integração, Lab, verificação, auditoria independente, aceite humano; não criar oito sessões. |
| CV02-D47 | Marca canônica — revisão 03 do PR #8, commit 760c5e7, assinaturas e símbolos originais, favicon; sem recoloração arbitrária pela paleta. |
| CV02-D48 | Tipografia provisória — Instrument Sans Variable e Instrument Serif atuais; comparar Inter/Newsreader renderizados e carregados localmente; escolha humana antes de troca/definitiva. |
| CV02-D49 | Estados cromáticos — valores complementares da tabela normativa; validar efetivamente renderizados; preservar identidade de Alto/OSSA. |
| CV02-D50 | Branch e PR — reutilizar feat/brand-identity-v2 e PR #8; incorporar main S04 preservando históricos, sem force push ou integração antecipada. |

Referência: [contrato](CV02-design-system.md) · [critérios](CV02-criteria.md). A marca revisão 03 foi aprovada em 04/12/2026, conforme [registro anterior](../design-system/cv02/README.md).
