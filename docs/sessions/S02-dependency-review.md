# S02 — Triagem de dependências

Consulta em 03/12/2026. Os três avisos moderados chegam por `@testcontainers/postgresql@12.2.2 → testcontainers@12.2.2 → archiver@7.0.1 → archiver-utils@5.0.2`. O mesmo utilitário também chega via `zip-stream@6.0.1`. O lockfile resolve `glob@10.5.0` e, por ele, `minimatch@9.0.9`. A auditoria `pnpm audit --prod --json` retornou zero avisos.

| Aviso                                                                | Efeito relevante                                                                                                | Primeira correção aplicável                           |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| [CVE-2026-118764](https://github.com/advisories/GHSA-g3hv-75wg-m249) | Padrões elaborados podem aumentar o custo de avaliação e afetar disponibilidade com certas opções do minimatch. | minimatch 11.0.1                                      |
| [CVE-2026-118773](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | A busca de arquivos pode continuar após o cancelamento via AbortSignal.                                         | glob 13.0.7 ou 14.0.2, conforme a linha instalada     |
| [CVE-2026-140006](https://github.com/advisories/GHSA-c859-jr93-m5j4) | Padrões escapados podem incluir ou omitir arquivos em relação à seleção literal esperada.                       | minimatch 11.0.8, que também atende ao primeiro aviso |

A avaliação de exposição considerou os testes atuais: a imagem PostgreSQL, os comandos e os caminhos de backup são fixos ou sintéticos e o banco é descartável. O código da aplicação não encaminha padrões ou arquivos de usuários a essa cadeia. O impacto observado é de dependência de desenvolvimento, com risco para execução de testes e CI se essa superfície vier a processar entrada não confiável.

A versão estável publicada de Testcontainers ainda requer archiver 7. A versão 8 de archiver reorganiza a cadeia, mas fica fora da faixa suportada pelo Testcontainers instalado. A entrega conserva o lockfile. Reavaliar quando o upstream oferecer uma versão compatível que elimine a cadeia afetada, ou quando testes começarem a receber padrões ou arquivos não confiáveis. Uma atualização focal deve repetir os testes de PostgreSQL e a auditoria do lockfile.

Em 03/12/2026, o responsável aceitou a triagem dos três avisos transitivos de desenvolvimento na homologação integral da S02. As condições de reavaliação continuam vigentes. [Registro da decisão](../roadmap.md#homologação-da-s02)
