# Concentus

Plataforma de gestão orquestral para organização musical, acervo, distribuição
personalizada e comunicação institucional. Orquestras são o público principal.
Outras formações podem usar o mesmo domínio.

A fundação S01 inclui uma página inicial que liga para a galeria de
protótipos da direção B, com dados fictícios.

## Executar localmente

Pré-requisitos de referência: Node.js **24.23.0** (LTS), pnpm **11.29.0**
definido em `packageManager` e Docker com plugin Compose para o PostgreSQL.
Com Corepack disponível, ative o pnpm com `corepack enable pnpm`.

```bash
pnpm install --frozen-lockfile
cp .env.example .env
```

Preencha `POSTGRES_PASSWORD` no `.env` com uma senha local descartável.
A porta do PostgreSQL é 5432 em loopback. Use `POSTGRES_PORT` para escolher
outra quando necessário.

```bash
docker compose up -d --wait
docker compose ps
pnpm dev
```

- Web em <http://127.0.0.1:5173>.
- API em <http://127.0.0.1:3000/api/health>. A mesma rota está disponível pela origem do Vite.
- Galeria em <http://127.0.0.1:5173/demo>. O health e a galeria funcionam sem banco.
- Identidade em <http://127.0.0.1:5173/entrar>, com banco e configuração abaixo.
- Para recarregar uma alteração no backend, reinicie `pnpm dev`.
- `docker compose stop` interrompe o PostgreSQL e preserva o volume local.

A verificação de vida retorna `{"status":"ok"}`. Para verificar a prontidão
do PostgreSQL após o Compose informar o estado `healthy`:

```bash
docker compose exec -T postgres psql -U concentus_local -d concentus_dev -tAc 'SELECT 1'
```

## Verificações de engenharia

```bash
pnpm verify
```

Execute com o Docker disponível para o PostgreSQL descartável e as portas
3000, 4173 e 5173 livres. O `verify` usa instalação congelada, lint, formatação,
tipos, build, testes, cobertura, auditorias, navegador e carga. Para executar
etapas específicas:

```bash
pnpm lint
pnpm format:check
pnpm build
pnpm test
pnpm test:integration
pnpm test:coverage
pnpm test:e2e
pnpm test:load
pnpm audit:repo
pnpm test:catalog test-results/engineering-<id-da-execução>
```

`test` e `test:load` usam o build local. `test:e2e` gera o build dos servidores
de teste no contêiner visual. O catálogo cruza a
descoberta e os resultados dos runners com as matrizes vigentes
([S02](docs/sessions/S02-criteria.md), [S03](docs/sessions/S03-criteria.md) e [S04](docs/sessions/S04-criteria.md)) e os
cenários obrigatórios de `tests/acceptance.mjs`, usados também pelos testes.
O catálogo registra o aceite histórico e a validação automatizada atual em campos próprios.
Os aceites manuais de novos critérios registram ID, commit, método e referência
persistente em `engineering/manual-evidence.json`.
`test-results/engineering-*` recebe o catálogo, os relatórios de execução e a
triagem. Cada execução de `verify` ou `test:load` grava a medição de carga
no `load.json` do seu diretório exclusivo. A cobertura HTML e JSON fica em
`coverage/`, e os traces e diffs em `test-results/playwright/`.
A medição histórica de `GET /api/health` permanece em
`artifacts/s02/load.json`. Os perfis de carga versionados descrevem volumes
para sessões de domínio. O health tem medição própria. A S04 mede também as listagens autenticadas e atualizações institucionais em um banco descartável, com relatório próprio de carga.

### Migrações e contrato HTTP

Após `pnpm build`, execute `pnpm db:migrate` com `DATABASE_URL` definida para o
PostgreSQL local de desenvolvimento. SQL em `database/migrations/` é aplicado
explicitamente pelo Kysely, com histórico e transação no PostgreSQL. Os testes
de integração iniciam e descartam seu próprio banco. A recuperação exercitada
usa backup e restauração em banco separado. `pnpm openapi` imprime o contrato
OpenAPI 3.1 do health, da identidade e da administração a partir dos schemas Zod.

### Identidade de demonstração

Em um PostgreSQL local descartável, crie o banco `concentus_demo`. No Compose
local, execute `docker compose exec -T postgres createdb -U concentus_local concentus_demo`
na primeira preparação. No shell de desenvolvimento, informe a URL do banco
com a senha descartável local codificada como componente de URL.

```bash
export DATABASE_URL='postgresql://concentus_local:SENHA_LOCAL@127.0.0.1:5432/concentus_demo'
export CONCENTUS_LOCAL_IDENTITY=1
export CONCENTUS_ORIGIN='http://127.0.0.1:5173'
export CONCENTUS_IDENTITY_SECRET="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
export CONCENTUS_TOTP_KEY="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
export CONCENTUS_MAIL_OUTBOX="$PWD/.tmp/s04/mail"
pnpm build
pnpm db:migrate
pnpm db:seed:demo
```

Crie no PostgreSQL um papel com login separado, como `concentus_identity_demo`,
e defina uma senha local descartável para ele com `\password` no `psql`.

```bash
docker compose exec -T postgres psql -U concentus_local -d concentus_demo \
  -v runtime_role=concentus_identity_demo < database/roles/identity-runtime.sql
docker compose exec -T postgres psql -U concentus_local -d concentus_demo \
  -v runtime_role=concentus_identity_demo < database/roles/administration-runtime.sql
export DATABASE_URL='postgresql://concentus_identity_demo:SENHA_DO_PAPEL@127.0.0.1:5432/concentus_demo'
pnpm dev
```

O seed cria Aurora e Horizonte e contas sintéticas. Todas usam a senha
`Demonstração local de pauta e estante`.

- `musica@concentus.test` administra Aurora e é membro de Horizonte.
- `gestao@concentus.test` administra Horizonte e é membro de Aurora.
- `pauta@concentus.test` tem apenas Aurora como organização elegível.
- `ensaio@concentus.test` tem um vínculo desativado. Para verificar o e-mail,
  copie o código da caixa privada e cole em **Verificar e-mail**.
- `plataforma@concentus.test` é a conta verificada para o bootstrap da
  administração da plataforma.

O seed pode ser reaplicado sem duplicar contas, vínculos ou mensagens. Acesse
`/organizacoes` para escolher a organização e trocar seu preset quando tiver
autorização. A demonstração começa com Concentus em Aurora e Alto em Horizonte.

### Bootstrap e TOTP de demonstração

Com a conexão do operador apontando para o banco descartável, execute
`pnpm platform:bootstrap 3d5acb71-c8b5-48ba-bd2b-474d342e280f`. O comando
exibe um código privado de uso único para a conta sintética de plataforma.
Entre com essa conta em sessão comum e abra `/plataforma` para confirmar
senha, código e TOTP. Configure o autenticador com a chave exibida e guarde
os códigos de recuperação offline. Use **Minha conta** para consultar a
referência de uma conta verificada a ser indicada como admin institucional.

O operador de banco pode conceder acesso ao bootstrap e à consulta dos
eventos administrativos indicando papéis separados com `-v bootstrap_role=…`
e `-v audit_role=…` ao aplicar `administration-runtime.sql`. Reserve
`CONCENTUS_TOTP_KEY` para cifrar os segredos TOTP e preserve a chave entre
reinícios do mesmo ambiente.

Com a conexão do operador no shell, o comando `pnpm identity:provision` recebe pela entrada padrão um objeto JSON
com `email`, `name` e `password`. Ele exige modo local e PostgreSQL local,
grava a mensagem de verificação em arquivo privado e retorna apenas o
resultado da operação. Os códigos expiram em 24 horas e têm uso único.

O papel usado pela API deve ser separado do proprietário da migração e do
operador que provisiona contas. Um operador do banco aplica
`database/roles/identity-runtime.sql` com `psql -v runtime_role=nome_do_papel`
para conceder acesso ao papel já criado. A API verifica essa separação ao
iniciar. O papel pode inserir eventos de auditoria. A leitura e a
gestão desses eventos são do operador autorizado.

Quando configurada para HTTPS, a API exige a origem pública exata e emite
cookies seguros. O proxy que termina HTTPS deve sobrescrever
`X-Real-IP` com o endereço do cliente se a API estiver configurada com
`CONCENTUS_TRUST_LOCAL_PROXY=1`. Sem essa opção, o limite por origem usa o
endereço da conexão. O provisionamento local fica indisponível com
`NODE_ENV=production`.

### Regressão visual

`pnpm test:e2e` usa a mesma imagem oficial Playwright e a mesma arquitetura
Linux/amd64 no checkout local e no CI. As versões e os digests estão no
[Dockerfile visual](engineering/playwright.Dockerfile). Navegador, fontes do
sistema e bibliotecas nativas vêm dessa imagem. As fontes da aplicação vêm
do lockfile. Durante os testes, os servidores e o navegador acessam apenas
o loopback do contêiner. A identidade usa PostgreSQL descartável via socket
local em um segundo contêiner sem rede.

Para examinar candidatas visuais, use um novo subdiretório de `artifacts/s02`:

```bash
CONCENTUS_VISUAL_CANDIDATES=artifacts/s02/visual-revisao pnpm test:e2e tests/e2e/visual.spec.mts
```

A comparação comum usa os PNGs aprovados em `tests/e2e/__snapshots__/`.
Guarde o diff e a aprovação explícita antes de promover qualquer candidata.

### Auditoria e limpeza

Para inspecionar o Docker local, execute `pnpm docker:audit`. Execute
`pnpm docker:clean` para simular e `pnpm docker:clean --apply` para aplicar
a limpeza seletiva do Playwright. Consulte as regras de propriedade,
isolamento e retenção de resultados. [Recursos Docker](docs/development.md#recursos-docker)

`pnpm audit:repo` escreve `test-results/repo-audit.json`. O comando sinaliza
violações verificáveis, candidatos a revisão e erros de ferramenta.
`engineering/audit-exceptions.json` registra exceções pontuais.

```bash
pnpm clean:generated test-results/repo-audit.json coverage/coverage-summary.json
```

O comando simula com os caminhos informados. Após conferir a saída, passe
`--apply` antes dos caminhos para aplicar a seleção. As referências visuais,
traces e evidências seguem a [política de retenção](docs/development.md#higiene-e-ciclo-de-vida-do-repositório).
Use o [modelo de relatório](docs/sessions/report-template.md) para a entrega.

A limpeza usa descritores de diretório do Linux para manter a operação
restrita ao diretório conferido, mesmo se o caminho for alterado durante a execução.

## Galeria de protótipos

As fixtures versionadas da S01 ficam em
[`apps/web/src/demo/fixtures.ts`](apps/web/src/demo/fixtures.ts).
Aurora e Horizonte têm perfis fictícios ativos e inativos e catálogos distintos.
A galeria usa essas fixtures diretamente. A notação da partitura é sintética,
gerada em código. A tela de entrada da galeria é um protótipo da S01. O fluxo
funcional está em `/entrar`.

Em qualquer tela, use **Aparência** para escolher Claro, Escuro ou Sistema.
Na galeria, o seletor **Paleta de demonstração** permite aplicar Concentus, Alto ou OSSA ao mesmo layout. **Paleta da orquestra** segue o exemplo do contexto ativo
(Concentus para Aurora e Alto para Horizonte). A galeria usa a preferência local.
Na conta, a preferência é sincronizada e o modo Sistema segue cada dispositivo.
A prévia de paleta reinicia ao trocar de orquestra.

## Documentação

- [Instruções para agentes](AGENTS.md).
- [Roteiro e modelos recomendados](docs/roadmap.md) e [índice dos contratos](docs/sessions/README.md).
- [Contrato da S01](docs/sessions/S01-foundation.md), [critérios e cenários](docs/sessions/S01-criteria.md) e [identidade visual aprovada](docs/sessions/S01-design-proposal.md).
- [Produto](docs/product.md), [domínio](docs/domain.md), [arquitetura](docs/architecture.md), [segurança](docs/security.md), [desenvolvimento](docs/development.md), [testes](docs/testing.md) e [direção visual B](docs/design.md).
- [Baseline histórica de julho](https://github.com/KogaKleins/Concentus/tree/715c814fd5957771db3b9f5bda8603eb1488e444).

Os PDFs de `exemplo/` são preservados e ficam fora da demonstração.
A presença no repositório não autoriza redistribuição.

A proteção da `main` e o uso de PR são opcionais. Agentes podem integrar
alterações verificadas diretamente na `main`, conforme a
[política de desenvolvimento](docs/development.md). A S02 começa após a
homologação humana da S01 e do complemento S01-CV.

## Design Lab

No servidor de desenvolvimento, abra <http://127.0.0.1:5173/design-lab>. Catálogo interno de marca, 24 ícones, tokens, componentes e paletas Concentus, Alto e OSSA; não destinado à produção. Consulte [regras do Design System](docs/design.md). O catálogo possui dez capítulos e controles de densidade, tema, paleta e tamanho dos ícones. O [aceite da S01-CV](docs/sessions/S01-CV-design-system.md#homologação-humana) registra a referência para a S02. A [CV02 — Design System 2.0](docs/sessions/CV02-design-system-2.md) foi deliberada após S04; o [retorno do agente](docs/sessions/CV02-retorno-agente.md) é exclusivamente para auditoria e planejamento. A referência [Ateliê v16](docs/design-system/referencias/cv02-atelie/README.md) não integra o produto.
