# S09 — Infraestrutura de arquivos privados

Status inicial: planejada. Marco: 0.5.0.
Modelo recomendado: **GPT-6.2 Sol Extra**.
Pré-requisito: [S08 — Estrutura do acervo](S08-catalog.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Escolher implementação S3 compatível com aprovação humana; upload individual, metadados, chaves opacas, limites, allowlist, detecção tipo real, quarentena, antimalware e acesso privado; UI de upload, progresso, retry seguro, preview suportado e falhas. Material separado de versão imutável e blob, ponteiro vigente inicial; acesso técnico apenas a gestores autorizados no escopo antes de S10, sem acesso musical e sem histórico de versões ainda. Introduzir corpus sintético/licenciado conforme testing.md, com manifesto e hashes. Se processamento exigir jobs, introduzir aqui pg-boss/worker ou outbox aprovado, reutilizável em S14. Definir formatos/tamanhos/limites de upload, download e retenção técnica conforme política aprovada. Registrar métricas de upload/processamento e limites.

Por CV02-D27/D44, implementar também fotografia de perfil pessoal após a infraestrutura segura de arquivos. O objeto pertence à conta global, não a tenant artificial. Antes do código, decidir com o responsável propriedade, autorização, visibilidade, privacidade, limites, validação e processamento de imagem, substituição/remoção, retenção e critérios atômicos positivos/negativos (incluindo acesso entre contas e falha de processamento). Reutilizar mecanismos seguros sem relaxar isolamento institucional. Integrar ao avatar da CV02. S15 valida a experiência; R05 verifica disponibilidade antes da V1. Sem chat ou perfil comunitário antecipado.

## Fora do escopo
Upload em lote/versões (S11), distribuição completa (S10), provedor de produção sem aprovação.

## Requisitos e referências
IDs: ACE-003, ACE-005, SEC-004, SEC-005. [architecture](../architecture.md) · [security](../security.md) · [domain](../domain.md) · [testing](../testing.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Arquivo não validado não acessível; storage privado e sem URL permanente; MIME forjado, arquivo excedente, ameaça e falha de scanner bloqueados; autorização no download/preview; limpeza de órfãos segura, logs sem conteúdo sensível; retries não duplicam arquivo, versão inicial consistente e corpus verificável; progresso e falhas tratados na UI.

## Verificações e evidências
TDD independente; integração storage/scanner real de teste, arquivo EICAR seguro de teste conforme ferramenta, falha scanner, travessia, cross-tenant, expiração de acesso, limites e E2E upload, corpus de PDFs/áudio, falha e retry de job quando aplicável, desempenho e evidência visual. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Testes Sol Extra; revisão independente Astra Médio.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Integre diretamente na main ou por branch/PR conforme development.md, após verificações e revisões exigidas; humano homologa a sessão.
Próxima sessão (somente após homologação): **S10 — Distribuição e publicação musical**; modelo **GPT-6.2 Sol Extra**; [contrato](S10-distribution.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
