// O catálogo confere os títulos de aceite registrados com os cenários descobertos pelo runner.
const viewports = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];
const modes = /** @type {const} */ (['light', 'dark']);
const palettes = /** @type {const} */ (['concentus', 'alto', 'ossa']);

export const visualScenarios = viewports.flatMap((viewport) =>
  modes.flatMap((mode) =>
    palettes.map((palette) => ({
      viewport,
      mode,
      palette,
      title: `ENG-001.8 ID-001.5 — Lab e acervo: ${viewport.width}, ${mode}, ${palette}`,
    })),
  ),
);

export const contrastTitles = Object.fromEntries(
  palettes.flatMap((palette) =>
    modes.map((mode) => {
      const name = palette === 'concentus' ? mode : palette + mode[0].toUpperCase() + mode.slice(1);
      return [name, `VIS-002.1 — ${name} — resolved semantic contrast pairs`];
    }),
  ),
);

export const acceptance = {
  dockerResources: {
    layer: 'integration',
    path: 'apps/api/test/docker-resources.integration.ts',
    titles: {
      lifecycle:
        'ENG-002.1 ENG-002.2 — audita e limpa só recursos Docker abandonados e comprovados',
    },
  },
  identity: {
    layer: 'integration',
    path: 'apps/api/test/identity.integration.ts',
    titles: {
      provision:
        'ID-001.1 ID-001.2 — reserva um único e-mail global em provisionamentos concorrentes e recusa cadastro público',
      provisionGuards: 'ID-001.2 — recusa provisionamento em produção e em bancos remotos',
      provisionDelivery:
        'ID-001.2 SEC-001.4 SEC-005.2 — falha de gravação da caixa reverte o provisionamento e permite nova tentativa',
      seed: 'ID-001.6 — recria a demonstração sem duplicar contas nem mensagens de verificação',
      profile: 'ID-001.3 — consulta e atualiza apenas o perfil do titular',
      appearance: 'ID-001.4 — persiste aparência entre sessões e recusa entradas fora do contrato',
      passwordPolicy:
        'SEC-001.1 SEC-001.2 — respeita limites e armazena credenciais Argon2id com sais distintos',
      login:
        'SEC-001.3 — concede sessão apenas à conta verificada e mantém erro público equivalente',
      verification: 'SEC-001.4 — consome código válido uma única vez mesmo sob concorrência',
      rotation: 'SEC-001.5 — ignora identificador prévio e gira a sessão na reautenticação',
      commonExpiry: 'SEC-001.6 — expira a sessão comum na inatividade e no prazo absoluto',
      persistentExpiry:
        'SEC-001.7 — expira a sessão persistente na inatividade e no prazo absoluto',
      sessions: 'SEC-001.8 SEC-001.9 — lista sessões próprias e exige senha para revogar as demais',
      cookies: 'SEC-001.10 — emite cookies restritos e exige HTTPS fora do loopback local',
      csrf: 'SEC-002.1 — recusa mutações sem mesma origem ou com token CSRF impróprio',
      httpContract: 'SEC-002.2 — rejeita dados fora do contrato e protege respostas privadas',
      payloadLimit: 'SEC-002.2 — devolve HTTP 413 acima do limite e aceita o limite exato',
      rateLimit: 'SEC-005.1 — limita tentativas concorrentes por identificador e origem em janelas',
      audit: 'SEC-005.2 — registra eventos sem segredos e impede a edição pelo papel da API',
    },
  },
  s04Contract: {
    layer: 'integration',
    path: 'apps/api/test/s04-contract.integration.ts',
    titles: {
      ownOrganizations: 'SEC-002.19 — OpenAPI documenta get /api/organizations',
      organization: 'SEC-002.19 — OpenAPI documenta get /api/organizations/{id}',
      settings: 'SEC-002.19 — OpenAPI documenta patch /api/organizations/{id}',
      memberships: 'SEC-002.19 — OpenAPI documenta get /api/organizations/{id}/memberships',
      membershipChange:
        'SEC-002.19 — OpenAPI documenta patch /api/organizations/{id}/memberships/{membershipId}',
      platformOrganizations: 'SEC-002.19 — OpenAPI documenta get /api/platform/organizations',
      platformCreate: 'SEC-002.19 — OpenAPI documenta post /api/platform/organizations',
      platformStatus:
        'SEC-002.19 — OpenAPI documenta patch /api/platform/organizations/{id}/status',
      administrators: 'SEC-002.19 — OpenAPI documenta get /api/platform/administrators',
      administratorGrant: 'SEC-002.19 — OpenAPI documenta post /api/platform/administrators',
      administratorStatus:
        'SEC-002.19 — OpenAPI documenta patch /api/platform/administrators/{accountId}',
      mfaStatus: 'SEC-002.19 — OpenAPI documenta get /api/platform/mfa/status',
      mfaEnroll: 'SEC-002.19 — OpenAPI documenta post /api/platform/mfa/enroll',
      mfaConfirm: 'SEC-002.19 — OpenAPI documenta post /api/platform/mfa/confirm',
      mfaVerify: 'SEC-002.19 — OpenAPI documenta post /api/platform/mfa/verify',
      mfaRecover: 'SEC-002.19 — OpenAPI documenta post /api/platform/mfa/recover',
      mfaReplace: 'SEC-002.19 — OpenAPI documenta post /api/platform/mfa/replace',
      mfaRecoveryCodes: 'SEC-002.19 — OpenAPI documenta post /api/platform/mfa/recovery-codes',
    },
  },
  s04Tenancy: {
    layer: 'integration',
    path: 'apps/api/test/s04-tenancy.integration.ts',
    titles: {
      cumulativeRoles:
        'ORG-001.2 AUT-001.1 AUT-001.2 AUT-002.2 SEC-003.1 — papéis acumulam dentro do vínculo e a elevação no próprio vínculo é recusada',
      membershipStatus:
        'ORG-001.3 ORG-001.4 SEC-002.8 SEC-003.11 SEC-003.13 — desativação de vínculo afeta A, preserva B e reativação restaura apenas membro',
      settings:
        'ORG-001.7 ORG-001.8 ORG-001.11 AUT-002.4 SEC-002.7 SEC-002.19 — configurações rejeitam dados e atores inválidos e preservam identificador',
      rowLevelSecurity:
        'SEC-003.2 SEC-003.3 SEC-003.4 SEC-003.5 — runtime não privilegiado, escrita limitada e mesma conexão limpa após commit e rollback',
      auditTransactions:
        'SEC-005.3 SEC-005.5 SEC-005.6 — auditoria persiste sucesso e negação e erro de gravação reverte configuração',
      membershipRevocationOrder:
        'SEC-003.16 SEC-003.22 — revogação de vínculo conclui primeiro ou aguarda a operação em A',
      roleRevocationOrder:
        'SEC-003.21 SEC-003.22 — revogação de papel conclui primeiro ou aguarda a operação em A',
      sessionRevocationOrder:
        'SEC-003.18 SEC-003.22 — revogação de sessão conclui primeiro ou aguarda a operação em A',
      lastAdministrator:
        'ORG-002.1 SEC-005.6 — remoção concorrente de papel e vínculo preserva último administrador institucional',
      databaseGrants:
        'SEC-003.14 SEC-005.4 — execução de projeções e acesso a auditoria exigem grants específicos',
      ownOrganizationProjection:
        'SEC-003.13 — a projeção de seletor SQL depende da conta e recusa referência a vínculo alheio',
      runtimeIsolation:
        'SEC-003.2 SEC-002.11 — inicialização recusa runtime capaz de assumir proprietário técnico e chave TOTP igual à de identidade',
      privateOperations:
        'AUT-002.1 SEC-002.19 — cada operação privada rejeita ausência de sessão com contrato da S03',
    },
  },
  s04Platform: {
    layer: 'integration',
    path: 'apps/api/test/s04-platform.integration.ts',
    titles: {
      bootstrap:
        'SEC-002.5 SEC-002.14 — bootstrap limita o destinatário, verifica validade e encerra atomicamente uma vez',
      proofAndSessionLifetime:
        'SEC-002.3 SEC-002.4 SEC-002.7 SEC-002.9 SEC-002.13 — MFA gira a sessão, consome TOTP uma vez e delimita as provas',
      organizationLifecycle:
        'ORG-001.1 ORG-001.5 ORG-001.10 ORG-001.13 AUT-002.3 SEC-003.15 — administração global cria vínculos atomicamente, preserva histórico e não concede acesso institucional',
      plannedReplacement:
        'SEC-002.15 SEC-002.16 SEC-002.18 — troca planejada comprova fatores, reverte falha e regenera códigos após confirmação recente',
      rateLimits:
        'SEC-002.12 — rajadas concorrentes de bootstrap, MFA e recuperação não ultrapassam o limite por conta',
      lastAdministrator:
        'ORG-002.2 SEC-002.10 SEC-003.19 SEC-003.22 — concessões pendentes não contam e retiradas concorrentes preservam um admin efetivo',
      suspensionFirst:
        'SEC-003.17 SEC-003.22 — suspensão e alteração aguardam o mesmo tenant (suspensão primeiro: true)',
      institutionalMutationFirst:
        'SEC-003.17 SEC-003.22 — suspensão e alteração aguardam o mesmo tenant (suspensão primeiro: false)',
      replacementFirst:
        'SEC-003.19 SEC-003.20 SEC-003.22 — troca de TOTP e operação sensível respeitam a ordem (troca primeiro: true)',
      globalMutationBeforeReplacement:
        'SEC-003.19 SEC-003.20 SEC-003.22 — troca de TOTP e operação sensível respeitam a ordem (troca primeiro: false)',
      grantRevocationFirst:
        'SEC-003.19 SEC-003.22 — concessão global é revalidada após lock (revogação primeiro: true)',
      globalMutationBeforeRevocation:
        'SEC-003.19 SEC-003.22 — concessão global é revalidada após lock (revogação primeiro: false)',
      recovery:
        'SEC-002.6 SEC-002.11 SEC-002.17 SEC-002.18 — recuperar por código não dá autoridade e somente uma prova concorrente pode substituir o fator',
      statusConfirmationExpiry:
        'SEC-002.4 SEC-003.17 — suspensão revalida a confirmação após o lock do tenant',
      pagination:
        'AUT-002.5 — três listagens mantêm página padrão, máximo de 50 e desempate estável',
    },
  },
  s04Seed: {
    layer: 'integration',
    path: 'apps/api/test/s04-seed.integration.ts',
    titles: {
      repeatableDemo:
        'ORG-001.6 — seed público cria os dois tenants, é idempotente e exige banco descartável',
    },
  },
  s04Capabilities: {
    layer: 'unit',
    path: 'apps/api/test/s04-capabilities.test.ts',
    titles: {
      case1: 'AUT-001.1 AUT-001.2 — capacidades acumulam apenas papéis aplicáveis e conhecidos',
    },
  },
  s04Load: {
    layer: 'integration',
    path: 'apps/api/test/s04-load.integration.ts',
    titles: {
      case1: 'ENG-001.15 ENG-001.16 ENG-001.17 — carga autenticada de listagens e configurações',
    },
  },
  s04Theme: {
    layer: 'unit',
    path: 'apps/web/src/appearance/s04-theme.test.mjs',
    titles: { case1: 'ORG-001.12 — catálogo e fallback preservam o modo da conta' },
  },
  s04Browser: {
    layer: 'e2e',
    path: 'tests/e2e/administration.spec.mts',
    titles: {
      case1:
        'SEC-003.6 SEC-003.7 SEC-003.8 SEC-003.9 SEC-003.10 SEC-003.11 ORG-001.7 ORG-001.8 ORG-001.9 ENG-001.18 — seleção, isolamento, persistência e aparência reais',
      case2:
        'SEC-002.3 SEC-002.5 SEC-002.6 SEC-002.16 ORG-001.10 ENG-001.18 — plataforma, bootstrap e recuperação pelo navegador',
      case3: 'SEC-003.12 — seletor abre um vínculo elegível, oferece vários e mostra estado vazio',
    },
  },
  identityBrowser: {
    layer: 'e2e',
    path: 'tests/e2e/identity.spec.mts',
    titles: {
      flow: 'ID-001.4 ID-001.7 SEC-001.1 SEC-001.8 — entra, sincroniza aparência, gerencia a conta e encerra sessões',
      verify: 'ID-001.7 SEC-001.4 — verifica o e-mail local e entra com a conta confirmada',
      sessionsRetry: 'ID-001.7 SEC-001.8 — recupera a listagem real de sessões após falha de rede',
      reloadFocus: 'ID-001.7 — recarrega a conta sem moldura e mantém o foco por teclado',
      visual: 'ID-001.7 — inspeciona as três telas nos tamanhos de referência em claro e escuro',
    },
  },
  identityPolicy: {
    layer: 'unit',
    path: 'apps/api/test/identity-policy.test.ts',
    titles: {
      password: 'SEC-001.1 — aplica política local e preserva espaços na verificação da senha',
      passwordFault:
        'SEC-001.2 — rejeita credencial malformada e propaga falha da derivação Argon2id',
      contract: 'SEC-002.2 — publica as restrições de e-mail e nome validadas pelo contrato',
    },
  },
  smoke: {
    layer: 'smoke',
    path: 'scripts/smoke.mjs',
    titles: {
      health: 'FND-001.4 — health da API e da mesma origem, rota desconhecida retorna 404',
      rotasDiretas: 'FND-001.5 — preview serve o documento SPA nas rotas diretas',
    },
  },
  integrity: {
    layer: 'unit',
    path: 'tests/unit/visual-integrity.test.mjs',
    titles: {
      manifesto: 'ENG-001.9 — verify aceita os bytes das 36 referências homologadas',
      aceite: 'ENG-001.9 — catálogo bloqueia falta de aceite visual',
      hashAlterado: 'ENG-001.9 — recusa trocar uma imagem e seu hash sem novo aceite',
    },
  },
  migrations: {
    layer: 'integration',
    path: 'apps/api/test/migrations.integration.ts',
    titles: {
      concorrencia: 'ENG-001.4 — migração inicial concorre com reaplicação e registra uma versão',
      rollback: 'ENG-001.4 — erro de SQL reverte DDL e histórico da transação',
      identityUpgrade: 'ENG-001.14 — atualizar da 002 preserva conta, preferência e sessão',
      restauracao:
        'ENG-001.5 — restauração da baseline em banco isolado preserva dado e aceita atualização',
    },
  },
  icons: {
    layer: 'unit',
    path: 'apps/web/src/design-system/icons.test.mjs',
    titles: {
      geometria: 'VIS-001.1 — 24 canonical SVGs and sprite match geometry and drawing attributes',
    },
  },
  health: {
    layer: 'unit',
    path: 'apps/api/test/health.test.ts',
    titles: {
      contrato: 'ENG-001.6 — especificação e schema descrevem a resposta mínima do health',
    },
  },
  catalog: {
    layer: 'unit',
    path: 'tests/unit/catalog.test.mjs',
    titles: {
      estados: 'ENG-001.10 — distingue execução, cobertura ausente, duplicidade e evidência manual',
      criterios: 'ENG-001.10 — lê matrizes formatadas e reconhece requisitos de sessões futuras',
      aceite: 'ENG-001.10 — resultado verde não substitui aceite manual',
      titulo: 'ENG-001.10 — reconcilia os títulos aninhados do Vitest com o caminho e a camada',
      ausencia:
        'ENG-001.10 — critério ausente e resultado sem descoberta não contam como evidência',
      historico:
        'ENG-001.10 — aceite histórico e regressões obrigatórias têm resultados independentes',
      matrizParcial: 'ENG-001.10 — uma matriz parcialmente descoberta não valida o critério',
    },
  },
  fixtures: {
    layer: 'unit',
    path: 'apps/web/src/demo/fixtures.test.mjs',
    titles: {
      orquestras:
        'ENG-001.13 — a demonstração tem duas orquestras sintéticas com acervos distintos e perfil inativo',
    },
  },
  browser: {
    layer: 'e2e',
    path: 'tests/e2e/foundation.spec.mts',
    titles: {
      navegacao: 'ENG-001.7 — navegação, histórico e health pelo proxy do preview',
      lab: 'ENG-001.7 VIS-005.2 — Lab funciona em desenvolvimento e fica fora do build',
    },
  },
  cleanup: {
    layer: 'unit',
    path: 'tests/unit/clean-concurrency.test.mjs',
    titles: {
      trocaConcorrente: 'ENG-002.2 — preserva entrada desconhecida trocada durante a aplicação',
    },
  },
  load: {
    layer: 'unit',
    path: 'tests/unit/load.test.mjs',
    titles: {
      quantis: 'ENG-001.11 — quantis ordenados e falhas do alvo são registrados',
    },
  },
  field: {
    layer: 'component',
    path: 'apps/web/src/design-system/field.component.tsx',
    titles: {
      edicao: 'ENG-001.2 — Field nomeia o controle e comunica o erro sem interferir na edição',
    },
  },
  appearance: {
    layer: 'unit',
    path: 'apps/web/src/appearance/theme.test.mjs',
    titles: {
      preferencias: 'FND-001.8 — preferências explícitas e fallback para sistema',
      paleta: 'FND-001.11 — preset válido e fallback sem carregar estilos de outro contexto',
      compatibility:
        'ID-001.5 — preserva as declarações de paleta e a cascata da referência visual',
    },
  },
  foundations: {
    layer: 'unit',
    path: 'apps/web/src/design-system/foundations.test.mjs',
    titles: {
      dimensoes: 'VIS-003.1 — shared dimension tokens and reduced motion',
      icones: 'VIS-001.2 — runtime icon IDs match canonical catalogue',
    },
  },
  repository: {
    layer: 'unit',
    path: 'tests/unit/repository.test.mjs',
    titles: {
      analise:
        'ENG-002.1 ENG-002.3 — análise não destrutiva separa falha, candidatos e exceções exatas',
      simulacao: 'ENG-002.2 — simula e remove apenas arquivo regenerável conhecido',
      recusas:
        'ENG-002.2 — recusa fora da raiz, rastreados, evidências, identidade desconhecida e symlinks',
    },
  },
};

export const expectedScenarios = [
  ...Object.values(acceptance).flatMap(({ layer, path, titles }) =>
    Object.values(titles).map((title) => ({ layer, path, title })),
  ),
  ...visualScenarios.map(({ title }) => ({
    layer: 'e2e',
    path: 'tests/e2e/visual.spec.mts',
    title,
  })),
  ...Object.values(contrastTitles).map((title) => ({
    layer: acceptance.foundations.layer,
    path: acceptance.foundations.path,
    title,
  })),
];
