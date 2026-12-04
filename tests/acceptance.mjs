// Cada título de aceite é registrado aqui e usado tanto pelo runner quanto pelo catálogo.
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
