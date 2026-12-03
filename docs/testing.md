# Política de testes e rastreabilidade

## Regras
Cada requisito relevante tem ID estável em domain.md, security.md ou contrato da sessão; critérios específicos podem ter sufixos (ex.: ID-002.1). Uma regra pode exigir múltiplos testes. Nomes incluem IDs e descrevem comportamento esperado (ex.: ID-002 — dois consumos concorrentes: exatamente um sucesso). Catálogo de requisitos implementados deve distinguir planejado, aplicável à sessão, coberto, sem teste, falhou, não executado/skip. Não confundir existência do teste com execução ou eficácia.

TDD para identidade, autorização, isolamento, integridade, concorrência, publicação, distribuição e votação. RED comprovado por falha esperada, GREEN, refatoração; regressão para bugs quando viável. Testar sucesso, negação, limites, estados inválidos, falha/rollback e concorrência quando aplicável. Preferir comportamento observável em vez de detalhes internos. Fixtures determinísticas, isoladas, sintéticas; sem rede externa ou produção; mocks apenas fronteiras não testadas.

## Camadas
| Camada | Ferramenta e objetivo |
|---|---|
| Unitária | Vitest; regras puras e casos de fronteira |
| Integração | Vitest + Testcontainers PostgreSQL real; API, constraints, transações, RLS sob papel não privilegiado, migrações e jobs |
| Componente | Vitest + Testing Library; interação, estados, formulários e acessibilidade |
| Contrato | Zod/OpenAPI; validação request/response e erros, compatibilidade |
| E2E | Playwright; navegador, fluxo real ponta a ponta, mobile/desktop, traces |
| Segurança | Cenários negativos integrados às camadas; cross-tenant, privilégios, sessão, CSRF, arquivos, abuso |
| Regressão | Camada apropriada ao defeito |
| Mutação | StrykerJS seletivo quando módulos críticos existirem; conferir compatibilidade e investigar sobreviventes/equivalentes |

Cobertura HTML e máquina legível de linhas, branches, funções e statements. Sem piso global arbitrário; revisar lacunas e regressões justificadas, principalmente branches críticas. Mutation testing em identidade, autorização, isolamento, distribuição e votação quando tecnicamente aplicável; não exigir em cada commit nem confundir resultado com prova completa.

## Catálogo e CI
S02 implementa mecanismo de catálogo extraindo IDs/nomes/camada dos testes descobertos e resultados de relatórios do runner (Vitest/Playwright), comparando critérios ativos dos contratos com IDs registrados. Não usar somente regex em fontes como prova de execução. Relatar requisitos ativos sem testes, testes sem ID quando de aceite, falhas, skips, não executados e desconhecidos; requisitos de sessões futuras ficam planejados, não falhas. Versionar fonte de requisitos, gerar relatórios como artefatos CI, não manter planilha manual. Não aceitar cenário de segurança omitido/skip como sucesso. Validar o próprio catálogo com fixtures de falta, falha, skip, duplicidade e execução ausente.

Comandos previstos, criados conforme aplicáveis: pnpm lint, format:check, typecheck, build, test, test:integration, test:e2e, test:security, test:coverage, test:catalog, test:mutation, verify (todos invocados via pnpm). Não criar stubs que retornam sucesso sem executar. CI em PR: instalação lockfile congelado, lint, formatação, tipos, build, suítes aplicáveis, migrações e catálogo; auditoria dependências, E2E e segurança conforme fase. Artefatos: resultados, coverage, catálogo, traces em falha, sem segredos. Antes de release, verificar restauração e ambientes. Revisão independente procura assertions fracas, mocks que escondem falha, condições não testadas e alterações indevidas dos gates.
