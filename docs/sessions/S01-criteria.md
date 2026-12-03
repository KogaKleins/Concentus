# S01 — Matriz de verificação de FND-001

Os sufixos abaixo rastreiam evidências da S01 para os critérios vinculantes do
[contrato](S01-foundation.md). A matriz detalha os casos antes da implementação.
A decisão sobre identidade consta do [registro de aceite visual](S01-design-proposal.md).

| Critério | Comportamento observável | Cenário positivo e fronteira | Camada e evidência |
| --- | --- | --- | --- |
| FND-001.1 | Workspace reproduzível com lockfile | Instalação congelada em árvore limpa, versões documentadas | Execução local e diff do lockfile |
| FND-001.2 | Web e API compilam em TypeScript strict | Typecheck e build completos de ambos | Comandos do workspace |
| FND-001.3 | PostgreSQL inicia via Compose e alcança estado saudável | Projeto e volume isolados, health TCP e conexão SQL, porta restrita a loopback | Compose e consulta no contêiner |
| FND-001.4 | API responde apenas com estado de vida | GET /api/health retorna 200 e corpo mínimo, rota desconhecida retorna 404 | Smoke HTTP |
| FND-001.5 | SPA mínima com navegação direta e histórico | /, /demo e ligação profunda, voltar, página desconhecida recuperável | Smoke HTTP e navegador |
| FND-001.6 | Ambiente local sem segredos versionados | Modelo vazio, Compose recusa senha ausente, diff inspecionado | Revisão e validação do Compose |
| FND-001.7 | Galeria explicitamente separada da aplicação | Login, repertório, obra/partitura, acervo e comunicado/enquete, duas orquestras e perfis sintéticos, nenhuma ação institucional real | Navegador, revisão e capturas |
| FND-001.8 | Modos claro e escuro aplicam imediatamente e persistem | Alternar por teclado, recarregar e validar seleção; valor armazenado inválido usa Sistema | Interação real em navegador |
| FND-001.9 | Sistema segue o dispositivo em tempo real | Trocar preferência do SO simulada; modo explícito prevalece; sem armazenamento acessível, a seleção funciona na sessão | Navegador com emulação e injeção de falha de fronteira |
| FND-001.10 | Paletas padrão e alternativa funcionam em ambos os modos | Alterar no mesmo componente e inspecionar estilos computados; partitura preserva papel e tinta | Navegador, revisão CSS e capturas |
| FND-001.11 | Contexto de paleta é resolvido com fallback local | Alternar contexto A → B → A; valor desconhecido, incompleto, incompatível com contraste ou arbitrário cai no padrão | Teste do resolvedor e navegador |
| FND-001.12 | Componentes usam tokens semânticos, com integração Tailwind/shadcn | Revisar cores, tipografia, espaços, raios, bordas, estados e foco | Revisão de código e estilos computados |
| FND-001.13 | Layout responsivo legível nos dois modos | 390×844, 768×1024 e 1440×900, limites de breakpoints, sem overflow indevido | Navegação e inspeção de capturas |
| FND-001.14 | Conteúdo e controles acessíveis | Teclado, foco, nomes e estrutura, contraste dos pares e estados de exemplo em ambos os modos | Verificação automática e inspeção da árvore e capturas |
| FND-001.15 | Refinamentos de B são submetidos à decisão humana | Aprovação explícita da paleta, tipografia, marca e composição, com referência às evidências | Revisão humana e registro da decisão |
| FND-001.16 | Execução e limites documentados | README reproduzível e relato das verificações aplicáveis e ausentes | Revisão da documentação e execução dos comandos |

O escopo não inclui escrita de negócio, regras de autorização, integridade
concorrente ou migrações. Os casos negativos aplicáveis estão acima.
