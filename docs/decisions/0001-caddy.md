# ADR 0001 — Caddy como servidor web e proxy reverso

- Status: aprovada pelo responsável em 04/12/2026; implementação planejada para S16.
- Substitui: Nginx como opção anteriormente prevista na arquitetura de implantação.

## Contexto e decisão

O Concentus é um monólito modular com SPA React, API HTTP na mesma origem, PostgreSQL e armazenamento privado de objetos. A implantação inicial deve ser compatível com um servidor Linux único. Adotar Caddy, sem manter Nginx em paralelo, para servir a SPA compilada, encaminhar `/api` preservando o caminho e gerenciar HTTPS e certificados automaticamente quando DNS, conectividade e configuração permitirem. A decisão independe da linguagem do backend.

## Justificativa e alternativas

Nginx também satisfaz os requisitos e oferece rate limiting e cache de proxy nativos, além de amplo controle operacional. Caddy foi escolhido pela configuração mais simples, gerenciamento TLS integrado e menor necessidade de componentes auxiliares. Não há benchmark do Concentus que demonstre superioridade de desempenho de um sobre o outro. Não introduzir plugins de Caddy sem necessidade comprovada e aprovação quando aplicável.

## Consequências e validação

- Manter frontend e API na mesma origem, fallback SPA restrito às rotas do frontend e API sem portas públicas próprias. Não expor PostgreSQL ou storage diretamente; acesso a arquivos privados continua autorizado pelo backend, sem cache público de respostas privadas.
- Preservar os limites de autenticação no backend; avaliar proteção complementar na entrada conforme risco e testes de carga, sem pressupor rate limiting HTTP nativo no Caddy padrão.
- Na S16, validar HTTPS, emissão e renovação de certificados, persistência segura do estado TLS, configuração e rollback, limites de corpo e timeouts, headers de segurança, IP encaminhado somente por proxies confiáveis, logs sem segredos e smoke de SPA/API/arquivos privados. Fixar versão suportada e revisar dependências antes da implantação.
- Nenhuma alteração do ambiente de desenvolvimento, autenticação, CI ou deploy é autorizada por esta decisão. O uso do Vite local permanece. Implementar e comprovar os controles no contrato da [S16](../sessions/S16-operations-release.md); release e deploy continuam sujeitos às autorizações existentes.
