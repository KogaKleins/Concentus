# S08 — Estrutura do acervo

Status inicial: planejada. Marco: 0.5.0.
Modelo recomendado: **GPT-6.2 Sol Alto**.
Pré-requisito: [S07 — Grupos, vínculos e atribuições padrão](S07-musical-memberships.md) homologada.

## Instruções e escopo
Leia ../../AGENTS.md, ../roadmap.md e as referências abaixo. Critérios são mínimos e vinculantes; concretize detalhes técnicos da entrega sem alterar regras aprovadas. Para ambiguidades de negócio/segurança, obtenha decisão humana antes de implementar a parte afetada. Atualize critérios específicos e IDs somente com aprovação. Não iniciar a próxima sessão sem homologação humana. Consulte docs/testing.md para critérios negativos aplicáveis, e não simule controles.

Bibliotecas, pastas aninhadas opcionais, obras e materiais independentes, metadados simples, catálogo opcional e único quando informado, autoria institucional, rascunhos e política de recuperação. UI de gestão do acervo. Definir limite de público da biblioteca sem ACL genérica e integridade de árvores; critérios de público detalhados em S10.

## Fora do escopo
Upload real, object storage, publicação final e plano musical.

## Requisitos e referências
IDs: ACE-001, ACE-002, AUT-003, AUT-004. [domain](../domain.md) · [product](../product.md) · [security](../security.md) · [testing](../testing.md) · [design](../design.md).
Registrar critérios específicos e casos antes do código, incluindo negações e efeitos de concorrência quando aplicáveis.

## Critérios de aceite
Obra direta na biblioteca, material independente, pasta sem ciclos; catálogo opcional e duplicidade rejeitada no mesmo contexto; autoria preservada; rascunho privado; gestor não pode extrapolar escopo; nada publicado sem arquivo validado.

## Verificações e evidências
FK e ciclo, número de catálogo, acesso de rascunho, limites de biblioteca, tenant alheio, componentes e E2E navegação. Verificar lint, formatação, typecheck, build, testes e catálogo aplicáveis conforme scripts existentes; executar pnpm verify quando disponível. Indicar explicitamente qualquer verificação inexistente, falha ou não executada, sem tratar como sucesso.
Revisão: Revisão de autorização Sol Extra; nenhuma regra de arquivo simulada como pronta.

## Encerramento e transição
Entregar relatório conforme AGENTS.md, com resultados reais e limitações. Humano revisa diff, testes e autoriza integração; não faça merge.
Próxima sessão (somente após homologação): **S09 — Infraestrutura de arquivos privados**; modelo **GPT-6.2 Sol Extra**; [contrato](S09-private-files.md).
Se bloqueado, declarar bloqueio e recomendar esforço adequado para investigação, sem avançar.
