# CV02 — Consolidação visual e Design System 2.0

**Estado:** planejamento aprovado pelo responsável em 08/12/2026; implementação e homologação pendentes. Pré-requisito: S04 homologada (main da39a50b8b54ca23c979619d8b92f6932fd0d31e). Branch `feat/brand-identity-v2`, [PR #8](https://github.com/KogaKleins/Concentus/pull/8), rascunho. Não integrar nem iniciar S05 antes de homologação. IDs: VIS-008, VIS-009, VIS-010, VIS-011, VIS-012, VIS-013, VIS-014.

Leia [AGENTS](../../AGENTS.md), [roadmap](../roadmap.md), [design](../design.md), [development](../development.md), [testing](../testing.md), [security](../security.md), S03/S04 e as [50 decisões](CV02-decisions.md), [83 critérios](CV02-criteria.md), [referências e manifesto](../design-system/references/atelie/README.md). A especificação histórica V16 é referência de intenção: quando divergir, prevalecem decisões e contrato CV02. Não tratar aceite de estética/planejamento como evidência de implementação.

## Escopo e fronteiras

Evoluir DS existente React/TypeScript/CSS/Tailwind, sem framework concorrente, Storybook, mudança de stack, API, esquema de banco, autoridade, autenticação, segurança, limites de sessão, isolamento, migrações ou lógica de negócio não autorizada. Única mudança de navegação funcional aprovada: início adaptado à autenticação e destino padrão após login, preservando retorno válido e revalidação do servidor. Preservar S03/S04 e operações reais: entrada/verificação, conta/perfil/aparência/sessões/saída, organizações (0/1/múltiplas, escolha explícita), contexto por UUID/aba, configurações nome/monograma/preset, vínculos/papéis, plataforma, bootstrap/MFA/recuperação/troca/códigos. Pessoal e plataforma usam Concentus; institucional usa preset do tenant. Conta determina modo claro/escuro/system. Não revelar recursos privados nem oferecer ações sem capacidades; UI não autoriza. Não introduzir módulos S05+, chat, cadastro, reset, upload de foto, logotipo institucional, editor de cores, repertório ou leitor fictício. Avatar usa iniciais, foto S09 (D44). Foco musical futuro apenas documentado.

## Fundação normativa

Ateliê: musicalidade, humanidade, serenidade, precisão, autenticidade e proporcionalidade. Marca revisão 03 aprovada em 04/12, commit 760c5e7c5d3dfd39327395f4bb5404d77a921f79; utilizar os SVGs originais de [cv02](../design-system/cv02/README.md) e favicon, sem redesenho/recoloração arbitrária. Assinaturas adequadas ao fundo; dourado da marca #D5B57C como ornamento, não texto informativo sobre fundo claro. A paleta candidata histórica do PR #8 não é o contrato de interface.

| Papel Concentus | Claro | Escuro |
|---|---|---|
| Fundo | #FAFAFA | #181819 |
| Sidebar | #F5F5F5 | #1D1D1E |
| Superfície | #FFFFFF | #232324 |
| Elevada | #F0F0F1 | #2B2B2D |
| Ativa/seleção | #EBEFF2 | #303236 |
| Texto | #252629 | #F1F1F2 |
| Texto secundário | #62656B | #B7B7BC |
| Link/destaque/foco | #28678D | #91C7EC |
| Ação primária | #C9E5F7 | #A7D4F2 |
| Hover | #B8DDF4 | #B8DFF7 |
| Pressionada | #A8D1EA | #91C7EC |
| Texto da ação | #17374D | #142735 |
| Separador | #E2E2E5 | #39393C |
| Borda de controle | #85858B | #7C7C82 |
| Desabilitado fundo | #F0F0F1 | #2B2B2D |
| Desabilitado texto | #62656B | #B7B7BC |
| Sucesso | #32664C | #A5D9BD |
| Aviso | #79501A | #F1CC94 |
| Fundo aviso | #F7EBD7 | #4A3927 |
| Perigo | #A3392B | #F2A99D |
| Fundo perigo | #F9E7E4 | #442925 |
| Texto ação destrutiva | #FFFFFF | #321B18 |

Manter IDs concentus/alto/ossa, preservar valores originais Alto/OSSA, estender papéis novos com contraste e identidade correspondente. Tokens semânticos únicos; rever associação sidebar/inverse. Corrigir somente incompatibilidades funcionais justificadas; mudanças materiais voltam ao responsável. Prévia isolada até PATCH autorizado; não mudar tema antes do sucesso. Foco afastado ou em duas camadas se necessário. Validar cores compostas e estados renderizados; separadores decorativos não precisam fingir contraste de controle.

Fontes: Instrument Sans Variable + Instrument Serif provisórias. Comparar com Inter + Newsreader sob os mesmos conteúdos/viewports, fontes locais efetivamente carregadas e licenças verificadas; apresentar ao responsável antes de escolha definitiva ou troca. V16 declara famílias sem garantir carregamento. Hierarquia auxiliar 12–13, UI 14–16, seção 18–24, produtivo 26–30, expressivo 36–44 CSS px; line-height 1,45–1,6 texto e 1,1–1,25 títulos; responsiva. Base 4 px, raios controles 6–8 e superfícies 10–14, controle compacto desktop 36, padrão 44, amplo 52, toque frequente preferir 44. Sidebar desktop 224–240, topbar 64–68, margens 24–32; referência, não dimensões rígidas que impeçam reflow. Glass seletivo desktop blur 8–16 e opacidade 76–90%, fallback opaco/mobile, sem prejudicar contraste.

API pública index.ts; preservar 14 controles e MusicalIcon, evolução modular proporcional, sem duplicar CSS. Botão contextual busy, prevenção duplicada, semântica link/ação, campos associados, diálogos e abas acessíveis, estados reais. Padrões acesso/workspace/gestão/foco (foco somente futuro). Layouts adaptam-se por capacidades, não por tipos rígidos de usuário. Marca e fotografia editorial sem distração; segurança sólida, sem QR ilustrativo. Home com saudação e acesso real a organizações/conta; nenhum dado inventado. Não forçar lista de organizações quando ausência legítima; seleção explícita preservada.

Movimento V16: digitação por grapheme até 80 ms, total nominal 1,9 s; cursor 3 ciclos de 700 ms; pentagrama cinco linhas, 2,3 s por linha e stagger 70 ms (total 2,58 s). Reservar espaço, texto integral disponível semanticamente de início, fragmentos aria-hidden, cancelar ao desmontar e ao reduzir movimento. Primeiro acesso ao início autenticado por ciclo de utilização naquela aba, não repetir em reload/navegação/tema/tenant; nova autenticação pode novo ciclo; sessionStorage de apresentação com fallback em memória, sem credenciais ou alteração de autenticação. Se armazenamento indisponível, documentar limitação de reload; lab pode replay. Demais páginas sem animação de entrada, feedback de cor 140 ms, spinner funcional permitido, sem loops decorativos.

## Qualidade e checkpoints

Lab DEV com 12 capítulos e componentes reais; inspetor de modo/paleta/densidade/estado/contraste, documentação proporcional. Ateliê somente referência histórica; demo funcional real com seeds sintéticos e API/PostgreSQL descartável; retirar demo estática do bundle após mapear dependências e substituir evidências de forma autorizada. Não servir referência HTML ou base64 como produto. Novos componentes futuros atualizam Lab/testes.

WCAG 2.2 AA aplicável: 4,5:1 texto comum, 3:1 texto grande e não textual essencial, teclado, foco visível/não inteiramente oculto, nomes e estados, texto 200%, reflow 320 CSS px, alvos 24 CSS px ou exceções normativas e preferência 44 para toque. Testar 320, 390×844, 768×1024, 1440×900 em três presets × dois modos institucionais (24 combinações por superfície aplicável), Concentus global, system, 1920 e limites complementares. Casos longos, estados e tecnologia assistiva real; sem alegar certificação integral. Teste de movimento normal independente de snapshots estáticos.

Orçamentos candidatos (kB decimais): carga inicial mobile fria comprimida 500; imagem desktop 150, mobile 80, miniatura 30, SVG 10. Medir baseline antes de definir gate definitivo, com build servido, compressão documentada, perfil CPU/rede/viewport/browser, repetições e relatório. LCP ≤2,5 s, CLS ≤0,1, INP ≤200 ms são referências de boa experiência; laboratório não comprova INP de campo p75. Medir latência de interações e explicar limites. Sem SaaS/telemetria externa. Antes da implementação definitiva, apresentar comparação tipográfica e baseline/orçamentos ao responsável; avançar somente trabalho independente desses bloqueios. Sem baixar recursos externos no produto. Ativos com manifesto, licença/origem, hashes; fotografia concert é candidata ao login, demais somente quando úteis; não inventar partitura real.

## Sucessão contratual autorizada (D35/D43)

Referências históricas S01-CV/S02/S03 permanecem intactas em Git. Não apagar snapshots, editar aceite anterior ou mudar asserções para passar. A sucessão fica efetiva com a nova cobertura e evidências homologadas; durante implementação, manter candidatas separadas e explicitar diferenças esperadas, jamais declarar gate verde quando não estiver. O catálogo deve distinguir histórico homologado/sucedido, ativo e pendente de revisão, com metadados de sucessão explícitos e testes de negação. Preservar obrigações abaixo e todas as demais da S03/S04. Requisitos anteriores não enumerados continuam vigentes.

| Critério histórico | Obrigação sucedida | Cobertura substituta / retida |
|---|---|---|
| VIS-001.3 | Referência da marca antiga | VIS-008.1; fidelidade à marca e favicon |
| VIS-002.1 | Valores cromáticos antigos de Concentus | VIS-008.2–4, VIS-012.1–2; três presets e dois modos, Alto/OSSA preservados |
| VIS-003.1 | Escalas antigas | VIS-008.5–8, VIS-012, VIS-013; centralização, foco, densidade e movimento permanecem |
| VIS-004.3 | Protótipos estáticos como superfície ativa | VIS-011.2, .9–10, VIS-014.8; preservar busca, navegação, zoom e tema nos exemplos aplicáveis, funcionalidades reais intactas |
| VIS-005.1 | Dez capítulos e links antigos | VIS-011.1–7, .10; Lab real ampliado e sem operações simuladas como reais |
| VIS-006.1 | Matriz antiga como limite | VIS-012.8–11; três presets, ambos os modos e viewports antigos continuam cobertos onde aplicáveis |
| ENG-001.8 | Superfícies/36 snapshots antigos | VIS-012.9, VIS-014.4–6; comparação determinística e cobertura equivalente ou ampliada |
| ID-001.5 | Identidade exata dos antigos valores de Concentus | VIS-008.2–4, VIS-012.1–2, VIS-014.4–6; fallback, IDs, seis combinações, Alto/OSSA e comparações preservados |

ENG-001.9 e demais critérios de promoção, acessibilidade, segurança e autorização não são dispensados. Evidência histórica: S01-CV `00daed1`, S02 [aceite visual](S02-visual-approval.md), S03 [matriz](S03-criteria.md), S04 [matriz](S04-criteria.md). Novo catálogo não pode contar sucedidos como testes omitidos nem aceitar sucessão sem substituto obrigatório; gate de homologação exige evidência manual atual quando indicada, distinguindo execução e aceite. Não alterar CI ou gates fora da sucessão aprovada. Geração de candidatas isolada em artifacts/cv02/, sem update automático; preservar referências no histórico e hash/commit. Promoção após revisão humana explícita e reexecução. Atualizar testes/catalogo para nova baseline apenas na fase autorizada.

## Fases de execução (D46)

| Fase | Entrega e ponto de controle | Modelo recomendado |
|---|---|---|
| A | Inventário remoto/local, baseline funcional e visual, fontes comparadas, medições, mapa de arquivos/rotas e dependências, critérios ativos; retornar para escolha tipográfica e orçamento, sem código funcional | GPT-6.2 Sol Alto |
| B | Testes de aceite críticos independentes, cenários negativos e RED quando aplicável; registrar sucessão sem enfraquecer | GPT-6.2 Sol Extra |
| C | Tokens, marca, fontes homologadas, componentes, padrões e ativos | GPT-6.2 Sol Alto |
| D | Integração das interfaces reais S03/S04, contexto e navegação | GPT-6.2 Sol Alto |
| E | Lab 2.0, separação demo/produto, regressões de build | GPT-6.2 Sol Alto |
| F | Verify, testes, auditoria estrutural, carga aplicável, capturas, diffs e tratamento de regressões | GPT-6.2 Sol Extra |
| G | Auditoria independente do contrato, código, interfaces, evidências, segurança e gates | GPT-6.2 Astra Médio |
| H | Inspeção humana, aceite tipográfico/visual, promoção de snapshots, CI final, encerramento e homologação | Responsável |

Fases internas, não sessões adicionais. B/G independentes, implementação C–E pode compartilhar contexto. Sem alteração funcional na preparação documental. A não autoriza B–H automaticamente; voltar ao responsável com medições, opções e bloqueios. Respeitar AGENTS, lockfile, dados sintéticos, execução real, higiene, commits pequenos, sem force push. Registrar resultados, achados, limites e evidências com commit; não publicar segredos. Não integrar PR #8 antes do aceite humano e verificações; próxima sessão S05 somente após homologação. Não autorizar produção/release.

## Homologação

Pendente. Aprovação das decisões e V16 não é homologação da aplicação. Bloqueantes/altos e critérios obrigatórios ausentes impedem aceite. Evidência visual requer browser e humano, não apenas código; tecnologia assistiva e testes não executados devem ser explicitados. Registrar nova referência oficial, commit/PR, evidências, data e decisão humana no encerramento, então atualizar docs/design.md como baseline vigente e roadmap.
