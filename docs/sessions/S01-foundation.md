# S01 — Fundação técnica e direção visual

Status inicial: planejada. Marco: 0.1.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: baseline documental integrada pelo responsável; ambiente local e checkout de trabalho. Proteção da main e branch dedicada são opcionais; ausência de ruleset não bloqueia integração.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Monorepo pnpm, apps/web React/Vite, apps/api NestJS, TypeScript strict, PostgreSQL local em Compose, env.example sem segredos, lockfile, health endpoint e página mínima. Definir versões compatíveis, comandos de desenvolvimento reproduzíveis e documentados; autonomia rotineira conforme development.md. Criar demonstração sintética de UI separada do produto real, incluindo duas orquestras e perfis fictícios; não criar banco de negócio. Refinar direção B já aprovada conforme design.md; protótipos com dados sintéticos e capturas em claro e escuro. Implementar tokens semânticos CSS, seletor light/dark/system, persistência e troca de paleta centralizada com fallback; demonstrar paleta alternativa sem editar componentes. Preparar contrato para futura paleta por organização, sem persistência institucional/editor. Aprovar paleta final, composição e tipografia antes da UI definitiva.

## Fora do escopo
Login real, RBAC, banco de negócio, storage, workers, CI completo, identidade visual arbitrária.

## Requisitos e referências
IDs: FND-001. [architecture](../architecture.md) · [design](../design.md) · [development](../development.md) · [security](../security.md) · [testing](../testing.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Instalação limpa via lockfile; Compose inicia PostgreSQL com health; API health responde, SPA renderiza e roteamento básico funciona; build/typecheck passam; nenhum segredo. Direção B refinada e decisão humana registrada com tokens, navegação e estados antes de homologar. Modo claro/escuro/system muda imediatamente, preferência persiste, paleta alternativa funciona em ambos os modos sem alterar componentes, sem cores chumbadas; contraste e foco verificados. Navegação e capturas em mobile/tablet/desktop e ambos os modos; protótipos identificados, instruções de execução reproduzíveis. Se aprovação visual pendente, não declarar sessão completa.

## Verificações e evidências
Smoke de API e frontend, build/typecheck, inicialização Compose; inspeção visual mobile/desktop, teclado e contraste nos dois modos, troca de paleta, persistência/reload, mudança da preferência do sistema e fallback; conferir ausência de cores fixas indevidas. Registrar screenshots, inspeção de acessibilidade e limitações; testes iniciais podem ser mínimos. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Revisão humana de design e versões; Sol Alto.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S02 — Engenharia, testes e qualidade**; modelo **GPT-6.2 Sol Alto**; [contrato](S02-engineering.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
