# ADR 0002 — Hospedagem inicial e plataformas de produção

Status aprovado pelo responsável para planejamento. A implementação e a
validação operacional pertencem à [S16](../sessions/S16-operations-release.md).

## Decisão

A preferência inicial é Oracle Cloud Always Free com uma instância Ampere
A1, Linux ARM64, 2 OCPUs e 12 GB de RAM. Esse dimensionamento é uma hipótese
de planejamento. A S16 deve conferir limites comerciais, capacidade na
região e desempenho medido. A autorização atual abrange o registro da
decisão. A contratação, a adesão ao Pay As You Go e a criação de recursos
externos exigem autorização específica. [Condições oficiais](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)

A implantação deve permanecer portátil para infraestrutura Linux
equivalente e operar nativamente em `linux/amd64` e `linux/arm64`. Ao
introduzir dependências nativas, binários, imagens ou serviços auxiliares,
verifique disponibilidade e suporte nas duas arquiteturas. A S16 constrói
e valida os artefatos de produção nas duas arquiteturas, sem usar emulação
na operação normal. O Playwright visual conserva `linux/amd64` e as
referências homologadas.

## Backend

O responsável encerrou a avaliação da eventual migração do backend para
Rust e aprovou a continuidade com NestJS e TypeScript. O backend segue
como monólito modular, conforme a [arquitetura vigente](../architecture.md),
com a [infraestrutura de engenharia existente](../development.md).

## Continuidade e eficiência

Capacidade gratuita pode faltar ou ser retomada pelo provedor. Prever
backups externos criptografados e comprovar restauração em ambiente
isolado, com RPO, RTO e retenção aprovados na S16. A validação mede consultas
e índices, transferência de arquivos com memória controlada, concorrência
de tarefas assíncronas e limites efetivos de recursos. Novos serviços
auxiliares precisam demonstrar benefício.
