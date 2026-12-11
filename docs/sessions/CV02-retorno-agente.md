# Concentus — Retorno do agente / CV02

Você está retomando o desenvolvimento do repositório `KogaKleins/Concentus` em um novo contexto. A deliberação humana da CV02 — Design System 2.0 — foi concluída em 10/12/2026 (39 decisões, 38 integrais e uma com ressalva). O objetivo deste retorno é **auditar e planejar, não implementar**.

## 1. Autoridade e referências

Leia integralmente `AGENTS.md` e instruções aplicáveis aos diretórios, contratos vigentes e histórico pertinente (especialmente S03, S04 e CV02). Leia `docs/sessions/CV02-design-system-2.md` integralmente: contém a especificação consolidada e o registro normativo D01–D07. Ela prevalece sobre a proposta visual v16, mas não revoga contratos funcionais, regras de segurança nem governança vigente. Identifique conflitos e submeta-os ao responsável; não os resolva unilateralmente.

Use `docs/design-system/referencias/cv02-atelie/atelie-laboratorio-v16.html` como referência de direção artística e comportamento, não como código de produção, fonte de regras de negócio ou prova de funcionalidade. `docs/design-system/referencias/cv02-atelie/manifesto-tecnico-reconstruido.json` registra os cinco WebP identificados no HTML; não comprova licenças nem substitui o manifesto original. Leia também o `docs/design-system/referencias/cv02-atelie/README.md`. Recupere evidências originais no ambiente se estiverem disponíveis; caso contrário declare a ausência. Não invente arquivos, resultados, licenças ou aprovações.

## 2. Escopo e restrições desta autorização

- Investigue o estado real do repositório. O commit `da39a50b8b54ca23c979619d8b92f6932fd0d31e` é referência histórica, não presunção do HEAD atual. Informe branch, HEAD, estado da árvore, relação com main, mudanças concorrentes e o que foi efetivamente possível consultar.
- Não edite código-fonte, documentação vigente, dependências, configurações, migrations, snapshots, contratos ou testes. Não faça commit, push, merge, reset, checkout destrutivo, limpeza de trabalho alheio nem alterações em ambientes compartilhados ou de produção. Preserve o trabalho existente. Para inspeção e medições, use ambiente isolado, dados de teste e comandos não destrutivos; artefatos temporários devem ficar fora da árvore versionada ou em locais permitidos e ser identificados.
- Não inicie S05, não antecipe módulos de ensaios, chat, presença, repertório, partituras ou outros futuros. Não altere domínio, autenticação, autorização, isolamento institucional ou regras de negócio. Não introduza mocks funcionais em produção.
- Não implemente agora a personalização fotográfica por instrumento. A composição, quantidade e posição dos espaços visuais foram aprovadas; as fotos atuais são provisórias. Prever substituição contextual antes da produção, sem mudar o modelo de domínio nesta CV02.
- Não copie o HTML/CSS/JS acumulado do Ateliê para o produto. Preserve arquitetura, presets, componentes compartilhados, Design Lab existente, marca canônica, MusicalIcon e Lucide. Não autorize a si mesmo uma troca de fontes, dependência relevante ou alteração significativa de identidade/arquitetura.

## 3. Trabalho solicitado

1. **Diagnóstico:** inventarie branch/HEAD, commits relevantes, status, documentação e contratos, sessões homologadas e estado efetivo da S04/CV02, verificando divergências e mudanças concorrentes. Diferencie observação de inferência.
2. **Inventário:** liste rotas e capacidades existentes, componentes e tokens, paletas e precedência, fontes efetivamente carregadas, marca e ativos canônicos, Design Lab, dependências, testes, CI e builds. Identifique as fronteiras entre aplicação, lab, demo e testes. Cite arquivos e símbolos concretos.
3. **Matriz de impacto:** por área/rota/componente, informe arquivo ou módulo real, comportamento a preservar, decisão Dxx.y aplicável, mudança candidata, risco, dependências, teste e evidência. Identifique reutilização e refatorações localizadas; justifique qualquer proposta nova. Não trate funcionalidades futuras como existentes.
4. **Linha de base:** execute verificações existentes que sejam viáveis e seguras em ambiente isolado. Registre comando, ambiente, resultado e evidência; meça build real e transferência inicial comprimida com cache frio, identificando rota, viewport, rede/dispositivo e escopo de recursos. Compare custos atuais com metas candidatas. Para LCP, INP e CLS, diferencie métricas de campo, ensaios controlados e proxies. Se algo não puder ser medido, declare motivo e proponha protocolo reproduzível; não estime como resultado observado. Registre limitações de smartphone físico, leitor de tela, navegador ou outros recursos.
5. **Plano incremental:** proponha etapas coerentes: fundamentos → componentes compartilhados → Design Lab → interfaces reais → testes e revisão independente → homologação humana → consolidação autorizada. Ajuste a granularidade conforme a auditoria. Indique dependências entre etapas, entregáveis, critérios de conclusão e pontos de autorização. Verifique a localização da referência Ateliê e sua exclusão do bundle de produção; justifique qualquer necessidade de mudança.
6. **Estratégia de qualidade:** reconcilie IDs CV02-V01–V09 com critérios já existentes; proponha cobertura de 3 presets × 2 modos × 4 viewports por interface pertinente, modo sistema, estados, fluxos reais, regressão funcional e de segurança, acessibilidade WCAG 2.2 AA, movimento reduzido, recarga, responsividade, ativos, desempenho e ausência de mocks. Preserve gates e baselines. Descreva como ocorrerá a revisão crítica independente, buscando contraevidências, e quais achados bloqueiam homologação.
7. **Riscos e esforço:** liste riscos, ambiguidades, conflitos, bloqueios e decisões realmente pendentes. Estime esforço por etapa com premissas, faixa de incerteza e dependências. Não reabra decisões humanas aprovadas apenas por preferência de implementação.

## 4. Formato obrigatório da entrega

Apresente um relatório de auditoria e planejamento com:

1. Resumo executivo e estado de prontidão.
2. Diagnóstico do estado atual e identificação verificável do repositório.
3. Inventário de componentes, rotas, ativos, contratos e infraestrutura de testes.
4. Divergências entre documentação, referência visual e código.
5. Matriz de impacto rastreável às decisões D01–D07.
6. Linha de base técnica e de desempenho, com evidências e limitações.
7. Plano de implementação incremental, alternativas relevantes e justificativas.
8. Estratégia de testes, gates, revisão independente e critérios de homologação.
9. Riscos, decisões pendentes de autorização e estimativa fundamentada.
10. Declaração final do estado da árvore de trabalho antes/depois e de que a implementação não foi iniciada; relate qualquer efeito incidental e sua localização.

Encerre com a recomendação de prosseguir ou resolver bloqueios, incluindo a próxima atividade CV02 (implementação somente após autorização), caminho do contrato e modelo/esforço recomendado conforme o roteiro; aguarde autorização humana explícita. **Não implemente nenhuma etapa neste retorno.**
