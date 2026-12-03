# S01 — Fundação técnica e direção visual

Status inicial: planejada. Marco: 0.1.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: baseline documental integrada pelo responsável; ambiente local e branch de trabalho.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Monorepo pnpm, apps/web React/Vite, apps/api NestJS, TypeScript strict, PostgreSQL local em Compose, env.example sem segredos, lockfile, health endpoint e página mínima. Definir versões compatíveis. Propor duas direções visuais conforme design.md, protótipos com dados sintéticos e capturas para aceite humano. Aprovar direção antes de construir interfaces definitivas; definir tokens sem replicar estilo genérico.

## Fora do escopo
Login real, RBAC, banco de negócio, storage, workers, CI completo, identidade visual arbitrária.

## Requisitos e referências
IDs: FND-001. [architecture](../architecture.md) · [design](../design.md) · [development](../development.md) · [security](../security.md) · [testing](../testing.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Instalação limpa via lockfile; Compose inicia PostgreSQL com health; API health responde, SPA renderiza e roteamento básico funciona; build/typecheck passam; nenhum segredo. Duas propostas de design verificáveis e decisão humana registrada com tokens, navegação e estados antes de homologar. Se aprovação visual pendente, não declarar sessão completa.

## Verificações e evidências
Smoke de API e frontend, build/typecheck, inicialização Compose; inspeção visual mobile/desktop, teclado e contraste das propostas. Registrar screenshots e limitações; testes iniciais podem ser mínimos. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Revisão humana de design e versões; Sol Alto.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Humano revisa diff, testes e autoriza integração; não faça merge.
Próxima sessão (somente após homologação): **S02 — Engenharia, testes e qualidade**; modelo **GPT-6.2 Sol Alto**; [contrato](S02-engineering.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
